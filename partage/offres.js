// PRIX ET RÈGLES COMMERCIALES. Tout se change ici : l'application, la page tarifs et Stripe suivent.
// Montants en euros, TVA non applicable (franchise en base). Proposition de départ, à valider par Timinov.
export const OFFRES = [
  { id: 'decouverte', nom: 'Découverte', mois: 0, an: 0, credits: 30, enLigne: 0, phrase: 'Pour essayer sur ta ville.', points: ['30 crédits à l’inscription', 'Radar, prospection et maquettes à montrer', 'Pas de mise en ligne'] },
  { id: 'depart', nom: 'Départ', mois: 29, an: 290, credits: 120, enLigne: 3, phrase: 'Pour vendre tes premiers sites.', points: ['120 crédits par mois', '3 sites en ligne, hébergement compris', 'Vidéo du commerce transformée en film'] },
  { id: 'atelier', nom: 'Atelier', mois: 59, an: 590, credits: 350, enLigne: 15, conseil: true, phrase: 'Pour en vivre à côté, puis pour en vivre.', points: ['350 crédits par mois', '15 sites en ligne, hébergement compris', 'Nom de domaine du commerçant', 'Sans mention « réalisé avec Timinov »'] },
  { id: 'studio', nom: 'Studio', mois: 119, an: 1190, credits: 900, enLigne: 60, phrase: 'Pour une petite agence.', points: ['900 crédits par mois', '60 sites en ligne, hébergement compris', 'Nom de domaine du commerçant', 'Sans mention « réalisé avec Timinov »'] },
];
export const RECHARGES = [{ id: 'r60', credits: 60, prix: 12 }, { id: 'r200', credits: 200, prix: 35 }, { id: 'r600', credits: 600, prix: 89 }];
export const COUTS = { recherche: 1, site: 10, reecriture: 1, film: 5 };
export const REGLES = { rechercheGratuiteJours: 7, domaine: ['atelier', 'studio'], sansMention: ['atelier', 'studio'], filmPerso: ['depart', 'atelier', 'studio'] };
// La garantie engage Timinov : la passer à false la retire partout (site, application, conditions).
export const GARANTIE = { active: true, jours: 14, contacts: 20, demande: 7, remboursement: 14 };
export const offre = id => OFFRES.find(o => o.id === id) || OFFRES[0];
