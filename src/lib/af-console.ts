import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { cmsEnv } from "./env";

/** Le aree del webhook (§12 di `../AF-Console/docs/frontend.md`): ogni chiamata dichiara tutte quelle che legge */
export const AF_CONSOLE_TAGS = ["posts", "taxonomies", "media", "details", "project"] as const;

export type AfConsoleTag = (typeof AF_CONSOLE_TAGS)[number];

type GraphqlResponse<T> = { data?: T | null; errors?: { message: string }[] };

/**
 * Una query all'API del CMS, in cache finché il webhook non ne scade le aree (D5). Il tipo della risposta è quello
 * scritto a mano nel `query.ts` della rotta (D3): l'API valida la query, il test di parità i tipi
 */
export async function afConsole<T>(query: string, variables: Record<string, unknown>, tags: AfConsoleTag[]): Promise<T> {
  "use cache";
  cacheLife("max");
  cacheTag(...tags);
  return request<T>(query, variables);
}

/** Una mutation, fuori dalla cache e senza aree: `submitForm` dei moduli (D8) */
export async function afConsoleMutation<T>(mutation: string, variables: Record<string, unknown>): Promise<T> {
  return request<T>(mutation, variables);
}

/**
 * Quanto si aspetta il CMS, in millisecondi: oltre, la richiesta fallisce e non resta in cache. Senza, un CMS che non
 * risponde terrebbe ferme la build, la rigenerazione di una pagina, il webhook e i moduli
 */
const TIMEOUT = 10_000;

async function request<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const { AF_CONSOLE_URL, AF_CONSOLE_KEY } = cmsEnv();
  const response = await fetch(`${AF_CONSOLE_URL}/api/graphql`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // Una query non valida risponde 400 invece di 200 con `errors` (§2 di frontend.md)
      accept: "application/graphql-response+json",
      authorization: `Bearer ${AF_CONSOLE_KEY}`,
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(TIMEOUT),
  });

  // Un 503 può arrivare senza JSON: vale come una risposta senza `data`
  const result: GraphqlResponse<T> = await response.json().catch(() => ({}));
  if (!response.ok || result.errors?.length || !result.data) {
    throw new Error(result.errors?.[0]?.message ?? `AF Console ha risposto ${response.status}`);
  }
  return result.data;
}
