/// <reference types="cypress" />

// =====================================================================
// Scénario 2 : panier
// Avant de lancer : API démarrée (docker compose up -d) et site (npm start)
// =====================================================================

// Adresse de l'API (le site, lui, est sur http://localhost:4200)
const api = 'http://localhost:8081';

// Compte de test donné par Marie
const email = 'test2@test.fr';
const motDePasse = 'testtest';

// Produits utilisés (pris dans la base de données)
const produitEnStock = 5;   // "Poussière de lune", stock 23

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
// 5. SCÉNARIO PANIER
// ---------------------------------------------------------------------
describe('Scénario : panier', () => {
  // Lit dans l'API la quantité du produit déjà dans le panier
  function quantiteDansPanier() {
    return recupererToken().then((token) => {
      return cy
        .request({ url: `${api}/orders`, headers: { Authorization: `Bearer ${token}` } })
        .then((reponse) => {
          const ligne = reponse.body.orderLines.find(
            (l) => l.product.id === produitEnStock
          );
          return ligne ? ligne.quantity : 0;
        });
    });
  }

  // Lit le stock affiché sur la page produit ("23 en stock" -> 23)
  function stockAffiche() {
    return cy
      .get('[data-cy="detail-product-stock"]')
      .invoke('text')
      .should('match', /-?\d+ en stock/) // attendre que le chiffre soit chargé
      .then((texte) => parseInt(texte));
  }

  it('le champ de disponibilité (stock) est affiché', () => {
    visiterConnecte(`/#/products/${produitEnStock}`);
    cy.get('[data-cy="detail-product-stock"]').should('contain', 'en stock');
  });

  it('ajouter un produit le met dans le panier et baisse le stock', () => {
    visiterConnecte(`/#/products/${produitEnStock}`);

    stockAffiche().then((stockAvant) => {
      expect(stockAvant).to.be.greaterThan(1); // stock > 1 pour pouvoir ajouter

      quantiteDansPanier().then((quantiteAvant) => {
        cy.get('[data-cy="detail-product-quantity"]').clear().type('1');
        cy.get('[data-cy="detail-product-add"]').click();

        // On arrive sur le panier et le produit y est
        cy.url().should('include', '/cart');
        cy.get('[data-cy="cart-line-name"]').should('contain', 'Poussière de lune');

        // Vérification par l'API : 1 produit de plus dans le panier
        quantiteDansPanier().should('eq', quantiteAvant + 1);

        // Retour sur la fiche : le stock doit avoir baissé de 1
        cy.visit(`/#/products/${produitEnStock}`);
        stockAffiche().should('eq', stockAvant - 1);
      });
    });
  });

  // Les deux tests de limites ont la même forme : on les génère avec une boucle
  [
    { cas: 'un chiffre négatif', valeur: '-1' },
    { cas: 'un chiffre supérieur à 20', valeur: '21' },
  ].forEach(({ cas, valeur }) => {
    it(`on ne peut pas ajouter ${cas} au panier`, () => {
      quantiteDansPanier().then((quantiteAvant) => {
        visiterConnecte(`/#/products/${produitEnStock}`);
        cy.get('[data-cy="detail-product-name"]').should('contain', 'Poussière de lune');
        cy.get('[data-cy="detail-product-quantity"]').clear().type(valeur);
        cy.get('[data-cy="detail-product-add"]').click();

        // On laisse 1 seconde au site pour (éventuellement) envoyer la demande,
        // car on vérifie ici que quelque chose N'arrive PAS.
        cy.wait(1000);

        // Le panier ne doit pas avoir changé
        quantiteDansPanier().should('eq', quantiteAvant);
      });
    });
  });
});
