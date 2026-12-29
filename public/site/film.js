/* film3.js — un vrai film filmé, lu image par image au rythme du défilement, en avant comme en arrière.
   Décodage WebCodecs de petits paquets mp4, dessin WebGL2. Repli : balise vidéo, puis images fixes. */
(() => {
'use strict';
const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const VS = `#version 300 es
in vec2 p; out vec2 uv; uniform vec4 cadre;
void main(){ uv = vec2(p.x, 1. - p.y) * cadre.xy + cadre.zw; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
/* agrandissement Catmull-Rom et netteté bornée : l'image reste fine sur les grands écrans */
const FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 c; uniform sampler2D a, b; uniform float m, net; uniform vec2 ta, tb;
vec3 lis(sampler2D t, vec2 q, vec2 x){
  vec2 s = q / x, f = fract(s - .5), o = floor(s - .5) + .5;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2;
  vec2 p0 = (o - 1.) * x, p3 = (o + 2.) * x, p1 = (o + w2 / w) * x;
  vec4 r = vec4(texture(t, vec2(p1.x, p0.y)).rgb, 1.) * w.x * w0.y + vec4(texture(t, vec2(p0.x, p1.y)).rgb, 1.) * w0.x * w.y
         + vec4(texture(t, p1).rgb, 1.) * w.x * w.y + vec4(texture(t, vec2(p3.x, p1.y)).rgb, 1.) * w3.x * w.y + vec4(texture(t, vec2(p1.x, p3.y)).rgb, 1.) * w.x * w3.y;
  return r.rgb / r.a;
}
vec3 vue(sampler2D t, vec2 q, vec2 x){
  vec3 k = lis(t, q, x); if (net <= 0.) return k;
  vec3 n = texture(t, q - vec2(0., x.y)).rgb, s = texture(t, q + vec2(0., x.y)).rgb, e = texture(t, q + vec2(x.x, 0.)).rgb, o = texture(t, q - vec2(x.x, 0.)).rgb;
  return clamp(k + net * (k - .25 * (n + s + e + o)), min(k, min(min(n, s), min(e, o))), max(k, max(max(n, s), max(e, o))));
}
void main(){ vec3 k = vue(a, uv, ta); if (m > 0.) k = mix(k, vue(b, uv, tb), m); c = vec4(k, 1.); }`;

window.Film3 = class {
  constructor(o) {
    const el = s => typeof s === 'string' ? document.querySelector(s) : s;
    this.piste = el(o.track); this.toile = el(o.canvas); this.d = o.film; this.base = o.base || ''; this.surEtat = o.surEtat || (() => {});
    this.n = this.d.n; this.fps = this.d.fps; this.gop = this.d.gop; this.net = o.nettete ?? .35; this.parSeconde = o.ecransParSeconde || .28;
    this.tete = 0; this.but = 0; this.sens = 1; this.vit = 0; this.img = new Map(); this.libres = []; this.faits = new Set(); this.enVol = 0; this.pannes = 0; this.enCours = -1; this.lecture = 0; this.vues = [];
    this.doigt = matchMedia('(pointer:coarse)').matches; this.tau = o.tau || (this.doigt ? .075 : .13);
    this.reveille = () => { if (!this.rq) this.rq = requestAnimationFrame(this.pas); };
    this.pas = this.pas.bind(this);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches || !this.ouvreGL()) { this.fixe(); return; }
    this.choisit(); this.taille();
    addEventListener('scroll', this.reveille, { passive: true });
    addEventListener('resize', () => { this.choisit(); this.taille(); this.reveille(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (this.dec?.state === 'closed') this.ouvreDec(); this.reveille(); } else this.pause(); });
    this.toile.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdu = true; });
    this.toile.addEventListener('webglcontextrestored', () => { this.perdu = false; this.img.clear(); this.libres = []; this.faits.clear(); this.vues.forEach(v => { if (v) v.t = null; }); this.ouvreGL(); this.taille(); this.reveille(); });
    for (const e of ['wheel', 'touchstart']) addEventListener(e, () => this.lecture && this.pause(), { passive: true });
    addEventListener('keydown', e => { if (this.lecture && /Arrow|Page|Home|End|Escape/.test(e.key)) this.pause(); });
    this.reveille();
  }
  fixe() { this.mode = 'fixe'; document.documentElement.classList.add('sans-film'); }

  /* ---------- WebGL ---------- */
  ouvreGL() {
    const gl = this.gl = this.toile.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) return false;
    const s = (t, x) => { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); return h; };
    try { const p = gl.createProgram(); gl.attachShader(p, s(gl.VERTEX_SHADER, VS)); gl.attachShader(p, s(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw 0; gl.useProgram(p); this.u = Object.fromEntries(['cadre', 'a', 'b', 'm', 'net', 'ta', 'tb'].map(k => [k, gl.getUniformLocation(p, k)])); }
    catch (e) { console.warn('film', e); return false; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(this.u.a, 0); gl.uniform1i(this.u.b, 1); gl.disable(gl.DITHER); return true;
  }
  texture(w, h) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { t, w, h }; }
  verse(x, src) {
    const gl = this.gl; x.v = this.tour = (this.tour | 0) + 1; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x.t);
    if (!this.parToile) try { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); return; } catch (e) { this.parToile = true; }
    const c = this.relais ??= document.createElement('canvas'); if (c.width !== x.w || c.height !== x.h) { c.width = x.w; c.height = x.h; }
    (this.cx ??= c.getContext('2d', { alpha: false })).drawImage(src, 0, 0, x.w, x.h); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }
  taille() {
    const r = this.toile.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2, 2880 / Math.max(1, r.width)); this.W = Math.max(2, Math.round(r.width * k)); this.H = Math.max(2, Math.round(r.height * k));
    if (this.toile.width !== this.W || this.toile.height !== this.H) { this.toile.width = this.W; this.toile.height = this.H; this.sale = true; }
  }

  /* ---------- choix du cadre : film large ou film vertical ---------- */
  choisit() {
    const r = this.toile.clientWidth / Math.max(1, this.toile.clientHeight), v = this.d.variantes.find(x => x.id === (r < .86 ? 'p' : 'l')) || this.d.variantes[0]; if (v === this.v) return;
    this.v = v; for (const x of this.img.values()) this.gl.deleteTexture(x.t); for (const x of this.libres) this.gl.deleteTexture(x.t); this.img.clear(); this.libres = []; this.faits.clear(); this.vues = []; this.parts?.forEach(p => { p.mort = true; if (p.url) URL.revokeObjectURL(p.url); });
    this.parts = v.parts.map(([u, i0, n, pos, t]) => { const sz = t.split(' ').map(x => parseInt(x, 36)), off = []; let o = pos; for (const s of sz) { off.push(o); o += s; } return { u, i0, n, sz, off, etat: 0, essais: 0 }; });
    this.cap = (v.w * v.h > 1.5e6 ? 3 : 4) * this.gop + 2; this.enVol = 0; this.mode = null; this.prepare(v);
  }
  async prepare(v) {
    this.conf = { codec: v.codec, codedWidth: v.w, codedHeight: v.h, description: Uint8Array.from(atob(v.desc), c => c.charCodeAt(0)), optimizeForLatency: true };
    let ok = false; try { ok = 'VideoDecoder' in window && !/[?&]balise=1/.test(location.search) && (await VideoDecoder.isConfigSupported(this.conf)).supported; } catch (e) { }
    if (v !== this.v) return; this.mode = ok ? 'codec' : 'balise'; if (ok) this.ouvreDec(); this.reveille();
  }

  /* ---------- téléchargement : d'abord ce qu'on regarde, puis la suite ---------- */
  partie(i) { const P = this.parts; let k = 0; while (k < P.length - 1 && i >= P[k + 1].i0) k++; return k; }
  charge() {
    if (this.enVol >= 2) return; const P = this.parts, k = this.partie(this.but), p = [k, k + 1, k + 2, k - 1, k + 3, k + 4].map(j => P[j]).find(x => x && !x.etat && x.essais < 5); if (!p) return;
    p.etat = 1; this.enVol++;
    fetch(this.base + p.u).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => { p.buf = new Uint8Array(b); p.etat = 2; }).catch(() => { p.essais++; setTimeout(() => { p.etat = 0; this.reveille(); }, 600 * p.essais); }).finally(() => { if (p.mort) return; this.enVol--; this.reveille(); });
    this.charge();
  }

  /* ---------- décodage, groupe d'images par groupe d'images ---------- */
  ouvreDec() { try { this.dec?.state !== 'closed' && this.dec?.close(); } catch (e) { } this.occupe = false; this.enCours = -1; this.dec = new VideoDecoder({ output: f => this.recoit(f), error: () => this.panne() }); this.dec.configure(this.conf); }
  panne() { this.occupe = false; this.enCours = -1; if (++this.pannes > 4) { this.mode = 'balise'; this.reveille(); return; } setTimeout(() => { if (this.mode === 'codec') { this.ouvreDec(); this.reveille(); } }, 120 * this.pannes); }
  loin(i) { const d = (i - this.tete) * this.sens; return d < 0 ? -d * 1.5 : d; }
  pompe() {
    if (this.mode !== 'codec' || this.occupe || this.perdu || document.hidden || this.dec.state !== 'configured') return;
    const G = Math.ceil(this.n / this.gop), vite = Math.abs(this.vit) > this.fps * 7, g = Math.floor(Math.round(borne(this.tete + this.vit * .05, 0, this.n - 1)) / this.gop), s = this.sens, L = [g, g + s, g - s, g + 2 * s].slice(0, Math.floor((this.cap - 2) / this.gop));
    const x = L.find(k => k >= 0 && k < G && !this.faits.has(k) && !(vite && this.img.has(k * this.gop)) && this.parts[this.partie(k * this.gop)].etat === 2); if (x === undefined) return;
    const i0 = x * this.gop, i1 = vite ? i0 + 1 : Math.min(i0 + this.gop, this.n), p = this.parts[this.partie(i0)], dec = this.dec; this.occupe = true; this.enCours = x;
    try { for (let i = i0; i < i1; i++) { const k = i - p.i0; dec.decode(new EncodedVideoChunk({ type: i === i0 ? 'key' : 'delta', timestamp: Math.round(i * 1e6 / this.fps), duration: Math.round(1e6 / this.fps), data: p.buf.subarray(p.off[k], p.off[k] + p.sz[k]) })); } } catch (e) { this.panne(); return; }
    dec.flush().then(() => { if (!vite) this.faits.add(x); }, () => { }).finally(() => { if (dec !== this.dec) return; this.occupe = false; this.enCours = -1; this.pompe(); });
  }
  recoit(f) { const i = Math.round(f.timestamp * this.fps / 1e6); try { if (!this.perdu && f.displayWidth === this.v.w) this.garde(i, f); } finally { f.close(); } this.reveille(); }
  garde(i, src) {
    let x = this.img.get(i) || this.libres.pop();
    if (!x) { if (this.img.size >= this.cap) { let pire = -1, k; for (const j of this.img.keys()) { const d = this.loin(j); if (d > pire) { pire = d; k = j; } } if (pire <= this.loin(i)) return; x = this.img.get(k); this.img.delete(k); this.faits.delete(Math.floor(k / this.gop)); } else x = this.texture(this.v.w, this.v.h); }
    this.verse(x, src); this.img.set(i, x);
  }

  /* ---------- repli : une balise vidéo par paquet, on cherche l'image ---------- */
  balise() {
    const i = Math.round(this.tete), k = this.partie(i), p = this.parts[k]; if (p.etat !== 2) return;
    if (!p.vid) { for (const q of this.parts) if (q.vid && q !== p && Math.abs(q.i0 - p.i0) > 260) { q.vid.removeAttribute('src'); q.vid.load(); q.vid = null; }
      const v = p.vid = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto'; p.url ??= URL.createObjectURL(new Blob([p.buf], { type: 'video/mp4' })); v.onseeked = v.onloadeddata = () => { if (v.readyState < 2) return; const j = p.i0 + Math.round(v.currentTime * this.fps - .5); this.garde(j, v); this.reveille(); }; v.onerror = () => { if (v.src !== new URL(this.base + p.u, location.href).href) v.src = this.base + p.u; else this.fixe(); }; v.src = p.url; }
    const v = p.vid, t = (i - p.i0 + .5) / this.fps; if (v.readyState && !v.seeking && Math.abs(v.currentTime - t) > .4 / this.fps) v.currentTime = t;
  }

  /* ---------- dessin ---------- */
  foyer(i) { const F = this.v.foyers; if (!F) return [.5, .5]; let k = 0; while (k < F.length - 1 && i >= F[k + 1][0]) k++; const a = F[k], b = F[k + 1] || a, u = b === a ? 0 : borne((i - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  peint() {
    if (this.perdu) return false; const t = this.tete, i = Math.floor(t + .001), f = t - i; let a = this.img.get(i), b = null, m = 0, juste = !!a;
    if (f > .02) { const q = this.img.get(i + 1); if (a && q) { m = borne((f - .22) / .56); b = q; } else if (q) a = q; else juste = false; }
    if (!a) { let d = 1e9; for (const [j, x] of this.img) { const e = Math.abs(j - t); if (e < d) { d = e; a = x; } } if (d > this.gop * 4) a = null; juste = false; }
    if (!a) { const p = this.parts[this.partie(i)]; if (p.etat !== 2) a = this.vignette(i); if (!a) return false; }
    const cle = a.v + '/' + (b ? b.v : 0) + '/' + m.toFixed(3); if (!this.sale && this.der === cle) return juste; this.der = cle; this.sale = false;
    const gl = this.gl, u = this.u, A = a.w / a.h, S = this.W / this.H, [fx, fy] = this.foyer(t); let ex = 1, ey = 1; if (S > A) ey = A / S; else ex = S / A;
    gl.viewport(0, 0, this.W, this.H); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (b || a).t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.t);
    gl.uniform4f(u.cadre, ex, ey, (1 - ex) * fx, (1 - ey) * fy); gl.uniform1f(u.m, m); gl.uniform1f(u.net, a.flou ? 0 : this.net); gl.uniform2f(u.ta, 1 / a.w, 1 / a.h); gl.uniform2f(u.tb, 1 / (b || a).w, 1 / (b || a).h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!this.pret && !a.flou) { this.pret = true; this.toile.classList.add('pret'); } return juste;
  }
  vignette(i) {                                              // une petite image du plan, le temps que le film arrive
    const V = this.v.vignettes; if (!V?.length) return null; let k = 0; while (k < V.length - 1 && i >= V[k + 1][0]) k++; const e = this.vues[k]; if (e) { if (e.im && !e.t) Object.assign(e, this.texture(e.im.naturalWidth, e.im.naturalHeight), { flou: true }), this.verse(e, e.im); return e.t ? e : null; }
    const x = this.vues[k] = {}, im = new Image(); im.onload = () => { x.im = im; this.reveille(); }; im.src = this.base + V[k][1]; return null;
  }

  /* ---------- la tête de lecture suit le défilement ---------- */
  pas(t) {
    this.rq = 0; const dt = Math.min(.05, Math.max(.001, (t - (this.t0 ?? t - 16)) / 1000)); this.t0 = t;
    const h = this.toile.clientHeight, course = Math.max(1, this.piste.offsetHeight - h);
    if (this.lecture) { this.y += dt * this.lecture * this.parSeconde * h; const fin = this.piste.offsetTop + course; if (this.y >= fin) { this.y = fin; this.pause(); } scrollTo({ top: this.y, behavior: 'instant' }); }
    const haut = this.piste.getBoundingClientRect().top; this.but = Math.round(borne(-haut / course) * (this.n - 1));
    const av = this.tete, e = this.but - av; if (Math.abs(e) > this.fps * 5) this.tete = this.but - Math.sign(e) * this.fps * .4;
    this.tete += (this.but - this.tete) * (1 - Math.exp(-dt / this.tau)); if (Math.abs(this.but - this.tete) < .05) this.tete = this.but;
    const v = Math.abs(e) > this.fps * 5 ? 0 : (this.tete - av) / dt; this.vit += (v - this.vit) * .4; if (Math.abs(this.but - this.tete) > .5) this.sens = Math.sign(this.but - this.tete);
    this.charge(); if (this.mode === 'codec') this.pompe(); else if (this.mode === 'balise') this.balise();
    this.juste = this.peint(); this.surEtat({ i: this.tete, t: this.tete / this.fps, u: this.tete / (this.n - 1), lecture: this.lecture });
    if (this.lecture || this.tete !== this.but) this.reveille(); else { this.t0 = undefined; this.vit = 0; }
  }
  joue(v = 1) { const fin = this.piste.offsetTop + this.piste.offsetHeight - this.toile.clientHeight; this.y = scrollY >= fin - 4 ? this.piste.offsetTop : Math.max(scrollY, this.piste.offsetTop); this.lecture = v; this.t0 = undefined; this.reveille(); }
  pause() { if (!this.lecture) return; this.lecture = 0; this.reveille(); }
  vers(s) { scrollTo({ top: this.piste.offsetTop + (this.piste.offsetHeight - this.toile.clientHeight) * borne(s * this.fps / (this.n - 1)), behavior: 'instant' }); }
};
})();
