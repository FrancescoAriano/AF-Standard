import { expect, type Page, test } from "@playwright/test";

import { ready, settled, tab, uncovered, veil, watchVeil, withoutJavaScript } from "./helpers";

// Il movimento (D11, D12): il velo fra le pagine, il cursore, le entrate, la galleria; fermo con «riduci movimento» e
// leggibile senza JavaScript

test.describe("il velo", () => {
  test("copre lo schermo prima che l'indirizzo cambi, poi scopre la pagina nuova", async ({ page }) => {
    await watchVeil(page);
    await page.goto("/");
    await ready(page);
    const menu = page.getByRole("navigation", { name: "Menu principale" });

    await menu.getByRole("link", { name: "Blog" }).click();
    await expect(page).toHaveURL("/blog/");
    await uncovered(page);
    await menu.getByRole("link", { name: "Contatti" }).click();
    await expect(page).toHaveURL("/contatti/");
    await uncovered(page);
    // Il blog torna da Activity, che lo teneva nascosto
    await menu.getByRole("link", { name: "Blog" }).click();
    await expect(page).toHaveURL("/blog/");
    await uncovered(page);
    await expect(page.getByRole("heading", { level: 1, name: "Articoli" })).toBeInViewport();
    expect(await veil(page)).toEqual({ covered: [true, true, true], started: 3 });
  });

  test("la tenda scende dall'alto a coprire lo schermo", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    // La cima della tenda a ogni fotogramma, finché copre
    const tops = page.evaluate(
      () =>
        new Promise<number[]>((resolve) => {
          const tops: number[] = [];
          requestAnimationFrame(function sample() {
            const stage = document.documentElement.dataset.transition;
            if (stage === "entering") return resolve(tops);
            const curtain = [...document.querySelectorAll("[data-curtain]")].find((element) => element.checkVisibility());
            if (stage === "leaving" && curtain) tops.push(curtain.getBoundingClientRect().top);
            requestAnimationFrame(sample);
          });
        }),
    );
    await page.getByRole("navigation", { name: "Menu principale" }).getByRole("link", { name: "Blog" }).click();
    const covering = await tops;
    const height = page.viewportSize()?.height ?? 0;
    // Compare sopra lo schermo, non già nera, e passa da metà strada
    expect(covering[0]).toBeLessThan(-height / 2);
    expect(covering.some((top) => top > -height / 2 && top < 0)).toBe(true);
  });

  test("copre anche il passaggio a un'altra lingua, e ritorno", async ({ page }) => {
    await watchVeil(page);
    await page.goto("/contatti/");
    await ready(page);
    await page.getByRole("navigation", { name: "Altre lingue" }).getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL("/en/contact/");
    await uncovered(page);
    await page.getByRole("navigation", { name: "Other languages" }).getByRole("link", { name: "Italiano" }).click();
    await expect(page).toHaveURL("/contatti/");
    await uncovered(page);
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    expect(await veil(page)).toEqual({ covered: [true, true], started: 2 });
  });

  /*
   * Con la barra di scorrimento vera, in un browser suo: Playwright la nasconde a Chromium (`--hide-scrollbars`), che ne
   * tiene lo spazio ma misura `vw` come se non ci fosse. La barra classica, di 15 px, ce l'ha solo Chromium: Firefox e
   * WebKit, nei test, la sovrappongono, larga 0. Sotto `xl`, dove la barra non è il righello
   */
  test("niente si sposta né cambia misura quando il velo parte e quando finisce: la barra resta", async ({
    playwright,
    browserName,
    baseURL,
  }) => {
    const browser = await playwright[browserName].launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
    try {
      const page = await browser.newPage({ baseURL, viewport: { width: 1200, height: 720 } });
      await page.goto("/privacy-policy/");
      await ready(page);
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      // A ogni passo del velo, e prima: il bordo destro dell'ultima voce della testata, e la larghezza della pagina
      const steps = page.evaluate(
        () =>
          new Promise<string[]>((resolve) => {
            const seen: string[] = [];
            const measure = () => {
              const link = [...document.querySelectorAll("header nav a")].at(-1)?.getBoundingClientRect().right ?? 0;
              seen.push(`voce ${link.toFixed(1)}, pagina ${document.documentElement.getBoundingClientRect().width}`);
            };
            // Due fotogrammi dopo il passo: il browser ha tolto o rimesso la barra, e ricalcolato i `vw`
            const later = (then: () => void) => requestAnimationFrame(() => requestAnimationFrame(then));
            measure();
            new MutationObserver(() => {
              const done = !document.documentElement.dataset.transition;
              later(() => {
                measure();
                if (done) resolve(seen);
              });
            }).observe(document.documentElement, { attributeFilter: ["data-transition"] });
          }),
      );
      await page.getByRole("contentinfo").getByRole("link", { name: "Cookie Policy" }).click();
      const seen = await steps;
      expect(new Set(seen).size, seen.join(" → ")).toBe(1);
      await uncovered(page);
    } finally {
      await browser.close();
    }
  });

  test("indietro e avanti del browser cambiano la pagina senza velo", async ({ page }) => {
    await watchVeil(page);
    await page.goto("/");
    await ready(page);
    await page.getByRole("navigation", { name: "Menu principale" }).getByRole("link", { name: "Blog" }).click();
    await expect(page).toHaveURL("/blog/");
    await uncovered(page);
    await page.goBack();
    await expect(page).toHaveURL("/");
    await page.goForward();
    await expect(page).toHaveURL("/blog/");
    expect((await veil(page)).started).toBe(1);
  });

  test("le entrate della pagina nuova aspettano che la tenda inizi a scoprirla", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    // Quando la tenda comincia a scoprire, il titolo della pagina nuova non è ancora salito
    const waited = page.evaluate(
      () =>
        new Promise<boolean>((resolve) => {
          new MutationObserver(() => {
            if (document.documentElement.dataset.transition !== "entering") return;
            const word = [...document.querySelectorAll("h1 span span")].find((element) => element.checkVisibility());
            resolve((word?.getAnimations()[0]?.currentTime ?? Infinity) === 0);
          }).observe(document.documentElement, { attributeFilter: ["data-transition"] });
        }),
    );
    await page.getByRole("navigation", { name: "Menu principale" }).getByRole("link", { name: "Blog" }).click();
    expect(await waited).toBe(true);
  });
});

