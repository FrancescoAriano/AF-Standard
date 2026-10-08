import { expect, type Page, test } from "@playwright/test";

// Il movimento (D11, D12): il velo fra le pagine, il cursore, le entrate, la galleria; fermo con «riduci movimento» e
// leggibile senza JavaScript

/**
 * Registra in `window.veil` cosa succede col velo: se la tenda copriva tutto lo schermo quando l'indirizzo è cambiato
 * (`history.pushState` del router), e quante volte è partito (`data-transition` su `<html>`)
 */
async function watchVeil(page: Page) {
  await page.addInitScript(() => {
    const covered: boolean[] = [];
    const veil = { covered, started: 0 };
    Reflect.set(window, "veil", veil);
    const push = history.pushState.bind(history);
    history.pushState = (data: unknown, unused: string, url?: string | URL | null) => {
      const curtain = [...document.querySelectorAll("[data-curtain]")].find((element) => element.checkVisibility());
      const corners = [
        [1, 1],
        [innerWidth - 2, 1],
        [innerWidth / 2, innerHeight / 2],
        [1, innerHeight - 2],
        [innerWidth - 2, innerHeight - 2],
      ];
      veil.covered.push(Boolean(curtain) && corners.every(([x, y]) => document.elementFromPoint(x, y) === curtain));
      push(data, unused, url);
    };
    // Sul documento: lo script parte prima che `<html>` ci sia
    new MutationObserver((records) => {
      for (const { oldValue } of records) {
        if (oldValue === null && document.documentElement.dataset.transition === "leaving") veil.started++;
      }
    }).observe(document, { subtree: true, attributeFilter: ["data-transition"], attributeOldValue: true });
  });
}

/**
 * Il JavaScript del layout è partito: Lenis ha messo la sua classe a `<html>`, e prima di lui il velo ascolta i link.
 * Un clic che arriva prima carica la pagina per intero, senza velo né cursore
 */
async function ready(page: Page) {
  await expect(page.locator("html")).toHaveClass(/\blenis\b/);
}

async function veil(page: Page): Promise<{ covered: boolean[]; started: number }> {
  return page.evaluate(() => Reflect.get(window, "veil"));
}

/** Il velo è finito: la tenda non c'è più e `<html>` non ha `data-transition` */
async function uncovered(page: Page) {
  await expect(page.locator("html")).not.toHaveAttribute("data-transition");
  await expect(page.locator("[data-curtain]").filter({ visible: true })).toHaveCount(0);
}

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

  test("si aggancia a un elemento con `stick`, e prende il tono della sezione", async ({ page }) => {
    await page.goto("/privacy/");
    await ready(page);
    // Una sezione d'accento col tono `page`, e dentro un elemento tondo da 48 px, col centro in (350, 300)
    await page.evaluate(() => {
      const section = document.createElement("section");
      section.dataset.cursorColor = "page";
      section.style.cssText = "position:fixed;inset:200px auto auto 200px;width:300px;height:200px;background:var(--accent)";
      const stick = document.createElement("a");
      stick.href = "#";
      stick.dataset.cursor = "stick";
      stick.style.cssText = "position:absolute;inset:76px auto auto 126px;width:48px;height:48px;border-radius:50%";
      section.append(stick);
      document.body.append(section);
    });
    const stick = page.locator("[data-cursor=stick]");
    // Sull'elemento, a destra del suo centro
    await page.mouse.move(340, 300, { steps: 5 });
    await page.mouse.move(365, 300, { steps: 5 });
    // Il punto è grande quanto l'elemento, e l'elemento va verso la freccia
    await expect.poll(async () => (await dot(page).boundingBox())?.height ?? 0).toBeGreaterThan(40);
    const shift = () => stick.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).e);
    await expect.poll(shift).toBeGreaterThan(0);
    // Il tono `page` ha il colore della pagina, sullo sfondo d'accento
    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await expect(dot(page)).toHaveCSS("background-color", background);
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
    await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));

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
});

/** Le animazioni degli elementi che si vedono */
async function moving(page: Page) {
  return page.evaluate(() =>
    document
      .getAnimations()
      .flatMap((animation) =>
        animation.effect instanceof KeyframeEffect && animation.effect.target?.checkVisibility()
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
  test.use({ javaScriptEnabled: false });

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
  });
});
