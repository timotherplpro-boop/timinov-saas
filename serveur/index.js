import { createServer } from 'node:http';
import { join } from 'node:path';
import { C, RACINE } from './config.js';
import { un, fait } from './bdd.js';
import { Erreur, entetes, enveloppe, envoie, fichier, route, traite } from './http.js';
import './auth.js'; import './api.js'; import './paiement.js';
import { demande, page, compteVisite, adresseDe, temoin } from './sites.js';
import { pageErreur, plans } from './public.js';
import { sante, essaieRedacteur } from './generation.js';

const PUBLIC = join(RACINE, 'public'), PARTAGE = join(RACINE, 'partage'), hote = new URL(C.url).hostname;
route('GET', '/sante', () => ({ ok: true, redacteur: sante.redacteur }));
/** Un commerce répond sur nom.sites.exemple.fr ou sur son propre domaine. */
function siteDeLHote(h) {
  if (h === hote) return null; const z = C.sites.domaine; if (z && h.endsWith('.' + z)) return un("SELECT * FROM sites WHERE adresse=? AND etat='en_ligne'", h.slice(0, -z.length - 1)) || 'absent';
  const s = un('SELECT * FROM sites WHERE domaine=?', h); return s ? (s.domaine_etat === 'relie' && s.etat === 'en_ligne' ? s : 'absent') : null;
}
async function commerce(c, s) {
  const { req, res, url } = c; if (url.pathname === temoin || url.pathname.startsWith('/.well-known/')) { if (!await traite(req, res, url, {})) throw new Erreur(404, 'Introuvable.'); return; } if (s === 'absent') throw new Erreur(404, 'Ce site n’est pas en ligne.'); const u = adresseDe(s);
  if (req.method === 'POST' && url.pathname === '/demande') return envoie(res, await demande(c, s)); if (/^\/(site|films|fonts)\//.test(url.pathname) && fichier(req, res, PUBLIC, url.pathname, { cache: 'public, max-age=86400' })) return; if (url.pathname.startsWith(`/medias/${s.id}/`) && fichier(req, res, C.donnees, url.pathname, { cache: 'public, max-age=31536000, immutable' })) return;
  if (url.pathname === '/robots.txt') { res.setHeader('Content-Type', 'text/plain; charset=utf-8'); return envoie(res, `User-agent: *\nAllow: /\nSitemap: ${u}sitemap.xml\n`); } if (url.pathname === '/sitemap.xml') { res.setHeader('Content-Type', 'application/xml; charset=utf-8'); return envoie(res, plans([{ url: u, maj: s.maj }])); } if (C.indexnow && url.pathname === `/${C.indexnow}.txt`) { res.setHeader('Content-Type', 'text/plain'); return envoie(res, C.indexnow); }
  if (url.pathname !== '/') throw new Erreur(404, 'Cette page n’existe pas.'); compteVisite(c, s); enveloppe(req, res, page(c, s, { mode: 'ligne', url: u }));
}
export const serveur = createServer(async (req, res) => {
  let url; try { url = new URL(req.url, 'http://' + (req.headers.host || 'localhost')); } catch { res.statusCode = 400; return res.end(); } const api = url.pathname.startsWith('/api/'); entetes(res);
  try {
    const h = (req.headers['x-forwarded-host'] || req.headers.host || '').split(':')[0].toLowerCase(), s = siteDeLHote(h); if (s) return await commerce({ req, res, url }, s);
    if (await traite(req, res, url, {})) return; if (!['GET', 'HEAD'].includes(req.method)) throw new Erreur(404, 'Introuvable.');
    if (/^\/app(\/|$)/.test(url.pathname) && !/\.\w+$/.test(url.pathname) || /^\/commercant\/[a-z0-9]+$/.test(url.pathname)) { res.setHeader('X-Robots-Tag', 'noindex'); if (fichier(req, res, PUBLIC, '/app/index.html', { cache: 'no-cache' })) return; }
    if (url.pathname.startsWith('/partage/') && fichier(req, res, PARTAGE, url.pathname.slice(8), { cache: 'no-cache' })) return; if (/^\/medias\/[a-z0-9]+\//.test(url.pathname) && fichier(req, res, C.donnees, url.pathname, { cache: 'public, max-age=31536000, immutable' })) return;
    if (fichier(req, res, PUBLIC, url.pathname, { cache: /^\/(films|fonts)\//.test(url.pathname) ? 'public, max-age=604800' : 'no-cache' })) return; if (C.indexnow && url.pathname === `/${C.indexnow}.txt`) { res.setHeader('Content-Type', 'text/plain'); return envoie(res, C.indexnow); } throw new Erreur(404, 'Cette page n’existe pas.');
  } catch (e) {
    const st = e instanceof Erreur ? e.statut : 500; if (st === 500) console.error(req.method, url.pathname, e); if (res.headersSent) return res.destroy(); if (st === 413) res.setHeader('Connection', 'close');
    const m = st === 500 ? 'Quelque chose a cassé de notre côté. Réessaie dans un instant.' : e.message; if (api || req.method !== 'GET') { res.setHeader('Content-Type', 'application/json; charset=utf-8'); envoie(res, { erreur: m, ...(e.plus || {}) }, st); } else envoie(res, pageErreur(st, m), st);
  }
});
serveur.requestTimeout = 15 * 60e3; serveur.headersTimeout = 30e3;
setInterval(() => { const t = Date.now(); fait('DELETE FROM sessions WHERE fin<?', t); fait('DELETE FROM reinit WHERE fin<?', t); fait('DELETE FROM courriels WHERE quand<?', t - 90 * 864e5); fait('DELETE FROM messages WHERE quand<?', t - 365 * 864e5); }, 6 * 36e5).unref();
if (process.argv[1] === import.meta.filename) { serveur.listen(C.port, () => { console.log(`Timinov sur ${C.url} (port ${C.port})\nRédacteur ${C.claude.cle ? 'branché' : 'textes du métier'} · paiement ${C.stripe.cle ? 'branché' : 'fermé'} · e-mails ${C.resend.cle ? 'branchés' : 'dans le journal'}`); essaieRedacteur().then(e => { if (e === 'pret' && process.env.ESSAI_REDACTEUR) import('./essai.js').then(m => m.essais()); }); }); for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { serveur.close(() => process.exit(0)); setTimeout(() => process.exit(0), 4000).unref(); }); }
