import { getMessages } from "next-intl/server";

import { routing } from "@/i18n/routing";
import { contentUris } from "@/lib/content";
import { usesCms } from "@/lib/env";
import { afConsole } from "@/lib/af-console";

import { TERM_URIS, type TermUrisQuery, URIS, type UrisQuery } from "./query";

/** Un indirizzo del sito, con la data dell'ultima modifica in UTC quando la fonte la conosce */
export type SiteUri = { uri: string; modified: string | null };

type Connection<Node> = { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: Node[] };

/** Ogni nodo di una connection, una pagina dopo l'altra */
async function everyNode<Node>(page: (after: string | null) => Promise<Connection<Node>>): Promise<Node[]> {
  const nodes: Node[] = [];
  let after: string | null = null;
  do {
    const connection: Connection<Node> = await page(after);
    nodes.push(...connection.nodes);
    after = connection.pageInfo.hasNextPage ? connection.pageInfo.endCursor : null;
  } while (after);
  return nodes;
}

/**
 * Gli indirizzi del sito (D4). Dal CMS i contenuti con la loro ultima modifica e i termini con dei contenuti; gli
 * archivi l'API non li elenca, quindi vengono dalle voci interne dei menu di `messages/`, dove un sito li mette. Senza
 * CMS tutti i file, archivi compresi, senza data: un file non sa quando è cambiato. Li usano `generateStaticParams` del
 * catch-all e la sitemap
 */
export async function loadUris(): Promise<SiteUri[]> {
  if (!usesCms()) return contentUris().map((uri) => ({ uri, modified: null }));

  const [contents, terms, menus] = await Promise.all([
    everyNode(async (after) => (await afConsole<UrisQuery>(URIS, { after }, ["posts"])).contentNodes),
    everyNode(async (after) => (await afConsole<TermUrisQuery>(TERM_URIS, { after }, ["posts", "taxonomies"])).terms),
    Promise.all(routing.locales.map((locale) => getMessages({ locale }))),
  ]);
  const uris = new Map<string, string | null>();
  for (const { uri, modifiedGmt } of contents) if (uri) uris.set(uri, modifiedGmt);
  for (const { uri } of terms) if (uri) uris.set(uri, null);
  for (const { navigation } of menus) {
    for (const { href } of Object.values(navigation).flatMap((menu) => Object.values(menu))) {
      if (href.startsWith("/") && !uris.has(href)) uris.set(href, null);
    }
  }
  return [...uris].map(([uri, modified]) => ({ uri, modified }));
}
