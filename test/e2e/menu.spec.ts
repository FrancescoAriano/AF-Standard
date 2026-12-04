import { expect, type Locator, type Page, test } from "@playwright/test";

import { axe, ready, tab, uncovered, withoutJavaScript } from "./helpers";

// Il menu mobile (D12), sotto `lg`: col mouse, con la tastiera e col tocco, sotto il velo e con Activity

test.use({ viewport: { width: 390, height: 844 } });

const hamburger = (page: Page) => page.getByRole("button", { name: "Apri il menu" });
const menu = (page: Page) => page.getByRole("dialog", { name: "Menu principale" });
const entries = (page: Page) => menu(page).getByRole("navigation", { name: "Menu principale" });

/** Il ritaglio del colore che riempie l'hamburger (`FillButton`): `circle(150%)` pieno, `circle(0px)` vuoto */
function fill(page: Page) {
  return hamburger(page).locator(":scope > [aria-hidden=true]");
}

/**
 * Il focus che il dialog chiuso restituisce all'hamburger: WebKit su Linux lo fa `:focus-visible` anche dopo un clic o
 * un tocco, e il bottone resta pieno come col focus della tastiera finché non lo perde. Qui lo perde
 */
async function dropVisibleFocus(page: Page) {
  if (await hamburger(page).evaluate((element) => element.matches(":focus-visible"))) await hamburger(page).blur();
}

/** Di quanti gradi è girata la riga di sopra dell'icona: 0 fra le tre righe, 45 nella croce */
function turned(button: Locator) {
  return button
    .locator("[aria-hidden=true] > span")
    .first()
    .evaluate((bar) => {
      const { a, b } = new DOMMatrix(getComputedStyle(bar).transform);
      return Math.abs(Math.round((Math.atan2(b, a) * 180) / Math.PI));
    });
}

/** Se la fascia d'accento copre il centro della voce del menu col nome dato */
function banded(page: Page, name: string) {
  return page.evaluate((name) => {
    const dialog = document.querySelector("dialog[open]");
    const band = dialog?.querySelector("nav ul[aria-hidden=true]");
    const link = [...(dialog?.querySelectorAll("nav a") ?? [])].find((element) => element.textContent?.includes(name));
    if (!band || !link) return false;
    const area = band.getBoundingClientRect();
    // `inset(alto destra basso sinistra)`, in pixel o in percentuale; destra e sinistra, uguali, il browser può
    // scriverle una volta
    const [top = 0, , bottom = 0] = [...getComputedStyle(band).clipPath.matchAll(/(-?[\d.]+)(px|%)?/g)].map(
      ([, value, unit]) => (unit === "%" ? (Number(value) * area.height) / 100 : Number(value)),
    );
    const { top: linkTop, height } = link.getBoundingClientRect();
    const middle = linkTop + height / 2;
    return middle > area.top + top && middle < area.bottom - bottom;
  }, name);
}

test("col mouse si apre, la fascia segue il punto sulle voci, e si chiude con la X", async ({ page }) => {
  await page.goto("/blog/");
  await ready(page);
  // Sotto `lg` il menu della testata non c'è: c'è l'hamburger
  await expect(page.getByRole("navigation", { name: "Menu principale" })).toBeHidden();
  await hamburger(page).click();

  await expect(menu(page)).toBeVisible();
  await expect(menu(page).getByRole("button", { name: "Chiudi il menu" })).toBeFocused();
  await expect(entries(page).getByRole("link", { name: "Blog" })).toHaveAttribute("aria-current", "page");
  // La sede, e accanto «Mappa», che porta a Google Maps dalle coordinate in una scheda nuova
  await expect(menu(page).getByText("Via Roma 1, 20121 Milano (MI)")).toBeVisible();
  await expect(menu(page).getByRole("link", { name: "Mappa" })).toHaveAttribute(
    "href",
    "https://www.google.com/maps/search/?api=1&query=45.4642%2C9.19",
  );
  await expect(menu(page).getByRole("link", { name: "Mappa" })).toHaveAttribute("target", "_blank");
  await expect(menu(page).getByRole("link", { name: "Instagram" })).toBeVisible();

  await entries(page).getByRole("link", { name: "Contatti" }).hover();
  await expect.poll(() => banded(page, "Contatti")).toBe(true);
  await entries(page).getByRole("link", { name: "Blog" }).hover();
  await expect.poll(() => banded(page, "Blog")).toBe(true);
  await expect.poll(() => banded(page, "Contatti")).toBe(false);

  await menu(page).getByRole("button", { name: "Chiudi il menu" }).click();
  await expect(menu(page)).toBeHidden();
});

