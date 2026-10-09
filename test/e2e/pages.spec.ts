import { expect, type Locator, type Page, test } from "@playwright/test";

import { ready, settled, tab, widest, withoutJavaScript } from "./helpers";

// Gli effetti fuori dalla Home (§3 del piano): il piede e l'invito di ogni pagina, l'articolo, il blog, Contatti e la
// 404. Ognuno risponde allo scroll o al mouse, è fermo con «riduci movimento» e si legge senza JavaScript

const footer = (page: Page) => page.getByRole("contentinfo");
const invite = (page: Page) => page.getByRole("link", { name: "Parliamo del vostro lavoro" });
/** Dove comincia la prima copia dell'invito sulla curva, in % */
const offset = async (page: Page) => Number.parseFloat((await invite(page).locator("textPath").first().getAttribute("startOffset")) ?? "");
/** Il punto di controllo della linea elastica, in altezza: 80 se è dritta */
const bend = async (page: Page) =>
  Number(/Q[\d.]+ ([-\d.]+)/.exec((await footer(page).locator("path[stroke]").getAttribute("d")) ?? "")?.[1]);
const email = (page: Page) => footer(page).getByRole("link", { name: "info@demo.example" });
/** La prima lettera di un link che si sparpaglia */
const letter = (link: Locator) => link.locator("[aria-hidden=true] > span").first();
/** La barra di quanto si è letto: ferma in cima non ha larghezza, quindi per Playwright non si vede */
const progress = (page: Page) => page.locator("[data-progress]").first();
const scale = (locator: Locator) => locator.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).a);
const shift = (locator: Locator) => locator.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).f);
/** Ciò che la parallasse sposta: il primo figlio della cornice dell'immagine in evidenza */
const parallax = (page: Page) => page.getByRole("img", { name: "L'ufficio di Demo a Milano" }).first().locator("../..");
const trail = (page: Page) => page.locator("[data-trail]").filter({ visible: true });
const scene = (page: Page) => page.locator("[data-mask-scene]");
/** L'altezza dell'arco della sede, in pixel */
const maskHeight = (page: Page) =>
  scene(page).evaluate((element) => Number.parseFloat(getComputedStyle(element).maskSize.split(" ")[1] ?? ""));

/** In fondo alla pagina, o `distance` pixel prima */
async function bottom(page: Page, distance = 0) {
  await page.evaluate((distance) => {
    scrollTo({ top: document.documentElement.scrollHeight - innerHeight - distance, behavior: "instant" });
  }, distance);
}

/** Scorre fino a una frazione della scena: a 0 la sua cima è in cima allo schermo, a 1 il suo fondo in fondo */
async function scrollInto(locator: Locator, fraction: number) {
  await locator.evaluate((element, fraction) => {
    const box = element.getBoundingClientRect();
    scrollTo({ top: scrollY + box.top + (box.height - innerHeight) * fraction, behavior: "instant" });
  }, fraction);
}

