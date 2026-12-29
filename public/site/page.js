/* Relie le film à la page : légendes, bouton de lecture, en-tête, horaires du jour, formulaire. */
(() => {
'use strict';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), doux = t => t * t * (3 - 2 * t);
const mode = document.body.dataset.mode, racine = document.documentElement; racine.classList.add('js');

async function film() {
  const piste = $('.film'); if (!piste) return; const ecran = $('.ecran', piste), b = $('.lire', piste), mot = $('span', b);
  let d; try { d = await (await fetch(piste.dataset.film + 'film.json')).json(); } catch { racine.classList.add('sans-film'); return; }
  const n = d.n, cadence = .26, F = 12; piste.style.setProperty('--ecrans', (n / d.fps * cadence).toFixed(3));
  const leg = $$('.legende', piste), plage = l => [+l.dataset.de, +l.dataset.a]; let der = -1, avant;
  const montre = s => {
    let m = 0; for (const l of leg) { const [a, z] = plage(l), e = a <= 0 ? 1 : borne((s.i - a) / F), f = z >= n - 1 ? 1 : borne((z - s.i) / F), v = doux(Math.min(e, f)); m = Math.max(m, v); l.classList.toggle('vue', v > .01); l.style.setProperty('--o', v.toFixed(3)); l.style.setProperty('--y', `${((e < 1 ? 1 - e : f < 1 ? f - 1 : 0) * 24).toFixed(1)}px`); if (l.classList.contains('ouverture')) racine.style.setProperty('--marque', (1 - v).toFixed(3)); }
    ecran.style.setProperty('--v', (.34 + .66 * m).toFixed(3)); b.style.setProperty('--p', (s.u * 100).toFixed(2) + '%');
    const e = s.lecture ? 2 : s.i > n - 3 ? 1 : 0; if (der !== e) { der = e; b.classList.toggle('joue', e === 2); mot.textContent = ['Lire le film', 'Revoir le film', 'Pause'][e]; b.setAttribute('aria-label', mot.textContent); }
  };
  const f = window.film = new Film3({ track: piste, canvas: $('canvas', piste), film: d, base: piste.dataset.film, ecransParSeconde: cadence, surEtat: montre });
  if (f.mode === 'fixe') { leg.forEach(l => l.classList.add('vue')); return; } montre({ i: f.tete, u: f.tete / (n - 1), lecture: 0 });
  b.addEventListener('pointerdown', () => { avant = f.lecture; }); b.addEventListener('click', () => { const l = avant ?? f.lecture; avant = undefined; l ? f.pause() : f.joue(); });
}

function entete() {
  const h = $('.haut'), p = $('.film') || $('.ouverture'); if (!h) return; const r = document.createElement('div');
  if (racine.classList.contains('s-direct')) { const t = $('.gestes .grand'); if (t) { r.className = 'rapide'; const a = document.createElement('a'), c = document.createElement('a'); a.className = c.className = 'bouton'; a.href = t.href; a.textContent = 'Appeler'; c.href = '#demande'; c.textContent = $('.haut .bouton[href^="#"]')?.textContent || $('.gestes .bouton')?.textContent || 'Écrire'; r.append(a, c); document.body.append(r); } }
  const ton = () => { h.dataset.sur = p && p.classList.contains('film') && p.getBoundingClientRect().bottom > 90 && p.getBoundingClientRect().top < 40 ? 'film' : 'page'; const q = $('#demande')?.getBoundingClientRect(); r.classList.toggle('la', scrollY > innerHeight * .7 && !(q && q.top < innerHeight && q.bottom > 0)); };
  addEventListener('scroll', ton, { passive: true }); addEventListener('resize', ton); ton();
}

const NJ = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], nu = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function contient(t, j) { const s = nu(t); if (/tous les jours|7 ?j/.test(s)) return true; let ok = false; const r = s.replace(/([a-z]+di|dimanche)\s*(?:au|a|-|–)\s*([a-z]+di|dimanche)/g, (x, a, z) => { let i = NJ.indexOf(a); const q = NJ.indexOf(z); if (i < 0 || q < 0) return x; for (let k = 0; k < 7; k++) { if (i === j) ok = true; if (i === q) break; i = (i + 1) % 7; } return ''; }); return ok || r.includes(NJ[j]); }
function horaires() {
  const h = $('[data-horaires]'); if (!h) return; let L; try { L = JSON.parse(h.dataset.horaires); } catch { return; } const j = (new Date().getDay() + 6) % 7, x = L.findIndex(l => contient(l.jours, j)); if (x < 0) return;
  $('.jour', h.parentNode).textContent = 'Aujourd’hui'; h.replaceChildren(L[x].heures); $$('.venir tbody tr')[x]?.classList.add('ici');
}

