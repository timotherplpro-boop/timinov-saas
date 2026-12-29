// Petites fonctions communes au serveur et au navigateur.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const sansAccent = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const slug = (s, n = 48) => sansAccent(s).toLowerCase().replace(/œ/g, 'oe').replace(/&/g, ' et ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, n).replace(/-+$/, '') || 'site';
export const nombre = (n, d = 0) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d }).format(n);
export const euro = n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
export const jour = (t, o = { day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', ...o }).format(new Date(t));
export const pluriel = (n, un, des = un + 's') => `${nombre(n)} ${n >= 2 ? des : un}`;
export const chiffres = s => String(s ?? '').replace(/\D/g, '');

/** 0563574912, +33 5 63 57 49 12… → 05 63 57 49 12 ; un numéro étranger reste tel quel. */
export function telJoli(s) { const t = String(s ?? '').trim(); let c = chiffres(t); if (/^(\+|00)33/.test(t.replace(/\s/g, ''))) c = '0' + c.replace(/^(00)?33/, '').replace(/^0/, ''); return /^0\d{9}$/.test(c) ? c.replace(/(\d\d)(?=\d)/g, '$1 ') : t; }
export function telLien(s) { const j = chiffres(telJoli(s)); return /^0\d{9}$/.test(j) ? '+33' + j.slice(1) : String(s ?? '').replace(/[^\d+]/g, ''); }
export const mobile = s => /^0[67]/.test(chiffres(telJoli(s)));
export const courrielOk = s => /^[^\s@<>"']{1,64}@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(String(s ?? ''));

/* ---------- couleurs ---------- */
export const hexa = s => /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : null;
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const clarte = h => { const [r, v, b] = rvb(h).map(lin); return .2126 * r + .7152 * v + .0722 * b; };
export const contraste = (a, b) => { const x = clarte(a), y = clarte(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
export const melange = (a, b, k) => { const x = rvb(a), y = rvb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
/** Encre lisible posée sur une couleur. */
export const surCouleur = (c, clair = '#ffffff', fonce = '#101114') => contraste(c, clair) >= 4.5 || contraste(c, clair) >= contraste(c, fonce) ? clair : fonce;
/** Assombrit ou éclaircit une couleur jusqu'à ce qu'elle se lise sur le fond. */
export function lisible(c, fond, mini = 4.5) { const vers = clarte(fond) > .4 ? '#000000' : '#ffffff'; let x = c; for (let k = 0; k <= 1 && contraste(x, fond) < mini; k += .05) x = melange(c, vers, k); return x; }

/* ---------- horaires OpenStreetMap → texte français ---------- */
const JO = { Mo: 'lundi', Tu: 'mardi', We: 'mercredi', Th: 'jeudi', Fr: 'vendredi', Sa: 'samedi', Su: 'dimanche' }, OR = Object.keys(JO);
const heure = h => { const [a, b] = h.split(':'); return `${+a} h${b && b !== '00' ? ' ' + b : ''}`; };
export function horairesOsm(s) {
  if (!s || s.length > 220 || /\b(PH|SH|week|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|sunrise|sunset|"|\[)/.test(s.replace(/;?\s*PH off/g, ''))) return [];
  if (/^24\/7$/.test(s.trim())) return [{ jours: 'tous les jours', heures: 'jour et nuit' }];
  const L = [];
  for (const r of s.replace(/;?\s*PH off/g, '').split(';').map(x => x.trim()).filter(Boolean)) {
    const m = r.match(/^((?:Mo|Tu|We|Th|Fr|Sa|Su)(?:\s*[-,]\s*(?:Mo|Tu|We|Th|Fr|Sa|Su))*)?\s*(off|closed|(?:\d{1,2}:\d\d\s*-\s*\d{1,2}:\d\d\+?)(?:\s*,\s*\d{1,2}:\d\d\s*-\s*\d{1,2}:\d\d\+?)*)$/); if (!m) return [];
    const j = (m[1] || 'Mo-Su').split(',').map(x => { const [a, b] = x.trim().split('-').map(y => y.trim()); return b ? (a === 'Mo' && b === 'Su' ? 'tous les jours' : OR.indexOf(b) - OR.indexOf(a) === 1 ? `${JO[a]} et ${JO[b]}` : `du ${JO[a]} au ${JO[b]}`) : JO[a]; });
    L.push({ jours: j.length > 1 ? j.slice(0, -1).join(', ') + ' et ' + j.at(-1) : j[0], heures: /off|closed/.test(m[2]) ? 'fermé' : m[2].split(',').map(x => { const [a, b] = x.replace('+', '').split('-').map(y => y.trim()); return `${heure(a)} à ${heure(b)}`; }).join(' et ') });
  }
  return L;
}
export function distance(a, b) { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2), y = Math.sin((b.lng - a.lng) * r / 2), k = x * x + Math.cos(a.lat * r) * Math.cos(b.lat * r) * y * y; return 12742e3 * Math.asin(Math.sqrt(k)); }

/* ---------- « du lundi au vendredi » → numéros de jours (1 = lundi … 7 = dimanche) ---------- */
const NJ = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export function joursDe(t) {
  const s = sansAccent(t).toLowerCase(), S = new Set(); if (/tous les jours|7 ?j|7 jours/.test(s)) return new Set([1, 2, 3, 4, 5, 6, 7]);
  const r = s.replace(/(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s*(?:au|a|-|–)\s*(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)/g, (_, a, b) => { let i = NJ.indexOf(a), z = NJ.indexOf(b); for (let k = 0; k < 7; k++) { S.add(i + 1); if (i === z) break; i = (i + 1) % 7; } return ''; });
  NJ.forEach((j, i) => { if (r.includes(j)) S.add(i + 1); }); return S;
}
export const horaireDuJour = (h, d = new Date()) => { const j = new Date(d).getDay() || 7, x = (h || []).find(l => joursDe(l.jours).has(j)); return x ? x.heures : null; };
