import { expect, type Locator, type Page, test } from "@playwright/test";

import { ready, tab, widest, withoutJavaScript } from "./helpers";

// Gli effetti fuori dalla Home (§3 del piano): il piede e l'invito di ogni pagina, l'articolo, Contatti e la 404.
// Ognuno risponde allo scroll o al mouse, è fermo con «riduci movimento» e si legge senza JavaScript

const footer = (page: Page) => page.getByRole("contentinfo");
const invite = (page: Page) => page.getByRole("link", { name: "Parliamo del vostro lavoro" });
/** Dove comincia la prima copia dell'invito sulla curva, in % */
const offset = async (page: Page) => Number.parseFloat((await invite(page).locator("textPath").first().getAttribute("startOffset")) ?? "");
/** Il punto di controllo della linea elastica, in altezza: 80 se è dritta */
const bend = async (page: Page) =>
  Number(/Q[\d.]+ ([-\d.]+)/.exec((await footer(page).locator("path[stroke]").getAttribute("d")) ?? "")?.[1]);
const email = (page: Page) => footer(page).getByRole("link", { name: "info@demo.example" });
/** La riga col nome del sito, in fondo al piede */
const wordmark = (page: Page) => footer(page).getByText("Demo", { exact: true }).locator("..");
/** Dove comincia e finisce la colonna del sito (`max-w-5xl`): la riga del nome senza il suo padding */
const column = (page: Page) =>
  wordmark(page).evaluate((element) => {
    const { left, right } = element.getBoundingClientRect();
    const { paddingLeft, paddingRight } = getComputedStyle(element);
    return { left: left + Number.parseFloat(paddingLeft), right: right - Number.parseFloat(paddingRight) };
  });
/** La prima lettera di un link che si sparpaglia */
const letter = (link: Locator) => link.locator("[aria-hidden=true] > span").first();
/** La barra di quanto si è letto: ferma in cima non ha larghezza, quindi per Playwright non si vede */
const progress = (page: Page) => page.locator("[data-progress]").first();
const scale = (locator: Locator) => locator.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).a);
const shift = (locator: Locator) => locator.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).f);
/** Ciò che la parallasse sposta: il primo figlio della cornice dell'immagine in evidenza */
const parallax = (page: Page) => page.getByRole("img", { name: "L'ufficio di Demo a Milano" }).first().locator("../..");
/** Ciò che la parallasse sposta in Contatti: la foto in cima, l'unica, quella della sede */
const contactPhoto = (page: Page) => page.getByRole("img", { name: "L'ingresso della sede" }).locator("../..");

