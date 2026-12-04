# AF Standard — architettura

Com'è il sito oggi. Le decisioni e il loro perché stanno in `docs/plan.md` (citate come D1…D16), la storia in
`docs/journal.md`. Un pattern canonico qui è un rimando al file che fa da modello: il file resta vero, una copia no.

## Stack e pacchetti

Node 24, Next 16.4 (App Router, Cache Components, Partial Prefetching, Turbopack), React 19.3, TypeScript, Tailwind 4
con `@tailwindcss/turbopack`: le impostazioni di `create-next-app` 16.4, col codice in `src/`.

| Pacchetto     | A cosa serve                                                                                 |
| ------------- | -------------------------------------------------------------------------------------------- |
| `next-intl`             | lingue, indirizzi col prefisso e testi di `messages/` (D7)                                   |
| `zod`                   | la validazione ai confini: ambiente, `config/`, `content/`, webhook, moduli (Zod mini nel browser) |
| `server-only`           | fa fallire la build se `af-console.ts`, `content.ts` o `forms.ts` finiscono in un componente client |
| `nodemailer`            | le email dei moduli dall'SMTP del sito (D8), coi tipi di `@types/nodemailer`                   |
| `@vercel/analytics`     | `<Analytics />` nel layout: le visite di Vercel Web Analytics, senza cookie (D9)               |
| `@vercel/speed-insights` | `<SpeedInsights />` nel layout: i Core Web Vitals di chi visita, senza cookie (D9)            |
| `next-transition-router` | il velo fra le pagine: intercetta i link e lascia animare uscita ed entrata (D11)             |
| `motion`                | la tenda del velo, il cursore, il bottone che si riempie, lo stato del puntatore e le scene di scroll degli effetti (D12) |
| `lenis`                 | lo scorrimento morbido, che segue le ancore e rispetta «riduci movimento» (D12)               |
| `swiper`                | il carosello: la galleria degli articoli e le recensioni della Home, col core montato in un effetto (Movimento, sotto) |
| `lucide-react`          | le icone: le frecce del carosello e della lightbox, le X di popup e lightbox                  |
| `@fortawesome/free-brands-svg-icons` | le icone dei social del piede, rese sul server: lucide 1 non ha i marchi, `simple-icons` non ha LinkedIn |
| `vitest`                | i test di `test/unit/` e `test/acceptance/`                                                   |
| `@playwright/test`      | il test nel browser di `test/e2e/`, in Chromium, Firefox e WebKit                             |
| `@axe-core/playwright`  | le violazioni di accessibilità nel test nel browser, in chiaro e in scuro                     |
| `@next/playwright`      | `instant()`, il lucchetto dei test delle navigazioni istantanee (`test/e2e/instant.spec.ts`)   |
| `smtp-server`           | l'SMTP finto del test nel browser (`test/e2e/smtp.mts`), coi tipi di `@types/smtp-server`     |
| `@types/node`           | i tipi di Node 24, il runtime del sito (il template porta quelli di Node 20)                   |

## Struttura

```text
messages/{lingua}.json          i testi dell'interfaccia, i menu (`navigation.header` e `.footer`), l'indirizzo di
                                «Tutti» dei filtri (`archive.filters.post`), l'invito del piede col suo indirizzo
                                (`footer.invite`), i testi dei moduli (`form`, `forms`), la descrizione del sito e il
                                modello del titolo (`site.titleTemplate`), i bottoni del menu mobile e del popup, il
                                nome del marquee (D2)
config/forms.json               i moduli per slug: campi ed email, senza testi (D2, D8)
config/redirects.json           i redirect, nel formato di `redirects()` di Next (D2)
content/
  site.json                     senza CMS: nome, indirizzo e anagrafica del sito, con orari e coordinate (D4)
  popups.json · marquees.json   senza CMS: popup e marquee, con la lingua su ogni voce; facoltativi (D13)
  {lingua}/…                    un file per indirizzo: `it/index.json` è `/`, `en/blog/new-office.json` è
                                `/en/blog/new-office/`
src/
  global.ts                     i tipi di next-intl (lingue di routing.ts, chiavi di messages/it.json) e le variabili
                                CSS in `style`
  instrumentation.ts            all'avvio chiama validateEnv()
  proxy.ts                      la barra finale, poi il proxy di next-intl
  i18n/routing.ts               lingue, predefinita, prefisso; homePath(), uriOf(), localeOf(), parentOf()
  i18n/request.ts               la lingua da next/root-params, i suoi messaggi, il fuso di Roma
  app/
    globals.css                 i token del design (D10), la riga dei link, le entrate e lo stato del velo (D11, D12)
    icon.png · apple-icon.png   le icone del sito, file di Next; icon.png è anche il logo del JSON-LD
    favicon.ico                 icon.png a 16, 32 e 48 px: risponde a /favicon.ico, che Safari e altri client
                                chiedono da sé
    share-image.png             l'immagine di condivisione del sito, importata dai metadati (vedi SEO)
    global-error.tsx            al posto del layout radice quando si rompe lui, coi testi di `site.error`
    query.ts · load.ts          le query Uris (Q12) e TermUris: gli indirizzi del sito, con l'ultima modifica, e gli
                                archivi dei menu, per generateStaticParams e la sitemap
    sitemap.ts · robots.ts      la sitemap dagli indirizzi di loadUris(), e robots.txt che la indica (D9)
    [locale]/
      layout.tsx                il layout radice: <html lang>, «Salta al contenuto», marquee e popup del giorno, la
                                pagina e l'invito a scrivere in uno strato sopra il piede, che si scopre da sotto di
                                loro, metadati comuni, JSON-LD `Organization`, velo, cursore, Lenis, `<Analytics />`
                                e `<SpeedInsights />`
      query.ts · load.ts · content.ts   la query Layout di una lingua (nome, anagrafica, popup e marquee), dal CMS o
                                da content/
      site-header.tsx           la testata: dati del layout, menu, menu mobile e traduzioni del nodo
      [[...uri]]/               page.tsx, con query.ts · load.ts · content.ts: la query Pagina di ogni indirizzo,
                                home compresa; la pagina rende testata, breadcrumb e <main>; actions.ts: «Mostra altri»
      not-found.tsx · error.tsx
    api/revalidate/route.ts     il webhook del CMS (D5)
  templates/                    home, page (Pagina), contact (Contatti, con la sede), article (Articolo), archive
                                (archivi e termini, coi filtri); props.ts dai tipi delle query alle props dei
                                componenti: passi del breadcrumb, immagini delle gallerie, sede e social
                                dell'anagrafica, popup e marquee
    home/                       le sezioni della Home, una per file, dall'alto: hero, collage, manifesto, numbers,
                                services, method, vision, words, work, gallery, brand, clients, reviews, blog, office,
                                invite
  components/                   header (ferma in cima), nav-links, languages, breadcrumb, footer, hero, rich-text,
                                item-grid, item-list (client: «Mostra altri»), term-links, json-ld; il movimento (D11,
                                D12): page-transition (il velo), cursor, fill-button, dot-button, swap-button,
                                split-text, reveal, mask-lines, fade-image, carousel (Swiper), gallery e lightbox,
                                mobile-menu, scroll-ruler (il righello); popup e marquee (D13); hours, faq e accordion
                                (le risposte che risalgono), office-map (la mappa a due clic), whatsapp-button; lazy (i
                                componenti coi pacchetti pesanti o di certi schermi, in file JavaScript loro)
    effects/                    gli effetti di Olivier Larose (D15), uno per file: della Home zoom-parallax,
                                scroll-text, count-up, hover-gallery, stacked-cards, scroll-path,
                                perspective-sections, text-parallax, horizontal-scroll, scroll-hint (l'invito delle
                                scene ferme), parallax-columns, text-clip, scroll-velocity, expand-gallery,
                                mask-cursor; del piede sticky-footer, text-path, elastic-line, disperse-link, fit-text,
                                magnet;
                                delle altre pagine scroll-progress, parallax-image, image-trail, scroll-mask; dei soli
                                siti clip-reveal (D15)
    form/                       site-form (sul server: campi e testi del modulo), form-fields (il form nel browser)
  lib/
    env.ts                      gli schemi dell'ambiente, usesCms(), cmsEnv(), mailEnv(), validateEnv()
    config.ts                   gli schemi dei JSON di config/, letti all'import
    af-console.ts                 la chiamata all'API, in cache coi tag, e la mutation fuori cache
    query.ts                    la mutation SubmitForm, che non ha una rotta
    form-schema.ts              lo schema dei valori di un modulo, nel server e nel browser
    forms.ts                    i testi dei moduli, i campi per submitForm, le email
    form-action.ts              sendForm, la server action di ogni modulo
    content.ts                  senza CMS: i file, l'indice per indirizzo, i pezzi comuni degli schemi e i calcoli
                                (pagine di archivi e termini, antenati, termini dei filtri)
    metadata.ts                 pageMetadata(): dalle props della pagina al Metadata di Next (D9)
    pointer.ts                  la posizione del punto del cursore, che cursore, bottone e menu mobile condividono
                                (D12)
    top-layer.ts                raiseTopLayer(): tenda e cursore sopra ogni dialog, in quest'ordine (D12)
    schedule.ts                 il giorno di Roma e today(): il popup e il marquee del giorno, in cache fino a
                                mezzanotte (D13)
test/
  unit/                         messaggi, query e scelta della fonte, ambiente, webhook, content/ e i suoi calcoli,
                                config/ (moduli e redirect), moduli, «Mostra altri», il giorno di popup e marquee,
                                ogni componente usato da una rotta o da un template, tranne quelli dei siti
                                (components.test.ts)
  acceptance/cms.test.ts        contro il CMS vero: Layout di ogni lingua, lingue, Uris, parità di ogni indirizzo,
                                menu e destinazioni dei redirect, SubmitForm
  e2e/                          nel browser, sulla build senza CMS: navigazione, 404, moduli, axe-core, SEO, redirect
                                e header, movimento, menu mobile, popup e marquee, le scene della Home, gli effetti
                                del piede e delle altre pagine (pages.spec.ts), le navigazioni istantanee del menu
                                (instant.spec.ts); helpers.ts (gli aiuti comuni), smtp.mts
vercel.json                     la regione delle funzioni, `fra1`, accanto al CMS
playwright.config.ts            i tre browser, la build sulla porta 3100 col lucchetto di `instant()`, l'SMTP finto
                                sulla 2525 e i popup di content/ già chiusi
instant-nav.rig.md              il banco di prova delle skill di Next per le navigazioni istantanee
```

Non c'è `src/app/layout.tsx`: il layout radice è quello di `[locale]`, come vuole next-intl con `next/root-params`.

## Le due fonti

La fonte viene dall'ambiente: con `AF_CONSOLE_URL` il CMS, senza `content/` (D4). `usesCms()` si chiama solo nel
`load.ts` di ogni query, nel webhook, nell'invio dei moduli (`src/lib/form-action.ts`) e in `validateEnv()`, e
`test/unit/queries.test.ts` lo prova. Rotte e componenti ricevono lo stesso tipo dalle due fonti.

- **Col CMS**: `afConsole<T>(query, variables, tags)` (`src/lib/af-console.ts`) è una funzione `"use cache"` con
  `cacheLife("max")` e `cacheTag()` delle aree dichiarate, obbligatorie. Una risposta senza `data`, con `errors` o non
  `2xx` lancia, e non resta in cache, come una che non arriva in 10 s (`AbortSignal.timeout`): un CMS fermo non tiene
  ferme build, pagine, webhook e moduli. Il webhook scade le aree con `revalidateTag(tag, { expire: 0 })`.