test("il titolo in cima si vede senza aspettare JavaScript", async ({ page }) => {
  // Il JavaScript della pagina non arriva mai: niente idratazione
  await page.route(/\/_next\/static\/chunks\/.+\.js$/, () => {});
  await page.goto("/blog/", { waitUntil: "domcontentloaded" });
  const title = page.getByRole("heading", { level: 1, name: "Articoli" });
  await expect(title.getByText("Articoli")).toBeInViewport({ ratio: 1 });
});

test.describe("il cursore", () => {
  const dot = (page: Page) => page.locator("[data-cursor-dot]").filter({ visible: true });

  test("segue la freccia, dice «Apri» sopra una scheda e sparisce sopra un bottone", async ({ page }) => {
    await page.goto("/blog/");
    await ready(page);
    await page.mouse.move(10, 10);
    await expect(dot(page)).toHaveCount(1);
    await expect(dot(page)).toHaveText("");

    await page.getByRole("main").getByRole("link", { name: /^Come lavoriamo/ }).hover();
    await expect(dot(page)).toHaveText("Apri");

    // Sopra il bottone il punto si fa piccolo fino a sparire, e il colore riempie il bottone
    const button = page.getByRole("button", { name: "Mostra altri" });
    await button.hover();
    await expect(dot(page)).toHaveCount(0);
    // Il raggio del cerchio d'accento che copre il bottone
    const fill = button.locator("[aria-hidden=true]");
    const radius = () => fill.evaluate((element) => parseFloat(getComputedStyle(element).clipPath.slice(7)));
    await expect.poll(radius).toBeGreaterThan(20);
  });

  test("i social del piede vanno incontro alla freccia e si riempiono, e lasciati tornano al loro posto", async ({
    page,
  }) => {
    await page.goto("/privacy-policy/");
    await ready(page);
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    const social = page.getByRole("contentinfo").getByRole("link", { name: "Instagram" });
    const box = await social.boundingBox();
    const [x, y] = [(box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + (box?.height ?? 0) / 2];
    const shift = async () => ((await social.boundingBox())?.x ?? 0) - (box?.x ?? 0);
    // Sul suo centro, e poi a destra: il social segue la freccia (`Magnet`)
    await page.mouse.move(x, y);
    await page.mouse.move(x + 15, y, { steps: 5 });
    await expect.poll(shift).toBeGreaterThan(2);
    // È un bottone come gli altri: il punto del cursore sparisce e il colore lo riempie
    await expect(dot(page)).toHaveCount(0);
    const fill = social.locator(":scope > [aria-hidden=true]");
    await expect.poll(() => fill.evaluate((element) => getComputedStyle(element).clipPath)).toBe("circle(150%)");

    // Su un altro link torna al suo posto, e il punto ricompare
    await page.getByRole("contentinfo").getByRole("link", { name: "Privacy Policy" }).hover();
    await expect.poll(async () => Math.abs(await shift())).toBeLessThan(0.5);
    await expect(dot(page)).toHaveCount(1);
  });

  test("sul fondo d'accento della visione ha il colore della pagina", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    const accent = page.locator("section").filter({ hasText: "La nostra visione" }).locator("[data-cursor-color=page]");
    await accent.evaluate((element) => scrollTo({ top: scrollY + element.getBoundingClientRect().top, behavior: "instant" }));
    await page.mouse.move(20, 300, { steps: 5 });
    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await expect(dot(page)).toHaveCSS("background-color", background);
  });

  test("sui bottoni che cambiano solo col mouse resta, col colore della pagina", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    // Il bottone di WhatsApp, d'accento, e i due dell'invito, che l'accento riempie
    const invite = page.locator("section").filter({ has: page.getByRole("heading", { name: "Lavoriamo insieme?" }) });
    for (const button of [
      page.getByRole("link", { name: /^Scrivici su WhatsApp/ }),
      invite.getByRole("link", { name: "Scrivici" }),
      invite.getByRole("link", { name: "Leggi il blog" }),
    ]) {
      await button.hover();
      await expect(dot(page)).toHaveCount(1);
      await expect(dot(page)).toHaveCSS("background-color", background);
    }
  });

  test.describe("con «riduci movimento»", () => {
    test.use({ reducedMotion: "reduce" });

    test("non c'è", async ({ page }) => {
      await page.goto("/blog/");
      await ready(page);
      await page.mouse.move(10, 10);
      await page.getByRole("main").getByRole("link", { name: /^Come lavoriamo/ }).hover();
      await expect(dot(page)).toHaveCount(0);
    });
  });
});

