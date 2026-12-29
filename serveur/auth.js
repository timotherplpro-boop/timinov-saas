import { scrypt as _s, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { un, fait, ensemble, code } from './bdd.js';
import { Erreur, cookies, ip, json, limite, memeOrigine, route } from './http.js';
import { C } from './config.js';
import { courriel } from './courriel.js';
import { OFFRES, offre } from '../partage/offres.js';
import { courrielOk } from '../partage/outils.js';
const scrypt = promisify(_s), h = s => createHash('sha256').update(s).digest('hex'), JOUR = 864e5;
export async function chiffre(mdp) { const s = randomBytes(16); return s.toString('base64') + '.' + (await scrypt(mdp.normalize('NFKC'), s, 48, { N: 32768, r: 8, p: 1, maxmem: 96e6 })).toString('base64'); }
async function verifie(mdp, v) { const [s, k] = v.split('.').map(x => Buffer.from(x, 'base64')), x = await scrypt(mdp.normalize('NFKC'), s, 48, { N: 32768, r: 8, p: 1, maxmem: 96e6 }); return timingSafeEqual(x, k); }
const leurre = chiffre('compte absent');

function ouvre(res, compte) { const j = randomBytes(32).toString('base64url'), fin = Date.now() + 60 * JOUR; fait('INSERT INTO sessions(jeton,compte,fin) VALUES(?,?,?)', h(j), compte, fin); res.setHeader('Set-Cookie', `tim=${j}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 86400}${C.sur ? '; Secure' : ''}`); }
export function compteDe(req) { const j = cookies(req).tim; if (!j) return null; const c = un('SELECT c.* FROM sessions s JOIN comptes c ON c.id=s.compte WHERE s.jeton=? AND s.fin>?', h(j), Date.now()); return c || null; }
/** Garde des routes privées : remplit ctx.moi. */
export const moi = c => { c.moi = compteDe(c.req); if (!c.moi) throw new Erreur(401, 'Connecte-toi pour continuer.'); };
export const admin = c => { if (!C.admins.includes(c.moi.courriel)) throw new Erreur(404, 'Page introuvable.'); };
export function mouvement(compte, n, motif) { fait('INSERT INTO mouvements(compte,n,motif,quand) VALUES(?,?,?,?)', compte, n, motif, Date.now()); }
/** Prend d'abord les crédits du mois, puis ceux des recharges. */
export function depense(compte, n, motif) { ensemble(() => { const c = un('SELECT credits, recharge FROM comptes WHERE id=?', compte); if (c.credits + c.recharge < n) throw new Erreur(402, `Il te faut ${n} crédits, il t’en reste ${c.credits + c.recharge}.`, { besoin: n }); const a = Math.min(c.credits, n); fait('UPDATE comptes SET credits=credits-?, recharge=recharge-? WHERE id=?', a, n - a, compte); mouvement(compte, -n, motif); }); }
export function rend(compte, n, motif) { fait('UPDATE comptes SET recharge=recharge+? WHERE id=?', n, compte); mouvement(compte, n, motif); }

const mdpOk = m => { if (typeof m !== 'string' || m.length < 10) throw new Erreur(400, 'Choisis un mot de passe d’au moins 10 caractères.', { champ: 'mdp' }); if (m.length > 200) throw new Erreur(400, 'Mot de passe trop long.', { champ: 'mdp' }); return m; };
const adr = s => { const a = String(s || '').trim().toLowerCase(); if (!courrielOk(a)) throw new Erreur(400, 'Cette adresse e-mail n’est pas valide.', { champ: 'courriel' }); return a; };

route('POST', '/api/inscription', memeOrigine, async c => {
  limite('ins:' + ip(c.req), 30, 36e5); const b = await json(c.req), a = adr(b.courriel), m = mdpOk(b.mdp); if (un('SELECT 1 FROM comptes WHERE courriel=?', a)) throw new Erreur(409, 'Un compte existe déjà avec cette adresse.', { champ: 'courriel' });
  if (!b.conditions) throw new Erreur(400, 'Accepte les conditions pour créer ton compte.', { champ: 'conditions' });
  limite('cree:' + ip(c.req), 5, 36e5, 'Plusieurs comptes viennent d’être créés ici. Réessaie dans une heure.'); const id = code(12), nom = String(b.nom || '').trim().slice(0, 60); fait('INSERT INTO comptes(id,courriel,nom,mdp,credits,cree) VALUES(?,?,?,?,?,?)', id, a, nom, await chiffre(m), OFFRES[0].credits, Date.now()); mouvement(id, OFFRES[0].credits, 'Bienvenue'); ouvre(c.res, id);
  courriel(a, 'Bienvenue chez Timinov', `Bonjour${nom ? ' ' + nom : ''},\n\nTon compte est ouvert, avec ${OFFRES[0].credits} crédits pour essayer.\n\nCommence par ta ville : ${C.url}/app/radar\n\nTimothé, Timinov`); return { ok: true };
});
route('POST', '/api/connexion', memeOrigine, async c => {
  const b = await json(c.req), a = String(b.courriel || '').trim().toLowerCase(); limite('con:' + ip(c.req), 30, 9e5); limite('con:' + a, 10, 9e5); const x = un('SELECT id, mdp FROM comptes WHERE courriel=?', a);
  if (!await verifie(String(b.mdp || ''), x ? x.mdp : await leurre) || !x) throw new Erreur(401, 'Adresse ou mot de passe incorrect.'); ouvre(c.res, x.id); return { ok: true };
});
route('POST', '/api/deconnexion', memeOrigine, c => { const j = cookies(c.req).tim; if (j) fait('DELETE FROM sessions WHERE jeton=?', h(j)); c.res.setHeader('Set-Cookie', 'tim=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'); return { ok: true }; });
route('POST', '/api/mdp-oublie', memeOrigine, async c => {
  const a = String((await json(c.req)).courriel || '').trim().toLowerCase(); limite('oub:' + ip(c.req), 8, 36e5); limite('oub:' + a, 3, 36e5); const x = un('SELECT id FROM comptes WHERE courriel=?', a);
  if (x) { const j = randomBytes(24).toString('base64url'); fait('DELETE FROM reinit WHERE compte=?', x.id); fait('INSERT INTO reinit(jeton,compte,fin) VALUES(?,?,?)', h(j), x.id, Date.now() + 36e5); await courriel(a, 'Changer ton mot de passe Timinov', `Pour choisir un nouveau mot de passe, ouvre ce lien dans l’heure :\n${C.url}/app/nouveau-mot-de-passe?jeton=${j}\n\nSi tu n’as rien demandé, ne fais rien.`); } return { ok: true };
});
route('POST', '/api/mdp-nouveau', memeOrigine, async c => {
  const b = await json(c.req); limite('nou:' + ip(c.req), 10, 36e5); const x = un('SELECT compte FROM reinit WHERE jeton=? AND fin>?', h(String(b.jeton || '')), Date.now()); if (!x) throw new Erreur(400, 'Ce lien a expiré. Demande-en un autre.');
  const m = await chiffre(mdpOk(b.mdp)); fait('UPDATE comptes SET mdp=? WHERE id=?', m, x.compte); fait('DELETE FROM reinit WHERE compte=?', x.compte); fait('DELETE FROM sessions WHERE compte=?', x.compte); ouvre(c.res, x.compte); return { ok: true };
});
export const publicCompte = m => ({ courriel: m.courriel, nom: m.nom, offre: m.offre, periode: m.periode, credits: m.credits, recharge: m.recharge, etatAbo: m.etat_abo, finPeriode: m.fin_periode, premierPaiement: m.premier_paiement, signature: JSON.parse(m.signature), plan: JSON.parse(m.plan), limites: { enLigne: offre(m.offre).enLigne }, admin: C.admins.includes(m.courriel), cree: m.cree });
