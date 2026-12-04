# AF Standard

Il modello dei siti dell'agenzia: un sito Next che legge i contenuti da [AF Console](../AF-Console) o, senza CMS, dai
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

- **senza CMS**: lascia vuota (o togli) `AF_CONSOLE_URL` nel `.env`. Il sito legge `content/`, che ha «Demo» in file;
- **col CMS**: avvia `../AF-Console` sulla porta 3001 (`npm run dev -- -p 3001`, col seed «Demo»: `npm run db:reset`),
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

I test stanno in `test/`: `unit/` gira sempre, `acceptance/` solo con `AF_CONSOLE_URL` e `AF_CONSOLE_KEY` nel `.env`, e
allora vuole `../AF-Console` acceso. `e2e/` fa la build senza CMS e la avvia sulla porta 3100, con le email verso un
SMTP finto sulla 2525; la prima volta i browser si scaricano con `npx playwright install`. La build del test nel browser
ha il lucchetto di `instant()` (`EXPOSE_TESTING_API=1`, che mette `playwright.config.ts`), per i test delle navigazioni
istantanee in `test/e2e/instant.spec.ts`: il loro banco di prova è in [`instant-nav.rig.md`](instant-nav.rig.md).

Per provare il webhook in locale:

```bash
curl -X POST http://localhost:3000/api/revalidate \
  -H "authorization: Bearer $AF_CONSOLE_WEBHOOK_SECRET" -d '{"tags":["details"]}'
```

## Deploy su Vercel

1. In Vercel, Add New → Project, e importa il repository: Next si riconosce da sé, e le impostazioni restano quelle
   proposte. Node è il 24 (`engines` di `package.json`), e le funzioni stanno a Francoforte accanto al CMS
   (`regions` di `vercel.json`).
2. In Settings → Environment Variables, per Production e Preview, le variabili di `.env.example`: col CMS tutte, senza
   CMS solo `SMTP_URL` e `MAIL_FROM`. `AF_CONSOLE_KEY`, `AF_CONSOLE_WEBHOOK_SECRET` e `SMTP_URL`, che ha la password, sono
   di tipo Secret, che non si rilegge. Se ne manca una il server non parte, e nei log dice quale.
3. Deploy. La build legge il CMS, o `content/`, e genera ogni pagina; un contenuto nuovo si genera alla prima visita.
   Il CMS deve rispondere anche dopo la build: pagine nuove, webhook e «Mostra altri» passano da lui.
4. In Analytics, Enable: Vercel Web Analytics conta le visite senza cookie, quindi il sito non vuole un banner. Col CMS
   le stesse visite arrivano nella dashboard del progetto, con un token di Vercel che legge il progetto del sito, il
   suo Project ID e, se è di un team, il Team ID, in Impostazioni → Avanzate. In Speed Insights, Enable: com'è
   vissuta la velocità da chi visita, anche lei senza cookie (col piano Hobby un punteggio solo, non le singole
   metriche).
5. In Settings → Domains il dominio del cliente. Poi l'indirizzo intero (`https://www.cliente.it`) va nel CMS in
   Impostazioni → Generali, o senza CMS in `url` di `content/site.json`. Senza, canonici, hreflang, JSON-LD,
   immagine di condivisione e sitemap prendono l'indirizzo di produzione che Vercel conosce
   (`VERCEL_PROJECT_PRODUCTION_URL`), che è il dominio più corto del progetto: col sito su `www` e il dominio nudo che
   rimanda lì, sarebbe quello che rimanda. Col CMS l'indirizzo è anche quello del webhook: senza, il CMS non avvisa il
   sito. «Aggiorna il sito», nella card del webhook, prova indirizzo e segreto.
6. Contro lo spam dei moduli, in Firewall → Configure → New Rule: **If** Request Method `equals` `POST` e Request
   Path `does not equal` `/api/revalidate`; **Then** Rate Limit, Fixed Window di 60 secondi, chiave IP, 20 richieste. Le
   POST del sito sono i moduli e «Mostra altri», e il webhook del CMS resta fuori. Conviene partire con l'azione Log
   per qualche giorno. Col piano Hobby è l'unica regola di rate limit del progetto.

