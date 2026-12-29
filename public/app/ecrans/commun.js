// Morceaux partagés entre les écrans : étapes, contacts, liens de vérification, vignettes de site.
import { h, vers, va, api, champ, forme, boite, dis, bouton, quand, dansJours, pourChamp, telLien, RACINE, CONF, S } from '../noyau.js';
import { metier } from '../../partage/metiers.js';
import { rendPage } from '../../partage/rendu.js';
export const ETAPES = { a_contacter: 'À contacter', contacte: 'Contacté', rdv: 'Rendez-vous', maquette: 'Maquette montrée', vendu: 'Vendu', perdu: 'Sans suite' };
export const GENRES = { appel: 'Appel', visite: 'Visite', courriel: 'E-mail', message: 'Message' };
export const RESULTATS = { pas_de_reponse: 'Pas de réponse', rappeler: 'À rappeler', interesse: 'Intéressé', rdv: 'Rendez-vous pris', non: 'Non merci', ne_plus_contacter: 'Ne plus contacter' };
export const etape = e => h('span.etat.' + e, ETAPES[e]);
export const lieu = p => [metier(p.metier).nom, p.ville].filter(Boolean).join(', ');
export const ligneTel = (p, cl = '') => p.tel ? h('a' + cl, { href: 'tel:' + telLien(p.tel) }, p.tel) : null;
/** Recherches à faire avant d'appeler : elles s'ouvrent dans un autre onglet. */
export const verifs = p => { const q = encodeURIComponent([p.nom, p.ville].filter(Boolean).join(' ')); return [['Google', 'https://www.google.com/search?q=' + q], ['Google Maps', 'https://www.google.com/maps/search/' + q], ['Facebook', p.facebook || 'https://www.facebook.com/search/top?q=' + q], ['Annuaire des entreprises', `https://annuaire-entreprises.data.gouv.fr/rechercher?terme=${encodeURIComponent(p.nom)}${p.cp ? '&cp_dep=' + p.cp : ''}`]].map(([n, u]) => h('a', { href: u, target: '_blank', rel: 'noopener' }, n)); };

/** Noter ce qui vient de se passer. Renvoie le prospect à jour, ou rien si on ferme. */
export const note = (p, genre = 'appel') => boite(`Noter : ${p.nom}`, ferme => {
  let g = genre, r = null, t = null; const groupe = (nom, O, v, f) => h('fieldset.choix', h('legend', nom), Object.entries(O).map(([k, n]) => h('label', h('input', { type: 'radio', name: nom, value: k, checked: k === v, onchange: () => f(k) }), h('span', n))));
  const date = h('input', { type: 'datetime-local', name: 'rappel', onchange: e => { t = e.target.value ? new Date(e.target.value).getTime() : null; } }), pour = n => { t = n; date.value = pourChamp(n); }, zone = h('div.champ', { hidden: true }, h('span.nom', 'Quand ?'), h('p.puces', [['Demain matin', dansJours(1)], ['Dans deux jours', dansJours(2)], ['Dans une semaine', dansJours(7)]].map(([n, x]) => h('button', { type: 'button', onclick: () => pour(x) }, n))), date);
  return forme({}, async d => { if (!r) throw new Error('Choisis ce qui s’est passé.'); const x = await api('POST', `/api/prospects/${p.id}/contacts`, { genre: g, resultat: r, note: d.note, rappel: ['rappeler', 'rdv', 'interesse', 'pas_de_reponse'].includes(r) ? t : null }); dis(t && !zone.hidden ? `Noté. Rappel ${quand(t, true)}.` : 'Noté.'); ferme(x); },
    groupe('Comment', GENRES, g, k => { g = k; }), groupe('Résultat', RESULTATS, null, k => { r = k; const q = !['non', 'ne_plus_contacter'].includes(k); zone.hidden = !q; zone.querySelector('.nom').textContent = k === 'rdv' ? 'Le rendez-vous' : 'Quand revenir vers lui ?'; if (q && !t) pour(dansJours({ pas_de_reponse: 1, rappeler: 2, interesse: 2, rdv: 3 }[k])); }), zone, champ('Note', { name: 'note', type: 'long', rows: 3, maxlength: 1000, placeholder: 'Ses mots, le nom de la personne, ce qu’il a demandé' }), h('button.bouton', 'Enregistrer'));
});

/* ---------- vignette : la vraie page du site, réduite, sans ses scripts ---------- */
export const pageDe = (c, film, o = {}) => { const perso = c.film === 'perso' && film?.etat === 'pret'; return rendPage(c.film === 'perso' && !perso ? { ...c, film: null } : c, { base: RACINE, ...(perso ? { film: film.dossier, n: film.n } : {}), hebergeur: 'indiqué à la mise en ligne', ...o }); };
export function vignette(c, film, { l = 1280, H = 800, titre } = {}) {
  const b = h('div.vignette', { style: `aspect-ratio:${l}/${H}` }), pose = () => { const f = h('iframe', { title: titre || `Site de ${c.nom}`, tabindex: -1, 'aria-hidden': 'true', scrolling: 'no', style: `width:${l}px;height:${H}px` }); f.srcdoc = pageDe(c, film, { mode: 'edition' }).replace(/<script src[^>]*><\/script>/g, '').replace('data-mode="edition"', 'data-mode="vignette"'); b.replaceChildren(f); const r = () => { f.style.transform = `scale(${b.clientWidth / l})`; }; r(); new ResizeObserver(r).observe(b); };
  new IntersectionObserver((L, o) => L.forEach(e => { if (e.isIntersecting) { o.disconnect(); pose(); } }), { rootMargin: '300px' }).observe(b); return b;
}
/** Garde un commerce trouvé par le radar. */
export const garde = async f => { const p = await api('POST', '/api/prospects', f); dis(`${p.nom} est dans ta liste.`, { action: 'Voir', faire: () => va('/app/prospects/' + p.id) }); return p; };
export const maquette = (p, cl = '') => p.siteId || p.sites?.[0] ? vers('/app/sites/' + (p.siteId || p.sites[0].id), { class: 'bouton' + (cl ? ' ' + cl : '') }, 'Ouvrir la maquette') : vers('/app/sites/nouveau?prospect=' + p.id, { class: 'bouton' + (cl ? ' ' + cl : '') }, 'Faire la maquette');
export const copiable = t => t;
