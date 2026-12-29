// Vie d'un site : maquette, images, film, mise en ligne, accès du commerçant, demandes reçues.
import { join } from 'node:path';
import { createWriteStream } from 'node:fs';
import { mkdir, rm, stat, open, readdir } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import { createHash } from 'node:crypto';
import { un, tous, fait, code } from './bdd.js';
import { C } from './config.js';
import { Erreur, ip, json, limite, memeOrigine, route, entetes, enveloppe } from './http.js';
import { moi, compteDe, depense, rend } from './auth.js';
import { ecrisSite, reecris } from './generation.js';
import { courriel } from './courriel.js';
import { lance, sonde, filmDepuisVideo, filmDepuisPhotos } from './film.js';
import { nettoie, aConfirmer } from '../partage/contenu.js';
import { rendPage } from '../partage/rendu.js';
import { STYLES, ECRITURES, PALETTES, FILMS } from '../partage/modeles.js';
import { COUTS, REGLES, offre } from '../partage/offres.js';
import { slug, courrielOk } from '../partage/outils.js';

const MEDIAS = join(C.donnees, 'medias'), TMP = join(C.donnees, 'tmp');
const monSite = c => { const s = un('SELECT * FROM sites WHERE id=? AND compte=?', c.p.id, c.moi.id); if (!s) throw new Erreur(404, 'Ce site n’existe pas.'); return s; };
/** Un contenu ne peut montrer que ses propres images ou celles fournies avec l'application. */
const propre = (c, id) => { const n = nettoie(c); n.photos = n.photos.filter(p => p.src.startsWith(`medias/${id}/`) || p.src.startsWith('films/')); return n; };
export const adresseDe = s => s.domaine && s.domaine_etat === 'relie' ? `https://${s.domaine}/` : C.sites.domaine ? `https://${s.adresse}.${C.sites.domaine}/` : `${C.url}/s/${s.adresse}`;
/** Les lignes à ajouter chez le vendeur du domaine : une cible fixe (SITES_CNAME), ou celles que l'hébergeur donne pour ce domaine-là. */
const lignesDns = s => !s.domaine ? null : s.domaine_dns ? JSON.parse(s.domaine_dns) : C.sites.cible ? [{ type: 'CNAME', nom: s.domaine, valeur: C.sites.cible }] : null;
const etatFilm = s => { const f = JSON.parse(s.film || 'null'); return f && { etat: f.etat, n: f.n, dossier: f.dossier, message: f.message, origine: f.origine }; };
export const vueSite = s => { const c = nettoie(JSON.parse(s.contenu)), f = etatFilm(s); return { id: s.id, prospect: s.prospect, nom: s.nom, etat: s.etat, contenu: c, film: f, adresse: s.adresse, url: s.etat === 'en_ligne' ? adresseDe(s) : null, domaine: s.domaine, domaineEtat: s.domaine_etat, dns: lignesDns(s), maquette: `${C.url}/apercu/${s.jeton}`, commercant: `${C.url}/commercant/${s.jeton_commercant}`, vuesMaquette: s.vues_maquette, vueMaquette: s.vue_maquette, aPublier: s.etat === 'en_ligne' && s.publie !== s.contenu, aConfirmer: aConfirmer(c), accord: JSON.parse(s.accord || 'null'), maj: s.maj, cree: s.cree }; };
export const optionsRendu = (s, plus = {}) => { const f = JSON.parse(s.film || 'null'); return { base: '/', v: C.versionSite, film: undefined, ...(JSON.parse(s.contenu).film === 'perso' && f?.etat === 'pret' ? { film: f.dossier, n: f.n } : {}), hebergeur: C.editeur.hebergeur, ...plus }; };
const sansFilmPerso = (c, s) => c.film === 'perso' && JSON.parse(s.film || 'null')?.etat !== 'pret' ? { ...c, film: null } : c;
const garde = (s, c) => { fait('INSERT INTO versions(site,contenu,quand) VALUES(?,?,?)', s.id, s.contenu, Date.now()); fait('DELETE FROM versions WHERE site=? AND id NOT IN (SELECT id FROM versions WHERE site=? ORDER BY id DESC LIMIT 40)', s.id, s.id); fait('UPDATE sites SET contenu=?, nom=?, maj=? WHERE id=?', JSON.stringify(c), c.nom, Date.now(), s.id); };