/** In fondo alla pagina, o `distance` pixel prima */
async function bottom(page: Page, distance = 0) {
  await page.evaluate((distance) => {
    scrollTo({ top: document.documentElement.scrollHeight - innerHeight - distance, behavior: "instant" });
  }, distance);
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
    await footer(page).getByRole("link", { name: "Privacy Policy" }).click();
    await expect(page).toHaveURL("/privacy-policy/");
  });

  test("ha gli orari, e il bottone di WhatsApp si ferma sopra di lui", async ({ page }) => {
    await expect(footer(page).getByRole("term")).toHaveText(["Lun–ven"]);
    await expect(footer(page).getByRole("definition")).toHaveText(["09:00–18:00"]);
    const whatsapp = page.getByRole("link", { name: "Scrivici su WhatsApp (si apre in una nuova scheda)" });
    // Col messaggio già scritto
    await expect(whatsapp).toHaveAttribute("href", "https://wa.me/393330000000?text=Ciao%2C+vi+scrivo+dal+sito");
    // Mentre la pagina scorre sta in fondo allo schermo, a 24 px dal bordo, e nella colonna del sito, allineato al
    // contenuto: da `xl` a sinistra, lontano dal righello, e prima a destra
    const viewport = page.viewportSize() ?? { width: 0, height: 0 };
    const box = await whatsapp.boundingBox();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeCloseTo(viewport.height - 24, 0);
    expect((await column(page)).left).toBeGreaterThan(24);
    expect(box?.x).toBeCloseTo((await column(page)).left, 0);
    await page.setViewportSize({ width: 1100, height: viewport.height });
    const right = await whatsapp.boundingBox();
    expect((right?.x ?? 0) + (right?.width ?? 0)).toBeCloseTo((await column(page)).right, 0);
    await page.setViewportSize(viewport);
    // In fondo sale con la pagina, sopra il piede
    await bottom(page);
    const [button, foot] = [await whatsapp.boundingBox(), await footer(page).boundingBox()];
    expect((button?.y ?? 0) + (button?.height ?? 0)).toBeLessThanOrEqual(foot?.y ?? 0);
  });

  test("col focus della tastiera si scopre, anche dove la pagina lo copre", async ({ page, browserName }) => {
    // Dall'ultimo link della pagina, il bottone di WhatsApp sopra il piede fermo, al primo link del piede
    await page.getByRole("link", { name: /^Scrivici su WhatsApp/ }).focus();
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

  test("«Torna su» porta in cima, col focus al contenuto", async ({ page }) => {
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await footer(page).getByRole("link", { name: "Torna su" }).click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(page.getByRole("main")).toBeFocused();
  });

  test("il nome del sito riempie con le sue lettere la colonna del piede, da 320 a 1920 px", async ({ page }) => {
    const line = wordmark(page);
    for (const width of [320, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      // Lo scarto più grande fra le lettere e la colonna senza padding, ai due lati. Dove sta l'inchiostro lo dicono
      // i pixel chiari sul fondo scuro del piede, nella foto della riga: le misure del testo, in WebKit, danno la
      // scatola. In fondo a ogni prova, perché il piede cambia altezza col nome
      const gap = async () => {
        await bottom(page);
        const image = (await line.screenshot({ scale: "css" })).toString("base64");
        return line.evaluate(async (element, image) => {
          const picture = new Image();
          picture.src = `data:image/png;base64,${image}`;
          await picture.decode();
          const context = new OffscreenCanvas(picture.width, picture.height).getContext("2d");
          if (!context) return Infinity;
          context.drawImage(picture, 0, 0);
          const { paddingLeft, paddingRight, paddingTop, paddingBottom } = getComputedStyle(element);
          // Le righe della riga di testo, senza il padding: sul bordo del piede WebKit lascia una riga chiara
          const [top, bottom] = [Number.parseFloat(paddingTop), picture.height - Number.parseFloat(paddingBottom)];
          const { data, width } = context.getImageData(0, top, picture.width, bottom - top);
          let [from, to] = [width, 0];
          for (let index = 0; index < data.length; index += 4) {
            if (Math.min(data[index] ?? 0, data[index + 1] ?? 0, data[index + 2] ?? 0) < 128) continue;
            from = Math.min(from, (index / 4) % width);
            to = Math.max(to, ((index / 4) % width) + 1);
          }
          return Math.max(
            Math.abs(from - Number.parseFloat(paddingLeft)),
            Math.abs(width - Number.parseFloat(paddingRight) - to),
          );
        }, image);
      };
      // Due pixel: `FitText` lascia mezzo pixel di carattere, per non rimisurare all'infinito
      await expect.poll(gap, { message: `a ${width} px` }).toBeLessThanOrEqual(2);
      // Al più la colonna del sito, `max-w-5xl` (1024 px) senza i 24 px di margine per lato
      const { left, right } = await column(page);
      expect(right - left, `a ${width} px`).toBeLessThanOrEqual(976);
    }
  });
});

test.describe("un piede più alto dello schermo", () => {
  test.use({ viewport: { width: 390, height: 500 } });

  test("sta fermo in cima finché la pagina lo copre, poi scorre", async ({ page }) => {
    await page.goto("/privacy-policy/");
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

test("Note legali, Privacy e Cookie Policy non hanno la barra di quanto si è letto (scelta dell'utente)", async ({ page }) => {
  for (const path of ["/note-legali/", "/privacy-policy/", "/cookie-policy/"]) {
    await page.goto(path);
    await ready(page);
    await expect(page.locator("[data-progress]"), path).toHaveCount(0);
  }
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

test.describe("Contatti", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/contatti/");
    await ready(page);
  });

  test("i recapiti e la sede restano fermi nella loro corsia mentre i moduli scorrono", async ({ page }) => {
    const lane = page.getByRole("heading", { name: "Recapiti" });
    const top = () => lane.evaluate((element) => Math.round(element.getBoundingClientRect().top));
    await lane.evaluate((element) => scrollTo({ top: scrollY + element.getBoundingClientRect().top, behavior: "instant" }));
    const still = await top();
    await page.evaluate(() => scrollBy({ top: 300, behavior: "instant" }));
    expect(await top()).toBe(still);
    await expect(lane).toBeInViewport();
    await expect(page.getByRole("heading", { name: "La sede" })).toBeInViewport();
    await expect(page.getByText("Via Roma 1, Milano, al secondo piano")).toBeInViewport();
    // Gli orari dell'anagrafica, coi giorni di fila insieme
    await expect(page.getByRole("heading", { name: "Orari" })).toBeInViewport();
    const hours = page.getByRole("heading", { name: "Orari" }).locator("..");
    await expect(hours.getByRole("term")).toHaveText(["Lun–ven"]);
    await expect(hours.getByRole("definition")).toHaveText(["09:00–18:00"]);
    // La foto è una sola, in cima
    await expect(page.getByRole("img", { name: "L'ingresso della sede" })).toHaveCount(1);
  });

  test("le domande frequenti si aprono una alla volta", async ({ page }) => {
    const faq = page.locator("section").filter({ has: page.getByRole("heading", { name: "Domande frequenti" }) });
    const answer = (text: string) => faq.getByText(text);
    await expect(answer("Niente: è il modo")).toBeHidden();
    await faq.getByText("Quanto costa un primo incontro?").click();
    await expect(answer("Niente: è il modo")).toBeVisible();
    await faq.getByText("In quanto tempo arriva un preventivo?").click();
    await expect(answer("Entro due giorni lavorativi")).toBeVisible();
    await expect(answer("Niente: è il modo")).toBeHidden();
  });

  test("una risposta che si chiude risale prima di sparire, anche in Safari; cliccata mentre risale, torna giù", async ({
    page,
  }) => {
    const faq = page.locator("section").filter({ has: page.getByRole("heading", { name: "Domande frequenti" }) });
    const question = (text: string) => faq.locator("details").filter({ hasText: text });
    const first = question("Quanto costa un primo incontro?");
    await first.locator("summary").click();
    await expect(first).toHaveAttribute("open");
    // Aprendone un'altra, la prima resta sullo schermo mentre risale, poi si chiude
    await question("In quanto tempo arriva un preventivo?").locator("summary").click();
    await expect(first).toHaveAttribute("data-closing");
    await expect(first.locator("p")).toBeVisible();
    await expect(first).not.toHaveAttribute("open");
    await expect(first.locator("p")).toBeHidden();
    // Due clic di fila sulla stessa: si richiude e si riapre, e oltre la durata della transizione è ancora aperta
    const second = question("In quanto tempo arriva un preventivo?");
    await second.locator("summary").click();
    await second.locator("summary").click();
    await page.waitForTimeout(600);
    await expect(second).toHaveAttribute("open");
    await expect(second.locator("p")).toBeVisible();
  });

  test("la mappa di Google si carica solo col clic, e il focus va a lei", async ({ page }) => {
    // Google risponde con una pagina finta: il test non esce dal computer
    const google: string[] = [];
    await page.route("https://www.google.com/**", (route) => {
      google.push(route.request().url());
      return route.fulfill({ contentType: "text/html", body: "<p>Mappa</p>" });
    });
    const show = page.getByRole("button", { name: "Mostra la mappa" });
    await show.scrollIntoViewIfNeeded();
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Cookie Policy" }).first()).toHaveAttribute("href", "/cookie-policy/");
    await expect(page.getByRole("link", { name: /Apri in Google Maps/ })).toHaveAttribute(
      "href",
      "https://www.google.com/maps/search/?api=1&query=45.4642%2C9.19",
    );
    expect(google).toEqual([]);
    await show.click();
    const map = page.locator('iframe[title="La sede su Google Maps"]');
    await expect(map).toBeFocused();
    await expect(map).toHaveAttribute("src", /^https:\/\/www\.google\.com\/maps\?q=45\.4642%2C9\.19&.*hl=it/);
    await expect.poll(() => google.length).toBeGreaterThan(0);
  });

  test("la foto in cima, uscendo dallo schermo, scende più piano della pagina", async ({ page }) => {
    const frame = contactPhoto(page).locator("..");
    expect(await shift(contactPhoto(page))).toBe(0);
    await frame.evaluate((element) => {
      const box = element.getBoundingClientRect();
      scrollTo({ top: scrollY + box.top + box.height / 2, behavior: "instant" });
    });
    const height = (await frame.boundingBox())?.height ?? 0;
    await expect.poll(() => shift(contactPhoto(page))).toBeCloseTo(height * 0.075, -1);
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
    await page.goto("/privacy-policy/");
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
    // Anche la foto in cima a Contatti
    await page.goto("/contatti/");
    await ready(page);
    await contactPhoto(page).locator("..").evaluate((element) => scrollTo({ top: scrollY + element.getBoundingClientRect().bottom, behavior: "instant" }));
    expect(await shift(contactPhoto(page))).toBe(0);
  });
});

test.describe("senza JavaScript", () => {
  test.use(withoutJavaScript);

  test("il piede e le pagine si leggono, fermi", async ({ page }) => {
    await page.goto("/privacy-policy/");
    await expect(invite(page)).toHaveAttribute("href", "/contatti/");
    for (const name of ["info@demo.example", "+39 02 0000000", "Facebook", "Instagram", "WhatsApp", "Privacy Policy"]) {
      await expect(footer(page).getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(footer(page).getByText("Demo", { exact: true })).toBeVisible();
    await expect(page.locator("[data-progress]")).toBeHidden();
    await page.goto("/blog/nuova-sede/");
    expect(await shift(parallax(page))).toBe(0);
    await page.goto("/contatti/");
    expect(await shift(contactPhoto(page))).toBe(0);
    await expect(page.getByRole("img", { name: "L'ingresso della sede" })).toBeVisible();
    // Le domande si aprono da sé; la mappa non si chiede, ma il link a Google Maps resta
    await page.getByText("Quanto costa un primo incontro?").click();
    await expect(page.getByText("Niente: è il modo")).toBeVisible();
    await expect(page.getByRole("button", { name: "Mostra la mappa" })).toBeHidden();
    await expect(page.getByRole("link", { name: /Apri in Google Maps/ })).toBeVisible();
  });
});

test("niente allarga le pagine, da 320 a 1920 px", async ({ page }) => {
  // `widest` ridisegna la pagina a ogni mezzo schermo, per quattro larghezze: senza GPU, come in CI, oltre i 30 s
  test.slow();
  for (const path of ["/blog/", "/blog/nuova-sede/", "/contatti/", "/privacy-policy/"]) {
    await page.goto(path);
    await ready(page);
    for (const width of [320, 768, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await widest(page), `${path} a ${width} px`).toBe(0);
    }
  }
});