test.describe("il piede", () => {
  // Uno schermo da portatile, dove il piede ci sta, e una pagina lunga, dove l'invito arriva da sotto lo schermo
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/blog/come-lavoriamo/");
    await ready(page);
  });

  test("si scopre da sotto la pagina, fermo in fondo allo schermo", async ({ page }) => {
    const viewport = page.viewportSize()?.height ?? 0;
    await bottom(page);
    const height = (await footer(page).boundingBox())?.height ?? 0;
    expect(height).toBeLessThan(viewport);
    // A metà della scoperta il piede è già in fondo, e la pagina ne copre la parte di sopra
    await bottom(page, height / 2);
    const box = await footer(page).boundingBox();
    expect((box?.y ?? 0) + height).toBeCloseTo(viewport, 0);
    const covered = await page.evaluate((y) => !document.elementFromPoint(10, y)?.closest("footer"), (box?.y ?? 0) + 10);
    expect(covered).toBe(true);
    // In fondo i suoi link si toccano
    await bottom(page);
    await footer(page).getByRole("link", { name: "Privacy" }).click();
    await expect(page).toHaveURL("/privacy/");
  });

  test("col focus della tastiera si scopre, anche dove la pagina lo copre", async ({ page, browserName }) => {
    // Dall'invito, che sta sopra il piede fermo, al primo link del piede
    await invite(page).focus();
    await page.keyboard.press(tab(browserName));
    await expect(email(page)).toBeFocused();
    const box = await email(page).boundingBox();
    const visible = await page.evaluate(
      ([x, y]) => Boolean(document.elementFromPoint(x ?? 0, y ?? 0)?.closest("footer a")),
      [(box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + (box?.height ?? 0) / 2],
    );
    expect(visible).toBe(true);
  });

  test("l'invito corre lungo la curva mentre arriva, e porta a Contatti", async ({ page }) => {
    // Con la cima dell'invito in fondo allo schermo, e poi col suo fondo
    await invite(page).evaluate((element) => {
      scrollTo({ top: scrollY + element.getBoundingClientRect().top - innerHeight, behavior: "instant" });
    });
    await expect.poll(() => offset(page)).toBeCloseTo(-40, 0);
    await invite(page).evaluate((element) => {
      scrollTo({ top: scrollY + element.getBoundingClientRect().bottom - innerHeight, behavior: "instant" });
    });
    await expect.poll(() => offset(page)).toBeCloseTo(0, 0);
    await invite(page).click();
    await expect(page).toHaveURL("/contatti/");
  });

  test("la linea si piega sotto il mouse e, lasciata, torna dritta", async ({ page }) => {
    await bottom(page);
    const line = await footer(page).locator("path[stroke]").locator("../..").boundingBox();
    const [x, y] = [(line?.x ?? 0) + 200, line?.y ?? 0];
    expect(await bend(page)).toBe(80);
    // La prende a meno di 20 pixel, e la tira giù
    await page.mouse.move(x, y - 40);
    await page.mouse.move(x, y + 5, { steps: 3 });
    await page.mouse.move(x, y + 60, { steps: 5 });
    await expect.poll(() => bend(page)).toBeGreaterThan(150);
    // Oltre 80 pixel la lascia
    await page.mouse.move(x, y + 200, { steps: 3 });
    await expect.poll(() => bend(page), { timeout: 5000 }).toBeCloseTo(80, 0);
  });

  test("email e telefono si sparpagliano col mouse e col focus", async ({ page, browserName }) => {
    await bottom(page);
    expect(await letter(email(page)).evaluate((element) => getComputedStyle(element).translate)).toBe("none");
    await email(page).hover();
    await expect(letter(email(page))).not.toHaveCSS("translate", "none");
    // Col focus della tastiera, col mouse altrove
    await page.mouse.move(5, 5);
    await email(page).focus();
    await page.keyboard.press(tab(browserName));
    const phone = footer(page).getByRole("link", { name: "+39 02 0000000" });
    await expect(phone).toBeFocused();
    await expect(letter(phone)).not.toHaveCSS("translate", "none");
  });

  test("il nome del sito riempie la sua riga, da 320 a 1920 px", async ({ page }) => {
    const name = footer(page).getByText("Demo", { exact: true });
    for (const width of [320, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      // Lo spazio della riga, senza il suo padding
      const room = await name.evaluate((element) => {
        const box = element.parentElement;
        if (!box) return 0;
        const { paddingLeft, paddingRight } = getComputedStyle(box);
        return box.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
      });
      await expect.poll(async () => (await name.boundingBox())?.width ?? 0, { message: `a ${width} px` }).toBeCloseTo(room, -1);
    }
  });
});

