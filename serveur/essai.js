// Réglage du rédacteur. Avec ESSAI_REDACTEUR=1, le serveur écrit au démarrage quelques sites d'exemple avec le vrai Claude
// et les range dans le journal, une ligne par morceau. Les commerces sont inventés : rien n'est publié ni enregistré.
import { ecrisSite } from './generation.js';

export const EXEMPLES = [
  { fiche: { nom: 'Au Pain levé', metier: 'boulangerie', ville: 'Gaillac', rue: '6 rue Portal', cp: '81600', horaires: 'Tu-Sa 07:00-19:00; Su 07:00-12:30' }, notes: 'Four à bois. Pain au levain le vendredi. Baguette 1,20 €. Tarte aux pralines le dimanche. Ouvert par Claire et Rémi en 2019.' },
  { fiche: { nom: 'Plomberie Vidal', metier: 'plombier', ville: 'Lavaur', rue: '', cp: '81500', tel: '05 36 49 00 21' }, notes: '' },
  { fiche: { nom: 'L’Atelier de Lise', metier: 'coiffeur', ville: 'Rabastens', rue: '12 place Saint-Michel', cp: '81800', horaires: 'Tu-Fr 09:00-18:30; Sa 09:00-16:00' }, notes: 'Coloration végétale. Coupe femme 32 €, coupe homme 19 €. Sans rendez-vous le mardi matin. Seule au salon, deux fauteuils.' },
  { fiche: { nom: 'Le Comptoir des Halles', metier: 'restaurant', ville: 'Albi', rue: '3 rue Émile Grand', cp: '81000', horaires: 'Tu-Sa 12:00-14:00,19:30-21:30' }, notes: 'Cuisine du marché, carte courte qui change chaque semaine. Formule du midi 19 €. Cassoulet le jeudi. Terrasse sous les platanes. 28 couverts. Vins de Gaillac au verre.' },
];

export async function essais() {
  for (const { fiche, notes } of EXEMPLES) {
    const trace = [], t = Date.now(); let r; try { r = await ecrisSite(fiche, {}, notes, trace); } catch (e) { console.log('ESSAI_REDACTEUR', JSON.stringify({ metier: fiche.metier, erreur: e.message })); continue; }
    const c = r.contenu, dit = (quoi, x) => console.log('ESSAI_REDACTEUR', JSON.stringify({ metier: fiche.metier, quoi, ...x }));
    dit('bilan', { par: r.par, alerte: r.alerte || '', secondes: Math.round((Date.now() - t) / 100) / 10, jets: trace });
    dit('textes', { accroche: c.accroche, phrase: c.phrase, apropos: c.apropos, seo: c.seo });
    dit('offre', { titre: c.offre.titre, items: c.offre.items.map(i => [i.nom, i.detail, i.prix].filter(Boolean).join(' | ')) });
  }
  console.log('ESSAI_REDACTEUR', JSON.stringify({ quoi: 'fin' }));
}
