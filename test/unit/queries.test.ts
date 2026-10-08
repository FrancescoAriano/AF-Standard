import { globSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

/** I posti dove si sceglie la fonte dei dati (D4): il `load.ts` di ogni query, il webhook, i moduli, l'ambiente */
const SOURCE_CHOICE = [/\/load\.ts$/, /^src\/app\/api\/revalidate\/route\.ts$/, /^src\/lib\/form-action\.ts$/, /^src\/lib\/env\.ts$/];

const queryFiles = globSync("src/**/query.ts");

describe("query.ts (D3)", () => {
  it("ce n'è almeno uno", () => {
    expect(queryFiles.length).toBeGreaterThan(0);
  });

  it.each(queryFiles)("%s ha solo query con un nome, senza frammenti con nome, e non importa niente", async (file) => {
    const source = readFileSync(file, "utf8");
    expect(source).not.toMatch(/^import (?!type )/m);

    const exported = Object.values(await import(/* @vite-ignore */ path.resolve(file)));
    expect(exported.length).toBeGreaterThan(0);
    for (const query of exported) {
      expect(typeof query).toBe("string");
      expect(query).toMatch(/^\s*(query|mutation) [A-Z]\w*[\s({]/);
      expect(query).not.toMatch(/\bfragment\b/);
    }
  });
});

describe("usesCms() (D4)", () => {
  it("si chiama solo nei quattro posti del piano", () => {
    const callers = globSync("src/**/*.{ts,tsx}").filter((file) => readFileSync(file, "utf8").includes("usesCms("));
    expect(callers.filter((file) => !SOURCE_CHOICE.some((place) => place.test(file)))).toEqual([]);
  });
});