route('GET', '/api/sites', moi, c => tous('SELECT * FROM sites WHERE compte=? ORDER BY maj DESC', c.moi.id).map(s => { const v = vueSite(s), n = un('SELECT COUNT(*) n, SUM(lu=0) nl FROM messages WHERE site=?', s.id), j = un("SELECT COALESCE(SUM(n),0) n FROM visites WHERE site=? AND jour>=?", s.id, new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10)); return { ...v, demandes: n.n, nonLues: n.nl || 0, visites30: j.n }; }));
route('POST', '/api/sites', memeOrigine, moi, async c => {
  const b = await json(c.req); let p = b.prospect ? un('SELECT * FROM prospects WHERE id=? AND compte=?', b.prospect, c.moi.id) : null; if (b.prospect && !p) throw new Erreur(404, 'Ce commerce n’est plus dans ta liste.');
  const f = p ? { ...JSON.parse(p.fiche), nom: p.nom, metier: p.metier } : { nom: String(b.nom || '').slice(0, 60), metier: b.metier, ville: String(b.ville || '').slice(0, 60) }; if (!f.nom) throw new Erreur(400, 'Donne au moins le nom du commerce.', { champ: 'nom' });
  const choix = {}; if (STYLES[b.style]) choix.style = b.style; if (ECRITURES[b.ecriture]) choix.ecriture = b.ecriture; if (PALETTES[b.palette]) choix.palette = b.palette; if (b.film === null || FILMS[b.film]) choix.film = b.film; if ([0, 1, 2].includes(b.variante)) choix.variante = b.variante;
  depense(c.moi.id, COUTS.site, `Site ${f.nom}`); let r; try { r = await ecrisSite(f, choix, b.notes); } catch (e) { rend(c.moi.id, COUTS.site, `Site ${f.nom} : échec`); throw e; }
  const id = code(10), t = Date.now(); let a = slug(f.nom), k = 1; while (un('SELECT 1 FROM sites WHERE adresse=?', a)) a = slug(f.nom, 40) + '-' + (k++ < 2 ? slug(f.ville || 'site', 20) : k);
  fait('INSERT INTO sites(id,compte,prospect,nom,contenu,adresse,jeton,jeton_commercant,cree,maj) VALUES(?,?,?,?,?,?,?,?,?,?)', id, c.moi.id, p?.id || null, f.nom, JSON.stringify(propre(r.contenu, id)), a, code(20), code(24), t, t);
  if (p && p.etape === 'a_contacter') fait('UPDATE prospects SET maj=? WHERE id=?', t, p.id); return { ...vueSite(un('SELECT * FROM sites WHERE id=?', id)), par: r.par, alerte: r.alerte };
});
route('GET', '/api/sites/:id', moi, c => vueSite(monSite(c)));
route('PUT', '/api/sites/:id', memeOrigine, moi, async c => { const s = monSite(c), b = await json(c.req), n = propre(b.contenu, s.id); if (JSON.stringify(n) !== s.contenu) garde(s, n); return vueSite(un('SELECT * FROM sites WHERE id=?', s.id)); });
route('POST', '/api/sites/:id/annuler', memeOrigine, moi, c => { const s = monSite(c), v = un('SELECT * FROM versions WHERE site=? ORDER BY id DESC LIMIT 1', s.id); if (!v) throw new Erreur(400, 'Il n’y a rien à annuler.'); fait('UPDATE sites SET contenu=?, nom=?, maj=? WHERE id=?', v.contenu, JSON.parse(v.contenu).nom, Date.now(), s.id); fait('DELETE FROM versions WHERE id=?', v.id); return vueSite(un('SELECT * FROM sites WHERE id=?', s.id)); });
route('DELETE', '/api/sites/:id', memeOrigine, moi, async c => { const s = monSite(c); fait('DELETE FROM sites WHERE id=?', s.id); await rm(join(MEDIAS, s.id), { recursive: true, force: true }); return { ok: true }; });
route('POST', '/api/reecrire', memeOrigine, moi, async c => { const b = await json(c.req); depense(c.moi.id, COUTS.reecriture, 'Texte récrit'); try { return { texte: await reecris(b.texte, b.ton, { nom: b.nom, metier: b.metier, ville: b.ville }) }; } catch (e) { rend(c.moi.id, COUTS.reecriture, 'Texte non récrit'); throw e; } });

