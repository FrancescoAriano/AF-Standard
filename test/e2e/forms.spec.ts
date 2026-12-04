import { expect, type Page, test } from "@playwright/test";

import { MIN_ELAPSED } from "../../src/lib/form-schema";
import { ready, withoutJavaScript } from "./helpers";

// I moduli di «Demo» nella pagina Contatti (D8). Le email vanno all'SMTP finto, che rifiuta gli indirizzi di
// `rifiuta.example`; senza CMS il messaggio sono le sue email

/** Il modulo col suo titolo */
function form(page: Page, title: string) {
  return page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
}

/** Il modulo dei contatti compilato da una persona, che ci mette più del tempo minimo (`MIN_ELAPSED`) */
async function fillContact(page: Page, email = "anna@example.com") {
  const contact = form(page, "Scrivici");
  await contact.getByLabel("Nome").fill("Anna Verdi");
  await contact.getByLabel("Email").fill(email);
  await contact.getByLabel("Messaggio").fill("Vorrei fissare un primo incontro\nla prossima settimana");
  await contact.getByLabel("Ho letto").check();
  await page.waitForTimeout(MIN_ELAPSED);
  return contact;
}

test.describe("con JavaScript", () => {
  test("un campo sbagliato mostra l'errore accanto a sé, senza una richiesta al server", async ({ page }) => {
    await page.goto("/contatti/");
    // Prima dell'idratazione il modulo partirebbe al server, come senza JavaScript
    await ready(page);
    const posts: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST") posts.push(request.url());
    });
    const contact = form(page, "Scrivici");
    await contact.getByLabel("Email").fill("anna@");
    await contact.getByRole("button", { name: "Invia" }).click();

    await expect(contact.getByLabel("Nome")).toBeFocused();
    await expect(contact.getByLabel("Nome")).toHaveAccessibleDescription("Questo campo è obbligatorio");
    await expect(contact.getByLabel("Email")).toHaveAccessibleDescription(/indirizzo email valido/);
    await expect(contact.getByLabel("Email")).toHaveValue("anna@");
    await expect(contact.getByLabel("Ho letto")).toHaveAccessibleDescription("Spunta la casella per continuare");
    await expect(contact.getByLabel("Telefono (facoltativo)")).toHaveAccessibleDescription("");

    // Da qui ogni modifica ricalcola gli errori
    await contact.getByLabel("Nome").fill("Anna Verdi");
    await expect(contact.getByLabel("Nome")).toHaveAccessibleDescription("");
    await expect(contact.getByLabel("Nome")).not.toHaveAttribute("aria-invalid");
    expect(posts).toEqual([]);
  });

  test("un messaggio valido mostra la conferma, col focus", async ({ page }) => {
    await page.goto("/contatti/");
    // Il tempo di compilazione si conta da quando il modulo è idratato
    await ready(page);
    const contact = await fillContact(page);
    await contact.getByRole("button", { name: "Invia" }).click();
    await expect(contact.getByRole("status")).toHaveText("Grazie: ti risponderemo entro un giorno lavorativo");
    await expect(contact.getByRole("status")).toBeFocused();
  });

  test("se le email non partono il visitatore vede l'errore, e ritrova ciò che ha scritto", async ({ page }) => {
    await page.goto("/contatti/");
    await ready(page);
    const contact = await fillContact(page, "anna@rifiuta.example");
    await contact.getByRole("button", { name: "Invia" }).click();
    await expect(contact.getByRole("alert")).toHaveText("Il messaggio non è partito: riprova fra qualche minuto");
    await expect(contact.getByLabel("Nome")).toHaveValue("Anna Verdi");
    await expect(contact.getByLabel("Email")).toHaveValue("anna@rifiuta.example");
    await expect(contact.getByLabel("Ho letto")).toBeChecked();
  });

  test("il preventivo, in inglese, con una scelta, un numero e una data", async ({ page }) => {
    await page.goto("/en/contact/");
    await ready(page);
    const quote = form(page, "Request a quote");
    await quote.getByLabel("Budget in euros (optional)").fill("8000");
    await quote.getByRole("button", { name: "Request the quote" }).click();
    await expect(quote.getByLabel("Service")).toHaveAccessibleDescription("Choose one of the options");

    await quote.getByLabel("Name").fill("John Smith");
    await quote.getByLabel("Email").fill("john@example.com");
    await quote.getByLabel("Service").selectOption({ label: "Design" });
    await quote.getByLabel("Start date (optional)").fill("2026-11-02");
    await quote.getByLabel("I have read").check();
    await page.waitForTimeout(MIN_ELAPSED);
    await quote.getByRole("button", { name: "Request the quote" }).click();
    await expect(quote.getByRole("status")).toHaveText("Thank you: we'll send you the quote within two working days");
  });

  test("tornando alla pagina dopo l'invio il modulo è di nuovo vuoto", async ({ page }) => {
    await page.goto("/contatti/");
    await ready(page);
    const contact = await fillContact(page);
    await contact.getByRole("button", { name: "Invia" }).click();
    await expect(contact.getByRole("status")).toBeVisible();

    const menu = page.getByRole("navigation", { name: "Menu principale" });
    await menu.getByRole("link", { name: "Blog" }).click();
    await expect(page).toHaveURL("/blog/");
    await menu.getByRole("link", { name: "Contatti" }).click();
    await expect(page).toHaveURL("/contatti/");
    await expect(contact.getByLabel("Nome")).toHaveValue("");
    await expect(contact.getByRole("button", { name: "Invia" })).toBeVisible();
  });
});

test.describe("senza JavaScript", () => {
  test.use(withoutJavaScript);

  test("gli errori arrivano dal server, accanto ai campi e coi valori", async ({ page }) => {
    await page.goto("/contatti/");
    const contact = form(page, "Scrivici");
    await contact.getByLabel("Nome").fill("Anna Verdi");
    await contact.getByLabel("Email").fill("anna@");
    await contact.getByRole("button", { name: "Invia" }).click();

    await expect(contact.getByLabel("Email")).toHaveAccessibleDescription(/indirizzo email valido/);
    await expect(contact.getByLabel("Messaggio")).toHaveAccessibleDescription("Questo campo è obbligatorio");
    await expect(contact.getByLabel("Nome")).toHaveValue("Anna Verdi");
    await expect(contact.getByLabel("Email")).toHaveValue("anna@");
  });

  test("un messaggio valido mostra la conferma", async ({ page }) => {
    await page.goto("/contatti/");
    const contact = await fillContact(page);
    await contact.getByRole("button", { name: "Invia" }).click();
    await expect(contact.getByRole("status")).toHaveText("Grazie: ti risponderemo entro un giorno lavorativo");
  });
});
