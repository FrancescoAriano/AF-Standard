import { timingSafeEqual } from "node:crypto";

import { revalidateTag } from "next/cache";
import { z } from "zod";

import { cmsEnv, usesCms } from "@/lib/env";
import { AF_CONSOLE_TAGS, type AfConsoleTag } from "@/lib/af-console";

const bodySchema = z.object({ tags: z.array(z.string()) });

const isTag = (tag: string): tag is AfConsoleTag => AF_CONSOLE_TAGS.some((known) => known === tag);

/**
 * Il webhook del CMS (§12 di `../AF-Console/docs/frontend.md`): scade subito le aree che una modifica ha scritto (D5)
 */
export async function POST(request: Request) {
  if (!usesCms()) return new Response("Il sito non legge il CMS", { status: 404 });

  const expected = Buffer.from(`Bearer ${cmsEnv().AF_CONSOLE_WEBHOOK_SECRET}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  // A tempo costante, e solo a lunghezze uguali: `timingSafeEqual` lancia su buffer diversi
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return new Response("Non autorizzato", { status: 401 });
  }

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  // Un tag che il sito non conosce si ignora: il CMS può aggiungere aree prima che il sito le usi
  const tags = body.success ? body.data.tags.filter(isTag) : [];
  if (!tags.length) return new Response("Nessun tag da aggiornare", { status: 400 });

  // Con `expire: 0` la prima visita dopo la modifica aspetta i dati nuovi: a chi ha salvato basta ricaricare
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return Response.json({ revalidated: tags });
}
