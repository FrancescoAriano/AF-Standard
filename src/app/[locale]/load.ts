import { usesCms } from "@/lib/env";
import { hellocms } from "@/lib/hellocms";

import { readLayout } from "./content";
import { LAYOUT, type LayoutQuery } from "./query";

/** La query `Layout` dal CMS o da `content/`, con lo stesso tipo (D4) */
export async function loadLayout(): Promise<LayoutQuery> {
  return usesCms() ? hellocms<LayoutQuery>(LAYOUT, {}, ["project", "details"]) : readLayout();
}
