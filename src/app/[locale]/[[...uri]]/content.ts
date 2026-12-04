import { z } from "zod";

import { localeOf, parentOf } from "@/i18n/routing";
import {
  ancestorsOf,
  archiveContents,
  dateGmt,
  image,
  link,
  readNode,
  termContents,
  termsOf,
  text,
  translations,
  usedTerms,
} from "@/lib/content";

import type { Card, Cards, PaginaQuery } from "./query";

// I file di ogni indirizzo, home compresa: il tipo e i campi della query Pagina con meno strati. Termini e relazioni
// sono indirizzi, e ciò che il CMS calcola lo ricava `src/lib/content.ts`

const uris = z.array(z.string()).default([]);
const seo = z.strictObject({ title: text, metaDesc: text }).prefault({});

/** Un gruppo, un ripetitore o un campo che il file non scrive: vale `null`, come nel CMS */
function optional<Schema extends z.ZodType>(schema: Schema) {
  return schema.nullable().default(null);
}

/** Una galleria: le immagini nel file, `{ nodes }` nella query */
const gallery = optional(z.array(image)).transform((images) => images && { nodes: images.map(({ node }) => node) });

const pageFile = z.strictObject({
  type: z.literal("Page"),
  title: z.string().min(1),
  /** Il template per nome, come `templateName` */
  template: z.string().min(1),
  seo,
  translations,
  hero: z
    .strictObject({
      titolo: z.string().min(1),
      sottotitolo: text,
      immagine: image.nullable().default(null),
      cta: link.nullable().default(null),
    })
    .nullable()
    .default(null),
  contenuto: z.strictObject({ testo: text }).nullable().default(null),
  sede: optional(z.strictObject({ titolo: text, testo: text, immagine: optional(image) })),
  domande: optional(
    z.strictObject({
      titolo: text,
      elenco: optional(z.array(z.strictObject({ domanda: z.string().min(1), risposta: z.string().min(1) }))),
    }),
  ),
  // Le sezioni della Home (§3 del piano)
  collage: optional(z.strictObject({ immagini: gallery })),
  manifesto: optional(z.strictObject({ testo: text })),
  numeri: optional(
    z.strictObject({
      titolo: text,
      elenco: optional(z.array(z.strictObject({ valore: z.number(), etichetta: text }))),
    }),
  ),
  servizi: optional(
    z.strictObject({
      titolo: text,
      elenco: optional(
        z.array(
          z.strictObject({ titolo: z.string().min(1), testo: text, immagine: optional(image), link: optional(link) }),
        ),
      ),
    }),
  ),
  metodo: optional(
    z.strictObject({
      titolo: text,
      passi: optional(z.array(z.strictObject({ titolo: z.string().min(1), testo: text }))),
    }),
  ),
  visione: optional(z.strictObject({ titolo: text, testo: text, immagine: optional(image) })),
  parole: optional(
    z.strictObject({ righe: optional(z.array(z.strictObject({ testo: z.string().min(1), immagine: optional(image) }))) }),
  ),
  lavori: optional(
    z.strictObject({
      titolo: text,
      elenco: optional(z.array(z.strictObject({ titolo: z.string().min(1), testo: text, immagine: optional(image) }))),
    }),
  ),
  galleria: optional(z.strictObject({ immagini: gallery })),
  marchio: optional(z.strictObject({ parola: text, immagine: optional(image) })),
  clienti: optional(z.strictObject({ righe: optional(z.array(z.strictObject({ testo: z.string().min(1) }))) })),
  recensioni: optional(
    z.strictObject({
      titolo: text,
      elenco: optional(z.array(z.strictObject({ testo: z.string().min(1), nome: z.string().min(1), ruolo: text }))),
    }),
  ),
  /** Gli articoli come indirizzi, nell'ordine scelto */
  dalBlog: optional(z.strictObject({ titolo: text, articoli: optional(z.array(z.string())) })),
  invito: optional(z.strictObject({ titolo: text, nascosto: text, cta: optional(link), secondaria: optional(link) })),
});

const postFile = z.strictObject({
  type: z.literal("Post"),
  title: z.string().min(1),
  date: dateGmt,
  seo,
  translations,
  featuredImage: image.nullable().default(null),
  categories: uris,
  tags: uris,
  // Il template Articolo ha la sezione `articolo`: c'è sempre, anche vuota
  articolo: z
    .strictObject({
      sommario: text,
      testo: text,
      galleria: gallery,
      correlati: z.array(z.string()).nullable().default(null),
    })
    .prefault({}),
});

