// Routeur, lecture des corps, limites et en-têtes : rien d'autre que ce que Node fournit.
import { createReadStream, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extname, join, normalize, sep } from 'node:path';
import { C } from './config.js';

export class Erreur extends Error { constructor(statut, message, plus) { super(message); this.statut = statut; this.plus = plus; } }
const routes = [];
/** route('GET', '/api/sites/:id', fn) — fn(ctx) renvoie un objet (JSON), une chaîne (HTML) ou rien si elle a déjà répondu. */
export function route(methode, chemin, ...f) { const cles = [], re = new RegExp('^' + chemin.replace(/[.]/g, '\\.').replace(/:([a-z]+)/g, (_, c) => { cles.push(c); return '([^/]+)'; }) + '/?$'); routes.push({ methode, re, cles, f }); }

export const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.ico': 'image/x-icon' };
const hoteTuiles = (() => { try { const u = new URL(C.tuiles.replace(/\{.\}/g, 'a')); return `${u.origin} ${u.protocol}//*.${u.hostname.split('.').slice(-2).join('.')}`; } catch { return ''; } })();
const CSP = `default-src 'self'; img-src 'self' data: blob: ${hoteTuiles}; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' blob:; font-src 'self'; frame-src 'self' blob:; frame-ancestors 'self'; base-uri 'self'; form-action 'self' https://checkout.stripe.com https://billing.stripe.com; object-src 'none'`;
export function entetes(res, plus = {}) { const h = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)', 'Content-Security-Policy': CSP, ...(C.sur ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}), ...plus }; for (const [k, v] of Object.entries(h)) res.setHeader(k, v); }

export async function corps(req, max = 600e3) {
  const L = []; let n = 0; for await (const b of req) { n += b.length; if (n > max) throw new Erreur(413, 'Envoi trop lourd.'); L.push(b); } return Buffer.concat(L);
}
export async function json(req, max) { const b = await corps(req, max); if (!b.length) return {}; try { const x = JSON.parse(b.toString('utf8')); return x && typeof x === 'object' ? x : {}; } catch { throw new Erreur(400, 'Envoi illisible.'); } }

export function cookies(req) { return Object.fromEntries((req.headers.cookie || '').split(';').map(x => x.trim().split('=')).filter(x => x[1]).map(([k, v]) => [k, decodeURIComponent(v)])); }
/** Adresse du visiteur. En ligne, l'hébergeur la donne dans un en-tête ; ailleurs on ne croit que la connexion. */
export const ip = req => (C.sur && (String(req.headers['x-real-ip'] || '').trim() || String(req.headers['x-forwarded-for'] || '').split(',').pop().trim())) || req.socket.remoteAddress || '?';
const seaux = new Map(); setInterval(() => { const t = Date.now(); for (const [k, s] of seaux) if (s.fin < t) seaux.delete(k); }, 60e3).unref();
/** Au plus n fois par fenêtre de ms ; renvoie ce qu'il reste. */
export function limite(cle, n, ms, message = 'Trop d’essais. Réessaie un peu plus tard.') { const t = Date.now(); let s = seaux.get(cle); if (!s || s.fin < t) seaux.set(cle, s = { n: 0, fin: t + ms }); if (++s.n > n) throw new Erreur(429, message); return n - s.n; }

export function fichier(req, res, racine, chemin, { cache = 'public, max-age=3600' } = {}) {
  let p; try { p = normalize(join(racine, decodeURIComponent(chemin))); } catch { return false; } if (!p.startsWith(racine + sep)) return false; let s; try { s = statSync(p); } catch { return false; } if (!s.isFile()) return false;
  const etag = `"${s.size.toString(36)}-${s.mtimeMs.toString(36)}"`; res.setHeader('Content-Type', TYPES[extname(p).toLowerCase()] || 'application/octet-stream'); res.setHeader('Cache-Control', cache); res.setHeader('ETag', etag); res.setHeader('Accept-Ranges', 'bytes');
  if (req.headers['if-none-match'] === etag) { res.statusCode = 304; res.end(); return true; }
  let a = 0, z = s.size - 1; const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); if (r && (r[1] || r[2])) { a = r[1] ? +r[1] : Math.max(0, s.size - +r[2]); z = r[1] && r[2] ? Math.min(+r[2], s.size - 1) : s.size - 1; if (a > z) { res.statusCode = 416; res.setHeader('Content-Range', `bytes */${s.size}`); res.end(); return true; } res.statusCode = 206; res.setHeader('Content-Range', `bytes ${a}-${z}/${s.size}`); }
  res.setHeader('Content-Length', s.size ? z - a + 1 : 0); if (req.method === 'HEAD' || !s.size) { res.end(); return true; } createReadStream(p, { start: a, end: z }).on('error', () => res.destroy()).pipe(res); return true;
}

/** Trouve la route, vérifie l'origine des envois, met en forme la réponse et les erreurs. */
export async function traite(req, res, url, contexte) {
  const m = req.method === 'HEAD' ? 'GET' : req.method; let chemin = false;
  for (const r of routes) {
    const x = r.re.exec(url.pathname); if (!x) continue; chemin = true; if (r.methode !== m) continue;
    const c = { req, res, url, p: Object.fromEntries(r.cles.map((k, i) => [k, decodeURIComponent(x[i + 1])])), ...contexte };
    for (const f of r.f) { const s = await f(c); if (res.writableEnded || res.headersSent) return true; if (s !== undefined) { envoie(res, s); return true; } } if (!res.writableEnded) envoie(res, { ok: true }); return true;
  }
  if (chemin) throw new Erreur(405, 'Méthode non permise.'); return false;
}
export function envoie(res, s, statut) { if (statut) res.statusCode = statut; const txt = typeof s === 'string'; if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', txt ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8'); if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-store'); res.end(txt ? s : JSON.stringify(s)); }
/** Page d'un commerce : toujours redemandée, mais renvoyée seulement si elle a changé. */
export function enveloppe(req, res, html) { const e = `"${createHash('sha1').update(html).digest('base64url')}"`; res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate'); res.setHeader('ETag', e); res.setHeader('Content-Type', 'text/html; charset=utf-8'); if (req.headers['if-none-match'] === e) { res.statusCode = 304; return res.end(); } res.end(html); }
export const redirige = (res, vers, statut = 303) => { res.statusCode = statut; res.setHeader('Location', vers); res.end(); };
/** Un envoi doit venir de nos propres pages. */
export function memeOrigine({ req }) { const o = req.headers.origin; if (!o) { if (req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(req.headers['sec-fetch-site'])) throw new Erreur(403, 'Envoi refusé.'); return; } let h; try { h = new URL(o).host; } catch { h = ''; } if (h !== req.headers.host) throw new Erreur(403, 'Envoi refusé.'); }
