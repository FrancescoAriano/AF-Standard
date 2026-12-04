import "server-only";

import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Locale } from "next-intl";
import { z } from "zod";

import { homePath, localeOf, parentOf, routing } from "@/i18n/routing";

// Senza CMS (D4): i file di `content/`, ognuno validato con lo schema del `content.ts` che lo legge, e ciò che il CMS
// calcola. Un file sbagliato ferma la build, che li legge tutti, e non arriva mai a una pagina in produzione

/** Quanti contenuti danno archivi e termini, come `first: 12` delle query */
const PAGE_SIZE = 12;

function parse<Schema extends z.ZodType>(file: string, data: unknown, schema: Schema): z.output<Schema> {
  const result = schema.safeParse(data);
  if (!result.success) throw new Error(`content/${file} non è valido:\n${z.prettifyError(result.error)}`);
  return result.data;
}

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(path.join(process.cwd(), "content", file), "utf8"));
}

/**
 * Un file di `content/` che non è un indirizzo, come `site.json`. Se non c'è vale `undefined`, e lo schema decide: un
 * elenco facoltativo, come `popups.json`, è vuoto
 */
export function readContent<Schema extends z.ZodType>(file: string, schema: Schema): z.output<Schema> {
  return parse(file, existsSync(path.join(process.cwd(), "content", file)) ? readJson(file) : undefined, schema);
}

// I pezzi comuni dei file, che escono nella forma del CMS

/** Un testo facoltativo: ciò che manca vale `null`, come nel CMS */
export const text = z.string().min(1).nullable().default(null);

/** Un'immagine, `{ src, alt, width, height }`: `src` è un indirizzo dei `remotePatterns` o di `public/` */
export const image = z
  .strictObject({
    src: z.string().min(1),
    alt: z.string().default(""),
    width: z.int().positive().nullable().default(null),
    height: z.int().positive().nullable().default(null),
  })
  .transform(({ src, alt, width, height }) => ({
    node: { sourceUrl: src, altText: alt, mediaDetails: { width, height } },
  }));

/** Un campo link: `target` vuoto se manca, come nel CMS */
export const link = z.strictObject({ title: z.string().min(1), url: z.string().min(1), target: z.string().default("") });

/** Una data col fuso, `2025-10-15T11:00:00+02:00`, che esce come `dateGmt`: in UTC, senza fuso */
export const dateGmt = z.iso.datetime({ offset: true }).transform((date) => new Date(date).toISOString().slice(0, 19));

/** Le traduzioni come indirizzi, che escono con la loro lingua e nell'ordine delle lingue */
export const translations = z
  .array(z.string())
  .default([])
  .transform((uris) =>
    uris
      .map((uri) => ({ uri, language: { code: localeOf(uri).toUpperCase() } }))
      .sort((a, b) => routing.locales.indexOf(localeOf(a.uri)) - routing.locales.indexOf(localeOf(b.uri))),
  );

// L'indice: un file per indirizzo, sotto la cartella della sua lingua

type Entry = { file: string; data: Record<string, unknown>; date: number | null };

function buildIndex(): Map<string, Entry> {
  const index = new Map<string, Entry>();
  for (const locale of routing.locales) {
    for (const name of globSync("**/*.json", { cwd: path.join(process.cwd(), "content", locale) }).sort()) {
      const file = `${locale}/${name}`;
      const data = parse(file, readJson(file), z.record(z.string(), z.unknown()));
      // `it/index.json` è `/`, `en/blog/first-post.json` è `/en/blog/first-post/`
      const uri = homePath(locale) + (name === "index.json" ? "" : `${name.slice(0, -".json".length)}/`);
      index.set(uri, { file, data, date: typeof data.date === "string" ? Date.parse(data.date) : null });
    }
  }
  return index;
}

let cached: Map<string, Entry> | undefined;

