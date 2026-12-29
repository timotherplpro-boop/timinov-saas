// Le socle de l'application : éléments, appels au serveur, écrans, messages, boîtes de dialogue.
export const CONF = window.TIMINOV || {};                                 // rempli par la démonstration
export const RACINE = new URL('../', import.meta.url).href;               // là où sont site/, films/ et fonts/
export const S = { compte: null, services: {} };
export { esc, euro, nombre, jour, pluriel, telJoli, telLien, mobile, courrielOk, slug, sansAccent } from '../partage/outils.js';
import { jour as _j } from '../partage/outils.js';

/** h('p.petit', { onclick }, 'texte', autre) : crée un élément. */
export function h(t, p, ...k) {
  const [nom, ...cl] = t.split('.'), e = document.createElement(nom || 'div'); if (cl.length) e.className = cl.join(' ');
  if (p !== null && p !== undefined && (typeof p !== 'object' || p.nodeType || Array.isArray(p))) { k.unshift(p); p = null; }
  let valeur; for (const [n, v] of Object.entries(p || {})) {
    if (v === undefined || v === null || v === false) continue; if (n.startsWith('on')) e.addEventListener(n.slice(2), v); else if (n === 'class') e.className = [e.className, v].filter(Boolean).join(' '); else if (n === 'value') valeur = v; else if (n === 'style') e.style.cssText = v;
    else if (typeof v === 'boolean' && n in e) e[n] = v; else e.setAttribute(n, v === true ? '' : v);
  }
  pose(e, k); if (valeur !== undefined) e.value = valeur; return e;
}
const pose = (e, k) => e.append(...k.flat(9).filter(x => x !== null && x !== undefined && x !== false && x !== '').map(x => x.nodeType ? x : String(x)));
export const mets = (e, ...k) => { e.replaceChildren(); pose(e, k); return e; };
export const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];

/* ---------- serveur ---------- */
export class Refus extends Error { constructor(m, statut, d = {}) { super(m); Object.assign(this, { statut }, d); } }
/** api('POST', '/api/…', {…}) ; pour un fichier : { fichier, progres(0..1) }. */
export async function api(m, c, corps, { fichier, progres } = {}) {
  if (CONF.api) return CONF.api(m, c, corps, { fichier, progres });
  if (fichier) return new Promise((ok, non) => { const x = new XMLHttpRequest(); x.open(m, c); x.setRequestHeader('Content-Type', 'application/octet-stream'); x.upload.onprogress = e => e.lengthComputable && progres?.(e.loaded / e.total); x.onerror = () => non(new Refus('L’envoi s’est arrêté. Vérifie ta connexion et recommence.', 0)); x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch { } x.status < 300 ? ok(j) : non(new Refus(j.erreur || 'L’envoi n’a pas marché.', x.status, j)); }; x.send(fichier); });
  let r; try { r = await fetch(c, { method: m, headers: corps === undefined ? {} : { 'Content-Type': 'application/json' }, body: corps === undefined ? undefined : JSON.stringify(corps) }); } catch { throw new Refus('Pas de réponse. Vérifie ta connexion.', 0); }
  const j = await r.json().catch(() => ({})); if (r.ok) return j; if (r.status === 401 && S.compte) { S.compte = null; va('/app/connexion'); } throw new Refus(j.erreur || 'Quelque chose a cassé. Réessaie.', r.status, j);
}
export async function rafraichis() { const r = await api('GET', '/api/moi'); S.compte = r.compte; S.services = r.services; document.dispatchEvent(new Event('compte')); return S.compte; }
export const credits = () => (S.compte?.credits || 0) + (S.compte?.recharge || 0);

