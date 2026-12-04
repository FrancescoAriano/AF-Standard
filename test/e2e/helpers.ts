import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

// Gli aiuti dei test nel browser

/**
 * Registra in `window.veil` cosa succede col velo: se la tenda copriva tutto lo schermo quando l'indirizzo è cambiato
 * (`history.pushState` del router), e quante volte è partito (`data-transition` su `<html>`)
 */
export async function watchVeil(page: Page) {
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
 * Un clic che arriva prima carica la pagina per intero, senza velo né cursore. La pagina si idrata dopo il layout,
 * coi file JavaScript suoi (`lazy.ts`), e fino ad allora React ferma i clic sui suoi link, che il browser segue da sé:
 * si aspetta anche lei, da `<main>`, a cui React lega il suo nodo (`__reactFiber$…`) quando lo idrata
 */
export async function ready(page: Page) {
  await expect(page.locator("html")).toHaveClass(/\blenis\b/);
  await page.waitForFunction(() => {
    const main = document.querySelector("main");
    return main !== null && Object.keys(main).some((key) => key.startsWith("__reactFiber$"));
  });
}

export async function veil(page: Page): Promise<{ covered: boolean[]; started: number }> {
  return page.evaluate(() => Reflect.get(window, "veil"));
}

/** Il velo è finito: la tenda non c'è più e `<html>` non ha `data-transition` */
export async function uncovered(page: Page) {
  await expect(page.locator("html")).not.toHaveAttribute("data-transition");
  await expect(page.locator("[data-curtain]").filter({ visible: true })).toHaveCount(0);
}

/**
 * Le entrate e i passaggi sono finiti: un elemento che sale si sposta fra la pressione e il rilascio di un clic. Le
 * animazioni legate allo scroll (Motion porta su una `ScrollTimeline` l'opacità che dipende dallo scroll) sono sempre
 * «running», e non contano; nemmeno quelle senza fine, come l'invito a continuare a scorrere, che non finiscono mai
 */
export async function settled(page: Page) {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== "running" ||
          animation.timeline !== document.timeline ||
          animation.effect?.getTiming().iterations === Infinity,
      ),
  );
}

/**
 * Di quanto la pagina è più larga dello schermo, nel punto peggiore: la scorre tutta a mezzo schermo per volta, perché
 * le scene si muovono e si misurano mentre arrivano. 0 se niente la allarga
 */
export async function widest(page: Page): Promise<number> {
  return page.evaluate(async () => {
    const html = document.documentElement;
    let widest = 0;
    for (let top = 0; top < html.scrollHeight; top += innerHeight / 2) {
      scrollTo({ top, behavior: "instant" });
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      widest = Math.max(widest, html.scrollWidth - html.clientWidth);
    }
    return widest;
  });
}

/**
 * axe-core sulla pagina, senza il righello (`scroll-ruler.tsx`): tacche, numeri e titoli sono decorazione, nascosta ai
 * lettori di schermo (WCAG 1.4.3 non chiede contrasto alla decorazione), e si invertono sul fondo con
 * `mix-blend-difference`, che axe non sa calcolare. La percentuale, che informa, sta su un'etichetta piena
 */
export function axe(page: Page) {
  return new AxeBuilder({ page }).exclude("[data-scroll-ruler]");
}

/** Il tasto che porta al link dopo: in WebKit su macOS, come in Safari, Tab salta i link e serve Option+Tab */
export function tab(browserName: string) {
  return browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
}

/**
 * Senza JavaScript, e senza la memoria del popup chiuso di `playwright.config.ts`: Firefox non apre un contesto che
 * deve scrivere `localStorage` senza script, e senza JavaScript il popup non si apre comunque
 */
export const withoutJavaScript = { javaScriptEnabled: false, storageState: { cookies: [], origins: [] } };
