// Films fournis, styles de page, palettes et écritures.
import { metier } from './metiers.js';

/* l : [première image, dernière image, titre, texte]. La première image du film porte le nom du commerce. */
const F = (nom, genre, n, ouverture, l, credits, autres = {}) => ({ nom, genre, n, duree: Math.round(n / 25), ouverture, l, credits, autres });
export const FILMS = {
  cafe: F('Du grain à la tasse', 'Film tourné', 435, 46, [[64, 150, 'Le grain', 'Avant la tasse, il y a un feu et quelqu’un qui surveille.'], [168, 258, 'Le sachet', 'On le ferme pour garder l’odeur dedans.'], [286, 346, 'La tasse', 'Elle se boit chaude, assis si possible.'], [376, 435, 'La table', 'Il en reste une près de la fenêtre.']],
    'Films : Federico Molina, Raymond Petrik et cottonbro studio, sur Pexels ; Jakob Owens, sur Unsplash.'),
  restaurant: F('Du jardin à l’assiette', 'Photos en mouvement', 440, 46, [[66, 116, 'Le produit', 'Elle est mûre. C’est tout ce qu’on lui demande.'], [128, 234, 'Le couteau', 'La planche, la lame, et le jus qui reste dans la chair.'], [246, 296, 'L’assiette', 'Trois couleurs, un peu d’huile, du basilic.'], [306, 354, 'Le service', 'Elle part en salle pendant qu’elle est belle.'], [372, 440, 'Votre table', 'Il ne manque que vous.']],
    'Photographies : Lucas Lemoine, Chris Weiher, Lewis Wilson, Luna Wang, Or Hakim, The Design Lady, Molly Keesling, Trình Minh Thư, Sebastian Rurarz et Andreas Andreas Conrad, sur Unsplash.',
    { pizzeria: [null, null, null, null, ['Votre table', 'Le four est chaud, il ne manque que vous.']], snack: [null, null, null, ['Le comptoir', 'C’est prêt, on vous appelle.'], ['À vous', 'Sur place ou à emporter.']] }),
  domaine: F('Une longue table', 'Photos en mouvement', 300, 56, [[78, 134, 'L’après-midi', 'On dresse la table dehors.'], [148, 204, 'Le soir', 'Les bougies prennent le relais.'], [222, 300, 'La nuit', 'Tout le monde est là.']],
    'Photographies : Ian Edokov, Bruno Ngarukiye, M F et Matthew Buchanan, sur Unsplash.', { vignoble: [['L’après-midi', 'On sort les verres et les nappes.'], ['Le soir', 'La première bouteille est ouverte.'], null] }),
  piscine: F('De la pelouse au premier bain', 'Photos en mouvement', 330, 40, [[52, 100, 'On creuse', 'Quelques jours de terre et de bruit.'], [110, 158, 'On bâtit', 'Les murs, l’étanchéité, le revêtement.'], [172, 224, 'On remplit', 'L’eau monte, le jardin change.'], [246, 330, 'On en profite', 'Le soir aussi.']],
    'Photographies : Marvin Meyer, Built Robotics et R_ INVSCIMENTO, sur Unsplash ; étapes du chantier reconstituées par montage.',
    { paysagiste: [['On ouvre le sol', 'Le terrain d’abord, les plantes ensuite.'], ['On construit', 'Les bords, les niveaux, les matériaux.'], ['On met en eau', 'Le jardin trouve son centre.'], ['On en profite', 'Le soir aussi.']], macon: [['On terrasse', 'Le bon niveau, tout de suite.'], ['On monte', 'Droit, d’aplomb, étanche.'], ['On livre', 'Propre, prêt à servir.'], ['Vous habitez', 'Le chantier est oublié.']], immobilier: [['Le terrain', 'On imagine ce qu’il peut devenir.'], ['Le projet', 'On compte, on compare, on décide.'], ['La maison', 'Elle prend sa forme définitive.'], ['Le soir', 'C’est là qu’on sait si elle est la bonne.']] }),
  bijoux: F('De la pierre à la main', 'Photos en mouvement', 380, 46, [[66, 116, 'La pierre', 'Taillée pour attraper la lumière.'], [126, 176, 'Le feu', 'Le métal rougit, la monture prend.'], [186, 236, 'La main', 'Griffe après griffe.'], [246, 296, 'La bague', 'Elle est prête.'], [312, 380, 'Et puis', 'C’est à vous de jouer.']],
    'Photographies : Zdeněk Macháček, Niloofar Rah Nama, PRAHANT STUDIO, Sofia Maksymovych, Tahlia Doyle, Jacek Dylag, sour moha, Sabrianna et Shoham Avisrur, sur Unsplash.'),
  cuir: F('Du cuir au cartable', 'Photos en mouvement', 380, 46, [[66, 116, 'La coupe', 'Le cuir se coupe une seule fois.'], [126, 176, 'La couture', 'Deux aiguilles, un fil, le même trou.'], [186, 236, 'L’anse', 'C’est par là qu’on le prend, tous les jours.'], [246, 296, 'Le sac', 'Neuf, il sent encore l’atelier.'], [312, 380, 'Le temps', 'C’est après qu’il devient beau.']],
    'Photographies : Alexander Kirov, Cohen Berg, g ghz, Lifetime Leather, Kristian Bøgh, lutfi nur fauzi, Ilona Frey et Adam Wilson, sur Unsplash.', { cordonnier: [['La coupe', 'On reprend la semelle au couteau.'], ['La couture', 'Deux aiguilles, un fil, le même trou.'], ['Le cuir', 'Nourri, il retrouve sa couleur.'], ['La pièce', 'Réparée, elle repart avec vous.'], ['Le temps', 'Elle en a encore devant elle.']] }),
  maison: F('Une maison, du matin à la nuit', 'Scène 3D', 320, 60, [[84, 142, 'Le toit', 'À midi, c’est lui qui travaille.'], [160, 216, 'La prise', 'La voiture se recharge devant le garage.'], [236, 320, 'La nuit', 'La maison reste allumée.']],
    'Scène 3D réalisée par Timinov.', { couvreur: [['Le toit', 'Des tuiles droites, un faîtage qui tient.'], ['La gouttière', 'L’eau s’en va là où il faut.'], ['La nuit', 'Il peut pleuvoir.']], chauffagiste: [['Le toit', 'Le soleil fait sa part.'], ['La façade', 'Rien ne dépasse, tout est raccordé.'], ['La nuit', 'La machine est dehors, la chaleur est dedans.']] }),
  menuiserie: F('Sur l’établi', 'Scène 3D', 230, 50, [[78, 132, 'L’établi', 'Tout part de là.'], [150, 230, 'Le rabot', 'Un copeau, puis un autre.']], 'Scène 3D réalisée par Timinov.'),
  couture: F('À la machine', 'Scène 3D', 230, 50, [[78, 132, 'Les tissus', 'On touche avant de choisir.'], [150, 230, 'La machine', 'Le reste est une affaire de patience.']], 'Scène 3D réalisée par Timinov.'),
  ceramique: F('Autour du tour', 'Scène 3D', 230, 50, [[78, 132, 'Les étagères', 'Elles sèchent avant d’aller au four.'], [150, 230, 'Le tour', 'La terre monte entre les mains.']], 'Scène 3D réalisée par Timinov.'),
  velo: F('Sur le pied d’atelier', 'Scène 3D', 230, 50, [[78, 132, 'L’atelier', 'On fait tourner la roue, on écoute.'], [150, 230, 'La transmission', 'Propre, réglée, prête.']], 'Scène 3D réalisée par Timinov.'),
  photo: F('Sur fond de couleur', 'Scène 3D', 230, 50, [[78, 132, 'Le fond', 'Une couleur, une chaise, une lumière.'], [150, 230, 'La place', 'C’est la vôtre.']], 'Scène 3D réalisée par Timinov.'),
};
/** Légendes d'un film pour un métier. */
export const legendes = (film, idMetier) => { const f = FILMS[film]; if (!f) return []; const o = f.autres[idMetier] || []; return f.l.map(([, , t, x], k) => ({ titre: o[k]?.[0] ?? t, texte: o[k]?.[1] ?? x })); };
/** Un film fait avec la vidéo du commerce : le nom d'abord, puis trois légendes réparties. */
export const placesPerso = (n, combien = 3) => { const tete = Math.round(n * .14), pas = (n - tete) / combien; return { ouverture: tete, places: Array.from({ length: combien }, (_, k) => [Math.round(tete + k * pas + n * .05), k === combien - 1 ? n : Math.round(tete + (k + 1) * pas - n * .03)]) }; };

