import type { Locale } from "next-intl";

import { usesCms } from "@/lib/env";
import { hellocms } from "@/lib/hellocms";

import { readLayout } from "./content";
import { LAYOUT, type LayoutQuery } from "./query";

/** La query `Layout` di una lingua dal CMS o da `content/`, con lo stesso tipo (D4) */
export async function loadLayout(locale: Locale): Promise<LayoutQuery> {
  if (!usesCms()) return readLayout(locale);
  return hellocms<LayoutQuery>(LAYOUT, { language: locale.toUpperCase() }, ["project", "details", "posts", "media"]);
}