test.describe("un piede più alto dello schermo", () => {
  test.use({ viewport: { width: 390, height: 500 } });

  test("sta fermo in cima finché la pagina lo copre, poi scorre", async ({ page }) => {
    await page.goto("/privacy/");
    await ready(page);
    await bottom(page);
    const height = (await footer(page).boundingBox())?.height ?? 0;
    expect(height).toBeGreaterThan(500);
    // Prima che la pagina lo scopra tutto la sua cima è in cima allo schermo; in fondo, il suo fondo in fondo
    await bottom(page, height - 100);
    expect((await footer(page).boundingBox())?.y).toBeCloseTo(0, 0);
    await bottom(page);
    expect((await footer(page).boundingBox())?.y).toBeCloseTo(500 - height, 0);
  });
});

test.describe("l'articolo", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/blog/nuova-sede/");
    await ready(page);
  });

  test("la barra in cima si riempie scorrendo", async ({ page }) => {
    await expect.poll(() => scale(progress(page))).toBeCloseTo(0, 2);
    await page.evaluate(() => scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) / 2, behavior: "instant" }));
    await expect.poll(() => scale(progress(page))).toBeCloseTo(0.5, 1);
    await bottom(page);
    await expect.poll(() => scale(progress(page))).toBeCloseTo(1, 2);
  });

  test("l'immagine in evidenza, uscendo dallo schermo, scende più piano della pagina", async ({ page }) => {
    const frame = parallax(page).locator("..");
    expect(await shift(parallax(page))).toBe(0);
    // Con la cornice uscita per metà l'immagine è scesa di metà del 15% della cornice
    await frame.evaluate((element) => {
      const box = element.getBoundingClientRect();
      scrollTo({ top: scrollY + box.top + box.height / 2, behavior: "instant" });
    });
    const height = (await frame.boundingBox())?.height ?? 0;
    await expect.poll(() => shift(parallax(page))).toBeCloseTo(height * 0.075, -1);
  });
});

test.describe("il blog", () => {
  const band = (page: Page) => page.getByRole("heading", { level: 1 }).locator("../../..");

  test("il mouse lascia sul titolo una scia di immagini, al più otto, che sparisce quando esce", async ({ page }) => {
    await page.goto("/blog/");
    await ready(page);
    await settled(page);
    const box = await band(page).boundingBox();
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
    await page.mouse.move(10, y);
    for (let x = 10; x < (box?.width ?? 0) - 10; x += 40) await page.mouse.move(x, y + (x % 80) - 20);
    await expect.poll(() => trail(page).count()).toBe(8);
    // Il titolo resta sopra la scia
    const title = await page.getByRole("heading", { level: 1 }).boundingBox();
    const above = await page.evaluate(
      ([x, y]) => Boolean(document.elementFromPoint(x ?? 0, y ?? 0)?.closest("h1")),
      [(title?.x ?? 0) + 10, (title?.y ?? 0) + (title?.height ?? 0) / 2],
    );
    expect(above).toBe(true);
    await page.mouse.move(10, (box?.y ?? 0) + (box?.height ?? 0) + 100, { steps: 3 });
    await expect(trail(page)).toHaveCount(0);
  });

  test.describe("col tocco", () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    test.skip(({ browserName }) => browserName === "firefox", "Firefox non emula un puntatore grossolano");

    test("la scia non c'è", async ({ page }) => {
      await page.goto("/blog/");
      await ready(page);
      await page.getByRole("heading", { level: 1 }).tap();
      await expect(page.locator("[data-trail]")).toHaveCount(0);
    });
  });
});

test.describe("Contatti", () => {
  test("la foto della sede si apre da un arco finché copre lo schermo", async ({ page }) => {
    await page.goto("/contatti/");
    await ready(page);
    const viewport = page.viewportSize() ?? { width: 0, height: 0 };
    await scrollInto(scene(page).locator(".."), 0);
    // All'inizio l'arco è alto sei decimi dello schermo, al più; alla fine il suo corpo dritto copre tutto
    await expect.poll(() => maskHeight(page)).toBeCloseTo(Math.min(viewport.height * 0.6, viewport.width * 0.98), 0);
    await scrollInto(scene(page).locator(".."), 1);
    await expect.poll(() => maskHeight(page)).toBeGreaterThan(viewport.height * 3.5);
    await expect(page.getByRole("img", { name: "L'ingresso della sede" })).toBeVisible();
  });
});