test.describe("il righello", () => {
  test("sta al posto della barra: porta dove si clicca e si trascina", async ({ page }) => {
    // Una pagina che non cambia altezza dopo l'idratazione, come fa la Home quando misura le sue scene
    await page.goto("/privacy-policy/");
    await ready(page);
    const viewport = page.viewportSize() ?? { width: 0, height: 0 };
    const x = viewport.width - 20;
    const progress = () => page.evaluate(() => scrollY / (document.documentElement.scrollHeight - innerHeight));
    await expect(page.locator("[data-ruler-title]", { hasText: "Titolare del trattamento" })).toHaveCount(1);
    // Un clic a metà schermo porta a metà pagina
    await page.mouse.click(x, viewport.height / 2);
    await expect.poll(progress).toBeCloseTo(0.5, 1);
    // L'indicatore sta sullo schermo alto quanto la pagina è letta: la distanza, nello stesso istante
    const offset = () =>
      page.evaluate(() => {
        const indicator = document.querySelector("[data-ruler-indicator]");
        const progress = scrollY / (document.documentElement.scrollHeight - innerHeight);
        return Math.abs((indicator?.getBoundingClientRect().top ?? -1000) - progress * innerHeight);
      });
    await expect.poll(offset).toBeLessThan(2);
    // Trascinando, la pagina segue la freccia
    await page.mouse.move(x, viewport.height * 0.1);
    await page.mouse.down();
    await page.mouse.move(x, viewport.height * 0.8, { steps: 10 });
    await page.mouse.up();
    await expect.poll(progress).toBeCloseTo(0.8, 1);
  });

  test("un titolo sta sul nastro, poi in alto, e col mouse sopra accanto alla panoramica", async ({ page }) => {
    await page.goto("/privacy-policy/");
    await ready(page);
    const viewport = page.viewportSize() ?? { width: 0, height: 0 };
    // Il primo titolo, che all'apertura è già sul nastro: gli altri aspettano nella fila in fondo
    const heading = page.getByRole("heading", { name: "Riepilogo" });
    const letters = page.locator("[data-ruler-title]", { hasText: "Riepilogo" }).locator("span");
    // Il centro della prima lettera e dell'ultima
    const ends = () =>
      letters.evaluateAll((spans) =>
        [spans.at(0), spans.at(-1)].map((span) => {
          const box = span?.getBoundingClientRect() ?? new DOMRect();
          return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        }),
      );
    // Con la sua sezione a metà schermo è sul nastro, in verticale, da leggere dal basso; più giù è ancora in viaggio
    // dalla fila in fondo
    await heading.evaluate((element) =>
      scrollTo({ top: scrollY + element.getBoundingClientRect().top - innerHeight / 2, behavior: "instant" }),
    );
    await expect
      .poll(async () => {
        const [first, last] = await ends();
        return (
          (first?.x ?? 0) > viewport.width - 56 &&
          Math.abs((first?.x ?? 0) - (last?.x ?? 100)) < 1 &&
          (last?.y ?? 0) < (first?.y ?? 0)
        );
      })
      .toBe(true);
    // Quando il titolo nella pagina arriva in cima, è in riga in alto
    await heading.evaluate((element) =>
      scrollTo({ top: scrollY + element.getBoundingClientRect().top, behavior: "instant" }),
    );
    await expect
      .poll(async () => {
        const [first, last] = await ends();
        return Math.abs((first?.y ?? 0) - (last?.y ?? 100)) < 1 && (first?.x ?? 0) < (last?.x ?? 0);
      })
      .toBe(true);
    expect((await ends())[0]?.y).toBeLessThan(viewport.height / 3);
    // Col mouse sopra la panoramica, accanto a dove sta la sua sezione nella pagina intera; uscendo sparisce
    const overview = page.locator("[data-ruler-overview]");
    await expect(overview).toHaveCSS("opacity", "0");
    await page.mouse.move(viewport.width - 20, viewport.height / 2);
    await expect(overview).toHaveCSS("opacity", "1");
    const expected = await heading.evaluate(
      (element) =>
        ((element.getBoundingClientRect().top + scrollY) / document.documentElement.scrollHeight) * innerHeight,
    );
    await expect.poll(async () => Math.abs(((await ends())[0]?.y ?? 0) - expected)).toBeLessThan(2);
    // Al bordo sinistro: un titolo lungo della panoramica, come quello degli annunci, passa la metà dello schermo
    await page.mouse.move(20, viewport.height / 2);
    await expect(overview).toHaveCSS("opacity", "0");
  });

  test("un clic su un titolo, anche nella panoramica, porta dove il titolo è aperto in alto", async ({ page }) => {
    await page.goto("/privacy-policy/");
    await ready(page);
    const start = await passage(page);
    const viewport = page.viewportSize() ?? { width: 0, height: 0 };
    const overview = page.locator("[data-ruler-overview]");
    const letter = page.locator("[data-ruler-title]", { hasText: "Titolare del trattamento" }).locator("span").first();
    // Dal nastro la freccia passa al titolo accanto, che sta fuori dal nastro, e la panoramica resta
    await page.mouse.move(viewport.width - 20, viewport.height / 2);
    await expect(letter).toHaveCSS("opacity", "1");
    const box = await letter.boundingBox();
    const [x, y] = [(box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + (box?.height ?? 0) / 2];
    expect(x).toBeLessThan(viewport.width - 56);
    await page.mouse.move(x, y, { steps: 10 });
    await page.mouse.click(x, y);
    await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(start + 200);
    await expect(overview).toHaveCSS("opacity", "1");
  });

  test("nella panoramica la freccia va da un titolo all'altro, e lasciata la loro fascia si chiude", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    const viewport = page.viewportSize() ?? { width: 0, height: 0 };
    const overview = page.locator("[data-ruler-overview]");
    const titles = page.locator("[data-ruler-title]");
    const first = titles.first().locator("span").first();
    await page.mouse.move(viewport.width - 20, viewport.height / 2);
    await expect(first).toHaveCSS("opacity", "1");
    const [from, to] = [await first.boundingBox(), await titles.last().locator("span").first().boundingBox()];
    const x = (from?.x ?? 0) + (from?.width ?? 0) / 2;
    await page.mouse.move(x, (from?.y ?? 0) + (from?.height ?? 0) / 2, { steps: 10 });
    // Dritta in giù, anche nel vuoto fra i titoli, fino all'altezza dell'ultimo
    await page.mouse.move(x, (to?.y ?? 0) + (to?.height ?? 0) / 2, { steps: 20 });
    await expect(page.locator("[data-hovering]")).toHaveCount(1);
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    await expect(overview).toHaveCSS("opacity", "0");
  });
});