/* ---------- images et film ---------- */
async function recoit(c, max, prefixe) { const f = join(TMP, prefixe + code(12)); let n = 0; try { await pipeline(c.req, new Transform({ transform(b, _, s) { n += b.length; n > max ? s(new Erreur(413, `Fichier trop lourd : ${Math.round(max / 1048576)} Mo au plus.`)) : s(null, b); } }), createWriteStream(f)); } catch (e) { await rm(f, { force: true }); throw e; } if (!n) { await rm(f, { force: true }); throw new Erreur(400, 'Fichier vide.'); } return f; }
async function genre(f) { const h = await open(f), b = Buffer.alloc(16); await h.read(b, 0, 16, 0); await h.close(); const x = b.toString('latin1'); return x.startsWith('\xff\xd8\xff') || x.startsWith('\x89PNG') || (x.startsWith('RIFF') && x.slice(8, 12) === 'WEBP') || /^....ftyp(heic|heix|mif1|avif)/s.test(x) ? 'image' : /^....ftyp/s.test(x) || x.startsWith('\x1aE\xdf\xa3') ? 'video' : null; }
/** Garde le dossier d'un site propre : les photos qui ne servent plus nulle part partent au bout d'un jour. */
async function menage(id) { const d = join(MEDIAS, id), L = (await readdir(d).catch(() => [])).filter(x => x.endsWith('.webp')); if (L.length < 40) return; const s = un('SELECT contenu, publie FROM sites WHERE id=?', id), u = [s?.contenu, s?.publie, ...tous('SELECT contenu FROM versions WHERE site=?', id).map(v => v.contenu)].join(' '); for (const x of L) if (!u.includes(x) && Date.now() - (await stat(join(d, x))).mtimeMs > 864e5) await rm(join(d, x), { force: true }); }
async function prendPhoto(c, s) {
  limite('photo:' + s.id, 80, 36e5, 'Beaucoup de photos d’un coup. Réessaie dans une heure.'); await menage(s.id);
  const f = await recoit(c, 25 * 1048576, 'p'); try { if (await genre(f) !== 'image') throw new Erreur(415, 'Choisis une photo JPEG, PNG, WebP ou HEIC.'); const d = join(MEDIAS, s.id), nom = code(10) + '.webp'; await mkdir(d, { recursive: true });
    await lance('ffmpeg', ['-y', '-v', 'error', '-i', f, '-frames:v', '1', '-map_metadata', '-1', '-vf', "scale='min(2200,iw)':'min(2200,ih)':force_original_aspect_ratio=decrease:flags=lanczos", '-c:v', 'libwebp', '-quality', '82', join(d, nom)], { ms: 60e3 }).catch(e => { console.error('photo', e.message); throw new Erreur(415, 'Cette photo ne s’ouvre pas. Essaie en JPEG.'); }); return { src: `medias/${s.id}/${nom}` }; } finally { await rm(f, { force: true }); }
}
route('POST', '/api/sites/:id/photos', memeOrigine, moi, c => prendPhoto(c, monSite(c)));
const file = []; let occupe = false;
async function suivant() {
  if (occupe || !file.length) return; occupe = true; const t = file.shift(), dossier = `medias/${t.site}/film-${code(6)}/`;
  try { const film = await t.fait(join(C.donnees, dossier)), s = un('SELECT * FROM sites WHERE id=?', t.site); if (!s) { await rm(join(C.donnees, dossier), { recursive: true, force: true }); return; } const vieux = JSON.parse(s.film || 'null'); fait('UPDATE sites SET film=?, maj=? WHERE id=?', JSON.stringify({ etat: 'pret', n: film.n, dossier, origine: t.origine, avant: vieux?.dossier }), Date.now(), t.site); if (vieux?.avant) await rm(join(C.donnees, vieux.avant), { recursive: true, force: true });
    const ct = JSON.parse(s.contenu); if (ct.film !== 'perso') { const L = ct.film ? ct.legendes.slice(0, 3) : ct.offre.items.slice(0, 3).map(i => ({ titre: i.nom, texte: i.detail })); garde(s, propre({ ...ct, film: 'perso', legendes: L.length ? L : [{ titre: ct.apropos.titre, texte: ct.phrase }] }, t.site)); } }
  catch (e) { console.error('film', e.message); fait('UPDATE sites SET film=? WHERE id=?', JSON.stringify({ ...(t.avant || {}), etat: t.avant?.etat === 'pret' ? 'pret' : 'erreur', message: /secondes|photos|H\.264|aucune image/.test(e.message) ? e.message : 'Ce fichier n’a pas pu être transformé. Essaie une vidéo MP4 ou MOV.' }), t.site); rend(t.compte, COUTS.film, 'Film non fabriqué'); }
  finally { await t.fin?.(); occupe = false; suivant(); }
}
function commande(c, s, t) { const avant = JSON.parse(s.film || 'null'); if (avant?.etat === 'en_cours') throw new Erreur(409, 'Un film est déjà en fabrication pour ce site.'); if (!REGLES.filmPerso.includes(c.moi.offre)) throw new Erreur(402, 'Transformer une vidéo en film fait partie des abonnements.', { offre: 'depart' }); depense(c.moi.id, COUTS.film, `Film ${s.nom}`); fait('UPDATE sites SET film=? WHERE id=?', JSON.stringify({ ...(avant || {}), etat: 'en_cours', message: '' }), s.id); file.push({ ...t, site: s.id, compte: c.moi.id, avant }); suivant(); return vueSite(un('SELECT * FROM sites WHERE id=?', s.id)); }
route('POST', '/api/sites/:id/film', memeOrigine, moi, async c => {
  const s = monSite(c); if (!REGLES.filmPerso.includes(c.moi.offre)) throw new Erreur(402, 'Transformer une vidéo en film fait partie des abonnements.', { offre: 'depart' }); const f = await recoit(c, 300 * 1048576, 'v'), q = c.url.searchParams, nb = (k, d) => { const v = +q.get(k); return Number.isFinite(v) && q.get(k) !== null ? v : d; };
  try { if (await genre(f) !== 'video') throw new Erreur(415, 'Choisis une vidéo MP4 ou MOV.'); const i = await sonde(f).catch(() => null); if (!i || i.duree < 2) throw new Erreur(400, 'Il faut au moins 2 secondes de vidéo.'); return commande(c, s, { origine: 'video', fin: () => rm(f, { force: true }), fait: d => filmDepuisVideo(f, d, { debut: Math.max(0, Math.min(nb('debut', 0), i.duree - 2)), duree: Math.max(2, Math.min(24, nb('duree', 20))), foyer: [nb('x', .5), nb('y', .5)].map(v => Math.min(1, Math.max(0, v))) }) }); } catch (e) { await rm(f, { force: true }); throw e; }
});
route('POST', '/api/sites/:id/film-photos', memeOrigine, moi, async c => {
  const s = monSite(c), b = await json(c.req), L = (Array.isArray(b.photos) ? b.photos : []).slice(0, 8).map(p => ({ src: String(p.src || ''), foyer: [p.x, p.y].map(v => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : .5) })).filter(p => new RegExp(`^medias/${s.id}/[a-z0-9]+\\.webp$`).test(p.src)); if (L.length < 2) throw new Erreur(400, 'Ajoute au moins 2 photos du commerce.');
  for (const p of L) await stat(p.chemin = join(C.donnees, p.src)).catch(() => { throw new Erreur(404, 'Une des photos n’existe plus.'); }); return commande(c, s, { origine: 'photos', fait: d => filmDepuisPhotos(L, d) });
});
fait("UPDATE sites SET film=json_set(film,'$.etat',CASE WHEN json_extract(film,'$.dossier') IS NULL THEN 'erreur' ELSE 'pret' END,'$.message','La fabrication a été interrompue. Relance-la.') WHERE json_extract(film,'$.etat')='en_cours'");

