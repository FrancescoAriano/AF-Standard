# HelloStandard — architettura

Com'è il sito oggi. Le decisioni e il loro perché stanno in `docs/plan.md` (citate come D1…D16), la storia in
`docs/journal.md`. Un pattern canonico qui è un rimando al file che fa da modello: il file resta vero, una copia no.

## Stack e pacchetti

Node 24, Next 16.4 (App Router, Cache Components, Partial Prefetching, Turbopack), React 19.3, TypeScript, Tailwind 4
con `@tailwindcss/turbopack`: le impostazioni di `create-next-app` 16.4, col codice in `src/`.

| Pacchetto     | A cosa serve                                                                                 |
| ------------- | -------------------------------------------------------------------------------------------- |
| `next-intl`   | lingue, indirizzi col prefisso e testi di `messages/` (D7)                                   |
| `zod`         | la validazione ai confini: ambiente, file di `content/`, corpo del webhook                    |
| `server-only` | fa fallire la build se `hellocms.ts` o `content.ts` finiscono in un componente client         |
| `vitest`      | i test di `test/`                                                                             |
| `@types/node` | i tipi di Node 24, il runtime del sito (il template porta quelli di Node 20)                   |

## Struttura

```text
messages/{lingua}.json          i testi dell'interfaccia e il menu (`navigation.header`), per lingua (D2)
content/site.json               senza CMS: nome, indirizzo e anagrafica del sito (D4)
src/
  global.ts                     i tipi di next-intl: lingue di routing.ts, chiavi di messages/it.json
  instrumentation.ts            all'avvio chiama validateEnv()
  proxy.ts                      la barra finale, poi il proxy di next-intl
  i18n/routing.ts               lingue, predefinita, prefisso; homePath()
  i18n/request.ts               la lingua da next/root-params, e i suoi messaggi
  app/
    globals.css                 i token del design (D10)
    [locale]/
      layout.tsx                il layout radice: <html lang>, «Salta al contenuto», testata, <main>, piede
      query.ts · load.ts · content.ts   la query Layout, dal CMS o da content/site.json
      (home)/page.tsx           la home, ancora provvisoria
      not-found.tsx · error.tsx
    api/revalidate/route.ts     il webhook del CMS (D5)
  components/header.tsx · footer.tsx
  lib/
    env.ts                      gli schemi dell'ambiente, usesCms(), cmsEnv(), validateEnv()
    hellocms.ts                 la chiamata all'API, in cache coi tag
    content.ts                  readContent(): un file di content/ col suo schema
test/
  unit/                         messaggi, query e scelta della fonte, ambiente, webhook
  acceptance/cms.test.ts        contro il CMS vero: Layout, lingue, parità di Layout
```

Non c'è `src/app/layout.tsx`: il layout radice è quello di `[locale]`, come vuole next-intl con `next/root-params`.

## Le due fonti

La fonte viene dall'ambiente: con `HELLOCMS_URL` il CMS, senza `content/` (D4). `usesCms()` si chiama solo nel
`load.ts` di ogni query, nel webhook, nell'invio dei moduli (S4) e in `validateEnv()`, e
`test/unit/queries.test.ts` lo prova. Rotte e componenti ricevono lo stesso tipo dalle due fonti.

- **Col CMS**: `hellocms<T>(query, variables, tags)` (`src/lib/hellocms.ts`) è una funzione `"use cache"` con
  `cacheLife("max")` e `cacheTag()` delle aree dichiarate, obbligatorie. Una risposta senza `data`, con `errors` o non
  `2xx` lancia, e non resta in cache. Il webhook scade le aree con `revalidateTag(tag, { expire: 0 })`.
- **Senza CMS**: `readContent(file, schema)` (`src/lib/content.ts`) legge un file di `content/` in modo sincrono e lo
  valida; il `content.ts` della rotta ha lo schema e lo trasforma nel tipo del `query.ts`. I campi che mancano nel file
  valgono `null`, come nel CMS, e una chiave sconosciuta è un errore (`z.strictObject`). Il webhook risponde 404.
- **Parità**: `test/acceptance/cms.test.ts` vuole lo stesso risultato dal `load.ts` nelle due modalità.

## Pattern canonici

