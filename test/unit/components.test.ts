import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

// Ogni componente lavora in una sezione vera di «Demo» (D15): uno che nessuna pagina usa trova la sua sezione, o si
// toglie

/** I file `.ts` e `.tsx` di una cartella, sottocartelle comprese */
function sources(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => path.join(dir, file));
}

/**
 * I file di `src/` che un file importa per usarli, non solo per i tipi: con `@/` o con un percorso relativo, anche con
 * `import()`, come i componenti di `lazy.ts`
 */
function imports(file: string): string[] {
  const code = readFileSync(file, "utf8");
  const found = [
    ...code.matchAll(/^import (?!type )[^;]*?from "(@\/|\.{1,2}\/)([^"]+)";/gm),
    ...code.matchAll(/\bimport\("(@\/|\.{1,2}\/)([^"]+)"\)/g),
  ];
  return found.flatMap(([, prefix, rest]) => {
    const base = prefix === "@/" ? path.join("src", rest ?? "") : path.join(path.dirname(file), prefix ?? "", rest ?? "");
    return [`${base}.tsx`, `${base}.ts`].filter((candidate) => existsSync(candidate));
  });
}

describe("src/components/ (D15)", () => {
  it("ogni file è usato da una rotta o da un template, anche attraverso un altro componente", () => {
    const queue = [...sources("src/app"), ...sources("src/templates")];
    const used = new Set(queue);
    // L'elenco cresce mentre si legge: ogni file importato si legge a sua volta
    for (const file of queue) {
      for (const next of imports(file)) {
        if (used.has(next)) continue;
        used.add(next);
        queue.push(next);
      }
    }
    expect(sources("src/components").filter((file) => !used.has(file))).toEqual([]);
  });
});