/**
 * In produzione l'indice si costruisce una volta per processo; in sviluppo e nei test a ogni lettura, così un file
 * cambiato si vede ricaricando la pagina
 */
function index(): Map<string, Entry> {
  if (process.env.NODE_ENV !== "production") return buildIndex();
  return (cached ??= buildIndex());
}

/** Gli indirizzi di tutti i file, home e archivi compresi */
export function contentUris(): string[] {
  return [...index().keys()];
}

/** Il file di un indirizzo, col suo schema: `null` se non c'è, come `nodeByUri` */
export function readNode<Schema extends z.ZodType>(uri: string, schema: Schema): z.output<Schema> | null {
  const entry = index().get(uri);
  return entry ? parse(entry.file, entry.data, schema) : null;
}

// Ciò che il CMS calcola (§9 di `../AF-Console/docs/frontend.md`)

/** Una pagina di contenuti, come una connection del CMS: gli indirizzi al posto dei nodi */
type Page = { pageInfo: { hasNextPage: boolean; endCursor: string | null }; uris: string[] };

/**
 * Una pagina di contenuti dal più recente, dopo il cursore: un contenuto che sta in un archivio o in un termine ha la
 * sua data. Il cursore è la posizione del primo della pagina dopo; il test di parità ignora i cursori, che sono del CMS
 */
function newest(matches: (uri: string, data: Record<string, unknown>) => boolean, after: string | null): Page {
  if (after !== null && !/^\d+$/.test(after)) throw new Error(`Cursore non valido: ${after}`);
  const offset = Number(after ?? 0);
  const uris = [...index()]
    .flatMap(([uri, { data, date }]) => (date !== null && matches(uri, data) ? [{ uri, date }] : []))
    .sort((a, b) => b.date - a.date)
    .map(({ uri }) => uri);
  const page = uris.slice(offset, offset + PAGE_SIZE);
  const endCursor = page.length ? String(offset + page.length) : null;
  return { pageInfo: { hasNextPage: uris.length > offset + PAGE_SIZE, endCursor }, uris: page };
}

/** I contenuti di un archivio: quelli sotto il suo indirizzo, come `/blog/…/` sotto `/blog/` */
export function archiveContents(uri: string, after: string | null = null): Page {
  return newest((other) => other !== uri && other.startsWith(uri), after);
}

/** I contenuti di un termine: quelli che lo citano nella lista `field`, senza quelli dei termini figli */
export function termContents(field: string, uri: string, after: string | null = null): Page {
  return newest((_, data) => {
    const terms = data[field];
    return Array.isArray(terms) && terms.includes(uri);
  }, after);
}

/** Gli antenati di un indirizzo, dal padre in su e senza la home: i suoi prefissi che hanno un file */
export function ancestorsOf(uri: string): string[] {
  const [files, home] = [index(), homePath(localeOf(uri))];
  const ancestors: string[] = [];
  for (let parent = parentOf(uri); parent !== home; parent = parentOf(parent)) {
    if (files.has(parent)) ancestors.push(parent);
  }
  return ancestors;
}

const termSchema = z.looseObject({ name: z.string().min(1) });

/** I termini di un contenuto col loro nome, per nome come nel CMS; quello senza file manca, come un termine eliminato */
export function termsOf(uris: string[]): { name: string; uri: string }[] {
  return uris
    .flatMap((uri) => {
      const term = readNode(uri, termSchema);
      return term ? [{ name: term.name, uri }] : [];
    })
    .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
}

/** I termini della lista `field` che i contenuti di una lingua citano, per nome: come `hideEmpty` del CMS */
export function usedTerms(field: string, locale: Locale): { name: string; uri: string }[] {
  const cited = [...index()].flatMap(([uri, { data }]) => {
    const terms = data[field];
    if (localeOf(uri) !== locale || !Array.isArray(terms)) return [];
    return terms.filter((term: unknown) => typeof term === "string");
  });
  return termsOf([...new Set(cited)]);
}
