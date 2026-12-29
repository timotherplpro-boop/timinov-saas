// Un modèle montré avec un commerce inventé : même contenu côté serveur et dans la démonstration.
import { metier } from './metiers.js';
import { propositions } from './modeles.js';
import { contenuDepuisFiche, nettoie } from './contenu.js';
import { FICHES } from './commune-exemple.js';
export function modele(idMetier, k = 0) {
  const m = metier(idMetier), P = propositions(m.id), c = P[Math.min(Math.max(+k || 0, 0), P.length - 1)];
  return nettoie(contenuDepuisFiche({ nom: FICHES.find(f => f.metier === m.id)?.nom || 'Maison ' + m.nom, metier: m.id, ville: 'Gaillac', rue: '12 place de la Halle', cp: '81600', tel: '0536490110', horaires: 'Tu-Sa 09:00-12:30,14:00-19:00', lat: 43.9007, lng: 1.8975 }, c));
}