Tutto questo vale col piano Hobby, gratuito, che però ha i suoi tetti, condivisi fra i progetti dello stesso account:
5.000 immagini ottimizzate al mese (oltre, un'immagine nuova mostra solo il suo testo alternativo), 50.000 visite di Web
Analytics al mese e 10.000 eventi di Speed Insights in 30 giorni (oltre, la raccolta si ferma); e Vercel lo riserva
all'uso personale, non commerciale ([fair use](https://vercel.com/docs/limits/fair-use-guidelines#commercial-usage)).

Le deployment di anteprima rispondono con `X-Robots-Tag: noindex`: sugli indirizzi di Vercel lo mette Vercel, su un
dominio del cliente dato a un branch lo mette il sito (`next.config.ts`). I motori di ricerca vedono solo la
produzione.

## Un sito nuovo dal modello

1. **Copia**: su GitHub, Use this template su `AF-Standard` (in Settings è un Template repository), e clona il
   repository nuovo.
2. **Lingue**: lingue e predefinita in `src/i18n/routing.ts`, e un file per lingua in `messages/`, con le stesse
   chiavi; i tipi delle chiavi vengono dal file della predefinita, che `src/global.ts` importa. Col CMS sono le lingue
   del progetto, e il test col CMS lo controlla. Con una lingua sola il selettore non c'è.
3. **Testi**: in `messages/` la descrizione del sito (`site.description`) e il modello del titolo
   (`site.titleTemplate`), il menu (`navigation`), il piede e il suo invito (`footer`), i moduli (`form`, `forms`),
   l'indirizzo di «Tutti» dei filtri (`archive.filters`) e il nome del marquee (`marquee.label`). Ogni `href` porta a
   una pagina che c'è: in una landing senza blog «Tutti» e l'invito portano alla home, e il menu può essere vuoto
   (`{}`), così la testata non ha menu né hamburger. Le pagine legali stanno in `navigation.footer`: la Privacy Policy,
   `navigation.footer.privacy`, serve anche quando un'etichetta di un modulo la cita col tag `<privacy>`; la Cookie
   Policy, `navigation.footer.cookies`, anche quando c'è la mappa di Contatti, che la cita; le Note legali,
   `navigation.footer.legal`, coi dati che il D.Lgs. 70/2003, art. 7, vuole a un clic da ogni pagina. Il messaggio già
   scritto di WhatsApp sta in `whatsapp`.
4. **Contenuti**, col CMS: un progetto in AF Console coi template che la query `Pagina` chiede, o la query
   (`src/app/[locale]/[[...uri]]/query.ts`) e i template (`src/templates/`) cambiati su quelli del cliente; per popup e
   marquee i post type senza indirizzi `popup` e `marquee` di «Demo», coi loro template, o vanno tolti dalla query
   `Layout` (`src/app/[locale]/query.ts`) e dal layout, perché un campo che il CMS non ha ferma la query; la chiave
   dell'API e il segreto del webhook nel `.env`; via `content/`.
5. **Contenuti**, senza CMS: `content/site.json` (nome, `url` e anagrafica, con orari e coordinate se la sede li ha) e
   un file per indirizzo in `content/{lingua}/`, con lo schema del `content.ts` della sua query; popup e marquee, se
   servono, in `content/popups.json` e `content/marquees.json`; nel `.env` `AF_CONSOLE_URL` vuota. Una landing in una
   lingua sola sono `site.json`, `content/en/index.json` e `messages/en.json`.
6. **Moduli e redirect**: `config/forms.json`, coi testi in `forms.{slug}`, e col CMS ogni modulo anche in Moduli →
   Gestione, con lo stesso slug; in `config/redirects.json` gli indirizzi del sito vecchio. Senza moduli,
   `forms.json` e `forms` dei messaggi sono `{}`; un modulo tolto va tolto anche dal template che lo rende (Contatti
   di «Demo»).
7. **Marchio e aspetto**: `src/app/icon.png` (512 px, anche il logo del JSON-LD), `src/app/apple-icon.png` (180 px)
   e `src/app/share-image.png` (1200 × 630, col nome del sito, che ne è il testo alternativo); token e carattere in
   `src/app/globals.css`, e i due colori di fondo anche in `viewport` del layout; in `next.config.ts` via la riga di
   `picsum.photos`, e senza CMS le immagini di `content/` in `public/media/`.
8. **Template**: quelli di «Demo» che il sito non usa si tolgono, col loro `case` in `render()` di `page.tsx`. Note
   legali, Privacy Policy e Cookie Policy di «Demo» sono la base: vengono dai testi riletti di Martina Bussolino, e
   descrivono ciò che il modello fa (Vercel per hosting, statistiche, velocità e Firewall, Aruba per la posta, i
   moduli, l'archivio delle richieste nel CMS, la mappa a due clic, WhatsApp e i social, il popup). Il sito cambia
   titolare e dati, toglie le schede di ciò che non usa (senza CMS l'archivio delle richieste, senza mappa la sua
   scheda e la sua categoria nella Cookie Policy) e aggiunge quelle dei suoi servizi; un fornitore della posta diverso
   da Aruba cambia la sua scheda. L'HTML resta quello che il CMS sa rendere (elenchi con l'etichetta in grassetto, non
   `<dl>`), e i testi vanno fatti rileggere prima della messa online. Il tipo di
   schema.org dell'azienda con orari o posizione è `LOCAL_BUSINESS` del layout (`LocalBusiness`, o un sottotipo come
   `Restaurant`). **Un post type in più**: un ramo `... on Tipo` nella query `Pagina`, col suo tipo; senza CMS lo schema
   dei suoi file nel `content.ts` accanto; un template in `src/templates/`, col suo `case` in `render()` di `page.tsx` e
   in `metadataProps()` di `src/templates/props.ts`. Il compilatore segna i posti che mancano.
