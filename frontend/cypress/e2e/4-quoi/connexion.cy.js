/// <reference types="cypress" />

// Scénario 1 : connexion (le site doit tourner sur http://localhost:4200)

// Compte de test donné par Marie
const email = 'test2@test.fr';
const motDePasse = 'testtest';

// ---------------------------------------------------------------------
// 4. SCÉNARIO CONNEXION
// ---------------------------------------------------------------------
describe('Scénario : connexion', () => {
  it('un utilisateur se connecte et voit le bouton panier', () => {
    cy.visit('/#/');
    cy.get('[data-cy="nav-link-login"]').click();

    cy.get('[data-cy="login-form"]').should('be.visible');
    cy.get('[data-cy="login-input-username"]').type(email);
    cy.get('[data-cy="login-input-password"]').type(motDePasse);
    cy.get('[data-cy="login-submit"]').click();

    // Une fois connecté, le lien "Mon panier" apparaît
    cy.get('[data-cy="nav-link-cart"]').should('be.visible');
  });

  it('un mauvais mot de passe affiche une erreur', () => {
    cy.visit('/#/login');
    cy.get('[data-cy="login-input-username"]').type(email);
    cy.get('[data-cy="login-input-password"]').type('mauvais');
    cy.get('[data-cy="login-submit"]').click();
    cy.get('[data-cy="login-errors"]').should('contain', 'Identifiants incorrects');
  });
});
