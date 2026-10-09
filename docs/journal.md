# Diario

Una voce per sessione, la più recente in cima. Serve alla sessione dopo: dice cosa è cambiato, cosa non torna e
cosa non va riproposto. Le voci vecchie non si riscrivono, e ognuna resta breve (al più quindici righe).

Modello:

```markdown
## AAAA-MM-GG · Sx — titolo

- **Fatto**: cosa esiste ora che prima non c'era
- **Deviazioni dal piano**: cosa e perché, oppure «nessuna»
- **Pattern nuovi**: nome → file modello (e riportato in `docs/architecture.md`)
- **Debiti**: `ponytail:` aggiunti, test mancanti, casi rimandati
- **Per la prossima sessione**: cosa sapere o fare prima di iniziare
```

---

## 2026-10-09 · S11 — Rifinitura e consegna

- **Fatto**: menu, nome del sito, menu mobile e filtri con `prefetch`, e il velo che ripassa il clic al `<Link>`;
  `instant.spec.ts` (cinque navigazioni) e `instant-nav.rig.md`; Swiper e Zod in `lazy.ts` (Home, blog e Privacy da 272
  a 231 KB compressi); immagini in cima con priorità; focus che fa entrare `Reveal`, e la rassegna di accessibilità;
  testata senza menu vuoto e informativa fuori dai tipi, trovati dalla landing inglese del README, poi buttata. Provato:
  Lighthouse mobile (devtools) LCP 1,6–1,8 s, CLS 0,002, accessibilità 100 su cinque pagine; 353 casi nel browser;
  rosso senza la correzione per `instant()`, il giro di prefetch e il focus.
