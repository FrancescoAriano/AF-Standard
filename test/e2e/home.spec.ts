import { expect, type Locator, type Page, test } from "@playwright/test";

import { ready, settled, tab, uncovered, widest, withoutJavaScript } from "./helpers";

// La Home (§3 del piano), dalla sezione 1 alla 16: ogni scena risponde allo scroll o al mouse, è ferma con «riduci
// movimento», si legge senza JavaScript e non allarga la pagina

/** Scorre fino a una frazione della scena: a 0 la sua cima è in cima allo schermo, a 1 il suo fondo in fondo */
async function scrollInto(scene: Locator, fraction: number) {
  await scene.evaluate((element, fraction) => {
    const box = element.getBoundingClientRect();
    scrollTo({ top: scrollY + box.top + (box.height - innerHeight) * fraction, behavior: "instant" });
  }, fraction);
}

/**
 * Il JavaScript del layout è partito e le scene hanno le loro misure: la striscia dei lavori, misurata, allunga la sua
 * scena di più schermi, e il browser sposta lo scroll della stessa misura (scroll anchoring), che per le scene è uno
 * scroll velocissimo. Ferma, la striscia prende il focus
 */
async function measured(page: Page) {
  await ready(page);
  await expect(page.locator("section").filter({ hasText: "Lavori recenti" }).locator("[tabindex='0']")).toHaveCount(0);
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
/** Lo spostamento della trasformazione, di lato e in giù */
const shift = (locator: Locator) =>
  locator.evaluate((element) => {
    const { e, f } = new DOMMatrix(getComputedStyle(element).transform);
    return { x: e, y: f };
  });

// Le sezioni, dai loro contenuti in content/it/index.json
/** La prima immagine del collage, che c'è anche nella galleria, più giù */
const collage = (page: Page) => page.getByRole("img", { name: "L'ufficio di Demo a Milano" }).first();
const collageScene = (page: Page) =>
  page
    .locator("section")
    .filter({ has: page.getByRole("img", { name: "L'ufficio di Demo a Milano" }) })
    .first();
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
const words = (page: Page) => page.locator("section").filter({ hasText: "Ascoltare" });
/** Le righe delle parole e dei clienti: la parte che scorre, mentre il lettore di schermo legge il testo accanto */
const wordRows = (page: Page) => words(page).locator("div[aria-hidden=true]");
const work = (page: Page) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: "Lavori recenti" }) });
const gallery = (page: Page) =>
  page.locator("section").filter({ has: page.getByRole("img", { name: "Il pubblico di un incontro" }) });
/** La colonna della galleria che contiene un'immagine */
const column = (page: Page, name: string) => gallery(page).getByRole("img", { name }).locator("../..");
const brand = (page: Page) =>
  page.locator("section").filter({ has: page.getByRole("img", { name: "Un paesaggio all'alba" }) });
const brandWord = (page: Page) => brand(page).locator("p");
const clients = (page: Page) => page.locator("section").filter({ hasText: "Alfa · Beta" });
const clientRows = (page: Page) => clients(page).locator("div[aria-hidden=true]");
const reviews = (page: Page) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: "Dicono di noi" }) });
const blog = (page: Page) => page.locator("section").filter({ has: page.getByRole("heading", { name: "Dal blog" }) });
const office = (page: Page) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: "Vieni a trovarci" }) });
const scene = (page: Page) => page.locator("[data-mask-scene]");
/** L'altezza dell'arco della sede, in pixel */
const maskHeight = (page: Page) =>
  scene(page).evaluate((element) => Number.parseFloat(getComputedStyle(element).maskSize.split(" ")[1] ?? ""));
