// Les mots pour vendre : appel, visite, e-mail, relance, objections. {champs} remplis avec le commerce et la signature.
export const APPEL = [
  { titre: 'Dire qui tu es', dit: ['Bonjour, {moi} à l’appareil. Je fabrique des sites internet pour les commerces autour de {ville}.', 'Vous avez deux minutes, ou je rappelle à un autre moment ?'], pense: 'S’il y a du monde derrière, propose tout de suite un autre horaire.' },
  { titre: 'Dire pourquoi lui', dit: ['J’ai cherché {nom} sur internet. J’ai trouvé l’adresse et le téléphone, mais pas de site. C’est bien ça ?'], pense: 'Vérifie avant d’appeler : une recherche avec le nom et la ville suffit.' },
  { titre: 'Montrer que c’est déjà fait', dit: ['J’ai préparé une maquette avec votre nom dessus. Elle n’est pas en ligne, personne d’autre n’a le lien.', 'Je peux passer vous la montrer sur mon téléphone, ça prend dix minutes.'], pense: 'Ne décris pas le site au téléphone. Il se regarde.' },
  { titre: 'Écouter', dit: ['Comment vos clients vous trouvent, aujourd’hui ?', 'Qu’est-ce qu’on vous demande tout le temps au téléphone ?'], pense: 'Note ses mots : ils iront sur le site.' },
  { titre: 'Prendre rendez-vous', dit: ['Jeudi à 15 h, ou plutôt vendredi matin avant l’ouverture ?'], pense: 'Deux créneaux précis. Un rendez-vous flou n’existe pas.' },
  { titre: 'S’il dit non', dit: ['Pas de souci, je ne vous rappelle pas. Bonne journée.'], pense: 'Note « ne plus contacter » et tiens parole.' },
];
export const VISITE = [
  { titre: 'Choisir l’heure', dit: [], pense: 'Un restaurant entre 15 h et 17 h, un salon le mardi matin, un artisan avant 8 h ou après 17 h.' },
  { titre: 'Entrer', dit: ['Bonjour, je ne viens pas acheter, je viens vous montrer quelque chose qui porte votre nom.'], pense: 'Le téléphone est déjà ouvert sur la maquette.' },
  { titre: 'Laisser regarder', dit: ['Faites défiler avec le doigt.'], pense: 'Tais-toi pendant le film. C’est lui qui parle.' },
  { titre: 'Corriger ensemble', dit: ['Qu’est-ce qui n’est pas vrai, là-dessus ?'], pense: 'Change le texte devant lui, dans l’application. Le site devient le sien.' },
  { titre: 'Filmer', dit: ['Je peux filmer vingt secondes ici ? Ce soir, c’est votre commerce qui sera dans le film.'], pense: 'Demande l’accord des personnes qu’on reconnaît à l’image.' },
  { titre: 'Annoncer le prix', dit: ['Le site complet, en ligne, avec vos textes et vos photos, c’est {prix}.'], pense: 'Dis le chiffre, puis attends.' },
];
export const COURRIEL = { objet: '{nom} : une maquette de site à regarder', texte: `Bonjour,

{personnel}

Je fabrique des sites internet pour des commerces autour de {ville}. Je n’en ai pas trouvé pour {nom}, alors j’ai préparé une maquette avec votre nom : {maquette}

Elle n’est pas en ligne et personne d’autre n’a le lien. Si elle vous parle, je passe vous la montrer et on regarde ensemble ce qu’il faut changer. Sinon, dites-le-moi et je la supprime.

{signature}

Votre adresse vient de {source}. Pour ne plus recevoir de message de ma part, répondez STOP.{politique}` };
export const RELANCE = { objet: 'Re : {nom}, la maquette', texte: `Bonjour,

Je vous ai écrit il y a quelques jours au sujet d’une maquette de site pour {nom} : {maquette}

C’est mon seul rappel. Si ce n’est pas le moment, je la supprime et je ne vous écris plus. Si vous voulez la voir ensemble, répondez avec un jour et une heure.

{signature}

Votre adresse vient de {source}. Pour ne plus recevoir de message de ma part, répondez STOP.{politique}` };
export const OBJECTIONS = [
  ['J’ai déjà une page Facebook.', 'Gardez-la, elle est utile. Mais elle montre ce que Facebook décide, et ceux qui n’ont pas de compte s’arrêtent à la porte. Le site, lui, s’ouvre pour tout le monde et garde vos horaires et vos prix au même endroit.'],
  ['C’est combien ?', '{prix}, une fois, pour le site complet. Regardez d’abord s’il vous plaît : s’il ne vous plaît pas, le prix n’a pas d’importance.'],
  ['Je n’ai pas le temps.', 'C’est pour ça qu’il est déjà fait. Il me faut dix minutes pour vérifier ce qui est faux, et une fois en ligne vous changez vos horaires depuis votre téléphone.'],
  ['J’ai assez de clients.', 'Tant mieux. Alors il servira à répondre à votre place : les horaires, la carte, comment réserver. Combien d’appels par jour pour ces questions-là ?'],
  ['Mon neveu s’en occupe.', 'Très bien. Où en est-il ? S’il avance, je vous laisse. S’il n’a pas commencé, prenez le mien en attendant.'],
  ['On me démarche tous les jours.', 'Je m’en doute. La différence, c’est que je ne vous vends pas une idée : il est là, avec votre nom. Regardez trente secondes, et je m’en vais si ça ne vous dit rien.'],
  ['Est-ce que je serai premier sur Google ?', 'Je ne peux pas vous le promettre, et personne ne le peut. Ce que je fais : une page rapide, avec votre métier, votre ville et vos horaires, que Google sait lire. Le reste dépend de la concurrence et du temps.'],
  ['Et après, qui s’en occupe ?', 'Moi. Vous avez mon numéro, et vous avez aussi un lien pour changer seul vos horaires, vos prix et vos photos.'],
  ['Je vais réfléchir.', 'Bien sûr. Qu’est-ce qui vous retient : le prix, le moment, ou quelque chose sur le site ? Je vous rappelle mardi, ça vous va ?'],
];
export const remplis = (t, v) => String(t).replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
/** Valeurs à glisser dans les textes. Ce qui manque reste visible entre crochets. */
export function valeurs({ prospect: p, compte: c, maquette, source, personnel, prix }) {
  const s = c?.signature || {}, sig = [c?.nom || '[ton nom]', s.activite, [s.statut, s.siret && 'SIRET ' + s.siret].filter(Boolean).join(', ') || '[ton statut et ton SIRET]', s.adresse || '[ton adresse professionnelle]', [s.tel, s.courriel || c?.courriel].filter(Boolean).join(' · ')].filter(Boolean).join('\n');
  return { moi: c?.nom || '[ton nom]', nom: p?.nom || '[le commerce]', ville: p?.ville || '[la ville]', prix: prix ? `${prix} €` : '[ton prix]', maquette: maquette || '[lien de la maquette]', signature: sig, source: source || '[où tu as trouvé l’adresse]', personnel: personnel || '[une phrase vraie, que tu ne pourrais écrire qu’à lui]', politique: s.politique ? ` Vos données : ${s.politique}` : '' };
}
