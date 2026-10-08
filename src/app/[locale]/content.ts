import { z } from "zod";

import { readContent } from "@/lib/content";

import type { LayoutQuery } from "./query";

// `content/site.json`: nome, indirizzo e anagrafica del sito. Ciò che manca vale `null`, come nel CMS
const text = z.string().min(1).nullable().default(null);
const link = z.url().nullable().default(null);
const office = z.strictObject({ address: text, zip: text, city: text, province: text }).nullable().default(null);

const siteSchema = z.strictObject({
  name: z.string().min(1),
  url: link,
  details: z.strictObject({
    legalName: text,
    vatNumber: text,
    email: z.email().nullable().default(null),
    phone: text,
    registeredOffice: office,
    operatingOffice: office,
    social: z
      .strictObject({
        facebook: link,
        instagram: link,
        linkedin: link,
        x: link,
        youtube: link,
        telegram: link,
        tiktok: link,
        whatsapp: link,
      })
      .prefault({}),
  }),
});

export function readLayout(): LayoutQuery {
  const { name, url, details } = readContent("site.json", siteSchema);
  return { generalSettings: { title: name, url }, details };
}
