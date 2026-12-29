import { join, resolve } from 'node:path';
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
export const RACINE = resolve(import.meta.dirname, '..');
// un fichier .env à la racine suffit pour travailler chez soi ; en ligne, ce sont les variables de l'hébergeur
if (existsSync(join(RACINE, '.env'))) for (const l of readFileSync(join(RACINE, '.env'), 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z_0-9]+)\s*=\s*(.*?)\s*$/); if (!m || process.env[m[1]] !== undefined) continue; const cite = m[2].match(/^(["'])(.*?)\1/); process.env[m[1]] = cite ? cite[2] : m[2].replace(/(^|\s+)#.*$/, ''); }
const e = process.env;
/** Change dès qu'un fichier de style ou de script des sites change : il part dans leur adresse, pour qu'aucun navigateur ne garde l'ancien. */
const versionSite = (() => { const h = createHash('sha1'); for (const f of ['site.css', 'page.js', 'film.js']) try { h.update(readFileSync(join(RACINE, 'public/site', f))); } catch { } return h.digest('hex').slice(0, 8); })();
export const C = {
  versionSite,
  port: +(e.PORT || 3000), url: (e.APP_URL || `http://localhost:${e.PORT || 3000}`).replace(/\/$/, ''), donnees: resolve(e.DATA_DIR || join(RACINE, 'donnees')), admins: (e.ADMIN_EMAILS || '').toLowerCase().split(/[,\s]+/).filter(Boolean),
  sites: { domaine: (e.SITES_DOMAIN || '').toLowerCase(), cible: e.SITES_CNAME || '' },                       // sites.exemple.fr : chaque commerce a son adresse nom.sites.exemple.fr
  claude: { cle: (e.ANTHROPIC_API_KEY || '').trim(), modele: e.CLAUDE_MODEL || 'claude-sonnet-5-6', version: e.ANTHROPIC_VERSION || '2026-10-21', api: e.ANTHROPIC_URL || 'https://api.anthropic.com/v1/messages' },   // une clé collée avec un espace ou un retour à la ligne reste valable
  stripe: { cle: e.STRIPE_SECRET_KEY || '', webhook: e.STRIPE_WEBHOOK_SECRET || '', api: e.STRIPE_API || 'https://api.stripe.com/v1/' }, resend: { cle: e.RESEND_API_KEY || '', de: e.MAIL_FROM || 'Timinov <bonjour@timinov.online>' },
  overpass: (e.OVERPASS_URL || 'https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter').split(','), overpassJour: +(e.OVERPASS_MAX_JOUR || 100), overpassPause: +(e.OVERPASS_PAUSE ?? 10), radarJours: +(e.RADAR_JOURS || 30), communes: e.GEO_URL || 'https://geo.api.gouv.fr/communes', tuiles: e.TILES_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', indexnow: e.INDEXNOW_KEY || '',
  editeur: { nom: e.EDITEUR_NOM || 'Timothé Ramplou, entrepreneur individuel', siren: e.EDITEUR_SIREN || '925 107 740', adresse: e.EDITEUR_ADRESSE || '2455 route des Rives de l’Agoût, 81800 Coufouleux', courriel: e.EDITEUR_EMAIL || 'contact@timinov.online', hebergeur: e.HEBERGEUR || 'à compléter' },
};
C.sur = C.url.startsWith('https://');
for (const d of ['', 'medias', 'tmp']) mkdirSync(join(C.donnees, d), { recursive: true });
