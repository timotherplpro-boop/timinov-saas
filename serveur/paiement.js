// Abonnements et recharges par Stripe, sans bibliothèque : trois appels et un avis de paiement signé.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { un, fait, ensemble } from './bdd.js';
import { C } from './config.js';
import { Erreur, corps, json, memeOrigine, route } from './http.js';
import { moi, mouvement } from './auth.js';
import { courriel } from './courriel.js';
import { OFFRES, RECHARGES, offre } from '../partage/offres.js';

const DELAI = 30 * 864e5, ABONNE = ['active', 'trialing', 'past_due', 'arret_prevu'];
const plat = (o, p = '', s = new URLSearchParams()) => { for (const [k, v] of Object.entries(o)) { const n = p ? `${p}[${k}]` : k; if (v === undefined || v === null) continue; typeof v === 'object' ? plat(v, n, s) : s.append(n, String(v)); } return s; };
async function stripe(chemin, donnees, methode = 'POST') {
  if (!C.stripe.cle) throw new Erreur(501, 'Le paiement n’est pas encore ouvert : la clé Stripe manque sur le serveur.');
  const r = await fetch(C.stripe.api + chemin, { method: methode, headers: { Authorization: 'Bearer ' + C.stripe.cle, 'Content-Type': 'application/x-www-form-urlencoded' }, body: donnees ? plat(donnees) : undefined, signal: AbortSignal.timeout(20e3) }), j = await r.json().catch(() => ({}));
  if (!r.ok) { console.error('stripe', chemin, r.status, j.error?.message); throw new Erreur(502, 'Le paiement n’a pas pu s’ouvrir. Réessaie dans un instant.'); } return j;
}
const produit = (nom, prix, cycle) => ({ quantity: 1, price_data: { currency: 'eur', unit_amount: Math.round(prix * 100), product_data: { name: nom }, ...(cycle ? { recurring: { interval: cycle } } : {}) } });
route('POST', '/api/abonnement', memeOrigine, moi, async c => {
  const b = await json(c.req), o = OFFRES.find(x => x.id === b.offre && x.mois), an = b.periode === 'an'; if (!o) throw new Erreur(400, 'Offre inconnue.'); if (ABONNE.includes(c.moi.etat_abo)) return change(c, o, an);
  const s = await stripe('checkout/sessions', { mode: 'subscription', line_items: [produit(`Timinov ${o.nom}`, an ? o.an : o.mois, an ? 'year' : 'month')], ...(c.moi.stripe_client ? { customer: c.moi.stripe_client } : { customer_email: c.moi.courriel }), client_reference_id: c.moi.id, metadata: { compte: c.moi.id, offre: o.id, periode: an ? 'an' : 'mois' }, subscription_data: { metadata: { compte: c.moi.id, offre: o.id, periode: an ? 'an' : 'mois' } }, locale: 'fr', allow_promotion_codes: true, success_url: `${C.url}/app/abonnement?paiement=ok`, cancel_url: `${C.url}/app/abonnement?paiement=annule` }); return { url: s.url };
});
route('POST', '/api/recharge', memeOrigine, moi, async c => { const b = await json(c.req), r = RECHARGES.find(x => x.id === b.recharge); if (!r) throw new Erreur(400, 'Recharge inconnue.'); const s = await stripe('checkout/sessions', { mode: 'payment', line_items: [produit(`${r.credits} crédits Timinov`, r.prix)], ...(c.moi.stripe_client ? { customer: c.moi.stripe_client } : { customer_email: c.moi.courriel }), client_reference_id: c.moi.id, metadata: { compte: c.moi.id, recharge: r.id }, locale: 'fr', success_url: `${C.url}/app/abonnement?paiement=ok`, cancel_url: `${C.url}/app/abonnement?paiement=annule` }); return { url: s.url }; });
/** Un abonné change d'offre : Stripe calcule la différence et la prélève tout de suite. */
async function change(c, o, an) {
  if (c.moi.offre === o.id && c.moi.periode === (an ? 'an' : 'mois') && c.moi.etat_abo === 'active') throw new Erreur(409, `Tu es déjà à l’offre ${o.nom}.`); if (!c.moi.stripe_abo) return portail(c);
  const a = await stripe('subscriptions/' + c.moi.stripe_abo, null, 'GET'), p = await stripe('products', { name: `Timinov ${o.nom}` });
  await stripe('subscriptions/' + c.moi.stripe_abo, { items: [{ id: a.items.data[0].id, price_data: { currency: 'eur', product: p.id, unit_amount: Math.round((an ? o.an : o.mois) * 100), recurring: { interval: an ? 'year' : 'month' } } }], metadata: { compte: c.moi.id, offre: o.id, periode: an ? 'an' : 'mois' }, proration_behavior: 'always_invoice', payment_behavior: 'error_if_incomplete', cancel_at_period_end: false }); return { change: true };
}
async function portail(c) { if (!c.moi.stripe_client) throw new Erreur(400, 'Tu n’as pas encore d’abonnement.'); return { url: (await stripe('billing_portal/sessions', { customer: c.moi.stripe_client, return_url: `${C.url}/app/abonnement` })).url }; }
route('POST', '/api/portail', memeOrigine, moi, portail);