/* ---------- mise en ligne ---------- */
const RESERVES = new Set(['www', 'app', 'api', 'admin', 'mail', 'timinov', 'sites', 'aide', 'demo', 'test']);
route('POST', '/api/sites/:id/publier', memeOrigine, moi, async c => {
  const s = monSite(c), b = await json(c.req), ct = JSON.parse(s.contenu), o = offre(c.moi.offre), n = un("SELECT COUNT(*) n FROM sites WHERE compte=? AND etat='en_ligne' AND id<>?", c.moi.id, s.id).n;
  if (!o.enLigne) throw new Erreur(402, 'La mise en ligne fait partie des abonnements.', { offre: 'depart' }); if (n >= o.enLigne) throw new Erreur(402, `Ton offre ${o.nom} garde ${o.enLigne} sites en ligne. Retire un site ou change d’offre.`, { offre: 'atelier' });
  const bloque = aConfirmer(ct).filter(x => x.bloque); if (bloque.length) throw new Erreur(400, 'Avant la mise en ligne : ' + bloque.map(x => x.texte.charAt(0).toLowerCase() + x.texte.slice(1)).join(' ; ') + '.', { champ: bloque[0].champ });
  const accord = JSON.parse(s.accord || 'null') || (b.accord === true && String(b.par || '').trim() ? { par: String(b.par).trim().slice(0, 80), quand: Date.now() } : null); if (!accord) throw new Erreur(400, 'Il faut l’accord du commerçant : coche la case et écris son nom.', { champ: 'accord' });
  let a = s.adresse; if (b.adresse && slug(b.adresse, 40) !== a) { a = slug(b.adresse, 40); if (a.length < 3 || RESERVES.has(a) || un('SELECT 1 FROM sites WHERE adresse=? AND id<>?', a, s.id)) throw new Erreur(409, 'Cette adresse est déjà prise.', { champ: 'adresse' }); }
  fait("UPDATE sites SET etat='en_ligne', publie=contenu, accord=?, adresse=?, maj=? WHERE id=?", JSON.stringify(accord), a, Date.now(), s.id); if (s.prospect) fait("UPDATE prospects SET etape='vendu', maj=? WHERE id=? AND etape<>'vendu'", Date.now(), s.prospect); const v = un('SELECT * FROM sites WHERE id=?', s.id); previens(adresseDe(v)); return vueSite(v);
});
route('POST', '/api/sites/:id/retirer', memeOrigine, moi, c => { const s = monSite(c); fait("UPDATE sites SET etat='maquette', maj=? WHERE id=?", Date.now(), s.id); return vueSite(un('SELECT * FROM sites WHERE id=?', s.id)); });
/** Signale une nouvelle page aux moteurs qui suivent IndexNow (Bing, entre autres). Google passe par le plan du site. */
async function previens(u) { if (!C.indexnow || !C.sur) return; try { const x = new URL(u); await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ host: x.host, key: C.indexnow, keyLocation: `${x.origin}/${C.indexnow}.txt`, urlList: [u] }), signal: AbortSignal.timeout(8e3) }); } catch (e) { console.error('indexnow', e.message); } }