9. **Test**: quelli che parlano di «Demo» si riscrivono sul sito: in `test/unit/content.test.ts` i casi su `content/`,
   i calcoli sulle cartelle di prova, che usano le lingue di «Demo», e il breadcrumb; `test/unit/forms.test.ts`, sui
   moduli di «Demo»; in `test/unit/env.test.ts` i due casi sul modulo «contatti»; in `test/unit/messages.test.ts`
   «riconosce un href sbagliato», con le lingue di «Demo»; e `test/e2e/`. Col CMS, insieme a `content/` vanno via i
   casi che la leggono e la parità di `test/acceptance/cms.test.ts`; in `playwright.config.ts` via la `AF_CONSOLE_URL`
   vuota, così il test nel browser gira sul CMS, e gli id dei popup da dare già chiusi, che lì vengono da
   `content/popups.json`, si scrivono a mano; nella CI `AF_CONSOLE_URL` fra le variabili, `AF_CONSOLE_KEY` e
   `AF_CONSOLE_WEBHOOK_SECRET` fra i segreti del repository. Un componente che nessuna pagina usa più si toglie:
   `test/unit/components.test.ts` lo segnala. `npm run check` e `npm run test:e2e` dicono cosa manca.
10. **Deploy**, come sopra, e la **prova**: un messaggio di ogni modulo arriva per email e, col CMS, in Moduli →
    Messaggi; col CMS un contenuto salvato cambia la pagina; `/sitemap.xml` elenca i contenuti con l'indirizzo intero,
    e `/robots.txt` la indica; i redirect rispondono.
11. **Messa online**: il dominio in [Google Search Console](https://search.google.com/search-console), verificato col
    record DNS che chiede; lì la sitemap (`https://www.cliente.it/sitemap.xml`), e la richiesta d'indicizzazione della
    home. Con il [Rich Results Test](https://search.google.com/test/rich-results) la home (`LocalBusiness` o
    `Organization`, `WebSite`) e un articolo (`Article`, `BreadcrumbList`) senza errori. Se l'azienda ha una sede
    aperta al pubblico, il suo profilo su Google Business Profile, con lo stesso nome, indirizzo e telefono del sito.
