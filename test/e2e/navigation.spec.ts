import { expect, type Locator, test } from "@playwright/test";

import { axe, ready, tab, veil, watchVeil } from "./helpers";

// Navigazione, lingue, 404 e accessibilità, sulle pagine di «Demo» in content/

test("il menu porta alle pagine e segna quella aperta", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "it");
  const menu = page.getByRole("navigation", { name: "Menu principale" });

  await menu.getByRole("link", { name: "Blog" }).click();
  await expect(page).toHaveURL("/blog/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Articoli");
  await expect(menu.getByRole("link", { name: "Blog" })).toHaveAttribute("aria-current", "page");

  await menu.getByRole("link", { name: "Contatti" }).click();
  await expect(page).toHaveURL("/contatti/");
  await expect(menu.getByRole("link", { name: "Blog" })).not.toHaveAttribute("aria-current");
});

test("la testata resta in cima scorrendo, e le scene ferme si fermano sotto di lei", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const header = page.getByRole("banner");
  const card = page.locator("li.sticky").first();
  // Oltre la prima scheda del metodo, ferma: la testata è sullo schermo, e la scheda comincia dove lei finisce
  await card.evaluate((element) =>
    scrollTo({ top: scrollY + element.getBoundingClientRect().top + 100, behavior: "instant" }),
  );
  await expect(header).toBeInViewport({ ratio: 1 });
  const bottom = await header.evaluate((element) => Math.round(element.getBoundingClientRect().bottom));
  await expect.poll(() => card.evaluate((element) => Math.round(element.getBoundingClientRect().top))).toBe(bottom);
});

test("un'altra lingua porta alla traduzione della pagina", async ({ page }) => {
  await page.goto("/contatti/");
  await page.getByRole("navigation", { name: "Altre lingue" }).getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL("/en/contact/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Let's talk about your work");
});

test("/it/ porta allo stesso indirizzo senza prefisso", async ({ page }) => {
  await page.goto("/it/blog/");
  await expect(page).toHaveURL("/blog/");
});