- **Senza CMS**: `src/lib/content.ts` indicizza i file di `content/{lingua}/` per indirizzo, una volta per processo in
  produzione e a ogni lettura in sviluppo e nei test, così un file cambiato si vede ricaricando. `readNode(uri, schema)`
  dà il file di un indirizzo validato, o `null` come `nodeByUri`; `readContent(file, schema)` un file fuori dagli
  indirizzi, come `site.json`: se manca vale `undefined`, e lo schema decide, così `popups.json` e `marquees.json` sono
  facoltativi e senza di loro gli elenchi sono vuoti. Il `content.ts` della rotta ha lo schema dei suoi file
  (`z.strictObject`: una chiave sconosciuta è un errore) e li trasforma nel tipo del `query.ts`. Il webhook risponde
  404.
- **I file** hanno il tipo (`"type": "Post"`) e i campi della query con meno strati: il template per nome, traduzioni,
  termini e relazioni come indirizzi, un'immagine come `{ src, alt, width, height }`, una galleria come elenco di
  immagini, un ripetitore come elenco di righe, un link come `{ title, url }`, la data col fuso. Ciò che manca vale
  `null`; un gruppo che il template ha c'è sempre (`seo`, `articolo`), uno che non ha vale `null` se il file non lo
  scrive. I pezzi comuni (`text`, `image`, `link`, `dateGmt`, `translations`) stanno in `src/lib/content.ts` ed escono
  già nella forma del CMS; la galleria (`{ nodes }`) e `optional()` (un gruppo, un ripetitore o un campo che il file non
  scrive vale `null`) stanno nel `content.ts` della rotta. Popup e marquee, che non hanno indirizzi, sono un elenco per
  tipo con la lingua su ogni voce (`"language": "it"`), il gruppo del template (`datiPopup`, `datiMarquee`) e le date
  come giorni; l'`id` di un popup è lo stesso in ogni traduzione, come `databaseId`. Nell'anagrafica di `site.json`
  le coordinate sono `latitude` e `longitude` della sede, e gli orari l'elenco che dà il CMS, una fascia per voce
  (`{ "dayOfWeek": "MONDAY", "opens": "09:00", "closes": "18:00" }`).
- **Ciò che il CMS calcola** lo ricava `src/lib/content.ts`: i contenuti di un archivio (i file con la data sotto il
  suo indirizzo) e di un termine (quelli che lo citano, senza i termini figli), dal più recente, 12 alla volta e con
  `pageInfo`, dove il cursore è la posizione del primo della pagina dopo; gli antenati di una pagina, i prefissi del
  suo indirizzo che hanno un file; i termini dei filtri, quelli che i contenuti della lingua citano (`hideEmpty`); i
  nomi dei termini, per nome; la lingua delle traduzioni, dal prefisso, nell'ordine delle lingue. Il nodo padre è il
  file di `parentOf(uri)`. Le schede di archivi e correlati le legge il `content.ts` della rotta, fuori dagli schemi,
  così due articoli correlati a vicenda non si leggono all'infinito. Un indirizzo citato senza file manca, come un
  contenuto eliminato nel CMS.
- **Parità**: `test/acceptance/cms.test.ts` vuole lo stesso risultato dal `load.ts` nelle due modalità, per il
  `Layout` di ogni lingua, per ogni indirizzo di `content/` e per la seconda pagina del blog, senza i cursori, che ogni
  fonte scrive a modo suo;
  `test/unit/content.test.ts` vuole ogni file valido, ogni link interno (menu, filtri, popup e marquee compresi) verso
  un file e le traduzioni reciproche, e prova i calcoli su una cartella di prova e il breadcrumb sui file di «Demo».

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
- **Un'entrata**: `src/components/reveal.tsx`. L'animazione è in CSS (`animate-enter`, `animate-rise` di
  `globals.css`), quindi parte col primo disegno senza aspettare JavaScript; `useWaiting()` fa aspettare ciò che sta
  sotto lo schermo, ogni volta che ci finisce (`data-waiting`, che toglie l'animazione, così riparte da capo a ogni
  arrivo dal basso), e lo stato fermo sta in `motion-reduce:`. Sopra lo schermo, o a sinistra in una striscia che passa,
  ciò che si è visto resta: nascosto scenderebbe e potrebbe rientrare, in un ciclo. Con un selettore aspettano, ognuno
  per sé, i discendenti che trova (`useWaiting(ref, "[data-reveal]")`, come i pannelli di `HorizontalScroll`). Niente
  sopra la piega nasce invisibile. `MaskLines` usa lo stesso aiuto, con `in-data-waiting:` sulle righe. Ciò che entra ha
  `overflow-anchor: none`: Firefox lo prendeva come aggancio dello scroll con la sua salita, e un'ancora più in basso
  arrivava 38 px più giù.
- **Una scena di scroll**: `src/components/effects/perspective-sections.tsx`. `useScroll` di Motion sul contenitore
  della scena, i valori con `useTransform` negli stili di `motion.div`; il server rende il primo valore, quindi lo
  stato fermo è `motion-reduce:transform-none!` e `noscript:transform-none!`. Ciò che si ferma (`sticky`) resta in
  pagina anche fermo, perché è lo scroll. Una riga più larga dello schermo, tagliata con `overflow: clip`, vuole
  `min-w-0` in una griglia o in un flex: `clip` non fa di lei un contenitore di scorrimento, e la sua larghezza minima
  resterebbe quella del contenuto (`text-parallax.tsx`, `scroll-velocity.tsx`).
- **Un effetto in CSS**: `src/components/effects/disperse-link.tsx`. Un componente server: ciò che cambia da un
  elemento all'altro sta in variabili CSS di `style` (i tipi in `src/global.ts`), gli stati nelle varianti di Tailwind
  (`group-hover`, `group-focus-visible`, `motion-reduce:`), e al browser non va JavaScript. Così, oltre a lui,
  `ExpandGallery`, `DotButton` e `SwapButton`.
- **Una sezione della Home**: `src/templates/home/numbers.tsx`. Riceve il suo gruppo della query, non c'è se è vuoto,
  e porta i dati nelle props semplici dell'effetto; `src/templates/home.tsx` mette le sezioni in fila.
- **Un link del menu**: `src/components/nav-links.tsx`. `prefetch` scarica la pagina intera appena il link è sullo
  schermo: il prefetch predefinito di Partial Prefetching scarica solo il guscio comune della rotta, che col catch-all
  è vuoto, perché tutto dipende dall'indirizzo. Le pagine sono statiche, quindi il prefetch viene dai file statici e
  non costa al server. Così il nome del sito nella testata, le voci del menu mobile e i filtri.
- **Una navigazione istantanea**: `test/e2e/instant.spec.ts`. Un caso per link: il clic dentro `instant()`, che lascia
  al router solo ciò che ha scaricato prima, e l'`h1` della pagina nuova; la build del test ha il lucchetto
  (`EXPOSE_TESTING_API`), e il banco di prova sta in `instant-nav.rig.md`.
- **Un componente client con un pacchetto pesante**: `src/components/lazy.ts`. `next/dynamic` in un file client gli dà
  file JavaScript suoi, che scarica solo la pagina che lo rende; senza `loading`, perché un `Suspense` suo metterebbe il
  suo HTML in fondo al documento, da spostare con JavaScript (illeggibile senza). Da un componente server `next/dynamic`
  non divide niente. Un componente che serve solo su certi schermi, come il righello, lo rende lì un altro componente
  di `lazy.ts`, dopo un `matchMedia`: il server non lo rende, quindi i suoi file li scarica solo chi lo vede.
- **Una libreria che tocca il DOM**: `src/components/carousel.tsx`. Il server rende il markup che la libreria si
  aspetta, e il browser la monta in un `useEffect` che la distrugge nella pulizia, così Activity la smonta e la
  rimonta con la pagina.
- **Lo stato condiviso fra interazioni**: `src/lib/pointer.ts`, un modulo di motion value, non un componente. Lo scrive
  il cursore, lo leggono gli altri.
- **Un dialog**: `src/components/popup.tsx`. Un `<dialog>` modale reso dal server, chiuso; il browser lo apre con
  `showModal()` e subito dopo chiama `raiseTopLayer()`, così tenda e cursore restano sopra; un `useLayoutEffect` di
  pulizia lo chiude quando Activity nasconde chi lo contiene. Il focus lo porta il browser al primo bottone e lo
  restituisce alla chiusura; `data-lenis-prevent` lo fa scorrere da sé, e `overscroll-contain` non passa lo scroll alla
  pagina sotto; dissolvenza e pagina ferma sono in `globals.css`, per ogni dialog. Un dialog nuovo azzera i margini del
  preflight solo se non sta al centro: il popup ha `m-auto`. Così anche `Lightbox`, aperta da uno stato del componente
  che la usa.
- **Un servizio di terzi**: `src/components/office-map.tsx`. Non c'è finché il visitatore non lo chiede col clic: prima
  un riquadro del sito dice cosa succede, e rimanda alla cookie policy; è il consenso per azione, quindi senza banner.
  Il suo dominio va nella CSP (`next.config.ts`), e il servizio nella cookie policy di «Demo»; un link che porta al
  servizio senza caricarlo c'è sempre.
- **Una scelta che dipende dal giorno**: `today()` di `src/lib/schedule.ts`. Una funzione `"use cache"` che legge la
  data e chiede `cacheLife({ revalidate })` fino alla mezzanotte di Roma: la pagina che la usa resta statica e scade
  con lei. Le date si confrontano come testo `AAAA-MM-GG`.
- **Un componente client**: `src/components/item-list.tsx`. Props semplici più l'action; dopo l'aggiornamento
  (`flushSync`) sposta il focus sul primo elemento nuovo e annuncia il risultato in un `role="status"` che c'è da
  subito; ciò che senza JavaScript non funziona sparisce con `noscript:hidden`.
- **I metadati di una pagina**: `generateMetadata` di `[[...uri]]/page.tsx`. `metadataProps()` di
  `src/templates/props.ts` porta il nodo nelle props di `pageMetadata()` (`src/lib/metadata.ts`), che non conosce le
  query, col nome e l'immagine del sito; senza nodo, `notFound()` anche lì, così vale il titolo della 404.
- **Dati strutturati**: `<JsonLd data={{ "@type": … }} />` (`src/components/json-ld.tsx`), accanto a ciò che descrive:
  `Organization` nel layout, `WebSite` nella pagina della home, `BreadcrumbList` nel breadcrumb, `Article` nel template
  dell'articolo, a cui la rotta passa nome e indirizzo del sito.
