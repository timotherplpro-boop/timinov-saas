// Le contenu d'un site : création depuis une fiche, nettoyage, liste de ce qu'il reste à confirmer.
import { metier, ACTIONS } from './metiers.js';
import { FILMS, legendes, PALETTES, STYLES, ECRITURES, reglages, photosMetier, photoLigne, illustre } from './modeles.js';
import { telJoli, horairesOsm, hexa, courrielOk } from './outils.js';

const LIEU = { bouche: 'La maison', beaute: 'Le salon', batiment: 'L’entreprise', roues: 'L’atelier', accueil: 'Le lieu', boutique: 'La boutique', sante: 'Le cabinet', service: 'L’agence', institut: 'L’institut', tatoueur: 'Le studio', photographe: 'Le studio', sport: 'La salle', autoecole: 'L’école', maroquinerie: 'L’atelier', cordonnier: 'L’atelier', couture: 'L’atelier', ceramiste: 'L’atelier', menuisier: 'L’atelier', vignoble: 'Le domaine', toiletteur: 'Le salon', bureau: 'L’équipe', caviste: 'La cave' };
const mots = (t, p) => t.replaceAll('{ville}', p.ville || 'votre ville').replaceAll('{nom}', p.nom || '');
/** Site complet à partir de la fiche du commerce. Rien d'inventé : pas de prix, pas d'avis, pas d'ancienneté. */
export function contenuDepuisFiche(p, choix = {}) {
  const m = metier(p.metier), r = { ...reglages(m.id), ...choix }, pal = PALETTES[r.palette] || PALETTES.graphite;
  return {
    v: 1, metier: m.id, style: r.style, ecriture: r.ecriture, palette: r.palette, couleurs: { fond: pal.fond, encre: pal.encre, accent: pal.accent }, film: r.film, legendes: legendes(r.film, m.id),
    nom: p.nom || 'Votre commerce', accroche: mots(m.a[(choix.variante || 0) % m.a.length], p), phrase: mots(m.s, p), action: m.act,
    tel: telJoli(p.tel), courriel: p.courriel || '', rue: p.rue || '', cp: p.cp || '', ville: p.ville || '', lat: p.lat ?? null, lng: p.lng ?? null, horaires: horairesOsm(p.horaires),
    offre: { titre: m.o[0], note: '', vedettes: '', items: m.o.slice(1).map(([nom, detail], k) => ({ nom, detail: mots(detail, p), prix: '', rubrique: '', photo: r.film ? '' : photoLigne(m.id, k) })) },
    apropos: { titre: LIEU[m.id] || LIEU[m.famille], texte: mots(m.p, p), photo: '', portrait: '', reperes: [] }, photos: r.film ? [] : photosMetier(m.id), avis: [], note: null, atouts: [], une: null, questions: [], exemple: false, credits: '', reseaux: { instagram: p.instagram || '', facebook: p.facebook || '', carte: p.lienCarte || '' },
    legal: { raison: '', siret: '', responsable: '' }, seo: { titre: '', description: '' },
  };
}
const T = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, n);
const url = s => { try { const u = new URL(/^https?:/i.test(s) ? s : 'https://' + s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch { return ''; } };
const media = s => /^(medias\/[a-z0-9]+\/[a-z0-9._-]+|films\/[a-z]+\/f\d{1,2}-l\.webp|blob:|data:image\/(webp|jpeg|png);base64,)/.test(s) ? String(s) : '';
/** Remet d'aplomb un contenu reçu du navigateur ou de l'IA : longueurs, listes, valeurs permises. */
export function nettoie(c, avant = {}) {
  c = c && typeof c === 'object' ? c : {}; const u = c.une && typeof c.une === 'object' ? c.une : {}, nt = c.note && typeof c.note === 'object' ? c.note : {}, liste = x => Array.isArray(x) ? x : []; const m = metier(c.metier || avant.metier), k = c.couleurs || {}, f = c.film === 'perso' || FILMS[c.film] ? c.film : null, o = c.offre || {}, a = c.apropos || {}, l = c.legal || {}, s = c.seo || {}, r = c.reseaux || {};
  return {
    v: 1, metier: m.id, style: STYLES[c.style] ? c.style : 'plein', ecriture: ECRITURES[c.ecriture] ? c.ecriture : 'ronde', palette: PALETTES[c.palette] ? c.palette : 'perso', couleurs: { fond: hexa(k.fond) || '#ffffff', encre: hexa(k.encre) || '#15171a', accent: hexa(k.accent) || '#15171a' },
    film: f, legendes: (Array.isArray(c.legendes) ? c.legendes : []).slice(0, 6).map(x => ({ titre: T(x?.titre, 40), texte: T(x?.texte, 140) })),
    nom: T(c.nom, 60) || 'Votre commerce', accroche: T(c.accroche, 70), phrase: T(c.phrase, 180), action: ACTIONS[c.action] ? c.action : m.act,
    tel: T(c.tel, 24), courriel: courrielOk(c.courriel) ? T(c.courriel, 120) : '', rue: T(c.rue, 120), cp: T(c.cp, 10), ville: T(c.ville, 60), lat: Number.isFinite(c.lat) ? c.lat : null, lng: Number.isFinite(c.lng) ? c.lng : null,
    horaires: (Array.isArray(c.horaires) ? c.horaires : []).slice(0, 10).map(x => ({ jours: T(x?.jours, 60), heures: T(x?.heures, 60) })).filter(x => x.jours || x.heures),
    offre: { titre: T(o.titre, 40), note: T(o.note, 200), vedettes: T(o.vedettes, 50), items: (Array.isArray(o.items) ? o.items : []).slice(0, 40).map(x => ({ nom: T(x?.nom, 60), detail: T(x?.detail, 140), prix: T(x?.prix, 20), rubrique: T(x?.rubrique, 30), photo: media(x?.photo || '') })).filter(x => x.nom) },
    apropos: { titre: T(a.titre, 40), texte: T(a.texte, 1200), photo: media(a.photo || ''), portrait: media(a.portrait || ''), reperes: liste(a.reperes).slice(0, 4).map(x => ({ valeur: T(x?.valeur, 12), libelle: T(x?.libelle, 40) })).filter(x => x.valeur && x.libelle) }, photos: (Array.isArray(c.photos) ? c.photos : []).slice(0, 12).map(x => ({ src: media(x?.src || ''), alt: T(x?.alt, 120) })).filter(x => x.src),
    avis: (Array.isArray(c.avis) ? c.avis : []).slice(0, 6).map(x => ({ texte: T(x?.texte, 400), auteur: T(x?.auteur, 40), source: T(x?.source, 40), quand: T(x?.quand, 30) })).filter(x => x.texte && x.auteur && x.source),
    note: T(nt.valeur, 4) && T(nt.source, 30) ? { valeur: T(nt.valeur, 4), nombre: T(nt.nombre, 9), source: T(nt.source, 30), lien: url(nt.lien || '') } : null,
    atouts: liste(c.atouts).slice(0, 6).map(x => T(x, 34)).filter(Boolean), une: T(u.titre, 60) ? { etiquette: T(u.etiquette, 34), titre: T(u.titre, 60), texte: T(u.texte, 300), prix: T(u.prix, 20), photo: media(u.photo || ''), alt: T(u.alt, 120) } : null,
    questions: liste(c.questions).slice(0, 8).map(x => ({ q: T(x?.q, 140), r: T(x?.r, 500) })).filter(x => x.q && x.r), exemple: c.exemple === true, credits: T(c.credits, 400),
    reseaux: { instagram: url(r.instagram || ''), facebook: url(r.facebook || ''), carte: url(r.carte || '') }, legal: { raison: T(l.raison, 100), siret: T(l.siret, 20), responsable: T(l.responsable, 80) }, seo: { titre: T(s.titre, 70), description: T(s.description, 170) },
  };
}
/** Ce qu'il reste à voir avec le commerçant. `bloque` : la mise en ligne attend ce point. */
export function aConfirmer(c) {
  const m = metier(c.metier), L = [], sansPrix = c.offre.items.filter(x => !x.prix).length;
  if (!c.tel && !c.courriel) L.push({ id: 'contact', champ: 'tel', texte: 'Un téléphone ou un e-mail pour recevoir les demandes', bloque: true });
  if (!c.courriel) L.push({ id: 'courriel', champ: 'courriel', texte: 'L’e-mail où arrivent les demandes du formulaire' });
  if (!c.horaires.length) L.push({ id: 'horaires', champ: 'horaires', texte: 'Les horaires d’ouverture' });
  if (!c.rue) L.push({ id: 'adresse', champ: 'rue', texte: 'L’adresse exacte' });
  if (sansPrix) L.push({ id: 'prix', champ: 'offre', texte: sansPrix === c.offre.items.length ? 'Les prestations et leurs prix' : `Le prix de ${sansPrix} ligne${sansPrix > 1 ? 's' : ''}` });
  if (c.film && c.film !== 'perso') L.push({ id: 'film', champ: 'film', texte: 'Le film est une illustration : ses phrases doivent aussi être vraies chez lui' });
  if (illustre(c)) L.push({ id: 'photos', champ: 'photos', texte: 'Les photos sont des illustrations : les siennes les remplacent dès qu’il en donne' });
  if (!c.legal.raison || !c.legal.siret) L.push({ id: 'legal', champ: 'legal', texte: 'Nom de l’entreprise et SIRET, pour les mentions légales', bloque: true });
  for (const q of m.q) L.push({ id: 'q' + L.length, texte: q, question: true });
  return L;
}