/* « Ouvert · jusqu'à 19 h » : lu dans les horaires de la page, à l'heure de Paris */
function etat() {
  const E = $$('[data-statut]'), h = $('[data-horaires]'); if (!E.length || !h) return; let L; try { L = JSON.parse(h.dataset.horaires); } catch { return; }
  const P = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' })), j = (P.getDay() + 6) % 7, m = P.getHours() * 60 + P.getMinutes();
  const plages = d => { const l = L.find(x => contient(x.jours, d)); if (!l || /ferm/i.test(l.heures)) return []; const t = [...l.heures.matchAll(/(\d{1,2})\s*h\s*(\d{2})?/g)].map(x => +x[1] * 60 + +(x[2] || 0)), R = []; for (let i = 0; i + 1 < t.length; i += 2) R.push([t[i], t[i + 1] <= t[i] ? t[i + 1] + 1440 : t[i + 1]]); return R; };
  const hm = t => { t %= 1440; return `${Math.floor(t / 60)} h${t % 60 ? ' ' + String(t % 60).padStart(2, '0') : ''}`; }, A = plages(j), ici = A.find(([a, z]) => m >= a && m < z); let txt = '';
  if (ici) txt = `Ouvert · jusqu’à ${hm(ici[1])}`; else { const ap = A.find(([a]) => a > m); if (ap) txt = `Fermé · ouvre à ${hm(ap[0])}`; else for (let k = 1; k <= 7 && !txt; k++) { const B = plages((j + k) % 7); if (B.length) txt = `Fermé · ouvre ${k === 1 ? 'demain' : NJ[(j + k) % 7]} à ${hm(B[0][0])}`; } }
  E.forEach(e => { e.hidden = !txt; e.textContent = txt; e.classList.toggle('ouvert', !!ici); });
}

/* les incontournables : la liste reste à l'écran, la ligne et l'image suivent le défilement */
function vedettes() {
  const s = $('.vedettes'); if (!s) return; const L = $$('ol li', s), I = $$('.images img', s), n = L.length; let k0 = -1;
  const va = k => { if (k === k0) return; k0 = k; L.forEach((l, i) => l.classList.toggle('ici', i === k)); I.forEach((l, i) => l.classList.toggle('ici', i === k)); };
  const suit = () => { const r = s.getBoundingClientRect(); va(Math.min(n - 1, Math.floor(borne(-r.top / Math.max(1, r.height - innerHeight)) * n))); };
  addEventListener('scroll', suit, { passive: true }); addEventListener('resize', suit); suit();
  if (mode !== 'edition') L.forEach((l, i) => l.addEventListener('click', () => { const r = s.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (i + .5) / n, behavior: 'smooth' }); }));
}

