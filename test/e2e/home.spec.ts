import { expect, type Locator, type Page, test } from "@playwright/test";

import { ready, withoutJavaScript } from "./helpers";

// La Home (§3 del piano), dalla sezione 1 alla 7: ogni scena risponde allo scroll o al mouse, è ferma con «riduci
// movimento», si legge senza JavaScript e non allarga la pagina

/** Scorre fino a una frazione della scena: a 0 la sua cima è in cima allo schermo, a 1 il suo fondo in fondo */
async function scrollInto(scene: Locator, fraction: number) {
  await scene.evaluate((element, fraction) => {
    const box = element.getBoundingClientRect();
    scrollTo({ top: scrollY + box.top + (box.height - innerHeight) * fraction, behavior: "instant" });
  }, fraction);
}

const width = async (locator: Locator) => (await locator.boundingBox())?.width ?? 0;
const opacity = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).opacity);
const transform = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).transform);
/** La scala orizzontale e il termine di rotazione della trasformazione */
const matrix = (locator: Locator) =>
  locator.evaluate((element) => {
    const { a, b } = new DOMMatrix(getComputedStyle(element).transform);
    return { a, b };
  });

// Le sezioni, dai loro contenuti in content/it/index.json
const collage = (page: Page) => page.getByRole("img", { name: "L'ufficio di Demo a Milano" });
const manifesto = (page: Page) => page.locator("p").filter({ hasText: "Ascoltiamo prima di proporre" });
const letters = (page: Page) => manifesto(page).locator("[aria-hidden=true] span span");
/** Il numero che si vede, mentre conta; quello che legge il lettore di schermo è fermo */
const count = (page: Page) => page.locator("p").filter({ hasText: "clienti seguiti" }).locator("[aria-hidden=true]");
const steps = (page: Page) => page.getByRole("list").filter({ has: page.getByRole("heading", { name: "Ascolto" }) });
/** Una scheda del metodo: la parte che si rimpicciolisce */
const step = (page: Page, index: number) => steps(page).getByRole("listitem").nth(index).locator("div").first();
const path = (page: Page) => page.locator("svg[viewBox='0 0 200 100'] path");
const dasharray = (page: Page) => path(page).evaluate((element) => getComputedStyle(element).strokeDasharray);
/** Le due scene della visione: il testo, che si allontana, e l'immagine, che sale */
const vision = (page: Page) => page.locator("section").filter({ hasText: "La nostra visione" });
const visionText = (page: Page) => vision(page).locator("[data-cursor-color]").locator("..");
const visionImage = (page: Page) => vision(page).getByRole("img", { name: "Luce su una parete" }).locator("../..");

test.describe("le scene rispondono allo scroll", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await ready(page);
  });

  test("il collage cresce finché la prima immagine copre lo schermo", async ({ page }) => {
    const start = await width(collage(page));
    await scrollInto(page.locator("section").filter({ has: collage(page) }), 1);
    await expect.poll(() => width(collage(page))).toBeGreaterThan(start * 3.9);
    expect(await width(collage(page))).toBeGreaterThanOrEqual(page.viewportSize()?.width ?? Infinity);
  });

  test("il manifesto si accende lettera per lettera", async ({ page }) => {
    await expect.poll(() => opacity(letters(page).first())).toBe("0.2");
    // A metà del testo le prime lettere sono accese e le ultime no
    await manifesto(page).evaluate((element) => {
      const box = element.getBoundingClientRect();
      scrollTo({ top: scrollY + box.top + box.height / 2 - innerHeight * 0.65, behavior: "instant" });
    });
    await expect.poll(() => opacity(letters(page).first())).toBe("1");
    expect(await opacity(letters(page).last())).toBe("0.2");
    // Con la cima del testo in cima allo schermo è acceso tutto
    await scrollInto(manifesto(page), 0);
    await expect.poll(() => opacity(letters(page).last())).toBe("1");
  });

  test("i numeri salgono e contano da zero quando arrivano sullo schermo", async ({ page }) => {
    // La riga sotto la sua maschera, ferma finché non arriva
    const line = page.locator("p").filter({ hasText: "clienti seguiti" }).locator("..");
    await expect(count(page)).toHaveText("0");
    await expect(line).toHaveCSS("translate", "0px 110%");
    await count(page).scrollIntoViewIfNeeded();
    await expect(line).toHaveCSS("translate", /^(none|0px 0(px|%))$/);
    await expect(count(page)).toHaveText("120");
  });

  test("le schede del metodo si impilano rimpicciolendosi, sopra una linea che si disegna", async ({ page }) => {
    const full = await width(step(page, 0));
    expect(await dasharray(page)).toBe("0px, 1px");
    await scrollInto(steps(page), 1);
    // La prima, coperta da quattro schede, è l'80%; l'ultima resta intera
    await expect.poll(async () => (await width(step(page, 0))) / full).toBeCloseTo(0.8, 1);
    expect(await width(step(page, 4))).toBeCloseTo(full, 0);
    await expect.poll(() => dasharray(page)).toBe("1px, 1px");
  });

  test("il testo della visione si allontana inclinandosi mentre l'immagine sale", async ({ page }) => {
    expect(await transform(visionText(page))).toBe("none");
    await scrollInto(vision(page), 0.5);
    // Inclinata, la matrice ha un termine di rotazione
    await expect.poll(async () => (await matrix(visionText(page))).b).toBeLessThan(0);
    await expect.poll(async () => (await matrix(visionImage(page))).b).toBeGreaterThan(0);
  });
});