/* ---------- écrans ---------- */
const E = []; let quitte = null, tour = 0; export let ici = CONF.demo ? CONF.depart || '/app' : location.pathname + location.search;
/** Déclare un écran. f(params, requete) renvoie un élément ; o.libre : sans compte ; o.plein : sans marges. */
export const ecran = (chemin, f, o = {}) => { const cles = []; E.push({ re: new RegExp('^' + chemin.replace(/:([a-z]+)/g, (_, c) => { cles.push(c); return '([^/]+)'; }) + '/?$'), cles, f, ...o }); };
export function va(c, { remplace } = {}) { if (CONF.demo) ici = c; else history[remplace ? 'replaceState' : 'pushState'](null, '', c); return affiche(); }
export const enSortant = f => { quitte = f; };
/** Lien vers un écran de l'application. */
export const vers = (c, p, ...k) => { if (p !== null && p !== undefined && (typeof p !== 'object' || p.nodeType || Array.isArray(p))) { k.unshift(p); p = {}; } return h('a', { href: CONF.demo ? '#' + (c.split('/')[2] || 'tableau').split('?')[0] : c, onclick: e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); va(c); }, ...p }, ...k); };
export async function affiche() {
  const n = ++tour; if (!CONF.demo) ici = location.pathname + location.search; const u = new URL(ici, 'http://x'), e = E.map(x => [x, x.re.exec(u.pathname)]).find(x => x[1]);
  if (quitte) { const f = quitte; quitte = null; try { f(); } catch (x) { console.error(x); } } document.querySelectorAll('dialog[open]').forEach(d => d.close());
  if (!e) return va('/app', { remplace: true }); const [x, m] = e; if (!x.libre && !S.compte) return va('/app/connexion' + (u.pathname === '/app' ? '' : '?suite=' + encodeURIComponent(ici)), { remplace: true });
  document.dispatchEvent(new CustomEvent('ecran', { detail: { chemin: u.pathname, plein: !!x.plein, libre: !!x.libre } })); const M = $('#ecran'), t = setTimeout(() => { if (n === tour) mets(M, h('p.patience', 'Un instant…')); }, 260); let el;
  try { el = await x.f(Object.fromEntries(x.cles.map((k, i) => [k, decodeURIComponent(m[i + 1])])), u.searchParams); } catch (err) { console.error(err); el = h('div.vide', h('h1', err.statut === 404 ? 'Rien à cette adresse.' : 'Ça n’a pas marché.'), h('p', err.message), vers('/app', { class: 'bouton' }, 'Revenir au tableau de bord')); }
  clearTimeout(t); if (n !== tour) return; mets(M, el); scrollTo(0, 0); const h1 = $('h1', M); document.title = (h1?.dataset.titre || h1?.textContent || 'Timinov') + ' · Timinov'; if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
}
if (!CONF.demo) addEventListener('popstate', affiche);

/* ---------- messages, dialogues ---------- */
let zone; export function dis(t, { action, faire, long } = {}) { zone ||= document.body.appendChild(h('div.annonces', { role: 'status', 'aria-live': 'polite' })); const e = h('div.annonce', h('p', t), action && h('button', { type: 'button', onclick: () => { e.remove(); faire(); } }, action)); (document.querySelector('dialog[open]') || document.body).append(zone); zone.append(e); setTimeout(() => e.remove(), long || (action ? 9000 : 4600)); }
export const oups = e => { console.error(e); dis(e.message || 'Quelque chose a cassé.', e.statut === 402 ? { action: 'Voir les offres', faire: () => va('/app/abonnement') } : {}); };
/** Ouvre une boîte. corps(ferme) renvoie le contenu ; la promesse rend ce que `ferme` a reçu. */
export function boite(titre, corps, { large } = {}) { return new Promise(ok => { let v; const d = h('dialog' + (large ? '.large' : ''), { 'aria-label': titre }), ferme = x => { v = x; d.close(); }; d.append(h('header', h('h2', titre), h('button.fermer', { type: 'button', 'aria-label': 'Fermer', onclick: () => d.close() }, '×'))); d.append(corps(ferme)); d.addEventListener('close', () => { d.remove(); ok(v); }); d.addEventListener('pointerdown', e => { d.dehors = e.target === d; }); d.addEventListener('click', e => { if (e.target === d && d.dehors) d.close(); }); document.body.append(d); d.showModal(); (d.querySelector('[autofocus]') || d.querySelector('input:not([type=hidden]),textarea,select') || d.querySelector('.bouton'))?.focus(); }); }
export const confirme = (titre, texte, oui, { danger } = {}) => boite(titre, f => h('div', h('p', texte), h('p.gestes', h('button.bouton' + (danger ? '.danger' : ''), { type: 'button', onclick: () => f(true) }, oui), h('button.bouton.clair', { type: 'button', onclick: () => f(false) }, 'Annuler'))));
export async function copie(t, quoi = 'Copié.') { try { await navigator.clipboard.writeText(t); dis(quoi); } catch { const a = h('textarea', { value: t, style: 'position:fixed;opacity:0' }); (document.querySelector('dialog[open]') || document.body).append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); ok ? dis(quoi) : boite('À copier', () => h('div', h('textarea', { rows: 6, readonly: true, value: t, autofocus: true, onfocus: e => e.target.select() }))); } }

