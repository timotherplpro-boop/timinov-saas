// Réglage du rédacteur. Avec ESSAI_REDACTEUR=1, le serveur écrit au démarrage quelques sites d'exemple avec le vrai Claude
// et les range dans le journal, une ligne par morceau. Les commerces sont inventés : rien n'est publié ni enregistré.
// Une valeur ne sert qu'une fois (ESSAI_REDACTEUR=2, puis 3…) : un redémarrage ne refait pas les mêmes appels.
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { C } from './config.js';
import { ecrisSite } from './generation.js';

export const EXEMPLES = [
  { fiche: { nom: 'Garage du Pont', metier: 'garage', ville: 'Graulhet', rue: '41 avenue de l’Europe', cp: '81300', tel: '05 36 49 00 21', horaires: 'Mo-Fr 08:00-12:00,14:00-18:30' }, notes: 'Toutes marques. Vidange 79 €. Contrôle avant le contrôle technique. Véhicule de prêt sur réservation. Ouvert en 2008 par deux frères.' },
  { fiche: { nom: 'Cabinet Roques', metier: 'kine', ville: 'Lavaur', rue: '8 allée des Tilleuls', cp: '81500' }, notes: '' },
  { fiche: { nom: 'Les Fleurs d’Anaïs', metier: 'fleuriste', ville: 'Lisle-sur-Tarn', rue: '2 place Paul Saissac', cp: '81310', horaires: 'Tu-Sa 09:00-12:30,15:00-19:00; Su 09:00-12:30' }, notes: 'Fleurs de saison, une partie cueillie chez un producteur de Montans. Bouquets à partir de 15 €. Livraison à Lisle et Rabastens. Deuil et mariages sur commande.' },
  { fiche: { nom: 'L’Atelier de Lise', metier: 'coiffeur', ville: 'Rabastens', rue: '12 place Saint-Michel', cp: '81800', horaires: 'Tu-Fr 09:00-18:30; Sa 09:00-16:00' }, notes: 'Coloration végétale. Coupe femme 32 €, coupe homme 19 €. Sans rendez-vous le mardi matin. Seule au salon, deux fauteuils.' },
  { fiche: { nom: 'Le Comptoir des Halles', metier: 'restaurant', ville: 'Albi', rue: '3 rue Émile Grand', cp: '81000', horaires: 'Tu-Sa 12:00-14:00,19:30-21:30' }, notes: 'Cuisine du marché, carte courte qui change chaque semaine. Formule du midi 19 €. Cassoulet le jeudi. Terrasse sous les platanes. 28 couverts. Vins de Gaillac au verre.' },
];

export async function essais(tour = process.env.ESSAI_REDACTEUR || '1') {
  const marque = join(C.donnees, 'tmp', 'essai-redacteur-' + String(tour).replace(/[^a-z0-9]/gi, '').slice(0, 20)); if (existsSync(marque)) return; writeFileSync(marque, new Date().toISOString());
  for (const { fiche, notes } of EXEMPLES) {
    const trace = [], t = Date.now(); let r; try { r = await ecrisSite(fiche, {}, notes, trace); } catch (e) { console.log('ESSAI_REDACTEUR', JSON.stringify({ metier: fiche.metier, erreur: e.message })); continue; }
    const c = r.contenu, dit = (quoi, x) => console.log('ESSAI_REDACTEUR', JSON.stringify({ metier: fiche.metier, quoi, ...x }));
    dit('bilan', { par: r.par, alerte: r.alerte || '', secondes: Math.round((Date.now() - t) / 100) / 10, jets: trace });
    dit('textes', { accroche: c.accroche, phrase: c.phrase, apropos: c.apropos, seo: c.seo });
    dit('offre', { titre: c.offre.titre, items: c.offre.items.map(i => [i.rubrique && `[${i.rubrique}]`, i.nom, i.detail, i.prix].filter(Boolean).join(' | ')) });
    dit('rubriques', { atouts: c.atouts, une: c.une, reperes: c.apropos.reperes.map(r => `${r.valeur} ${r.libelle}`), questions: c.questions.map(q => `${q.q} → ${q.r}`) });
  }
  console.log('ESSAI_REDACTEUR', JSON.stringify({ quoi: 'fin' }));
}
