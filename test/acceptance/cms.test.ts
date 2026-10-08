// Contro il CMS vero: in locale ../HelloCMS col seed «Demo», nella CI di un sito col CMS il suo progetto. Senza
// HELLOCMS_URL e HELLOCMS_KEY si salta

import { readFileSync } from "node:fs";

import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { loadPagina } from "@/app/[locale]/[[...uri]]/load";
import { loadLayout } from "@/app/[locale]/load";
import { loadUris } from "@/app/load";
import { routing } from "@/i18n/routing";
import { contentUris } from "@/lib/content";
import { hellocms } from "@/lib/hellocms";

// Fuori da Next `"use cache"` non c'è, e le sue funzioni vanno a vuoto
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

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
  vi.stubEnv("HELLOCMS_URL", "");
  const fromContent = await load();
  vi.unstubAllEnvs();
  return [fromCms, fromContent];
}

const menuSchema = z.object({ navigation: z.record(z.string(), z.record(z.string(), z.object({ href: z.string() }))) });

describe.skipIf(!process.env.HELLOCMS_URL || !process.env.HELLOCMS_KEY)("HelloCMS", () => {
  it("risponde alla query Layout", async () => {
    const { generalSettings } = await loadLayout();
    expect(generalSettings.title).toBeTruthy();
  });

  it("ha le lingue di routing.ts, con la stessa predefinita", async () => {
    const { languages, defaultLanguage } = await hellocms<LanguagesQuery>(LANGUAGES, {}, ["project"]);
    expect(languages.map(({ code }) => code.toLowerCase())).toEqual(routing.locales);
    expect(defaultLanguage.code.toLowerCase()).toBe(routing.defaultLocale);
  });

  it("dà lo stesso Layout di content/", async () => {
    const [fromCms, fromContent] = await both(loadLayout);
    expect(fromContent).toEqual(fromCms);
  });

  it("dà gli indirizzi di Q12, e content/ li ha tutti", async () => {
    const uris = await loadUris();
    expect(uris).toContain("/");
    expect(uris.filter((uri) => !contentUris().includes(uri))).toEqual([]);
  });

  it.each(contentUris())("dà per %s la stessa query di content/", async (uri) => {
    const [fromCms, fromContent] = await both(() => loadPagina(uri));
    expect(fromCms.nodeByUri).not.toBeNull();
    expect(fromContent).toEqual(fromCms);
  });

  it.each(routing.locales)("ha ogni percorso del menu di %s", async (locale) => {
    const { navigation } = menuSchema.parse(JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")));
    const paths = Object.values(navigation).flatMap((menu) => Object.values(menu).map(({ href }) => href));
    for (const href of paths.filter((path) => path.startsWith("/"))) {
      expect((await loadPagina(href)).nodeByUri, href).not.toBeNull();
    }
  });
});
