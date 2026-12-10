# Mes Bons

Portefeuille mobile privé pour importer des bons Giftéo Castorama et présenter
leur code-barres d’origine en caisse.

Ce premier jalon est réservé au développement local. Il ne contient pas encore
l’authentification nécessaire à une mise en ligne.

## Prérequis

- Node.js 20.19 ou plus récent ;
- une base PostgreSQL Neon dédiée au développement ;
- DATABASE_URL défini uniquement dans un fichier .env local.

Ne placez jamais une URL de connexion, un vrai PDF, un PIN ou un code-barres
dans Git. Le fichier .env.example ne contient qu’une valeur fictive.

## Installation

    npm install
    Copy-Item .env.example .env

Remplacez ensuite la valeur fictive de DATABASE_URL dans .env, sans la partager
dans le chat ni la versionner. Pour conserver la vérification TLS stricte avec
les versions futures de PostgreSQL, utilisez sslmode=verify-full dans cette URL.

Générez le client Prisma et appliquez la migration sur la base de développement
prévue pour ce test :

    npm run prisma:generate
    npm run db:migrate

La migration initiale peut aussi être appliquée sans créer de nouvelle
migration :

    npx prisma migrate deploy

## Utilisation locale

Sur l’ordinateur :

    npm run dev

Puis ouvrez [http://localhost:3000](http://localhost:3000).

Pour tester depuis un téléphone connecté au même réseau Wi-Fi :

    npm run dev:phone
    ipconfig

Ouvrez http://ADRESSE_IP_LOCALE:3000 sur le téléphone. Autorisez le port dans
le pare-feu uniquement pour le réseau privé si Windows le demande. N’utilisez
pas de tunnel public : les routes d’import et de code-barres ne sont disponibles
qu’en mode développement.

## Vérifications

    npm test
    npm run lint
    npx tsc --noEmit
    npm run build

Les tests génèrent en mémoire des PDF entièrement fictifs, avec un faux
code-barres vectoriel. Ils couvrent l’import d’un lot, l’isolation d’un fichier
invalide, la déduplication après renommage, la préservation du solde et deux
imports simultanés.

## Limites du jalon

- La disposition du vrai PDF Giftéo Castorama n’a pas encore été validée.
- Le recadrage détecte les barres vectorielles sur la page rendue ; il doit être
  vérifié avec le vrai spécimen puis avec un lecteur en magasin.
- Neon n’est utilisé que lorsque DATABASE_URL est configurée. Aucune migration
  distante n’est lancée automatiquement.
- L’authentification, Gmail, les débits, l’historique complet et les autres
  enseignes restent hors périmètre.