export const STYLES = {
  plein: { nom: 'Plein cadre', phrase: 'Le film prend tout l’écran, les textes passent dessus.', sans: 'Le nom en très grand, d’un bord à l’autre.' },
  carte: { nom: 'À la carte', phrase: 'Le film est posé sur la page, le texte à côté, comme un menu.', sans: 'Le nom d’un côté, ce qu’il propose de l’autre.' },
  direct: { nom: 'Direct', phrase: 'Le numéro et la demande en premier, le film ensuite.', sans: 'Le numéro se lit de l’autre côté de la rue.' },
};
export const ECRITURES = {
  franche: { nom: 'Franche', titre: 'Archivo', texte: 'Archivo', fichiers: ['archivo'] },
  ronde: { nom: 'Ronde', titre: 'Bricolage', texte: 'Figtree', fichiers: ['bricolage', 'figtree'] },
  livre: { nom: 'Livre', titre: 'Young Serif', texte: 'Hanken', fichiers: ['young-serif', 'hanken'] },
  fine: { nom: 'Fine', titre: 'Bodoni', texte: 'Hanken', fichiers: ['bodoni', 'hanken'] },
};
export const PALETTES = {
  tomate: { nom: 'Tomate', fond: '#ffffff', encre: '#1a1412', accent: '#c92a16' }, grain: { nom: 'Grain', fond: '#f1f0ee', encre: '#1e1512', accent: '#6f3a1d' }, bassin: { nom: 'Bassin', fond: '#f0f7f6', encre: '#0b2426', accent: '#0a7370' },
  nuit: { nom: 'Nuit d’été', fond: '#17223b', encre: '#ffffff', accent: '#ffc65c' }, satin: { nom: 'Satin', fond: '#ffffff', encre: '#20101a', accent: '#a3123f' }, cartable: { nom: 'Cartable', fond: '#f4f3f1', encre: '#23150e', accent: '#8f3d14' },
  pre: { nom: 'Pré', fond: '#f0f5ef', encre: '#14251a', accent: '#1c6b41' }, ciel: { nom: 'Ciel', fond: '#f1f6fc', encre: '#0d1c2d', accent: '#125cb8' }, graphite: { nom: 'Graphite', fond: '#eeeff0', encre: '#15171a', accent: '#15171a' },
  soleil: { nom: 'Soleil', fond: '#ffd64a', encre: '#1c1a14', accent: '#1c1a14' }, menthe: { nom: 'Menthe', fond: '#d9f0e5', encre: '#0f261b', accent: '#0c6241' }, petale: { nom: 'Pétale', fond: '#fbe7ec', encre: '#2b1018', accent: '#a70f45' },
};
const PAR_FILM = { cafe: 'grain', restaurant: 'tomate', domaine: 'nuit', piscine: 'bassin', bijoux: 'satin', cuir: 'cartable', maison: 'ciel', menuiserie: 'cartable', couture: 'pre', ceramique: 'tomate', velo: 'ciel', photo: 'graphite' };
const PAR_METIER = { barbier: 'soleil', coiffeur: 'graphite', onglerie: 'petale', institut: 'menthe', tatoueur: 'graphite', fleuriste: 'pre', garage: 'soleil', plombier: 'bassin', paysagiste: 'pre', boulangerie: 'soleil', boucherie: 'tomate', caviste: 'satin', bar: 'nuit', kine: 'menthe', osteo: 'menthe', sport: 'soleil', toiletteur: 'menthe', immobilier: 'ciel', vetements: 'graphite' };
const ECR = { bouche: 'livre', beaute: 'ronde', batiment: 'franche', roues: 'franche', accueil: 'livre', boutique: 'ronde', sante: 'ronde', service: 'ronde' };
const ECR_M = { bijouterie: 'fine', onglerie: 'fine', institut: 'fine', snack: 'franche', barbier: 'franche', tatoueur: 'franche', bar: 'ronde', reception: 'fine' };
const STY = { bouche: 'plein', beaute: 'carte', batiment: 'direct', roues: 'direct', accueil: 'plein', boutique: 'plein', sante: 'carte', service: 'plein' };
export function reglages(idMetier) { const m = metier(idMetier); return { style: STY[m.famille], ecriture: ECR_M[m.id] || ECR[m.famille], palette: PAR_METIER[m.id] || PAR_FILM[m.film] || 'graphite', film: m.film || null }; }

