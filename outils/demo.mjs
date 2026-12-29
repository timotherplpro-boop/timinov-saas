// Fabrique la démonstration : `npm run demo -- dossier`. Un site statique, sans serveur, avec une commune inventée.
import { spawn } from 'node:child_process';
import { cp, mkdir, rm, writeFile, readFile } from 'node:fs/promises';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const R = resolve(import.meta.dirname, '..'), S = resolve(process.argv[2] || join(R, 'demo-construite')), PORT = 8900 + Math.floor(Math.random() * 90), U = `http://localhost:${PORT}`, D = mkdtempSync(join(tmpdir(), 'timinov-demo-'));
const proc = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(R, 'serveur/index.js')], { env: { ...process.env, PORT, APP_URL: U, DATA_DIR: D, STRIPE_SECRET_KEY: '', ANTHROPIC_API_KEY: '', RESEND_API_KEY: '', SITES_DOMAIN: '' }, stdio: 'inherit' });
try {
  for (let i = 0; i < 60; i++) { if (await fetch(U + '/sante').then(r => r.ok, () => false)) break; await new Promise(z => setTimeout(z, 150)); }
  const plan = await (await fetch(U + '/sitemap.xml')).text(), L = [...plan.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]).pathname), P = {}; let tete, pied;
  for (const c of L) { const r = await fetch(U + c); if (!r.ok) throw new Error(`${c} : ${r.status}`); const h = (await r.text()).replaceAll(U, 'https://timinov.exemple'); for (const [, l] of h.matchAll(/href="(\/[a-z][a-z0-9\/-]*)"/g)) if (!L.includes(l) && !/^\/(app|vitrine|films|fonts|site)(\/|$)/.test(l) && !/^\/modeles\/./.test(l)) L.push(l); const t = h.match(/<title>(.*?)<\/title>/)[1]; if (/^\/exemples\/./.test(c)) { P[c] = { t: t.split(',')[0], h }; continue; } P[c] = { t, c: h.match(/<body class="([^"]*)"/)?.[1] || '', h: h.match(/<main[^>]*>([\s\S]*)<\/main>/)[1] }; tete ??= h.match(/<header class="tete">[\s\S]*?<\/header>/)[0]; pied ??= h.match(/<footer class="bas">[\s\S]*?<\/footer>/)[0]; }
  await rm(S, { recursive: true, force: true }); await mkdir(join(S, 'demo'), { recursive: true }); for (const d of ['app', 'site', 'vitrine', 'films', 'fonts']) await cp(join(R, 'public', d), join(S, d), { recursive: true }); await cp(join(R, 'partage'), join(S, 'partage'), { recursive: true }); await rm(join(S, 'app/index.html'));
  for (const f of ['demo.js', 'demo.css', 'serveur.js', 'communes.json']) await cp(join(R, 'outils/demo', f), join(S, 'demo', f)); await writeFile(join(S, 'demo/pages.json'), JSON.stringify(P));
  const vers = h => h.replaceAll('"/films/', '"films/').replaceAll('"/vitrine/', '"vitrine/');
  await writeFile(join(S, 'index.html'), vers(`<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Timinov, démonstration</title>
<meta name="claude:search" content="Démonstration cliquable de Timinov, un logiciel en ligne pour vendre des sites internet aux commerces qui n’en ont pas : site public avec tarifs et guides, puis application avec radar sur carte, liste de prospects, scripts d’appel, éditeur de sites-films qui avancent au défilement, abonnement et page du commerçant. Fond blanc, bleu vif, grands titres à empattement. Commune, commerces et chiffres inventés.">
<link rel="icon" href="vitrine/icone.svg" type="image/svg+xml">
<link rel="stylesheet" href="vitrine/vitrine.css" id="css-vitrine"><link rel="stylesheet" href="app/app.css" id="css-app" disabled><link rel="stylesheet" href="demo/demo.css">
<script src="site/film.js" defer></script><script src="demo/demo.js" type="module"></script>
</head>
<body class="${P['/'].c}">
<div class="bande"><span class="long">Démonstration : la commune, les commerces et les chiffres sont inventés, rien n’est envoyé.</span><span class="court">Démo : tout est inventé.</span><button type="button" id="bascule">Ouvrir l’application</button></div>
<div id="vitrine">${tete}<main id="contenu">${P['/'].h}</main>${pied}</div>
<div id="app" hidden></div>
</body>
</html>
`));
  console.log(`${L.length} pages, démonstration dans ${S}`);
} finally { proc.kill(); await rm(D, { recursive: true, force: true }); }