const invite = (page: Page) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: "Lavoriamo insieme?" }) });
/** Il raggio del cerchio che scopre il testo nascosto dell'invito */
const radius = (page: Page) =>
  page
    .locator("[data-mask]")
    .evaluate((element) => Number(/circle\(([\d.]+)px/.exec(getComputedStyle(element).clipPath)?.[1] ?? -1));

/**
 * Di quanto scorre una riga dei clienti in 300 ms, mentre la pagina scorre di `step` pixel a ogni fotogramma: le copie
 * sono uguali, quindi lo spostamento si legge entro mezza copia
 */
const travelled = (row: Locator, step: number) =>
  row.evaluate(async (element, step) => {
    const copy = element.firstElementChild?.getBoundingClientRect().width ?? 0;
    const x = () => new DOMMatrix(getComputedStyle(element).transform).e;
    const start = x();
    const end = performance.now() + 300;
    while (performance.now() < end) {
      scrollBy({ top: step, behavior: "instant" });
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    const moved = x() - start;
    return moved > copy / 2 ? moved - copy : moved < -copy / 2 ? moved + copy : moved;
  }, step);

test.describe("le scene rispondono allo scroll", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await measured(page);
  });

  test("il collage cresce finché la prima immagine copre lo schermo", async ({ page }) => {
    const start = await width(collage(page));
    await scrollInto(collageScene(page), 1);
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
    // A metà scena la linea sta ferma dove stanno le schede, sotto la testata
    await scrollInto(steps(page), 0.5);
    const top = (locator: Locator) => locator.evaluate((element) => element.getBoundingClientRect().top);
    expect(await top(path(page).locator(".."))).toBe(await top(steps(page).getByRole("listitem").first()));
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

  test("la foto della sede si apre da un arco finché copre lo schermo", async ({ page }) => {
    const viewport = page.viewportSize() ?? { width: 0, height: 0 };
    await scrollInto(scene(page).locator(".."), 0);
    // All'inizio l'arco è alto sei decimi dello schermo, al più; alla fine il suo corpo dritto copre tutto
    await expect.poll(() => maskHeight(page)).toBeCloseTo(Math.min(viewport.height * 0.6, viewport.width * 0.98), 0);
    await scrollInto(scene(page).locator(".."), 1);
    await expect.poll(() => maskHeight(page)).toBeGreaterThan(viewport.height * 3.5);
    await expect(office(page).getByRole("img", { name: "L'ingresso della sede" })).toBeVisible();
  });

  test("le parole scorrono di lato, in versi opposti", async ({ page }) => {
    // Col fondo della sezione in fondo allo schermo, poi con la cima in cima: la pagina scende
    await scrollInto(words(page), 1);
    const [first, second] = [await shift(wordRows(page).nth(0)), await shift(wordRows(page).nth(1))];
    await scrollInto(words(page), 0);
    await expect.poll(async () => (await shift(wordRows(page).nth(0))).x).toBeLessThan(first.x);
    await expect.poll(async () => (await shift(wordRows(page).nth(1))).x).toBeGreaterThan(second.x);
  });

  test("i lavori scorrono di lato mentre la pagina scende, poi la pagina riprende", async ({ page }) => {
    const viewport = page.viewportSize()?.width ?? 0;
    const last = work(page).getByRole("heading", { name: "Un piano di formazione" });
    const right = async () => {
      const box = await last.boundingBox();
      return box ? box.x + box.width : 0;
    };
    await scrollInto(work(page), 0);
    await expect.poll(right).toBeGreaterThan(viewport);
    // In fondo alla scena l'ultimo lavoro è sullo schermo, e il titolo ne è uscito a sinistra
    await scrollInto(work(page), 1);
    await expect.poll(right).toBeLessThanOrEqual(viewport);
    expect(await right()).toBeGreaterThan(viewport / 2);
    expect((await work(page).getByRole("heading", { name: "Lavori recenti" }).boundingBox())?.x).toBeLessThan(0);
  });

  test("a chi si ferma mentre i lavori passano, «Continua a scorrere» in fondo allo schermo, che se ne va al primo scroll", async ({
    page,
  }) => {
    const hint = work(page).getByText("Continua a scorrere");
    await scrollInto(work(page), 0.4);
    await expect(hint).toBeVisible();
    // In fondo ai `svh` dello schermo, sopra la barra di Safari aperta: qui sono lo schermo
    const height = page.viewportSize()?.height ?? 0;
    const box = await hint.boundingBox();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeGreaterThan(height - 40);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThan(height);
    await page.evaluate(() => scrollBy({ top: 100, behavior: "instant" }));
    await expect(hint).toBeHidden();
    // In fondo alla scena, dove la pagina riparte, non compare
    await scrollInto(work(page), 0.97);
    await page.waitForTimeout(2000);
    await expect(hint).toBeHidden();
  });

  test("le colonne della galleria scendono a velocità diverse", async ({ page }) => {
    await scrollInto(gallery(page), 0.5);
    const y = async (name: string) => (await shift(column(page, name))).y;
    // La seconda colonna va più veloce della prima, la terza più piano
    await expect.poll(() => y("Il dettaglio di un disegno")).toBeGreaterThan(0);
    const [first, second, third] = [
      await y("L'ufficio di Demo a Milano"),
      await y("Il gruppo al lavoro"),
      await y("Il dettaglio di un disegno"),
    ];
    expect(second).toBeGreaterThan(first);
    expect(first).toBeGreaterThan(third);
  });

  test("la parola del marchio cresce finché l'immagine copre lo schermo", async ({ page }) => {
    expect(await transform(brandWord(page))).toBe("none");
    await scrollInto(brand(page), 0.5);
    await expect.poll(async () => (await matrix(brandWord(page))).a).toBeGreaterThan(4);
    // Alla fine il velo, che ha la parola, sparisce
    await scrollInto(brand(page), 1);
    await expect.poll(async () => Number(await opacity(brandWord(page).locator("..")))).toBeLessThan(0.01);
  });

  test("i clienti scorrono da soli in versi opposti, e lo scroll li accelera nel suo verso", async ({
    page,
    browserName,
  }) => {
    // WebKit su Linux, senza GPU, scorrendo la Home fa una dozzina di fotogrammi al secondo, e Motion non ne conta più
    // di 40 ms: le righe vanno più piano di quanto si misura qui
    test.skip(browserName === "webkit" && process.platform === "linux", "WebKit su Linux scorre a scatti");
    const [first, second] = [clientRows(page).nth(0), clientRows(page).nth(1)];
    // Da sola la riga fa 80 px al secondo, 24 in 300 ms: si aspetta che passi la spinta del salto fin qui
    const calm = () =>
      expect
        .poll(async () => {
          const moved = await travelled(first, 0);
          return moved > -40 && moved < -10;
        })
        .toBe(true);
    await scrollInto(clients(page), 0.5);
    await calm();
    expect(await travelled(first, 0)).toBeLessThan(0);
    expect(await travelled(second, 0)).toBeGreaterThan(0);
    // Scorrendo in giù la prima riga va più veloce; in su torna indietro
    expect(await travelled(first, 40)).toBeLessThan(-60);
    await calm();
    expect(await travelled(first, -40)).toBeGreaterThan(0);
  });

  test("tornando indietro dal blog i clienti ci sono ancora", async ({ page }) => {
    // Next tiene nascosta la Home (Activity), e nascoste le righe misurano zero
    await page.getByRole("navigation", { name: "Menu principale" }).getByRole("link", { name: "Blog" }).click();
    await expect(page).toHaveURL("/blog/");
    await uncovered(page);
    await page.goBack();
    await expect(page).toHaveURL("/");
    for (const index of [0, 1]) {
      await expect.poll(() => clientRows(page).nth(index).evaluate((row) => row.children.length)).toBeGreaterThan(1);
    }
  });
});

test.describe("i gesti del mouse e della tastiera", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await measured(page);
  });

  test("nell'apertura il mouse lascia una scia con le foto del collage, che uscendo si dissolve", async ({ page }) => {
    const heading = page.getByRole("heading", { level: 1 });
    const title = await heading.boundingBox();
    const y = (title?.y ?? 0) + (title?.height ?? 0) / 2;
    // Fino al righello, che sta sul bordo destro
    for (let x = 10; x < (page.viewportSize()?.width ?? 0) - 80; x += 40) await page.mouse.move(x, y + (x % 80) - 20);
    const trail = page.locator("[data-trail]").filter({ visible: true });
    // Tutte le foto del collage, che tornano in giro; decorative, senza nome: la prima è la prima del collage
    const photos = await collageScene(page).getByRole("img").count();
    await expect.poll(() => trail.count()).toBe(photos);
    await expect(trail.first().locator("img")).toHaveAttribute("src", /demo-ufficio/);
    // Il titolo resta sopra la scia
    const above = await page.evaluate(
      ([x, y]) => Boolean(document.elementFromPoint(x ?? 0, y ?? 0)?.closest("h1")),
      [(title?.x ?? 0) + 10, y],
    );
    expect(above).toBe(true);
    // Uscendo dall'apertura la scia c'è ancora, mentre si dissolve, poi sparisce
    const box = await trail.first().locator("../..").boundingBox();
    await page.mouse.move(10, (box?.y ?? 0) + (box?.height ?? 0) + 50, { steps: 3 });
    expect(await trail.count()).toBeGreaterThan(0);
    await expect(trail).toHaveCount(0);
  });

  test.describe("col tocco", () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    test.skip(({ browserName }) => browserName === "firefox", "Firefox non emula un puntatore grossolano");

    test("l'apertura non lascia la scia", async ({ page }) => {
      await page.getByRole("heading", { level: 1 }).tap();
      await expect(page.locator("[data-trail]")).toHaveCount(0);
    });
  });

  test("le recensioni scorrono coi bottoni e con le frecce della tastiera, e la barra si riempie fino in fondo", async ({
    page,
  }) => {
    await scrollInto(reviews(page), 0.5);
    // Swiper dà a ogni scheda il suo posto, come «2 / 6»
    const cards = reviews(page).getByRole("group");
    await expect(cards).toHaveCount(6);
    // Sopra le schede il cursore invita a trascinare
    await cards.first().hover();
    await expect(page.locator("[data-cursor-dot]").filter({ visible: true })).toHaveText("Trascina");
    const previous = reviews(page).getByRole("button", { name: "Recensione precedente" });
    const next = reviews(page).getByRole("button", { name: "Recensione successiva" });
    // Un bottone ha la mano; spento, la freccia
    await expect(next).toHaveCSS("cursor", "pointer");
    await expect(previous).not.toHaveCSS("cursor", "pointer");
    /** Quanto è piena la barra, da 0 a 1 */
    const filled = () =>
      reviews(page)
        .locator(".swiper-pagination-progressbar-fill")
        .evaluate((bar) => new DOMMatrix(getComputedStyle(bar).transform).a);
    // In cima non si torna indietro
    await expect(previous).toBeDisabled();
    const start = await filled();
    await next.click();
    await expect(cards.nth(1)).toHaveClass(/swiper-slide-active/);
    await expect(previous).toBeEnabled();
    await expect.poll(filled).toBeGreaterThan(start);
    await page.keyboard.press("ArrowLeft");
    await expect(cards.first()).toHaveClass(/swiper-slide-active/);

    // In fondo l'ultima scheda si vede intera, la barra è piena e non si va più avanti
    for (let index = 0; index < 5; index++) await page.keyboard.press("ArrowRight");
    await expect(next).toBeDisabled();
    await expect(cards.last()).toBeInViewport({ ratio: 1 });
    await expect.poll(filled).toBe(1);
  });

  test("dal blog, la voce sotto il mouse o col focus si allarga e le altre si stringono", async ({ page, browserName }) => {
    const items = blog(page).getByRole("listitem");
    await items.first().scrollIntoViewIfNeeded();
    await settled(page);
    const ratio = async (index: number) => (await width(items.nth(index))) / (await width(items.nth((index + 1) % 4)));
    expect(await ratio(0)).toBeCloseTo(1, 1);

    await items.first().hover();
    await expect.poll(() => ratio(0)).toBeCloseTo(3, 1);
    await expect(page.locator("[data-cursor-dot]").filter({ visible: true })).toHaveText("Apri");

    // Col focus della tastiera, anche col mouse altrove
    await page.mouse.move(5, 5);
    await items.nth(1).getByRole("link").focus();
    await page.keyboard.press(tab(browserName));
    await expect(items.nth(2).getByRole("link")).toBeFocused();
    await expect.poll(() => ratio(2)).toBeCloseTo(3, 1);
  });

  test("nell'invito il cerchio del mouse scopre il testo nascosto, che il lettore di schermo legge", async ({ page }) => {
    const title = invite(page).getByRole("heading", { name: "Lavoriamo insieme?" });
    await title.scrollIntoViewIfNeeded();
    expect(await radius(page)).toBe(0);
    // Sullo spazio sopra il titolo c'è il punto del cursore, e niente cerchio; il punto non sparisce mai
    const dot = page.locator("[data-cursor-dot]").filter({ visible: true });
    const above = await title.boundingBox();
    await page.mouse.move((above?.x ?? 0) + 20, (above?.y ?? 0) - 40, { steps: 5 });
    await expect(dot).toHaveCount(1);
    expect(await radius(page)).toBe(0);
    await title.hover();
    await expect.poll(() => radius(page)).toBe(200);
    await expect(dot).toHaveCount(1);
    // Sul fondo del titolo il cerchio grande ha tutto il suo spazio sotto, oltre il riquadro: non si taglia
    const box = await title.boundingBox();
    const bottom = (box?.y ?? 0) + (box?.height ?? 0) - 2;
    await page.mouse.move((box?.x ?? 0) + 20, bottom, { steps: 5 });
    const room = page.locator("[data-mask]").evaluate((element, y) => element.getBoundingClientRect().bottom - y, bottom);
    expect(await room).toBeGreaterThanOrEqual(200);
    // Uscendo il cerchio si richiude sul punto, che resta
    await page.mouse.move(5, 5, { steps: 5 });
    await expect(dot).toHaveCount(1);
    await expect.poll(() => radius(page)).toBe(0);
    await expect(invite(page)).toMatchAriaSnapshot(`
      - heading "Lavoriamo insieme?" [level=2]
      - paragraph: Rispondiamo entro un giorno
    `);
  });

  test("i bottoni dell'invito rispondono al mouse e alla tastiera", async ({ page, browserName }) => {
    const dot = invite(page).getByRole("link", { name: "Scrivici" });
    const swap = invite(page).getByRole("link", { name: "Leggi il blog" });
    await dot.scrollIntoViewIfNeeded();
    await settled(page);
    // Il pallino cresce e riempie la pillola
    await dot.hover();
    await expect(dot.locator("span").first()).toHaveCSS("scale", "60");
    // Col focus, lo stesso testo sale da sotto sulla sua ellisse
    await dot.focus();
    await page.keyboard.press(tab(browserName));
    await expect(swap).toBeFocused();
    await expect(swap.locator("[aria-hidden=true]")).toHaveCSS("translate", /^(none|0px( 0(px|%))?)$/);
    await swap.click();
    await expect(page).toHaveURL("/blog/");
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
    await settled(page);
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
    await settled(page);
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
    // Il mouse non lascia la scia nell'apertura
    await page.getByRole("heading", { level: 1 }).hover();
    await page.mouse.move(600, 300, { steps: 10 });
    await expect(page.locator("[data-trail]")).toHaveCount(0);
    // Il numero sotto lo schermo è già finale, e il testo è acceso tutto
    await expect(count(page)).toHaveText("120");
    expect(await opacity(letters(page).first())).toBe("1");
    expect(await dasharray(page)).toBe("none");
    // Il collage è alto uno schermo, e non cresce
    const start = await width(collage(page));
    await scrollInto(collageScene(page), 1);
    expect(await width(collage(page))).toBe(start);
    // Le schede si impilano senza rimpicciolirsi, e la visione non si inclina
    await scrollInto(steps(page), 1);
    expect(await width(step(page, 0))).toBe(await width(step(page, 4)));
    await scrollInto(vision(page), 0.5);
    expect([await transform(visionText(page)), await transform(visionImage(page))]).toEqual(["none", "none"]);
  });

  test("«Continua a scorrere» non compare, perché le scene non stanno ferme", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await work(page).scrollIntoViewIfNeeded();
    await page.waitForTimeout(2000);
    await expect(page.getByText("Continua a scorrere")).toBeHidden();
  });

  test("le scene della seconda parte stanno ferme e si leggono intere", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    const viewport = page.viewportSize() ?? { width: 0, height: 0 };
    // Le parole e i clienti stanno fermi e partono dall'inizio, e i clienti vanno a capo
    await scrollInto(words(page), 0);
    expect(await transform(wordRows(page).first())).toBe("none");
    expect((await wordRows(page).first().boundingBox())?.x).toBeGreaterThanOrEqual(0);
    await scrollInto(clients(page), 0);
    expect(await transform(clientRows(page).first())).toBe("none");
    expect(await width(clientRows(page).first())).toBeLessThanOrEqual(viewport.width);
    // I lavori sono una striscia che si scorre a mano, anche con la tastiera
    const strip = work(page).locator("[tabindex='0']");
    await expect(strip).toHaveCSS("overflow-x", "auto");
    expect(await strip.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
    // La galleria è una griglia ferma con tutte le immagini, e il marchio è alto uno schermo e non cresce
    await expect(gallery(page).getByRole("img")).toHaveCount(8);
    const offset = () =>
      gallery(page)
        .getByRole("img", { name: "Il gruppo al lavoro" })
        .evaluate((image) => image.getBoundingClientRect().top - (image.closest("section")?.getBoundingClientRect().top ?? 0));
    await scrollInto(gallery(page), 0);
    const still = await offset();
    await scrollInto(gallery(page), 1);
    expect(await offset()).toBe(still);
    expect((await brand(page).boundingBox())?.height).toBeCloseTo(viewport.height, 0);
    await scrollInto(brand(page), 1);
    expect(await transform(brandWord(page))).toBe("none");
    // La foto della sede si vede intera, in una scena alta uno schermo
    await expect(scene(page)).toHaveCSS("mask-image", "none");
    expect((await scene(page).locator("..").boundingBox())?.height).toBeCloseTo(viewport.height, 0);
  });
});

