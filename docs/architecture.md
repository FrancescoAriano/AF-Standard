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
messages/{lingua}.json          i testi dell'interfaccia, il menu (`navigation.header`) e l'indirizzo di «Tutti» dei
                                filtri (`archive.filters.post`), per lingua (D2)
content/
  site.json                     senza CMS: nome, indirizzo e anagrafica del sito (D4)
  {lingua}/…                    un file per indirizzo: `it/index.json` è `/`, `en/blog/new-office.json` è
                                `/en/blog/new-office/`
src/
  global.ts                     i tipi di next-intl: lingue di routing.ts, chiavi di messages/it.json
  instrumentation.ts            all'avvio chiama validateEnv()
  proxy.ts                      la barra finale, poi il proxy di next-intl
  i18n/routing.ts               lingue, predefinita, prefisso; homePath(), uriOf(), localeOf(), parentOf()
  i18n/request.ts               la lingua da next/root-params, i suoi messaggi, il fuso di Roma
  app/
    globals.css                 i token del design (D10)
    query.ts · load.ts          la query Uris (Q12): gli indirizzi del sito, per generateStaticParams e la sitemap
    [locale]/
      layout.tsx                il layout radice: <html lang>, «Salta al contenuto», piede
      query.ts · load.ts · content.ts   la query Layout, dal CMS o da content/site.json
      site-header.tsx           la testata: dati del layout, menu e traduzioni del nodo
      [[...uri]]/               page.tsx, con query.ts · load.ts · content.ts: la query Pagina di ogni indirizzo,
                                home compresa; la pagina rende testata, breadcrumb e <main>; actions.ts: «Mostra altri»
      not-found.tsx · error.tsx
    api/revalidate/route.ts     il webhook del CMS (D5)
  templates/                    home, page (Pagina), contact (Contatti), article (Articolo), archive (archivi e
                                termini, coi filtri); props.ts dai tipi delle query alle props dei componenti, passi
                                del breadcrumb compresi
  components/                   header, nav-links, languages, breadcrumb, footer, hero, rich-text, item-grid,
                                item-list (client: «Mostra altri»), term-links
  lib/
    env.ts                      gli schemi dell'ambiente, usesCms(), cmsEnv(), validateEnv()
    hellocms.ts                 la chiamata all'API, in cache coi tag
    content.ts                  senza CMS: i file, l'indice per indirizzo, i pezzi comuni degli schemi e i calcoli
                                (pagine di archivi e termini, antenati, termini dei filtri)
test/
  unit/                         messaggi, query e scelta della fonte, ambiente, webhook, content/ e i suoi calcoli
  acceptance/cms.test.ts        contro il CMS vero: Layout, lingue, Uris, parità di ogni indirizzo, menu
