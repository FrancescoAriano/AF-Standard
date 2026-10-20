import { readFileSync } from "node:fs";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sendForm } from "@/lib/form-action";
import { ELAPSED, fieldErrors, type FormState, TRAP, valuesSchema } from "@/lib/form-schema";
import { emailHtml, schemaFields } from "@/lib/forms";
import { afConsoleMutation } from "@/lib/af-console";
import { SUBMIT_FORM } from "@/lib/query";

// Fuori da Next la richiesta di next-intl non c'è: i messaggi di una lingua si leggono dal suo file
vi.mock("next-intl/server", async () => {
  const fs = await import("node:fs");
  return {
    getMessages: async ({ locale }: { locale: string }) => JSON.parse(fs.readFileSync(`messages/${locale}.json`, "utf8")),
  };
});
vi.mock("@/lib/af-console", () => ({ afConsoleMutation: vi.fn() }));

const IDLE: FormState = { status: "idle" };

const CONTACT = {
  name: "Anna Verdi",
  email: "anna@example.com",
  phone: "",
  message: "Vorrei un incontro\r\nla prossima settimana",
  privacy: "on",
};

/** Il modulo come lo manda il browser, compilato in cinque secondi */
function formData(values: Record<string, string>): FormData {
  const data = new FormData();
  data.set(ELAPSED, "5000");
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

// Senza SMTP_URL le email finiscono in console: lì le legge il test
const info = vi.spyOn(console, "info").mockImplementation(() => {});
const error = vi.spyOn(console, "error").mockImplementation(() => {});

beforeEach(() => {
  vi.stubEnv("AF_CONSOLE_URL", "");
  vi.stubEnv("SMTP_URL", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("lo schema dei valori (D8)", () => {
  it("dà gli errori nella lingua del visitatore", async () => {
    const schema = valuesSchema(await schemaFields("preventivo", "en"));
    const result = schema.safeParse({
      name: " ",
      email: "john@",
      service: "altro",
      budget: "8k",
      start: "2026-02-30",
      message: "x".repeat(2001),
      privacy: "",
    });
    expect(fieldErrors(result.error ?? { issues: [] })).toEqual({
      name: "This field is required",
      email: "Enter a valid email address, like name@example.com",
      service: "Choose one of the options",
      budget: "Enter a number, like 1500",
      start: "Enter a valid date",
      message: "2,000 characters at most",
      privacy: "Tick the box to continue",
    });
  });

  it("toglie gli spazi intorno, conta un a capo di Windows come uno, e dà un campo vuoto come assente", async () => {
    const schema = valuesSchema(await schemaFields("preventivo", "it"));
    const message = `${"x".repeat(999)}\r\n${"x".repeat(1000)}`;
    expect(
      schema.parse({
        name: " John ",
        email: "john@example.com",
        service: "progettazione",
        budget: "",
        start: "2026-11-02",
        message,
        privacy: "on",
      }),
    ).toEqual({
      name: "John",
      email: "john@example.com",
      service: "progettazione",
      budget: undefined,
      start: "2026-11-02",
      message: message.replace("\r\n", "\n"),
      privacy: true,
    });
  });

  it("va nel browser, quindi da config.ts prende solo tipi", () => {
    expect(readFileSync("src/lib/form-schema.ts", "utf8")).not.toMatch(/^import (?!type ).*["']\.\/config["']/m);
  });
});

describe("sendForm (D8)", () => {
  it("lancia con un modulo o una lingua che il sito non ha", async () => {
    await expect(sendForm("altro", "it", IDLE, formData(CONTACT))).rejects.toThrow();
    await expect(sendForm("contatti", "fr", IDLE, formData(CONTACT))).rejects.toThrow();
  });

  it("col campo trappola pieno risponde come a un invio, e non manda niente", async () => {
    vi.stubEnv("AF_CONSOLE_URL", "http://localhost:3001");
    expect(await sendForm("contatti", "it", IDLE, formData({ ...CONTACT, [TRAP]: "https://spam.example" }))).toEqual({
      status: "sent",
    });
    expect(info).not.toHaveBeenCalled();
    expect(afConsoleMutation).not.toHaveBeenCalled();
  });

  it("prima di un secondo, o senza il tempo di compilazione, risponde come a un invio e non manda niente", async () => {
    vi.stubEnv("AF_CONSOLE_URL", "http://localhost:3001");
    const missing = formData(CONTACT);
    missing.delete(ELAPSED);
    for (const data of [formData({ ...CONTACT, [ELAPSED]: "300" }), formData({ ...CONTACT, [ELAPSED]: "x" }), missing]) {
      expect(await sendForm("contatti", "it", IDLE, data)).toEqual({ status: "sent" });
    }
    expect(info).not.toHaveBeenCalled();
    expect(afConsoleMutation).not.toHaveBeenCalled();
  });

  it("senza JavaScript il tempo di compilazione è vuoto, e il messaggio parte", async () => {
    expect(await sendForm("contatti", "it", IDLE, formData({ ...CONTACT, [ELAPSED]: "" }))).toEqual({ status: "sent" });
    expect(info).toHaveBeenCalledTimes(2);
  });

  it("rimanda gli errori accanto ai campi, coi valori, e non manda niente", async () => {
    vi.stubEnv("AF_CONSOLE_URL", "http://localhost:3001");
    expect(await sendForm("contatti", "it", IDLE, formData({ ...CONTACT, email: "anna@" }))).toEqual({
      status: "invalid",
      errors: { email: "Scrivi un indirizzo email valido, come nome@esempio.it" },
      values: { ...CONTACT, email: "anna@" },
    });
    expect(info).not.toHaveBeenCalled();
    expect(afConsoleMutation).not.toHaveBeenCalled();
  });

  it("senza CMS manda solo le email: l'avviso nella lingua predefinita, la conferma in quella del visitatore", async () => {
    expect(await sendForm("contatti", "en", IDLE, formData(CONTACT))).toEqual({ status: "sent" });
    expect(afConsoleMutation).not.toHaveBeenCalled();
    expect(info.mock.calls.map(([email]) => email).sort()).toEqual([
      [
        "A: anna@example.com",
        "Oggetto: We received your message",
        "",
        "Thank you for writing to us: we'll reply within one working day.",
        "",
        "Demo",
      ].join("\n"),
      [
        "A: info@demo.example",
        "Rispondi a: anna@example.com",
        "Oggetto: Un messaggio dal sito",
        "",
        "Un visitatore ha scritto dal modulo Contatti.",
        "",
        "Nome: Anna Verdi",
        "Email: anna@example.com",
        "Messaggio: Vorrei un incontro\nla prossima settimana",
        "Ho letto la Privacy Policy: Sì",
      ].join("\n"),
    ]);
  });

  it("col CMS, dopo le email, gli manda il messaggio con etichette e scelte nella lingua predefinita", async () => {
    vi.stubEnv("AF_CONSOLE_URL", "http://localhost:3001");
    const values = { name: "John", email: "john@example.com", service: "progettazione", budget: "", start: "2026-11-02" };
    expect(await sendForm("preventivo", "en", IDLE, formData({ ...values, privacy: "on" }))).toEqual({ status: "sent" });
    expect(afConsoleMutation).toHaveBeenCalledExactlyOnceWith(SUBMIT_FORM, {
      form: "preventivo",
      locale: "en",
      fields: [
        { label: "Nome", value: "John", type: "text" },
        { label: "Email", value: "john@example.com", type: "email" },
        { label: "Servizio", value: "Progettazione", type: "select" },
        { label: "Budget in euro", value: null, type: "number" },
        { label: "Data d'inizio", value: "2026-11-02", type: "date" },
        { label: "Messaggio", value: null, type: "textarea" },
        { label: "Ho letto la Privacy Policy", value: "Sì", type: "checkbox" },
      ],
    });
    expect(info).toHaveBeenCalledTimes(2);
    expect(Math.max(...info.mock.invocationCallOrder)).toBeLessThan(
      Math.min(...vi.mocked(afConsoleMutation).mock.invocationCallOrder),
    );
  });

  it("se un'email non parte, il visitatore vede l'errore coi suoi valori, e al CMS non arriva niente", async () => {
    vi.stubEnv("AF_CONSOLE_URL", "http://localhost:3001");
    // Una porta dove non risponde nessuno
    vi.stubEnv("SMTP_URL", "smtp://127.0.0.1:9");
    vi.stubEnv("MAIL_FROM", "Demo <sito@demo.example>");
    expect(await sendForm("contatti", "it", IDLE, formData(CONTACT))).toEqual({ status: "failed", values: CONTACT });
    expect(afConsoleMutation).not.toHaveBeenCalled();
    // Nei log il codice dell'errore, non chi ha scritto
    expect(error).toHaveBeenCalledWith(expect.stringContaining("non sono partite"), expect.objectContaining({ code: "ESOCKET" }));
    expect(JSON.stringify(error.mock.calls)).not.toContain("anna@");
  });

  it("se il CMS non risponde, il visitatore vede la conferma e l'errore va nei log", async () => {
    vi.stubEnv("AF_CONSOLE_URL", "http://localhost:3001");
    vi.mocked(afConsoleMutation).mockRejectedValueOnce(new Error("AF Console ha risposto 503"));
    expect(await sendForm("contatti", "it", IDLE, formData(CONTACT))).toEqual({ status: "sent" });
    expect(error).toHaveBeenCalledWith(expect.stringContaining("non è arrivato al CMS"), "AF Console ha risposto 503");
  });
});

describe("le email in HTML (D8)", () => {
  it("hanno l'oggetto come titolo, il testo e i campi, con ciò che ha scritto il visitatore come testo", () => {
    const html = emailHtml("it", "Un messaggio dal sito", "Un visitatore ha scritto.", [
      { label: "Messaggio", value: '<script>alert("x")</script>\nseconda riga' },
    ]);
    expect(html).toMatch(/^<!doctype html><html lang="it">/);
    expect(html).toContain("<h1");
    expect(html).toContain(">Un messaggio dal sito</h1>");
    expect(html).toContain(">Un visitatore ha scritto.</p>");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&#60;script&#62;alert(&#34;x&#34;)&#60;/script&#62;<br>seconda riga");
  });
});