test.describe("senza JavaScript", () => {
  test.use(withoutJavaScript);

  test("ogni sezione si legge, ferma", async ({ page }) => {
    await page.goto("/");
    const viewport = page.viewportSize()?.height ?? 0;
    expect((await collageScene(page).boundingBox())?.height).toBe(viewport);
    expect(await opacity(letters(page).first())).toBe("1");
    await expect(count(page)).toHaveText("120");
    await expect(page.getByRole("link", { name: "Chiedi una consulenza" })).toBeVisible();
    await expect(steps(page).getByRole("heading")).toHaveText(["Ascolto", "Proposta", "Lavoro", "Consegna", "Assistenza"]);
    expect(await dasharray(page)).toBe("none");
    expect([await transform(visionText(page)), await transform(visionImage(page))]).toEqual(["none", "none"]);
    // La seconda parte
    expect((await wordRows(page).first().boundingBox())?.x).toBeGreaterThanOrEqual(0);
    await expect(work(page).getByRole("heading", { name: "Lavori recenti" })).toBeVisible();
    await expect(work(page).locator("[tabindex='0']")).toHaveCSS("overflow-x", "auto");
    await expect(gallery(page).getByRole("img")).toHaveCount(8);
    for (const image of await gallery(page).getByRole("img").all()) await expect(image).toBeVisible();
    expect((await brand(page).boundingBox())?.height).toBeCloseTo(viewport, 0);
    expect(await width(clientRows(page).first())).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
    // Le recensioni scorrono di lato da sé, senza bottoni
    await expect(reviews(page).getByRole("figure")).toHaveCount(6);
    await expect(reviews(page).locator(".swiper")).toHaveCSS("overflow-x", "auto");
    await expect(reviews(page).getByRole("button")).toHaveCount(0);
    await expect(blog(page).getByRole("link")).toHaveText([/Open day/, /Una nuova sede/, /Dieci anni/, /Come lavoriamo/]);
    await expect(scene(page)).toHaveCSS("mask-image", "none");
    await expect(office(page).getByRole("img", { name: "L'ingresso della sede" })).toBeVisible();
    expect(await radius(page)).toBe(0);
    // Il bottone dello scambio ha il testo due volte: il lettore di schermo legge il primo
    for (const name of ["Scrivici", "Leggi il blog"]) await expect(invite(page).getByRole("link", { name })).toBeVisible();
  });
});

test("niente allarga la pagina, da 320 a 1920 px", async ({ page }) => {
  // `widest` ridisegna la pagina a ogni mezzo schermo, per quattro larghezze: senza GPU, come in CI, oltre i 30 s
  test.slow();
  await page.goto("/");
  await ready(page);
  // La stessa pagina a ogni larghezza: le scene si misurano sullo schermo, e lo rimisurano quando cambia
  for (const width of [320, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await widest(page), `a ${width} px`).toBe(0);
  }
});
