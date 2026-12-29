// Largeur de chaque lettre, en centièmes de la taille du texte, pour les quatre écritures de titre. Mesuré dans le navigateur.
const L = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 \'’-&.,!?/œæŒ';
const T = {
  franche: '55 56 53 56 54 30 55 55 26 26 54 26 82 55 56 56 56 36 51 33 55 50 76 54 50 48 66 65 67 67 62 56 72 69 29 56 67 55 83 69 72 62 72 66 61 59 68 64 88 65 64 60 55 53 55 55 55 55 55 53 55 55 17 24 25 30 71 28 28 29 55 29 87 84 106',
  ronde: '59 64 57 64 59 41 60 63 28 28 59 28 95 63 61 64 64 44 55 41 63 59 89 59 60 53 71 69 68 70 62 59 72 72 30 37 69 51 94 78 72 64 74 68 66 60 73 69 102 71 67 59 67 35 61 62 65 61 66 54 66 66 23 20 21 36 75 25 20 29 43 29 97 93 98',
  livre: '60 57 49 60 49 40 53 68 35 35 64 35 105 70 57 61 57 53 52 42 65 61 94 60 59 54 81 68 76 76 73 66 78 90 40 47 80 67 104 88 81 67 81 79 72 78 80 81 123 87 81 74 61 42 54 53 58 54 61 57 56 61 25 21 32 51 81 31 32 37 54 50 85 87 122',
  fine: '54 62 51 62 53 35 60 60 31 31 62 36 87 60 56 62 62 46 44 35 59 55 78 58 56 47 78 67 72 74 63 60 75 77 40 48 73 61 88 78 76 65 76 73 57 68 73 78 104 78 75 60 63 45 56 53 61 51 57 51 56 57 25 22 23 36 82 22 23 33 56 53 88 81 98',
};
const M = Object.fromEntries(Object.entries(T).map(([e, t]) => { const n = t.split(' '); return [e, Object.fromEntries([...L].map((c, i) => [c, +n[i]]))]; })), ESPACE = { franche: -3, ronde: -3, livre: -1.5, fine: -2.5 };
/** Largeur d'un texte en « em », espacement compris. */
export const largeur = (t, e) => { const m = M[e] || M.ronde; return [...String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '')].reduce((s, c) => s + (m[c] ?? 66) + (ESPACE[e] ?? -3), 0) / 100; };
/** Largeur de référence pour poser un nom sur n lignes au plus sans jamais couper un mot. */
export function reference(t, e, n = 2) { const mots = String(t).trim().split(/\s+/), l = mots.map(x => largeur(x, e)), esp = largeur(' ', e); let bas = Math.max(...l), haut = l.reduce((a, b) => a + b + esp, 0); const tient = w => { let k = 1, x = 0; for (const v of l) { if (x && x + esp + v > w) { k++; x = v; } else x += (x ? esp : 0) + v; } return k <= n; }; for (let i = 0; i < 18; i++) { const w = (bas + haut) / 2; if (tient(w)) haut = w; else bas = w; } return Math.max(1.6, tient(Math.max(...l)) ? Math.max(...l) : haut) * 1.025; }