- **Un template**: `src/templates/article.tsx`. Riceve il suo ramo già letto e non fa richieste (i dati del layout, come
  l'anagrafica in Contatti, glieli passa la rotta); i testi fissi da `getTranslations()`; i tipi delle query diventano
  props con `src/templates/props.ts`.
- **Un componente**: `src/components/item-grid.tsx`. Props semplici (testi, link, immagini come `{ src, alt, width,
  height }`), nessun tipo delle query né testo proprio. Un'immagine sta in un riquadro `bg-current/5` con `fill`, e le
  proporzioni dalle sue misure quando ci sono.
- **Un modulo**: `<SiteForm form="contatti" />` (`src/components/form/site-form.tsx`) in un template; il modulo nuovo
  sta in `config/forms.json`, i suoi testi in `forms.{slug}` di ogni lingua, e nel CMS in Moduli → Gestione.
- **Lo stesso schema nel server e nel browser**: `src/lib/form-schema.ts`. Zod mini a namespace, da file server solo
  tipi, e i testi già scritti nelle props.
- **Testi con chiavi che vengono da `config/`**: `formTexts()` di `src/lib/forms.ts`, un `createTranslator()` per livello
  su un tipo scritto a mano.
- **Un test nel browser**: `test/e2e/forms.spec.ts`. Elementi per ruolo ed etichetta, errori con
  `toHaveAccessibleDescription`, i casi senza JavaScript in un `describe` con `test.use(withoutJavaScript)`. Gli aiuti
  comuni stanno in `test/e2e/helpers.ts`: un caso che clicca qualcosa che vuole JavaScript (velo, cursore, «Mostra
  altri», menu) aspetta prima il JavaScript del layout e l'idratazione della pagina, che arriva dopo (`ready()`): un
  clic su un link non ancora idratato carica la pagina per intero. Uno che clicca un elemento appena arrivato sullo
  schermo aspetta che la sua entrata sia finita, perché mentre sale si sposta fra la pressione e il rilascio.
- **I testi**: nei componenti server `getTranslations()`, coi tipi di `src/global.ts`; il menu con `getMessages()`. Ai
  componenti client un `NextIntlClientProvider` ristretto ai loro testi, come quello del layout per `error.tsx`, mai
  tutti i messaggi.
- **La lingua**: `getLocale()` di next-intl, che la legge da `next/root-params`; mai `params` né `setRequestLocale`.
  La home di una lingua è `homePath(locale)`.
- **Le pagine statiche**: `ensureStatic = "navigation"` nel layout di `[locale]` vale per ogni rotta sotto. Un dato
  fuori cache, un cookie o un header fermano `next dev` e la build. `generateStaticParams` del layout dà le lingue,
  quello del catch-all gli indirizzi di `loadUris()` nella lingua, home compresa (`{ uri: [] }`); un indirizzo che non
  c'è si genera alla prima visita e resta. Ogni pagina scade alla mezzanotte di Roma, con `today()` del layout: la
  prima visita dopo riceve ancora la pagina di ieri e la fa rigenerare, e la rigenerazione rifà anche la scelta in
  cache (provato con una scadenza di 20 s).

## SEO

Come Yoast (D9), dal nodo della pagina e da `generalSettings`, in `generateMetadata` della rotta e del layout, con le
funzioni di `src/lib/metadata.ts`, che non conoscono le query.

- **Il layout** (`siteMetadata()`) dà a ogni pagina il `metadataBase` (l'indirizzo del sito), il titolo predefinito (il
  nome del sito) col modello degli altri (`site.titleTemplate`, «%s · Demo»), la descrizione del sito
  (`site.description`) e una condivisione del sito, che vale dove una pagina non scrive la sua, come la 404. Dà anche
  `viewport.themeColor`, il colore di fondo chiaro e scuro, che ripete `--background` di `globals.css`.
- **L'indirizzo del sito** è `generalSettings.url` del CMS o `url` di `content/site.json`; senza, `loadLayout()` mette
  quello di produzione di Vercel (`productionUrl()` di `src/lib/env.ts`, da `VERCEL_PROJECT_PRODUCTION_URL`), così su
  Vercel canonici, hreflang, sitemap, `robots.txt` e JSON-LD sono sempre interi, anche nelle anteprime, che rimandano
  alla produzione. Vercel però sceglie il dominio più corto del progetto: col sito su `www` e il dominio nudo che
  rimanda lì sceglie quello che rimanda, quindi col dominio l'indirizzo va scritto, e il fallback serve alle prime
  deployment su `vercel.app`. Fuori da Vercel, come «Demo» in locale e nei test, restano percorsi, `robots.txt` non
  indica la sitemap, e la build segnala il `metadataBase` mancante.
- **La pagina** (`pageMetadata()`): il titolo della sezione `seo` è già intero, come in Yoast, e passa com'è
  (`absolute`); senza, il titolo del contenuto col modello. La descrizione è `seo.metaDesc`, per l'articolo poi il
  sommario, e senza resta quella del layout: per questo la chiave manca invece di valere `null`, che la toglierebbe.
  Il canonico è l'`uri`; gli hreflang sono la pagina e le sue traduzioni pubblicate, con `x-default` sulla versione
  nella lingua predefinita o, se non c'è, sulla pagina stessa. Un archivio non ha traduzioni, quindi solo sé.
- **La condivisione** (Open Graph) è intera in ogni pagina, perché Next unisce i metadati per chiave e non in
  profondità: un `openGraph` della pagina prende il posto di quello del layout. Ha l'indirizzo, il nome del sito, la
  lingua come la vuole Open Graph (`it_IT`, da `Intl.Locale`) con quelle delle traduzioni, il tipo (`article` con le due
  date per un articolo, `website` per il resto) e l'immagine: dell'articolo la sua in evidenza, delle altre pagine
  quella del sito, `src/app/share-image.png`, importata, col nome del sito come testo alternativo. Non è più il file
  `opengraph-image.png` di Next: il layout la mette nel suo `openGraph`, ma la pagina, che scrive il suo, la perderebbe.
  Titolo e descrizione Next li copia dai metadati della pagina, e la card di X dalla condivisione.
- **La 404** ha il titolo «Questa pagina non c'è · Demo» da `generateMetadata` di `not-found.tsx`, che vale solo se
  anche `generateMetadata` della pagina chiama `notFound()`; lo stato 404 e `noindex` li dà Next.
- **JSON-LD**: l'azienda nel layout (nome, ragione sociale, indirizzo del sito, logo, che è `src/app/icon.png`, email,
  telefono, partita IVA, la sede del piede e i social come `sameAs`): un'`Organization`, o, se l'anagrafica ha orari o
  coordinate, il `LOCAL_BUSINESS` del layout (`LocalBusiness`, o il sottotipo che il sito sceglie) con
  `openingHoursSpecification` (i giorni con la stessa fascia in una voce, `hoursSchema()` di `src/templates/props.ts`),
  `geo` e `hasMap`. `WebSite` in home al posto del breadcrumb (nome, indirizzo e lingua, da cui Google prende il nome
  del sito); `BreadcrumbList`; `Article` (titolo, sommario, pubblicazione e ultima modifica, immagine in evidenza, e
  l'azienda come autore ed editore, perché un sito d'azienda scrive come azienda). L'azienda e il sito hanno un `@id`
  (`structuredIds()` di `src/lib/metadata.ts`, `…/#organization` e `…/#website`), con cui `WebSite` e `Article` la
  citano invece di ripeterla; `Article` scrive anche nome e indirizzo, così si legge da solo. Un valore `null` resta
  fuori. Niente `FAQPage`: Google ne mostra i risultati solo per siti governativi e sanitari.
- **`sitemap.ts` e `robots.ts`** sono statici e hanno i tag delle loro query (`posts`, `taxonomies`, `media`, `project`,
  `details`), quindi il webhook li aggiorna come le pagine; leggono il `Layout` della lingua predefinita. La sitemap dà
  gli indirizzi di `loadUris()`: col CMS i contenuti con la loro ultima modifica (`lastModified`), i termini, a pagine
  come i contenuti (`TermUris`), e gli archivi, che l'API non elenca, dalle voci interne dei menu di `messages/`; senza
  CMS ogni file di `content/`, senza data, perché un file non sa quando è cambiato. Gli archivi dei menu sono anche fra
  le pagine che la build genera.
- **`<Analytics />`** di `@vercel/analytics/next` e **`<SpeedInsights />`** di `@vercel/speed-insights/next` nel
  layout: le visite e la velocità vissuta da chi visita, senza cookie né `localStorage` (cercati nei due pacchetti).
  Gli script ci sono solo sulle deployment di Vercel, e in locale le loro richieste rispondono 404. Col piano Hobby,
  l'unico che il modello presuppone, Web Analytics conta 50.000 visite al mese e Speed Insights 10.000 eventi in 30
  giorni, condivisi fra i progetti dell'account, e Speed Insights mostra solo il punteggio complessivo; oltre, la
  raccolta si ferma, senza costi.

## Redirect e header

- `config/redirects.json` è il formato di `redirects()` di Next (`source`, `destination`, `permanent`: 308 o 307), col
  suo schema in `src/lib/config.ts`: partenze che iniziano con una sola barra e finiscono con la barra, uniche anche
  nelle maiuscole (Next le confronta senza); destinazioni interne o `https://`, mai `//host`; al più 1024; e nessun giro
  seguendo le destinazioni che sono partenze. I giri si cercano fra indirizzi scritti uguali, senza espandere i
  parametri (`ponytail:`). `content.test.ts` e il test col CMS vogliono un nodo per ogni destinazione interna senza
  parametri.
- `next.config.ts` importa i redirect già validati da `src/lib/config.ts` (Next carica la configurazione col suo hook
  CommonJS, che legge TypeScript e JSON), quindi un file sbagliato ferma `check` e la build.
- I redirect vengono prima del proxy, e Next confronta la partenza per intero: `/vecchia/` risponde subito, `/vecchia`
  prende prima la barra dal proxy. Per questo le partenze finiscono con la barra.
- Gli header di D5 valgono per ogni risposta (`/:path*`), e `poweredByHeader: false` toglie `X-Powered-By`:
  - `Content-Security-Policy` intera ma senza nonce, che vorrebbe pagine dinamiche: tutto dal sito (`'self'`), gli
    script e gli stili in linea che Next e Motion scrivono (`'unsafe-inline'`), le immagini anche `data:` (l'arco di
    `ScrollMask`) e `blob:`, nessun `<object>`, `base-uri` e `form-action` del sito, `frame-ancestors 'none'`. In
    sviluppo anche `'unsafe-eval'` per React, `ws:` per il ricaricamento di Next e gli script di prova di Vercel
    Analytics e Speed Insights. L'unico riquadro di un altro sito è la mappa di Google (`frame-src
    https://www.google.com`). Le immagini esterne passano da `next/image`, quindi dal sito; un sito che aggiunge un
    servizio esterno lo aggiunge qui. Il test nel browser raccoglie le violazioni su Home, articolo, Contatti e blog, e
    con la mappa aperta;
  - `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`
    senza fotocamera, microfono, posizione né Topics;
  - `Strict-Transport-Security` di due anni coi sottodomini: Vercel da sé lo mette, sui domini dei clienti, senza i
    sottodomini; `preload` no, perché è un impegno col cliente su tutto il suo dominio;
  - sulle build d'anteprima (`VERCEL_ENV=preview`) `X-Robots-Tag: noindex`, che Vercel mette da sé solo sui suoi
    indirizzi e non su un dominio del cliente dato a un branch.

## Moduli

Un modulo è una voce di `config/forms.json` (D2, D8), con lo slug di Moduli → Gestione del CMS come chiave: i campi
(`name`, `type`, `required`, `maxLength`, `options`, `autocomplete`) e le email, per nome (`notify` con `to`, `confirm`
con `toField`). I testi stanno in `messages/`: `forms.{slug}` (titolo, etichette, scelte, bottone, conferma, oggetto e
testo di ogni email) e `form`, comuni (facoltativo, scegli, invio in corso e fallito, un errore per tipo, «Sì»). Il
tag `<privacy>` delle etichette porta a `navigation.footer.privacy`, che `SiteForm` legge fuori dai tipi, perché un
sito senza moduli può non avere l'informativa; dove un'etichetta ha il tag, `messages.test.ts` la vuole in ogni lingua.