test("aperto e richiuso senza muovere il mouse, il bottone resta pieno e l'icona va da tre righe a croce e ritorno", async ({
  page,
}) => {
  await page.goto("/blog/");
  await ready(page);
  const clip = () => fill(page).evaluate((element) => getComputedStyle(element).clipPath);
  const box = await hamburger(page).boundingBox();
  await page.mouse.move((box?.x ?? 0) + 30, (box?.y ?? 0) + 26, { steps: 3 });
  await expect.poll(clip).toBe("circle(150%)");
  await expect(hamburger(page)).toHaveCSS("cursor", "pointer");
  expect(await turned(hamburger(page))).toBe(0);
  // Da qui a ogni fotogramma: la X gli sta sopra e poi sparisce, e lui non deve svuotarsi mai
  await fill(page).evaluate((element) => {
    function check() {
      if (getComputedStyle(element).clipPath !== "circle(150%)") element.dataset.drained = "";
      requestAnimationFrame(check);
    }
    check();
  });

  await page.mouse.down();
  await page.mouse.up();
  const close = menu(page).getByRole("button", { name: "Chiudi il menu" });
  await expect(close).toBeFocused();
  await expect.poll(() => turned(close)).toBe(45);
  await expect.poll(() => turned(hamburger(page))).toBe(45);

  await page.mouse.down();
  await page.mouse.up();
  await expect(menu(page)).toBeHidden();
  await expect.poll(() => turned(hamburger(page))).toBe(0);
  await expect(fill(page)).not.toHaveAttribute("data-drained");

  // Quando la freccia se ne va si svuota, come ogni bottone
  await dropVisibleFocus(page);
  await page.mouse.move(40, 300, { steps: 5 });
  await expect.poll(clip).toBe("circle(0px)");
});

test("con la tastiera si apre, la fascia sta sulla voce del focus, ed Esc lo chiude", async ({ page, browserName }) => {
  await page.goto("/blog/");
  await ready(page);
  await hamburger(page).focus();
  await page.keyboard.press("Enter");
  await expect(menu(page).getByRole("button", { name: "Chiudi il menu" })).toBeFocused();

  await page.keyboard.press(tab(browserName));
  await expect(entries(page).getByRole("link", { name: "Blog" })).toBeFocused();
  await expect.poll(() => banded(page, "Blog")).toBe(true);
  await page.keyboard.press(tab(browserName));
  await expect.poll(() => banded(page, "Contatti")).toBe(true);

  await page.keyboard.press("Escape");
  await expect(menu(page)).toBeHidden();
  await expect(hamburger(page)).toBeFocused();
});

test("aperto, la pagina sotto non scorre", async ({ page }) => {
  await page.goto("/blog/");
  await ready(page);
  await hamburger(page).click();
  await expect(menu(page)).toBeVisible();
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(0);

  await page.keyboard.press("Escape");
  await expect(menu(page)).toBeHidden();
  // Lenis riparte, e la rotella fa scorrere la pagina
  await expect(page.locator("html")).not.toHaveClass(/lenis-stopped/);
  await page.mouse.wheel(0, 800);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
});