/**
 * Dove comincia il passaggio di «Titolare del trattamento» dal nastro al posto in alto, come in `scroll-ruler.tsx`: quando il
 * titolo passa il 35% dello schermo, o prima se la pagina finisce; dura 200 px. Prima aspetta che il righello abbia
 * messo il titolo sul nastro, e quindi che ascolti la rotella
 */
async function passage(page: Page) {
  const letter = page.locator("[data-ruler-title]", { hasText: "Titolare del trattamento" }).locator("span").first();
  await expect(letter).toHaveCSS("opacity", "0.5");
  return page.getByRole("heading", { name: "Titolare del trattamento" }).evaluate((element) => {
    let top = 0;
    for (let node: Element | null = element; node instanceof HTMLElement; node = node.offsetParent) top += node.offsetTop;
    return Math.round(Math.min(top - innerHeight * 0.35, document.documentElement.scrollHeight - innerHeight - 200));
  });
}

test.describe("il righello su un telefono", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test.skip(({ browserName }) => browserName === "firefox", "Firefox non emula un puntatore grossolano");

  test("non c'è, e i suoi file non si scaricano", async ({ page }) => {
    const scripts: Promise<string>[] = [];
    page.on("response", (response) => {
      // Uno script che arriva mentre la pagina si chiude non si legge più, e vale vuoto
      if (response.url().endsWith(".js")) scripts.push(response.text().catch(() => ""));
    });
    await page.goto("/privacy-policy/");
    await ready(page);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("[data-scroll-ruler]")).toHaveCount(0);
    const code = await Promise.all(scripts);
    expect(code.length).toBeGreaterThan(0);
    expect(code.some((source) => source.includes("data-ruler-title"))).toBe(false);
  });
});

