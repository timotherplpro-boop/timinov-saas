# Timinov

Trouver les commerces sans site, préparer leur page avec leur nom sur un film qui avance au défilement, la leur vendre, la mettre en ligne.

Aucune dépendance à installer : Node 22.13 ou plus récent, et ffmpeg pour fabriquer les films.

## Le lancer chez soi

```
cp .env.exemple .env
npm start            # http://localhost:3000
npm test             # le parcours complet, sur une base vide, sans rien envoyer
npm run demo         # refait la démonstration cliquable dans demo-construite/
```

Sans aucune clé, tout marche sauf : le paiement, l'envoi des e-mails (ils restent dans la table `courriels`) et le rédacteur (les sites prennent les textes du métier).

## Le mettre en ligne

### Sur Railway, pour commencer

1. Mets ce dossier dans un dépôt GitHub privé : https://github.com/new
2. Crée un projet à partir de ce dépôt : https://railway.com/new. Railway lit le `Dockerfile`, il n'y a rien à régler.
3. Dans le service, ajoute un **volume** monté sur `/data`. Sans lui, la base et les images disparaissent à chaque mise à jour. Aide : https://docs.railway.com/volumes
4. Dans **Variables**, recopie `.env.exemple` avec tes valeurs. `APP_URL` doit être l'adresse définitive en `https://`. Ne mets pas `PORT`, Railway s'en charge, et laisse `SITES_CNAME` vide.
5. Dans **Settings, Public Networking**, ajoute ton domaine et les deux lignes DNS que Railway te donne. Aide : https://docs.railway.com/networking/domains/working-with-domains
6. Crée ton compte sur le site avec l'adresse mise dans `ADMIN_EMAILS` : l'écran « Gestion » apparaît.

Domaines des commerçants : Railway accepte 2 domaines par service avec l'offre Hobby et 20 avec l'offre Pro. Pour chacun, tu l'ajoutes dans Railway, puis tu recopies ses lignes DNS dans l'écran « Gestion ». La personne les reçoit par e-mail.

### Sur un petit serveur, quand les domaines se multiplient

`docker-compose.yml` et `Caddyfile` sont prêts : Caddy crée tout seul le certificat de chaque domaine, sans limite et sans geste de ta part.

1. Prends un serveur Linux avec Docker (https://docs.docker.com/engine/install/) et fais pointer ton domaine dessus.
2. Copie ce dossier, puis `cp .env.exemple .env` et remplis-le. Mets `SITES_CNAME` à ton domaine : l'application donne alors la bonne ligne DNS toute seule.
3. `DOMAINE=app.timinov.online docker compose up -d --build`

Dans les deux cas, une seule instance : la base est un fichier SQLite. C'est largement assez pour commencer.

### Stripe

1. Clé secrète : https://dashboard.stripe.com/apikeys, dans `STRIPE_SECRET_KEY`. Commence avec la clé de test.
2. Avis de paiement : https://dashboard.stripe.com/webhooks, adresse `https://ton-domaine/api/stripe`, événements `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, `customer.subscription.deleted`. La clé de signature va dans `STRIPE_WEBHOOK_SECRET`.
3. Active la page client (carte, factures, résiliation) : https://dashboard.stripe.com/settings/billing/portal

Il n'y a aucun produit à créer dans Stripe : les prix sont lus dans `partage/offres.js`.

### Rédacteur et e-mails

- Claude : https://platform.claude.com/settings/keys, dans `ANTHROPIC_API_KEY`. Un site écrit = un appel, deux quand le premier jet ne respecte pas les règles (longueurs, mots bannis, chiffre absent des notes). Le modèle se choisit avec `CLAUDE_MODEL`. Au démarrage, le serveur fait un appel minuscule pour savoir si la clé répond : `/sante` dit alors `"redacteur": "pret"`, `"refuse"` (clé refusée ou expirée), `"en_panne"` ou `"absent"` (pas de clé), et l'écran Gestion le répète. Une clé créée dans la console expire par défaut au bout de 30 jours : choisis la durée à la création. Pour régler les consignes du rédacteur (`serveur/generation.js`), pose `ESSAI_REDACTEUR=1` : au démarrage, le serveur fait écrire cinq commerces inventés par Claude et range les textes dans le journal, sur les lignes `ESSAI_REDACTEUR`. Une valeur ne sert qu'une fois : mets 2, puis 3, pour recommencer.
- Resend : domaine vérifié sur https://resend.com/domains, clé sur https://resend.com/api-keys. Il ne sert qu'aux e-mails de service, jamais au démarchage.

## Où changer quoi

| Pour changer | Fichier |
| --- | --- |
| Prix, crédits, nombre de sites, garantie | `partage/offres.js` |
| Métiers, textes par défaut, prix de repère | `partage/metiers.js` |
| Films, mises en page, couleurs, écritures | `partage/modeles.js` |
| Scripts d'appel, e-mails, objections | `partage/argumentaire.js` |
| Plan de trente jours, guides, villes | `partage/plan30.js`, `guides.js`, `villes.js` |
| Pages publiques et textes légaux | `serveur/public.js` |
| Page d'un commerce | `partage/rendu.js`, `public/site/` |
| Application | `public/app/` |

`GARANTIE.active = false` retire la garantie du site, de l'application et des conditions.

## Ajouter un film

```
node --input-type=module -e "import { filmDepuisVideo } from './serveur/film.js'; await filmDepuisVideo('video.mp4', 'public/films/monfilm', { duree: 18 })"
```

Puis déclare-le dans `FILMS`, dans `partage/modeles.js`, avec ses phrases et ses crédits.

## Ce qui a des limites

- **Le radar** lit OpenStreetMap. Une fiche sans site n'est pas une preuve, tous les commerces n'y sont pas, et beaucoup n'ont pas de téléphone. Essai du 29 décembre 2026 à Gaillac, famille beauté : 12 commerces, 9 sans site indiqué, dont 3 avec un numéro. Le service public tolère environ 100 requêtes par jour pour un usage régulier (https://wiki.openstreetmap.org/wiki/Overpass_API) : au-delà, il faut sa propre instance (`OVERPASS_URL`) et un fournisseur de fonds de carte (`TILES_URL`, règles : https://operations.osmfoundation.org/policies/tiles/).
- **Le domaine d'un commerçant** n'est dit « relié » que lorsque ce serveur répond dessus en HTTPS.
- **Les textes légaux** sont un point de départ. Il reste à compléter l'hébergeur et le médiateur de la consommation, et à les faire relire.

## Sauvegarde

Tout tient dans le dossier `DATA_DIR` : `timinov.db` et `medias/`. Sur Railway, les sauvegardes de volume demandent l'offre Pro : https://railway.com/features/volumes
