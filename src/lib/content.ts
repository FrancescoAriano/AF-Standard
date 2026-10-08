import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";

import { z } from "zod";

/**
 * Senza CMS: un file di `content/`, validato con lo schema del `content.ts` che lo legge (D4). Un file sbagliato
 * ferma la build, che li legge tutti, e non arriva mai a una pagina in produzione
 */
export function readContent<Schema extends z.ZodType>(file: string, schema: Schema): z.output<Schema> {
  const result = schema.safeParse(JSON.parse(readFileSync(path.join(process.cwd(), "content", file), "utf8")));
  if (!result.success) throw new Error(`content/${file} non è valido:\n${z.prettifyError(result.error)}`);
  return result.data;
}