- **Una query di rotta**: `src/app/[locale]/query.ts` (la stringa con l'operazione col nome, e i tipi scritti a mano,
  senza import), `load.ts` (la scelta della fonte, con le aree) e `content.ts` (lo schema del file). Ogni rotta nuova
  li ripete accanto alla sua `page.tsx`.
- **Un componente**: `src/components/header.tsx`. Props semplici (testi, link), nessun tipo delle query né testo
  proprio: il layout traduce i dati e i messaggi in props.
- **I testi**: nei componenti server `getTranslations()`, coi tipi di `src/global.ts`; il menu con `getMessages()`. Ai
  componenti client un `NextIntlClientProvider` ristretto ai loro testi, come quello del layout per `error.tsx`, mai
  tutti i messaggi.
- **La lingua**: `getLocale()` di next-intl, che la legge da `next/root-params`; mai `params` né `setRequestLocale`.
  La home di una lingua è `homePath(locale)`.
- **Le pagine statiche**: `ensureStatic = "navigation"` nel layout di `[locale]` vale per ogni rotta sotto. Un dato
  fuori cache, un cookie o un header fermano `next dev` e la build. `generateStaticParams` del layout dà le lingue.

## Indirizzi

- Gli indirizzi sono quelli del CMS: la lingua predefinita senza prefisso (`localePrefix: "as-needed"`), sempre con la
  barra finale. `/it/…` porta con un 307 allo stesso indirizzo senza prefisso (next-intl).
- `trailingSlash` e `skipTrailingSlashRedirect`: la barra la aggiunge `src/proxy.ts`, con un 308, solo sulle pagine.
  Il suo matcher, quello della guida di next-intl, lascia fuori `/api`, `/_next`, `/_vercel` e i file, così
  `/api/revalidate` risponde senza redirect, che il CMS non segue.
- next-intl non scrive cookie (`localeCookie: false`), non sceglie la lingua dal browser (`localeDetection: false`) e
  non manda l'header `Link` (`alternateLinks: false`).

## Aspetto

`src/app/globals.css` ha i token di D10 in `@theme`: `background`, `foreground`, `accent`, `wash` e la curva
`ease-out-quint`; il tema scuro segue il sistema. Il carattere è Geist, applicato col token `font-sans`. Il testo sta in
`max-w-5xl` con `px-6`, le etichette sono `text-sm uppercase tracking-widest`, i bottoni pillole col bordo.

## Ambiente e controlli

Le variabili sono in `.env.example`, e `validateEnv()` le controlla all'avvio: col CMS `HELLOCMS_URL`, `HELLOCMS_KEY`
(`hcms_…`) e `HELLOCMS_WEBHOOK_SECRET`; senza CMS deve esserci `content/site.json`. Se mancano il server non si
prepara: risponde 500 a tutto e scrive nei log le variabili che mancano.

`npm run check` è lint senza avvisi, `next typegen` con `tsc` e Vitest. Vitest legge il `.env` come Next, così il
test col CMS gira quando `HELLOCMS_URL` e `HELLOCMS_KEY` ci sono, e si salta senza. La CI
(`.github/workflows/ci.yml`) fa `check` e la build senza CMS.

## Deviazioni dalle impostazioni predefinite

| Cosa                                         | Perché                                                                                   |
| -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| il codice in `src/`                          | l'eccezione voluta di `AGENTS.md`                                                         |
| nessun `src/app/layout.tsx`                  | il layout radice è `[locale]/layout.tsx`, per `next/root-params` (guida di next-intl)     |
| `trailingSlash`, `skipTrailingSlashRedirect` | gli indirizzi del CMS hanno la barra, e il webhook non deve ricevere un 308 (D7)          |
| niente Geist Mono né `public/`               | non servono: `next/font` precaricherebbe un carattere mai usato                           |
| `consistent-type-assertions: never`          | niente `as` per zittire il compilatore (`AGENTS.md`)                                      |
| `@types/node` 24                             | il runtime è Node 24, come nel CMS                                                        |
| `NextIntlClientProvider` coi soli testi client | la guida di next-intl passa tutti i messaggi, che avranno anche le email dei moduli (D7) |
| `server-only` vuoto nei test                 | fuori dai React Server Components lancerebbe; Next fa lo stesso con `react-server`         |

## Deviazioni dalle WCAG

Nessuna per ora. Marquee e `ScrollVelocity` (S7, S9) non rispettano 2.2.2, per scelta dell'utente (D13).
