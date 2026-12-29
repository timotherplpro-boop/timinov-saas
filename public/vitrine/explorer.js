import { pages, $, cherche, champCommune, demande, DEMO } from './commun.js';
import { faitCarte } from './carte.js';
import { METIERS, estime } from '../partage/metiers.js';
import { couleur } from './carte.js';
export function explorer(requete = location.search) {
pages();
const f = $('[data-ici]'), v = $('[name=ville]', f), q = $('[name=metier]', f), R = $('#resultat'), el = $('#carte'), nom = id => METIERS.find(m => m.id === id)?.nom || '', E = (t, x, c) => { const e = document.createElement(t); if (x !== undefined) e.textContent = x; if (c) e.className = c; return e; };
let carte; const vise = x => { document.querySelectorAll('.liste button').forEach(b => b.classList.toggle('la', b.dataset.s === x.source)); document.querySelector(`.liste [data-s="${x.source}"]`)?.scrollIntoView({ block: 'nearest' }); };
const dit = (...x) => R.replaceChildren(...x);
let ouvert; const voile = E('div', undefined, 'balayage'); voile.hidden = true; voile.append(E('i'), E('p')); const balaie = n => { voile.hidden = !n; if (n) { voile.lastChild.textContent = `Lecture de ${n}…`; el.append(voile); } };
async function va() {
  let c = v.commune; try { c ||= (await cherche(v.value))[0]; } catch (e) { dit(E('p', e.message)); return; } if (!c) { dit(E('p', 'Cette commune est introuvable. Essaie avec son code postal.')); return; }
  if (!c.lat) try { c = (await cherche(c.nom)).find(x => x.code === c.code) || c; } catch { } v.value = c.nom; v.commune = c; if (!DEMO) history.replaceState(null, '', `?ville=${encodeURIComponent(c.nom)}&code=${c.code}&metier=${q.value}`); carte.va(c); dit(E('p', `Je lis la carte de ${c.nom}. Ça peut prendre une dizaine de secondes.`, 'enlecture')); balaie(c.nom); const b = $('button', f); b.disabled = true;
  try {
    const x = await demande('POST', '/api/essai', { commune: c, quoi: q.value });
    balaie(); carte.montre(x.fiches); const n = x.fiches.length, L = E('div', undefined, 'liste'), a = E('a', 'Voir les téléphones et suivre mes appels', 'bouton'), F = E('div', undefined, 'fichecom'), P = E('div', undefined, 'filtres'), T = E('p', undefined, 'compte'), nb = E('b', '0'); a.href = '/app/inscription'; F.hidden = true;
    const ouvreFiche = y => { const [bas, haut] = estime({ metier: y.metier }), cr = E('a', 'Créer son site', 'bouton'), ft = E('span', nom(y.metier), 'pastille'); cr.href = '/app/inscription'; ft.style.setProperty('--c', couleur(y.metier)); F.replaceChildren(ft, E('b', y.nom), E('span', y.rue ? `${y.rue}, ${c.nom}` : c.nom), E('p', `${bas.toLocaleString('fr-FR')} à ${haut.toLocaleString('fr-FR')} €`, 'prixv'), E('small', 'prix de vente de repère'), cr); F.hidden = false; F.classList.remove('pose'); void F.offsetWidth; F.classList.add('pose'); };
    const liste = quoi => { const V = x.fiches.filter(y => !quoi || y.metier === quoi); L.replaceChildren(); V.slice(0, 60).forEach((y, k) => { const z = E('button'), pt = E('i'); z.type = 'button'; z.dataset.s = y.source; z.style.setProperty('--d', Math.min(k, 14) * 40 + 'ms'); pt.style.background = couleur(y.metier); z.append(pt, E('b', y.nom), E('span', [nom(y.metier), y.rue].filter(Boolean).join(', '))); z.addEventListener('click', () => { carte.vise(y); vise(y); ouvreFiche(y); }); L.append(z); }); return V; };
    ouvert = ouvreFiche; liste();
    const parMetier = new Map(); for (const y of x.fiches) parMetier.set(y.metier, (parMetier.get(y.metier) || 0) + 1);
    if (parMetier.size > 1) for (const [id, k] of [[null, n], ...[...parMetier].sort((u, w) => w[1] - u[1]).slice(0, 9)]) { const z = E('button'); z.type = 'button'; z.setAttribute('aria-pressed', String(!id)); if (id) z.style.setProperty('--c', couleur(id)); z.append(E('span', id ? nom(id) : 'Tous'), E('b', k)); z.addEventListener('click', () => { P.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', String(o === z))); F.hidden = true; carte.montre(liste(id), { cadre: false }); }); P.append(z); }
    T.append(nb, document.createTextNode(n ? ` ${n > 1 ? 'commerces' : 'commerce'} sans site indiqué à ${c.nom}` : ` commerce sans site indiqué à ${c.nom} pour ce métier`)); const t0 = performance.now(), monte = t => { const u = Math.min(1, (t - t0) / 900); nb.textContent = Math.round(n * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(monte); }; matchMedia('(prefers-reduced-motion:reduce)').matches ? nb.textContent = n : requestAnimationFrame(monte);
    dit(T, E('p', `Sur ${x.total} trouvés${x.enseignes ? `, dont ${x.enseignes} d’enseignes nationales` : ''}. Il te reste ${x.reste} recherche${x.reste > 1 ? 's' : ''} aujourd’hui.`), ...(n ? [P, F, L, a] : []));
  } catch (e) { balaie(); const a = E('a', 'Créer un compte gratuit', 'bouton'); a.href = '/app/inscription'; dit(E('p', e.message), a); } finally { b.disabled = false; }
}
const ouvre = () => { const P = DEMO?.plan; carte = faitCarte(el, { tuiles: el.dataset.tuiles, plan: P, ...(P ? { centre: [P.COMMUNE.lat, P.COMMUNE.lng], zoom: 14 } : {}), choisi: y => { vise(y); ouvert?.(y); } }); const u = new URLSearchParams(requete); if (u.get('metier')) q.value = u.get('metier'); if (u.get('ville')) { v.value = u.get('ville'); if (u.get('code')) v.commune = { nom: u.get('ville'), code: u.get('code') }; va(); } }; window.L ? ouvre() : addEventListener('load', ouvre);
f.addEventListener('submit', e => { e.preventDefault(); va(); });
}
if (!DEMO) explorer();
