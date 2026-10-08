import { globSync } from "node:fs";

import { expect, test } from "@playwright/test";

// SEO, redirect e header (D9, D2, D5) sulla build di «Demo» senza CMS. «Demo» non ha l'indirizzo del sito, quindi
// canonici, hreflang e sitemap restano percorsi

const PAGES: [path: string, title: string, description: string, languages: Record<string, string>][] = [
  [
    "/",
    "Demo · Consulenza, progettazione e assistenza",
    "Un gruppo solo dall'idea alla consegna, e anche dopo",
    { it: "/", en: "/en/", "x-default": "/" },
  ],
  [
    "/blog/come-lavoriamo/",
    "Come lavoriamo · Demo",
    "Un referente solo, obiettivi scritti e un incontro ogni due settimane",
    { it: "/blog/come-lavoriamo/", en: "/en/blog/how-we-work/", "x-default": "/blog/come-lavoriamo/" },
  ],
  // Senza titolo né descrizione SEO: il titolo col nome del sito, e la descrizione del sito
  [
    "/en/contact/",
    "Contact · Demo",
    "Demo provides consulting, design and support to businesses",
    { en: "/en/contact/", it: "/contatti/", "x-default": "/contatti/" },
  ],
  // Un archivio non ha traduzioni
  [
    "/en/blog/",
    "Posts · Demo",
    "Demo provides consulting, design and support to businesses",
    { en: "/en/blog/", "x-default": "/en/blog/" },
  ],
];

for (const [path, title, description, languages] of PAGES) {
  test(`${path} ha titolo, descrizione, canonico e hreflang con x-default`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", description);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", path);
    const alternates = await page
      .locator('link[rel="alternate"][hreflang]')
      .evaluateAll((links) => links.map((link) => [link.getAttribute("hreflang"), link.getAttribute("href")]));
    expect(Object.fromEntries(alternates)).toEqual(languages);
  });
}

test("un articolo si condivide con la sua immagine, le altre pagine con quella del sito", async ({ page }) => {
  await page.goto("/blog/come-lavoriamo/");
  const image = page.locator('meta[property="og:image"]');
  await expect(image).toHaveAttribute("content", "https://picsum.photos/seed/demo-riunione/1600/1067");
  const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
  const types = jsonLd.map((json) => JSON.parse(json)["@type"]);
  expect(types.toSorted()).toEqual(["Article", "BreadcrumbList", "Organization"]);

  await page.goto("/privacy/");
  await expect(image).toHaveAttribute("content", /\/opengraph-image\.png/);
});

test("una 404 dice nel titolo cosa è successo, e non si indicizza", async ({ page }) => {
  await page.goto("/non-esiste/");
  await expect(page).toHaveTitle("Questa pagina non c'è · Demo");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

test("la sitemap elenca ogni file di content/, e robots.txt lascia entrare tutti", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  // Un file per indirizzo, nelle cartelle delle lingue: `site.json` resta fuori
  expect(sitemap.match(/<url>/g)).toHaveLength(globSync("content/*/**/*.json").length);
  expect(sitemap).toContain("<loc>/en/blog/how-we-work/</loc>");
  expect(await (await request.get("/robots.txt")).text()).toContain("User-Agent: *\nAllow: /");
});

test("i redirect di «Demo» rispondono 308 e 307, anche senza la barra finale", async ({ request }) => {
  for (const [from, status, to] of [
    ["/chi-siamo/", 308, "/"],
    ["/lavora-con-noi/", 307, "/contatti/"],
    ["/2023/05/come-lavoriamo/", 308, "/blog/come-lavoriamo/"],
  ] as const) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(status);
    expect(new URL(response.headers().location, response.url()).pathname, from).toBe(to);
  }
  const response = await request.get("/chi-siamo");
  expect(new URL(response.url()).pathname).toBe("/");
});

test("le risposte hanno gli header di D5", async ({ request }) => {
  for (const path of ["/blog/", "/sitemap.xml"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["content-security-policy"], path).toBe("frame-ancestors 'none'");
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
});
