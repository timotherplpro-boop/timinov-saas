// Compte, radar, prospection, garantie.
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { un, tous, fait, code, ensemble } from './bdd.js';
import { C } from './config.js';
import { Erreur, ip, json, limite, memeOrigine, route } from './http.js';
import { moi, admin, depense, publicCompte, compteDe, chiffre } from './auth.js';
import { communes, cherche, quoiValide, depuisLien, cleNom } from './radar.js';
import { redacteur, sante } from './generation.js';
import { courriel } from './courriel.js';
import { METIERS, FAMILLES, metier } from '../partage/metiers.js';
import { COUTS, GARANTIE, REGLES } from '../partage/offres.js';
import { courrielOk, telJoli } from '../partage/outils.js';

const JOUR = 864e5;
export const ETAPES = ['a_contacter', 'contacte', 'rdv', 'maquette', 'vendu', 'perdu'];
const etatServices = () => ({ redacteur: redacteur(), redacteurEtat: sante.redacteur, paiement: !!C.stripe.cle, courriel: !!C.resend.cle, tuiles: C.tuiles });
route('GET', '/api/moi', c => { const m = compteDe(c.req); return { compte: m ? publicCompte(m) : null, services: etatServices() }; });
route('PUT', '/api/moi', memeOrigine, moi, async c => {
  const b = await json(c.req), s = b.signature || {}, T = (v, n) => String(v ?? '').trim().slice(0, n); if (b.nom !== undefined) fait('UPDATE comptes SET nom=? WHERE id=?', T(b.nom, 60), c.moi.id);
  if (b.signature) fait('UPDATE comptes SET signature=? WHERE id=?', JSON.stringify({ activite: T(s.activite, 80), statut: T(s.statut, 60), siret: T(s.siret, 20), adresse: T(s.adresse, 140), courriel: courrielOk(s.courriel) ? s.courriel : '', tel: T(s.tel, 24), politique: /^https:\/\//.test(s.politique || '') ? T(s.politique, 200) : '' }), c.moi.id);
  if (b.plan && typeof b.plan === 'object') fait('UPDATE comptes SET plan=? WHERE id=?', JSON.stringify(Object.fromEntries(Object.entries(b.plan).filter(([k, v]) => /^\d{1,2}$/.test(k) && Number.isFinite(v)).slice(0, 40))), c.moi.id);
  if (b.mdp) { if (String(b.mdp).length < 10) throw new Erreur(400, 'Choisis un mot de passe d’au moins 10 caractères.', { champ: 'mdp' }); fait('UPDATE comptes SET mdp=? WHERE id=?', await chiffre(String(b.mdp).slice(0, 200)), c.moi.id); }
  return publicCompte(un('SELECT * FROM comptes WHERE id=?', c.moi.id));
});
route('GET', '/api/moi/export', moi, c => { c.res.setHeader('Content-Disposition', 'attachment; filename="timinov-mes-donnees.json"'); const i = c.moi.id; return { compte: publicCompte(c.moi), prospects: tous('SELECT * FROM prospects WHERE compte=?', i), contacts: tous('SELECT * FROM contacts WHERE compte=?', i), sites: tous('SELECT id,nom,contenu,etat,adresse,domaine,accord,cree,maj FROM sites WHERE compte=?', i), demandes: tous('SELECT m.* FROM messages m JOIN sites s ON s.id=m.site WHERE s.compte=?', i), credits: tous('SELECT * FROM mouvements WHERE compte=?', i) }; });
route('POST', '/api/moi/supprimer', memeOrigine, moi, async c => {
  const b = await json(c.req); if (b.courriel !== c.moi.courriel) throw new Erreur(400, 'Écris ton adresse e-mail pour confirmer.', { champ: 'courriel' }); if (['active', 'trialing', 'past_due'].includes(c.moi.etat_abo)) throw new Erreur(409, 'Résilie d’abord ton abonnement, puis supprime le compte.');
  const S = tous('SELECT id FROM sites WHERE compte=?', c.moi.id); fait('DELETE FROM comptes WHERE id=?', c.moi.id); for (const s of S) await rm(join(C.donnees, 'medias', s.id), { recursive: true, force: true }); c.res.setHeader('Set-Cookie', 'tim=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'); return { ok: true };
});
route('GET', '/api/credits', moi, c => tous('SELECT n,motif,quand FROM mouvements WHERE compte=? ORDER BY id DESC LIMIT 60', c.moi.id));

/* ---------- radar ---------- */
route('GET', '/api/communes', async c => { limite('comu:' + ip(c.req), 240, 6e5); return communes(c.url.searchParams.get('q')); });
const lisCommune = b => { const x = b.commune || {}; if (!/^(\d{5}|2[AB]\d{3})$/.test(x.code)) throw new Erreur(400, 'Choisis une commune dans la liste.', { champ: 'commune' }); return { code: x.code, nom: String(x.nom || '').slice(0, 60), cp: String(x.cp || '').slice(0, 5), lat: +x.lat || null, lng: +x.lng || null }; };
const nomQuoi = q => q === 'tous' ? 'tous les métiers' : FAMILLES[q]?.nom.toLowerCase() || metier(q).pluriel;
const enCours = new Set();
route('POST', '/api/radar', memeOrigine, moi, async c => {
  const b = await json(c.req), com = lisCommune(b), quoi = String(b.quoi || 'tous'); if (!quoiValide(quoi)) throw new Erreur(400, 'Métier inconnu.'); const cle = `${com.code}:${quoi}`, deja = un('SELECT 1 FROM recherches WHERE compte=? AND cle=? AND quand>?', c.moi.id, cle, Date.now() - REGLES.rechercheGratuiteJours * JOUR);
  if (!deja && c.moi.credits + c.moi.recharge < COUTS.recherche) throw new Erreur(402, 'Il ne te reste plus de crédit pour une nouvelle recherche.', { besoin: COUTS.recherche }); if (enCours.has(c.moi.id)) throw new Erreur(429, 'Une recherche est déjà en route.');
  enCours.add(c.moi.id); let r; try { r = await cherche(com, quoi); } finally { enCours.delete(c.moi.id); }
  if (!deja) { depense(c.moi.id, COUTS.recherche, `Recherche ${nomQuoi(quoi)}, ${com.nom}`); fait('INSERT INTO recherches(compte,cle,libelle,total,sans,quand) VALUES(?,?,?,?,?,?)', c.moi.id, cle, JSON.stringify({ commune: com, quoi }), r.total, r.fiches.length, Date.now()); }
  const m = Object.fromEntries(tous('SELECT source, id, etape FROM prospects WHERE compte=? AND source IS NOT NULL', c.moi.id).map(p => [p.source, { id: p.id, etape: p.etape }])); return { commune: r.commune, quoi, quand: r.quand, total: r.total, enseignes: r.enseignes, fiches: r.fiches.map(f => m[f.source] ? { ...f, prospect: m[f.source] } : f), gratuite: !!deja };
});
route('GET', '/api/recherches', moi, c => tous('SELECT libelle,total,sans,MAX(quand) quand FROM recherches WHERE compte=? GROUP BY cle ORDER BY quand DESC LIMIT 12', c.moi.id).map(r => ({ ...JSON.parse(r.libelle), total: r.total, sans: r.sans, quand: r.quand })));
/** Essai public, sans compte : trois recherches par jour, sans téléphone ni e-mail. */
route('POST', '/api/essai', memeOrigine, async c => { const b = await json(c.req), com = lisCommune(b), quoi = String(b.quoi || 'tous'); if (!quoiValide(quoi)) throw new Erreur(400, 'Métier inconnu.'); const reste = limite('essai:' + ip(c.req), 3, JOUR, 'Tu as fait tes trois recherches du jour. Crée un compte gratuit pour continuer.'), r = await cherche(com, quoi, { essai: true }); return { commune: r.commune, quoi, total: r.total, enseignes: r.enseignes, reste, fiches: r.fiches.map(({ source, nom, metier: m, rue, lat, lng }) => ({ source, nom, metier: m, rue, lat, lng })) }; });

/* ---------- prospection ---------- */
const FICHE = ['source', 'nom', 'metier', 'rue', 'cp', 'ville', 'tel', 'courriel', 'horaires', 'site', 'facebook', 'instagram', 'lat', 'lng'];
const propre = b => { const f = {}; for (const k of FICHE) f[k] = ['lat', 'lng'].includes(k) ? (Number.isFinite(b[k]) ? b[k] : null) : String(b[k] ?? '').trim().slice(0, k === 'horaires' ? 220 : 160); f.metier = METIERS.some(m => m.id === f.metier) ? f.metier : 'bureau'; f.tel = telJoli(f.tel); if (f.courriel && !courrielOk(f.courriel)) f.courriel = ''; for (const k of ['site', 'facebook', 'instagram']) if (f[k] && !/^https?:\/\//.test(f[k])) f[k] = ''; if (!f.nom) throw new Erreur(400, 'Donne au moins le nom du commerce.', { champ: 'nom' }); f.source = f.source || null; return f; };
const vue = p => ({ id: p.id, nom: p.nom, metier: p.metier, ...JSON.parse(p.fiche), etape: p.etape, verif: p.verif, prix: p.prix, rappel: p.rappel, note: p.note, cree: p.cree, maj: p.maj });
const lePros = c => { const p = un('SELECT * FROM prospects WHERE id=? AND compte=?', c.p.id, c.moi.id); if (!p) throw new Erreur(404, 'Ce commerce n’est plus dans ta liste.'); return p; };
const detail = p => ({ ...vue(p), contacts: tous('SELECT id,genre,resultat,note,quand FROM contacts WHERE prospect=? ORDER BY quand DESC', p.id), sites: tous('SELECT id,nom,etat FROM sites WHERE prospect=? ORDER BY maj DESC', p.id) });
route('GET', '/api/prospects', moi, c => { const d = Object.fromEntries(tous('SELECT prospect, MAX(quand) q, COUNT(*) n FROM contacts WHERE compte=? GROUP BY prospect', c.moi.id).map(x => [x.prospect, x])), s = Object.fromEntries(tous('SELECT prospect, id, etat FROM sites WHERE compte=? AND prospect IS NOT NULL ORDER BY maj', c.moi.id).map(x => [x.prospect, x])); return tous('SELECT * FROM prospects WHERE compte=? ORDER BY maj DESC LIMIT 2000', c.moi.id).map(p => ({ ...vue(p), dernier: d[p.id]?.q || null, nContacts: d[p.id]?.n || 0, siteId: s[p.id]?.id || null, siteEtat: s[p.id]?.etat || null })); });
route('POST', '/api/prospects', memeOrigine, moi, async c => {
  const b = await json(c.req), f = propre(b); if (un('SELECT COUNT(*) n FROM prospects WHERE compte=?', c.moi.id).n >= 2000) throw new Erreur(409, 'Ta liste est pleine (2 000 commerces). Fais un peu de tri.'); const a = f.source && un('SELECT * FROM prospects WHERE compte=? AND source=?', c.moi.id, f.source); if (a) return detail(a);
  const id = code(10), t = Date.now(); fait('INSERT INTO prospects(id,compte,source,nom,metier,fiche,verif,note,cree,maj) VALUES(?,?,?,?,?,?,?,?,?,?)', id, c.moi.id, f.source, f.nom, f.metier, JSON.stringify(f), b.verif === 'sans_site' ? 'sans_site' : 'a_verifier', String(b.note || '').slice(0, 2000), t, t); return detail(un('SELECT * FROM prospects WHERE id=?', id));
});
route('POST', '/api/prospects/lien', memeOrigine, moi, async c => { limite('lien:' + c.moi.id, 60, 36e5); return depuisLien((await json(c.req)).lien); });
route('GET', '/api/prospects/:id', moi, c => detail(lePros(c)));
route('PUT', '/api/prospects/:id', memeOrigine, moi, async c => {
  const p = lePros(c), b = await json(c.req), f = propre({ ...JSON.parse(p.fiche), nom: p.nom, metier: p.metier, ...(b.fiche || {}) }), e = ETAPES.includes(b.etape) ? b.etape : p.etape, v = ['a_verifier', 'sans_site', 'a_un_site'].includes(b.verif) ? b.verif : p.verif;
  fait('UPDATE prospects SET nom=?, metier=?, fiche=?, etape=?, verif=?, prix=?, rappel=?, note=?, maj=? WHERE id=?', f.nom, f.metier, JSON.stringify(f), e, v, b.prix === undefined ? p.prix : Number.isFinite(b.prix) && b.prix >= 0 ? Math.round(b.prix) : null, b.rappel === undefined ? p.rappel : Number.isFinite(b.rappel) ? b.rappel : null, b.note === undefined ? p.note : String(b.note).slice(0, 4000), Date.now(), p.id); return detail(un('SELECT * FROM prospects WHERE id=?', p.id));
});
route('DELETE', '/api/prospects/:id', memeOrigine, moi, c => { const p = lePros(c); fait('DELETE FROM prospects WHERE id=?', p.id); return { ok: true }; });
const GENRES = ['appel', 'visite', 'courriel', 'message'], RESULTATS = ['pas_de_reponse', 'rappeler', 'interesse', 'rdv', 'non', 'ne_plus_contacter'];
route('POST', '/api/prospects/:id/contacts', memeOrigine, moi, async c => {
  const p = lePros(c), b = await json(c.req); if (!GENRES.includes(b.genre) || !RESULTATS.includes(b.resultat)) throw new Erreur(400, 'Choisis ce qui s’est passé.'); const t = Date.now();
  ensemble(() => { fait('INSERT INTO contacts(prospect,compte,genre,resultat,note,quand) VALUES(?,?,?,?,?,?)', p.id, c.moi.id, b.genre, b.resultat, String(b.note || '').slice(0, 1000), t); const e = ['non', 'ne_plus_contacter'].includes(b.resultat) ? 'perdu' : b.resultat === 'rdv' ? 'rdv' : p.etape === 'a_contacter' ? 'contacte' : p.etape; fait('UPDATE prospects SET etape=?, rappel=?, maj=? WHERE id=?', p.etape === 'vendu' ? 'vendu' : e, Number.isFinite(b.rappel) ? b.rappel : null, t, p.id); }); return detail(un('SELECT * FROM prospects WHERE id=?', p.id));
});
route('GET', '/api/tableau', moi, c => {
  const i = c.moi.id, t = Date.now(), n = (s, ...a) => un(s, i, ...a).n; const fin = new Date(); fin.setHours(23, 59, 59, 999);
  return { etapes: Object.fromEntries(tous('SELECT etape, COUNT(*) n FROM prospects WHERE compte=? GROUP BY etape', i).map(x => [x.etape, x.n])), rappels: tous("SELECT * FROM prospects WHERE compte=? AND rappel IS NOT NULL AND rappel<=? AND etape NOT IN ('vendu','perdu') ORDER BY rappel LIMIT 20", i, fin.getTime()).map(vue), contacts7: n('SELECT COUNT(DISTINCT prospect) n FROM contacts WHERE compte=? AND quand>?', t - 7 * JOUR),
    ventes: n("SELECT COUNT(*) n FROM prospects WHERE compte=? AND etape='vendu'"), chiffre: n("SELECT COALESCE(SUM(prix),0) n FROM prospects WHERE compte=? AND etape='vendu'"), enLigne: n("SELECT COUNT(*) n FROM sites WHERE compte=? AND etat='en_ligne'"), sites: n('SELECT COUNT(*) n FROM sites WHERE compte=?'), nonLues: n('SELECT COUNT(*) n FROM messages m JOIN sites s ON s.id=m.site WHERE s.compte=? AND m.lu=0'), garantie: garantie(c.moi) };
});

/* ---------- garantie du premier mois ---------- */
export function garantie(m) {
  if (!GARANTIE.active) return null; const r = { ...GARANTIE, contactes: 0, ventes: 0, debut: m.premier_paiement, etat: 'pas_commencee' }; const d = un('SELECT etat, quand FROM garanties WHERE compte=? ORDER BY id DESC LIMIT 1', m.id); if (d) return { ...r, etat: d.etat, quand: d.quand }; if (!m.premier_paiement) return r;
  const fin = m.premier_paiement + GARANTIE.jours * JOUR; r.fin = fin; r.limite = fin + GARANTIE.demande * JOUR; r.contactes = un('SELECT COUNT(DISTINCT prospect) n FROM contacts WHERE compte=? AND quand BETWEEN ? AND ?', m.id, m.premier_paiement, fin).n; r.ventes = un("SELECT COUNT(*) n FROM prospects WHERE compte=? AND etape='vendu'", m.id).n + un('SELECT COUNT(*) n FROM sites WHERE compte=? AND publie IS NOT NULL AND prospect IS NULL', m.id).n;
  const t = Date.now(); r.etat = r.ventes ? 'vente' : t < fin ? 'en_cours' : t > r.limite ? 'terminee' : r.contactes >= GARANTIE.contacts ? 'ouverte' : 'incomplete'; return r;
}
route('POST', '/api/garantie', memeOrigine, moi, c => { const g = garantie(c.moi); if (g?.etat !== 'ouverte') throw new Erreur(409, 'Les conditions de la garantie ne sont pas réunies aujourd’hui.'); fait('INSERT INTO garanties(compte,contacts,quand) VALUES(?,?,?)', c.moi.id, g.contactes, Date.now()); for (const a of C.admins) courriel(a, 'Demande de remboursement', `${c.moi.courriel} demande le remboursement du premier mois.\nCommerces contactés : ${g.contactes}. Ventes notées : 0.\nAbonnement Stripe : ${c.moi.stripe_abo || 'aucun'}`); courriel(c.moi.courriel, 'Ta demande de remboursement est reçue', `On vérifie et on te rembourse sous ${GARANTIE.remboursement} jours, sur la carte utilisée.`); return garantie(c.moi); });

/* ---------- gestion, pour les adresses de ADMIN_EMAILS ---------- */
route('GET', '/api/gestion', moi, admin, () => ({ comptes: tous('SELECT c.courriel,c.nom,c.offre,c.etat_abo,c.credits+c.recharge credits,c.cree,(SELECT COUNT(*) FROM sites s WHERE s.compte=c.id) sites,(SELECT COUNT(*) FROM sites s WHERE s.compte=c.id AND s.etat=\'en_ligne\') enLigne FROM comptes c ORDER BY c.cree DESC LIMIT 500'), garanties: tous('SELECT g.id,g.contacts,g.etat,g.quand,c.courriel,c.stripe_client FROM garanties g JOIN comptes c ON c.id=g.compte ORDER BY g.id DESC LIMIT 100'), domaines: tous("SELECT s.id,s.nom,s.domaine,s.domaine_etat,s.domaine_dns,c.courriel FROM sites s JOIN comptes c ON c.id=s.compte WHERE s.domaine IS NOT NULL ORDER BY s.maj DESC LIMIT 300").map(({ domaine_dns: d, ...x }) => ({ ...x, dns: d ? JSON.parse(d) : null })), cible: C.sites.cible, exclus: tous('SELECT id,nom,ville,quand FROM exclus ORDER BY id DESC LIMIT 500'), services: etatServices() }));
route('POST', '/api/gestion/garantie', memeOrigine, moi, admin, async c => { const b = await json(c.req); if (!['remboursee', 'refusee'].includes(b.etat)) throw new Erreur(400, 'État inconnu.'); fait('UPDATE garanties SET etat=? WHERE id=?', b.etat, +b.id); return { ok: true }; });
/** Lignes DNS données par l'hébergeur pour un domaine précis : « CNAME www abc.up.railway.app », une par ligne. */
route('POST', '/api/gestion/domaine', memeOrigine, moi, admin, async c => { const b = await json(c.req), s = un('SELECT s.*, c.courriel FROM sites s JOIN comptes c ON c.id=s.compte WHERE s.id=?', String(b.id)); if (!s?.domaine) throw new Erreur(404, 'Domaine introuvable.'); const L = String(b.lignes || '').split('\n').map(l => l.trim().match(/^(CNAME|TXT|A|AAAA|ALIAS)\s+(\S+)\s+(.+)$/i)).filter(Boolean).slice(0, 6).map(m => ({ type: m[1].toUpperCase(), nom: m[2].slice(0, 200), valeur: m[3].trim().slice(0, 300) })); if (!L.length) throw new Erreur(400, 'Écris une ligne par enregistrement : CNAME www cible.'); fait('UPDATE sites SET domaine_dns=? WHERE id=?', JSON.stringify(L), s.id); courriel(s.courriel, `Les lignes DNS de ${s.domaine} sont prêtes`, `Ajoute ces lignes chez le vendeur du domaine :\n\n${L.map(l => `${l.type}  ${l.nom}  ${l.valeur}`).join('\n')}\n\nEnsuite, ouvre le site et clique sur « Vérifier » : ${C.url}/app/sites/${s.id}`); return { ok: true }; });
/** Un commerçant demande à ne plus figurer dans le radar. */
route('POST', '/api/gestion/exclus', memeOrigine, moi, admin, async c => { const b = await json(c.req); if (b.retirer) { fait('DELETE FROM exclus WHERE id=?', +b.retirer); return { ok: true }; } const nom = String(b.nom || '').trim().slice(0, 80), ville = String(b.ville || '').trim().slice(0, 60); if (!cleNom(nom)) throw new Erreur(400, 'Écris le nom du commerce.', { champ: 'nom' }); fait('INSERT INTO exclus(nom,ville,cle,quand) VALUES(?,?,?,?)', nom, ville, cleNom(nom), Date.now()); return { ok: true }; });