test("la 404 torna alla home", async ({ page }) => {
  await page.goto("/non-esiste/");
  await ready(page);
  await page.getByRole("link", { name: "Torna alla home" }).click();
  await expect(page).toHaveURL("/");
});

test.describe("con «riduci movimento»", () => {
  test.use({ reducedMotion: "reduce" });

  test("il piede sta fermo: l'invito è alla fine, la linea dritta, le lettere al loro posto e sottolineate", async ({ page }) => {
    await page.goto("/privacy/");
    await ready(page);
    await invite(page).evaluate((element) => {
      scrollTo({ top: scrollY + element.getBoundingClientRect().top - innerHeight, behavior: "instant" });
    });
    expect(await offset(page)).toBe(0);
    await bottom(page);
    const line = await footer(page).locator("path[stroke]").locator("../..").boundingBox();
    await page.mouse.move((line?.x ?? 0) + 200, (line?.y ?? 0) - 5);
    await page.mouse.move((line?.x ?? 0) + 200, (line?.y ?? 0) + 60, { steps: 5 });
    expect(await bend(page)).toBe(80);
    await email(page).hover();
    await expect(letter(email(page))).toHaveCSS("text-decoration-line", "underline");
    expect(await letter(email(page)).evaluate((element) => getComputedStyle(element).translate)).toBe("none");
  });

  test("le altre pagine stanno ferme e si leggono intere", async ({ page }) => {
    // L'immagine dell'articolo resta centrata
    await page.goto("/blog/nuova-sede/");
    await ready(page);
    await parallax(page).locator("..").evaluate((element) => scrollTo({ top: scrollY + element.getBoundingClientRect().bottom, behavior: "instant" }));
    expect(await shift(parallax(page))).toBe(0);
    // Il mouse non lascia la scia
    await page.goto("/blog/");
    await ready(page);
    const title = page.getByRole("heading", { level: 1 });
    await title.hover();
    await page.mouse.move(600, 300, { steps: 10 });
    await expect(page.locator("[data-trail]")).toHaveCount(0);
    // La foto della sede si vede intera, in una scena alta uno schermo
    await page.goto("/contatti/");
    await ready(page);
    await expect(scene(page)).toHaveCSS("mask-image", "none");
    expect((await scene(page).locator("..").boundingBox())?.height).toBeCloseTo(page.viewportSize()?.height ?? 0, 0);
  });
});

test.describe("senza JavaScript", () => {
  test.use(withoutJavaScript);

  test("il piede e le pagine si leggono, fermi", async ({ page }) => {
    await page.goto("/privacy/");
    await expect(invite(page)).toHaveAttribute("href", "/contatti/");
    for (const name of ["info@demo.example", "+39 02 0000000", "Facebook", "Instagram", "WhatsApp", "Privacy"]) {
      await expect(footer(page).getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(footer(page).getByText("Demo", { exact: true })).toBeVisible();
    await expect(page.locator("[data-progress]")).toBeHidden();
    await page.goto("/blog/nuova-sede/");
    expect(await shift(parallax(page))).toBe(0);
    await page.goto("/contatti/");
    await expect(scene(page)).toHaveCSS("mask-image", "none");
    await expect(page.getByRole("img", { name: "L'ingresso della sede" })).toBeVisible();
  });
});

test("niente allarga le pagine, da 320 a 1920 px", async ({ page }) => {
  for (const path of ["/blog/", "/blog/nuova-sede/", "/contatti/", "/privacy/"]) {
    await page.goto(path);
    await ready(page);
    for (const width of [320, 768, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await widest(page), `${path} a ${width} px`).toBe(0);
    }
  }
});
