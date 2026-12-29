// La démonstration : le site public et l'application dans une seule page, sans serveur.
import { api, plan, montre } from './serveur.js';
const RACINE = new URL('../', import.meta.url).href, $ = s => document.querySelector(s), V = $('#vitrine'), A = $('#app'), cssV = $('#css-vitrine'), cssA = $('#css-app'), HOTE = 'https://timinov.exemple';
let pages, noyau, ou = 'site', muet = 0;
window.TIMINOV = { demo: true, api, plan, aller: u => va(u), ouvre: u => va(u) };
const noms = { '/app': 'tableau' }, hash = h => { if (location.hash.slice(1) === h) return; muet++; location.hash = h; };
const charge = (tag, p) => new Promise((ok, non) => { const e = Object.assign(document.createElement(tag), p); e.onload = ok; e.onerror = () => non(new Error('Fichier absent : ' + (p.src || p.href))); document.head.append(e); });
const actif = l => l.disabled || !l.sheet ? new Promise(ok => { l.addEventListener('load', ok, { once: true }); l.disabled = false; setTimeout(ok, 2500); }) : Promise.resolve();

/* ---------- le site public ---------- */
async function site(c) {
  const u = new URL(c, HOTE), p = u.pathname.replace(/(.)\/$/, '$1'); pages ||= await (await fetch(RACINE + 'demo/pages.json')).json(); const x = pages[p]; if (!x) return visionneuse(null);
  if (ou === 'app') { ou = 'site'; A.hidden = true; await actif(cssV); cssA.disabled = true; } document.body.className = x.c; V.hidden = false; $('#vitrine main').innerHTML = x.h.replaceAll('"/films/', `"${RACINE}films/`).replaceAll('"/vitrine/', `"${RACINE}vitrine/`); document.title = x.t + ' (démonstration)'; $('#bascule').textContent = 'Ouvrir l’application';
  document.querySelectorAll('.tete nav a').forEach(a => p.startsWith(a.getAttribute('href')) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); scrollTo(0, 0); hash(p === '/' ? 'accueil' : p.slice(1).replaceAll('/', '-')); await anime(p, u.search);
}
async function anime(p, requete) {
  if (p === '/') (await import('../vitrine/accueil.js')).accueil(); else if (p === '/explorateur') { if (!window.L) { await charge('link', { rel: 'stylesheet', href: RACINE + 'vitrine/carte/leaflet.css' }); await charge('script', { src: RACINE + 'vitrine/carte/leaflet.js' }); } (await import('../vitrine/explorer.js')).explorer(requete || '?ville=Vallorgue&code=00001&metier=tous'); } else (await import('../vitrine/commun.js')).pages();
}

/* ---------- l'application ---------- */
async function appli(c = '/app') {
  if (/inscription|connexion|mot-de-passe/.test(c)) c = '/app'; await actif(cssA); if (ou !== 'app') { ou = 'app'; V.hidden = true; $('#vitrine main').replaceChildren(); A.hidden = false; cssV.disabled = true; } $('#bascule').textContent = 'Voir le site';
  if (noyau) return noyau.va(c); window.TIMINOV.depart = c; noyau = await import('../app/noyau.js'); await import('../app/app.js');
}
document.addEventListener('ecran', e => { const p = e.detail.chemin.split('/'); hash(noms[e.detail.chemin] || (p[1] === 'commercant' ? 'sites' : p[2])); });

/* ---------- un site en grand ---------- */
async function visionneuse(html, nom = '') {
  document.querySelector('.visionneuse')?.remove(); if (!html) return; const d = document.createElement('div'); d.className = 'visionneuse'; d.innerHTML = '<header><b></b><div><button class="taille" aria-pressed="true">Ordinateur</button><button class="taille" aria-pressed="false">Téléphone</button><button class="ferme">Fermer</button></div></header>'; d.querySelector('b').textContent = nom; const f = document.createElement('iframe'); f.title = 'Site de ' + nom; f.srcdoc = html; d.append(f); document.body.append(d); document.documentElement.style.overflow = 'hidden';
  const ferme = () => { d.remove(); document.documentElement.style.overflow = ''; removeEventListener('keydown', touche); }, touche = e => { if (e.key === 'Escape') ferme(); }; addEventListener('keydown', touche); d.querySelector('.ferme').onclick = ferme; const T = [...d.querySelectorAll('.taille')]; T.forEach((b, k) => { b.onclick = () => { T.forEach(x => x.setAttribute('aria-pressed', String(x === b))); d.classList.toggle('tel', k === 1); f.srcdoc = f.srcdoc; }; }); d.querySelector('.ferme').focus();
}
async function va(u) {
  const x = new URL(u, HOTE), c = x.pathname, m = c.match(/^\/(s|apercu)\/([^/]+)/), e = c.match(/^\/exemples\/([a-z]+)$/); document.querySelectorAll('dialog[open]').forEach(d => d.close());
  if (m) { const s = montre(m[1], m[2]); if (!s) return; const { rendPage } = await import('../partage/rendu.js'); let h = rendPage(s.contenu, { base: RACINE, mode: 'apercu', hebergeur: 'indiqué à la mise en ligne' }); if (s.mode === 'ligne') h = h.replace(/<p class="bandeau">.*?<\/p>/, '').replace('data-mode="apercu"', 'data-mode="demo"'); return visionneuse(h, s.contenu.nom); }
  const mo = c.match(/^\/modeles\/([a-z]+)\/([012])$/); if (mo) { const [{ rendPage }, { modele }] = await Promise.all([import('../partage/rendu.js'), import('../partage/modele-exemple.js')]), ct = modele(mo[1], +mo[2]); return visionneuse(rendPage(ct, { base: RACINE, mode: 'apercu', hebergeur: 'indiqué à la mise en ligne' }).replace(/<p class="bandeau">.*?<\/p>/, '<p class="bandeau"><span>Modèle Timinov, commerce inventé.</span></p>'), ct.nom); }
  if (e) { pages ||= await (await fetch(RACINE + 'demo/pages.json')).json(); const p = pages[c]; return p && visionneuse(p.h.replaceAll('"/', `"${RACINE}`), p.t); }
  return /^\/(app|commercant)(\/|$)/.test(c) ? appli(c + x.search) : site(c + x.search);
}
document.addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented) return; const h = a.getAttribute('href'); if (h.startsWith('/') || h.startsWith(HOTE)) { e.preventDefault(); va(h).catch(x => console.error(x)); } });
$('#bascule').addEventListener('click', () => va(ou === 'app' ? '/' : '/app'));
const depuisHash = async () => { const h = location.hash.slice(1); if (['tableau', 'radar', 'prospects', 'sites', 'argumentaire', 'abonnement', 'compte'].includes(h)) return appli(h === 'tableau' ? '/app' : '/app/' + h); pages ||= await (await fetch(RACINE + 'demo/pages.json')).json(); const p = Object.keys(pages).find(k => k.slice(1).replaceAll('/', '-') === h && !k.startsWith('/exemples/')); if (p) return site(p); if (ou === 'app') return site('/'); };
addEventListener('hashchange', () => { if (muet) { muet--; return; } depuisHash(); });
if (location.hash.length > 1 && location.hash !== '#accueil') depuisHash(); else anime('/', '');
