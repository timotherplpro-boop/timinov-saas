// Fabrique la page d'un commerce. Même code sur le serveur (mise en ligne) et dans l'éditeur (aperçu en direct).
import { esc, telJoli, telLien, surCouleur, lisible, melange, contraste, mobile } from './outils.js';
import { metier, ACTIONS } from './metiers.js';
import { FILMS, ECRITURES, placesPerso, PHOTOS, illustre as enIllustration } from './modeles.js';
import { reference } from './largeurs.js';

/** Un fond déjà coloré sert de couleur d'affiche ; un fond clair laisse la place à l'accent. */
const vive = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), m = Math.max(...v); return m > 0 && (m - Math.min(...v)) / m > .3; };
const para = t => esc(t).split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');

const CHAMPS = {
  jour: '<label>Jour<input type="date" name="Jour" required></label>', heure: '<label>Heure<input type="time" name="Heure" step="900" required></label>', couverts: '<label>Couverts<input type="number" name="Couverts" min="1" max="60" value="2" inputmode="numeric" required></label>',
  moment: '<label>Moment<select name="Moment"><option>Le matin</option><option>L’après-midi</option><option>En fin de journée</option></select></label>', arrivee: '<label>Arrivée<input type="date" name="Arrivée" required></label>', depart: '<label>Départ<input type="date" name="Départ" required></label>',
  personnes: '<label>Personnes<input type="number" name="Personnes" min="1" max="300" value="2" inputmode="numeric" required></label>', ville: '<label>Commune<input name="Commune" autocomplete="address-level2" required></label>', projet: '<label class="long">Votre demande<textarea name="Demande" rows="4" required></textarea></label>',
};
const presta = c => `<label>Prestation<select name="Prestation">${c.offre.items.map(x => `<option>${esc(x.nom)}</option>`).join('')}</select></label>`;

/**
 * @param c contenu nettoyé
 * @param o { v: version des fichiers de style et de script (les navigateurs les gardent un jour sur le domaine d'un commerce), base: préfixe des fichiers, film: dossier du film, n: images d'un film perso, url: adresse publique, envoi: adresse du formulaire, mode: 'ligne'|'apercu'|'edition', mention: afficher « réalisé avec Timinov », hebergeur }
 */
