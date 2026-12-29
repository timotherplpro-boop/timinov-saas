// Fabrique un film au défilement à partir d'une vidéo ou de photos.
// ffmpeg découpe en petits paquets mp4 (une image clé toutes les 10 images, pas d'images B),
// puis on relit l'en-tête de chaque paquet pour donner au lecteur la place de chaque image.
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

const FPS = 25, GOP = 10, PAQUET = 110;
export const FORMATS = {
  l: { w: 1920, h: 1080, crf: 26 },   // écran large
  p: { w: 720, h: 1280, crf: 27 },    // téléphone
};

export function lance(cmd, args, { ms = 10 * 60e3 } = {}) {
  return new Promise((ok, non) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }); let s = '', e = '';
    const t = setTimeout(() => p.kill('SIGKILL'), ms);
    p.stdout.on('data', d => { s += d; }); p.stderr.on('data', d => { e = (e + d).slice(-4000); });
    p.on('error', x => { clearTimeout(t); non(new Error(x.code === 'ENOENT' ? `${cmd} n’est pas installé` : x.message)); });
    p.on('close', c => { clearTimeout(t); c === 0 ? ok(s) : non(new Error(`${cmd} : ${e.trim().split('\n').slice(-3).join(' / ') || 'arrêt ' + c}`)); });
  });
}

/* ---------- lecture d'un mp4 : on ne garde que ce qu'il faut au décodeur ---------- */
const CONTENEURS = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl']);
function boites(b, a = 0, z = b.length, sortie = {}) {
  while (a + 8 <= z) {
    let n = b.readUInt32BE(a), t = b.toString('latin1', a + 4, a + 8), d = a + 8;
    if (n === 1) { n = Number(b.readBigUInt64BE(a + 8)); d = a + 16; } if (n === 0) n = z - a; if (n < 8) break;
    if (CONTENEURS.has(t)) boites(b, d, a + n, sortie); else (sortie[t] ??= []).push([d, a + n]);
    a += n;
  }
  return sortie;
}
export function liMp4(b) {
  const x = boites(b), stsz = x.stsz?.[0], stco = x.stco?.[0], co64 = x.co64?.[0], stsd = x.stsd?.[0]; if (!stsz || !stsd || !(stco || co64)) throw new Error('mp4 illisible');
  const n = b.readUInt32BE(stsz[0] + 8), fixe = b.readUInt32BE(stsz[0] + 4), tailles = Array.from({ length: n }, (_, i) => fixe || b.readUInt32BE(stsz[0] + 12 + i * 4));
  const pos = stco ? b.readUInt32BE(stco[0] + 8) : Number(b.readBigUInt64BE(co64[0] + 8));
  const i = b.indexOf('avcC', stsd[0], 'latin1'); if (i < 0) throw new Error('la vidéo n’est pas en H.264');
  const desc = b.subarray(i + 4, i - 4 + b.readUInt32BE(i - 4));
  return { n, pos, tailles, desc, codec: 'avc1.' + [1, 2, 3].map(k => desc[k].toString(16).padStart(2, '0')).join('').toUpperCase() };
}

/* ---------- un cadrage (large ou vertical) ---------- */
async function variante(id, entree, filtre, dossier, { n, crf, format, foyers = [[0, .5, .5]] }) {
  const f = format || FORMATS[id], coupes = []; for (let i = PAQUET; i < n; i += PAQUET) coupes.push(i);
  const seg = ['-f', 'segment', '-segment_format', 'mp4', '-segment_format_options', 'movflags=+faststart', '-reset_timestamps', '1'];
  await lance('ffmpeg', ['-y', '-v', 'error', ...entree, '-an', '-sn', '-dn', '-vf', filtre, '-frames:v', String(n), '-r', String(FPS),
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', String(crf ?? f.crf), '-g', String(GOP), '-keyint_min', String(GOP), '-sc_threshold', '0', '-bf', '0', '-pix_fmt', 'yuv420p', '-threads', '0',
    ...(coupes.length ? [...seg, '-segment_frames', coupes.join(','), join(dossier, `${id}%02d.mp4`)] : ['-movflags', '+faststart', join(dossier, `${id}00.mp4`)])]);
  const noms = (await readdir(dossier)).filter(x => new RegExp(`^${id}\\d\\d\\.mp4$`).test(x)).sort(); let i0 = 0, tete; const parts = [];
  for (const nom of noms) { const m = liMp4(await readFile(join(dossier, nom))); tete ??= m; if (!m.desc.equals(tete.desc)) throw new Error('réglages différents d’un paquet à l’autre'); parts.push([nom, i0, m.n, m.pos, m.tailles.map(t => t.toString(36)).join(' ')]); i0 += m.n; }
  const vignettes = []; const pas = 36;
  await lance('ffmpeg', ['-y', '-v', 'error', '-i', join(dossier, noms[0]), '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', join(dossier, `a-${id}.webp`)]);
  for (const [k, p] of parts.entries()) {
    const premiers = []; for (let i = Math.ceil(p[1] / pas) * pas; i < p[1] + p[2]; i += pas) premiers.push(i); if (!premiers.length) continue;
    await lance('ffmpeg', ['-y', '-v', 'error', '-i', join(dossier, p[0]), '-vf', `select='${premiers.map(i => `eq(n,${i - p[1]})`).join('+')}',scale=${id === 'l' ? 384 : 162}:-2`, '-fps_mode', 'passthrough', '-c:v', 'libwebp', '-quality', '58', '-start_number', '0', join(dossier, `t${id}${k}-%03d.webp`)]);
    const { rename } = await import('node:fs/promises');
    for (const [j, i] of premiers.entries()) { const nom = `v${String(i).padStart(4, '0')}-${id}.webp`; await rename(join(dossier, `t${id}${k}-${String(j).padStart(3, '0')}.webp`), join(dossier, nom)); vignettes.push([i, nom]); }
  }
  return { n: i0, v: { id, w: f.w, h: f.h, codec: tete.codec, desc: tete.desc.toString('base64'), parts, foyers, vignettes } };
}

