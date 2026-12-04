import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loadMore } from "@/app/[locale]/[[...uri]]/actions";

// Fuori da Next la richiesta di next-intl non c'è: l'annuncio qui è la sua chiave, con la lingua e il numero
vi.mock("next-intl/server", () => ({
  getTranslations:
    async ({ locale }: { locale: string }) =>
    (key: string, { count }: { count: number }) =>
      `${locale} ${key} ${count}`,
}));

beforeEach(() => {
  vi.stubEnv("AF_CONSOLE_URL", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("«Mostra altri» (D6)", () => {
  it("rifiuta ciò che non è un indirizzo del sito, con la barra finale, e un cursore", async () => {
    for (const uri of ["https://example.com/", "//example.com/", "/blog", "/blog/?pagina=2", "/blog/#fondo"]) {
      await expect(loadMore(uri, "12"), uri).rejects.toThrow();
    }
    await expect(loadMore("/blog/", "")).rejects.toThrow();
    await expect(loadMore("/blog/", "1".repeat(201))).rejects.toThrow();
  });

  it("vuole un archivio o un termine, e un cursore suo", async () => {
    await expect(loadMore("/contatti/", "12")).rejects.toThrow("/contatti/ non è un archivio");
    await expect(loadMore("/blog/nuova-sede/", "12")).rejects.toThrow("non è un archivio");
    await expect(loadMore("/non-esiste/", "12")).rejects.toThrow("non è un archivio");
    await expect(loadMore("/blog/", "dodici")).rejects.toThrow("Cursore non valido");
  });

  it("dà le schede dopo il cursore, e l'annuncio nella lingua dell'indirizzo", async () => {
    // «Demo» ha 13 articoli, 12 per pagina: dopo i primi ne resta uno, e nessun'altra pagina
    const more = await loadMore("/blog/", "12");
    expect(more.items).toHaveLength(1);
    expect(more.items[0].href).toMatch(/^\/blog\/[^/]+\/$/);
    expect(more.cursor).toBeNull();
    expect(more.status).toBe("it loaded 1");

    expect((await loadMore("/en/blog/", "12")).status).toMatch(/^en loaded \d+$/);
  });
});
