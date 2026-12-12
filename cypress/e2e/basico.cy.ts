describe("Pruebas básicas de PlazoPago", () => {
  it("carga la página principal", () => {
    cy.visit("/");
    cy.get("body").should("be.visible");
  });

  it("muestra un texto esperado", () => {
    cy.visit("/");
    cy.contains("PlazoPago"); // cambia por un texto real de tu página
  });
});

describe("API del backend", () => {
  it("el backend responde", () => {
    cy.request({
      url: "http://localhost:4000/",
      failOnStatusCode: false,
    }).its("status").should("be.oneOf", [200, 404]);
  });
});