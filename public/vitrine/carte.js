// Carte des commerces, sur Leaflet. En démonstration, le fond est une commune inventée dessinée ici.
import { METIERS, FAMILLES } from '../partage/metiers.js';
const coul = Object.fromEntries(METIERS.map(m => [m.id, FAMILLES[m.famille].couleur]));
export const couleur = id => coul[id] || '#52606d';

/** Dessine le plan inventé sur une toile. `vers` transforme [lat, lng] en pixels, `ech` = pixels par mètre. */
export function dessinePlan(x, vers, ech, { ROUTES, ILOTS, RIVIERE }, sombre) {
  const trace = L => { x.beginPath(); L.forEach((p, i) => { const [a, b] = vers(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); }; x.lineJoin = x.lineCap = 'round';
  x.strokeStyle = '#bcd3ff'; x.lineWidth = Math.max(3, 34 * ech); trace(RIVIERE); x.stroke(); x.strokeStyle = '#fff'; for (const r of ROUTES) { x.lineWidth = Math.max(1, (r.w + 3) * ech * 1.5); trace(r.p); x.stroke(); } x.fillStyle = sombre || '#d5dcec'; if (ech > .12) for (const i of ILOTS) { trace(i); x.closePath(); x.fill(); }
}
export function faitCarte(el, { tuiles, plan, centre = [46.6, 2.4], zoom = 6, choisi } = {}) {
  const L = window.L, carte = L.map(el, { zoomControl: false, attributionControl: true, minZoom: 5 }).setView(centre, zoom); L.control.zoom({ position: 'bottomright' }).addTo(carte); carte.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  if (plan) { const G = L.GridLayer.extend({ createTile(c) { const t = document.createElement('canvas'), s = this.getTileSize(), d = Math.min(2, devicePixelRatio || 1); t.width = s.x * d; t.height = s.y * d; const x = t.getContext('2d'); x.scale(d, d); x.fillStyle = '#edf1f8'; x.fillRect(0, 0, s.x, s.y); const o = c.scaleBy(s), m = 40075016 * Math.cos(plan.COMMUNE.lat * Math.PI / 180) / 256 / 2 ** c.z; dessinePlan(x, p => { const q = carte.project(p, c.z); return [q.x - o.x, q.y - o.y]; }, 1 / m, plan); return t; } }); new G({ maxZoom: 19, attribution: 'Commune inventée' }).addTo(carte); }
  else L.tileLayer(tuiles, { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(carte);
  const groupe = L.layerGroup().addTo(carte), pts = new Map(), calme = matchMedia('(prefers-reduced-motion:reduce)').matches; let la;
  return {
    carte,
    montre(fiches, { cadre = true } = {}) { groupe.clearLayers(); pts.clear(); let k = 0; for (const f of fiches) { if (f.lat == null) continue; const m = L.marker([f.lat, f.lng], { icon: L.divIcon({ className: '', html: `<div class="pt${f.prospect ? ' garde' : ''}" style="background:${couleur(f.metier)};animation-delay:${Math.min(k++, 40) * 35 + (cadre && !calme ? 700 : 0)}ms"></div>`, iconSize: [16, 16] }), title: f.nom, alt: f.nom, riseOnHover: true }).addTo(groupe); m.on('click', () => { this.vise(f, false); choisi?.(f); }); pts.set(f.source || f.id, m); } if (cadre && pts.size) { const b = L.featureGroup([...pts.values()]).getBounds().pad(.12); calme ? carte.fitBounds(b, { maxZoom: 16 }) : carte.flyToBounds(b, { maxZoom: 16, duration: 1.1 }); } },
    vise(f, bouge = true) { la?.classList.remove('la'); la = pts.get(f?.source || f?.id)?.getElement()?.firstChild; la?.classList.add('la'); if (bouge && f?.lat != null) carte.panTo([f.lat, f.lng]); },
    marque(f) { pts.get(f.source || f.id)?.getElement()?.firstChild.classList.add('garde'); },
    va(c) { if (!c?.lat) return; groupe.clearLayers(); pts.clear(); calme ? carte.setView([c.lat, c.lng], 14) : carte.flyTo([c.lat, c.lng], 14, { duration: Math.min(2.6, .9 + carte.getCenter().distanceTo([c.lat, c.lng]) / 250000) }); }, taille() { carte.invalidateSize(); },
  };
}