const VOISINES = { bouche: ['grain', 'nuit', 'tomate', 'cartable'], beaute: ['petale', 'menthe', 'graphite', 'satin'], batiment: ['graphite', 'bassin', 'ciel', 'soleil'], roues: ['graphite', 'ciel', 'soleil', 'cartable'], accueil: ['pre', 'grain', 'nuit', 'bassin'], boutique: ['satin', 'pre', 'graphite', 'petale'], sante: ['ciel', 'menthe', 'pre', 'graphite'], service: ['ciel', 'graphite', 'bassin', 'grain'] };
/** Trois rendus nettement différents pour un métier : mise en page, écriture, couleurs et accroche changent ensemble. */
export function propositions(idMetier) {
  const m = metier(idMetier), r = reglages(m.id), S3 = [r.style, ...Object.keys(STYLES).filter(s => s !== r.style)], E3 = [r.ecriture, ...Object.keys(ECRITURES).filter(e => e !== r.ecriture)], P3 = [r.palette, ...VOISINES[m.famille].filter(p => p !== r.palette)];
  return [0, 1, 2].map(k => ({ style: S3[k], ecriture: k ? E3[(k + m.id.length) % (E3.length - 1) + 1] : E3[0], palette: P3[k], film: r.film, variante: k }));
}

