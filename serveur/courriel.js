import { C } from './config.js';
import { fait } from './bdd.js';
/** Envoie un e-mail de service (jamais de démarchage). Sans clé Resend, il est gardé dans le journal « courriels ». */
export async function courriel(a, sujet, texte, { repondre } = {}) {
  let etat = 'journal';
  if (C.resend.cle) try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + C.resend.cle, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: C.resend.de, to: [a], subject: sujet, text: texte, ...(repondre ? { reply_to: repondre } : {}) }), signal: AbortSignal.timeout(12e3) });
    etat = r.ok ? 'envoye' : 'refuse ' + r.status; if (!r.ok) console.error('courriel', r.status, (await r.text()).slice(0, 200));
  } catch (e) { etat = 'erreur'; console.error('courriel', e.message); }
  fait('INSERT INTO courriels(a,sujet,texte,etat,quand) VALUES(?,?,?,?,?)', a, sujet, etat === 'envoye' ? '' : texte, etat, Date.now()); return etat;
}
