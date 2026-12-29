// Guides publics. Mise en forme : « ## » pour un titre, « - » pour une liste, le reste en paragraphes, [texte](adresse) pour un lien.
const g = (id, partie, titre, resume, corps) => ({ id, partie, titre, resume, corps });
export const PARTIES = ['Se lancer', 'Trouver', 'Vendre'];
export const GUIDES = [
g('commencer', 'Se lancer', 'Vendre des sites aux commerces de ta ville', 'Le chemin complet, de la première recherche au premier site payé.', `Un commerce sans site n’est pas un commerce en retard. C’est souvent un commerce occupé. Le boulanger se lève à trois heures, la coiffeuse finit à dix-neuf, et personne n’a jamais posé un site tout fait devant eux.

C’est ça, le métier : arriver avec le travail commencé.

## Quatre gestes

- Chercher les commerces d’une commune qui n’ont pas de site indiqué.
- En garder vingt, et vérifier chacun à la main.
- Fabriquer une maquette avec le nom du commerce dessus.
- Aller la montrer.

## Pourquoi une maquette avant l’accord

Parce qu’un site se regarde, il ne se raconte pas. Une maquette n’est pas en ligne : elle s’ouvre avec un lien privé, elle porte la mention « maquette », et elle disparaît si la personne n’en veut pas. Mettre en ligne un site au nom de quelqu’un sans son accord, en revanche, c’est non.

## Ce qui prend du temps

Pas le site. Les conversations. Prévois une heure par jour pour appeler et passer voir les gens, et tiens-la un mois avant de juger.

## Par où commencer ce soir

Ouvre le [radar](/explorateur), tape ta commune, et compte. Tu seras surpris du nombre.`),
g('statut', 'Se lancer', 'Ce qu’il faut avant d’envoyer une facture', 'Statut, assurance, mentions : la liste courte pour être en règle.', `Tu peux faire des maquettes et en parler sans rien créer. Pour être payé, il te faut une activité déclarée et un numéro SIRET.

## La micro-entreprise

C’est la forme la plus simple pour commencer seul. La déclaration se fait en ligne et sans frais sur le guichet officiel, [formalites.entreprises.gouv.fr](https://formalites.entreprises.gouv.fr). Méfie-toi des courriers payants qui arrivent ensuite : ils ne viennent pas de l’État.

Tu déclares ton chiffre d’affaires sur [autoentrepreneur.urssaf.fr](https://www.autoentrepreneur.urssaf.fr), au mois ou au trimestre. Les cotisations se calculent dessus. Les taux et les plafonds changent presque tous les ans : lis ceux de l’année en cours, pas ceux d’un vieil article.

## Sur ta facture

- Ton nom, ton adresse, ton SIRET.
- Le nom et l’adresse du client.
- Un numéro qui se suit, une date.
- Ce que tu as livré, le prix, la date de paiement.
- La mention de TVA qui correspond à ton cas. En franchise : « TVA non applicable, art. 293 B du CGI ».

## L’assurance

Une assurance responsabilité civile professionnelle n’est pas obligatoire pour ce métier, mais elle évite de porter seul une erreur. Demande un devis à ton assureur avant ton premier client.

Ce guide ne remplace pas un comptable. Si tu es salarié, relis aussi ton contrat : certaines clauses limitent les activités à côté.`),
g('prix', 'Se lancer', 'Combien demander pour un site', 'Fixer un prix qu’on ose dire, et le tenir.', `Il n’y a pas de prix officiel. Il y a un prix que tu peux expliquer et un prix que le commerçant peut comprendre.

## Partir du métier

Timinov propose une fourchette de repère pour chaque métier, visible dans la fiche du commerce et sur les pages [par métier](/metiers). C’est un point de départ, pas une promesse : une onglerie à Rodez et un domaine de mariage près de Bordeaux n’ont ni les mêmes besoins ni les mêmes moyens.

## Ce qui fait monter le prix

- Un film tourné chez lui plutôt que des images d’illustration.
- Des photos faites par toi.
- Une carte, un catalogue ou des chambres à saisir.
- Le nom de domaine et l’adresse e-mail à installer.

## Une fois, ou tous les mois

Deux façons de faire tiennent debout. Un prix de création, puis un petit abonnement qui paie l’hébergement et les retouches. Ou un prix unique, avec une année comprise. Écris ce qui est compris et ce qui ne l’est pas : une retouche par mois, oui ; un deuxième site, non.

## Le dire

Annonce le chiffre, puis tais-toi. Le silence est inconfortable pour toi, pas pour lui : il réfléchit. Si c’est trop cher, enlève quelque chose avant de baisser le prix. Baisser sans rien enlever, c’est dire que le premier prix était faux.`),
g('reconnaitre', 'Trouver', 'Reconnaître un commerce qui a besoin d’un site', 'Trier vingt noms en dix minutes, avant de décrocher le téléphone.', `Le radar te donne des commerces dont la fiche publique n’indique pas de site. C’est un indice, pas une preuve. OpenStreetMap est tenue par des bénévoles, et certaines fiches ont du retard.

## Vérifier d’abord

Cherche le nom et la ville. Trois cas :

- Rien, ou seulement des annuaires : garde-le.
- Une page Facebook ou Instagram : garde-le aussi, il a déjà des photos et des clients qui le suivent.
- Un vrai site : retire-le. Sauf s’il est cassé, illisible sur téléphone ou vieux de dix ans. Mais c’est une autre conversation.

## Les bons signes

- Il est ouvert et il y a du monde.
- On lui pose toujours les mêmes questions : horaires, prix, places.
- Il vend quelque chose qui se regarde : une assiette, une coupe, une pièce de cuir.
- Il a des avis récents, et il y répond.

## Les mauvais

- Une enseigne nationale : le site existe, il est au siège.
- Un commerce à vendre ou qui ferme.
- Quelqu’un qui a déjà dit non. On note, on respecte.

## Vingt, pas deux cents

Vingt commerces que tu connais valent mieux que deux cents noms. Tu peux y passer, tu sais de quoi tu parles, et ils se connaissent entre eux.`),
g('appeler', 'Trouver', 'Appeler un commerçant sans lire un texte', 'Six étapes, deux minutes, et la bonne heure pour chaque métier.', `Au téléphone, on n’entend pas ton argumentaire. On entend si tu lis.

## Avant

Une feuille avec trois choses : le nom de la personne si tu l’as, ce que tu as vu chez lui, et deux créneaux pour passer. C’est tout.

## La bonne heure

- Restaurant : entre 15 h et 17 h. Jamais pendant le service.
- Coiffeur, barbier, institut : en début de matinée, le mardi ou le mercredi.
- Artisan du bâtiment : avant 8 h ou après 17 h.
- Boutique : en milieu de matinée.

## Pendant

Dis qui tu es, pourquoi lui, et que la maquette existe. Puis propose de passer. Le script complet est dans l’application, avec le nom du commerce déjà placé.

## Ce que dit la loi

Depuis le 11 août 2026, on ne peut plus appeler un particulier pour lui vendre quelque chose sans son accord. Pour un professionnel, appelé pour son activité, la règle reste différente : tu dois dire qui tu es et respecter son refus. La CNIL détaille les deux cas sur [cette page](https://cnil.fr/fr/prospection-commerciale-par-telephone-hors-automate-dappel-quelles-sont-les-regles).

Appelle le numéro du commerce, pas un portable personnel trouvé ailleurs. Et quand on te dit non, coche « ne plus contacter ».`),
g('ecrire', 'Trouver', 'Écrire à un professionnel : ce qui est permis', 'Un e-mail court, honnête, et dans les règles.', `Un e-mail remplace mal une visite. Mais il peut ouvrir une porte, à condition de respecter la personne qui le lit.

## À qui

La règle dépend de l’adresse. À un particulier, il faut son accord avant. À un professionnel, on peut écrire sans accord préalable si l’adresse est générique, du type contact@, ou si le message a un rapport avec son métier. Dans tous les cas, il doit savoir qui écrit et pouvoir refuser simplement. C’est expliqué sur [economie.gouv.fr](https://www.economie.gouv.fr/entreprises/obligations-entreprises-envoi-courriel-newsletters) et par la [CNIL](https://cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique-sms-mms-et-automate-dappel).

En pratique : une adresse que le commerce publie lui-même pour son activité, oui. L’adresse personnelle de la patronne trouvée dans un vieux PDF, non.

## Quoi

- Une phrase vraie, que tu ne pourrais écrire qu’à lui.
- Le lien de la maquette.
- Ce que tu proposes : passer la montrer.
- Ton nom, ton statut, ton SIRET, ton adresse.
- D’où vient son adresse, et comment dire stop.

Pas de prix dans un premier message. Pas de « gratuit ». Pas de promesse sur Google.

## Combien de fois

Un message, une relance cinq jours plus tard, et c’est fini. L’application prépare les deux, mais elle n’envoie rien à ta place : tu relis, tu changes, tu envoies depuis ta propre boîte.`),
g('visite', 'Trouver', 'Entrer dans la boutique', 'La visite en dix minutes, le téléphone à la main.', `Rien ne remplace le moment où quelqu’un voit son propre nom sur un film.

## Avant de pousser la porte

Ouvre la maquette et laisse-la charger. Monte la luminosité. Coupe les notifications. Relis le nom du commerce : une faute dessus, et c’est fini.

## Dedans

Attends qu’il n’y ait plus de client. Dis bonjour, dis que tu ne viens pas acheter, et pose le téléphone devant la personne. « Faites défiler avec le doigt. » Ensuite, silence.

## Après le film

Une seule question : « Qu’est-ce qui n’est pas vrai, là-dessus ? » Elle vaut mieux que « Ça vous plaît ? », parce qu’elle met la personne au travail. Corrige devant elle, dans l’application : le texte change sous ses yeux.

## Avant de partir

Trois sorties possibles, et il t’en faut une :

- C’est oui : on fixe le prix, l’acompte et la date.
- C’est « peut-être » : on fixe le jour du prochain passage.
- C’est non : on dit merci, et on le note.

Pars avec un détail pour la fiche : le prénom, le jour de fermeture, le plat du jeudi. Il servira.`),
g('relancer', 'Trouver', 'Relancer une fois, pas dix', 'Tenir sa liste sans harceler personne.', `La plupart des ventes ne se font pas au premier appel. Elles ne se font pas au dixième non plus.

## La règle simple

- Pas de réponse au téléphone : rappelle un autre jour, à une autre heure. Trois essais, puis tu passes voir ou tu arrêtes.
- E-mail sans réponse : une relance après cinq jours. Une seule.
- « Rappelez-moi » : tu rappelles le jour dit. Pas la veille, pas la semaine d’après.
- « Non » : tu ne rappelles pas.

## Se servir des rappels

Quand tu notes un appel, donne-lui une date. Le matin, ton tableau de bord montre ceux du jour. Commence par eux : ce sont des gens à qui tu as promis quelque chose.

## Revenir avec du neuf

Une relance qui dit « avez-vous réfléchi ? » ne sert à rien. Une relance qui dit « j’ai changé la photo, vous aviez raison » vaut le déplacement. Trouve une chose vraie à apporter.`),
g('filmer', 'Vendre', 'Filmer un commerce en vingt secondes', 'Le geste, la lumière, les accords. Un téléphone suffit.', `Le film fourni donne l’idée. Le film tourné sur place fait la vente. Et tu l’as dans la poche.

## Le réglage

Tiens le téléphone à l’horizontale. Nettoie l’objectif. Choisis la meilleure qualité proposée, à 25 ou 30 images par seconde. Coupe le zoom.

## Le geste

Une seule idée : suivre une chose du début à la fin. Le pain, du pétrin au comptoir. La coupe, du premier coup de tondeuse au miroir. La voiture, du pont à la sortie.

- Avance lentement, toujours dans le même sens.
- Reste près : les mains, la matière, l’outil.
- Garde le sujet au milieu, il sera aussi montré en vertical.
- Vingt secondes en une fois, ou trois plans de sept secondes.

## La lumière

Près de la vitrine, le matin. Éteins le néon s’il fait assez clair. Ne filme pas face à la fenêtre.

## Les accords

Demande au commerçant s’il est d’accord pour filmer chez lui. Et demande aux personnes qu’on reconnaît à l’image, client ou salarié, un accord écrit. Sinon, filme les mains.

## Ensuite

Envoie la vidéo dans la page du site : Timinov la transforme en film qui avance avec le doigt. Pas de vidéo ? Trois à huit photos font l’affaire.`),
g('devis', 'Vendre', 'Devis, acompte, accord écrit', 'Une page qui évite les malentendus.', `Quand quelqu’un dit oui, écris-le tout de suite. Pas par méfiance : pour que vous parliez du même site.

## Le devis en une page

- Ce que tu livres : le site, le nombre de sections, le film, la mise en ligne.
- Ce que tu ne livres pas : le nom de domaine s’il est à sa charge, les photos si c’est lui qui les fournit.
- Le prix, l’acompte, le solde.
- La date de mise en ligne, et ce dont tu as besoin pour la tenir.
- Combien de retouches sont comprises, et pendant combien de temps.

## L’acompte

Demande-le. Un tiers à la commande est une habitude courante. Il engage les deux : tu bloques du temps, il fournit ses textes.

## L’accord pour la mise en ligne

Avant de publier, tu coches que le commerçant est d’accord et tu écris son nom. Garde aussi une trace de son côté : un devis signé ou un simple message « c’est bon pour moi, vous pouvez mettre en ligne ».

## Qui possède quoi

Dis-le clairement. Le nom de domaine doit être à son nom. Ses textes et ses photos sont à lui. S’il part, il part avec.`),
g('en-ligne', 'Vendre', 'Mettre en ligne et passer la main', 'La dernière heure de travail, dans l’ordre.', `Un site en ligne avec de faux horaires fait plus de mal que pas de site du tout. Prends l’heure qu’il faut.

## Avec le commerçant

- Les horaires, jour par jour, midi compris.
- Le téléphone : appelle-le devant lui, depuis le site.
- Les prix, un par un.
- Les phrases du film : vraies chez lui ?
- Les mentions légales : nom de l’entreprise, SIRET, responsable.

## La mise en ligne

Un bouton, et le site a une adresse. Si le commerce a déjà un nom de domaine, tu peux le relier depuis la page du site : l’application te donne la ligne à ajouter chez son fournisseur.

## Passer la main

Donne-lui son lien personnel. Avec, il change ses horaires, ses prix et ses photos, et il lit les demandes reçues. Fais-le une fois avec lui, sur son téléphone, et ajoute la page à son écran d’accueil.

## La semaine suivante

Rappelle. Demande ce qu’on lui en a dit. Et demande aussi qui, dans la rue, n’a pas encore le sien.`),
g('google', 'Vendre', 'Être trouvé : ce qu’on peut promettre', 'Ce que fait le site, ce que fait Google, et ce qu’il ne faut pas dire.', `« Est-ce que je serai premier sur Google ? » La question viendra. La réponse honnête est non, personne ne peut le promettre.

## Ce que le site fait

- Il dit clairement le métier et la ville, dans le titre et dans le texte.
- Il donne l’adresse, le téléphone et la position dans un format que les moteurs savent lire.
- Il s’ouvre vite, sur téléphone aussi.
- Il a un plan que Google et Bing peuvent suivre.

## Ce que Google décide

L’ordre des résultats, selon la recherche, l’endroit où se trouve la personne, la concurrence et l’ancienneté. Un nouveau site met souvent plusieurs semaines à apparaître.

## Ce que le commerçant peut faire

Sa fiche Google compte beaucoup : il faut la réclamer, la remplir, y mettre des photos et y ajouter l’adresse du site. Ça prend une demi-heure et c’est à lui de la garder, avec son propre compte.

## Ce qu’il ne faut pas dire

« Premier en un mois », « garanti sur Google », « x clients de plus ». Si c’est faux, tu perds le client et la rue avec. Dis ce que tu livres, et laisse le site faire le reste.`),
];
export const guide = id => GUIDES.find(x => x.id === id);
