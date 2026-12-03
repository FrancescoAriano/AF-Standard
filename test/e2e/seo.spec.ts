import { globSync } from "node:fs";

import { expect, type Page, test } from "@playwright/test";

import { ready } from "./helpers";

// SEO, redirect e header (D9, D2, D5) sulla build di «Demo» senza CMS. «Demo» non ha l'indirizzo del sito, e fuori da
// Vercel nemmeno quello di produzione, quindi canonici, hreflang, sitemap e JSON-LD restano percorsi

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

/** Il contenuto di un meta di Open Graph */
const og = (page: Page, property: string) => page.locator(`meta[property="og:${property}"]`);

/** I dati strutturati della pagina, per tipo */
async function jsonLd(page: Page): Promise<Record<string, Record<string, unknown>>> {
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
  return Object.fromEntries(scripts.map((json) => JSON.parse(json)).map((data) => [data["@type"], data]));
}

test("un articolo si condivide con la sua immagine e le sue date, le altre pagine con quella del sito", async ({ page }) => {
  await page.goto("/blog/come-lavoriamo/");
  await expect(og(page, "image")).toHaveAttribute("content", "https://picsum.photos/seed/demo-riunione/1600/1067");
  await expect(og(page, "type")).toHaveAttribute("content", "article");
  await expect(og(page, "url")).toHaveAttribute("content", "/blog/come-lavoriamo/");
  await expect(og(page, "site_name")).toHaveAttribute("content", "Demo");
  await expect(og(page, "locale")).toHaveAttribute("content", "it_IT");
  await expect(og(page, "locale:alternate")).toHaveAttribute("content", "en_US");
  await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute("content", /^\d{4}-\d\d-\d\dT/);
  const article = await jsonLd(page);
  // Con orari e posizione l'azienda è un `LocalBusiness`, che l'articolo cita per `@id`
  expect(Object.keys(article).toSorted()).toEqual(["Article", "BreadcrumbList", "LocalBusiness"]);
  expect(article.Article).toMatchObject({
    headline: "Come lavoriamo",
    dateModified: expect.stringMatching(/^\d{4}-/),
    author: { "@type": "Organization", "@id": "/#organization", name: "Demo" },
  });
  expect(article.LocalBusiness).toMatchObject({
    "@id": "/#organization",
    logo: "/icon.png",
    geo: { "@type": "GeoCoordinates", latitude: 45.4642, longitude: 9.19 },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "09:00",
        closes: "18:00",
      },
    ],
  });

  await page.goto("/en/blog/");
  await expect(og(page, "image")).toHaveAttribute("content", /\/share-image\.\w+\.png$/);
  await expect(og(page, "image:alt")).toHaveAttribute("content", "Demo");
  await expect(og(page, "type")).toHaveAttribute("content", "website");
  await expect(og(page, "locale")).toHaveAttribute("content", "en_US");
  // Un archivio non ha traduzioni
  await expect(og(page, "locale:alternate")).toHaveCount(0);
});

test("la home dice ai motori il nome del sito", async ({ page }) => {
  await page.goto("/");
  const home = await jsonLd(page);
  expect(Object.keys(home).toSorted()).toEqual(["LocalBusiness", "WebSite"]);
  expect(home.WebSite).toMatchObject({
    "@id": "/#website",
    name: "Demo",
    inLanguage: "it",
    publisher: { "@id": "/#organization" },
  });
  await expect(page.locator('meta[name="theme-color"]')).toHaveCount(2);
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

test("/favicon.ico risponde, per Safari e i client che la chiedono da sé", async ({ request }) => {
  const icon = await request.get("/favicon.ico");
  expect(icon.status()).toBe(200);
  expect(icon.headers()["content-type"]).toBe("image/x-icon");
});

test("i redirect di «Demo» rispondono 308 e 307, anche senza la barra finale", async ({ request }) => {
  for (const [from, status, to] of [
    ["/chi-siamo/", 308, "/"],
    ["/lavora-con-noi/", 307, "/contatti/"],
    ["/2023/05/come-lavoriamo/", 308, "/blog/come-lavoriamo/"],
    // La lingua predefinita col prefisso, per sempre all'indirizzo senza
    ["/it/contatti/", 308, "/contatti/"],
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
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"], path).toContain("default-src 'self'");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"], path).toContain("camera=()");
    expect(headers["strict-transport-security"], path).toBe("max-age=63072000; includeSubDomains");
    expect(headers["x-powered-by"], path).toBeUndefined();
    // Fuori dalle anteprime di Vercel i motori entrano
    expect(headers["x-robots-tag"], path).toBeUndefined();
  }
});

test("le pagine rispettano la Content Security Policy, anche nei moduli, nella galleria e scorrendo", async ({ page }) => {
  // Ogni violazione, raccolta dalla pagina prima che il suo JavaScript parta
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { cspViolations: seen });
    document.addEventListener("securitypolicyviolation", ({ violatedDirective, blockedURI }) => {
      seen.push(`${violatedDirective} ${blockedURI}`);
    });
  });
  for (const path of ["/", "/blog/nuova-sede/", "/contatti/", "/en/blog/"]) {
    await page.goto(path);
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await page.waitForLoadState("networkidle");
    const violations = await page.evaluate(() => Reflect.get(window, "cspViolations"));
    expect(violations, path).toEqual([]);
  }
  // La mappa di Google, l'unico riquadro di un altro sito, che risponde con una pagina finta
  await page.route("https://www.google.com/**", (route) => route.fulfill({ contentType: "text/html", body: "<p>Mappa</p>" }));
  await page.goto("/contatti/");
  await ready(page);
  await page.getByRole("button", { name: "Mostra la mappa" }).click();
  await expect(page.frameLocator("iframe").getByText("Mappa")).toBeVisible();
  expect(await page.evaluate(() => Reflect.get(window, "cspViolations"))).toEqual([]);
});
