import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { formsSchema, redirectsSchema } from "@/lib/config";

type Form = { fields: Record<string, unknown>[]; emails: Record<string, Record<string, unknown>> };

/** Un modulo minimo e valido, da rompere una regola alla volta */
function valid(): Form {
  return {
    fields: [
      { name: "email", type: "email", required: true },
      { name: "service", type: "select", options: ["design"] },
      { name: "privacy", type: "checkbox", required: true },
    ],
    emails: { notify: { to: ["info@demo.example"] }, confirm: { toField: "email" } },
  };
}

describe("config/forms.json (D2)", () => {
  it("rispetta il suo schema", () => {
    expect(formsSchema.safeParse(JSON.parse(readFileSync("config/forms.json", "utf8"))).success).toBe(true);
    expect(formsSchema.safeParse({ contatti: valid() }).success).toBe(true);
  });

  it("rifiuta uno slug diverso da quelli del CMS", () => {
    expect(formsSchema.safeParse({ Contatti: valid() }).success).toBe(false);
  });

  it.each<[string, (form: Form) => void]>([
    ["nessun campo", (form) => form.fields.splice(0)],
    ["più dei 50 campi di submitForm", (form) => {
      form.fields.push(...Array.from({ length: 48 }, (_, index) => ({ name: `field${index}`, type: "text" })));
    }],
    ["un nome con _", (form) => (form.fields[1].name = "my_service")],
    ["un nome ripetuto", (form) => (form.fields[1].name = "email")],
    ["un tipo che il modulo non rende", (form) => (form.fields[1].type = "file")],
    ["una chiave di un altro tipo", (form) => (form.fields[2].maxLength = 10)],
    ["un maxLength oltre i 5000 caratteri di submitForm", (form) => (form.fields[0].maxLength = 5001)],
    ["una selezione senza scelte", (form) => (form.fields[1].options = [])],
    ["una scelta ripetuta", (form) => (form.fields[1].options = ["design", "design"])],
    ["un avviso senza indirizzi", (form) => (form.emails.notify.to = [])],
    ["un avviso con un indirizzo sbagliato", (form) => (form.emails.notify.to = ["info@"])],
    ["un'email con una chiave sconosciuta", (form) => (form.emails.notify.cc = ["altro@demo.example"])],
    ["una conferma su un campo che non è un'email", (form) => (form.emails.confirm.toField = "privacy")],
    ["una conferma su un'email facoltativa", (form) => (form.fields[0].required = false)],
  ])("rifiuta %s", (_, breakRule) => {
    const form = valid();
    breakRule(form);
    expect(formsSchema.safeParse({ contatti: form }).success).toBe(false);
  });
});

type Redirect = Record<string, unknown>;

/** Due redirect validi, uno interno e uno verso un altro sito, da rompere una regola alla volta */
function redirects(): Redirect[] {
  return [
    { source: "/vecchia/", destination: "/nuova/", permanent: true },
    { source: "/promo/", destination: "https://shop.example/", permanent: false },
  ];
}

describe("config/redirects.json (D2)", () => {
  it("rispetta il suo schema", () => {
    expect(redirectsSchema.safeParse(JSON.parse(readFileSync("config/redirects.json", "utf8"))).success).toBe(true);
    expect(redirectsSchema.safeParse(redirects()).success).toBe(true);
  });

  it("accetta una catena che finisce", () => {
    const chain = [...redirects(), { source: "/nuova/", destination: "/ultima/", permanent: true }];
    expect(redirectsSchema.safeParse(chain).success).toBe(true);
  });

  it.each<[string, (list: Redirect[]) => void]>([
    ["una partenza senza la barra finale", (list) => (list[0].source = "/vecchia")],
    ["una partenza ripetuta", (list) => list.push({ ...list[0], destination: "/altra/" })],
    ["una partenza ripetuta con altre maiuscole", (list) => list.push({ ...list[0], source: "/Vecchia/" })],
    ["un redirect verso sé stesso", (list) => (list[0].destination = "/vecchia/")],
    ["un giro", (list) => list.push({ source: "/nuova/", destination: "/vecchia/", permanent: true })],
    ["un giro di tre", (list) => {
      list.push({ source: "/nuova/", destination: "/terza/", permanent: true });
      list.push({ source: "/terza/", destination: "/VECCHIA/", permanent: true });
    }],
    ["una destinazione //host, che è un altro sito", (list) => (list[0].destination = "//altro.example/")],
    ["una destinazione in http", (list) => (list[1].destination = "http://shop.example/")],
    ["una destinazione senza / iniziale", (list) => (list[0].destination = "nuova/")],
    ["un redirect senza permanent", (list) => delete list[0].permanent],
    ["una chiave che il formato non ha", (list) => (list[0].statusCode = 301)],
    ["più di 1024 redirect", (list) => {
      const more = Array.from({ length: 1023 }, (_, index) => `/r${index}/`);
      list.push(...more.map((source) => ({ source, destination: "/", permanent: true })));
    }],
  ])("rifiuta %s", (_, breakRule) => {
    const list = redirects();
    breakRule(list);
    expect(redirectsSchema.safeParse(list).success).toBe(false);
  });
});