const archiveFile = z.strictObject({ type: z.literal("ContentType"), label: z.string().min(1) });

const termFile = z.strictObject({
  type: z.enum(["Category", "Tag"]),
  name: z.string().min(1),
  translations,
});

const fileSchema = z.discriminatedUnion("type", [pageFile, postFile, archiveFile, termFile]);

/** Le schede degli articoli: quello senza file manca, come un contenuto eliminato */
function cards(uris: string[]): Card[] {
  return uris.flatMap((uri) => {
    const post = readNode(uri, postFile);
    return post
      ? [{ uri, title: post.title, featuredImage: post.featuredImage, articolo: { sommario: post.articolo.sommario } }]
      : [];
  });
}

/** Una pagina di schede dagli indirizzi che `src/lib/content.ts` ha scelto */
function cardsPage({ pageInfo, uris }: { pageInfo: Cards["pageInfo"]; uris: string[] }): Cards {
  return { pageInfo, nodes: cards(uris) };
}

/** Il nodo dell'indirizzo padre: archivi e termini col loro nome, gli altri solo col tipo */
function parent(uri: string): PaginaQuery["genitore"] {
  const file = readNode(parentOf(uri), fileSchema);
  switch (file?.type) {
    case undefined:
      return null;
    case "ContentType":
      return { __typename: file.type, label: file.label };
    case "Category":
    case "Tag":
      return { __typename: file.type, name: file.name };
    case "Page":
    case "Post":
      return { __typename: file.type };
  }
}

/** Il nodo dell'indirizzo, col ramo del suo tipo */
function node(uri: string, after: string | null): PaginaQuery["nodeByUri"] {
  const file = readNode(uri, fileSchema);
  switch (file?.type) {
    case undefined:
      return null;
    case "Page":
      return {
        __typename: "Page",
        title: file.title,
        template: { templateName: file.template },
        seo: file.seo,
        translations: file.translations,
        ancestors: {
          nodes: ancestorsOf(uri).flatMap((ancestor) => {
            const page = readNode(ancestor, pageFile);
            return page ? [{ uri: ancestor, title: page.title }] : [];
          }),
        },
        hero: file.hero,
        contenuto: file.contenuto,
        sede: file.sede,
        domande: file.domande,
        collage: file.collage,
        manifesto: file.manifesto,
        numeri: file.numeri,
        servizi: file.servizi,
        metodo: file.metodo,
        visione: file.visione,
        parole: file.parole,
        lavori: file.lavori,
        galleria: file.galleria,
        marchio: file.marchio,
        clienti: file.clienti,
        recensioni: file.recensioni,
        dalBlog: file.dalBlog && {
          titolo: file.dalBlog.titolo,
          articoli: file.dalBlog.articoli && {
            nodes: cards(file.dalBlog.articoli).map(({ uri, title, featuredImage }) => ({ uri, title, featuredImage })),
          },
        },
        invito: file.invito,
      };
    case "Post":
      return {
        __typename: "Post",
        title: file.title,
        dateGmt: file.date,
        // Un file non sa quando è cambiato: vale la pubblicazione
        modifiedGmt: file.date,
        seo: file.seo,
        translations: file.translations,
        featuredImage: file.featuredImage,
        categories: { nodes: termsOf(file.categories) },
        tags: { nodes: termsOf(file.tags) },
        articolo: {
          sommario: file.articolo.sommario,
          testo: file.articolo.testo,
          galleria: file.articolo.galleria,
          correlati: file.articolo.correlati && { nodes: cards(file.articolo.correlati) },
        },
      };
    case "ContentType":
      return { __typename: "ContentType", label: file.label, contentNodes: cardsPage(archiveContents(uri, after)) };
    case "Category":
    case "Tag":
      return {
        __typename: file.type,
        name: file.name,
        translations: file.translations,
        posts: cardsPage(termContents(file.type === "Category" ? "categories" : "tags", uri, after)),
      };
  }
}

/** La query `Pagina` dai file: lo stesso risultato del CMS, cursori a parte (lo prova il test di parità) */
export function readPagina(uri: string, after: string | null = null): PaginaQuery {
  return {
    nodeByUri: node(uri, after),
    genitore: parent(uri),
    categories: { nodes: usedTerms("categories", localeOf(uri)) },
  };
}
