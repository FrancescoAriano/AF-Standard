import { z } from "zod";

import {
  archiveContents,
  dateGmt,
  image,
  link,
  readNode,
  termContents,
  termsOf,
  text,
  translations,
} from "@/lib/content";

import type { Card, PaginaQuery } from "./query";

// I file di ogni indirizzo tranne la home: il tipo e i campi della query Pagina con meno strati. Termini e relazioni
// sono indirizzi, e ciò che il CMS calcola lo ricava `src/lib/content.ts`

const uris = z.array(z.string()).default([]);
const seo = z.strictObject({ title: text }).prefault({});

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

/** La query `Pagina` dai file: lo stesso risultato del CMS (lo prova il test di parità) */
export function readPagina(uri: string): PaginaQuery {
  const file = readNode(uri, fileSchema);
  switch (file?.type) {
    case undefined:
      return { nodeByUri: null };
    case "Page":
      return {
        nodeByUri: {
          __typename: "Page",
          title: file.title,
          template: { templateName: file.template },
          seo: file.seo,
          translations: file.translations,
          hero: file.hero,
          contenuto: file.contenuto,
        },
      };
    case "Post":
      return {
        nodeByUri: {
          __typename: "Post",
          title: file.title,
          dateGmt: file.date,
          seo: file.seo,
          translations: file.translations,
          featuredImage: file.featuredImage,
          categories: { nodes: termsOf(file.categories) },
          tags: { nodes: termsOf(file.tags) },
          articolo: {
            testo: file.articolo.testo,
            correlati: file.articolo.correlati && { nodes: cards(file.articolo.correlati) },
          },
        },
      };
    case "ContentType":
      return {
        nodeByUri: { __typename: "ContentType", label: file.label, contentNodes: { nodes: cards(archiveContents(uri)) } },
      };
    case "Category":
    case "Tag":
      return {
        nodeByUri: {
          __typename: file.type,
          name: file.name,
          translations: file.translations,
          posts: { nodes: cards(termContents(file.type === "Category" ? "categories" : "tags", uri)) },
        },
      };
  }
}