/** Le quartier du commerce : une mosaïque de tuiles centrée sur lui, sans bibliothèque de carte. */
function planLieu(lat, lng, tuiles = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png') {
  const z = 16, n = 2 ** z, x = (lng + 180) / 360 * n, y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n, X = Math.floor(x), Y = Math.floor(y); let t = '';
  for (let dy = -1; dy <= 1; dy++) for (let dx = -3; dx <= 2; dx++) t += `<img src="${tuiles.replace('{z}', z).replace('{x}', X + dx).replace('{y}', Y + dy)}" alt="" loading="lazy" width="256" height="256" style="left:${Math.round((X + dx - x) * 256)}px;top:${Math.round((Y + dy - y) * 256)}px">`;
  return `<div class="plan-lieu" role="img" aria-label="Plan du quartier"><div>${t}</div><i></i><small>© les contributeurs d’<a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">OpenStreetMap</a></small></div>`;
}
export function rendPage(c, o = {}) {
  const m = metier(c.metier), b = o.base || '', mode = o.mode || 'ligne', edite = mode === 'edition', ch = k => edite ? ` data-champ="${k}"` : '', ecr = ECRITURES[c.ecriture] || ECRITURES.ronde;
  const { fond, encre, accent } = c.couleurs, encreOk = contraste(encre, fond) >= 4.5 ? encre : lisible(encre, fond, 7), lien = lisible(accent, fond, 4.5), champ = melange(fond, encreOk, .07);
  const perso = c.film === 'perso', F = perso ? null : FILMS[c.film], dossier = c.film ? b + (o.film || (perso ? '' : `films/${c.film}/`)) : '', P = perso ? placesPerso(o.n || 300, Math.max(1, c.legendes.length)) : F && { ouverture: F.ouverture, places: F.l.map(l => [l[0], l[1]]) };
  const A = ACTIONS[c.action], lieu = [c.rue, [c.cp, c.ville].filter(Boolean).join(' ')].filter(Boolean), tel = c.tel && telJoli(c.tel), titre = c.seo.titre || `${c.nom}, ${m.nom.toLowerCase()}${c.ville ? ' à ' + c.ville : ''}`, desc = c.seo.description || `${c.phrase} ${tel ? 'Téléphone : ' + tel + '.' : ''}`.trim();
  const itin = c.reseaux.carte || (c.lat != null ? `https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lng}#map=18/${c.lat}/${c.lng}` : lieu.length ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(lieu.join(' '))}` : '');
  const cta = (x = '') => `<a class="bouton ${x}" href="#demande"${ch('action')}>${esc(A.libelle)}</a>`, appel = (x = '') => tel ? `<a class="${x}" href="tel:${telLien(tel)}"${ch('tel')}>${esc(tel)}</a>` : '';
  const im = x => /^(blob|data):/.test(x) ? x : b + x;
  const vue = (k, alt = '') => `<picture><source media="(max-aspect-ratio: 43/50)" srcset="${dossier}f${k}-p.webp"><img src="${dossier}f${k}-l.webp" alt="${esc(alt)}" loading="lazy"></picture>`;

  const film = !c.film ? '' : `<section class="film" data-bloc="film" data-film="${dossier}" aria-label="Film de présentation">
  <div class="ecran"${ch('film')}>
    <picture class="affiche"><source media="(max-aspect-ratio: 43/50)" srcset="${dossier}a-p.webp"><img src="${dossier}a-l.webp" alt="" fetchpriority="high"></picture>
    <canvas aria-hidden="true"></canvas><div class="voile"></div>
    <div class="legende ouverture vue" data-de="0" data-a="${P.ouverture}" style="--o:1">${vue(0)}${c.style === 'direct' ? `<h2${ch('nom')}>${esc(c.nom)}</h2>` : `<h1${ch('nom')}>${esc(c.nom)}</h1>`}<div><p class="accroche"${ch('accroche')}>${esc(c.accroche)}</p><p${ch('phrase')}>${esc(c.phrase)}</p></div></div>
    ${P.places.map(([de, a], k) => c.legendes[k] ? `<div class="legende" data-de="${de}" data-a="${a}">${vue(Math.min(4, k + 1))}<h2${ch('legendes.' + k)}>${esc(c.legendes[k].titre)}</h2><div><p>${esc(c.legendes[k].texte)}</p>${k === P.places.length - 1 ? cta() : ''}</div></div>` : '').join('\n    ')}
    <button class="lire" type="button" aria-label="Lire le film"><i></i><span>Lire le film</span></button>
  </div>
</section>`;

  /* sans film : trois affiches typographiques, avec la première photo dès qu'il y en a une */
  const p0 = c.photos[0], photo0 = p0 ? `<img class="grande" src="${esc(im(p0.src))}" alt="${esc(p0.alt)}">` : '', nomH1 = `<h1${ch('nom')}>${esc(c.nom)}</h1>`, dits = `<p class="accroche"${ch('accroche')}>${esc(c.accroche)}</p><p${ch('phrase')}>${esc(c.phrase)}</p>`;
  const affiche = {
    plein: () => `${photo0}${p0 ? '<div class="voile"></div>' : ''}<div class="dits">${dits}</div><p class="gestes">${appel('grand')}${cta()}</p>${nomH1}`,
    carte: () => `<div class="dits">${nomH1}${dits}<p class="gestes">${appel('grand')}${cta()}</p></div>${photo0 || `<ul${ch('offre')}>${c.offre.items.slice(0, 8).map(x => `<li>${esc(x.nom)}${x.prix ? `<em>${esc(x.prix)}</em>` : ''}</li>`).join('')}</ul>`}`,
    direct: () => `${nomH1}<div class="dits">${tel ? dits : `<p${ch('phrase')}>${esc(c.phrase)}</p>`}</div>${tel ? `<p class="numero">${appel()}</p>` : `<p class="numero mots"${ch('accroche')}>${esc(c.accroche)}</p>`}<p class="gestes">${cta()}</p>${photo0}`,
  };
  const ouverture = !c.film ? `<section class="ouverture seule o-${c.style}${p0 ? ' image' : ''}" data-bloc="ouverture">
  ${affiche[c.style]()}
</section>` : c.style === 'direct' ? `<section class="ouverture" data-bloc="ouverture">
  <h1${ch('accroche')}>${esc(c.accroche)}</h1>
  <div><p class="accroche"${ch('phrase')}>${esc(c.phrase)}</p><p class="gestes">${appel('grand')}${cta()}</p></div>
</section>` : '';

  const pratique = `<section class="pratique" data-bloc="pratique" aria-label="Informations pratiques">
  ${c.horaires.length ? '<p class="statut" data-statut hidden></p>' : ''}
  ${lieu.length ? `<p${ch('rue')}><b>Où</b>${lieu.map(esc).join('<br>')}</p>` : ''}
  ${c.horaires.length ? `<p${ch('horaires')}><b class="jour">Horaires</b><span class="heures" data-horaires='${esc(JSON.stringify(c.horaires))}'>${esc(c.horaires[0].jours)}<br>${esc(c.horaires[0].heures)}</span></p>` : ''}
  ${tel ? `<p><b>Téléphone</b>${appel()}</p>` : c.courriel ? `<p${ch('courriel')}><b>Écrire</b><a href="mailto:${esc(c.courriel)}">${esc(c.courriel)}</a></p>` : ''}
</section>`;

  const prix = c.offre.items.some(x => x.prix), I = c.offre.items.map((x, k) => ({ ...x, k })), rubs = [...new Set(I.map(x => x.rubrique).filter(Boolean))];
  const ligne = x => `<li${ch('offre.' + x.k)}><b>${esc(x.nom)}</b><span>${esc(x.detail)}</span>${prix ? `<em>${esc(x.prix)}</em>` : ''}</li>`;
  const offre = rubs.length >= 2 ? `<section class="offre complete${prix ? ' avec-prix' : ''}" id="offre" data-bloc="offre">
  <h2${ch('offre')}>${esc(c.offre.titre)}</h2>
  <div class="rubriques">${[...rubs, ''].map(r => { const L = I.filter(x => x.rubrique === r); return L.length ? `<div>${r ? `<h3>${esc(r)}</h3>` : rubs.length ? '<h3>Et aussi</h3>' : ''}<ul>${L.map(ligne).join('')}</ul></div>` : ''; }).join('')}</div>
  ${c.offre.note ? `<p class="note"${ch('offre')}>${esc(c.offre.note)}</p>` : ''}
</section>` : `<section class="offre${prix ? ' avec-prix' : ''}" id="offre" data-bloc="offre">
  <h2${ch('offre')}>${esc(c.offre.titre)}</h2>
  <ul>${I.map(ligne).join('')}</ul>
  ${c.offre.note ? `<p class="note"${ch('offre')}>${esc(c.offre.note)}</p>` : ''}
</section>`;

  /* les incontournables : la liste reste à l'écran, l'image change avec la ligne */
  const V = I.filter(x => x.photo).slice(0, 6);
  const vedettes = V.length >= 3 ? `<section class="vedettes${m.famille === 'bouche' ? ' rond' : ''}" data-bloc="vedettes" style="--n:${V.length}" aria-label="${esc(c.offre.vedettes || 'En détail')}">
  <div class="scene">
    <p class="titre"${ch('offre')}>${esc(c.offre.vedettes || 'En détail')}</p>
    <ol>${V.map((x, k) => `<li${k ? '' : ' class="ici"'}${ch('offre.' + x.k)}><b>${esc(x.nom)}</b><small>${x.prix ? `<em>${esc(x.prix)}</em>` : ''}<span>${esc(x.detail)}</span></small></li>`).join('')}</ol>
    <div class="images">${V.map((x, k) => `<img${k ? '' : ' class="ici"'} src="${esc(im(x.photo))}" alt="${esc(x.nom)}" loading="lazy">`).join('')}</div>
  </div>
</section>` : '';

  /* à la une : le plat du jour, la nouveauté, l'offre du moment */
  const U = c.une?.titre ? c.une : null, une = U ? `<section class="une${U.photo ? '' : ' sans-image'}" data-bloc="une"${ch('une')}>
  ${U.photo ? `<img src="${esc(im(U.photo))}" alt="${esc(U.alt || U.titre)}" loading="lazy">` : ''}
  <div class="carton">${U.etiquette ? `<p class="etiquette">${esc(U.etiquette)}</p>` : ''}<h2>${esc(U.titre)}</h2>${U.texte ? `<p>${esc(U.texte)}</p>` : ''}<p class="bas">${U.prix ? `<b>${esc(U.prix)}</b>` : ''}<a class="bouton" href="#demande">${esc(A.libelle)}</a></p></div>
</section>` : '';

  const Ap = c.apropos, illustre = Ap.photo ? null : c.photos[c.film ? 0 : 1];
  const apropos = Ap.texte ? `<section class="maison${Ap.photo || illustre || c.film ? '' : ' sans-image'}" id="maison" data-bloc="maison">
  ${Ap.photo ? `<img src="${esc(im(Ap.photo))}" alt="" loading="lazy">` : illustre ? `<img src="${esc(im(illustre.src))}" alt="${esc(illustre.alt)}" loading="lazy">` : c.film ? vue(Math.min(2, (F ? F.l.length : 3))) : ''}
  <div${ch('apropos')}><h2>${esc(Ap.titre)}</h2>${para(Ap.texte)}${Ap.reperes.length ? `<dl class="reperes">${Ap.reperes.map(x => `<div><dt>${esc(x.valeur)}</dt><dd>${esc(x.libelle)}</dd></div>`).join('')}</dl>` : ''}${Ap.portrait ? `<img class="portrait" src="${esc(im(Ap.portrait))}" alt="" loading="lazy">` : ''}</div>
</section>` : '';

  const reste = c.photos.filter(x => x !== illustre && !(ouverture && !c.film && x === c.photos[0]));
  const photos = reste.length ? `<section class="photos n${Math.min(reste.length, 5)}${reste.length >= 4 ? ` mur m${Math.min(reste.length, 12)}` : ''}" data-bloc="photos" aria-label="Photos"${ch('photos')}>${reste.length >= 4 ? '<h2>En images</h2>' : ''}<div>${reste.map(x => `<img src="${esc(im(x.src))}" alt="${esc(x.alt)}" loading="lazy">`).join('')}</div></section>` : '';
  const N = c.note, avis = c.avis.length ? `<section class="avis" id="avis" data-bloc="avis"${ch('avis')}>
  <div class="tete">${N ? `<p class="note"><b>${esc(N.valeur)}</b><span>sur 5${N.nombre ? ` · ${esc(N.nombre)} avis` : ''} ${esc(N.source)}</span></p>` : ''}<h2>Ce qu’on en dit</h2>${N?.lien ? `<a href="${esc(N.lien)}" rel="noopener" target="_blank">Lire tous les avis</a>` : ''}</div>
  <div class="file" tabindex="0" role="group" aria-label="Avis de clients">${c.avis.map(x => `<blockquote><p>${esc(x.texte)}</p><footer>${esc(x.auteur)}${x.quand ? ` · ${esc(x.quand)}` : ''} · ${esc(x.source)}</footer></blockquote>`).join('')}</div>
  ${c.exemple ? '<p class="petit">Avis d’exemple, pour montrer la rubrique. Sur le site d’un commerce, seuls ses vrais avis s’affichent.</p>' : ''}
</section>` : '';
  const questions = c.questions.length ? `<section class="questions" id="questions" data-bloc="questions"${ch('questions')}>
  <h2>Questions fréquentes</h2>
  <div>${c.questions.map(x => `<details><summary>${esc(x.q)}</summary><p>${esc(x.r)}</p></details>`).join('')}</div>
</section>` : '';

  const demande = `<section class="demande" id="demande" data-bloc="demande">
  <div><h2${ch('action')}>${esc(A.titre)}</h2>${tel ? `<p>Ou par téléphone${mobile(tel) ? ', appel ou message' : ''} : ${appel()}</p>` : ''}</div>
  <form action="${esc(o.envoi || '#')}" method="post" novalidate>
    ${A.champs.map(x => x === 'prestation' ? (c.offre.items.length ? presta(c) : '') : CHAMPS[x]).join('\n    ')}
    <label>Nom<input name="nom" autocomplete="name" required maxlength="80"></label>
    <label>Téléphone ou e-mail<input name="contact" required maxlength="120"></label>
    ${A.champs.includes('projet') ? '' : '<label class="long">Un mot en plus<textarea name="Message" rows="3"></textarea></label>'}
    <label class="piege" aria-hidden="true">Ne pas remplir<input name="site" tabindex="-1" autocomplete="off"></label>
    <button class="bouton" type="submit">${esc(A.envoi)}</button>
    <p class="petit">Vos coordonnées servent uniquement à vous répondre.</p>
    <p class="bilan" role="status"></p>
  </form>
</section>`;

  const venir = lieu.length || c.horaires.length ? `<section class="venir" id="venir" data-bloc="venir">
  <div${ch('rue')}><h2>Venir</h2><address>${lieu.map(esc).join('<br>')}</address>${itin ? `<p><a href="${esc(itin)}" rel="noopener" target="_blank">Ouvrir le plan</a></p>` : ''}</div>
  ${c.horaires.length ? `<table${ch('horaires')}><caption>Horaires</caption><tbody>${c.horaires.map(h => `<tr><th scope="row">${esc(h.jours)}</th><td>${esc(h.heures)}</td></tr>`).join('')}</tbody></table>` : ''}
  ${Number.isFinite(c.lat) && Number.isFinite(c.lng) ? planLieu(c.lat, c.lng, o.tuiles) : ''}
</section>` : '';

  const L = c.legal, mentions = [L.raison && `Éditeur : ${L.raison}${L.siret ? ', SIRET ' + L.siret : ''}.`, L.responsable && `Responsable de la publication : ${L.responsable}.`, `Hébergeur : ${o.hebergeur || 'à compléter'}.`, 'Les données du formulaire sont transmises au commerce et servent à répondre à la demande. Vous pouvez demander à les voir, les corriger ou les effacer.'].filter(Boolean);
  const pied = `<footer class="pied" data-bloc="pied">
  <p class="enseigne">${esc(c.nom)}</p>
  <div><p>${[lieu.map(esc).join(', '), appel(), c.courriel && `<a href="mailto:${esc(c.courriel)}">${esc(c.courriel)}</a>`].filter(Boolean).join('<br>')}</p>
  <p>${[['Instagram', c.reseaux.instagram], ['Facebook', c.reseaux.facebook]].filter(x => x[1]).map(([t, u]) => `<a href="${esc(u)}" rel="noopener" target="_blank">${t}</a>`).join('<br>')}</p>
  <details${ch('legal')}><summary>Mentions légales et données personnelles</summary>${mentions.map(x => `<p>${esc(x)}</p>`).join('')}</details></div>
  ${F ? `<p class="petit">Images d’illustration. ${esc(F.credits)}</p>` : ''}${c.credits ? `<p class="petit">${F ? '' : 'Images d’illustration. '}${esc(c.credits)}</p>` : ''}${!F && enIllustration(c) ? `<p class="petit">Images d’illustration. ${esc(PHOTOS[c.metier].credits)}</p>` : ''}
  ${o.mention ? `<p class="petit">Site réalisé avec <a href="${esc(o.mention)}" rel="noopener">Timinov</a></p>` : ''}
</footer>`;

  const motsBande = c.atouts.length >= 3 ? c.atouts : [...new Set([...c.offre.items.map(x => x.nom), c.ville].filter(Boolean))].slice(0, 9);
  const bande = (c.film || c.photos[0] || c.atouts.length >= 3) && motsBande.length >= 3 ? `<div class="defile" data-bloc="bande" aria-hidden="true"><p>${[0, 1].map(() => motsBande.map(x => `<span>${esc(x)}</span>`).join('')).join('')}</p></div>` : '';
  const corps = { plein: [ouverture, film, pratique, bande, une, vedettes, offre, apropos, photos, avis, demande, venir, questions], carte: [ouverture, film, pratique, bande, une, apropos, vedettes, offre, photos, avis, venir, demande, questions], direct: [ouverture, pratique, bande, film, une, vedettes, offre, demande, apropos, photos, avis, questions, venir] }[c.style].filter(Boolean).join('\n\n');
  const donnees = { '@context': 'https://schema.org', '@type': m.schema || 'LocalBusiness', name: c.nom, description: desc, ...(o.url ? { url: o.url } : {}), ...(tel ? { telephone: telLien(tel) } : {}), ...(c.courriel ? { email: c.courriel } : {}), ...(lieu.length ? { address: { '@type': 'PostalAddress', streetAddress: c.rue || undefined, postalCode: c.cp || undefined, addressLocality: c.ville || undefined, addressCountry: 'FR' } } : {}), ...(c.lat != null ? { geo: { '@type': 'GeoCoordinates', latitude: c.lat, longitude: c.lng } } : {}), ...(o.url && c.film ? { image: new URL(dossier + 'a-l.webp', o.url).href } : {}) };
  const lignes = reference(c.nom, c.ecriture, 1) < 7.6 ? 1 : 2, sol = c.style === 'direct' ? encreOk : accent, saisie = contraste('#ffffff', sol) < 1.35 ? melange(sol, '#000000', .08) : '#ffffff', surAccent = surCouleur(accent), teinte = vive(fond), direct = c.style === 'direct', btn = !direct ? surAccent : contraste(accent, sol) >= 1.8 ? accent : fond, surBtn = !direct ? accent : btn === accent ? surAccent : encreOk, sombre = contraste(fond, '#ffffff') > 4.5;

  return `<!doctype html>
<html lang="fr" class="s-${c.style} e-${c.ecriture}${sombre ? ' sombre' : ''}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titre)}</title>
<meta name="description" content="${esc(desc)}">
${mode === 'ligne' ? (o.url ? `<link rel="canonical" href="${esc(o.url)}">` : '') : '<meta name="robots" content="noindex,nofollow">'}
<meta property="og:title" content="${esc(titre)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">${o.url && c.film ? `<meta property="og:image" content="${esc(new URL(dossier + 'a-l.webp', o.url).href)}">` : ''}
<meta name="theme-color" content="${fond}"><link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${accent}"/><text x="32" y="46" font-family="Georgia,serif" font-size="42" font-weight="700" text-anchor="middle" fill="${surAccent}">${esc([...c.nom.trim()][0]?.toUpperCase() || 'T')}</text></svg>`)}">
${ecr.fichiers.map(f => `<link rel="preload" href="${b}fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join('')}
<link rel="stylesheet" href="${b}site/site.css${o.v ? `?v=${o.v}` : ''}">
<style id="teintes">:root{--fond:${fond};--encre:${encreOk};--accent:${accent};--sur:${surAccent};--lien:${lien};--champ:${champ};--saisie:${saisie};--btn:${btn};--sur-btn:${surBtn};--titre:"${ecr.titre}";--texte:"${ecr.texte}";--w2:${reference(c.nom, c.ecriture, 2).toFixed(2)};--w3:${reference(c.nom, c.ecriture, 3).toFixed(2)};--wa:${reference(c.accroche || c.nom, c.ecriture, 9).toFixed(2)};--lo:${lignes};--wo:${reference(c.nom, c.ecriture, lignes).toFixed(2)};--wt:${reference(tel || c.accroche, c.ecriture, tel ? 1 : 2).toFixed(2)};--sol:${teinte ? fond : accent};--sur-sol:${teinte ? encreOk : surAccent};--act:${teinte ? accent : surAccent};--sur-act:${teinte ? surAccent : accent}}</style>
<script type="application/ld+json">${JSON.stringify(donnees).replace(/</g, '\\u003c')}</script>
</head>
<body data-mode="${mode}">
${mode === 'apercu' ? `<p class="bandeau">Maquette pour ${esc(c.nom)}, pas encore en ligne. Tout reste à valider avec vous.</p>` : ''}
<a class="saut" href="#contenu">Aller au contenu</a>
<header class="haut" data-bloc="haut">
  <a class="marque" href="#contenu"${ch('nom')}>${esc(c.nom)}</a>
  <nav aria-label="Principal"><a href="#offre">${esc(c.offre.titre)}</a>${apropos ? `<a href="#maison">${esc(c.apropos.titre)}</a>` : ''}${venir ? '<a href="#venir">Venir</a>' : ''}</nav>
  ${tel && m.famille === 'batiment' ? appel('bouton') : cta()}
</header>
<main id="contenu">
${corps}
</main>
${pied}
<script src="${b}site/film.js${o.v ? `?v=${o.v}` : ''}" defer></script><script src="${b}site/page.js${o.v ? `?v=${o.v}` : ''}" defer></script>
</body>
</html>`;
}