```

Non c'è `src/app/layout.tsx`: il layout radice è quello di `[locale]`, come vuole next-intl con `next/root-params`.

## Le due fonti

La fonte viene dall'ambiente: con `HELLOCMS_URL` il CMS, senza `content/` (D4). `usesCms()` si chiama solo nel
`load.ts` di ogni query, nel webhook, nell'invio dei moduli (S4) e in `validateEnv()`, e
`test/unit/queries.test.ts` lo prova. Rotte e componenti ricevono lo stesso tipo dalle due fonti.

- **Col CMS**: `hellocms<T>(query, variables, tags)` (`src/lib/hellocms.ts`) è una funzione `"use cache"` con
  `cacheLife("max")` e `cacheTag()` delle aree dichiarate, obbligatorie. Una risposta senza `data`, con `errors` o non
  `2xx` lancia, e non resta in cache. Il webhook scade le aree con `revalidateTag(tag, { expire: 0 })`.
- **Senza CMS**: `src/lib/content.ts` indicizza i file di `content/{lingua}/` per indirizzo, una volta per processo in
  produzione e a ogni lettura in sviluppo e nei test, così un file cambiato si vede ricaricando. `readNode(uri, schema)`
  dà il file di un indirizzo validato, o `null` come `nodeByUri`; `readContent(file, schema)` un file fuori dagli
  indirizzi, come `site.json`. Il `content.ts` della rotta ha lo schema dei suoi file (`z.strictObject`: una chiave
  sconosciuta è un errore) e li trasforma nel tipo del `query.ts`. Il webhook risponde 404.
- **I file** hanno il tipo (`"type": "Post"`) e i campi della query con meno strati: il template per nome, traduzioni,
  termini e relazioni come indirizzi, un'immagine come `{ src, alt, width, height }`, un link come `{ title, url }`, la
  data col fuso. Ciò che manca vale `null`; un gruppo che il template ha c'è sempre (`seo`, `articolo`), uno che non
  ha vale `null` se il file non lo scrive. I pezzi comuni (`text`, `image`, `link`, `dateGmt`, `translations`) stanno
  in `src/lib/content.ts` ed escono già nella forma del CMS.
- **Ciò che il CMS calcola** lo ricava `src/lib/content.ts`: i contenuti di un archivio (i file con la data sotto il
  suo indirizzo) e di un termine (quelli che lo citano, senza i termini figli), dal più recente, 12 alla volta e con
  `pageInfo`, dove il cursore è la posizione del primo della pagina dopo; gli antenati di una pagina, i prefissi del
  suo indirizzo che hanno un file; i termini dei filtri, quelli che i contenuti della lingua citano (`hideEmpty`); i
  nomi dei termini, per nome; la lingua delle traduzioni, dal prefisso, nell'ordine delle lingue. Il nodo padre è il
  file di `parentOf(uri)`. Le schede di archivi e correlati le legge il `content.ts` della rotta, fuori dagli schemi,
  così due articoli correlati a vicenda non si leggono all'infinito. Un indirizzo citato senza file manca, come un
  contenuto eliminato nel CMS.
- **Parità**: `test/acceptance/cms.test.ts` vuole lo stesso risultato dal `load.ts` nelle due modalità, per ogni
  indirizzo di `content/` e per la seconda pagina del blog, senza i cursori, che ogni fonte scrive a modo suo;
  `test/unit/content.test.ts` vuole ogni file valido, ogni link interno (menu e filtri compresi) verso un file e le
  traduzioni reciproche, e prova i calcoli su una cartella di prova e il breadcrumb sui file di «Demo».

## Pattern canonici

- **Una query di rotta**: `src/app/[locale]/query.ts` (la stringa con l'operazione col nome, e i tipi scritti a mano,
  senza import), `load.ts` (la scelta della fonte, con le aree) e `content.ts` (lo schema del file). Ogni rotta nuova
  li ripete accanto alla sua `page.tsx`.
- **Una rotta che sceglie il template**: `src/app/[locale]/[[...uri]]/page.tsx`. Uno `switch` su `__typename` e,
  per le pagine, su `template.templateName` (Home, Contatti, ogni altro è Pagina); `generateMetadata` e la pagina
  chiamano lo stesso `load.ts`, e una voce di `"use cache"` li serve con una richiesta sola. Senza nodo, `notFound()`.
  La pagina rende `SiteHeader` con le traduzioni del nodo e il suo `<main id="content">`.
- **Una server action**: `src/app/[locale]/[[...uri]]/actions.ts`. Valida i suoi argomenti con Zod, legge con lo
  stesso `load.ts` della pagina, in cache, e restituisce solo le props che servono; la lingua la ricava
  dall'indirizzo, perché `next/root-params` nelle action non vale. La rotta la lega all'indirizzo con `.bind` e la
  passa al template, che la dà al componente client come prop `…Action`.
- **Un componente client**: `src/components/item-list.tsx`. Props semplici più l'action; dopo l'aggiornamento
  (`flushSync`) sposta il focus sul primo elemento nuovo e annuncia il risultato in un `role="status"` che c'è da
  subito; ciò che senza JavaScript non funziona sparisce con `noscript:hidden`.
- **Un template**: `src/templates/article.tsx`. Riceve il suo ramo già letto e non fa richieste (i dati del layout, come
  l'anagrafica in Contatti, glieli passa la rotta); i testi fissi da `getTranslations()`; i tipi delle query diventano
  props con `src/templates/props.ts`.
- **Un componente**: `src/components/item-grid.tsx`. Props semplici (testi, link, immagini come `{ src, alt, width,
  height }`), nessun tipo delle query né testo proprio. Un'immagine sta in un riquadro `bg-current/5` con `fill`, e le
  proporzioni dalle sue misure quando ci sono.
- **I testi**: nei componenti server `getTranslations()`, coi tipi di `src/global.ts`; il menu con `getMessages()`. Ai
  componenti client un `NextIntlClientProvider` ristretto ai loro testi, come quello del layout per `error.tsx`, mai
  tutti i messaggi.
- **La lingua**: `getLocale()` di next-intl, che la legge da `next/root-params`; mai `params` né `setRequestLocale`.
  La home di una lingua è `homePath(locale)`.
- **Le pagine statiche**: `ensureStatic = "navigation"` nel layout di `[locale]` vale per ogni rotta sotto. Un dato
  fuori cache, un cookie o un header fermano `next dev` e la build. `generateStaticParams` del layout dà le lingue,
  quello del catch-all gli indirizzi di `loadUris()` nella lingua, home compresa (`{ uri: [] }`); un indirizzo che non
  c'è si genera alla prima visita e resta.

## Indirizzi

- Gli indirizzi sono quelli del CMS: la lingua predefinita senza prefisso (`localePrefix: "as-needed"`), sempre con la
  barra finale. `/it/…` porta con un 307 allo stesso indirizzo senza prefisso (next-intl).
- `trailingSlash` e `skipTrailingSlashRedirect`: la barra la aggiunge `src/proxy.ts`, con un 308, solo sulle pagine.
  Il suo matcher, quello della guida di next-intl, lascia fuori `/api`, `/_next`, `/_vercel` e i file, così
  `/api/revalidate` risponde senza redirect, che il CMS non segue.
- next-intl non scrive cookie (`localeCookie: false`), non sceglie la lingua dal browser (`localeDetection: false`) e
  non manda l'header `Link` (`alternateLinks: false`).
- Il catch-all facoltativo `[[...uri]]` prende ogni indirizzo, home compresa, e ricompone quello del CMS con
  `uriOf(locale, segmenti)`; la lingua di un indirizzo è `localeOf(uri)`. Col CMS gli archivi non sono fra gli
  indirizzi di Q12, e si generano alla prima visita; senza CMS ci sono tutti i file.
- **La testata la rende la pagina** (`src/app/[locale]/site-header.tsx`), come nel prototipo: ha l'indirizzo, quindi
  il menu segna la pagina aperta con `aria-current="page"` già nell'HTML, e le traduzioni del nodo, quindi ogni altra
  lingua porta alla traduzione o, senza (un archivio), alla sua home. Il nome del sito viene da `loadLayout()`, già in
  cache. La 404 rende la stessa testata, con le altre lingue verso le loro home; la pagina d'errore, un componente
  client, ne è senza.
- **Il breadcrumb** (D14) lo rende la pagina, in cima al `<main>`, tranne in home: la home di `breadcrumb.home`, i
  passi di `trailProps()` (`src/templates/props.ts`) e la pagina aperta, con `aria-current="page"`, e gli stessi passi
  nel JSON-LD `BreadcrumbList`. Una pagina prende gli antenati da `ancestors`; ogni altro nodo il nodo di
  `parentOf(uri)`, che la query chiede con l'alias `genitore`, se è un archivio o un termine: la home e `/category/`
  (che non esiste) restano fuori. I termini hanno un livello sopra di sé, non tutta la catena (§6 del piano). Gli
  indirizzi del JSON-LD sono interi col `generalSettings.url` del sito; senza, come in «Demo», sono percorsi.
- **I filtri** (D14) sono link alle pagine delle categorie, che esistono già, più «Tutti» verso l'indirizzo di
  `archive.filters.post.href`, perché l'API non dà l'archivio a partire da un termine. Le categorie sono il campo
  radice `categories` di `Pagina` (`hideEmpty`, nella lingua di `$language`), chiesto da ogni pagina perché la query
  è una sola; la riga sta dove uno dei suoi link è la pagina aperta, cioè sul blog e sulle sue categorie, e il menu
  della testata e i filtri sono lo stesso componente, `NavLinks`.
- **«Mostra altri»** (D6) è l'action `loadMore` di `[[...uri]]/actions.ts`, che richiama `Pagina` con `$after`: la
  pagina resta statica e la sua prima pagina di schede è nell'HTML. Senza JavaScript restano le prime 12.
- **`<main id="content">` sta in ogni pagina**: le pagine che Next tiene nascoste dopo una visita (Activity) hanno il
  loro, ma la pagina aperta viene per prima nel DOM, e «Salta al contenuto», nel layout, arriva alla sua.
- **La 404**: `notFound()` dà lo stato 404 e `noindex`, ma l'HTML è una pagina d'errore vuota
  (`<html id="__next_error__">`), e la 404 con la testata la disegna il browser dal payload: senza JavaScript è bianca.
  È un bug di Next, non di Cache Components né del sito: un'app minima senza next-intl dà lo stesso con Cache
  Components e senza, mentre un indirizzo che nessuna rotta prende rende la 404 sul server. Aperti:
  [vercel/next.js#99287](https://github.com/vercel/next.js/issues/99287) e
  [#99793](https://github.com/vercel/next.js/issues/99793). Una `<Suspense>` o un `loading.tsx` sopra la pagina la
  renderebbero sul server, ma con lo stato 200.

## Aspetto

`src/app/globals.css` ha i token di D10 in `@theme`: `background`, `foreground`, `accent`, `wash` e la curva
`ease-out-quint`; il tema scuro segue il sistema. Il carattere è Geist, applicato col token `font-sans`. Il testo sta in
`max-w-5xl` con `px-6`, i titoli delle pagine sono `text-4xl`, quelli delle sezioni `text-2xl`, le etichette
`text-sm uppercase tracking-widest`, i bottoni pillole col bordo; la pagina aperta nel menu è in `text-accent`.

Il testo formattato passa solo da `RichText` (`src/components/rich-text.tsx`), con gli stili scritti lì in Tailwind
(titoli, elenchi, citazioni, link sottolineati): `@tailwindcss/typography` porterebbe colori e misure da riscrivere.
Le immagini passano da `next/image`, con gli store Vercel Blob e i segnaposto di «Demo» (`picsum.photos/seed/`) fra i
`remotePatterns`; il redirect di picsum lo segue l'ottimizzatore senza ricontrollarlo. Nelle schede l'immagine è
decorativa (`alt=""`), perché il link ha già il titolo. Le date si scrivono col fuso di Roma, quello del CMS
(`timeZone` di `src/i18n/request.ts`).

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

## Deviazioni dalle WCAG e da `AGENTS.md`

- Senza JavaScript la 404 è una pagina vuota, per un bug di Next su `notFound()` (Indirizzi, sopra): lo stato 404 e
  `noindex` restano.
- Marquee e `ScrollVelocity` (S7, S9) non rispetteranno 2.2.2, per scelta dell'utente (D13).
