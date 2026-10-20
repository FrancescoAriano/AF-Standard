import { existsSync } from "node:fs";
import path from "node:path";

import { z } from "zod";

import { forms } from "./config";

/** Le variabili del CMS, che servono solo col CMS (D4) */
const cmsSchema = z.object({
  AF_CONSOLE_URL: z.url(),
  AF_CONSOLE_KEY: z.string().startsWith("afc_"),
  AF_CONSOLE_WEBHOOK_SECRET: z.string().min(1),
});

/** L'SMTP del sito e il mittente delle email dei moduli (D8) */
const mailSchema = z.object({
  SMTP_URL: z.url({ protocol: /^smtps?$/ }),
  MAIL_FROM: z.string().min(1),
});

/**
 * Con `AF_CONSOLE_URL` il sito legge il CMS, senza legge `content/` (D4). È la sola scelta della fonte, e la si fa solo
 * nei quattro posti del piano: il `load.ts` di ogni query, il webhook, l'invio dei moduli e `validateEnv()` qui sotto
 * (lo prova test/unit/queries.test.ts)
 */
export function usesCms(): boolean {
  return Boolean(process.env.AF_CONSOLE_URL);
}

/** Le variabili del CMS, già validate all'avvio da `validateEnv()` */
export function cmsEnv(): z.infer<typeof cmsSchema> {
  return cmsSchema.parse(process.env);
}

/** L'SMTP, già validato all'avvio; `null` senza `SMTP_URL`, che fuori produzione manda le email in console (D8) */
export function mailEnv(): z.infer<typeof mailSchema> | null {
  return process.env.SMTP_URL ? mailSchema.parse(process.env) : null;
}

/**
 * L'indirizzo di produzione che Vercel dà alla build e alle funzioni (`VERCEL_PROJECT_PRODUCTION_URL`, un host senza
 * protocollo): il dominio del cliente o, prima, `progetto.vercel.app`; fuori da Vercel `null`. Fa da indirizzo del sito
 * quando il CMS o `content/site.json` non lo hanno, come fa Next per l'immagine di condivisione (D9). Vercel sceglie il
 * dominio più corto: col sito su `www` e il dominio nudo che rimanda lì, sceglie quello che rimanda, e canonici e
 * sitemap porterebbero a un redirect. Per questo, col dominio, l'indirizzo va scritto (`url`), e questo resta per le
 * prime deployment su `vercel.app`
 */
export function productionUrl(): string | null {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return host ? `https://${z.hostname().parse(host)}` : null;
}

function check<Schema extends z.ZodType>(schema: Schema, title: string): void {
  const result = schema.safeParse(process.env);
  if (!result.success) throw new Error(`${title} mancanti o non valide:\n${z.prettifyError(result.error)}`);
}

/** All'avvio (`src/instrumentation.ts`): un ambiente sbagliato ferma il server, invece di sbagliare alla prima pagina */
export function validateEnv(): void {
  if (usesCms()) {
    check(cmsSchema, "Variabili d'ambiente del CMS");
  } else {
    if (!existsSync(path.join(process.cwd(), "content", "site.json"))) {
      throw new Error("Senza AF_CONSOLE_URL il sito legge content/, ma content/site.json non c'è");
    }
    // Senza CMS un messaggio sono le sue email: un modulo senza avviso lo perderebbe
    for (const [slug, { emails }] of Object.entries(forms)) {
      if (!Object.values(emails).some((email) => "to" in email)) {
        throw new Error(`Senza AF_CONSOLE_URL ogni modulo vuole un avviso (to), e «${slug}» non ce l'ha`);
      }
    }
  }

  // In produzione le email partono davvero; fuori, senza SMTP_URL, finiscono in console
  const sendsEmails = Object.values(forms).some(({ emails }) => Object.keys(emails).length > 0);
  if (sendsEmails && (process.env.NODE_ENV === "production" || process.env.SMTP_URL)) {
    check(mailSchema, "Variabili d'ambiente delle email");
  }
}
