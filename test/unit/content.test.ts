import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { readPagina } from "@/app/[locale]/[[...uri]]/content";
import { readLayout } from "@/app/[locale]/content";
import { homePath, localeOf, parentOf, routing } from "@/i18n/routing";
import { redirects } from "@/lib/config";
import {
  ancestorsOf,
  archiveContents,
  contentUris,
  dateGmt,
  readContent,
  readNode,
  termContents,
  termsOf,
  translations,
  usedTerms,
} from "@/lib/content";
import { trailProps } from "@/templates/props";

afterEach(() => {
  vi.restoreAllMocks();
});

/** Una cartella `content/` di prova, con i file per percorso */
function fixture(files: Record<string, unknown>): void {
  const root = mkdtempSync(path.join(tmpdir(), "hellostandard-content-"));
  for (const [file, data] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, "content", file)), { recursive: true });
    writeFileSync(path.join(root, "content", file), JSON.stringify(data));
  }
  vi.spyOn(process, "cwd").mockReturnValue(root);
}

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

  it.each(routing.locales)("ha in %s nome, anagrafica, popup e marquee, coi loro schemi", (locale) => {
    const { generalSettings, popups, marquees } = readLayout(locale);
    expect(generalSettings.title).toBeTruthy();
    expect(popups.nodes.length).toBeGreaterThan(0);
    expect(marquees.nodes.length).toBeGreaterThan(0);
  });

  it("senza popups.json e marquees.json non ha popup né marquee", () => {
    fixture({ "site.json": { name: "Prova", details: {} } });
    expect(readLayout("it")).toMatchObject({ popups: { nodes: [] }, marquees: { nodes: [] } });
  });

  it("ogni link interno, di menu, filtri, invito, popup, marquee e redirect compresi, porta a un file", () => {
    const menus = routing.locales.map((locale) => {
      const { navigation, archive, footer } = JSON.parse(readFileSync(`messages/${locale}.json`, "utf8"));
      return { navigation, archive, invite: footer.invite };
    });
    const notices = ["popups.json", "marquees.json"].map((file) => readContent(file, z.unknown()));
    // Una destinazione coi parametri, come `/blog/:slug/`, non è un indirizzo solo
    const destinations = redirects.map(({ destination }) => destination).filter((href) => !href.includes(":"));
    const internal = [...uris.map((uri) => readNode(uri, z.unknown())), ...menus, ...notices, destinations];
    expect(internal.flatMap(links).filter((href) => !uris.includes(href))).toEqual([]);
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

  it("un archivio dà i suoi primi 12 contenuti dal più recente, nella sua lingua, e col cursore gli altri", () => {
    fixture({ ...posts, "it/blog.json": {}, "en/blog/post.json": { date: "2025-12-01T11:00:00+01:00" } });
    const first = archiveContents("/blog/");
    expect(first.uris).toEqual(
      Array.from({ length: 12 }, (_, index) => `/blog/post-${String(13 - index).padStart(2, "0")}/`),
    );
    expect(first.pageInfo.hasNextPage).toBe(true);

    const next = archiveContents("/blog/", first.pageInfo.endCursor);
    expect(next.uris).toEqual(["/blog/post-01/"]);
    expect(next.pageInfo.hasNextPage).toBe(false);
    expect(() => archiveContents("/blog/", "dodici")).toThrow("Cursore non valido");
  });

  it("un termine dà i contenuti che lo citano, senza quelli dei termini figli", () => {
    fixture({
      "it/blog/a.json": { date: "2025-10-01T11:00:00+02:00", categories: ["/category/eventi/"] },
      "it/blog/b.json": { date: "2025-10-02T11:00:00+02:00", categories: ["/category/eventi/workshop/"] },
      "it/blog/c.json": { date: "2025-10-03T11:00:00+02:00", categories: ["/category/notizie/", "/category/eventi/"] },
    });
    expect(termContents("categories", "/category/eventi/").uris).toEqual(["/blog/c/", "/blog/a/"]);
    expect(termContents("tags", "/category/eventi/").uris).toEqual([]);
  });

  it("i termini dei filtri sono quelli che i contenuti della lingua citano, per nome", () => {
    fixture({
      "it/category/beta.json": { name: "Beta" },
      "it/category/alfa.json": { name: "alfa" },
      "it/category/vuota.json": { name: "Vuota" },
      "it/blog/uno.json": { categories: ["/category/beta/", "/category/alfa/"] },
      "it/blog/due.json": { categories: ["/category/alfa/"] },
      "en/category/news.json": { name: "News" },
      "en/blog/one.json": { categories: ["/en/category/news/"] },
    });
    expect(usedTerms("categories", "it")).toEqual([
      { name: "alfa", uri: "/category/alfa/" },
      { name: "Beta", uri: "/category/beta/" },
    ]);
  });

  it("gli antenati sono i prefissi dell'indirizzo con un file, dal padre in su, senza la home", () => {
    fixture({ "it/index.json": {}, "it/a.json": {}, "it/a/b.json": {}, "it/a/b/c/d.json": {}, "en/a.json": {} });
    expect(ancestorsOf("/a/b/c/d/")).toEqual(["/a/b/", "/a/"]);
    expect(ancestorsOf("/a/")).toEqual([]);
    expect(ancestorsOf("/en/a/b/")).toEqual(["/en/a/"]);
  });

  it("l'indirizzo padre non sale sopra la home della lingua", () => {
    expect(parentOf("/en/blog/new-office/")).toBe("/en/blog/");
    expect(parentOf("/blog/")).toBe("/");
    expect(parentOf("/en/")).toBe("/en/");
    expect(parentOf("/")).toBe("/");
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

describe("il breadcrumb (D14)", () => {
  /** I passi dopo la home, dalla query Pagina dei file */
  function trail(uri: string) {
    const { nodeByUri, genitore } = readPagina(uri);
    return nodeByUri && trailProps(uri, nodeByUri, genitore);
  }

  it("un articolo ha il blog, una categoria figlia la madre, archivi e altri termini solo sé", () => {
    expect(trail("/blog/nuova-sede/")).toEqual([
      { name: "Articoli", href: "/blog/" },
      { name: "Una nuova sede a Milano", href: "/blog/nuova-sede/" },
    ]);
    expect(trail("/category/eventi/workshop/")).toEqual([
      { name: "Eventi", href: "/category/eventi/" },
      { name: "Workshop", href: "/category/eventi/workshop/" },
    ]);
    expect(trail("/category/eventi/")).toEqual([{ name: "Eventi", href: "/category/eventi/" }]);
    expect(trail("/blog/")).toEqual([{ name: "Articoli", href: "/blog/" }]);
    expect(trail("/contatti/")).toEqual([{ name: "Contatti", href: "/contatti/" }]);
  });

  it("una pagina ha i suoi antenati, dalla home in giù", () => {
    const page = (title: string) => ({ type: "Page", title, template: "Pagina" });
    fixture({
      "it/index.json": page("Home"),
      "it/a.json": page("A"),
      "it/a/b.json": page("B"),
      "it/a/b/c.json": page("C"),
    });
    expect(trail("/a/b/c/")).toEqual([
      { name: "A", href: "/a/" },
      { name: "B", href: "/a/b/" },
      { name: "C", href: "/a/b/c/" },
    ]);
  });
});
