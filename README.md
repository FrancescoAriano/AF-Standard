# HelloStandard

Il modello dei siti dell'agenzia: un sito Next che legge i contenuti da [HelloCMS](../HelloCMS) o, senza CMS, dai
file di `content/`. Un sito nuovo nasce copiandolo. Decisioni e fasi sono in [`docs/plan.md`](docs/plan.md), com'è
fatto oggi in [`docs/architecture.md`](docs/architecture.md).

## Sviluppo in locale

Serve Node 24.

```bash
npm install
cp .env.example .env
npm run dev
```

Il sito sceglie la fonte dei contenuti dall'ambiente:

- **senza CMS**: lascia vuota (o togli) `HELLOCMS_URL` nel `.env`. Il sito legge `content/`, che ha «Demo» in file;
- **col CMS**: avvia `../HelloCMS` sulla porta 3001 (`npm run dev -- -p 3001`, col seed «Demo»: `npm run db:reset`),
  crea una chiave in Impostazioni → Avanzate → Chiavi dell'API del progetto «Demo», e copia nel `.env` la chiave e il
  segreto di Impostazioni → Avanzate → Webhook del sito.

Il sito parte su <http://localhost:3000>: `/` è la home italiana, `/en/` l'inglese. Un ambiente sbagliato (il CMS
senza chiave, o niente CMS e niente `content/site.json`) ferma il server all'avvio, col nome della variabile.

I moduli di `config/forms.json` mandano le loro email dall'SMTP di `SMTP_URL`, col mittente `MAIL_FROM`; in sviluppo,
senza `SMTP_URL`, le email finiscono nella console del server. In produzione, anche con `npm start` in locale,
`SMTP_URL` e `MAIL_FROM` servono. Col CMS ogni modulo va creato anche in Moduli → Gestione, con lo stesso slug di
`forms.json`: è lì che arrivano i messaggi, e nessun test può controllarlo senza scriverne uno.

## Controlli

```bash
npm run check      # lint senza avvisi, tipi (next typegen e tsc), test
npm run build      # la build: ogni pagina dev'essere statica
npm run test:e2e   # la build senza CMS, nel browser: Chromium, Firefox e WebKit
```

I test stanno in `test/`: `unit/` gira sempre, `acceptance/` solo con `HELLOCMS_URL` e `HELLOCMS_KEY` nel `.env`, e
allora vuole `../HelloCMS` acceso. `e2e/` fa la build senza CMS e la avvia sulla porta 3100, con le email verso un SMTP
finto sulla 2525; la prima volta i browser si scaricano con `npx playwright install`.

Per provare il webhook in locale:

```bash
curl -X POST http://localhost:3000/api/revalidate \
  -H "authorization: Bearer $HELLOCMS_WEBHOOK_SECRET" -d '{"tags":["details"]}'
```
