import { expect, type Page, test } from "@playwright/test";

import { axe, ready, tab, uncovered } from "./helpers";

// Popup e marquee del giorno (D13): li sceglie il server, quindi sono già nell'HTML. Quale si mostra fra inizio e fine
// lo prova `test/unit/schedule.test.ts`, con le date finte; qui ci sono quelli di «Demo», attivi

test.describe("il popup", () => {
  // Senza la memoria del popup chiuso che gli altri test hanno (`playwright.config.ts`)
  test.use({ storageState: { cookies: [], origins: [] } });

  const popup = (page: Page) => page.getByRole("dialog", { name: "Un preventivo in due giorni" });

  test("è nell'HTML del server, e alla prima visita si apre col focus sulla X", async ({ page, request }) => {
    expect(await (await request.get("/")).text()).toContain("Un preventivo in due giorni");
    await page.goto("/");
    await expect(popup(page)).toBeVisible();
    await expect(popup(page).getByRole("button", { name: "Chiudi" })).toBeFocused();
    await expect(popup(page).getByRole("img", { name: "Una riunione con un cliente" })).toBeVisible();
  });

  test("chiuso con la X non torna, nemmeno nell'altra lingua", async ({ page }) => {
    await page.goto("/");
    await popup(page).getByRole("button", { name: "Chiudi" }).click();
    await expect(popup(page)).toBeHidden();
    await page.reload();
    await ready(page);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.goto("/en/");
    await ready(page);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("chiuso con Esc non torna", async ({ page }) => {
    await page.goto("/blog/");
    await expect(popup(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(popup(page)).toBeHidden();
    await page.reload();
    await ready(page);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("un clic dentro lo lascia aperto, uno fuori lo chiude, e non torna", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await popup(page).getByRole("heading").click();
    await expect(popup(page)).toBeVisible();
    // Sullo sfondo, in alto a sinistra
    await page.mouse.click(8, 8);
    await expect(popup(page)).toBeHidden();
    await page.reload();
    await ready(page);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("il suo link lo chiude e porta alla pagina", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await popup(page).getByRole("link", { name: "Chiedi un preventivo" }).click();
    await expect(page).toHaveURL("/contatti/");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.goto("/");
    await ready(page);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test.describe(`axe-core, in ${colorScheme === "light" ? "chiaro" : "scuro"}`, () => {
      test.use({ colorScheme, reducedMotion: "reduce" });

      test("il popup aperto non ha violazioni", async ({ page }) => {
        await page.goto("/");
        await expect(popup(page)).toBeVisible();
        const { violations } = await axe(page).analyze();
        expect(violations).toEqual([]);
      });
    });
  }
});

test.describe("il marquee", () => {
  const strip = (page: Page) => page.getByRole("complementary", { name: "In evidenza" });
  /** Di quanto la striscia è scorsa a sinistra */
  const shift = (page: Page) =>
    strip(page)
      .locator("div")
      .first()
      .evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).e);

  test("è nell'HTML del server, in cima, e la pagina non salta quando arriva JavaScript", async ({ page, request }) => {
    expect(await (await request.get("/blog/")).text()).toContain("Abbiamo una nuova sede a Milano");
    const title = page.getByRole("heading", { level: 1, name: "Articoli" });
    // Il JavaScript della pagina non arriva mai: niente idratazione
    await page.route(/\/_next\/static\/chunks\/.+\.js$/, () => {});
    await page.goto("/blog/", { waitUntil: "domcontentloaded" });
    await expect(strip(page)).toBeInViewport();
    expect((await strip(page).boundingBox())?.y).toBe(0);
    const before = (await title.boundingBox())?.y;
    await page.unrouteAll();
    await page.reload();
    await ready(page);
    expect((await title.boundingBox())?.y).toBe(before);
  });

  test("i lettori di schermo lo leggono una volta", async ({ page }) => {
    await page.goto("/blog/");
    await ready(page);
    // Le copie che riempiono la striscia ci sono, ma fuori dall'albero dell'accessibilità
    await expect.poll(() => strip(page).locator("div[aria-hidden=true]").count()).toBeGreaterThan(0);
    await expect(strip(page).getByRole("link", { name: "Leggi" })).toHaveCount(1);
    expect((await strip(page).ariaSnapshot()).match(/nuova sede/g)).toHaveLength(1);
  });

  test("scorre, e col mouse sopra rallenta fino a fermarsi", async ({ page }) => {
    await page.goto("/blog/");
    await ready(page);
    const start = await shift(page);
    await expect.poll(() => shift(page)).not.toBe(start);

    // La freccia parte da (0, 0), sulla striscia, ed entra prima che lei ascolti: esce e rientra
    await page.mouse.move(200, 400);
    await strip(page).hover();
    // Dopo la frenata non si muove più
    await page.waitForTimeout(1200);
    const stopped = await shift(page);
    await page.waitForTimeout(300);
    expect(await shift(page)).toBe(stopped);

    await page.mouse.move(200, 400);
    await expect.poll(() => shift(page)).not.toBe(stopped);
  });

  test("il link si clicca col mouse, anche in una copia", async ({ page }) => {
    await page.goto("/blog/");
    await ready(page);
    // Sotto il mouse la striscia si ferma, e il link della seconda copia è sullo schermo
    await strip(page).hover({ position: { x: 5, y: 5 } });
    await page.waitForTimeout(1200);
    const box = await strip(page).locator("a").nth(1).boundingBox();
    await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + (box?.height ?? 0) / 2);
    // Come una mano: fra la pressione e il rilascio passa qualche fotogramma, e il link deve restare sotto la freccia
    await page.mouse.down();
    await page.waitForTimeout(80);
    await page.mouse.up();
    await expect(page).toHaveURL("/blog/nuova-sede/");
  });

  test("tornando a una lingua già vista è ancora pieno", async ({ page }) => {
    // Next tiene nascosto il layout dell'altra lingua (Activity), e nascosta la striscia misura zero
    await page.goto("/blog/nuova-sede/");
    await ready(page);
    await page.getByRole("navigation", { name: "Altre lingue" }).getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en\//);
    await uncovered(page);
    await page.getByRole("navigation", { name: "Other languages" }).getByRole("link", { name: "Italiano" }).click();
    await expect(page).toHaveURL("/blog/nuova-sede/");
    await uncovered(page);
    await expect(strip(page)).toContainText("Abbiamo una nuova sede a Milano");
  });

  test("col focus si ferma, col link sullo schermo", async ({ page, browserName }) => {
    // Stretto, così il link della prima copia nasce fuori dallo schermo
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/blog/");
    await ready(page);
    const link = strip(page).getByRole("link", { name: "Leggi" });
    // Prima «Salta al contenuto», poi il link del marquee
    await page.keyboard.press(tab(browserName));
    await page.keyboard.press(tab(browserName));
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport({ ratio: 1 });
    const stopped = await shift(page);
    await page.waitForTimeout(300);
    expect(await shift(page)).toBe(stopped);
  });

  test.describe("con «riduci movimento»", () => {
    test.use({ reducedMotion: "reduce" });

    test("resta fermo", async ({ page }) => {
      await page.goto("/blog/");
      await ready(page);
      await page.waitForTimeout(300);
      expect(await shift(page)).toBe(0);
      await expect(strip(page).getByText("Abbiamo una nuova sede a Milano")).toHaveCount(1);
    });
  });
});