/** Images fixes tirées du film : repli sans animation, aperçus, galerie. `images` : numéros d'image. */
export async function fixes(dossier, film, images) {
  for (const v of film.variantes) for (const [k, i] of images.entries()) {
    const p = [...v.parts].reverse().find(p => p[1] <= i);
    await lance('ffmpeg', ['-y', '-v', 'error', '-i', join(dossier, p[0]), '-vf', `select='eq(n,${i - p[1]})'${v.id === 'l' ? ',scale=1280:-2' : ''}`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '80', join(dossier, `f${k}-${v.id}.webp`)]);
  }
}

export async function sonde(f) {
  const j = JSON.parse(await lance('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,avg_frame_rate,duration,color_transfer:stream_tags=rotate:stream_side_data=rotation:format=duration', '-of', 'json', f])), s = j.streams?.[0]; if (!s) throw new Error('aucune image dans ce fichier');
  const r = Math.abs(+(s.side_data_list?.find(x => x.rotation != null)?.rotation ?? s.tags?.rotate ?? 0)) % 180 === 90;
  return { w: r ? s.height : s.width, h: r ? s.width : s.height, duree: +(s.duration || j.format?.duration || 0), hdr: ['arib-std-b67', 'smpte2084'].includes(s.color_transfer) };
}

const cadre = (id, fx, fy) => { const { w, h } = FORMATS[id]; return `scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h}:(iw-ow)*${fx}:(ih-oh)*${fy},setsar=1`; };

/** Une vidéo devient un film. `debut` et `duree` en secondes, `foyer` : le point à garder au centre (0 à 1). */
export async function filmDepuisVideo(source, dossier, { debut = 0, duree, foyer = [.5, .5], max = 24 } = {}) {
  const s = await sonde(source), d = Math.min(max, duree || s.duree - debut, s.duree - debut); if (!(d >= 2)) throw new Error('il faut au moins 2 secondes de vidéo');
  const n = Math.floor(d * FPS / GOP) * GOP; await rm(dossier, { recursive: true, force: true }); await mkdir(dossier, { recursive: true });
  // les téléphones récents filment en HDR : sans cette conversion, les couleurs sortent grises
  const sdr = s.hdr ? ',zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p' : '';
  const e = ['-ss', String(debut), '-i', source], r = `fps=${FPS}`, R = [];
  for (const id of ['l', 'p']) R.push(await variante(id, e, `${r},${cadre(id, foyer[0], foyer[1])}${sdr}`, dossier, { n }));
  return fini(dossier, R);
}

/** Deux à huit photos deviennent un film : la caméra avance toujours dans le même sens, coupes franches. */
export async function filmDepuisPhotos(photos, dossier, { parPhoto = 2.4 } = {}) {
  if (photos.length < 2 || photos.length > 8) throw new Error('il faut de 2 à 8 photos');
  await rm(dossier, { recursive: true, force: true }); await mkdir(dossier, { recursive: true });
  const m = Math.round(parPhoto * FPS / GOP) * GOP, n = m * photos.length, R = [], e = photos.flatMap(p => ['-loop', '1', '-t', '0.04', '-i', p.chemin]);
  for (const id of ['l', 'p']) {
    const { w, h } = FORMATS[id], W = w * 2, H = h * 2;               // on agrandit avant de bouger : le mouvement reste fluide
    const f = photos.map((p, i) => { const [x, y] = p.foyer || [.5, .5], z = `1.02+0.12*on/${m - 1}`; return `[${i}:v]scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H}:(iw-ow)*${x}:(ih-oh)*${y},setsar=1,format=yuv420p,zoompan=z='${z}':x='(iw-iw/zoom)*${x}':y='(ih-ih/zoom)*${y}':d=${m}:s=${w}x${h}:fps=${FPS}[v${i}]`; }).join(';') + ';' + photos.map((_, i) => `[v${i}]`).join('') + `concat=n=${photos.length}:v=1:a=0[s]`;
    const tmp = join(dossier, `brut-${id}.mp4`);
    await lance('ffmpeg', ['-y', '-v', 'error', ...e, '-filter_complex', f, '-map', '[s]', '-frames:v', String(n), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', tmp]);
    R.push(await variante(id, ['-i', tmp], 'null', dossier, { n })); await rm(tmp);
  }
  return fini(dossier, R);
}

/** Deux vidéos déjà montées (large et verticale) : utilisé pour les films fournis avec l'application. */
export async function filmDepuisMontage(large, vertical, dossier, { crf = {}, images, formats = FORMATS } = {}) {
  await rm(dossier, { recursive: true, force: true }); await mkdir(dossier, { recursive: true }); const R = [], s = await sonde(large), n = Math.round(s.duree * FPS / GOP) * GOP;
  for (const [id, f] of [['l', large], ['p', vertical]]) { const { w, h } = formats[id]; R.push(await variante(id, ['-i', f], `scale=${w}:${h}:flags=lanczos,setsar=1`, dossier, { n, crf: crf[id], format: { ...FORMATS[id], ...formats[id] } })); }
  return fini(dossier, R, images);
}

async function fini(dossier, R, images) {
  const n = Math.min(...R.map(r => r.n)), film = { fps: FPS, n, gop: GOP, variantes: R.map(r => r.v) };
  await fixes(dossier, film, images || [0, .24, .48, .74, .98].map(u => Math.round(u * (n - 1))));
  await writeFile(join(dossier, 'film.json'), JSON.stringify(film)); return film;
}
