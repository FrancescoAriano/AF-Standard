import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { register } from "@/instrumentation";
import { forms } from "@/lib/config";
import { usesCms, validateEnv } from "@/lib/env";

const CMS = {
  AF_CONSOLE_URL: "http://localhost:3001",
  AF_CONSOLE_KEY: "afc_chiave",
  AF_CONSOLE_WEBHOOK_SECRET: "segreto",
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
    stubEnv({ ...CMS, AF_CONSOLE_KEY: "" });
    expect(usesCms()).toBe(true);
    expect(validateEnv).toThrow(/AF_CONSOLE_KEY/);

    stubEnv({ ...CMS, AF_CONSOLE_WEBHOOK_SECRET: "" });
    expect(validateEnv).toThrow(/AF_CONSOLE_WEBHOOK_SECRET/);

    // La chiave col prefisso di prima, `hcms_`, non passa
    stubEnv({ ...CMS, AF_CONSOLE_KEY: "hcms_chiave" });
    expect(validateEnv).toThrow(/AF_CONSOLE_KEY/);

    stubEnv(CMS);
    expect(validateEnv).not.toThrow();
  });

  it("senza CMS vuole content/site.json, e non le variabili del CMS", () => {
    stubEnv({ AF_CONSOLE_URL: "", AF_CONSOLE_KEY: "", AF_CONSOLE_WEBHOOK_SECRET: "" });
    expect(usesCms()).toBe(false);
    expect(validateEnv).not.toThrow();

    vi.spyOn(process, "cwd").mockReturnValue(mkdtempSync(path.join(tmpdir(), "af-standard-")));
    expect(validateEnv).toThrow(/content\/site\.json/);
  });

  it("senza CMS vuole un avviso per ogni modulo", () => {
    stubEnv({ AF_CONSOLE_URL: "" });
    const emails = forms.contatti.emails;
    forms.contatti.emails = { confirm: { toField: "email" } };
    try {
      expect(validateEnv).toThrow(/contatti/);
    } finally {
      forms.contatti.emails = emails;
    }
  });

  it("in produzione vuole l'SMTP e il mittente delle email", () => {
    stubEnv({ ...CMS, NODE_ENV: "production", SMTP_URL: "", MAIL_FROM: "" });
    expect(validateEnv).toThrow(/SMTP_URL/);

    stubEnv({ SMTP_URL: "https://smtp.example.com", MAIL_FROM: "Demo <sito@demo.example>" });
    expect(validateEnv).toThrow(/SMTP_URL/);

    stubEnv({ SMTP_URL: "smtps://utente:password@smtp.example.com:465" });
    expect(validateEnv).not.toThrow();

    // Fuori produzione, senza SMTP_URL, le email finiscono in console
    stubEnv({ NODE_ENV: "development", SMTP_URL: "", MAIL_FROM: "" });
    expect(validateEnv).not.toThrow();
  });

  it("si valida all'avvio del server Node", async () => {
    stubEnv({ ...CMS, AF_CONSOLE_KEY: "", NEXT_RUNTIME: "nodejs" });
    await expect(register()).rejects.toThrow(/AF_CONSOLE_KEY/);

    vi.stubEnv("NEXT_RUNTIME", "edge");
    await expect(register()).resolves.toBeUndefined();
  });
});