- **Lo schema di `forms.json`** (`src/lib/config.ts`) vuole per ogni tipo le sole sue chiavi; nomi camelCase senza
  `_`, perché sono chiavi dei testi e `name` degli input, e così non incontrano il campo trappola (`website_url`); nomi
  unici; da 1 a 50 campi e `maxLength` al più 5000, i tetti di `submitForm`; la conferma su un campo email
  obbligatorio. `validateEnv()` aggiunge le regole che dipendono dall'ambiente: senza CMS ogni modulo vuole un avviso,
  e in produzione, se un modulo manda email, `SMTP_URL` e `MAIL_FROM`. Che lo slug esista nel CMS nessun test lo può
  dire senza scrivere un messaggio: il CMS valida i campi prima di cercare il modulo, e il test col CMS prova solo la
  mutation, con un messaggio vuoto.
- **I testi** li legge `formTexts()` (`src/lib/forms.ts`) con `getMessages({ locale })`, che vale anche nella server
  action, dove `next/root-params` non c'è. Campi, scelte ed email hanno nomi che vengono da `forms.json`, e i tipi di
  next-intl seguono una sola parte variabile per chiave: un `createTranslator()` per livello (etichette, scelte di un
  campo, email), sul tipo scritto in `FormTexts`. Che ogni nome abbia il suo testo lo prova `messages.test.ts`, con le
  etichette uniche e nei 200 caratteri del CMS. Il consenso porta all'informativa col tag `<privacy>`, verso
  `navigation.footer.privacy`, e in una scheda nuova, così il modulo tiene i valori; davanti al tag l'apostrofo è
  `’`, perché per l'ICU uno dritto lo renderebbe testo.
- **`SiteForm`** (`src/components/form/site-form.tsx`) prepara sul server i campi con etichette, scelte ed errori nella
  lingua della pagina, e lega modulo e lingua a `sendForm`. **`FormFields`** (`form-fields.tsx`) è il form nel browser,
  in file JavaScript suoi con Zod (`lazy.ts`), con `useActionState`: `noValidate`, lo schema di `src/lib/form-schema.ts`
  all'invio e poi a ogni modifica, l'errore sotto il campo con `aria-describedby` e `aria-invalid`, il focus sul primo
  da correggere; `required`, `type`, `maxlength` e `autocomplete` restano per lettori di schermo e tastiere. Invia da
  `onSubmit` con `startTransition`, perché l'`action` di React dopo l'invio svuoterebbe il form, e se le email non
  partono i valori resterebbero persi. La conferma prende il posto del form, col focus; quando Next nasconde la pagina
  (Activity) un `useLayoutEffect` di pulizia cambia la chiave del form, che torna vuoto. Gli id vengono da `useId()`,
  unici anche fra pagine nascoste. Senza JavaScript il form va al server, che rimanda la pagina con errori e valori
  nello stesso posto.
- **Lo schema dei valori** va nel bundle del browser: Zod mini importato a namespace, e da `config.ts` solo tipi, così
  `forms.json` con i suoi indirizzi resta sul server (`forms.test.ts` lo controlla). Ogni campo porta gli errori già
  scritti nella sua lingua, quindi il browser non formatta testi. Le regole sono quelle dell'HTML: valori senza spazi
  intorno e con gli a capo di Windows contati come uno, come `maxlength`; un facoltativo vuoto vale `undefined`;
  `z.email()`, l'URL solo `http(s)`, la data `AAAA-MM-GG`, il numero col punto.
