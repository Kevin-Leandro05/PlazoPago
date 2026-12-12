describe("Login de PlazoPago", () => {
  beforeEach(() => {
    cy.visit("/login");
  });

  it("muestra el formulario", () => {
    cy.contains("Accede a tu panel de contribuyente");
    cy.get("[data-cy=input-documento]").should("be.visible");
    cy.get("[data-cy=input-password]").should("be.visible");
    cy.get("[data-cy=btn-login]").should("be.visible");
  });

  it("cambia entre DNI y RUC", () => {
    cy.get("[data-cy=input-documento]").should("have.attr", "maxlength", "8");
    cy.get("[data-cy=tipo-ruc]").click();
    cy.get("[data-cy=input-documento]").should("have.attr", "maxlength", "11");
  });

  it("solo acepta números y máximo 8 dígitos en DNI", () => {
    cy.get("[data-cy=input-documento]").type("12ab345678999");
    cy.get("[data-cy=input-documento]").should("have.value", "12345678");
  });

  it("valida que el DNI tenga 8 dígitos", () => {
    cy.get("[data-cy=input-documento]").type("123");
    cy.get("[data-cy=input-password]").type("cualquiera");
    cy.get("[data-cy=btn-login]").click();
    cy.get("[data-cy=login-error]").should("contain", "El DNI debe tener 8 dígitos.");
  });

  it("pide la contraseña si está vacía", () => {
    cy.get("[data-cy=input-documento]").type("12345678");
    cy.get("[data-cy=btn-login]").click();
    cy.get("[data-cy=login-error]").should("contain", "Ingresa tu contraseña.");
  });

  it("muestra y oculta la contraseña", () => {
  cy.get("[data-cy=input-password]").type("secreto");
  cy.get("[data-cy=input-password]").should("have.attr", "type", "password");

  cy.get('[aria-label="Mostrar contraseña"]').click();
  cy.get("[data-cy=input-password]").should("have.attr", "type", "text");

  cy.get('[aria-label="Ocultar contraseña"]').click();
  cy.get("[data-cy=input-password]").should("have.attr", "type", "password");
});

  it("rechaza credenciales incorrectas", () => {
    cy.get("[data-cy=input-documento]").type("00000000");
    cy.get("[data-cy=input-password]").type("clave-incorrecta");
    cy.get("[data-cy=btn-login]").click();
    cy.get("[data-cy=login-error]").should("be.visible");
    cy.url().should("include", "/login");
  });

  it("inicia sesión con una cuenta de prueba", () => {
    cy.get("[data-cy=cuenta-prueba]").first().click();
    cy.get("[data-cy=btn-login]").click();
    cy.url().should("match", /\/(admin|debts)/);
  });
});