/* ---------- formulaires ---------- */
let num = 0;
/** champ('Nom', { name, value, aide, type:'texte'|'long'|'choix', options }) */
export function champ(nom, { aide, type, options, large, suite, ...p } = {}) {
  const id = 'c' + ++num, a = type === 'long' ? h('textarea', { id, rows: 4, ...p }) : type === 'choix' ? h('select', { id, ...p }, options.map(o => Array.isArray(o) ? h('option', { value: o[0] }, o[1]) : o.nodeType ? o : h('option', { value: o }, o))) : h('input', { id, type: type || 'text', ...p }); if (type === 'choix' && p.value !== undefined) a.value = p.value;
  if (aide) a.setAttribute('aria-describedby', id + 'a'); return h('div.champ' + (large ? '.large' : ''), h('label', { for: id }, nom), a, suite, aide && h('p.aide', { id: id + 'a' }, aide));
}
/** Formulaire qui bloque son bouton pendant l'envoi et montre l'erreur près du champ. */
export function forme(p, envoi, ...k) {
  const mal = h('p.mal', { role: 'alert' }), f = h('form', { novalidate: true, ...p }, ...k, mal); f.addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); mal.textContent = ''; });
  f.addEventListener('submit', async e => { e.preventDefault(); const b = e.submitter || $('button[type=submit],button:not([type])', f); if (b?.disabled) return; mal.textContent = ''; const vide = $$('[required]', f).find(i => !i.checkValidity()); if (vide) { vide.setAttribute('aria-invalid', 'true'); mal.textContent = vide.validity.typeMismatch ? 'Cette adresse ne semble pas complète.' : vide.type === 'checkbox' ? 'Coche la case pour continuer.' : `Il manque : ${(vide.closest('.champ')?.querySelector('label')?.textContent || 'un champ').toLowerCase()}.`; vide.focus(); return; }
    if (b) { b.disabled = true; b.classList.add('attend'); } try { await envoi(Object.fromEntries(new FormData(f)), f, b); } catch (x) { console.error(x); mal.textContent = x.message; if (x.statut === 402) mal.append(' ', vers('/app/abonnement', 'Voir les offres')); const c = x.champ && f.elements[x.champ]; if (c?.focus) { c.setAttribute('aria-invalid', 'true'); c.focus(); } } finally { if (b) { b.disabled = false; b.classList.remove('attend'); } } });
  return f;
}
export const bouton = (t, onclick, cl = '', p = {}) => h('button.bouton' + cl, { type: 'button', onclick: async e => { const b = e.currentTarget; if (b.classList.contains('attend')) return; b.classList.add('attend'); try { await onclick(e); } catch (x) { oups(x); } finally { b.classList.remove('attend'); } }, ...p }, t);

/* ---------- dates ---------- */
const J = 864e5, minuit = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const heure = t => { const d = new Date(t); return `${d.getHours()} h${d.getMinutes() ? ' ' + String(d.getMinutes()).padStart(2, '0') : ''}`; };
/** « aujourd'hui », « demain à 10 h », « hier », « le 12 mars ». */
export function quand(t, avecHeure) { if (!t) return ''; const n = Math.round((minuit(t) - minuit(Date.now())) / J), d = n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n === -1 ? 'hier' : n > 1 && n < 7 ? new Intl.DateTimeFormat('fr-FR', { weekday: 'long' }).format(new Date(t)) : 'le ' + _j(t, new Date(t).getFullYear() === new Date().getFullYear() ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' }); return d + (avecHeure && new Date(t).getHours() ? ' à ' + heure(t) : ''); }
export const pourChamp = t => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
export const dansJours = (n, hh = 10) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(hh, 0, 0, 0); return d.getTime(); };
