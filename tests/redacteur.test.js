// Le rédacteur, sur un faux Claude : la clé qui répond, la clé refusée, et un site écrit de bout en bout par HTTP.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { demarre } from './faux.mjs';

const RACINE = resolve(import.meta.dirname, '..'), D = mkdtempSync(join(tmpdir(), 'timinov-r-')), procs = [];
let faux, claude;
/** Démarre un serveur avec cette clé et rend ce que /sante dit du rédacteur, une fois l'essai du démarrage passé. */
const lance = async (cle, n) => {
  const port = 9000 + n * 200 + Math.floor(Math.random() * 150), U = `http://localhost:${port}`;
  procs.push(spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(RACINE, 'serveur/index.js')], { env: { ...process.env, PORT: port, APP_URL: U, DATA_DIR: join(D, String(n)), ANTHROPIC_API_KEY: cle, ANTHROPIC_URL: claude }, stdio: 'ignore' }));
  for (let i = 0; i < 100; i++) { const j = await fetch(U + '/sante').then(r => r.json(), () => null); if (j && j.redacteur !== 'inconnu') return j; await new Promise(z => setTimeout(z, 150)); }
  throw new Error('le serveur ne dit pas où en est le rédacteur');
};
before(async () => { faux = await demarre(); claude = `http://127.0.0.1:${faux.address().port}/claude`; });
after(() => { for (const p of procs) p.kill(); faux?.close(); rmSync(D, { recursive: true, force: true }); });

test('au démarrage, le serveur dit si la clé Claude répond', async () => {
  assert.deepEqual(await lance(' cle-d-essai\n', 0), { ok: true, redacteur: 'pret' });   // collée avec un espace et un retour à la ligne : elle passe quand même
  assert.equal((await lance('cle-refusee', 1)).redacteur, 'refuse');
  assert.equal((await lance('', 2)).redacteur, 'absent');
  const d = JSON.parse(faux.appels.find(a => a[1] === '/claude')[2]); assert.equal(d.output_config.format.type, 'json_schema'); assert.equal(d.model, 'claude-sonnet-5-6');
});

test('un site écrit par Claude : premier jet corrigé, vrai prix gardé, prix inventé jeté', async () => {
  const items = [{ nom: 'Baguette', detail: 'Cuite au four à bois', prix: '1,20 €' }, { nom: 'Pain au levain', detail: 'Le vendredi', prix: '4 €' }, { nom: 'Pains spéciaux', detail: '', prix: '' }, { nom: 'Viennoiseries', detail: '', prix: '' }, { nom: 'Gâteaux', detail: 'Sur commande', prix: '' }], seo = { titre: 'Boulangerie à Gaillac', description: 'Pain au four à bois, rue Portal.' };
  faux.jets = [
    { accroche: 'Découvrez notre pain depuis 1987 !', phrase: 'Rue Portal, à Gaillac.', offre: { titre: 'Dans la vitrine', items }, apropos: { titre: 'La maison', texte: 'Le pain cuit au four à bois.' }, legendes: [], seo },
    { accroche: 'Du pain cuit au feu de bois.', phrase: 'Rue Portal, à Gaillac, de 7 h à 19 h. Le pain au levain sort le vendredi.', offre: { titre: 'Dans la vitrine', items }, apropos: { titre: 'La maison', texte: 'Le pain cuit au four à bois. Le vendredi, c’est le jour du pain au levain.' }, legendes: [], seo },
  ];
  Object.assign(process.env, { DATA_DIR: join(D, 'direct'), ANTHROPIC_API_KEY: 'cle-d-essai', ANTHROPIC_URL: claude });
  const { ecrisSite, sante } = await import('../serveur/generation.js'), avant = faux.appels.length;
  const r = await ecrisSite({ nom: 'Au Pain levé', metier: 'boulangerie', ville: 'Gaillac', rue: '6 rue Portal', cp: '81600', horaires: 'Tu-Sa 07:00-19:00' }, {}, 'Four à bois. Pain au levain le vendredi. Baguette 1,20 €.');
  const A = faux.appels.slice(avant).filter(a => a[1] === '/claude'); assert.equal(A.length, 2, 'un jet puis une correction'); assert.match(JSON.parse(A[1][2]).messages[0].content, /mot banni|point d’exclamation|nombre absent/);
  assert.equal(r.par, 'claude'); assert.equal(r.alerte, undefined); assert.equal(r.contenu.accroche, 'Du pain cuit au feu de bois.'); assert.equal(sante.redacteur, 'pret');
  const prix = Object.fromEntries(r.contenu.offre.items.map(i => [i.nom, i.prix])); assert.equal(prix.Baguette, '1,20 €'); assert.equal(prix['Pain au levain'], '', 'le 4 € n’est pas dans les notes');
});
