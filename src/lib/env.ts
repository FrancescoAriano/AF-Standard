import { existsSync } from "node:fs";
import path from "node:path";

import { z } from "zod";

/** Le variabili del CMS, che servono solo col CMS (D4) */
const cmsSchema = z.object({
  HELLOCMS_URL: z.url(),
  HELLOCMS_KEY: z.string().startsWith("hcms_"),
  HELLOCMS_WEBHOOK_SECRET: z.string().min(1),
});

/**
 * Con `HELLOCMS_URL` il sito legge il CMS, senza legge `content/` (D4). È la sola scelta della fonte, e la si fa solo
 * nei quattro posti del piano: il `load.ts` di ogni query, il webhook, l'invio dei moduli e `validateEnv()` qui sotto
 * (lo prova test/unit/queries.test.ts)
 */
export function usesCms(): boolean {
  return Boolean(process.env.HELLOCMS_URL);
}

/** Le variabili del CMS, già validate all'avvio da `validateEnv()` */
export function cmsEnv(): z.infer<typeof cmsSchema> {
  return cmsSchema.parse(process.env);
}

/** All'avvio (`src/instrumentation.ts`): un ambiente sbagliato ferma il server, invece di sbagliare alla prima pagina */
export function validateEnv(): void {
  if (usesCms()) {
    const result = cmsSchema.safeParse(process.env);
    if (!result.success) {
      throw new Error(`Variabili d'ambiente del CMS mancanti o non valide:\n${z.prettifyError(result.error)}`);
    }
  } else if (!existsSync(path.join(process.cwd(), "content", "site.json"))) {
    throw new Error("Senza HELLOCMS_URL il sito legge content/, ma content/site.json non c'è");
  }
}