- **`sendForm`** (`src/lib/form-action.ts`) segue D8: modulo e lingua, che arrivano dal browser, in `forms.json` e in
  `routing.ts`, o lancia; un bot risponde come un invio: il campo trappola pieno, o il tempo di compilazione
  (`ELAPSED`, che il form scrive all'invio coi millisecondi dalla sua comparsa) che manca o è sotto `MIN_ELAPSED`, un
  secondo; vuoto è un invio senza JavaScript, e passa. Poi lo schema, con gli errori e i valori rimandati; le email
  tutte insieme, e se una non parte lo stato `failed` coi valori e niente al CMS; infine, col CMS, `submitForm` con
  `afConsoleMutation()`, il cui errore va nei log. Nei log va solo ciò che non dice chi ha scritto: dell'SMTP codice e
  comando (l'errore intero ha gli indirizzi), del CMS il messaggio. Etichette e scelte vanno al CMS e negli avvisi nella
  lingua predefinita (`submissionFields()`), la lingua del visitatore in `locale`.
- **Le email** (`sendEmails()`): un avviso va agli indirizzi di `to`, nella lingua predefinita, col suo testo, le righe
  `Etichetta: valore` dei campi pieni e il `Reply-To` del primo campo email; una conferma va all'indirizzo di
  `toField`, nella lingua del visitatore, col solo suo testo. Ognuna in testo e in HTML (`emailHtml()`): l'oggetto come
  titolo sotto una riga d'accento, il testo e, nell'avviso, i campi con etichetta e valore, in tabelle e stili in linea
  coi colori di D10, perché i client di posta non leggono altro; ciò che il visitatore ha scritto vi entra come testo.
  Partono con nodemailer dall'SMTP di `SMTP_URL`, che si arrende dopo 10 s di connessione o di saluto e 20 di silenzio;
  fuori produzione, senza, finiscono in console, in testo.

## Indirizzi

- Gli indirizzi sono quelli del CMS: la lingua predefinita senza prefisso (`localePrefix: "as-needed"`), sempre con la
  barra finale. `/it/…` porta allo stesso indirizzo senza prefisso: next-intl risponde 307, e `src/proxy.ts` ne fa un
  308, perché la lingua non si sceglie dal browser e il rimando non cambia mai.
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
  lingua porta alla traduzione o, senza (un archivio), alla sua home. Nome del sito, sede e social del menu mobile
  vengono da `loadLayout()`, già in cache. Sotto `lg` il menu sta nel menu mobile; senza JavaScript, che il menu
  mobile vuole, sta nella testata anche lì (`noscript:`). Un menu vuoto, come in una landing, toglie menu e hamburger.
  Da `lg` la testata è una griglia di tre colonne, col menu al centro fra il nome e le lingue (scelta dell'utente).
  Lingue e hamburger distano 24 px (`gap-x-6`), quanto l'hamburger dal bordo (`px-6`); il menu mobile ripete la
  stessa riga, con lingue e X nello stesso gruppo, così la X cade sull'hamburger.
  La testata sta sempre ferma sotto il marquee (`sticky`, scelta dell'utente), alta `--header-height` di
  `globals.css`: la sua riga col bottone del menu mobile, 6rem, e da `lg` col testo, 4,25rem. La riga non va mai a
  capo (`NavLinks` scorre di lato), quindi l'altezza si scrive in CSS e non si misura; senza JavaScript, sotto `lg`, il
  menu va in una seconda riga e la testata è più alta di 8 px. `--header-bottom` (marquee più testata) è dove si
  fermano le scene `sticky` che non coprono lo schermo intero (`HorizontalScroll`, `ScrollPath`, `StackedCards`, la
  colonna di Contatti) e dove arrivano le ancore (`scroll-padding-top`, che legge anche Lenis); quelle a tutto schermo
  (`top-0 h-screen`) le coprono marquee e testata, come prima il marquee. La 404 rende la stessa testata, con le
  altre lingue verso le loro home; la pagina d'errore, un componente client, ne è senza.
- **Il breadcrumb** (D14) lo rende la pagina, in cima al `<main>`, tranne in home: la home di `breadcrumb.home`, i
  passi di `trailProps()` (`src/templates/props.ts`) e la pagina aperta, con `aria-current="page"`, e gli stessi passi
  nel JSON-LD `BreadcrumbList`. Una pagina prende gli antenati da `ancestors`; ogni altro nodo il nodo di
  `parentOf(uri)`, che la query chiede con l'alias `genitore`, se è un archivio o un termine: la home e `/category/`
  (che non esiste) restano fuori. I termini hanno un livello sopra di sé, non tutta la catena (§6 del piano). Gli
  indirizzi del JSON-LD sono interi col `generalSettings.url` del sito; senza, come in «Demo», sono percorsi.
- **I filtri** (D14) sono link alle pagine delle categorie, che esistono già, più «Tutti» verso l'indirizzo di
  `archive.filters.post.href`, perché l'API non dà l'archivio a partire da un termine. Le categorie sono il campo radice
  `categories` di `Pagina` (`hideEmpty`, nella lingua di `$language`), chiesto da ogni pagina perché la query è una
  sola; la riga sta dove uno dei suoi link è la pagina aperta, cioè sul blog e sulle sue categorie, e il menu della
  testata e i filtri sono lo stesso componente, `NavLinks`: una riga sola che, se non ci sta, scorre di lato senza barra
  (scelta dell'utente), con l'utilità `scroll-fade-x` di `globals.css`: sfuma per 2rem il bordo da cui c'è altro, mosso
  dallo scroll della riga (`animation-timeline: scroll(self inline)` su due proprietà registrate con `@property`), e il
  focus resta fuori dalla sfumatura (`scroll-padding-inline`); un browser senza scroll-timeline la lascia senza barra e
  senza sfumatura. Non muove niente, quindi resta con «riduci movimento», e il test che con «riduci movimento» non vuole
  animazioni la esclude per nome. Tailwind 4.3 ha solo maschere ferme (`mask-x-from-*`), che sfumerebbero la prima voce
  a riposo e l'ultima a fine corsa. Una riga, perché andando a capo la sua altezza dipenderebbe dal carattere, e lo
  scambio fra quello di riserva e Geist farebbe saltare le schede sotto (CLS 0,12 sul blog a 412 px, prima). I filtri
  hanno `inPlace`: niente velo (`data-transition-ignore`), niente ritorno in cima (`scroll={false}`), la riga ferma
  sullo schermo e il focus che resta. La pagina nuova è un albero nuovo, alto quanto le sue schede, e la vecchia
  sparisce nascosta da Activity: il browser terrebbe fermo ciò che sta sotto la pagina (scroll anchoring), e la riga
  salterebbe di quanto cambia l'altezza, come dopo uno scroll con la rotella da «Eventi» a «Tutti». `NavLinks` ricorda
  al clic dove stava la riga e se il link aveva il focus; montando, la pagina nuova scorre perché la sua riga stia lì, e
  il focus va allo stesso link. Anche il titolo è della pagina nuova, e rientrerebbe (`SplitText`): prima del primo
  disegno `NavLinks` porta alla fine le animazioni CSS di ciò che in `<main>` sta sopra la riga, così il titolo cambia
  fermo e a entrare sono solo le schede. Solo quelle a tempo e con una fine: una legata allo scroll resterebbe ferma
  alla fine, e su una infinita (`ScrollHint`) `finish()` lancia, e la pagina diventerebbe quella d'errore.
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
`text-sm uppercase tracking-widest`; la pagina aperta nel menu è in `text-accent`. Ogni bottone, e ogni link che ne ha
l'aspetto, è `FillButton`: una pillola col bordo, `text-sm uppercase tracking-widest`, con misure e spazi di chi lo usa;
un `<button>` acceso ha la mano come un link (`globals.css`: Tailwind 4 gli lascia la freccia);
`DotButton` e `SwapButton`, con lo stesso aspetto e un gesto loro, stanno solo nell'invito della Home (D12).
I link fuori da un testo hanno la riga di D10 (l'utilità `link` di `globals.css`, uno sfondo che segue anche gli a capo):
menu, lingue, breadcrumb, termini, piede, recapiti, titoli delle schede; quelli dentro `RichText` restano sottolineati.

I campi dei moduli hanno angoli di 4 px (`rounded`) e il bordo `border-current/60`; un errore colora il bordo e il
testo sotto il campo con l'accento, l'unico colore degli stati. `color-scheme: light dark` fa seguire il tema ai
controlli nativi (data, selezione, spunta), e la spunta ha l'accento (`accent-accent`). Il piede ha i colori della
pagina invertiti (`bg-foreground text-background`), come il velo, e le pagine di servizio di `navigation.footer`, Note
legali, Privacy Policy e Cookie Policy, con «Torna su», che porta il focus al contenuto come «Salta al contenuto» e
passa senza velo (`data-transition-ignore`).

Il testo formattato passa solo da `RichText` (`src/components/rich-text.tsx`), con gli stili scritti lì in Tailwind
(titoli, elenchi, citazioni, link sottolineati): `@tailwindcss/typography` porterebbe colori e misure da riscrivere. Le
immagini passano da `next/image`, con gli store Vercel Blob e i segnaposto di «Demo» (`picsum.photos/seed/`) fra i
`remotePatterns`; il redirect di picsum lo segue l'ottimizzatore senza ricontrollarlo. Nelle schede l'immagine è
decorativa (`alt=""`), perché il link ha già il titolo. L'immagine più grande in cima (hero, articolo) ha
`loading="eager"` e `fetchPriority="high"`, la prima riga delle schede di un archivio `loading="eager"` (la prima anche
`fetchPriority="high"`), e l'immagine del popup si scarica col dialog ancora chiuso: sono gli LCP delle loro pagine. Le
date si scrivono col fuso di Roma, quello del CMS (`timeZone` di `src/i18n/request.ts`).

## Movimento

Il movimento arricchisce un HTML che si legge già fermo (D12): niente sopra la piega nasce invisibile in attesa di
JavaScript, ogni effetto si ferma con «riduci movimento», e senza JavaScript tutto si legge.

- **Il velo** (`src/components/page-transition.tsx`, D11) è next-transition-router con `auto`, che sente i clic sui
  link su `<html>`, prima del `next/link` di React su `document`, e una tenda `bg-wash` mossa da Motion in due metà di
  0,6 s. La tenda è un popover nel top layer, aperto solo durante il velo, e prende clic e freccia. Finché si muove
  `<html>` ha `data-transition` (`leaving`, `entering`): in `globals.css` ferma con `leaving` le entrate della pagina
  nuova, che partono quando la tenda comincia a scoprirla. La barra di scorrimento resta, accanto alla tenda (D11):
  toglierla, anche tenendone lo spazio, allargava `vw`, e i `clamp` della pagina crescevano per tornare indietro a
  pagina scoperta; il test nel browser apre un Chromium suo, con la barra, perché Playwright gliela nasconde
  (`--hide-scrollbars`). Con «riduci movimento» la pagina cambia subito;
  indietro e avanti del browser non hanno velo; «Salta al contenuto» e i filtri del blog hanno
  `data-transition-ignore`, il primo perché il router non sposterebbe il focus, i secondi perché cambiano la pagina sul
  posto (D14). Quando la tenda copre, il velo non naviga con `router.push` ma ripassa il clic al link, con
  `data-transition-ignore` per un attimo: la navigazione è quella di `next/link`, con le opzioni e il prefetch del link
  (per Next un `router.push` non viene da un link, e sotto il lucchetto di `instant()` avrebbe solo il guscio). Un link
  che `next/link` non prende, come quelli del testo formattato, passa da `router.push`.
- **Il velo fra due lingue.** Un link a un'altra lingua cambia il parametro del layout radice, e Activity tiene nascosto
  il layout di prima, con la sua tenda: le tende sono una per layout, lo stato del velo (`covered`, `uncovering`) uno
  per documento. Copre la tenda del layout che se ne va; il layout che arriva, nuovo o rimostrato da Activity, scopre
  con la sua in un `useLayoutEffect`, e quello nascosto chiude la sua, tranne la tenda che sta scoprendo: in sviluppo
  React smonta e rimonta l'effetto per prova (Strict Mode), e la pagina nuova comparirebbe di colpo. Passando all'altro
  layout React riprende `<html>` e gli toglie gli attributi che non sono suoi, quindi `data-transition` si riscrive a
  ogni metà.
- **Il righello** (`src/components/scroll-ruler.tsx`, D12) sta al posto della barra di scorrimento da `xl` e col mouse:
  `globals.css` nasconde la barra del browser alle stesse condizioni, con JavaScript (`scripting: enabled`), e
  `ScrollRuler` di `lazy.ts` lo rende solo nel browser e solo lì (`matchMedia`), in file JavaScript suoi: non pesa
  sull'HTML, e un telefono, dove resta la barra, non lo scarica (lo prova `motion.spec.ts`). Ha quattro parti, senza
  fondo: tacche e testi sono bianchi in `mix-blend-difference`, quindi neri sul chiaro e bianchi sullo scuro. Ognuna sta
  al primo livello della pagina (il contenitore è `contents`), perché un contenitore con un suo contesto le invertirebbe
  su di lui.
  - Il nastro è fisso, alto quanto la pagina, e lo scroll lo sposta di quanto è scorsa (`translate3d`), nello stesso
    fotogramma delle lettere che gli stanno accanto. Le tacche stanno in centesimi della sua altezza, col passo dei
    numeri scelto perché stiano ad almeno 120 px. L'indicatore, fisso, sta sullo schermo alto quanto la pagina è
    letta, quindi sempre sulla tacca della sua percentuale: la tacca del centesimo `p` sta a
    `p·H − p·(H − schermo) = p·schermo`. Le tacche sono elementi, non un gradiente, che a posizioni frazionarie sarebbe
    sfocato.
  - I titoli sono gli `h2` visibili di `<main>` (Activity nasconde gli altri), alla loro posizione senza `transform` né
    `sticky` (`offsetTop`), rimisurati quando la pagina cambia indirizzo o altezza. Ognuno è una riga di lettere che
    resta ferma in un angolo: le lettere la lasciano col loro `transform`, calcolato dallo scroll a ogni fotogramma come
    in getartcraft.com, quindi il volo va avanti e indietro con la rotella. I posti sono quattro: la fila in fondo
    (piccoli, le due sezioni da leggere), il nastro (in verticale accanto alla tacca, dove la tacca entra dal basso),
    il posto in alto (grande, quando la tacca passa il 35% dello schermo), la fila delle lette sopra di lui (piccole,
    quando arriva il titolo dopo). Ogni passaggio dura 200 px di scroll, e ogni lettera vola per metà del passaggio, una
    dopo l'altra, con `x` che rallenta e `y` che accelera, quindi lungo una curva; il titolo aperto lascia il posto
    nella prima metà, prima che atterri la prima lettera del prossimo. Le misure delle lettere e della pagina si
    prendono fuori dai fotogrammi (`offsetLeft`, rifatte quando una riga o la pagina cambiano misura): una lettura dopo
    una scrittura, nello stesso fotogramma, farebbe ricalcolare la pagina intera. Lo scroll scrive solo il `transform`
    e l'opacità che cambiano. Le lettere stanno in un riquadro largo 28rem, a destra: il browser inverte i colori su
    tutto il riquadro, e a tutto schermo la Home perdeva fotogrammi. Finito il `<main>` i titoli spariscono, e lasciano
    il posto all'invito e al piede.
  - Fermi a metà del passaggio di un titolo verso l'alto, dopo mezzo secondo dall'ultima rotella (l'evento
    `virtual-scroll` di Lenis) la pagina va al capo più vicino, così un titolo non resta a pezzi. Solo dopo la rotella:
    i tasti, le ancore, la presa e gli `scrollTo` non scattano. Lo `Snap` di Lenis non basta: tira verso i suoi punti
    anche fuori dai passaggi, dove non vola niente.
  - Col mouse sopra la presa, il nastro si dissolve e compare la panoramica: la pagina intera nell'altezza dello
    schermo e la linea della freccia, senza la fascia grigia della parte visibile, che l'utente ha scartato; le lettere
    dei titoli volano accanto, dove stanno le loro sezioni, in un tempo (un `MotionValue` animato) e non con lo
    scroll. La presa prende clic e trascinamento e li passa a Lenis, con «riduci movimento» senza scorrere. La
    panoramica si apre solo dalla presa, e resta finché il mouse sta su presa o titoli: nella panoramica una fascia
    trasparente, alta quanto lo schermo e larga fino al titolo più lungo (`RIGHT` più la sua larghezza in piccolo,
    rimisurata con le lettere), prende il mouse sotto le lettere, così fra un titolo e l'altro non si esce dal
    righello (gli eventi stanno sul contenitore `contents`), e un clic nel vuoto fra due titoli non arriva alla pagina.
  - Un clic su un titolo porta la pagina dove lui è aperto in alto, alla fine del suo passaggio, con Lenis. Si
    cliccano solo le lettere che si vedono: lo strato dei titoli è `pointer-events-none`, e ogni lettera prende i clic
    (`pointer-events: auto`, scritto con `transform` e opacità) finché la sua opacità non è zero e i titoli non sono
    finiti, tranne nella panoramica. Sul nastro le lettere stanno sotto la presa, che prende il clic per sé. Le
    lettere restano nascoste ai lettori di schermo, che arrivano alle sezioni dai titoli della pagina.
  - Con «riduci movimento» i titoli cambiano posto interi, a metà del passaggio, e la pagina non scatta.
  - Lo scroll scrive solo sugli elementi che si muovono: una variabile sul contenitore la erediterebbero le settecento
    tacche, ricalcolate a ogni fotogramma, e la Home scorsa veloce perdeva fotogrammi. La percentuale, su un'etichetta
    piena d'accento che si legge su ogni fondo, è un componente suo, che si ridisegna da solo; le tacche sono
    memorizzate.
  - axe-core non sa calcolare `mix-blend-mode`, e i test lo escludono dal righello (`axe()` di `test/e2e/helpers.ts`):
    è decorazione nascosta ai lettori di schermo, a cui WCAG 1.4.3 non chiede contrasto; ciò che informa, la
    percentuale, sta sull'etichetta piena.
- **Il top layer** ha un ordine solo (`raiseTopLayer()` di `src/lib/top-layer.ts`): i popover con `data-top-layer`
  tornano in cima nell'ordine del documento, la tenda e poi il cursore. Lo chiamano il velo quando apre la tenda, e
  menu mobile e popup dopo `showModal()`, senza osservare il documento. Sopra un dialog modale la tenda si vede ma è
  inerte, come tutto ciò che sta fuori dal dialog: i clic arrivano al menu sotto di lei, e il router ignora un secondo
  link mentre la tenda scende.
- **Il cursore** (`src/components/cursor.tsx`) è un punto d'accento che segue la freccia con la molla di
  `src/lib/pointer.ts`; si vede solo con `pointer-fine:` e `motion-safe:`. Legge gli attributi più vicini alla freccia:
  `data-cursor="open"` è il cerchio con «Apri» e `data-cursor="drag"` quello con «Trascina», che `Carousel` mette sulle
  sue slide dove c'è da scorrere (i testi sono `cursor` dei messaggi, passato dal layout); un valore vuoto lo fa
  sparire (`FillButton`); `data-cursor-color` sceglie un tono di `TONES`: `page` dove lo sfondo è d'accento. Sui
  bottoni che cambiano solo col mouse, in CSS (`WhatsAppButton`, `DotButton`, `SwapButton`), il punto resta, col tono
  `page`: l'accento è il loro fondo o li riempie. Mentre il velo si muove resta un punto. Il punto si muove anche
  quando non si vede, perché `FillButton` lo legge.
- **`FillButton`** (`src/components/fill-button.tsx`) copre la pillola con un cerchio d'accento centrato sul punto del
  cursore (`clip-path` calcolato da `useTransform` sui motion value di `pointer.ts`): in 0,7 s, piano all'inizio, così
  si vede il punto gonfiarsi, poi di corsa fino al bordo (`FILL`); uscendo rientra nel punto in 0,5 s (`DRAIN`). Pieno
  il ritaglio è `circle(150%)`, che copre anche un bottone che si sposta. Il bordo prende l'accento e premuto il
  bottone si stringe (`active:scale-[0.97]`), in CSS. Col focus della tastiera nasce dal centro, col tocco niente, con
  «riduci movimento» il colore arriva subito. Con `held` è pieno da subito e ci resta, senza freccia né focus: lo
  usano i due bottoni del menu mobile.
- **`Magnet`** (`src/components/effects/magnet.tsx`) sposta ciò che contiene verso la freccia, di un terzo della
  distanza dal suo centro da fermo, con una molla; lasciato torna al suo posto. Sente la freccia sull'elemento che si
  muove, e non in un'area ferma attorno: così «sopra» vale insieme per lui e per il `FillButton` che contiene. Con
  un'area ferma, dopo uno scatto del mouse il bottone arrivava sotto la freccia ferma senza un evento, e restava
  vuoto. `rounded-full` gli dà la forma del bottone, o sentirebbe la freccia negli angoli.
- **Le entrate sono in CSS**: `animate-rise` (parole e righe sotto una maschera) e `animate-enter` (blocchi che salgono
  comparendo) in `@theme` di `globals.css`, tolte da `motion-reduce:animate-none`. `SplitText` è un componente server:
  rende il titolo con `aria-label` e le parole nascoste ai lettori di schermo, sfalsate di 0,075 s; entra col primo
  disegno, anche senza JavaScript. `Reveal` è client solo per far aspettare un blocco che nasce sotto lo schermo: lo
  mette in `data-waiting` (fermo e trasparente) finché non sale di un decimo dello schermo, o finché il focus non entra
  in lui (col Tab Firefox porta un link solo fino al bordo dello schermo). `FadeImage` fa lo stesso con le immagini:
  aspetta caricamento e metà sullo schermo, poi compare in 0,25 s. Activity rimostra una pagina con le animazioni CSS
  che ripartono, e gli effetti rifanno l'attesa.
- **Il carosello** (`src/components/carousel.tsx`) è il core di Swiper (`A11y`, `Keyboard`, `Navigation`,
  `Pagination` a barra; le frecce cambiano slide quando il carosello è sullo schermo, Pagina su e giù restano alla
  pagina), sta in file JavaScript suoi (`lazy.ts`) ed è montato in un `useEffect` sul markup che il server ha già reso:
  `<Swiper>` di `swiper/react` crea l'istanza durante il render, e il `Date.now()` del costruttore ferma il prerender
  con Cache Components. Sopra le slide il cursore dice «Trascina» (`data-cursor="drag"`, messo nell'effetto e tolto
  quando Swiper si blocca perché le slide stanno tutte in vista); una slide col suo `data-cursor` vince, come le foto
  della galleria con «Apri». Le frecce sono `FillButton` con le icone di lucide, spente in cima e in fondo; senza
  JavaScript il carosello scorre in orizzontale (`noscript:overflow-x-auto!`, col `!` perché il CSS di Swiper non sta
  in un layer) e le frecce non ci sono. Le slide arrivano già rese (`slides`), e la loro misura è del CSS
  (`slidesPerView: "auto"`): senza classi una per volta, con `slide` quante ne entrano, e lo spazio fra loro è il loro
  margine, che Swiper conta nelle misure (`spaceBetween` lo metterebbe solo con JavaScript, spostando le schede).
- **La galleria** (`src/components/gallery.tsx`) è un `Carousel` con un'immagine per volta. Ogni foto
  è un link al suo file, che con JavaScript apre `Lightbox` (`src/components/lightbox.tsx`), il dialog del pattern a
  tutto schermo: X, frecce dei bottoni e della tastiera, che girano in tondo, e «Foto 2 di 3» in un `aria-live`.
  Chiudendo, la galleria va all'ultima foto vista e il focus al suo link, che il browser non ricorda: Swiper, al clic,
  non lascia il focus al link.
- **Le domande frequenti** (`src/components/faq.tsx`) sono `<details name="faq">`: una risposta aperta alla volta, e
  il browser apre quella dove il «trova» trova il testo. La risposta scende in 0,4 s (l'utilità `accordion` di
  `globals.css`: `::details-content` è una griglia con una riga da `0fr` a `1fr`, che anche Safari anima, e non
  l'altezza fino ad `auto`, che Safari non interpola), e risale chiudendosi: WebKit nasconde subito il contenuto di un
  `<details>` chiuso, e `Accordion` (`src/components/accordion.tsx`) lo tiene aperto con `data-closing`, fuori dal gruppo
  del `name`, finché la riga non è a zero; un clic mentre risale la riapre. La durata la legge dallo stile, perché le
  transizioni di `::details-content` non mandano `transitionend` e `getAnimations()` non le vede. Dove il browser non
  conosce `::details-content`, e con «riduci movimento», si apre di colpo.
- **La mappa a due clic** (`src/components/office-map.tsx`): finché il visitatore non la chiede è un riquadro del sito
  che dice cosa succede caricandola, con la cookie policy; col clic arriva l'iframe di Google Maps
  (`maps?q=…&output=embed`, senza chiave), e il focus va a lui. Il link «Apri in Google Maps» c'è sempre; senza
  JavaScript il bottone sparisce. La figura è un blocco con `min-w-0`: il riquadro, in proporzione e col testo più alto
  di lui, allargherebbe una griglia.
- **Il bottone di WhatsApp** (`src/components/whatsapp-button.tsx`), se l'anagrafica ha WhatsApp: un link `wa.me` col
  messaggio di `whatsapp.text`, in un `<aside>` alto zero e `sticky` in fondo allo strato della pagina, quindi fermo in
  basso mentre si scorre e, quando il piede si scopre, sopra di lui. L'`<aside>` è largo quanto la colonna del sito
  (`max-w-5xl`), e il bottone sta sul margine del contenuto: a destra, e da `xl` a sinistra, perché a destra ci sono il
  righello e i suoi titoli. Viene dopo l'invito nell'ordine del Tab, prima del piede.
- **Lenis** (`<ReactLenis root>` nel layout) segue le ancore e, dopo un clic su un link, ferma lo slancio; con «riduci
  movimento» segue la rotella uno a uno da sé (`respectReducedMotion`). Con un `<dialog>` modale aperto `globals.css`
  toglie lo scorrimento a `<html>` (`html:has(dialog:modal)`), e Lenis si ferma da sé (`autoToggle`); i dialog hanno
  `data-lenis-prevent`. Le ancore si fermano sotto la testata, perché Lenis legge `scroll-padding-top`.
- **I dialog** compaiono e spariscono in dissolvenza in 0,4 s, in CSS: `@starting-style` e `display`/`overlay` con
  `allow-discrete` in `globals.css`, fermi con «riduci movimento». Mentre spariscono non prendono la freccia
  (`pointer-events: none`), che così sente subito ciò che sta sotto.
- **Il menu mobile** (`src/components/mobile-menu.tsx`, D12) è un `<dialog>` modale sotto `lg`, aperto dall'hamburger in
  `FillButton`. Sta sotto il marquee (`--marquee-height`) e ripete in cima la riga della testata, con le stesse misure,
  e la X tonda d'accento al posto dell'hamburger; porta il focus alla X. I due bottoni stanno nello stesso punto e a
  vista sono uno solo. L'icona è la stessa in tutti e due (`Bars`): tre righe che con lo stato `opened` diventano una
  croce in due tempi, con Motion e non in CSS, perché nel dialog nascerebbe già croce, da `display: none`. La X è un
  `FillButton` tenuto pieno (`held`), e l'hamburger lo è finché il menu è aperto; alla chiusura (`onClose`) resta
  pieno se il punto del cursore sta nel suo riquadro (`lingering`), perché sotto la X l'arrivo della freccia non l'ha
  sentito, e alla prima mossa del mouse torna a sentirla da sé. Col tocco il punto non si muove, e si svuota. Le voci
  sono numerate, con la pagina aperta in accento, al centro dello spazio fra la riga e il fondo (`my-auto`); in fondo
  sede e social, da `officeOf()`, `addressLinkProps()` e `socialProps()` di `src/templates/props.ts`, che usa anche il
  piede. Accanto alla sede «— Mappa» (`site.map`) porta a Google Maps (`mapsHref()`, sulle coordinate di
  `mapQuery()`), in una scheda nuova, con «si apre in una nuova scheda» per i lettori di schermo (scelta dell'utente):
  sul telefono apre l'app. La fascia è una copia delle voci coi colori invertiti, ritagliata con `clip-path` intorno al
  suo centro: col mouse il punto di `src/lib/pointer.ts`, quindi entra ed esce dai bordi dell'elenco con la molla del
  cursore; con la tastiera il centro della voce del focus, e da una voce all'altra scorre in 0,4 s; col tocco non c'è;
  con «riduci movimento» sta sulla voce sotto la freccia. Un link a un'altra pagina lascia il menu aperto, la tenda lo
  copre e lui si chiude quando Activity nasconde la pagina; se il velo non parte (la pagina aperta, un altro sito,
  «riduci movimento») si chiude subito.
- **Il popup** (`src/components/popup.tsx`, D13) è il dialog del pattern: il server lo rende chiuso, il browser lo apre
  se `localStorage` non ha `popup:{id}`, e lo ricorda chiuso con la X, con Esc, col suo link o con un clic sullo
  sfondo. Il clic chiude se comincia e finisce fuori dal riquadro: il dialog stesso è anche il suo sfondo, quindi conta
  dove sta il puntatore, e un clic cominciato dentro, come selezionando il testo, non chiude. L'`id` è lo stesso nelle
  traduzioni.
- **Il marquee** (`src/components/marquee.tsx`, D13) è `sticky` in cima, alto `--marquee-height`, che il layout mette
  su `<html>` solo quando c'è un marquee (una classe e non `:has()`, perché Activity tiene nel documento il layout
  nascosto di un'altra lingua). Il server rende una copia del testo; nel browser le copie riempiono la striscia
  (`ResizeObserver`) e scorrono a 60 px al secondo (`useAnimationFrame`). Col mouse sopra la velocità va a zero in
  1 s; col focus della tastiera (`:focus-visible`) si ferma subito, col link della prima copia sullo schermo: il
  focus di un clic non la sposta, o il link scapperebbe da sotto il mouse. Le altre copie sono `aria-hidden` e il loro
  link ha `tabindex="-1"`: fuori dai lettori di schermo e dal Tab, ma col mouse si cliccano (`inert` li spegnerebbe).
  Quando Activity nasconde il layout la striscia misura zero: l'osservatore lo ignora, o resterebbe senza copie al
  ritorno. Con «riduci movimento» e senza JavaScript resta fermo, e un testo più largo dello schermo si scorre a mano.
- **La Home** (§3 del piano) alterna sezioni calme e scene di scroll; gli effetti stanno in `src/components/effects/`,
  coi loro commenti, e leggono lo scroll della finestra, che Lenis muove. Ognuno ha lo stato fermo per «riduci
  movimento» e per chi è senza JavaScript, e niente esce dalla larghezza dello schermo (il test lo prova da 320 a 1920
  px):
  - `ZoomParallax` (collage): tre schermi di scroll con il collage `sticky`, i livelli crescono fino a 4–9 volte dentro
    un riquadro `overflow-hidden`; fermo, la scena è alta uno schermo. Le immagini scaricano la misura dello schermo,
    che scorrendo raggiungono o superano, e con «riduci movimento» o senza JavaScript (`scripting: none`) quella del
    loro riquadro, in `sizes`; il controllo di `next/image` in sviluppo, che le misura appena caricate e ancora
    piccole, non segnala più `100vw`;
  - `ScrollText` (manifesto): lo scroll scrive solo `--progress` sul paragrafo (`useMotionValueEvent`, perché i tipi di
    Motion non ammettono variabili CSS in `style`), e ogni lettera ne ricava l'opacità con `clamp()`; parte da 0 in
    CSS. Per i siti (AB Strength, Martina Bussolino) ha `words`, parola per parola, perché in WebKit ogni elemento con
    un'opacità si dipinge a parte e per lettere su un telefono erano centinaia; e `screens`, una scena ferma sotto la
    testata alta tanti schermi, con `header` e `after` sopra e sotto il testo, `rest` (gli schermi in cui resta acceso
    prima della fine), `hint` (`ScrollHint`) e `stageClassName`, l'impaginazione del palco, che è del sito;
  - `MaskLines` e `CountUp` (numeri): le righe salgono come le entrate; il numero finale è nell'HTML, e conta da zero
    solo se nasce sotto lo schermo, con le cifre nella forma della lingua e i decimali del valore;
  - `HoverGallery` (servizi): l'anteprima è `fixed`, segue il punto di `src/lib/pointer.ts` con una molla più lenta, c'è
    solo col puntatore fine e carica le immagini alla prima riga sotto il mouse; il link della riga la copre con
    `::after`, quindi nessun antenato del link si trasforma (diventerebbe il riquadro dell'`::after`); un
    `useLayoutEffect` di pulizia la chiude quando Activity nasconde la pagina;
  - `StackedCards` sopra `ScrollPath` (metodo): un `<ol>` di voci `sticky` sotto la testata, che si rimpiccioliscono
    del 5% per ogni scheda che arriva dopo; la linea è `sticky` sotto la testata come le schede, così si fermano
    insieme, per tutta la scena, alta più schermi, e si disegna con `pathLength` dall'ingresso della scena alla sua
    fine. Sulle schede d'accento `data-cursor-color="page"`;
  - `PerspectiveSections` (visione): il testo su fondo d'accento, `sticky`, si allontana inclinandosi mentre l'immagine
    sale e si raddrizza; inclinate e rimpicciolite, le due scene restano dentro lo schermo;
  - `TextParallax` (parole): ogni riga ripete quattro volte il testo con la sua immagine in una pillola, parte da un
    punto diverso (`-left-[40%]`…) e scorre di 10vw da una parte o dall'altra; ferma parte dall'inizio, nella colonna;
  - `HorizontalScroll` (lavori): il server rende una striscia che si scorre a mano (`overflow-x-auto`, col focus, una
    regione col nome del titolo, coi pannelli che tengono la loro larghezza), ed è lo stato fermo; nel browser
    `ResizeObserver` misura quanto la striscia esce dal palco (`scrollWidth`, che alla prima misura è ancora ferma), e la
    scena diventa alta uno schermo in `svh` più quella distanza per `pace`. La prima misura sta in un
    `useLayoutEffect` e scrive l'altezza nella pagina, prima che il router scorra a un'ancora più in basso. Il palco,
    alto `100svh` meno la testata, si ferma sotto di lei: con la barra di Safari che entra ed esce non cambia né misura
    né posto. La striscia, mentre passa, è su uno strato suo (`will-change-transform`). La sezione fuori dallo schermo
    ha `data-offscreen`, con cui i pannelli fermano le loro animazioni senza fine, e i pannelli con `data-reveal`
    aspettano ognuno di arrivare (`useWaiting` col selettore). Per i siti ci sono anche `header` (la testa ferma sopra
    la striscia), `progress` (la barra, con `progressClassName` e le variabili `--progress-height`, `--progress-track`
    e `--progress-fill` per il suo aspetto) e `stageClassName`. A chi si ferma a metà scena, «Continua a scorrere»
    (`hint`). I pannelli non hanno link (`ponytail:`);
  - `ScrollHint` (l'invito dei lavori): solo testo, che compare dopo 1,5 s di pagina ferma col palco fermo e almeno un
    quarto di schermo di scena davanti, e se ne va al primo scroll; il colore pulsa (`animate-pulse-muted`), e
    nascosto l'animazione si ferma, perché una senza fine in Chromium ricalcola lo stile della pagina a ogni
    fotogramma. Sta in fondo ai `svh` dello schermo (`100% - 100svh + --header-bottom` dal fondo del palco), sopra la
    barra di Safari aperta. Con «riduci movimento» e senza JavaScript non c'è;
  - `ClipReveal`, dei siti e senza una sezione di «Demo» (D15): un riquadro che si apre arrivando, coi figli che
    tornano da 1,2 a 1 con `zoom`. Dove il browser lega un'animazione allo scroll lo apre lui (`view-timeline` di
    `globals.css`), che in Safari gira sul thread dello scroll; altrove scrive `--clip` il JavaScript. La forma di
    partenza è del sito, in `--clip-y`, `--clip-x` e `--clip-round`;
  - `ParallaxColumns` (galleria): quattro colonne, due sotto `sm`, alte quanto la scena, che scendono di 1,25–3,3
    schermi; le immagini sono alte e strette, quindi `sizes` è in `vh`, dall'altezza di un'immagine, perché una foto
    orizzontale si taglia ai lati. Ferma, le colonne diventano `display: contents` e le immagini una griglia, tutte,
    anche sotto `sm`;
  - `TextClip` (marchio): un velo del colore della pagina con la parola in nero, fuso con l'immagine sotto
    (`mix-blend-screen`, in scuro `multiply` col bianco), così la parola è testo vero; scorrendo cresce di 60 volte
    dal centro delle maiuscole (`text-box`), e alla fine il velo sparisce. Motion porta l'opacità del velo su una
    `ScrollTimeline` del browser (lo fa da sé per `opacity`, `clipPath`, `filter` e `transform` legati a `useScroll`):
    è un'animazione sempre «running», e `settled()` dei test la ignora;
  - `ScrollVelocity` (clienti): il marquee di `marquee.tsx` che accelera con lo scroll, nel suo verso, e scorrendo in su
    si inverte. La spinta la calcola dallo scroll di ogni fotogramma, ammorbidita in 0,1 s e al più quindici volte:
    `useVelocity` di Motion vale 0 se fra due fotogrammi passano più di 30 ms (un telefono lento, la CPU sotto carico),
    e senza tetto un salto della pagina farebbe schizzare la riga. Nascosta da Activity tiene le sue copie, come il
    marquee. Ferma, il testo va a capo;
  - `Carousel` (recensioni): le schede sono larghe una parte della colonna (85%, poi 45% e 38%), così quella che
    sporge a destra dice che ce ne sono altre; alte uguali (`h-auto!` sulla slide, che Swiper vuole al 100%); il
    numero di ogni scheda è decorativo (`aria-hidden`), perché Swiper dice già al lettore di schermo «1 / 6»;
  - `ExpandGallery` (dal blog): in CSS, la voce sotto il mouse o col focus cresce (`flex-grow` da 1 a 3) e i nomi delle
    altre spariscono; il nome tiene due righe, così la fila non cambia altezza. Col tocco niente cambia: ogni regola
    del mouse passa da una variante `hover` di Tailwind, che vale solo in `@media (hover: hover)`, e `has-[li:hover]`
    da sola non lo è;
  - `ImageTrail` (apertura): ogni 120 px di strada del mouse compare sotto la freccia una foto del collage, al più
    otto; compaiono di colpo e spariscono in dissolvenza (0,6 s, `opacity` e `visibility` nella stessa transizione,
    così finché si dissolve resta visibile). Le foto si caricano al primo movimento, e la scia sparisce quando la
    freccia esce o Activity nasconde la pagina. Solo col mouse e senza «riduci movimento»;
  - `ScrollMask` (sede): la foto dietro un arco SVG in `mask-image`, che cresce dal centro sempre più in fretta
    (`mask-size`) in una scena alta due schermi e mezzo, finché il suo corpo dritto copre lo schermo. Ferma è la foto
    intera, alta uno schermo. Qui e in `TextClip` l'immagine sta in un riquadro `absolute` dentro la scena: per `fill`
    `next/image` vuole un genitore `relative`, `absolute` o `fixed`, e in sviluppo segnala uno `sticky`. La sezione
    `sede` è la stessa di Contatti, che però non ha la foto: nel CMS i gruppi sono
    per nome in tutto il progetto e le due sezioni uniscono i loro campi, quindi la query non cambia;
  - `MaskCursor` (invito): un cerchio d'accento col centro sul punto di `src/lib/pointer.ts` ritaglia (`clip-path`) uno
    strato col testo nascosto: nasce dal punto del cursore sopra un figlio, e uscendo si richiude su di lui; senza un
    testo nascosto non si apre. Il punto non sparisce mai, perché dello stesso colore dentro il cerchio non si vede, e
    uscendo non deve ricomparire; il raggio non scende sotto zero, che la curva `backOut` supererebbe tornando. Il
    riquadro è largo quanto lo schermo e alto quanto il più lungo dei due testi (una copia invisibile del nascosto nella
    stessa cella), e il testo nascosto lo legge il lettore di schermo. Lo strato esce dal riquadro sopra e sotto quanto
    il cerchio grande, così il cerchio non si taglia; i bottoni dopo di lui, posizionati, gli restano sopra. Accanto,
    `DotButton` e `SwapButton`, in CSS.
- **Il piede** (`src/components/footer.tsx`) si scopre da sotto la pagina, come se stesse fermo dietro di lei:
  - `StickyFooter` è in CSS, `sticky` in cima e in fondo insieme (`className`, come `lg:sticky` per un sito che lo vuole
    fermo solo da `lg`; altrove scorre con la pagina). Finché la pagina lo copre sta fermo in fondo allo
    schermo; più alto dello schermo (un telefono basso) vince la cima, quindi si scopre dall'alto e poi scorre col
    resto (provato nei tre browser). Il layout mette la pagina e l'invito in uno strato `relative z-10` con lo sfondo,
    che lo copre; con `-z-1` sul piede i clic arriverebbero al `<body>`, che gli sta sopra anche trasparente. Il focus
    della tastiera su un suo link coperto non fa scorrere il browser, che lo crede sullo schermo: lo scopre lui, col
    solo JavaScript del piede (WCAG 2.4.11); col mouse no, perché la pagina si sposterebbe sotto la freccia. Il piede
    taglia ciò che esce dai suoi bordi (`overflow-clip`): le lettere del nome, con l'interlinea stretta, allungherebbero
    la pagina;
  - l'invito a scrivere, verso Contatti, è `TextPath`: tre copie del testo su una curva SVG (`<textPath>`), che avanzano
    di due quinti di curva mentre il blocco sale dal fondo dello schermo, larga almeno 48rem perché le lettere si
    leggano. Sta fuori dal piede fermo, nello strato della pagina: Motion misura la posizione con `offsetTop`, che per
    un `sticky` è quella ferma, quindi dentro il piede l'invito non vedrebbe lo scroll. È un `<aside>` col suo nome,
    perché fra `<main>` e `<footer>` nessun contenuto resti fuori da un landmark;
  - la sede, sotto la ragione sociale, con accanto «— Mappa» verso Google Maps, come nel menu mobile
    (`addressLinkProps()`);
  - email e telefono sono `DisperseLink`: col mouse o col focus le lettere si sparpagliano in 0,95 s, in CSS; le mosse
    vengono da una formula sull'indice, le prime e le ultime più lontano. Il nome lo legge l'`aria-label`; con «riduci
    movimento» il testo si sottolinea. Lo stesso link sta nei recapiti di Contatti e nel ritorno della 404;
  - i social sono le icone di Font Awesome in `FillButton` tondi di 48 px, col bordo trasparente
    (`border-transparent!`), ognuno in un `Magnet`: seguono la freccia e si riempiono come ogni bottone;
  - `ElasticLine` divide i recapiti dal nome: una curva quadratica che la freccia prende a 20 px e tiene fino a 80,
    ascoltando la finestra, e che lasciata vibra con una molla, in un secondo e mezzo; c'è anche fra il testo e i
    correlati di un articolo;
  - `FitText` fa il nome del sito largo quanto la sua riga, che è la colonna del piede (`max-w-5xl`), con l'inchiostro
    delle lettere e non con la loro scatola: a quella misura il margine interno della «D» (otto centesimi del carattere)
    si vedrebbe come uno spazio. I margini della prima e dell'ultima lettera li dicono i pixel di un canvas che le
    disegna, non `measureText`, che in WebKit dà la scatola della lettera e non il suo inchiostro; la posizione
    dell'ultima la dà un `Range` sul testo, con la sua spaziatura; la riga esce a sinistra del margine della prima, in
    `em`. Rimisura solo se la larghezza cambia di più di un pixel: col mezzo pixel del carattere, che nel nome ne vale
    quattro, gli arrotondamenti la facevano rimisurare all'infinito. E non torna al carattere di prima per lo stesso
    spazio: dove il testo si allarga a scatti di pixel (Chromium su Linux) nessun carattere sta entro il pixel, e due si
    alternerebbero a ogni fotogramma, e con loro l'altezza della pagina; il righello, che la osserva, si ridisegnerebbe
    a ogni fotogramma, e React rimanderebbe per secondi l'idratazione della Home.
    Misura prima del primo disegno (`useLayoutEffect`), perché il piede cambierebbe altezza dopo l'idratazione, e scala
    il carattere a ogni cambio del blocco o della riga (`ResizeObserver`); senza JavaScript va a capo.
- **Le altre pagine**:
  - `ScrollProgress` (articoli; il template Pagina no, scelta dell'utente): la barra d'accento sotto il marquee,
    `scaleX` dallo scroll della pagina; con «riduci movimento» lo segue lo stesso, perché dice dove si è, come la barra
    di scorrimento;
  - `ParallaxImage` (l'immagine in evidenza di un articolo, la foto in cima a Contatti con `parallax` di `Hero`):
    l'immagine, più alta della cornice del 30%, scende del 15% mentre la cornice esce in alto. Prima sta ferma, quindi
    l'HTML del server è già giusto e l'idratazione non la sposta;
  - in Contatti recapiti, sede e orari stanno in una corsia `sticky` da `lg`, sotto la testata, mentre i moduli
    scorrono; la mappa e le domande stanno sotto, perché con loro la corsia sarebbe più alta dello schermo.
  - gli orari (`Hours`, nel piede e in Contatti) sono una lista di definizioni, una riga per i giorni di fila con le
    stesse fasce, come «Lun–ven 09:00–18:00»: i nomi dei giorni da `Intl.DateTimeFormat` nella lingua della pagina
    (`hoursProps()` di `src/templates/props.ts`), i giorni chiusi fuori.

## Ambiente e controlli

Le variabili sono in `.env.example`, e `validateEnv()` le controlla all'avvio: col CMS `AF_CONSOLE_URL`, `AF_CONSOLE_KEY`
(`afc_…`) e `AF_CONSOLE_WEBHOOK_SECRET`; senza CMS deve esserci `content/site.json`, e ogni modulo vuole un avviso; in
produzione, o con `SMTP_URL`, servono `SMTP_URL` (`smtp://` o `smtps://`) e `MAIL_FROM`. Se mancano il server non si
prepara: risponde 500 a tutto e scrive nei log le variabili che mancano. `validateEnv()` non gira nella build, che
quindi non vuole l'SMTP; `npm start` in locale sì. Di quelle che Vercel dà da sé il sito legge
`VERCEL_PROJECT_PRODUCTION_URL`, l'indirizzo di produzione quando manca quello del sito (`productionUrl()`, che ne
valida l'host), e in `next.config.ts` `VERCEL_ENV`, per il `noindex` delle anteprime. Node è il 24 anche su Vercel
(`engines` di `package.json`; in locale un Node diverso dà solo un avviso di npm), e le funzioni stanno in `fra1`
(`vercel.json`), la regione del CMS: rigenerazioni, moduli, «Mostra altri» e webhook gli parlano.

Su Vercel le funzioni hanno i file di `content/`: Next li traccia da sé dalle letture di `src/lib/content.ts` (lo dicono
i `.nft.json` della build), senza `outputFileTracingIncludes`.

`npm run check` è lint senza avvisi, `next typegen` con `tsc` e Vitest. Vitest legge il `.env` come Next, così il
test col CMS gira quando `AF_CONSOLE_URL` e `AF_CONSOLE_KEY` ci sono, e si salta senza. `npm run test:e2e` è Playwright
(`playwright.config.ts`): fa la build senza CMS (`AF_CONSOLE_URL` vuota vince sul `.env`) e la avvia sulla 3100, con
l'SMTP finto di `test/e2e/smtp.mts` sulla 2525, che rifiuta gli indirizzi di `rifiuta.example`; prova i tre browser.
La build ha il lucchetto di `instant()` (`EXPOSE_TESTING_API=1` accende `experimental.exposeTestingApiInProductionBuild`
in `next.config.ts`), che una build di Vercel non ha mai.
I test cercano gli elementi per ruolo ed etichetta; in WebKit su macOS Tab salta i link, come Safari, e si usa
Option+Tab (`tab()` di `test/e2e/helpers.ts`). Prima di un clic su ciò che è appena entrato si aspetta `settled()`, che
ignora le animazioni legate allo scroll; i casi della Home che scorrono aspettano anche la striscia dei lavori misurata,
che sposta lo scroll. I popup di `content/` si aprono alla prima visita e coprono la pagina: `playwright.config.ts` li
dà già chiusi, scrivendo in `localStorage` del contesto le loro chiavi, e solo `popup-marquee.spec.ts` parte senza.
Firefox non apre un contesto che scrive `localStorage` con JavaScript spento, quindi i casi senza JavaScript partono
senza memoria (`withoutJavaScript`). axe-core gira con «riduci movimento», sullo stato finale della pagina: senza,
misurerebbe un'entrata a metà dissolvenza, e salterebbe i blocchi che aspettano trasparenti sotto lo schermo. La CI
(`.github/workflows/ci.yml`) fa `check`, poi installa i browser e fa `test:e2e`, che contiene la build senza CMS. Passa
ai passi `AF_CONSOLE_URL` dalle variabili del repository, `AF_CONSOLE_KEY` e `AF_CONSOLE_WEBHOOK_SECRET` dai segreti: nel
modello sono vuote, un sito col CMS le imposta. Il suo token legge soltanto (`permissions`), e dopo mezz'ora il giro si
ferma (`timeout-minutes`).

## Prestazioni

Ogni pagina è statica e la scarica la CDN; il JavaScript è quello della rotta, una sola per tutte le pagine, meno i
componenti di `lazy.ts`. Misurato su `next start`, come somma compressa (gzip) degli script che l'HTML della pagina
cita: 275 KB su blog e Privacy, 292 su Contatti (Zod), 301 sulla Home (Swiper, per le recensioni), 303 su un articolo
con galleria (Swiper e la lightbox).
Il grosso è React con Next e Motion, che servono al layout in ogni pagina; il righello (3 KB) lo scarica solo uno
schermo da `xl`.
Motion con `LazyMotion` e `m` ne toglierebbe 3: `animate` e gli hook di scroll si portano dietro il motore.

Lighthouse su mobile, con la limitazione applicata (`--throttling-method=devtools`): LCP 1,5 s sulla Home, 1,6 su blog,
articolo e Privacy, 2,2 su Contatti (la foto in cima, più alta della cornice per la parallasse); CLS 0,003;
accessibilità 100 ovunque. La prima misura dopo `next start`, o con la macchina carica, va ripetuta. La stima
simulata di Lighthouse (Lantern) in locale dà 3–4 s: il JavaScript arriva prima del primo disegno, e la stima lo mette
sul percorso critico. SEO 83 in locale perché senza l'indirizzo del sito, e fuori da Vercel, canonici e hreflang
restano percorsi.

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
| `smtp-server` fra i pacchetti di sviluppo    | il test nel browser prova le email dei moduli, partite e rifiutate, sulla build di produzione |
| `color-scheme: light dark` in `globals.css`  | senza, in scuro i controlli nativi dei moduli restano chiari                               |
| `share-image.png` importata, non `opengraph-image.png` | ogni pagina scrive un `openGraph` intero, che prende il posto di quello del layout col file di Next (SEO) |
| `headers()` e `poweredByHeader: false`       | gli header di D5: CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS coi sottodomini, `noindex` sulle anteprime, niente `X-Powered-By` |
| `images.minimumCacheTTL` di un mese          | i file del CMS hanno un indirizzo nuovo a ogni caricamento, e su Vercel ogni immagine rifatta dopo le 4 ore predefinite è una trasformazione da pagare |
| `vercel.json` con `regions: ["fra1"]`        | la regione predefinita è Washington (`iad1`); le funzioni parlano col CMS, che sta a Francoforte. Una regione sola, quella che il piano Hobby ammette |
| `engines.node` a `24.x`                      | Vercel sceglie Node da qui, invece che dalle impostazioni del progetto, che in un progetto vecchio possono dire 20 o 22 |
| il core di Swiper e non `swiper/react`       | `<Swiper>` legge `Date.now()` nel render, e Cache Components ferma il prerender (Movimento) |
| `experimental.optimisticRouting: false`      | acceso, il router di Next 16.4.6 col catch-all `[[...uri]]` ripete il prefetch di una pagina all'infinito, centinaia di volte al secondo (come vercel/next.js#97135); `navigation.spec.ts` lo prova, e dice quando si può riaccendere |
| `experimental.exposeTestingApiInProductionBuild` | solo con `EXPOSE_TESTING_API=1`, nella build del test nel browser, per `instant()`        |
| `prefetch` sui link del menu                 | il prefetch predefinito scarica solo il guscio comune della rotta, vuoto col catch-all    |
| `instant = false` nella pagina `[[...uri]]`  | tutta la pagina dipende dall'indirizzo, quindi il guscio comune è vuoto e Next in sviluppo avvisa che la navigazione non è istantanea; la via dell'avviso, `params` dentro un `<Suspense>`, darebbe alla 404 lo stato 200. Le navigazioni del menu sono istantanee col `prefetch` (`instant.spec.ts`), e `ensureStatic` resta |

## Deviazioni dalle WCAG e da `AGENTS.md`

- Quando si rompe il layout radice, `global-error.tsx` scarica il file dei messaggi della lingua intero, in un file
  JavaScript suo: senza next-intl non c'è altro modo di leggere `site.error`, e la regola di D7 (mai tutti i messaggi al
  browser) vale per i file di ogni pagina, che non lo contengono.

- Senza JavaScript la 404 è una pagina vuota, per un bug di Next su `notFound()` (Indirizzi, sopra): lo stato 404 e
  `noindex` restano.
- Il marquee non rispetta 2.2.2 (Pausa, stop, nascondi, livello A): scorre senza un bottone di pausa, per scelta
  dell'utente (D13). Si ferma col mouse e col focus, è fermo con «riduci movimento», e i lettori di schermo lo leggono
  una volta. `ScrollVelocity`, nei clienti della Home, fa lo stesso: niente pausa, ferma con «riduci movimento», letta
  una volta; non ha link, quindi niente focus, e col mouse non rallenta.