/** Un domaine est relié quand c'est bien ce serveur qui répond dessus, en HTTPS. */
const CODE = createHash('sha256').update('timinov ' + C.url).digest('hex').slice(0, 32); export const temoin = '/.well-known/timinov';
async function repond(d) { try { const r = await fetch(`https://${d}${temoin}`, { redirect: 'manual', signal: AbortSignal.timeout(9e3) }); return r.ok && (await r.text()).slice(0, 64).trim() === CODE; } catch { return false; } }
route('GET', temoin, c => { c.res.setHeader('Content-Type', 'text/plain; charset=utf-8'); return CODE; });
/** Demandé par Caddy avant de créer un certificat : seulement pour nos adresses. */
route('GET', '/api/domaine-ok', c => { const d = String(c.url.searchParams.get('domain') || '').toLowerCase(), z = C.sites.domaine; if (d && (d === new URL(C.url).hostname || un('SELECT 1 FROM sites WHERE domaine=?', d) || (z && d.endsWith('.' + z) && un('SELECT 1 FROM sites WHERE adresse=?', d.slice(0, -z.length - 1))))) return { ok: true }; throw new Erreur(404, 'Domaine inconnu.'); });
route('POST', '/api/sites/:id/domaine', memeOrigine, moi, async c => {
  const s = monSite(c), b = await json(c.req); if (!REGLES.domaine.includes(c.moi.offre)) throw new Erreur(402, 'Le nom de domaine du commerçant fait partie des offres Atelier et Studio.', { offre: 'atelier' });
  if (b.retirer) { fait('UPDATE sites SET domaine=NULL, domaine_etat=NULL, domaine_dns=NULL WHERE id=?', s.id); return vueSite(un('SELECT * FROM sites WHERE id=?', s.id)); }
  const d = String(b.domaine || s.domaine || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, ''); if (!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(d) || d.endsWith(new URL(C.url).hostname)) throw new Erreur(400, 'Écris le nom de domaine complet, par exemple www.chezmarceau.fr.', { champ: 'domaine' });
  if (un('SELECT 1 FROM sites WHERE domaine=? AND id<>?', d, s.id)) throw new Erreur(409, 'Ce domaine est déjà relié à un autre site.', { champ: 'domaine' }); limite('dom:' + c.moi.id, 40, 36e5); const nouveau = d !== s.domaine;
  fait('UPDATE sites SET domaine=?, domaine_dns=CASE WHEN domaine=? THEN domaine_dns END, domaine_etat=? WHERE id=?', d, d, 'attente', s.id); if (nouveau && !C.sites.cible) for (const a of C.admins) courriel(a, `Domaine à préparer : ${d}`, `${c.moi.courriel} veut relier ${d} au site ${s.nom}.\n\nAjoute ce domaine chez l’hébergeur, puis recopie les lignes DNS qu’il te donne dans l’écran Gestion : ${C.url}/app/gestion`);
  if (!nouveau && await repond(d)) fait("UPDATE sites SET domaine_etat='relie' WHERE id=?", s.id); return vueSite(un('SELECT * FROM sites WHERE id=?', s.id));
});