/** Photos d'illustration pour les métiers qui n'ont pas encore de film : elles ouvrent la page tant que le commerce n'a pas donné les siennes.
 *  alts : les vues générales (fichiers f0, f1… ou ceux nommés par `vues`). lignes : n° de la prestation de base → fichier, pour la liste en images. */
export const PHOTOS = {
  coiffeur: { dossier: 'pcoiffeur', alts: ['Brushing au séchoir et à la brosse ronde', 'Shampoing au bac'], lignes: { 2: 2, 4: 3, 5: 4 }, credits: 'Photographies : Adam Winger, Lindsay Cash, Lera Kogan, Gulom Nazarov et Mads Eneqvist, sur Unsplash.' },
  boulangerie: { dossier: 'pboulangerie', alts: ['Pains de campagne aux graines sur une table farinée', 'Vitrine de pains et de viennoiseries', 'Corbeille de pains'], lignes: { 0: 3, 2: 4, 3: 5 }, credits: 'Photographies : Wesual Click, Yeh Xintong, mohamed hassouna, Lee Milo, Conor Brown et Caramel, sur Unsplash.' },
  garage: { dossier: 'pgarage', alts: ['Une main tient une clé au-dessus d’un moteur', 'Deux mains serrent un écrou sur un châssis rouge'], lignes: { 1: 2, 2: 3, 3: 4 }, credits: 'Photographies : Christian Buehner, Nina Mercado, Benjamin Brunner, Enis Yavuz et set.sj, sur Unsplash.' },
  plombier: { dossier: 'pplombier', alts: ['Un plombier resserre le siphon sous un évier', 'Une douche à l’italienne en marbre, avec un pommeau de pluie noir'], vues: [0, 4], lignes: { 2: 2, 3: 3, 4: 1 }, credits: 'Photographies : Timur Shakerzianov, PAN XIAOZHEN, Clay Banks, Steven Ungermann et Zac Gudakov, sur Unsplash.' },
  fleuriste: { dossier: 'pfleuriste', alts: ['Seaux de roses, de pivoines et d’anémones devant la boutique'], credits: 'Photographies : Alisa Anton, sur Unsplash.' },
};
export const photosMetier = id => { const P = PHOTOS[id]; return P ? P.alts.map((alt, k) => ({ src: `films/${P.dossier}/f${P.vues ? P.vues[k] : k}-l.webp`, alt })) : []; };
/** La photo d'illustration de la k-ième prestation de base, ou rien. */
export const photoLigne = (id, k) => { const P = PHOTOS[id], n = P?.lignes?.[k]; return n === undefined ? '' : `films/${P.dossier}/f${n}-l.webp`; };
/** Vrai si ce contenu montre au moins une photo d'illustration du métier. */
export const illustre = c => { const P = PHOTOS[c.metier]; return !!P && [...c.photos.map(x => x.src), ...c.offre.items.map(x => x.photo), c.une?.photo, c.apropos.photo].some(x => x && x.startsWith(`films/${P.dossier}/`)); };
