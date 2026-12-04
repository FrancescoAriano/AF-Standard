// Contro il CMS vero: in locale ../AF-Console col seed «Demo», nella CI di un sito col CMS il suo progetto. Senza
// AF_CONSOLE_URL e AF_CONSOLE_KEY si salta

import { readFileSync } from "node:fs";

import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { loadPagina } from "@/app/[locale]/[[...uri]]/load";
import type { PaginaQuery } from "@/app/[locale]/[[...uri]]/query";
import { loadLayout } from "@/app/[locale]/load";
import { loadUris } from "@/app/load";
import { routing } from "@/i18n/routing";
import { redirects } from "@/lib/config";
import { contentUris } from "@/lib/content";
import { afConsole, afConsoleMutation } from "@/lib/af-console";
import { SUBMIT_FORM } from "@/lib/query";

// Fuori da Next `"use cache"` non c'è, e le sue funzioni vanno a vuoto
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
// e nemmeno la richiesta di next-intl: i messaggi di una lingua si leggono dal suo file (i menu di `loadUris()`)
vi.mock("next-intl/server", async () => {
  const fs = await import("node:fs");
  return {
    getMessages: async ({ locale }: { locale: string }) => JSON.parse(fs.readFileSync(`messages/${locale}.json`, "utf8")),
  };
});

const LANGUAGES = `
  query Languages {
    languages { code }
    defaultLanguage { code }
  }
`;

type LanguagesQuery = { languages: { code: string }[]; defaultLanguage: { code: string } };

afterEach(() => {
  vi.unstubAllEnvs();
});

/** La stessa query dal CMS e da `content/` */
async function both<T>(load: () => Promise<T>): Promise<[T, T]> {
  const fromCms = await load();
  vi.stubEnv("AF_CONSOLE_URL", "");
  const fromContent = await load();
  vi.unstubAllEnvs();
  return [fromCms, fromContent];
}

/**
 * La risposta senza i cursori, che ogni fonte scrive a modo suo, e senza l'ultima modifica, che il seed del CMS rifà a
 * ogni giro e un file di `content/` non conosce: lì vale la data di pubblicazione (D4)
 */
function withoutCursors(data: unknown): unknown {
  return JSON.parse(JSON.stringify(data), (key, value) => (["endCursor", "modifiedGmt"].includes(key) ? undefined : value));
}

/** La pagina di schede di un archivio o di un termine */
function cardsOf({ nodeByUri: node }: PaginaQuery) {
  if (node?.__typename === "ContentType") return node.contentNodes;
  return node && "posts" in node ? node.posts : null;
}

const linksSchema = z.record(z.string(), z.object({ href: z.string() }));
const hrefsSchema = z.object({
  navigation: z.record(z.string(), linksSchema),
  archive: z.object({ filters: linksSchema }),
});

describe.skipIf(!process.env.AF_CONSOLE_URL || !process.env.AF_CONSOLE_KEY)("AF Console", () => {
  it.each(routing.locales)("risponde alla query Layout in %s, con un popup e un marquee", async (locale) => {
    const { generalSettings, popups, marquees } = await loadLayout(locale);
    expect(generalSettings.title).toBeTruthy();
    expect(popups.nodes.length).toBeGreaterThan(0);
    expect(marquees.nodes.length).toBeGreaterThan(0);
  });

  it("ha le lingue di routing.ts, con la stessa predefinita", async () => {
    const { languages, defaultLanguage } = await afConsole<LanguagesQuery>(LANGUAGES, {}, ["project"]);
    expect(languages.map(({ code }) => code.toLowerCase())).toEqual(routing.locales);
    expect(defaultLanguage.code.toLowerCase()).toBe(routing.defaultLocale);
  });

  it.each(routing.locales)("dà in %s lo stesso Layout di content/", async (locale) => {
    const [fromCms, fromContent] = await both(() => loadLayout(locale));
    expect(fromContent).toEqual(fromCms);
  });

  it("dà gli indirizzi di Q12 e degli archivi dei menu, e content/ li ha tutti", async () => {
    const uris = (await loadUris()).map(({ uri }) => uri);
    expect(uris).toContain("/");
    expect(uris).toContain("/blog/");
    expect(uris.filter((uri) => !contentUris().includes(uri))).toEqual([]);
  });

  it.each(contentUris())("dà per %s la stessa query di content/", async (uri) => {
    const [fromCms, fromContent] = await both(() => loadPagina(uri));
    expect(fromCms.nodeByUri).not.toBeNull();
    expect(withoutCursors(fromContent)).toEqual(withoutCursors(fromCms));
  });

  it("dà la stessa pagina dopo i primi 12 articoli del blog, ognuna col suo cursore", async () => {
    const [fromCms, fromContent] = await both(async () => {
      const first = cardsOf(await loadPagina("/blog/"));
      expect(first?.pageInfo.hasNextPage).toBe(true);
      return loadPagina("/blog/", first?.pageInfo.endCursor);
    });
    expect(cardsOf(fromCms)?.nodes.length).toBeGreaterThan(0);
    expect(withoutCursors(fromContent)).toEqual(withoutCursors(fromCms));
  });

  // Un messaggio vero finirebbe nella posta del cliente, e lo slug il CMS lo cerca solo dopo aver validato i campi: un
  // messaggio vuoto prova la mutation contro lo schema senza scrivere niente
  it("accetta la mutation SubmitForm, e rifiuta un messaggio vuoto senza salvarlo", async () => {
    await expect(afConsoleMutation(SUBMIT_FORM, { form: "contatti", locale: "it", fields: [] })).rejects.toThrow(
      "Il messaggio è vuoto",
    );
  });

  it.each(routing.locales)("ha ogni percorso del menu e dei filtri di %s", async (locale) => {
    const { navigation, archive } = hrefsSchema.parse(JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")));
    const paths = [...Object.values(navigation), archive.filters].flatMap((links) =>
      Object.values(links).map(({ href }) => href),
    );
    for (const href of paths.filter((path) => path.startsWith("/"))) {
      expect((await loadPagina(href)).nodeByUri, href).not.toBeNull();
    }
  });

  it("ha ogni destinazione interna dei redirect", async () => {
    // Una destinazione coi parametri, come `/blog/:slug/`, non è un indirizzo solo
    const destinations = redirects.map(({ destination }) => destination);
    for (const href of destinations.filter((href) => href.startsWith("/") && !href.includes(":"))) {
      expect((await loadPagina(href)).nodeByUri, href).not.toBeNull();
    }
  });
});