/* ---------- demandes reçues ---------- */
route('GET', '/api/sites/:id/demandes', moi, c => { const s = monSite(c), L = tous('SELECT id,nom,contact,contenu,lu,quand FROM messages WHERE site=? ORDER BY id DESC LIMIT 200', s.id).map(m => ({ ...m, contenu: JSON.parse(m.contenu) })); fait('UPDATE messages SET lu=1 WHERE site=?', s.id); return L; });
route('POST', '/s/:adresse/demande', memeOrigine, c => demande(c, un("SELECT * FROM sites WHERE adresse=? AND etat='en_ligne'", c.p.adresse)));
export async function demande(c, s) {
  if (!s) throw new Erreur(404, 'Ce site n’est plus en ligne.'); limite('dem:' + ip(c.req), 6, 6e5, 'Vous avez déjà envoyé plusieurs demandes. Réessayez dans quelques minutes.'); const b = await json(c.req, 20e3); if (b.site) return { ok: true };
  const nom = String(b.nom || '').trim().slice(0, 80), contact = String(b.contact || '').trim().slice(0, 120); if (!nom || !contact) throw new Erreur(400, 'Indiquez votre nom et un moyen de vous répondre.'); if (un('SELECT COUNT(*) n FROM messages WHERE site=? AND quand>?', s.id, Date.now() - 864e5).n >= 200) throw new Erreur(429, 'Trop de demandes aujourd’hui. Appelez directement.');
  const d = Object.entries(b).filter(([k, v]) => !['nom', 'contact', 'site'].includes(k) && typeof v === 'string' && v.trim()).slice(0, 10).map(([k, v]) => [k.slice(0, 30), v.trim().slice(0, 1500)]); fait('INSERT INTO messages(site,nom,contact,contenu,quand) VALUES(?,?,?,?,?)', s.id, nom, contact, JSON.stringify(d), Date.now());
  const p = JSON.parse(s.publie), a = p.courriel || un('SELECT courriel FROM comptes WHERE id=?', s.compte).courriel; courriel(a, `Nouvelle demande de ${nom}`, `${nom}\n${contact}\n\n${d.map(([k, v]) => `${k} : ${v}`).join('\n')}\n\nReçu sur ${adresseDe(s)}`, { repondre: courrielOk(contact) ? contact : undefined }); return { ok: true };
}