function formulaire() {
  const f = $('.demande form'); if (!f) return; const bilan = $('.bilan', f), bt = $('button', f), dit = (t, ok) => { bilan.textContent = t; if (ok) f.reset(); };
  const j = $('input[type=date]', f); if (j) { const d = new Date(); $$('input[type=date]', f).forEach(i => { i.min = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }); }
  f.addEventListener('input', e => e.target.removeAttribute('aria-invalid'));
  f.addEventListener('submit', async e => {
    e.preventDefault(); const faux = $$('[required]', f).filter(i => !i.checkValidity()); $$('[required]', f).forEach(i => faux.includes(i) ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'));
    if (faux.length) { dit('Il manque : ' + faux.map(i => i.closest('label').firstChild.textContent.trim().toLowerCase()).join(', ') + '.'); faux[0].focus(); return; }
    const d = Object.fromEntries(new FormData(f)); if (mode !== 'ligne') { dit('Ceci est une maquette : rien n’a été envoyé.'); return; }
    bt.disabled = true; try { const r = await fetch(f.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); const x = await r.json().catch(() => ({})); if (!r.ok) throw new Error(x.erreur || ''); dit('Demande envoyée. On vous répond dès que possible.', true); } catch (x) { dit(x.message || 'La demande n’est pas partie. Réessayez, ou appelez.'); } finally { bt.disabled = false; }
  });
}

function entrees() {
  if (mode === 'edition' || matchMedia('(prefers-reduced-motion:reduce)').matches || !('IntersectionObserver' in window)) return;
  const o = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('la'); o.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  for (const s of $$('main>section:not(.film):not(.ouverture):not(.vedettes)')) { if (s.getBoundingClientRect().top < innerHeight) continue; $$(':scope>h2,:scope>div>*,li,blockquote,form>*,tr,:scope>p', s).slice(0, 14).forEach((e, k) => { e.classList.add('entre'); e.style.setProperty('--d', Math.min(k, 7) * 65 + 'ms'); o.observe(e); }); }
}

/* éditeur : la page se met à jour sans se recharger, un clic sur un bloc ouvre son réglage */
if (mode === 'edition') {
  document.addEventListener('click', e => { const a = e.target.closest('a,button[type=submit]'), c = e.target.closest('[data-champ]'); if (a && !e.target.closest('.lire')) { e.preventDefault(); if (a.hash?.length > 1 && !c) $(a.hash)?.scrollIntoView({ behavior: 'smooth' }); } if (c) parent.postMessage({ timinov: 'champ', champ: c.dataset.champ }, '*'); }, true);
  addEventListener('message', e => {
    if (e.source !== parent || e.data?.timinov !== 'page') return; const n = new DOMParser().parseFromString(e.data.html, 'text/html');
    if ($('.film')?.dataset.film !== n.querySelector('.film')?.dataset.film || !!$('.ouverture:not(.legende)') !== !!n.querySelector('.ouverture:not(.legende)') || $$('[data-bloc]').map(x => x.dataset.bloc).join() !== [...n.querySelectorAll('[data-bloc]')].map(x => x.dataset.bloc).join()) { parent.postMessage({ timinov: 'recharge' }, '*'); return; }
    const garde = ['js', 'sans-film'].filter(x => racine.classList.contains(x)); racine.className = [n.documentElement.className, ...garde].join(' '); $('#teintes').textContent = n.querySelector('#teintes').textContent;
    n.querySelectorAll('[data-bloc]').forEach((x, k) => { const a = $$('[data-bloc]')[k]; if (x.dataset.bloc === 'film') { const A = $$('.legende', a), N = [...x.querySelectorAll('.legende')]; N.forEach((y, i) => { if (A[i]) for (const s of ['h1,h2', 'div']) { const p = $(':scope>' + s.split(',').join(',:scope>'), A[i]), q = y.querySelector(':scope>' + s.split(',').join(',:scope>')); if (p && q && p.innerHTML !== q.innerHTML) p.innerHTML = q.innerHTML; } }); return; } if (a.outerHTML !== x.outerHTML) a.replaceWith(document.importNode(x, true)); });
    horaires(); etat(); dispatchEvent(new Event('scroll')); dispatchEvent(new Event('resize'));
  });
  parent.postMessage({ timinov: 'prete' }, '*');
}
entete(); horaires(); etat(); vedettes(); formulaire(); entrees(); film();
})();