export function signatureOk(brut, entete, secret, maintenant = Date.now()) { const p = Object.fromEntries(String(entete || '').split(',').map(x => x.split('=')).filter(x => x[0] === 't').map(x => [x[0], x[1]])), v = String(entete || '').split(',').filter(x => x.startsWith('v1=')).map(x => x.slice(3)); if (!p.t || Math.abs(maintenant / 1000 - +p.t) > 300) return false; const a = createHmac('sha256', secret).update(`${p.t}.`).update(brut).digest(); return v.some(x => { const b = Buffer.from(x, 'hex'); return b.length === a.length && timingSafeEqual(a, b); }); }
const remet = (id, o, motif) => { fait('UPDATE comptes SET credits=? WHERE id=?', o.credits, id); mouvement(id, o.credits, motif); };
const duClient = o => un('SELECT * FROM comptes WHERE stripe_client=?', o.customer) || un('SELECT * FROM comptes WHERE id=?', o.metadata?.compte || o.parent?.subscription_details?.metadata?.compte || o.subscription_details?.metadata?.compte || '');
/** Applique un avis Stripe. Chaque avis n'est pris en compte qu'une fois. */
export function applique(e) {
  const o = e.data.object; return ensemble(() => {
    if (un('SELECT 1 FROM evenements WHERE id=?', e.id)) return 'deja'; fait('INSERT INTO evenements(id,quand) VALUES(?,?)', e.id, Date.now());
    if (e.type === 'checkout.session.completed' && ['paid', 'no_payment_required'].includes(o.payment_status)) {
      const id = o.metadata?.compte || o.client_reference_id, c = un('SELECT * FROM comptes WHERE id=?', id); if (!c) return 'compte inconnu'; if (o.customer) fait('UPDATE comptes SET stripe_client=? WHERE id=?', o.customer, id);
      if (o.metadata?.recharge) { const r = RECHARGES.find(x => x.id === o.metadata.recharge); if (r) { fait('UPDATE comptes SET recharge=recharge+? WHERE id=?', r.credits, id); mouvement(id, r.credits, 'Recharge'); } return 'recharge'; }
      const f = offre(o.metadata?.offre); fait("UPDATE comptes SET offre=?, periode=?, stripe_abo=?, etat_abo='active', premier_paiement=COALESCE(premier_paiement,?) WHERE id=?", f.id, o.metadata?.periode || 'mois', o.subscription || null, Date.now(), id); remet(id, f, `Offre ${f.nom}`); return 'abonnement';
    }
    if (e.type === 'invoice.paid') { const c = duClient(o); if (!c) return 'compte inconnu'; const fin = Math.max(0, ...(o.lines?.data || []).map(l => l.period?.end || 0)) * 1000; if (fin) fait('UPDATE comptes SET fin_periode=? WHERE id=?', fin, c.id); if (o.billing_reason !== 'subscription_cycle') return 'facture'; remet(c.id, offre(c.offre), `Offre ${offre(c.offre).nom}, nouveau mois`); return 'renouvellement'; }
    if (e.type === 'customer.subscription.updated') { const c = duClient(o); if (!c) return 'compte inconnu'; const f = OFFRES.find(x => x.id === o.metadata?.offre) || offre(c.offre), fin = (o.current_period_end || o.items?.data?.[0]?.current_period_end || 0) * 1000; fait('UPDATE comptes SET etat_abo=?, offre=?, fin_periode=? WHERE id=?', o.cancel_at_period_end ? 'arret_prevu' : o.status, ['active', 'trialing', 'past_due'].includes(o.status) ? f.id : c.offre, fin || c.fin_periode, c.id); if (o.metadata?.periode) fait('UPDATE comptes SET periode=? WHERE id=?', o.metadata.periode === 'an' ? 'an' : 'mois', c.id);
      const plus = f.credits - offre(c.offre).credits; if (o.status === 'active' && c.offre !== 'decouverte' && plus > 0 && !un('SELECT 1 FROM mouvements WHERE compte=? AND motif=? AND quand>?', c.id, `Passage à ${f.nom}`, Date.now() - 28 * 864e5)) { fait('UPDATE comptes SET credits=credits+? WHERE id=?', plus, c.id); mouvement(c.id, plus, `Passage à ${f.nom}`); } return 'abonnement suivi'; }
    if (e.type === 'customer.subscription.deleted') { const c = duClient(o); if (!c) return 'compte inconnu'; fait("UPDATE comptes SET offre='decouverte', etat_abo='arrete', credits=0, stripe_abo=NULL, fin_periode=? WHERE id=?", Date.now() + DELAI, c.id); courriel(c.courriel, 'Ton abonnement est terminé', `Les sites de tes clients restent en ligne encore 30 jours, le temps de t’organiser avec eux. Ensuite ils seront retirés, sans rien effacer.\n\nReprendre : ${C.url}/app/abonnement`); return 'arret'; }
    return 'ignore';
  });
}
/** Les abonnements à l'année reçoivent leurs crédits chaque mois : vérifié toutes les heures. */
export function creditsAnnuels(t = Date.now()) { let c; while (c = un("SELECT * FROM comptes WHERE periode='an' AND etat_abo IN ('active','arret_prevu') AND NOT EXISTS (SELECT 1 FROM mouvements m WHERE m.compte=comptes.id AND m.motif LIKE 'Offre %' AND m.quand>?) LIMIT 1", t - 30 * 864e5)) ensemble(() => remet(c.id, offre(c.offre), `Offre ${offre(c.offre).nom}, nouveau mois`)); }
/** Trente jours après la fin d'un abonnement, les sites quittent la ligne ; les maquettes restent. */
export function retireSites(t = Date.now()) { return fait("UPDATE sites SET etat='maquette' WHERE etat='en_ligne' AND compte IN (SELECT id FROM comptes WHERE etat_abo='arrete' AND offre='decouverte' AND fin_periode<?)", t).changes; }
setInterval(() => { try { creditsAnnuels(); retireSites(); } catch (e) { console.error('entretien', e.message); } }, 36e5).unref();
route('POST', '/api/stripe', async c => { const b = await corps(c.req, 1e6); if (!C.stripe.webhook || !signatureOk(b, c.req.headers['stripe-signature'], C.stripe.webhook)) throw new Erreur(400, 'Signature refusée.'); return { ok: true, fait: applique(JSON.parse(b.toString('utf8'))) }; });