test.describe("i servizi", () => {
  const preview = (page: Page) => page.locator("[data-preview]");
  const row = (page: Page, name: string) =>
    page
      .getByRole("list")
      .filter({ has: page.getByRole("heading", { name: "Consulenza" }) })
      .getByRole("listitem")
      .filter({ has: page.getByRole("heading", { name }) });
  /** L'immagine che si vede nell'anteprima */
  const shown = (page: Page) =>
    preview(page).evaluate((element) => {
      const top = element.getBoundingClientRect().top;
      const image = [...element.querySelectorAll("img")].find((img) => Math.abs(img.getBoundingClientRect().top - top) < 1);
      return image?.src ?? null;
    });
  const scale = async (page: Page) => (await matrix(preview(page))).a;

  test("sotto il mouse una riga mostra la sua immagine, e il cursore dice «Apri» sul suo link", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await row(page, "Consulenza").scrollIntoViewIfNeeded();
    // A entrata finita: mentre sale, la riga si sposta sotto la freccia
    await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));
    expect(await scale(page)).toBe(0);

    await row(page, "Consulenza").hover();
    await expect.poll(() => scale(page)).toBe(1);
    await expect.poll(() => shown(page)).toContain("demo-consulenza");
    await expect(page.locator("[data-cursor-dot]").filter({ visible: true })).toHaveText("Apri");
    // L'anteprima insegue la freccia: il suo centro arriva sotto di lei
    const center = async () => {
      const box = await preview(page).boundingBox();
      return box ? [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)] : [];
    };
    await page.mouse.move(300, 300, { steps: 5 });
    await expect.poll(center).toEqual([300, 300]);

    // Una riga senza link mostra la sua immagine, ma il cursore resta un punto
    await row(page, "Assistenza").hover();
    await expect.poll(() => shown(page)).toContain("demo-assistenza");
    await expect(page.locator("[data-cursor-dot]").filter({ visible: true })).toHaveText("");

    // Fuori dall'elenco l'anteprima sparisce
    await page.mouse.move(5, 5, { steps: 5 });
    await expect.poll(() => scale(page)).toBe(0);
  });

  test("il link di una riga la copre tutta", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await row(page, "Consulenza").scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));
    // Il clic sul titolo arriva al link
    await row(page, "Consulenza").getByRole("heading").click({ force: true });
    await expect(page).toHaveURL("/contatti/");
  });

  test.describe("col tocco", () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    test.skip(({ browserName }) => browserName === "firefox", "Firefox non emula un puntatore grossolano");

    test("l'anteprima non c'è", async ({ page }) => {
      await page.goto("/");
      await ready(page);
      await row(page, "Assistenza").tap();
      await expect(preview(page)).toBeHidden();
    });
  });
});

test.describe("con «riduci movimento»", () => {
  test.use({ reducedMotion: "reduce" });

  test("le scene stanno ferme e si leggono intere", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    // Il numero sotto lo schermo è già finale, e il testo è acceso tutto
    await expect(count(page)).toHaveText("120");
    expect(await opacity(letters(page).first())).toBe("1");
    expect(await dasharray(page)).toBe("none");
    // Il collage è alto uno schermo, e non cresce
    const start = await width(collage(page));
    await scrollInto(page.locator("section").filter({ has: collage(page) }), 1);
    expect(await width(collage(page))).toBe(start);
    // Le schede si impilano senza rimpicciolirsi, e la visione non si inclina
    await scrollInto(steps(page), 1);
    expect(await width(step(page, 0))).toBe(await width(step(page, 4)));
    await scrollInto(vision(page), 0.5);
    expect([await transform(visionText(page)), await transform(visionImage(page))]).toEqual(["none", "none"]);
  });
});

test.describe("senza JavaScript", () => {
  test.use(withoutJavaScript);

  test("ogni sezione si legge, ferma", async ({ page }) => {
    await page.goto("/");
    const viewport = page.viewportSize()?.height ?? 0;
    expect((await page.locator("section").filter({ has: collage(page) }).boundingBox())?.height).toBe(viewport);
    expect(await opacity(letters(page).first())).toBe("1");
    await expect(count(page)).toHaveText("120");
    await expect(page.getByRole("link", { name: "Chiedi una consulenza" })).toBeVisible();
    await expect(steps(page).getByRole("heading")).toHaveText(["Ascolto", "Proposta", "Lavoro", "Consegna", "Assistenza"]);
    expect(await dasharray(page)).toBe("none");
    expect([await transform(visionText(page)), await transform(visionImage(page))]).toEqual(["none", "none"]);
  });
});

test("niente allarga la pagina, da 320 a 1920 px", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  // La stessa pagina a ogni larghezza: le scene si misurano sullo schermo, e lo rimisurano quando cambia
  for (const width of [320, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    // Lo scarto più largo, scorrendo tutta la pagina a mezzo schermo per volta
    const widest = await page.evaluate(async () => {
      const html = document.documentElement;
      let widest = 0;
      for (let top = 0; top < html.scrollHeight; top += innerHeight / 2) {
        scrollTo({ top, behavior: "instant" });
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        widest = Math.max(widest, html.scrollWidth - html.clientWidth);
      }
      return widest;
    });
    expect(widest, `a ${width} px`).toBe(0);
  }
});
