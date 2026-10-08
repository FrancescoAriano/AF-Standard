import { usesCms } from "@/lib/env";
import { hellocms } from "@/lib/hellocms";

import { readPagina } from "./content";
import { PAGINA, type PaginaQuery } from "./query";

/** La query `Pagina` di un indirizzo dal CMS o da `content/`, con lo stesso tipo (D4) */
export async function loadPagina(uri: string): Promise<PaginaQuery> {
  return usesCms() ? hellocms<PaginaQuery>(PAGINA, { uri }, ["posts", "taxonomies", "media"]) : readPagina(uri);
}