test.describe("il righello, fermi a metà del passaggio di un titolo", () => {
  test("la pagina va al capo più vicino", async ({ page }) => {
    await page.goto("/privacy-policy/");
    await ready(page);
    const start = await passage(page);
    const scrolled = () => page.evaluate(() => Math.round(scrollY));
    await page.mouse.move(600, 400);
    // Poco dopo l'inizio torna indietro, oltre la metà va avanti
    await page.mouse.wheel(0, start + 60);
    await expect.poll(scrolled).toBe(start);
    await page.mouse.wheel(0, 120);
    await expect.poll(scrolled).toBe(start + 200);
  });

  test.describe("con «riduci movimento»", () => {
    test.use({ reducedMotion: "reduce" });

    test("la pagina resta dov'è", async ({ page }) => {
      await page.goto("/privacy-policy/");
      await ready(page);
      const start = await passage(page);
      await page.mouse.move(600, 400);
      await page.mouse.wheel(0, start + 60);
      await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(start + 60);
      await page.waitForTimeout(1000);
      expect(await page.evaluate(() => Math.round(scrollY))).toBe(start + 60);
    });
  });
});

test.describe("col tocco", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test.skip(({ browserName }) => browserName === "firefox", "Firefox non emula un puntatore grossolano");

  test("il cursore non c'è", async ({ page }) => {
    await page.goto("/blog/");
    await ready(page);
    await page.getByRole("main").getByRole("link", { name: /^Come lavoriamo/ }).tap();
    await expect(page.locator("[data-cursor-dot]").filter({ visible: true })).toHaveCount(0);
  });
});

