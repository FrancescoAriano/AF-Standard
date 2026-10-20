# instant-nav rig: af-standard

Il banco di prova di `next-cache-components-optimizer` e `next-partial-prefetching-optimizer`, che lo rileggono invece
di riscoprirlo.

- BUILD: `npm run build && npm start -- --port 3100`, senza CMS (`AF_CONSOLE_URL` vuota), lanciati da `webServer` di
  `playwright.config.ts`; un server già acceso sulla 3100 viene riusato fuori dalla CI, quindi va spento prima di una
  build nuova.
- EXPOSE: `EXPOSE_TESTING_API=1` nell'ambiente della build, che `playwright.config.ts` mette; `next.config.ts` lo legge
  in `experimental.exposeTestingApiInProductionBuild`. Vercel non lo mette mai.
- RUN: `npx playwright test instant` (`test/e2e/instant.spec.ts`), nei tre browser; `baseURL` dalla configurazione.
- TEST USER: pubblico, senza accesso; stato: i popup di `content/` già chiusi (`storageState` della configurazione),
  lingua `it`.
- DRIFT: nessuna nota; il popup aperto coprirebbe la pagina, e la configurazione lo chiude.
- CONTRACTS: navigazioni dal clic, una per test: da `/` Blog del menu → `/blog/` (h1 «Articoli»); da `/blog/` Contatti
  → `/contatti/`; da `/contatti/` il nome del sito → `/`; da `/blog/` il filtro Eventi → `/category/eventi/`; sotto `lg`,
  da `/` Blog del menu mobile → `/blog/`. Le pagine sono statiche per intero (`ensureStatic = "navigation"`), quindi
  niente arriva dopo: il segnale è l'`h1` della pagina nuova sotto il lucchetto.
- LOOP: spegnere il server sulla 3100, `npx playwright test instant` (build e avvio compresi), correggere, ripetere.
- LIVENESS: n/a, build e avvio in locale.
- WALLS: il velo (`page-transition.tsx`) naviga ripassando il clic al `<Link>`: con `router.push` il lucchetto non sa
  da quale link arriva la navigazione e le concede solo il guscio comune, anche quando il link ha `prefetch`. Un clic
  prima dell'idratazione carica la pagina per intero: si aspetta `ready()`.