- **Deviazioni dal piano**: `optimisticRouting: false`, contro un giro di prefetch senza fine di Next che c'era già;
  filtri che scorrono di lato (scelta dell'utente, per il CLS); effetti della Home nei file comuni. Le altre nel §5.
- **Pattern nuovi**: link del menu → `nav-links.tsx`; navigazione istantanea → `instant.spec.ts`; componente con un
  pacchetto pesante → `lazy.ts`.
- **Debiti**: `ponytail:` in `lazy.ts`; i tre vecchi rivisti e tenuti; la parità del `Layout` col CMS locale. Della
  rassegna restano: `_blank` senza «nuova scheda», stampa dei blocchi che aspettano, parole lunghe in `SplitText`,
  `translate="no"` e `themeColor`, hover di social e X, apostrofi dritti nei messaggi.
- **Per la prossima sessione**: sotto `instant()` conta il `<Link>` da cui parte la navigazione (`router.push` ha solo
  il guscio). `next/dynamic` in un file client: senza `loading` la pagina aspetta i suoi file, con `loading` il suo HTML
  va in fondo al documento. Lighthouse in locale con `--throttling-method=devtools`: la stima simulata sbaglia.

## 2026-10-09 · S10 — Gli effetti delle altre pagine

- **Fatto**: il piede che si scopre, coi colori invertiti, recapiti in `DisperseLink`, social tondi con `stick`,
  `ElasticLine` e il nome in `FitText`; l'invito in `TextPath`; `ScrollProgress` e `ParallaxImage` negli articoli,
  `ImageTrail` nel blog, `ScrollMask` sulla `sede` di Contatti (in `Pagina` e nei file), la 404 in `DisperseLink`;
  `test/unit/components.test.ts`, `pages.spec.ts`; il focus della tastiera scopre il piede. Provato: parità di
  Contatti; build senza CMS; 332 casi nel browser nei tre browser, a vista a 390 e 1440 px, in chiaro e in scuro.
- **Deviazioni dal piano**: piede in CSS con la pagina in uno strato sopra; invito fuori dal piede; tono `inverse`;
  icone da Font Awesome. Le altre nel §5 del piano.
- **Pattern nuovi**: effetto in CSS → `src/components/effects/disperse-link.tsx`.
- **Debiti**: la parità del `Layout` resta rossa col CMS locale (`generalSettings.url`); `ParallaxImage` è pensata per
  un'immagine in cima alla pagina; negli ultimi due giri «Mostra altri» è stato rosso una volta in Firefox, e non si è
  ripetuto in 15 prove da solo né sotto carico.
- **Per la prossima sessione**: Motion misura gli elementi con `offsetTop`, quindi un effetto di scroll dentro un
  `sticky` fermo non vede lo scroll. Un elemento con `z-index` negativo sta sotto il `<body>` anche per i clic. La
  viewport di «Desktop Chrome» è 1280 × 720: un caso che dipende dall'altezza la fissa.

## 2026-10-09 · S9 — La Home, seconda parte

- **Fatto**: `parole`, `lavori`, `galleria`, `marchio`, `clienti`, `dalBlog` e `invito` in `Pagina`, nei tipi, in
  `content.ts` e nei file, scritti dalla risposta del CMS; sette sezioni in `src/templates/home/`, sette effetti,
  `DotButton` e `SwapButton`; i casi nuovi di `home.spec.ts` e `settled()` fra gli aiuti. Provato: parità della Home
  nelle due lingue; build col CMS e senza; 279 casi nel browser, due giri verdi nei tre browser; a vista a 390 e 1440
  px, in chiaro e in scuro, senza JavaScript e con «riduci movimento»; la rotella a 60 fps con la CPU rallentata 4 volte.
- **Deviazioni dal piano**: bottoni in `components/`; quattro ripetizioni in `TextParallax`; la spinta di
  `ScrollVelocity` calcolata a ogni fotogramma; la galleria ferma a griglia. Le altre nel §5 del piano.
- **Pattern nuovi**: nessuno; la scena di scroll ha una regola in più, `min-w-0` su una riga tagliata con `clip`.
- **Debiti**: `ponytail:` sui pannelli di `HorizontalScroll`, senza link; la parità del `Layout` resta rossa col CMS
  locale (`generalSettings.url`); il peso dei quattordici effetti della Home lo guarda S11.
- **Per la prossima sessione**: Motion porta su una `ScrollTimeline` `opacity`, `clipPath`, `filter` e `transform`
  legati a `useScroll`, e per i test sono animazioni sempre «running». Una misura che allunga la pagina dopo
  l'idratazione sposta lo scroll (scroll anchoring), che per gli effetti è uno scroll velocissimo. Sulla 3001 gira il
  `next dev` di questo progetto dell'utente, sulla 3000 quello di `../HelloCMS`.

## 2026-10-08 · S8 — La Home, prima parte

- **Fatto**: `collage`, `manifesto`, `numeri`, `servizi`, `metodo` e `visione` in `Pagina`, nei tipi, in `content.ts` e
  nei file; `src/templates/home/`, una sezione per file; sette effetti in `src/components/effects/` e `MaskLines`;
  `test/e2e/home.spec.ts`. Provato: parità col CMS; build col CMS e senza; 252 casi nel browser, due giri verdi nei tre
  browser (fra i due, un caso instabile in Firefox, corretto); a vista da 320 a 1920 px, in chiaro e in scuro, senza
  JavaScript e con «riduci movimento»; la rotella a 60 fps anche con la CPU rallentata 4 volte.
- **Deviazioni dal piano**: `MaskLines` a blocchi, con `useWaiting()` estratto da `Reveal`; `CountUp` non aspetta il
  velo; il link copre la riga dei servizi; `ScrollPath` ferma per una scena alta più schermi. Le altre nel §5 del piano.
- **Pattern nuovi**: scena di scroll → `src/components/effects/perspective-sections.tsx`; sezione della Home →
  `src/templates/home/numbers.tsx`.
- **Debiti**: la parità del `Layout` resta rossa col CMS locale (`generalSettings.url`, come in S7); le immagini dei
  servizi solo col puntatore fine; il peso dei sette effetti client della Home lo guarda S11.
- **Per la prossima sessione**: un antenato trasformato, anche solo al passaggio del mouse, diventa il riquadro degli
  `::after` assoluti e dei `fixed` che contiene; un'entrata che aspetta va tolta (`animate-none`), non messa in pausa,
  o resta dove l'idratazione l'ha trovata. Sulla 3000 gira il `next dev` di `../HelloCMS` dell'utente.

## 2026-10-08 · S7 — Menu mobile, popup e marquee

- **Fatto**: `Layout` per lingua con popup e marquee, `content/popups.json` e `marquees.json`; `src/lib/schedule.ts`
  (`today()` in cache fino alla mezzanotte di Roma); `MobileMenu` con la fascia, `Popup`, `Marquee`; Lenis `autoToggle`
  e i dialog in dissolvenza in CSS; `test/unit/schedule.test.ts` con date finte, `menu.spec.ts`, `popup-marquee.spec.ts`
  e `test/e2e/helpers.ts`. Provato: build col CMS e senza; la rigenerazione dopo la scadenza, con una sonda di 20 s; 220
  casi nel browser, due giri verdi nei tre browser; a vista 320, 390 e 1280 px, in chiaro e in scuro.
- **Deviazioni dal piano**: `loadLayout(locale)`, e robots e sitemap leggono la lingua predefinita; `readContent` con
  file facoltativi; senza JavaScript il menu sta nella testata anche sotto `lg`; il marquee fermo si scorre a mano.
- **Pattern nuovi**: dialog → `src/components/popup.tsx`; scelta che dipende dal giorno → `src/lib/schedule.ts`; aiuti
  dei test nel browser → `test/e2e/helpers.ts`.
- **Debiti**: il menu aperto resta aperto se lo schermo si allarga oltre `lg` (si chiude con la X); sopra un dialog la
  tenda è inerte. La parità del `Layout` è rossa: il CMS ha `generalSettings.url` `http://localhost:3001`, «Demo» no.
- **Per la prossima sessione**: per fermare un server si uccide il PID della sua porta (`lsof -ti tcp:PORTA`): un
  `pkill` sul nome ha fermato anche il `next dev` dell'utente. Il CMS sulla 3000 si avvia dalla build di `../HelloCMS`.

## 2026-10-08 · S6 — Movimento di base

- **Fatto**: il velo con next-transition-router e Motion, provato per primo con Activity e Partial Prefetching; Lenis;
  `src/lib/pointer.ts` e `top-layer.ts`; il cursore (`open`, `stick`, toni); `FillButton` in ogni bottone; la riga dei
  link; `SplitText`, `Reveal`, `FadeImage` e la galleria Swiper negli articoli, con `articolo.galleria` in `Pagina`;
  `test/e2e/motion.spec.ts`. Provato: parità col CMS; build col CMS e senza; 158 casi nel browser, tre giri verdi nei
  tre browser; a vista in chiaro e in scuro, 390 e 1280 px.
- **Deviazioni dal piano**: tende per layout (il cambio di lingua); entrate in CSS e `SplitText` sul server;
  `MaskLines` in S8; core di Swiper in un effetto; axe-core con «riduci movimento». Le altre nel §5 del piano.
- **Pattern nuovi**: entrata → `src/components/reveal.tsx`; libreria che tocca il DOM → `gallery.tsx`; stato condiviso
  fra interazioni → `src/lib/pointer.ts`.
- **Debiti**: `stick` e i toni senza una sezione fino a S7 e S10; in Firefox il tocco non si emula e quel caso si salta.
- **Per la prossima sessione**: un clic su un elemento che sta entrando può mancarlo (si sposta fra pressione e
  rilascio): nei test si aspetta la fine dell'entrata. `raiseTopLayer()` va chiamata dopo ogni `showModal()`. Il CMS
  sulla 3001 è partito come in S4, dalla build già fatta di `../HelloCMS`, che ha modifiche in corso.

## 2026-10-08 · S5 — SEO, redirect e produzione

- **Fatto**: `pageMetadata()` (titolo e descrizione SEO, canonico, hreflang con `x-default`), `metadataBase` e modello
  del titolo nel layout; `metaDesc` e `sommario` in `Pagina` e nei file; sitemap e robots coi tag delle query; JSON-LD
  `Organization` e `Article`; icone e immagine di condivisione; `<Analytics />`; `config/redirects.json` col suo schema;
  header di D5; README col deploy e la lista del sito nuovo. Provato: build col CMS e senza, anche con un indirizzo del
  sito; 166 test unitari e col CMS, 111 nel browser nei tre browser.
- **Deviazioni dal piano**: l'immagine di condivisione in `src/app/[locale]/`; `site.titleTemplate`; il titolo della
  404; le partenze dei redirect con la barra; `JsonLd`; le variabili del CMS nella CI.
- **Pattern nuovi**: metadati di una pagina → `generateMetadata` di `[[...uri]]/page.tsx`; JSON-LD →
  `src/components/json-ld.tsx`.
- **Debiti**: `ponytail:` sui giri dei redirect fra indirizzi scritti uguali. `Article` senza autore né data di
  modifica, `Organization` senza logo. Il percorso col CMS della lista del README non è provato, e il test col CMS si
  salta senza chiave anche in un sito senza `content/` (il §4 vuole un errore). Next segna `◐` anche le pagine
  statiche per intero (`"response": "complete"` nel manifest).
- **Per la prossima sessione**: sulla 3000 gira il `next dev` di `../HelloCMS`, sulla 3200 un server di prova rimasto da
  una sessione vecchia; la build del sito si prova sulla 3300.

## 2026-10-08 · S4 — Moduli e test nel browser

- **Fatto**: `config/forms.json` («contatti», «preventivo») col suo schema in `src/lib/config.ts`; testi in `form` e
  `forms`; `SiteForm` e `FormFields` con `useActionState`, lo schema di `form-schema.ts` nei due lati, `sendForm` (D8);
  email con nodemailer, in console senza `SMTP_URL`; i moduli in Contatti; Playwright con axe-core nei tre browser, e
  nella CI. Provato contro `../HelloCMS`: un messaggio per modulo e lingua in Moduli → Messaggi, otto email in console;
  con l'SMTP spento l'errore, e nessun messaggio nel CMS. 151 test unitari e col CMS, 84 nel browser, due giri verdi.
- **Deviazioni dal piano**: `smtp-server` per l'SMTP finto del test nel browser; la mutation in `src/lib/query.ts`;
  `navigation.footer.privacy`, link del consenso e del piede; `autocomplete` in `forms.json`; `color-scheme` nei token.
- **Pattern nuovi**: un modulo → `site-form.tsx`; uno schema in server e browser → `form-schema.ts`; testi con chiavi da
  `config/` → `formTexts()`; test nel browser → `test/e2e/forms.spec.ts`.
- **Debiti**: lo slug di un modulo nel CMS non si prova senza scrivere un messaggio (lo dice il README); in WebKit su
  macOS Tab salta i link e il test usa Option+Tab; Next segnala in sviluppo che i `params` della pagina, fuori da
  `Suspense`, rendono la navigazione non istantanea (S11).
- **Per la prossima sessione**: `npm start` in locale vuole `SMTP_URL` e `MAIL_FROM`; il CMS sulla 3001 è partito con la
  build di `../HelloCMS` già fatta, senza ricompilare, perché lì c'erano modifiche in corso. Nel database di sviluppo
  restano i quattro messaggi di prova («Prova S4», «Test S4»).

## 2026-10-08 · S3 — Il blog: filtri, «Mostra altri» e breadcrumb

- **Fatto**: `Pagina` con `ancestors`, `genitore`, le categorie dei filtri e `pageInfo`; senza CMS cursore, antenati e
  termini dei filtri; `Breadcrumb` col JSON-LD, `NavLinks` (menu e filtri), `ItemList` con l'action `loadMore`.
  Provato sulla build nelle due modalità e in Chromium: focus e annuncio dopo «Mostra altri», errore dell'action,
  senza JavaScript, 320 e 1280 px in chiaro e in scuro.
- **Deviazioni dal piano**: l'action ricava la lingua dall'indirizzo; i filtri stanno dove uno dei loro link è la
  pagina aperta; il blog di «Demo» nel CMS è «Articoli», quindi Home › Articoli › il titolo (D14).
- **Pattern nuovi**: server action → `[[...uri]]/actions.ts`; componente client con action, focus e annuncio →
  `src/components/item-list.tsx`.
- **Debiti**: ogni pagina chiede le prime 100 categorie; senza `generalSettings.url`, come in «Demo», il JSON-LD ha
  percorsi (S5, col `metadataBase`); la parità della pagina dopo si prova solo sul blog.
- **Per la prossima sessione**: in `../HelloCMS` può già girare un `next dev` (Neon), e Next non ne avvia un secondo
  nella stessa cartella: il CMS sulla 3001 col Postgres di Docker parte con `next build` e `next start`. Prima di S4,
  `playwright-core` in una cartella temporanea usa i browser della cache di Playwright.

## 2026-10-08 · S2 — Rotte, pagine e contenuti senza CMS

- **Fatto**: query `Pagina` (home compresa) e `Uris` (Q12) coi loro `load.ts` e `content.ts`; indice e calcoli di D4 in
  `src/lib/content.ts`; i 39 file di «Demo», generati dal CMS; template, testata resa dalla pagina, `RichText`,
  `ItemGrid`. Provato: build statica nelle due modalità, parità contro `../HelloCMS`, una richiesta oltre `Layout`,
  webhook dopo un titolo cambiato nel database, 320–1280 px.
- **Deviazioni dal piano**: scelte dell'utente, come nel prototipo (D6 riscritta): niente rotta `(home)` né
  `@languages`, la home sta nel catch-all facoltativo e la testata la rende la pagina. `TermLinks` arriva ora; `Uris`
  chiede tutti i contenuti e termini e salta gli `uri` nulli; `timeZone` di Roma in `request.ts`.
- **Pattern nuovi**: rotta che sceglie il template → `[[...uri]]/page.tsx`; template → `src/templates/article.tsx`;
  componente con immagine → `src/components/item-grid.tsx`.
- **Debiti**: `notFound()` manda un HTML d'errore vuoto per un bug di Next (#99287, #99793), con Cache Components e
  senza: la 404 la disegna il browser, e senza JavaScript è bianca. Col CMS gli archivi non sono in Q12. `ponytail:`
  sui primi 100 termini di `Uris`.
- **Per la prossima sessione**: un campo nuovo in `Pagina` va anche nei file di `content/`, presi dal CMS (lo script
  era usa e getta). Headless Chrome non scende sotto 500 px: per i 320 px serve un iframe.

## 2026-10-08 · S1 — Fondamenta

- **Fatto**: codice in `src/`; next-intl con `next/root-params`, proxy con la barra finale; `env.ts` e
  `instrumentation.ts`; `hellocms()` in cache coi tag e il webhook; la query `Layout` nelle due modalità con
  `content/site.json`; token e Geist; layout con testata, menu, piede e anagrafica; home provvisoria, `not-found`,
  `error`; test unitari, test col CMS, CI. Provato con build e `next start` nelle due modalità: `/` e `/en/` statiche,
  `/it/` → `/`, webhook 401/400/200/404, e un'anagrafica cambiata nel CMS arriva alla pagina col webhook.
- **Deviazioni dal piano**: oltre a `site`, i messaggi hanno già `navigation.header` e `footer` (testata e piede);
  `error.tsx` riceve `retry`, non `reset` (Next 16.4).
- **Pattern nuovi**: query di rotta → `src/app/[locale]/{query,load,content}.ts`; componente a props semplici →
  `src/components/header.tsx`; testi client col provider ristretto → `layout.tsx` ed `error.tsx`.
- **Debiti**: `ponytail:` sulla home provvisoria (S2). `/non-esiste/` dà il 404 di Next, senza testata, finché S2 non
  aggiunge il catch-all; `/foo.txt` passa fuori dal proxy, e la guida di next-intl suggerisce `global-not-found`.
  `readContent()` legge da `process.cwd()`: il file tracing su Vercel va provato in S5.
- **Per la prossima sessione**: il `.env` di `../HelloCMS` punta a Neon; in locale il CMS gira sul Postgres di Docker,
  col prefisso `DATABASE_URL=postgres://postgres:postgres@localhost:5432/hellocms` per `npm run dev -- -p 3001` e
  `db:reset`. La chiave «HelloStandard (sviluppo)» sta lì e nel `.env` del sito: un reset la cancella.

## 2026-10-08 · Progettazione — il piano della ricostruzione

- **Fatto**: `docs/plan.md` (decisioni, pagine di «Demo», fasi), `AGENTS.md` col protocollo, `CLAUDE.md` che lo
  importa; le skill in `.claude/skills/` (`skills-lock.json`). Niente codice: il repository è ancora quello di
  `create-next-app` 16.4.
- **Scelte dell'utente, da non riproporre**: la modalità senza CMS resta, per landing e siti piccoli anche in una
  lingua sola che non è l'italiano (scartato un sito solo col CMS); i file di `content/` sono semplificati e il sito
  ricava ciò che il CMS calcola (scartate le risposte del CMS esportate); l'esempio è «Demo» del seed del CMS,
  un'azienda di servizi generica, com'è (scartati un progetto nuovo «HelloStandard» e un sito che racconta se stesso);
  niente `agent-browser` né `next-dev-loop`, le prove nel browser si fanno con Playwright. Dal prototipo restano
  feature e design, con le loro scelte e le alternative scartate, riportate nel §2 del piano.
- **Deviazioni dal piano**: nessuna.
- **Pattern nuovi**: nessuno.
- **Debiti**: nessuno.
- **Per la prossima sessione**: in `../HelloCMS` un `db:reset` porta il database di sviluppo sul seed «Demo».
  `next-best-practices` non è più una skill (le skill di Next stanno ora in `vercel/next.js`): la conoscenza di Next è
  in `node_modules/next/dist/docs/`. Lo screenshot di ZenFit non è più sul Desktop: il menu mobile segue la descrizione
  di D12.
