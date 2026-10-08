import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { register } from "@/instrumentation";
import { usesCms, validateEnv } from "@/lib/env";

const CMS = {
  HELLOCMS_URL: "http://localhost:3001",
  HELLOCMS_KEY: "hcms_chiave",
  HELLOCMS_WEBHOOK_SECRET: "segreto",
};

function stubEnv(env: Record<string, string>): void {
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("l'ambiente", () => {
  it("col CMS vuole chiave e segreto", () => {
    stubEnv({ ...CMS, HELLOCMS_KEY: "" });
    expect(usesCms()).toBe(true);
    expect(validateEnv).toThrow(/HELLOCMS_KEY/);

    stubEnv(CMS);
    expect(validateEnv).not.toThrow();
  });

  it("senza CMS vuole content/site.json, e non le variabili del CMS", () => {
    stubEnv({ HELLOCMS_URL: "", HELLOCMS_KEY: "", HELLOCMS_WEBHOOK_SECRET: "" });
    expect(usesCms()).toBe(false);
    expect(validateEnv).not.toThrow();

    vi.spyOn(process, "cwd").mockReturnValue(mkdtempSync(path.join(tmpdir(), "hellostandard-")));
    expect(validateEnv).toThrow(/content\/site\.json/);
  });

  it("si valida all'avvio del server Node", async () => {
    stubEnv({ ...CMS, HELLOCMS_KEY: "", NEXT_RUNTIME: "nodejs" });
    await expect(register()).rejects.toThrow(/HELLOCMS_KEY/);

    vi.stubEnv("NEXT_RUNTIME", "edge");
    await expect(register()).resolves.toBeUndefined();
  });
});
