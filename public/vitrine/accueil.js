import { pages, $, $$, DEMO, RACINE } from './commun.js';
import { couleur, dessinePlan } from './carte.js';
import * as V from '../partage/commune-exemple.js';
export function accueil() {
pages();

/* la fiche devient un site : chaque ligne passe à droite au rythme du film */
const s = $('.fabrique'), T = $$('.t', s), F = $$('[data-l]', s), dernier = $('[data-l="5"] dd', s);
const etapes = u => { s.classList.toggle('debut', u < .015); const k = Math.floor((u - .02) / .135); T.forEach((t, i) => t.classList.toggle('la', i <= k)); F.forEach((f, i) => f.classList.toggle('pris', i === Math.min(k, 5) && k >= 0)); const fini = k >= 5; if (dernier.dataset.f !== String(fini)) { dernier.dataset.f = fini; dernier.textContent = fini ? 'prêt à montrer' : 'aucun'; } };
etapes(0);
fetch(s.dataset.film + 'film.json').then(r => r.json()).then(film => { const go = () => { const f = new Film3({ track: s, canvas: $('canvas', s), film, base: s.dataset.film, ecransParSeconde: .25, surEtat: e => etapes(e.u) }); if (f.mode === 'fixe') { etapes(1); s.classList.add('fixe'); } }; window.Film3 ? go() : addEventListener('load', go); });

/* le plan de la commune inventée */
const p = $('#plan'), c = document.createElement('canvas'); p.append(c);
const M = 111320, kx = M * Math.cos(V.COMMUNE.lat * Math.PI / 180), dessine = () => { const w = p.clientWidth, h = p.clientHeight, d = Math.min(2, devicePixelRatio || 1), e = Math.max(w / 1300, h / 1050), vers = ([a, b]) => [w / 2 + (b - V.COMMUNE.lng) * kx * e, h / 2 - (a - V.COMMUNE.lat) * M * e]; c.width = w * d; c.height = h * d; const x = c.getContext('2d'); x.scale(d, d); dessinePlan(x, vers, e, V); $$('i,b', p).forEach(z => z.remove());
  V.FICHES.forEach((f, i) => { const [x1, y1] = vers([f.lat, f.lng]); if (x1 < 12 || y1 < 12 || x1 > w - 12 || y1 > h - 12) return; const z = document.createElement('i'); z.style.cssText = `left:${x1}px;top:${y1}px;background:${couleur(f.metier)};--d:${Math.round(Math.hypot(x1 - w / 2, y1 - h / 2) * 1.6)}ms`; p.append(z); });
  const mis = []; for (const f of V.FICHES) { const [x1, y1] = vers([f.lat, f.lng]); if (x1 < 40 || x1 > w - 230 || y1 < 40 || y1 > h - 40 || mis.some(q => Math.abs(q[1] - y1) < 74 && Math.abs(q[0] - x1) < 300) || mis.length > (w < 600 ? 3 : 5)) continue; mis.push([x1, y1]); const z = document.createElement('b'); z.textContent = f.nom; z.style.cssText = `left:${x1}px;top:${y1}px`; p.append(z); } };
dessine(); let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(dessine, 160); }); new IntersectionObserver((L, o) => L.forEach(e => { if (e.isIntersecting) { p.classList.add('la'); o.disconnect(); } }), { threshold: .25 }).observe(p);

/* métiers : l'image et le prix suivent le nom survolé */
const im = $('#m-image'), A = $$('.choix a');
const choisit = a => { A.forEach(x => x.classList.toggle('la', x === a)); const f = a.dataset.film, m = a.dataset.m; im.src = f ? `${RACINE}films/${f}/f${{ restaurant: 3, cafe: 3, maison: 1, piscine: 3, domaine: 3 }[f] ?? 2}-l.webp` : ''; im.hidden = !f; im.closest('figure').style.background = f ? '' : couleur(m); $('#m-phrase').textContent = a.dataset.a; $('#m-prix').textContent = a.dataset.prix; };
A.forEach(a => { a.addEventListener('pointerenter', () => choisit(a)); a.addEventListener('focus', () => choisit(a)); });
}
if (!DEMO) accueil();
