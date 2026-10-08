import { contentUris } from "@/lib/content";
import { usesCms } from "@/lib/env";
import { hellocms } from "@/lib/hellocms";

import { URIS, type UrisQuery } from "./query";

/**
 * Gli indirizzi del sito: dal CMS i contenuti a pagine di 100 e i termini con dei contenuti, senza CMS tutti i file,
 * archivi compresi (D4). Li usano `generateStaticParams` del catch-all e la sitemap
 */
export async function loadUris(): Promise<string[]> {
  if (!usesCms()) return contentUris();

  const uris = new Set<string>();
  let after: string | null = null;
  do {
    const { contentNodes, terms }: UrisQuery = await hellocms<UrisQuery>(URIS, { after }, ["posts", "taxonomies"]);
    // ponytail: i termini sono i primi 100, ripetuti a ogni pagina; oltre, si paginano come i contenuti
    for (const { uri } of [...contentNodes.nodes, ...terms.nodes]) if (uri) uris.add(uri);
    after = contentNodes.pageInfo.hasNextPage ? contentNodes.pageInfo.endCursor : null;
  } while (after);
  return [...uris];
}
