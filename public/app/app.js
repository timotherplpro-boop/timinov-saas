import { h, mets, $, S, CONF, api, affiche, va, vers, rafraichis, credits, nombre, boite, oups, ici } from './noyau.js';
import './ecrans/acces.js'; import './ecrans/tableau.js'; import './ecrans/radar.js'; import './ecrans/prospects.js'; import './ecrans/sites.js'; import './ecrans/editeur.js'; import './ecrans/argumentaire.js'; import './ecrans/abonnement.js'; import './ecrans/compte.js'; import './ecrans/commercant.js';

const MENU = [['/app', 'Tableau de bord', 'Accueil'], ['/app/radar', 'Radar'], ['/app/prospects', 'Prospects'], ['/app/sites', 'Sites'], ['/app/argumentaire', 'Argumentaire'], ['/app/abonnement', 'Abonnement'], ['/app/compte', 'Compte']];
const app = $('#app'), M = h('main', { id: 'ecran' }), barre = h('nav.cote', { 'aria-label': 'Principal' }), bas = h('nav.bas', { 'aria-label': 'Principal' }), haut = h('header.tete');
export async function sors() { try { await api('POST', '/api/deconnexion', {}); } catch (e) { oups(e); return; } S.compte = null; va('/app/connexion'); }
const plus = () => boite('Plus', () => h('ul.plus', MENU.slice(4).map(([c, n]) => h('li', vers(c, n))), S.compte?.admin && h('li', vers('/app/gestion', 'Gestion')), h('li', h('a', { href: '/' }, 'Le site Timinov')), !CONF.demo && h('li', h('button.lien', { type: 'button', onclick: sors }, 'Se déconnecter'))));
let chemin = '/app';
function cadre() {
  const la = c => c === '/app' ? chemin === '/app' : chemin.startsWith(c), l = ([c, n], cl) => vers(c, { 'aria-current': la(c) ? 'page' : null, class: cl }, n), n = credits();
  mets(barre, vers('/app', { class: 'marque' }, 'Timinov'), h('div', MENU.map(x => l(x)), S.compte?.admin && l(['/app/gestion', 'Gestion'])), h('p.reste', vers('/app/abonnement', h('b', nombre(n)), n > 1 ? ' crédits' : ' crédit')));
  mets(haut, vers('/app', { class: 'marque' }, 'Timinov'), vers('/app/abonnement', { class: 'reste' }, h('b', nombre(n)), ' crédits')); mets(bas, MENU.slice(0, 4).map(([c, a, b]) => l([c, b || a])), h('button', { type: 'button', onclick: plus, 'aria-current': MENU.slice(4).some(([c]) => la(c)) ? 'page' : null }, 'Plus'));
}
document.addEventListener('ecran', e => { chemin = e.detail.chemin; document.body.className = [e.detail.libre ? 'libre' : 'dedans', e.detail.plein ? 'plein' : ''].filter(Boolean).join(' '); if (!e.detail.libre) cadre(); });
document.addEventListener('compte', () => { if (!document.body.classList.contains('libre') && S.compte) cadre(); });
mets(app, haut, barre, M, bas);
(async () => { try { if (!/^\/commercant\//.test(ici)) await rafraichis(); } catch (e) { mets(M, h('div.vide', h('h1', 'Timinov ne répond pas.'), h('p', e.message), h('button.bouton', { type: 'button', onclick: () => location.reload() }, 'Réessayer'))); return; } affiche(); })();
