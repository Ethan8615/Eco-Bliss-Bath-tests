<div align="center">

# OpenClassrooms - Eco-Bliss-Bath
</div>

<p align="center">
    <img src="https://img.shields.io/badge/MariaDB-v11.7.2-blue">
    <img src="https://img.shields.io/badge/Symfony-v6.2-blue">
    <img src="https://img.shields.io/badge/Angular-v13.3.0-blue">
    <img src="https://img.shields.io/badge/Cypress-v15-green">
  <br><br><br>
</p>

Tests automatisés du site Eco Bliss Bath avec Cypress.

# Prérequis

Installez ces outils avant de commencer :
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), pour l'API et la base de données
- [Node.js](https://nodejs.org/), pour le site et Cypress
- [Git](https://git-scm.com/), pour récupérer le projet

# Installation

Récupérez le projet :
```
git clone <adresse de ce dépôt>
cd Eco-Bliss-Bath-V2-main
```

Installez les dépendances du site et de Cypress :
```
cd frontend
npm install
```

# Démarrer le site

Démarrez l'API et la base de données, depuis la racine du projet :
```
docker compose up -d
```
L'API répond sur http://localhost:8081 (documentation : http://localhost:8081/api/doc).

Démarrez le site, depuis le dossier `frontend` :
```
npm start
```
Le site s'ouvre sur http://localhost:4200.

# Lancer les tests

Gardez l'API et le site allumés. Ouvrez un autre terminal dans le dossier `frontend`.

Pour lancer tous les tests dans le terminal :
```
npx cypress run --spec "cypress/e2e/4-quoi/*.cy.js"
```

Pour voir les tests s'exécuter dans le navigateur :
```
npx cypress open
```
Choisissez ensuite **E2E Testing**, puis un fichier du dossier `4-quoi`.

Les tests sont dans `frontend/cypress/e2e/4-quoi` :
| Fichier | Ce qu'il teste |
|---|---|
| `bref.cy.js` | Les 6 requêtes de l'API, les smoke tests et la faille XSS |
| `connexion.cy.js` | Le scénario de connexion |
| `panier.cy.js` | Le scénario du panier |

# Générer le rapport

Cypress peut écrire un rapport au format JUnit (XML), sans rien installer de plus :
```
npx cypress run --spec "cypress/e2e/4-quoi/*.cy.js" --reporter junit --reporter-options "mochaFile=rapport/resultats-[hash].xml"
```
- Le rapport est créé dans `frontend/rapport/`, avec un fichier par fichier de test.
- Les captures d'écran des tests en échec sont créées dans `frontend/cypress/screenshots/`.

# Remettre la base à zéro

Les tests ajoutent vraiment des produits au panier et font baisser le stock. Avant de les relancer, remettez la base de données à zéro, depuis la racine du projet :
```
docker compose down
```
Supprimez le contenu du dossier `mysql`, puis :
```
docker compose up -d
```
La base est recréée à partir du fichier `data/diay0794_ebb.sql`.

# Résultats

Le bilan de la campagne de test (résultats, bugs trouvés, avis sur la version) est dans le document **Bilan de campagne de test**.
