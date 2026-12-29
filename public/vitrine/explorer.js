import { pages, $, cherche, champCommune, demande, DEMO } from './commun.js';
import { faitCarte } from './carte.js';
import { METIERS } from '../partage/metiers.js';
export function explorer(requete = location.search) {
pages();
const f = $('[data-ici]'), v = $('[name=ville]', f), q = $('[name=metier]', f), R = $('#resultat'), el = $('#carte'), nom = id => METIERS.find(m => m.id === id)?.nom || '', E = (t, x, c) => { const e = document.createElement(t); if (x !== undefined) e.textContent = x; if (c) e.className = c; return e; };
let carte; const vise = x => { document.querySelectorAll('.liste button').forEach(b => b.classList.toggle('la', b.dataset.s === x.source)); document.querySelector(`.liste [data-s="${x.source}"]`)?.scrollIntoView({ block: 'nearest' }); };
const dit = (...x) => R.replaceChildren(...x);
async function va() {
  let c = v.commune; try { c ||= (await cherche(v.value))[0]; } catch (e) { dit(E('p', e.message)); return; } if (!c) { dit(E('p', 'Cette commune est introuvable. Essaie avec son code postal.')); return; }
  if (!c.lat) try { c = (await cherche(c.nom)).find(x => x.code === c.code) || c; } catch { } v.value = c.nom; v.commune = c; if (!DEMO) history.replaceState(null, '', `?ville=${encodeURIComponent(c.nom)}&code=${c.code}&metier=${q.value}`); carte.va(c); dit(E('p', `Je lis la carte de ${c.nom}. Ça peut prendre une dizaine de secondes.`)); const b = $('button', f); b.disabled = true;
  try {
    const x = await demande('POST', '/api/essai', { commune: c, quoi: q.value });
    carte.montre(x.fiches); const n = x.fiches.length, L = E('div', undefined, 'liste'), a = E('a', 'Voir les téléphones et suivre mes appels', 'bouton'); a.href = '/app/inscription';
    for (const y of x.fiches.slice(0, 60)) { const z = E('button'); z.type = 'button'; z.dataset.s = y.source; z.append(E('b', y.nom), E('span', [nom(y.metier), y.rue].filter(Boolean).join(', '))); z.addEventListener('click', () => { carte.vise(y); vise(y); }); L.append(z); }
    dit(E('p', n ? `${n} ${n > 1 ? 'commerces' : 'commerce'} sans site indiqué à ${c.nom}` : `Aucun commerce sans site indiqué à ${c.nom} pour ce métier`, 'compte'), E('p', `Sur ${x.total} trouvés${x.enseignes ? `, dont ${x.enseignes} d’enseignes nationales` : ''}. Il te reste ${x.reste} recherche${x.reste > 1 ? 's' : ''} aujourd’hui.`), ...(n ? [a, L] : []));
  } catch (e) { const a = E('a', 'Créer un compte gratuit', 'bouton'); a.href = '/app/inscription'; dit(E('p', e.message), a); } finally { b.disabled = false; }
}
const ouvre = () => { const P = DEMO?.plan; carte = faitCarte(el, { tuiles: el.dataset.tuiles, plan: P, ...(P ? { centre: [P.COMMUNE.lat, P.COMMUNE.lng], zoom: 14 } : {}), choisi: vise }); const u = new URLSearchParams(requete); if (u.get('metier')) q.value = u.get('metier'); if (u.get('ville')) { v.value = u.get('ville'); if (u.get('code')) v.commune = { nom: u.get('ville'), code: u.get('code') }; va(); } }; window.L ? ouvre() : addEventListener('load', ouvre);
f.addEventListener('submit', e => { e.preventDefault(); va(); });
}
if (!DEMO) explorer();
