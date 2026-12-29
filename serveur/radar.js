// Trouve les commerces d'une commune dans OpenStreetMap et repère ceux qui n'y ont pas de site indiqué.
import { un, tous, fait } from './bdd.js';
import { C } from './config.js';
import { Erreur } from './http.js';
import { METIERS, FAMILLES, classe, metier } from '../partage/metiers.js';
import { sansAccent, distance, telJoli } from '../partage/outils.js';
const JOUR = 864e5, UA = `Timinov/1.0 (${C.url}; ${C.editeur.courriel})`;
const garde = (cle, ms) => { const x = un('SELECT contenu, quand FROM cache_recherche WHERE cle=?', cle); return x && Date.now() - x.quand < ms ? JSON.parse(x.contenu) : null; };
const range = (cle, v) => { fait('INSERT INTO cache_recherche(cle,contenu,quand) VALUES(?,?,?) ON CONFLICT(cle) DO UPDATE SET contenu=excluded.contenu, quand=excluded.quand', cle, JSON.stringify(v), Date.now()); return v; };
async function va(url, o = {}, ms = 30e3) { const r = await fetch(url, { ...o, headers: { 'User-Agent': UA, Accept: 'application/json', ...o.headers }, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`); return r.json(); }

const commune = x => ({ code: x.code, nom: x.nom, cp: x.codesPostaux?.[0] || '', dep: x.departement?.nom || '', lat: x.centre?.coordinates?.[1], lng: x.centre?.coordinates?.[0], habitants: x.population || 0 });
export async function communes(q) {
  q = String(q || '').trim().slice(0, 60); if (q.length < 2) return []; const cle = 'com:' + sansAccent(q).toLowerCase(), g = garde(cle, 90 * JOUR); if (g) return g;
  const cp = /^\d{5}$/.test(q) ? 'codePostal' : 'nom'; try { return range(cle, (await va(`${C.communes}?${cp}=${encodeURIComponent(q)}&fields=nom,code,codesPostaux,centre,population,departement&boost=population&limit=7`, {}, 8e3)).map(commune).filter(x => x.lat)); } catch (e) { console.error('communes', e.message); throw new Erreur(502, 'La liste des communes ne répond pas. Réessaie dans un instant.'); }
}
export async function communeIci(lat, lng) { try { return commune((await va(`${C.communes}?lat=${lat}&lon=${lng}&fields=nom,code,codesPostaux,centre,population,departement`, {}, 8e3))[0]); } catch { return null; } }

const filtres = quoi => { const L = quoi === 'tous' ? METIERS : FAMILLES[quoi] ? METIERS.filter(m => m.famille === quoi) : METIERS.filter(m => m.id === quoi), k = {}; for (const f of L.flatMap(m => m.osm)) { const [a, v] = f.split('='); (k[a] ??= new Set()).add(v); } return Object.entries(k).map(([a, v]) => `["${a}"~"^(${[...v].join('|')})$"]`); };
export const quoiValide = q => q === 'tous' || !!FAMILLES[q] || METIERS.some(m => m.id === q);
export const requete = (code, quoi) => `[out:json][timeout:40];area["ref:INSEE"="${code}"]["boundary"="administrative"]->.a;(${filtres(quoi).map(f => `nwr${f}["name"](area.a);`).join('')});out center 2500;`;
const compteur = { jour: '', n: 0 };
/** Le service public d'OpenStreetMap demande de rester sous une centaine de requêtes par jour : au-delà, il faut sa propre instance (OVERPASS_URL). */
async function overpass(q, essai) { const j = new Date().toISOString().slice(0, 10); if (compteur.jour !== j) Object.assign(compteur, { jour: j, n: 0 }); if (essai && compteur.n >= C.overpassJour * .4) throw new Erreur(429, 'Beaucoup de monde essaie le radar aujourd’hui. Avec un compte gratuit, ta recherche passe.'); if (++compteur.n > C.overpassJour) throw new Erreur(503, 'Le radar a fait beaucoup de recherches aujourd’hui. Les communes déjà cherchées restent disponibles, les nouvelles reviennent demain.'); let err;
  const debut = Date.now();
  for (let tour = 0; tour < 2; tour++) {                                  // souvent « trop occupé, attends dix secondes » : on attend, une fois
    if (tour) { if (Date.now() - debut > 30e3) break; await new Promise(ok => setTimeout(ok, C.overpassPause * 1000)); }
    for (const u of C.overpass) try { const r = await va(u, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) }, 45e3); if (/runtime error/i.test(r.remark || '')) throw new Error(r.remark); return r.elements || []; } catch (e) { err = e; console.error('overpass', e.message); }
  }
  throw new Erreur(502, 'La carte ne répond pas pour le moment. Réessaie dans une minute, ta recherche n’est pas comptée.', { cause: err?.message }); }

const lien = s => { try { return new URL(/^https?:/.test(s) ? s : 'https://' + s).href; } catch { return ''; } };
const compteFb = s => !s ? '' : /^https?:/.test(s) ? s : 'https://www.facebook.com/' + s.replace(/^@/, ''), compteIg = s => !s ? '' : /^https?:/.test(s) ? s : 'https://www.instagram.com/' + s.replace(/^@/, '');
/** Élément OpenStreetMap → fiche. Renvoie null si ce n'est pas un commerce qu'on sait servir. */
export function fiche(e, com) {
  const t = e.tags || {}, id = classe(t); if (!id || !t.name) return null; const w = [t.website, t['contact:website'], t.url, t['contact:url']].map(x => (x || '').split(';')[0].trim()).find(Boolean) || '', reseau = /facebook\.com|instagram\.com/i.test(w);
  return { source: `${e.type[0]}${e.id}`, nom: t.name.trim().slice(0, 80), metier: id, rue: [t['addr:housenumber'] || t['contact:housenumber'], t['addr:street'] || t['contact:street']].filter(Boolean).join(' '), cp: t['addr:postcode'] || t['contact:postcode'] || com?.cp || '', ville: t['addr:city'] || t['contact:city'] || com?.nom || '',
    tel: telJoli((t.phone || t['contact:phone'] || t.mobile || t['contact:mobile'] || '').split(';')[0]), courriel: (t.email || t['contact:email'] || '').split(';')[0].trim(), horaires: t.opening_hours || '', site: w && !reseau ? lien(w) : '', facebook: compteFb(t['contact:facebook'] || t.facebook || (/facebook/i.test(w) ? w : '')), instagram: compteIg(t['contact:instagram'] || t.instagram || (/instagram/i.test(w) ? w : '')),
    enseigne: !!(t['brand:wikidata'] || t['operator:wikidata']), lat: e.lat ?? e.center?.lat, lng: e.lon ?? e.center?.lon };
}
/** Commerces qui ont demandé à ne plus apparaître : retirés à chaque réponse, même quand la recherche était déjà gardée. */
export const cleNom = s => sansAccent(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function sansExclus(r) { const E = tous('SELECT cle, ville FROM exclus'); if (!E.length) return r; const non = f => E.some(e => e.cle === cleNom(f.nom) && (!e.ville || [f.ville, r.commune.nom].some(v => cleNom(v || '') === cleNom(e.ville)))), F = r.fiches.filter(f => !non(f)); return { ...r, fiches: F, total: r.total - (r.fiches.length - F.length) }; }
/** Résultat complet d'une recherche, gardé un mois et partagé entre les comptes. */
export const cherche = async (com, quoi, o) => sansExclus(await lis(com, quoi, o));
async function lis(com, quoi, { essai } = {}) {
  const cle = `radar:${com.code}:${quoi}`, g = garde(cle, C.radarJours * JOUR); if (g) return { ...g, dejaLa: true };
  const tout = garde(`radar:${com.code}:tous`, C.radarJours * JOUR), garderQuoi = f => quoi === 'tous' || f.metier === quoi || metier(f.metier).famille === quoi;
  let L; if (tout) L = tout.brut.filter(garderQuoi); else { const vus = []; L = []; for (const e of await overpass(requete(com.code, quoi), essai)) { const f = fiche(e, com); if (!f || f.lat == null || !garderQuoi(f)) continue; const n = sansAccent(f.nom).toLowerCase(); if (vus.some(v => v.n === n && distance(v, f) < 60)) continue; vus.push({ n, lat: f.lat, lng: f.lng }); L.push(f); } }
  const sans = L.filter(f => !f.site && !f.enseigne); return range(cle, { commune: com, quoi, quand: Date.now(), total: L.length, enseignes: L.filter(f => f.enseigne).length, fiches: sans, ...(quoi === 'tous' ? { brut: L } : {}) });
}

/* ---------- lien Google Maps collé : on lit ce que l'adresse contient, rien d'autre ---------- */
export function liLien(u) {
  let x; try { x = new URL(u); } catch { return null; } if (!/(^|\.)google\.[a-z.]+$/.test(x.hostname)) return null; const h = decodeURIComponent(x.href.replace(/\+/g, ' ')), nom = h.match(/\/place\/([^/@]+)/)?.[1] || x.searchParams.get('q') || x.searchParams.get('query') || '', p = h.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || h.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  return nom || p ? { nom: nom.split(',')[0].trim().slice(0, 80), lat: p ? +p[1] : null, lng: p ? +p[2] : null } : null;
}
export async function depuisLien(u) {
  let l = String(u || '').trim(), r = null; for (let k = 0; k < 4 && !(r = liLien(l)); k++) { let x; try { x = new URL(l); } catch { break; } if (!['maps.app.goo.gl', 'goo.gl', 'g.co'].includes(x.hostname) && !/(^|\.)google\.[a-z.]+$/.test(x.hostname)) break; const s = await fetch(x, { redirect: 'manual', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8e3) }).catch(() => null), v = s?.headers.get('location'); if (!v) break; l = new URL(v, x).href; }
  if (!r) throw new Erreur(400, 'Ce lien ne contient pas de commerce. Ouvre sa fiche sur Google Maps, puis copie l’adresse.');
  const f = { source: null, nom: r.nom || 'Commerce', metier: 'bureau', rue: '', cp: '', ville: '', tel: '', courriel: '', horaires: '', site: '', facebook: '', instagram: '', lat: r.lat, lng: r.lng };
  if (r.lat != null) { const com = await communeIci(r.lat, r.lng); if (com) Object.assign(f, { ville: com.nom, cp: com.cp });
    try { const n = m => new Set(sansAccent(m).toLowerCase().split(/[^a-z0-9]+/).filter(z => z.length > 2)), a = n(f.nom); let mieux = 0, el; for (const e of await overpass(`[out:json][timeout:12];nwr(around:70,${r.lat},${r.lng})["name"];out center 40;`)) { const b = n(e.tags.name), s = [...a].filter(z => b.has(z)).length / Math.max(1, a.size); if (s > mieux) { mieux = s; el = e; } } const g = mieux >= .5 && el && fiche(el, com); if (g) Object.assign(f, g, { nom: f.nom }); } catch { } }
  return f;
}