test.describe("le entrate", () => {
  test("un blocco sotto lo schermo aspetta di arrivarci", async ({ page }) => {
    await page.goto("/blog/");
    await ready(page);
    // L'ultima scheda delle 12 sta sotto lo schermo
    const last = page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading") }).nth(11);
    await expect(last.locator("div").first()).toHaveCSS("opacity", "0");
    await last.scrollIntoViewIfNeeded();
    await expect(last.locator("div").first()).toHaveCSS("opacity", "1");
  });

  test("un blocco sale ogni volta che arriva dal basso", async ({ page }) => {
    await page.goto("/blog/");
    await ready(page);
    const block = page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading") }).nth(11);
    const reveal = block.locator("div").first();
    await expect(reveal).toHaveAttribute("data-waiting");
    await block.scrollIntoViewIfNeeded();
    await expect(reveal).not.toHaveAttribute("data-waiting");
    // Tornato sotto lo schermo aspetta di nuovo, e riarrivando sale da capo; sopra lo schermo, invece, resta
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await expect(reveal).toHaveAttribute("data-waiting");
    await block.scrollIntoViewIfNeeded();
    await expect(reveal).not.toHaveAttribute("data-waiting");
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await expect(reveal).not.toHaveAttribute("data-waiting");
  });

  test("un blocco che aspetta entra quando la tastiera porta il focus dentro di lui", async ({ page, browserName }) => {
    await page.goto("/blog/nuova-sede/");
    await ready(page);
    // La prima scheda dei correlati, sotto lo schermo, nel suo blocco che aspetta
    const card = page.getByRole("link", { name: /^Come lavoriamo/ });
    const block = card.locator("xpath=..");
    await expect(block).toHaveCSS("opacity", "0");
    // Col Tab Firefox porta il link solo fino al bordo dello schermo, sotto il decimo che fa entrare il blocco
    for (let i = 0; i < 60 && !(await card.evaluate((link) => link === document.activeElement)); i++) {
      await page.keyboard.press(tab(browserName));
    }
    await expect(card).toBeFocused();
    await expect(block).toHaveCSS("opacity", "1");
  });

});

