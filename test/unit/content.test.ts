import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { readPagina } from "@/app/[locale]/[[...uri]]/content";
import { homePath, localeOf, routing } from "@/i18n/routing";
import { archiveContents, contentUris, dateGmt, readNode, termContents, termsOf, translations } from "@/lib/content";

afterEach(() => {
  vi.restoreAllMocks();
});

/** Gli indirizzi interni di un file: ogni testo che è un percorso con la barra finale, e gli `href` del suo HTML */
function links(value: unknown): string[] {
  if (typeof value === "string") {
    const hrefs = [...value.matchAll(/href="(\/[^"]*)"/g)].map(([, href]) => href);
    return /^\/(.*\/)?$/.test(value) ? [value, ...hrefs] : hrefs;
  }
  if (typeof value === "object" && value !== null) return Object.values(value).flatMap(links);
  return [];
}

describe("content/ (D4)", () => {
  const uris = contentUris();

  it("ha la home della lingua predefinita", () => {
    expect(uris).toContain(homePath(routing.defaultLocale));
  });

  it.each(uris)("%s si legge col suo schema", (uri) => {
    expect(readPagina(uri).nodeByUri).not.toBeNull();
  });

  it("ogni link interno, del menu compreso, porta a un file", () => {
    const menus = routing.locales.map((locale) => JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")).navigation);
    const internal = [...uris.map((uri) => readNode(uri, z.unknown())), ...menus].flatMap(links);
    expect(internal.filter((href) => !uris.includes(href))).toEqual([]);
  });

  it("le traduzioni sono reciproche, ognuna in un'altra lingua", () => {
    const withTranslations = z.looseObject({ translations: z.array(z.string()).default([]) });
    for (const uri of uris) {
      for (const other of readNode(uri, withTranslations)?.translations ?? []) {
        expect(localeOf(other), `${uri} → ${other}`).not.toBe(localeOf(uri));
        expect(readNode(other, withTranslations)?.translations, `${other} → ${uri}`).toContain(uri);
      }
    }
  });
});

describe("i calcoli senza CMS (D4)", () => {
  /** Una cartella `content/` di prova, con i file per percorso */
  function fixture(files: Record<string, unknown>): void {
    const root = mkdtempSync(path.join(tmpdir(), "hellostandard-content-"));
    for (const [file, data] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(root, "content", file)), { recursive: true });
      writeFileSync(path.join(root, "content", file), JSON.stringify(data));
    }
    vi.spyOn(process, "cwd").mockReturnValue(root);
  }

  /** Tredici articoli in italiano, dal 1° al 13 ottobre: il più recente è il 13 */
  const posts = Object.fromEntries(
    Array.from({ length: 13 }, (_, index) => {
      const day = String(index + 1).padStart(2, "0");
      return [`it/blog/post-${day}.json`, { date: `2025-10-${day}T11:00:00+02:00`, categories: ["/category/eventi/"] }];
    }),
  );

  it("l'indirizzo è il percorso del file", () => {
    fixture({ "it/index.json": {}, "it/blog.json": {}, "it/blog/post.json": {}, "en/index.json": {}, "en/blog/post.json": {} });
    expect(contentUris().sort()).toEqual(["/", "/blog/", "/blog/post/", "/en/", "/en/blog/post/"]);
  });

  it("un archivio dà i suoi primi 12 contenuti dal più recente, nella sua lingua", () => {
    fixture({ ...posts, "it/blog.json": {}, "en/blog/post.json": { date: "2025-12-01T11:00:00+01:00" } });
    expect(archiveContents("/blog/")).toEqual(
      Array.from({ length: 12 }, (_, index) => `/blog/post-${String(13 - index).padStart(2, "0")}/`),
    );
  });

  it("un termine dà i contenuti che lo citano, senza quelli dei termini figli", () => {
    fixture({
      "it/blog/a.json": { date: "2025-10-01T11:00:00+02:00", categories: ["/category/eventi/"] },
      "it/blog/b.json": { date: "2025-10-02T11:00:00+02:00", categories: ["/category/eventi/workshop/"] },
      "it/blog/c.json": { date: "2025-10-03T11:00:00+02:00", categories: ["/category/notizie/", "/category/eventi/"] },
    });
    expect(termContents("categories", "/category/eventi/")).toEqual(["/blog/c/", "/blog/a/"]);
    expect(termContents("tags", "/category/eventi/")).toEqual([]);
  });

  it("i termini hanno il loro nome, per nome, e quello senza file manca", () => {
    fixture({ "it/tag/zeta.json": { name: "zeta" }, "it/tag/alfa.json": { name: "Alfa" } });
    expect(termsOf(["/tag/zeta/", "/tag/manca/", "/tag/alfa/"])).toEqual([
      { name: "Alfa", uri: "/tag/alfa/" },
      { name: "zeta", uri: "/tag/zeta/" },
    ]);
  });

  it("le traduzioni hanno la lingua del loro prefisso, nell'ordine delle lingue", () => {
    expect(translations.parse(["/en/blog/post/", "/blog/post/"])).toEqual([
      { uri: "/blog/post/", language: { code: "IT" } },
      { uri: "/en/blog/post/", language: { code: "EN" } },
    ]);
  });

  it("una data col fuso esce in UTC, come dateGmt", () => {
    expect(dateGmt.parse("2025-10-15T11:00:00+02:00")).toBe("2025-10-15T09:00:00");
    expect(dateGmt.parse("2025-01-15T11:00:00+01:00")).toBe("2025-01-15T10:00:00");
  });
});