test("un link resta aperto sotto il velo, che copre lo schermo, e tornando alla pagina è chiuso", async ({ page }) => {
  // Quando l'indirizzo cambia, il menu è ancora aperto e la tenda copre lo schermo. Si misura la tenda, perché
  // `elementFromPoint` non la trova: col dialog modale aperto, ciò che sta fuori da lui è inerte
  await page.addInitScript(() => {
    const changes: { open: boolean; covered: boolean }[] = [];
    Reflect.set(window, "changes", changes);
    const push = history.pushState.bind(history);
    history.pushState = (data: unknown, unused: string, url?: string | URL | null) => {
      const curtain = [...document.querySelectorAll("[data-curtain]")].find((element) => element.checkVisibility());
      const box = curtain?.getBoundingClientRect();
      const covered = Boolean(box) && box?.top === 0 && (box?.bottom ?? 0) >= innerHeight;
      changes.push({ open: document.querySelector("dialog:modal") !== null, covered });
      push(data, unused, url);
    };
  });
  await page.goto("/");
  await ready(page);
  await hamburger(page).click();
  await entries(page).getByRole("link", { name: "Contatti" }).click();
  await expect(page).toHaveURL("/contatti/");
  await uncovered(page);
  expect(await page.evaluate(() => Reflect.get(window, "changes"))).toEqual([{ open: true, covered: true }]);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // La home torna da Activity, che la teneva nascosta col suo menu
  await hamburger(page).click();
  await menu(page).getByRole("link", { name: "Demo" }).click();
  await expect(page).toHaveURL("/");
  await uncovered(page);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(hamburger(page)).toBeVisible();
});

test("un link alla pagina aperta lo chiude", async ({ page }) => {
  await page.goto("/blog/");
  await ready(page);
  await hamburger(page).click();
  await entries(page).getByRole("link", { name: "Blog" }).click();
  await expect(menu(page)).toBeHidden();
  await expect(page).toHaveURL("/blog/");
});

test.describe("col tocco", () => {
  test.use({ hasTouch: true, isMobile: true });
  test.skip(({ browserName }) => browserName === "firefox", "Firefox non emula un puntatore grossolano");

  test("si apre, porta alle pagine, e non ha la fascia", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await hamburger(page).tap();
    await expect(menu(page)).toBeVisible();
    // Chiuso dalla X l'hamburger è vuoto: col tocco niente gli resta sopra
    await menu(page).getByRole("button", { name: "Chiudi il menu" }).tap();
    await expect(menu(page)).toBeHidden();
    await dropVisibleFocus(page);
    await expect.poll(() => fill(page).evaluate((element) => getComputedStyle(element).clipPath)).toBe("circle(0px)");
    await hamburger(page).tap();
    expect(await banded(page, "Blog")).toBe(false);
    await entries(page).getByRole("link", { name: "Blog" }).tap();
    await expect(page).toHaveURL("/blog/");
    await uncovered(page);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

test.describe("con «riduci movimento»", () => {
  test.use({ reducedMotion: "reduce" });

  test("la fascia sta sulla voce sotto la freccia, e un link cambia la pagina subito", async ({ page }) => {
    await page.goto("/blog/");
    await ready(page);
    await hamburger(page).click();
    await entries(page).getByRole("link", { name: "Contatti" }).hover();
    await expect.poll(() => banded(page, "Contatti")).toBe(true);
    await entries(page).getByRole("link", { name: "Contatti" }).click();
    await expect(page).toHaveURL("/contatti/");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

test.describe("senza JavaScript", () => {
  test.use(withoutJavaScript);

  test("il menu sta nella testata, senza hamburger", async ({ page }) => {
    await page.goto("/blog/");
    const menu = page.getByRole("navigation", { name: "Menu principale" });
    await expect(menu.getByRole("link", { name: "Contatti" })).toBeVisible();
    await expect(hamburger(page)).toBeHidden();
  });
});

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`axe-core, in ${colorScheme === "light" ? "chiaro" : "scuro"}`, () => {
    test.use({ colorScheme, reducedMotion: "reduce" });

    test("il menu aperto non ha violazioni", async ({ page }) => {
      await page.goto("/blog/");
      await ready(page);
      await hamburger(page).click();
      await expect(menu(page)).toBeVisible();
      const { violations } = await axe(page).analyze();
      expect(violations).toEqual([]);
    });
  });
}