test.describe("la galleria", () => {
  test("scorre coi bottoni e con le frecce della tastiera", async ({ page }) => {
    await page.goto("/blog/nuova-sede/");
    await ready(page);
    // Le immagini come le presenta Swiper ai lettori di schermo: un gruppo per immagine, «1 / 3»
    const images = [1, 2, 3].map((index) => page.getByRole("group", { name: `${index} / 3` }).getByRole("img"));
    // L'immagine mostrata sta dove sta la prima all'inizio: lo scorrimento della pagina non conta
    const left = async (index: number) => Math.round((await images[index].boundingBox())?.x ?? NaN);
    const start = await left(0);
    const shown = (index: number) => expect.poll(() => left(index), { message: `immagine ${index + 1}` }).toBe(start);
    // La galleria sullo schermo, a entrata finita: mentre sale, il bottone si sposta fra la pressione e il rilascio
    await images[0].scrollIntoViewIfNeeded();
    await settled(page);

    await page.getByRole("button", { name: "Immagine successiva" }).click();
    await shown(1);
    // Le frecce valgono quando la galleria è sullo schermo
    await images[1].scrollIntoViewIfNeeded();
    await page.keyboard.press("ArrowRight");
    await shown(2);
    // All'ultima immagine il bottone si spegne
    await expect(page.getByRole("button", { name: "Immagine successiva" })).toBeDisabled();
    await page.getByRole("button", { name: "Immagine precedente" }).click();
    await shown(1);
  });

  test("una foto si apre a tutto schermo, e chiudendo la galleria è sull'ultima vista", async ({ page }) => {
    await page.goto("/blog/nuova-sede/");
    await ready(page);
    const first = page.getByRole("link", { name: "Ingrandisci: L'ufficio di Demo a Milano" });
    await first.scrollIntoViewIfNeeded();
    await settled(page);
    await first.click();
    const lightbox = page.getByRole("dialog", { name: "Le foto a tutto schermo" });
    await expect(lightbox.getByText("Foto 1 di 3")).toBeVisible();
    await expect(lightbox.getByRole("button", { name: "Chiudi" })).toBeFocused();
    await expect(lightbox.getByRole("img", { name: "L'ufficio di Demo a Milano" })).toBeVisible();
    // Le frecce, della tastiera e dei bottoni, girano in tondo
    await page.keyboard.press("ArrowRight");
    await expect(lightbox.getByText("Foto 2 di 3")).toBeVisible();
    await lightbox.getByRole("button", { name: "Immagine precedente" }).click();
    await lightbox.getByRole("button", { name: "Immagine precedente" }).click();
    await expect(lightbox.getByText("Foto 3 di 3")).toBeVisible();
    // Esc la chiude, e il focus va all'ultima foto vista, dove ora sta la galleria
    await page.keyboard.press("Escape");
    await expect(lightbox).toBeHidden();
    await expect(page.getByRole("link", { name: "Ingrandisci: Luce su una parete" })).toBeFocused();
    await expect(page.getByRole("group", { name: "3 / 3" })).toHaveClass(/swiper-slide-active/);
  });

});

/**
 * Le animazioni degli elementi che si vedono, tranne la sfumatura delle righe che scorrono di lato (`scroll-fade-x`):
 * segue lo scroll di chi legge e non muove niente
 */
async function moving(page: Page) {
  return page.evaluate(() =>
    document
      .getAnimations()
      .flatMap((animation) =>
        animation.effect instanceof KeyframeEffect &&
        animation.effect.target?.checkVisibility() &&
        !(animation instanceof CSSAnimation && animation.animationName === "scroll-fade-x")
          ? [animation.effect.target.outerHTML.slice(0, 80)]
          : [],
      ),
  );
}

test.describe("con «riduci movimento»", () => {
  test.use({ reducedMotion: "reduce" });

  test("niente si muove, e la pagina cambia senza velo", async ({ page }) => {
    await watchVeil(page);
    await page.goto("/blog/nuova-sede/");
    await ready(page);
    expect(await moving(page)).toEqual([]);

    await page.getByRole("navigation", { name: "Menu principale" }).getByRole("link", { name: "Blog" }).click();
    await expect(page).toHaveURL("/blog/");
    await expect(page.getByRole("heading", { level: 1, name: "Articoli" })).toBeVisible();
    expect(await moving(page)).toEqual([]);
    expect((await veil(page)).started).toBe(0);
  });
});

test.describe("senza JavaScript", () => {
  test.use(withoutJavaScript);

  test("le schede si leggono tutte", async ({ page }) => {
    await page.goto("/blog/");
    const cards = page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading") });
    await expect(cards).toHaveCount(12);
    await expect(cards.nth(11).locator("div").first()).toHaveCSS("opacity", "1");
  });

  test("la galleria scorre da sé, senza bottoni", async ({ page }) => {
    await page.goto("/blog/nuova-sede/");
    await expect(page.getByRole("img", { name: "Luce su una parete" })).toBeAttached();
    await expect(page.locator(".swiper")).toHaveCSS("overflow-x", "auto");
    await expect(page.getByRole("button", { name: "Immagine successiva" })).toBeHidden();
    // Una foto porta al suo file, invece della lightbox
    await expect(page.getByRole("link", { name: "Ingrandisci: L'ufficio di Demo a Milano" })).toHaveAttribute(
      "href",
      "https://picsum.photos/seed/demo-ufficio/1600/1067",
    );
  });
});
