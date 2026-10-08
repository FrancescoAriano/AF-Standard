"use server";

import { getTranslations } from "next-intl/server";
import { z } from "zod";

import { localeOf } from "@/i18n/routing";
import { cardsProps } from "@/templates/props";

import { loadPagina } from "./load";

// «Mostra altri» (D6): la pagina dopo il cursore, con la stessa query Pagina in cache, così la pagina resta statica.
// Arriva dal browser, quindi si valida. La lingua è quella dell'indirizzo, perché `next/root-params` qui non vale

const args = z.tuple([
  // Un indirizzo del sito, con la barra finale: `/en/blog/`
  z.string().max(2000).regex(/^\/([^/?#]+\/)*$/),
  z.string().min(1).max(200),
]);

/** Le schede dopo il cursore di un archivio o di un termine, il cursore dopo, e l'annuncio per i lettori di schermo */
export async function loadMore(uri: string, after: string) {
  const [path, cursor] = args.parse([uri, after]);
  const { nodeByUri: node } = await loadPagina(path, cursor);
  if (!node || node.__typename === "Page" || node.__typename === "Post") throw new Error(`${path} non è un archivio`);

  const { items, cursor: next } = cardsProps(node);
  const t = await getTranslations({ locale: localeOf(path), namespace: "archive" });
  return { items, cursor: next, status: t("loaded", { count: items.length }) };
}
