/// <reference types="cypress" />

// =====================================================================
// Tests automatisés Eco Bliss Bath
// Ordre : 1. API  2. Smoke tests  3. Faille XSS
// (les scénarios sont dans connexion.cy.js et panier.cy.js)
// Avant de lancer : API démarrée (docker compose up -d) et site (npm start)
// =====================================================================

// Adresse de l'API (le site, lui, est sur http://localhost:4200)
const api = 'http://localhost:8081';

// Compte de test donné par Marie
const email = 'test2@test.fr';
const motDePasse = 'testtest';

// Produits utilisés (pris dans la base de données)
const produitEnStock = 5;   // "Poussière de lune", stock 23
const produitEnRupture = 4; // "Chuchotements d'été", stock 0

// Petite fonction : se connecter par l'API et renvoyer le jeton (token)
function recupererToken() {
  return cy
    .request('POST', `${api}/login`, { username: email, password: motDePasse })
    .its('body.token');
}

// Petite fonction : ouvrir une page du site en étant déjà connecté
// (le site garde le token dans le localStorage sous le nom "user")
function visiterConnecte(page) {
  recupererToken().then((token) => {
    cy.visit(page, {
      onBeforeLoad(win) {
        win.localStorage.setItem('user', token);
      },
    });
  });
}

// ---------------------------------------------------------------------
// Test déjà présent : la page d'accueil s'affiche
// ---------------------------------------------------------------------
describe('Page d’accueil', () => {
  beforeEach(() => {
    cy.visit('/#/');
  });

  it('affiche la page d’accueil', () => {
    cy.contains('h1', 'Il y en a pour tous les gouts').should('be.visible');
  });
});

// ---------------------------------------------------------------------
// 1. TESTS API (les 6 requêtes du bilan de Marie)
// ---------------------------------------------------------------------
describe('API', () => {
  it('GET /orders sans être connecté renvoie une erreur 403', () => {
    // failOnStatusCode: false = ne pas arrêter le test si l'API répond une erreur
    cy.request({ url: `${api}/orders`, failOnStatusCode: false })
      .its('status')
      .should('eq', 403);
  });

  it('GET /orders connecté renvoie le panier', () => {
    recupererToken().then((token) => {
      cy.request({
        url: `${api}/orders`,
        headers: { Authorization: `Bearer ${token}` },
      }).then((reponse) => {
        expect(reponse.status).to.eq(200);
        expect(reponse.body).to.have.property('orderLines');
      });
    });
  });

  it('GET /products/{id} renvoie la fiche du produit', () => {
    cy.request(`${api}/products/${produitEnStock}`).then((reponse) => {
      expect(reponse.status).to.eq(200);
      expect(reponse.body.id).to.eq(produitEnStock);
      expect(reponse.body.name).to.eq('Poussière de lune');
    });
  });

  it('POST /login avec un utilisateur inconnu renvoie 401', () => {
    cy.request({
      method: 'POST',
      url: `${api}/login`,
      body: { username: 'inconnu@test.fr', password: 'mauvais' },
      failOnStatusCode: false,
    })
      .its('status')
      .should('eq', 401);
  });

  it('POST /login avec un utilisateur connu renvoie 200 et un token', () => {
    cy.request('POST', `${api}/login`, { username: email, password: motDePasse })
      .then((reponse) => {
        expect(reponse.status).to.eq(200);
        expect(reponse.body.token).to.be.a('string');
      });
  });

  // Remarque : Marie a noté que cette route devrait être un POST,
  // mais l'API utilise un PUT. On teste donc avec PUT.
  it('PUT /orders/add ajoute un produit disponible au panier', () => {
    recupererToken().then((token) => {
      cy.request({
        method: 'PUT',
        url: `${api}/orders/add`,
        headers: { Authorization: `Bearer ${token}` },
        body: { product: produitEnStock, quantity: 1 },
      })
        .its('status')
        .should('eq', 200);
    });
  });

  it('PUT /orders/add refuse un produit en rupture de stock', () => {
    recupererToken().then((token) => {
      cy.request({
        method: 'PUT',
        url: `${api}/orders/add`,
        headers: { Authorization: `Bearer ${token}` },
        body: { product: produitEnRupture, quantity: 1 },
        failOnStatusCode: false,
      })
        .its('status')
        .should('not.eq', 200); // l'API ne doit PAS accepter
    });
  });

  it('POST /reviews ajoute un avis', () => {
    recupererToken().then((token) => {
      cy.request({
        method: 'POST',
        url: `${api}/reviews`,
        headers: { Authorization: `Bearer ${token}` },
        body: { title: 'Super savon', comment: 'Très doux', rating: 5 },
      })
        .its('status')
        .should('eq', 200);
    });
  });
});

// ---------------------------------------------------------------------
// 2. SMOKE TESTS (vérifier vite que l'essentiel est là)
// ---------------------------------------------------------------------
describe('Smoke tests', () => {
  it('les champs et le bouton de connexion sont présents', () => {
    cy.visit('/#/login');
    cy.get('[data-cy="login-input-username"]').should('be.visible');
    cy.get('[data-cy="login-input-password"]').should('be.visible');
    cy.get('[data-cy="login-submit"]').should('be.visible');
  });

  it('le bouton "Ajouter au panier" est présent quand on est connecté', () => {
    visiterConnecte(`/#/products/${produitEnStock}`);
    cy.get('[data-cy="detail-product-add"]')
      .should('be.visible')
      .and('contain', 'Ajouter au panier');
  });
});

// ---------------------------------------------------------------------
// 3. FAILLE XSS dans les avis
// On poste un avis qui contient du code. Si le site l'exécute,
// une alerte s'ouvre : c'est une faille. Le test vérifie qu'il n'y en a pas.
// ---------------------------------------------------------------------
describe('Faille XSS', () => {
  it('un commentaire avec du code n’est pas exécuté', () => {
    const codeMalveillant = '<img src="x" onerror="alert(\'XSS\')">';

    recupererToken().then((token) => {
      cy.request({
        method: 'POST',
        url: `${api}/reviews`,
        headers: { Authorization: `Bearer ${token}` },
        body: { title: 'Test XSS', comment: codeMalveillant, rating: 1 },
      });
    });

    // On "espionne" les alertes du navigateur
    const alerte = cy.stub().as('alerte');
    cy.on('window:alert', alerte);

    cy.visit('/#/reviews');
    cy.get('[data-cy="review-detail"]').should('exist');
    cy.get('@alerte').should('not.have.been.called');
  });
});