/* ---------- le commerçant tient son site à jour, sans compte ---------- */
const siteCommercant = c => { limite('com:' + ip(c.req), 240, 6e5); const s = un('SELECT * FROM sites WHERE jeton_commercant=?', c.p.jeton); if (!s) throw new Erreur(404, 'Ce lien n’est plus valable. Demandez-en un autre à la personne qui a fait votre site.'); return s; };
route('GET', '/api/commercant/:jeton', c => { const s = siteCommercant(c), v = vueSite(s); return { nom: s.nom, contenu: v.contenu, film: v.film, url: v.url, enLigne: s.etat === 'en_ligne', demandes: tous('SELECT id,nom,contact,contenu,quand FROM messages WHERE site=? ORDER BY id DESC LIMIT 100', s.id).map(m => ({ ...m, contenu: JSON.parse(m.contenu) })) }; });
route('PUT', '/api/commercant/:jeton', memeOrigine, async c => {
  const s = siteCommercant(c), b = (await json(c.req)).contenu || {}, a = JSON.parse(s.contenu), P = ['tel', 'courriel', 'rue', 'cp', 'ville', 'horaires', 'accroche', 'phrase', 'offre', 'apropos', 'photos', 'reseaux'], prends = x => propre({ ...x, ...Object.fromEntries(P.filter(k => b[k] !== undefined).map(k => [k, b[k]])) }, s.id);
  garde(s, prends(a)); if (s.etat === 'en_ligne') fait('UPDATE sites SET publie=? WHERE id=?', JSON.stringify(prends(JSON.parse(s.publie))), s.id); return { ok: true, enLigne: s.etat === 'en_ligne' };
});
route('POST', '/api/commercant/:jeton/photos', memeOrigine, c => prendPhoto(c, siteCommercant(c)));

/* ---------- pages servies ---------- */
const robot = u => /bot|crawl|spider|preview|slurp|facebookexternalhit|curl|wget|python|headless/i.test(u || '');
export function page(c, s, { mode, url }) { const ct = nettoie(JSON.parse(mode === 'ligne' ? s.publie : s.contenu)), cpt = un('SELECT offre FROM comptes WHERE id=?', s.compte); entetes(c.res); return rendPage(sansFilmPerso(ct, s), optionsRendu({ ...s, contenu: JSON.stringify(ct) }, { mode, url, envoi: mode === 'ligne' ? (url.includes('/s/') ? `/s/${s.adresse}/demande` : '/demande') : '#', mention: REGLES.sansMention.includes(cpt.offre) && mode === 'ligne' ? '' : C.url })); }
export function compteVisite(c, s) { if (c.req.method === 'GET' && !robot(c.req.headers['user-agent'])) fait('INSERT INTO visites(site,jour,n) VALUES(?,?,1) ON CONFLICT(site,jour) DO UPDATE SET n=n+1', s.id, new Date().toISOString().slice(0, 10)); }
route('GET', '/s/:adresse', c => { const s = un("SELECT * FROM sites WHERE adresse=? AND etat='en_ligne'", c.p.adresse); if (!s) throw new Erreur(404, 'Ce site n’est pas en ligne.'); compteVisite(c, s); enveloppe(c.req, c.res, page(c, s, { mode: 'ligne', url: adresseDe(s) })); });
route('GET', '/apercu/:jeton', c => { const s = un('SELECT * FROM sites WHERE jeton=?', c.p.jeton); if (!s) throw new Erreur(404, 'Cette maquette n’existe plus.'); if (compteDe(c.req)?.id !== s.compte && !robot(c.req.headers['user-agent'])) fait('UPDATE sites SET vues_maquette=vues_maquette+1, vue_maquette=? WHERE id=?', Date.now(), s.id); c.res.setHeader('X-Robots-Tag', 'noindex, nofollow'); return page(c, s, { mode: 'apercu' }); });
