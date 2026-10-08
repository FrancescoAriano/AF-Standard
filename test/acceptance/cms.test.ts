// Contro il CMS vero: in locale ../HelloCMS col seed «Demo», nella CI di un sito col CMS il suo progetto. Senza
// HELLOCMS_URL e HELLOCMS_KEY si salta

import { afterEach, describe, expect, it, vi } from "vitest";

import { loadLayout } from "@/app/[locale]/load";
import { routing } from "@/i18n/routing";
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
    const fromCms = await loadLayout();
    vi.stubEnv("HELLOCMS_URL", "");
    expect(await loadLayout()).toEqual(fromCms);
  });
});