test("«Salta al contenuto» porta al contenuto della pagina", async ({ page, browserName }) => {
  await page.goto("/blog/");
  await page.keyboard.press(tab(browserName));
  await expect(page.getByRole("link", { name: "Salta al contenuto" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("un articolo dice dove sta", async ({ page }) => {
  await page.goto("/blog/come-lavoriamo/");
  const breadcrumb = page.getByRole("navigation", { name: "Percorso" });
  await expect(breadcrumb.getByRole("link")).toHaveText(["Home", "Articoli"]);
  await expect(breadcrumb.locator("[aria-current=page]")).toHaveText("Come lavoriamo");
});

test("un filtro cambia le schede sul posto: senza velo, con la sua riga ferma e il focus", async ({ page }) => {
  await watchVeil(page);
  await page.goto("/category/eventi/");
  await ready(page);
  const filters = page.getByRole("navigation", { name: "Categorie" });
  const top = () => filters.evaluate((element) => element.getBoundingClientRect().top);
  // Con la rotella, come chi legge: la pagina di «Tutti» è più alta, e il browser sposterebbe lo scroll di quanto cresce
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(390);
  const still = await top();
  // Sopra la riga anche un'animazione infinita, come quella di `ScrollHint`: non ha una fine a cui portarla
  await page.addStyleTag({
    content: "@keyframes probe { to { opacity: 0.5 } } main nav[aria-label=Percorso] { animation: probe 1s infinite }",
  });
  await filters.getByRole("link", { name: "Tutti" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/blog/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Articoli");
  // Il titolo cambia senza rientrare: appena arrivato è già fermo, e a entrare sono solo le schede
  const moving = (locator: Locator) =>
    locator.evaluate(
      (element) => element.getAnimations({ subtree: true }).filter(({ playState }) => playState === "running").length,
    );
  expect(await moving(page.getByRole("heading", { level: 1 }))).toBe(0);
  await expect(filters.getByRole("link", { name: "Tutti" })).toBeFocused();
  // Al pixel: Firefox scorre anche di frazioni
  expect(Math.abs((await top()) - still)).toBeLessThanOrEqual(1);
  expect((await veil(page)).started).toBe(0);
});

test.describe("i filtri su un telefono", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("scorrono di lato senza barra, e sfumano solo dal lato dove c'è altro", async ({ page }) => {
    await page.goto("/blog/");
    const filters = page.getByRole("navigation", { name: "Categorie" });
    await expect(filters).toHaveCSS("scrollbar-width", "none");
    const edges = () =>
      filters.evaluate((element) => {
        const style = getComputedStyle(element);
        return [style.getPropertyValue("--fade-left"), style.getPropertyValue("--fade-right")];
      });
    // La sfumatura la muove lo scroll della riga: un browser che non lo sa fare, come Firefox, non sfuma niente
    const timeline = await page.evaluate(() => CSS.supports("animation-timeline", "scroll()"));
    await expect.poll(edges).toEqual(timeline ? ["0px", "32px"] : ["0px", "0px"]);
    await filters.evaluate((element) => element.scrollTo({ left: element.scrollWidth, behavior: "instant" }));
    await expect.poll(edges).toEqual(timeline ? ["32px", "0px"] : ["0px", "0px"]);
  });
});

test("«Mostra altri» porta gli articoli dopo i primi 12, col focus sul primo nuovo", async ({ page }) => {
  await page.goto("/blog/");
  // Prima dell'idratazione il bottone non ha ancora il suo gestore
  await ready(page);
  // Le schede sono i link col titolo dell'articolo
  const cards = page.getByRole("main").getByRole("link").filter({ has: page.getByRole("heading") });
  await expect(cards).toHaveCount(12);
  await page.getByRole("button", { name: "Mostra altri" }).click();
  await expect(cards).toHaveCount(13);
  await expect(cards.nth(12)).toBeFocused();
  await expect(page.getByRole("button", { name: "Mostra altri" })).toHaveCount(0);
});

test("un indirizzo che non c'è risponde 404, con la testata", async ({ page }) => {
  const response = await page.goto("/non-esiste/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Questa pagina non c'è" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Menu principale" })).toBeVisible();
});

test("il blog scarica le pagine dei suoi link una volta sola", async ({ page }) => {
  // Con `optimisticRouting` di Next acceso il router chiede la stessa pagina all'infinito, centinaia di volte al
  // secondo (`next.config.ts`)
  const requests = new Map<string, number>();
  page.on("request", (request) => {
    const headers = request.headers();
    if (!headers.rsc) return;
    const key = `${new URL(request.url()).pathname} ${headers["next-router-segment-prefetch"]}`;
    requests.set(key, (requests.get(key) ?? 0) + 1);
  });
  await page.goto("/blog/");
  await ready(page);
  await page.waitForTimeout(2000);
  // Se Next cambiasse nome all'header, il test passerebbe senza aver contato niente
  expect(requests.size).toBeGreaterThan(0);
  expect([...requests].filter(([, count]) => count > 1)).toEqual([]);
});

const PAGES = [
  "/",
  "/cookie-policy/",
  "/blog/",
  "/blog/come-lavoriamo/",
  "/blog/nuova-sede/",
  "/category/eventi/workshop/",
  "/contatti/",
  "/note-legali/",
  "/privacy-policy/",
  "/en/",
];

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`axe-core, in ${colorScheme === "light" ? "chiaro" : "scuro"}`, () => {
    // Con «riduci movimento» la pagina è già nel suo stato finale: niente a metà di un'entrata, e niente che aspetta
    // sotto lo schermo, trasparente, di arrivarci
    test.use({ colorScheme, reducedMotion: "reduce" });

    for (const path of PAGES) {
      test(`${path} non ha violazioni`, async ({ page }) => {
        await page.goto(path);
        const { violations } = await axe(page).analyze();
        expect(violations).toEqual([]);
      });
    }
  });
}
