import { localeOf, parentOf } from "@/i18n/routing";
import { usesCms } from "@/lib/env";
import { afConsole } from "@/lib/af-console";

import { readPagina } from "./content";
import { PAGINA, type PaginaQuery } from "./query";

/**
 * La query `Pagina` di un indirizzo dal CMS o da `content/`, con lo stesso tipo (D4). Padre e lingua vengono
 * dall'indirizzo; `after` è il cursore di «Mostra altri»
 */
export async function loadPagina(uri: string, after: string | null = null): Promise<PaginaQuery> {
  if (!usesCms()) return readPagina(uri, after);
  const variables = { uri, parent: parentOf(uri), language: localeOf(uri).toUpperCase(), after };
  return afConsole<PaginaQuery>(PAGINA, variables, ["posts", "taxonomies", "media"]);
}
