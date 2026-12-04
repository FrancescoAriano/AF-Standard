<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AF Standard

La base da cui nascono i siti dell'agenzia: un sito Next completo che legge i contenuti da AF Console (`../AF-Console`)
o, senza CMS, dai file di `content/`. Un sito nuovo nasce copiandolo. È la ricostruzione da zero di
`../HelloStandard-prototipo`, che vale solo come riferimento funzionale e visivo: il suo codice non si copia né si
adatta. Il piano è `docs/plan.md`; l'API del CMS è in `../AF-Console/docs/frontend.md`.

## Protocollo di sessione

Una sessione lavora su una fase S di `docs/plan.md`, e la chiude con un commit solo.

**All'inizio** leggi, in quest'ordine:

1. questo file;
2. `docs/plan.md`, §1–§4 e la fase da fare;
3. `docs/architecture.md`, se esiste (nasce in S1);
4. le ultime tre voci di `docs/journal.md`;
5. le parti di `../AF-Console/docs/frontend.md` che la fase usa;
6. in `node_modules/next/dist/docs/`, le guide delle API di Next che la fase tocca.

**Durante**: se una decisione del §2 del piano non regge, fermati e chiedi. Non la cambi in silenzio, e non riproponi
le alternative che il piano o `docs/journal.md` danno per scartate. Il prototipo si apre per vedere cosa fa una
feature e com'è a vista, mai per riprenderne il codice.

**Alla fine**, prima del commit:

1. `npm run check` è verde, e con lui la build e i test nel browser che la fase tocca;
2. `docs/architecture.md` descrive il sito com'è adesso;
3. `docs/journal.md` ha una voce nuova in cima, secondo il modello del file;
4. il §5 di `docs/plan.md` segna la fase come completata, con le deviazioni.

Codice e documenti stanno nello stesso commit: niente commit `docs: …` a parte.

## File di contesto

| File                             | Contiene                                                                   | Si aggiorna                                                  |
| -------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `AGENTS.md`                      | regole valide sempre                                                       | di rado, solo con una regola nuova confermata dall'utente    |
| `docs/plan.md`                   | decisioni, pagine di «Demo» e fasi                                         | lo stato delle fasi; le decisioni cambiano solo con l'utente |
| `docs/architecture.md`           | com'è il sito oggi: stack, struttura, pattern canonici, deviazioni, perché | riscritto dove cambia, senza storia                          |
| `docs/journal.md`                | cosa è successo, sessione per sessione                                     | una voce nuova in cima, le vecchie non si riscrivono         |
| `../AF-Console/docs/frontend.md` | l'API del CMS, per chi costruisce il sito                                  | nel CMS                                                      |

Un pattern canonico in `docs/architecture.md` è un rimando al file che fa da modello, non codice copiato: il file di
codice resta sempre vero, una copia invecchia.

## Regole non negoziabili

- Validazione a ogni confine: le variabili d'ambiente all'avvio, i JSON di `config/` e di `content/`, i moduli, le
  server action, il webhook.
- Niente `any`, e niente `as` per zittire il compilatore (`as const` sì).
- Ogni query GraphQL sta per intero nel `query.ts` della rotta che la usa, con un nome e il tipo della risposta
  scritto a mano: niente frammenti con nome, pezzi composti o interpolazioni, ciò che cambia passa dalle variabili.
  `query.ts` esporta solo la stringa e i tipi. Ogni chiamata a `afConsole()` dichiara le aree che legge.
- La fonte dei dati, CMS o `content/`, si sceglie solo nei posti che il piano elenca (D4): il `load.ts` di ogni
  query, il webhook, l'invio dei moduli, la validazione dell'ambiente. Il resto del codice riceve gli stessi tipi
  dalle due fonti e non sa da dove arrivano.
- I componenti di `src/components/` non conoscono il CMS: ricevono props semplici (testi, immagini, link). Solo
  rotte e template leggono i tipi delle query. Un componente non importa lo stato di un altro componente.
- Ogni testo che il visitatore legge arriva dai contenuti o da `messages/{lingua}.json`; `config/` ha la struttura,
  senza testi.
- Le pagine sono statiche (D5): niente dati fuori cache, `cookies()`, `headers()` o `searchParams` nelle pagine.
- Il sito non scrive cookie. `localStorage` ricorda solo il popup chiuso: una memoria tecnica che nasce dal «chiudi»
  del visitatore, quindi senza consenso.
- Accessibilità e movimento: lingua della pagina, «Salta al contenuto», etichette ed errori dei campi, contrasto,
  tastiera. Ogni effetto rispetta «riduci movimento», e senza JavaScript il contenuto si legge tutto.
- I test stanno tutti in `test/` (`unit/`, `acceptance/`, `e2e/`), mai accanto al codice, e provano il
  comportamento, non i fotogrammi di un'animazione.
- ponytail sempre attivo. Prima si capisce il problema e si legge il codice che si tocca, poi si sale la scala, che
  qui mette un pacchetto standard prima del codice scritto a mano (Pacchetti, sotto). Una semplificazione con un tetto
  noto si marca `ponytail:`, dicendo il tetto e la via d'uscita.

## Convenzioni

- Italiano per commenti e documenti; inglese per identificatori, chiavi dei testi e nomi di file.
- Impostazioni predefinite di framework e pacchetti: `create-next-app` 16.4 con le sue risposte (Cache Components,
  Partial Prefetching, Tailwind 4 con `@tailwindcss/turbopack`, agent feedback), next-intl come la sua guida, con una
  sola eccezione voluta: il codice sta in `src/`. Ogni altra deviazione ha un motivo concreto, scritto in
  `docs/architecture.md`.
- Pacchetti: prima la piattaforma (HTML, CSS, le API del browser e di React), poi un pacchetto standard, poi il codice
  scritto a mano. Se un pacchetto diffuso e mantenuto fa la stessa cosa in modo più semplice o più corretto
  (accessibilità, browser, casi limite), si usa lui. Si installano con `npm i nome` senza versione, così si prende
  l'ultima, e ognuno ha il suo uso in `docs/architecture.md`. Niente librerie di componenti né librerie GraphQL.
- Next 16.4 ha breaking change, soprattutto su Cache Components: prima di scrivere codice Next leggi la guida in
  `node_modules/next/dist/docs/`.
- Niente Prettier: il codice si scrive a mano, a circa 120 colonne come quello attorno, e si controlla con ESLint e
  `tsc`.
- La parte comune (`docs/plan.md` §4) si corregge nel modello, e si riporta a mano nei siti.
- Commit convenzionali (`feat(i18n): …`), con tipo e scope in inglese e soggetto in italiano. L'autore è solo
  Francesco Ariano: nessun trailer `Co-Authored-By` e nessuna menzione di assistenti.

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Ignore routine debugging and unverified changes. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Keep a qualifying candidate through the reporting pass even if you resolve or work around it. A successful fix changes the report outcome; it does not erase the friction that qualified it.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `node node_modules/next/dist/bin/next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
