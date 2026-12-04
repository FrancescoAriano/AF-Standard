# AF Standard — piano di ricostruzione

Stato: **v1** (2026-10-09): decisioni chiuse con l'utente; completate tutte le fasi, da S1 a S11. Il 2026-10-19 sono
entrate le estensioni e le correzioni di AB Strength e Martina Bussolino (D11, D12, D15, §3), e i testi legali di
Martina, adattati a «Demo», riscritti il 2026-10-20 sulla legge e sulla privacy policy di iubenda (§3). Il CMS che il
sito legge sta in `../AF-Console/docs/plan.md` (decisioni) e in `../AF-Console/docs/frontend.md` (l'API).

## 0. Come si usa

Ogni fase S si esegue in una sessione nuova, aperta in questa cartella, con questo prompt:

> Segui il protocollo di sessione di `AGENTS.md` e implementa la fase Sx di `docs/plan.md`.

Il protocollo (letture iniziali, aggiornamenti finali, un commit per fase) sta in `AGENTS.md`.

`../HelloStandard-prototipo` è il riferimento funzionale e visivo. Del prototipo si tengono le feature e il design, che
questo piano riporta con le scelte dell'utente e le alternative scartate; il codice non si copia, e ogni scelta tecnica
si rivede qui. Un sito copiato dal modello si porta dietro piano, architettura e diario: del piano tiene le decisioni,
le fasi sono la storia del modello.

---

## 1. Il prodotto

AF Standard è il punto di partenza di ogni sito nuovo dell'agenzia. Lo sviluppatore lo copia, cambia testi,
configurazione, lingue, template e marchio, e tiene il resto: rotte, dati, moduli, SEO, componenti, test.

Due tipi di sito nascono dallo stesso modello:

- **col CMS**: il cliente cambia i contenuti in AF Console; il sito li legge dall'API GraphQL con una chiave, gli manda
  i messaggi dei moduli e si aggiorna quando il CMS lo avvisa;
- **senza CMS**: landing e siti piccoli, spesso in una lingua sola e non per forza l'italiano; i contenuti sono file
  JSON in `content/`, e cambiarli è un commit.

Ciò che in WordPress chiede un plugin, qui è un file o una funzione di Next:

| In WordPress                            | In AF Standard                                                           |
| --------------------------------------- | ------------------------------------------------------------------------ |
| Polylang: lingue e indirizzi            | next-intl, con gli indirizzi del CMS (D7)                                |
| Polylang: stringhe                      | `messages/{lingua}.json`                                                 |
| Redirection                             | `config/redirects.json`, letto da `redirects()` di Next                  |
| Menu                                    | `navigation` in `messages/{lingua}.json`                                 |
| Contact Form 7 con Flamingo             | `config/forms.json` e una server action: prima le email, poi il CMS (D8) |
| Yoast: meta, hreflang, sitemap, robots  | `generateMetadata` dalla sezione `seo`, `sitemap.ts`, `robots.ts` (D9)   |
| Yoast: breadcrumb                       | il breadcrumb, con `BreadcrumbList` in JSON-LD (D14)                     |
| Logo, favicon, immagine di condivisione | file di Next in `src/app/`                                               |
| WP Rocket                               | pagine statiche, aggiornate dal webhook del CMS (D5)                     |
| Smush                                   | `next/image`                                                             |
| Site Kit                                | Vercel Web Analytics e Speed Insights, senza cookie                      |
| Akismet                                 | campo trappola, tempo minimo e regola del Vercel Firewall (D8)           |
| Slider, effetti, page builder           | i componenti del modello, ognuno al lavoro in una pagina di «Demo» (D15) |
| Popup e barre di avviso                 | post type senza indirizzi `popups` e `marquees` (D13)                    |

**Dal CMS**: contenuti, termini, media, anagrafica (`details`), nome e indirizzo del sito (`generalSettings`), popup e
marquee; i messaggi dei moduli ci tornano con `submitForm`. **Dal sito**: lingue, testi dell'interfaccia, menu,
redirect, campi dei moduli e le loro email, file del marchio, aspetto.

**«Demo»**, l'esempio che il modello porta con sé, è un'azienda di servizi inventata e neutra, non più lo studio di
architettura del prototipo: Home, Blog (archivio, categorie, tag e articoli), Contatti, Note legali, Privacy Policy,
Cookie Policy e la 404, con popup e marquee. I contenuti sono il progetto «Demo» del seed del CMS, e gli stessi in
`content/`. Ogni componente del modello lavora in una sezione vera di queste pagine (§3): la base li ha tutti e li
mostra nel loro uso, senza una pagina vetrina. Le pagine sono poche ma curate, perché sono il primo esempio di come deve
apparire un sito del modello.

**Fuori, da requisito**: banner dei cookie e script di terzi (GTM, pixel, embed), perché il sito non scrive cookie e
Vercel Web Analytics non ne usa. **Scelta dell'utente** (2026-10-11, da ZenFit): l'unico terzo è la mappa di Google in
Contatti, a due clic, che si carica solo quando il visitatore la chiede; è il consenso per azione, quindi senza banner,
e la cookie policy di «Demo» la dichiara. Poi ricerca; anteprima delle bozze, rimandata anche nel CMS; area riservata,
e-commerce, newsletter. «Demo» non ha post type oltre pagine e articoli: un sito che ne vuole uno aggiunge un ramo alla
query e un template, e il README dice come.

---

## 2. Decisioni

### D1 · Un repository modello, con l'esempio «Demo»

- **Scelta dell'utente** (dal prototipo): un repository da copiare (template di GitHub), non un pacchetto npm. Una
  correzione della parte comune (§4) si fa nel modello e si riporta a mano nei siti: il tetto è il numero di siti da
  riallineare, la via d'uscita è portare la parte comune in un pacchetto.
- **Scelta dell'utente** (2026-10-08): l'esempio è «Demo», il progetto d'esempio del seed del CMS, un'azienda di
  servizi generica che è anche il progetto dei suoi test di accettazione: il modello lo riprende com'è.
  **Scartati**: un progetto nuovo «AF Standard» accanto a «Demo»; un sito d'esempio che racconta AF Standard stesso.
- Il modello si sviluppa contro `../AF-Console` in locale, col seed «Demo», e contro `content/`, che ha lo stesso «Demo»
  in file (D4).

### D2 · I contenuti nel CMS, i testi in `messages/`, la struttura in `config/`

- Ciò che il cliente cambia da solo sta nel CMS (o in `content/`, senza CMS). Ciò che cambia lo sviluppatore sta nel
  repository, e si modifica con un commit, anche dall'editor web di GitHub: Vercel rifà il deploy.
- **Ogni testo dell'interfaccia sta in `messages/{lingua}.json`**, il formato di next-intl: etichette, menu, testi dei
  moduli, oggetto e testo delle email, i testi fissi del layout. Una chiave sbagliata non compila (`AppConfig` di
  next-intl, dal file della lingua predefinita), e un test vuole le stesse chiavi in ogni lingua.
- **`config/` ha la struttura, senza testi**: `forms.json` (campi, tipi, email) e `redirects.json`. Ogni file ha il suo
  schema Zod in `src/lib/config.ts`, letto all'import: un JSON sbagliato ferma build e test, mai una pagina in
  produzione.
- `messages/`, `config/` e `content/` stanno alla radice e non in `src/`: sono dati, e chi li cambia li trova senza
  conoscere il codice.
- Le regole dei file restano quelle del prototipo (§3 del suo piano):
  - `navigation` è il menu: per ogni voce testo e indirizzo, perché anche l'indirizzo cambia con la lingua; un
    livello solo; un `href` è un percorso col prefisso della sua lingua o un `https://` intero;
  - `redirects.json` è il formato di `redirects()` di Next (`source`, `destination`, `permanent`, cioè 308 o 307), con
    partenze uniche, senza giri, destinazioni interne o `https://` e mai `//host`, al più 1024;
  - `forms.json` ha per modulo, con lo slug di Moduli → Gestione del CMS come chiave, i campi (nome, tipo HTML,
    obbligo, `maxLength`, `options`) e le email (`to` per un avviso, `toField` per una conferma), coi tetti di
    `submitForm`: 50 campi, 5000 caratteri.

### D3 · Una query intera per rotta

L'equivalente di «solo SQL scritto a mano» del CMS:

- ogni query sta per intero nel `query.ts` della sua rotta, con un nome (`query Pagina`) e il tipo della risposta
  scritto a mano. Niente frammenti con nome, pezzi composti o interpolazioni; i frammenti in linea (`... on Post`)
  restano, perché stanno dentro la query. `query.ts` esporta solo la stringa e i tipi, senza importare Next;
- due query che chiedono gli stessi campi li scrivono entrambe: chi apre una query vede tutto ciò che la pagina chiede;
- niente generatori né librerie GraphQL: la query è una stringa, e `afConsole<PaginaQuery>(PAGINA, …)` ne riceve il
  tipo. Il tetto dei tipi scritti a mano è un tipo che promette un campo che la query non chiede: lo scopre il test di
  parità (D4) o chi lo usa;
- ogni chiamata dichiara le aree che legge (`../AF-Console/docs/frontend.md` §12), senza un valore predefinito;
- il test col CMS esegue ogni query, e il CMS ne valida campi, profondità e costo; un audit statico vuole
  un'operazione con nome per query e nessun `fragment`.

### D4 · Due fonti, scelte in un posto solo

- **Scelta dell'utente** (2026-10-08): la modalità senza CMS resta, per landing e siti piccoli, anche in una lingua
  sola che non è l'italiano. **Scartato**: un sito solo col CMS.
- La modalità viene dall'ambiente: con `AF_CONSOLE_URL` il sito legge il CMS, senza legge `content/`, e le variabili del
  CMS non servono. Senza CMS e senza `content/site.json` il sito non parte, invece di mostrare pagine vuote.
- **La fonte si sceglie in quattro posti, e solo lì**: il `load.ts` di ogni query, il webhook, l'invio dei moduli, la
  validazione dell'ambiente. Un audit statico lo prova. Il `load.ts` restituisce il tipo del `query.ts` accanto da
  entrambe le fonti, quindi rotte e template non sanno da dove arrivano i dati. Nel prototipo la scelta era sparsa in
  nove posti, ed è il primo motivo per cui era diventato difficile da seguire.
- **Scelta dell'utente** (2026-10-08): i file sono semplificati, e il sito ricava ciò che il CMS calcola.
  **Scartati**: i file come risposte del CMS esportate, senza calcoli ma coi dati ripetuti in più file.
  - `content/site.json` ha nome, indirizzo e anagrafica del sito; `content/popups.json` e `content/marquees.json` un
    elenco per tipo, con la lingua su ogni voce;
  - `content/{lingua}/…` ha un file per indirizzo, e il percorso è l'indirizzo: `it/index.json` è `/`,
    `en/blog/first-post.json` è `/en/blog/first-post/`. Dentro, il tipo e i campi della query con meno strati: il
    template per nome; traduzioni, termini e relazioni come indirizzi; un'immagine come
    `{ "src", "alt", "width", "height" }`; le date col fuso;
  - lo schema dei file di una rotta sta nel `content.ts` accanto al suo `query.ts`, e li trasforma nei suoi tipi;
  - ciò che il CMS calcola lo ricava `src/lib/content.ts`, da un indice di tutti i file costruito una volta per
    processo (il prototipo rileggeva tutto a ogni chiamata): sottopagine e antenati, contenuti di archivi e termini
    (dal più recente, 12 alla volta), nomi dei termini, lingue delle traduzioni, nodo padre, termini dei filtri, schede
    delle relazioni.
- **Parità**: il test col CMS confronta, per ogni indirizzo di `content/`, il `load.ts` senza CMS con quello col CMS,
  cursori a parte. Così `content/` è esattamente «Demo», e i calcoli seguono le regole del CMS.
- Senza CMS i moduli mandano solo le email, quindi ogni modulo vuole almeno un avviso o il sito non parte; il webhook
  risponde 404; la sitemap elenca tutti i file, archivi compresi. Il testo formattato di `content/` è HTML scritto
  dallo sviluppatore, fidato come il codice. Le immagini stanno in `public/media/` o fra i `remotePatterns`.
- Un sito senza CMS può essere una pagina sola in una lingua: `site.json`, `content/en/index.json` e
  `messages/en.json` bastano, e niente nel codice pretende un blog o una seconda lingua.

### D5 · Pagine statiche con Cache Components

- Si tengono le impostazioni di `create-next-app` 16.4: `cacheComponents` e `partialPrefetching` accesi.
- **`afConsole()`** (`src/lib/af-console.ts`, `server-only`) è una funzione `"use cache"`: `cacheTag()` con le aree
  dichiarate, `cacheLife("max")`, e dentro una POST senza opzioni di cache, che dopo 10 s si arrende (2026-10-11, da
  ZenFit: senza, un CMS fermo terrebbe ferme build, pagine, webhook e moduli). Di `../AF-Console/docs/frontend.md` §2
  restano l'header `accept: application/graphql-response+json` e l'errore per una risposta senza `data` o con
  `errors`. La mutation `submitForm` parte fuori dalla cache. Niente `cache()` di React: una voce di `"use cache"`
  serve già `generateMetadata` e la pagina con una richiesta sola.
- **Ogni pagina è statica per intero**: `export const ensureStatic = "navigation"` nel layout di `[locale]`, che vale
  per tutte le rotte sotto. Un dato fuori cache, un cookie o un header fermano la build, invece di rallentare il sito
  in silenzio. `notFound()` durante il prerender dà lo stato 404 e `noindex`; l'HTML però è una pagina d'errore vuota,
  per un bug di Next (S2), e la 404 la disegna il browser.
- **Scelta dell'utente** (S1 della prima ricostruzione, 2026-10-07): la build legge il CMS. Con Cache Components
  `generateStaticParams` vuole almeno un valore: quello del layout dà le lingue di `routing.ts`, quello del catch-all
  tutti gli indirizzi della sitemap, nelle due modalità e con la stessa funzione. Un contenuto nuovo si genera alla
  prima visita e resta. Il tetto è un sito con migliaia di contenuti, la cui build li genera tutti: la via d'uscita è
  dare a `generateStaticParams` solo i più recenti.
- **Il webhook** (`POST /api/revalidate`, `../AF-Console/docs/frontend.md` §12): segreto confrontato con
  `timingSafeEqual`, solo i tag conosciuti, `revalidateTag(tag, { expire: 0 })`. **Scelta dell'utente** (dal
  prototipo): dopo un salvataggio basta ricaricare una volta, invece di servire la pagina di prima mentre si prepara la
  nuova (`"max"`); è anche ciò che la guida di Next indica per un webhook. Il tetto: se il CMS non risponde proprio
  alla prima visita dopo una modifica, quella visita dà errore.
- Un `new Date()` fuori da una funzione in cache ferma il prerender: il giorno di popup e marquee si calcola dentro una
  funzione in cache (D13).
- **Activity**: Next tiene nel DOM, nascoste, fino a tre pagine già visitate. Quindi gli `id` unici stanno nel layout,
  tranne `<main id="content">`, che ogni pagina rende con la sua testata (D6): Next mette per prima la pagina aperta, e
  «Salta al contenuto» arriva alla sua; l'interfaccia di passaggio (menu, popup, conferma di un modulo) si richiude in un
  `useLayoutEffect` di pulizia; ogni effetto toglie i suoi ascoltatori; i test nel browser cercano solo gli elementi
  visibili (`getByRole`).
- **Header senza nonce**: una CSP col nonce vuole pagine dinamiche. **Scelta dell'utente** (2026-10-10, dalle guide di
  Vercel e di Next): `next.config.ts` mette una CSP intera, tutto dal sito con gli script e gli stili in linea che
  Next e Motion scrivono, poi `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS coi sottodomini e, sulle build
  d'anteprima, `X-Robots-Tag: noindex`, e toglie `X-Powered-By`; una CSP a hash (`experimental.sri`), senza gli script
  in linea, sta nel §6.
- Il CMS deve rispondere anche dopo la build: le pagine nuove, il webhook e i bot che non leggono lo streaming passano
  da lui.

### D6 · Due rotte, una richiesta per pagina

- `src/app/[locale]/layout.tsx` ha la query `Layout`: nome e indirizzo del sito, anagrafica, popup e marquee della
  lingua. È uguale per ogni indirizzo di una lingua, quindi sta in cache una volta per lingua.
- `src/app/[locale]/[[...uri]]/page.tsx` ha la query `Pagina`, home compresa: `nodeByUri` con un ramo per tipo
  (`... on Page`, `... on Post`, `... on ContentType`, `... on Category`, `... on Tag`), e in ogni ramo tutto ciò che
  la pagina mostra, compresi i gruppi di ogni template di quel tipo: un gruppo che il template della traduzione non ha
  vale `null`. Il nodo padre arriva nella stessa richiesta con un alias (`genitore: nodeByUri(uri: $parent)`), per il
  breadcrumb.
- **Scelta dell'utente** (2026-10-08, come nel prototipo): la home è un indirizzo come gli altri, nel catch-all
  facoltativo, e le sezioni della Home stanno nel ramo `Page` di `Pagina`. Il prezzo: ogni pagina chiede anche i
  gruppi della Home, che per lei valgono `null`, e il costo della query cresce con loro (§11 di
  `../AF-Console/docs/frontend.md`). **Scartata**: una rotta `(home)` con una query `Home` sua.
- La rotta sceglie il template con uno `switch` su `__typename` e, per le pagine, su `template.templateName`; un
  componente per ramo o template in `src/templates/`, che riceve il suo ramo già letto e non fa richieste.
- **Scartate** (dal prototipo): una prima query che sceglie il template e poi quella del template; una query per post
  type scelta dal primo segmento dell'indirizzo, che duplica nel sito gli slug del CMS.
- Gli archivi elencano i contenuti con `contentNodes` di `ContentType`, i termini con la connection dei loro articoli,
  12 alla volta. «Mostra altri» è una server action col cursore, che richiama la stessa `Pagina` con `$after` e riceve
  la lingua come argomento (`next/root-params` non vale nelle action): la pagina resta statica. Il tetto: senza
  JavaScript si vedono i primi 12, e la sitemap porta i motori a tutti.
- **Scelta dell'utente** (2026-10-08, come nel prototipo): **la testata la rende la pagina**, che ha l'indirizzo e le
  traduzioni del nodo: il menu segna la pagina aperta, e ogni altra lingua porta alla traduzione pubblicata o, senza,
  alla sua home. La 404 la rende anche lei, con le altre lingue verso le loro home; la pagina d'errore, un componente
  client, ne è senza. **Scartata**: la testata nel layout, con le lingue in un segmento parallelo `@languages`.
- Il testo formattato arriva in HTML sicuro per costruzione (D6 del piano del CMS) e si inserisce in un componente
  solo, `RichText`; le immagini passano da `next/image`, con gli store Blob fra i `remotePatterns`.

### D7 · Lingue con next-intl, negli indirizzi del CMS

- next-intl con la sua configurazione standard: `src/i18n/routing.ts` (lingue e predefinita), `src/i18n/request.ts`,
  il suo proxy in `src/proxy.ts`, il plugin in `next.config.ts`, le pagine sotto `src/app/[locale]/`. La lingua della
  richiesta viene da `next/root-params`, come vogliono le guide di Next 16.4 e di next-intl, senza
  `setRequestLocale`.
- Gli indirizzi sono quelli del CMS (`../AF-Console/docs/frontend.md` §8): `localePrefix: "as-needed"`, la predefinita
  senza prefisso, sempre con la barra finale (`trailingSlash: true`). Un `/it/…` scritto a mano porta allo stesso
  indirizzo senza prefisso.
- La lingua è quella dell'indirizzo: `localeDetection: false` e `localeCookie: false`, così il sito resta senza
  cookie. `alternateLinks: false`, perché gli slug del CMS sono tradotti: gli hreflang vengono dalle traduzioni del
  nodo (D9). I link sono gli `uri` del CMS con `next/link`.
- `skipTrailingSlashRedirect`, e la barra la mette il proxy: il 308 di Next arriverebbe anche su `/api/revalidate`, e
  il CMS non segue i redirect.
- Le lingue sono quelle del sito, qualunque siano: «Demo» ha `it` predefinita ed `en`, una landing può avere solo
  `en`. Col CMS il test le confronta con `languages` e `defaultLanguage`; senza, ogni lingua ha la sua cartella in
  `content/`. Con una lingua sola il selettore non c'è.
- Al browser vanno solo i testi che i suoi componenti usano, come props o con un `NextIntlClientProvider` ristretto:
  mai tutti i messaggi, che hanno anche le email dei moduli.

### D8 · Moduli: prima le email, poi il CMS

Dal prototipo, come l'ha voluto l'utente:

- **Un modulo manda le sue email**, anche più d'una, **e salva il messaggio nel CMS solo se sono partite tutte**. Un
  componente solo rende ogni modulo (`<SiteForm form="contatti" />`), e una server action sola, `sendForm`, li riceve
  tutti.
- `sendForm`, in ordine:
  1. modulo e lingua, che arrivano dal browser, devono essere in `forms.json` e in `routing.ts`;
  2. il campo trappola pieno risponde con un successo e non manda niente;
  3. lo schema Zod costruito dalla definizione, coi tetti di `submitForm`: un errore torna accanto al suo campo, coi
     valori ancora nel form;
  4. le email, tutte insieme: se una fallisce, il visitatore vede l'errore e nel CMS non si scrive niente;
  5. `submitForm`, il cui errore va nei log, perché il messaggio è già arrivato a chi lo legge.
- **Due tipi di email.** Un avviso va a indirizzi fissi (`to`), con etichette e valori e il `Reply-To` del visitatore.
  Una conferma va all'indirizzo che il visitatore ha scritto (`toField`), nella sua lingua, col solo suo testo fisso:
  ripetere i valori farebbe del modulo un modo per mandare un testo qualunque a un indirizzo qualunque.
- Al CMS e negli avvisi etichette e scelte sono nella lingua predefinita, perché li legge il cliente; la lingua del
  visitatore arriva in `locale`. Una spunta arriva come «Sì», un campo vuoto come `null`.
- **Scelta dell'utente**: gli errori come nei form di shadcn, sotto i campi e senza i fumetti del browser. Il form ha
  `noValidate` e usa nel browser lo stesso schema del server (Zod mini, che pesa poco), all'invio e poi a ogni
  modifica, col focus sul primo errore; `required`, `type`, `maxlength` e `autocomplete` restano per lettori di schermo
  e tastiere. Senza JavaScript gli errori li mostra il server. **Scartati**: shadcn e TanStack Form.
- La spunta porta il link all'informativa con un tag nell'etichetta (`Ho letto la <privacy>Privacy Policy</privacy>`),
  verso la Privacy Policy di «Demo». È la presa visione, non un consenso: la base è la richiesta di chi scrive.
- Le email partono con nodemailer dall'SMTP del sito (`SMTP_URL`, `MAIL_FROM`), in testo; in sviluppo, senza SMTP,
  finiscono in console. Contro lo spam: il campo trappola e una regola del Vercel Firewall sulle POST del sito. Il
  tetto è un bot che compila solo i campi visibili, la via d'uscita Vercel BotID, che però vale solo per gli invii
  fatti da JavaScript: l'invio senza JavaScript lo salterebbe.
- **Scelte dell'utente** (2026-10-11, da ZenFit): il tempo minimo di compilazione, un secondo, che il browser misura e
  manda con l'invio (senza JavaScript il campo è vuoto, e passa); le email in testo e in HTML, coi colori di D10;
  l'SMTP che si arrende dopo pochi secondi; nei log degli errori il solo codice, mai gli indirizzi o i valori.
  **Scartato**: il limite d'invii in memoria di ZenFit, uno per istanza, dove la regola del Firewall vale per tutte.
- Dopo l'invio la conferma prende il posto del form, col focus; tornando alla pagina (Activity, D5) il form è di nuovo
  vuoto.

### D9 · SEO come Yoast

- `generateMetadata` di ogni rotta, dal nodo: titolo e descrizione dalla sezione `seo` (il titolo del contenuto se
  manca, e `site.description` dei messaggi per la descrizione), canonico dall'`uri`, `alternates.languages` dalle
  traduzioni pubblicate, con `x-default` sulla lingua predefinita. Il layout dà il `metadataBase` e il modello del
  titolo, da `generalSettings`. **Scelta dell'utente** (2026-10-10): senza l'indirizzo del sito vale quello di
  produzione di Vercel, così canonici, sitemap e JSON-LD non restano percorsi.
- `src/app/sitemap.ts` (Q12 di `../AF-Console/docs/wp-queries.md`, a pagine di 100) e `src/app/robots.ts`, statici e
  aggiornati dal webhook come le pagine. **Scelta dell'utente** (2026-10-10): coi contenuti la loro ultima modifica,
  i termini tutti, a pagine, e col CMS gli archivi, che l'API non elenca, dalle voci interne dei menu.
- Dati strutturati in JSON-LD: `Organization` dall'anagrafica nel layout, col logo; `WebSite` in home;
  `BreadcrumbList` su ogni pagina tranne la home; `Article` sugli articoli (nuovo rispetto al prototipo), con le due
  date, il sommario e l'azienda come autore. **Scelta dell'utente** (2026-10-11, da ZenFit): l'anagrafica ha gli orari
  e le coordinate della sede (nel CMS e in `content/site.json`), che il piede e Contatti mostrano; con loro
  l'organizzazione è un `LocalBusiness`, coi suoi orari e la posizione, e `WebSite` e `Article` la citano col suo
  `@id`. **Scartato**: `FAQPage`, i cui risultati Google mostra solo per siti governativi e sanitari.
- Le icone sono file di Next in `src/app/`. **Scelta dell'utente** (2026-10-10): ogni pagina condivide un Open Graph
  intero (indirizzo, tipo, lingua e traduzioni, nome del sito), e un articolo la sua immagine in evidenza e le sue
  date; perché Next unisce `openGraph` solo al primo livello, l'immagine del sito è un file importato,
  `src/app/share-image.png`, e non più `opengraph-image.png`.
- `<Analytics />` di `@vercel/analytics`: le visite che la dashboard del CMS legge, senza cookie. **Scelta
  dell'utente** (2026-10-10): il modello usa solo ciò che il piano Hobby di Vercel dà gratis, e accanto c'è
  `<SpeedInsights />` di `@vercel/speed-insights`, la velocità vissuta da chi visita, anche lui senza cookie, che con
  Hobby mostra un punteggio solo. **Scartata**: Skew Protection, del piano Pro.

### D10 · Il design

Dal prototipo, l'aspetto che l'utente ha approvato, con i suoi difetti corretti:

- **Il carattere**: editoriale e minimale, da studio di Awwwards. Bianco e quasi nero, con un solo accento caldo per
  stati e riempimenti; niente ombre né card col bordo; immagini piatte su un fondo appena tinto (`bg-current/5`), da
  cui compaiono in dissolvenza; etichette piccole, maiuscole e spaziate contro titoli grandi; il mestiere sta nel
  movimento (D11, D12).
- **I token** in `globals.css` (`@theme`): `--background` (#ffffff, in scuro #0a0a0a), `--foreground` (#171717, in
  scuro #ededed), `--accent` (#b45309, in scuro #d6a85c), `--wash` (il colore del velo, il foreground), la curva
  `--ease-out-quint` (`cubic-bezier(0.22, 1, 0.36, 1)`). Il tema scuro segue il sistema, senza interruttore. L'accento
  è un colore di Tailwind (`text-accent`), non un valore arbitrario ripetuto in ogni file.
- **Il carattere tipografico** è Geist di `create-next-app`, applicato davvero: nel prototipo l'Arial del template
  restava sopra Geist, che si scaricava senza essere usato.
- **Lo spazio**: il testo in una colonna stretta (`max-w-5xl`, margini `px-6`), le scene degli effetti a tutta
  larghezza; titoli `text-4xl` che salgono parola per parola, titoli di sezione `text-2xl`, etichette `text-sm`
  maiuscole e `tracking-widest`; bottoni a pillola col bordo di 1 px, X tonde d'accento, campi con angoli di 4 px.
- **La riga dei link**, in CSS: cresce da sinistra col mouse sopra o col focus della tastiera e si ritira verso
  destra; i link dentro un testo restano sottolineati (WCAG 1.4.1).
- Ogni pagina ha un ritmo: la Home alterna sezioni calme e scene di scroll, e ogni sezione ha il suo spazio e un titolo
  chiaro. Si prova da 320 a 1920 px, in chiaro e in scuro.

### D11 · Il velo fra le pagine

Dal prototipo, scelte dell'utente:

- Una tenda del colore `--wash` scende dall'alto e copre tutto lo schermo, piede compreso; sotto di lei la pagina
  cambia, poi la tenda continua a scendere e scopre la nuova, in 1,2 s (1 s fino al 2026-12-04).
- Le animazioni sono in JavaScript, con next-transition-router e Motion. Indietro e avanti del browser, «Mostra altri»,
  i moduli e i filtri del blog (D14) cambiano la pagina senza velo; con «riduci movimento» la pagina cambia subito.
- La barra di scorrimento resta anche mentre la tenda si muove, accanto a lei, e il suo spazio resta sempre
  (`scrollbar-gutter: stable`); il cursore resta, sopra la tenda. Da `xl` col mouse la barra è il righello (D12). Le
  entrate della pagina nuova aspettano la tenda. **Scelta dell'utente** (2026-10-19, come in AB Strength e Martina
  Bussolino): prima la barra spariva per la durata del velo, ma toglierla allarga `vw`, e i `clamp` della pagina
  crescevano dell'1% per poi tornare indietro, a pagina scoperta.
- **Scartate**: una tendina senza colore, una dissolvenza, le View Transitions di React.
- next-transition-router non ha rilasci dal 2025: S6 prova per prima cosa che regga con Activity e Partial Prefetching
  di Next 16.4, e se non regge si ferma e chiede.

### D12 · Interazioni

Dal prototipo, scelte dell'utente:

- **Scroll**: Lenis nel layout, che segue anche le ancore; con «riduci movimento» segue la rotella uno a uno, e sotto
  un `<dialog>` modale si ferma.
- **Menu mobile**, sotto `lg`, come lo screenshot di ZenFit: un `<dialog>` modale a tutto schermo, sotto il marquee, con
  in cima la riga della testata e la X tonda d'accento al posto dell'hamburger: a vista un bottone solo, con le tre
  righe che diventano una croce in due tempi e il colore che resta pieno dall'apertura alla chiusura, se la freccia non
  se ne va (richiesta dell'utente, 2026-12-04); le voci grandi, maiuscole e strette, numerate da 01 e divise da righe,
  al centro dello spazio libero (2026-10-09), con la pagina aperta in accento; in fondo la sede e i social
  dell'anagrafica. Sulle voci una fascia d'accento a tutta larghezza segue il punto del cursore, entrando e uscendo dai
  bordi dell'elenco, o la voce della tastiera, e dentro la fascia i colori sono invertiti. Un link verso un'altra pagina
  lascia il menu aperto: la tenda scende sopra di lui, e lui si chiude sotto. **Scartati**: un popover, che non rende
  inerte la pagina; la riga dei link sotto le voci; una fascia che scatta da una voce all'altra.
- **Testata** (richiesta dell'utente, 2026-10-09): sempre ferma sotto il marquee, e le scene `sticky` che non
  coprono lo schermo si fermano sotto di lei (`--header-bottom`). Da `lg` il menu sta al centro, fra il nome e le
  lingue. **Scartata**, dopo la prova dell'utente: la testata che esce scendendo e torna risalendo, come headroom.js.
- **Cursore**: un punto d'accento segue la freccia, che resta; sopra `data-cursor="open"` diventa un cerchio con
  «Apri», sopra un carosello che scorre con «Trascina» (`data-cursor="drag"`, richiesta dell'utente, 2026-12-04; sulle
  foto della galleria resta «Apri»), sopra `FillButton` sparisce, perché è lui a riempirlo; sopra i bottoni che
  cambiano solo col mouse (WhatsApp, `DotButton`, `SwapButton`) resta, col colore della pagina (richiesta dell'utente,
  2026-12-04). Il colore lo decide la sezione con `data-cursor-color`, uno dei pochi toni nominati: dove lo sfondo è
  d'accento il punto prende il colore della pagina. Solo col puntatore fine e senza «riduci movimento», sopra tenda e
  menu. **Scartate**: variabili `--cursor` della sezione lette con `getComputedStyle`; il punto che si aggancia ai
  social del piede e ne ripete l'icona (`data-cursor="stick"`), che all'utente non piaceva (2026-12-04).
- **Bottone**: `FillButton` è il bottone del sito: col mouse sopra il colore d'accento nasce dal punto del cursore,
  si gonfia e poi copre la pillola, col focus nasce dal centro; premuto si stringe appena. `DotButton` e `SwapButton`
  stanno accanto, per una sezione che vuole un gesto suo. Rivisto su richiesta dell'utente (2026-12-04): più lento,
  0,7 s per riempirsi e 0,5 per vuotarsi, e col bordo che prende l'accento; e i social del piede sono `FillButton`
  tondi in `Magnet`, che li fa seguire la freccia e la trattiene per un tratto. Ogni `<button>` acceso ha la mano, come
  un link (richiesta dell'utente, 2026-12-04). **Scartati**: il magnete sulla pillola, un bottone che si colora in CSS,
  il colore che nasce dove entra la freccia.
- **Righello** (richiesta dell'utente, 2026-10-09, da getartcraft.com): da `xl`, col mouse e con JavaScript, al posto
  della barra di scorrimento un righello alto quanto la pagina, che scorre con lei: tacche e numeri in centesimi della
  pagina, col passo che si adatta alla sua altezza, e un indicatore d'accento con la percentuale, che cade sempre sulla
  sua tacca. Un clic porta lì la pagina, e trascinando la si scorre. I titoli delle sezioni sono lettere che lo scroll
  sposta lungo una curva, una dopo l'altra: dalla fila in fondo al nastro, in verticale dove sta la sezione, poi in
  grande in alto a destra, poi in piccolo fra le lette. Fermi a metà di un passaggio, la pagina va al capo più vicino.
  Col mouse sopra, la panoramica della pagina intera, coi titoli accanto e la linea della freccia. Un clic su un
  titolo, anche nella panoramica, porta alla sua sezione. Niente fondo: si inverte su ciò che sta sotto.
  **Scartati**: una striscia di fondo, che sullo scuro (il piede) era una banda grigia; il titolo che arriva a tempo
  quando la sezione cambia, che non seguiva la rotella; nella panoramica, la fascia grigia della parte che si vede.
- **Velocità**: il cursore che diventa «Apri» e i passaggi col mouse vanno in 0,4 s con `ease-out-quint`. Su richiesta
  dell'utente (2026-12-04) ogni animazione a tempo è più lenta di circa un quarto: 0,3 s sono 0,4, le entrate 1,1 s
  invece di 0,9, il velo 1,2 s invece di 1. Non le molle che seguono la freccia, né ciò che segue lo scroll o scorre da
  sé (marquee, clienti).
- **Entrate**: il titolo sale parola per parola, e il lettore di schermo lo legge una volta; i blocchi salgono quando
  arrivano sullo schermo, ogni volta che ci arrivano dal basso (**scelta dell'utente**, 2026-10-19, come in AB
  Strength e Martina Bussolino); le righe di un testo salgono una per una (`MaskLines`). Ciò che entra non fa da
  aggancio allo scroll (`overflow-anchor: none`), o Firefox sposta un'ancora di quanto il blocco sale.
- **Scene ferme** (2026-10-19, da Martina Bussolino): a chi si ferma 1,5 s in una scena ferma, con almeno un quarto di
  schermo ancora da scorrere, «Continua a scorrere» (`ScrollHint`), che se ne va al primo scroll.
- **Galleria** di un articolo: Swiper, col mouse, col tocco, con la tastiera e con le frecce, e una barra che si
  riempie. **Scelta dell'utente** (2026-10-11, da ZenFit): una foto si apre a tutto schermo (`Lightbox`, un
  `<dialog>`), con frecce, Esc e il numero della foto; senza JavaScript porta al suo file.
- **Carosello** (richiesta dell'utente, 2026-12-04): lo Swiper della galleria, con frecce e barra, è `Carousel`, per
  qualsiasi slide: nella Home porta le recensioni, più schede affiancate.
- **Domande frequenti** (2026-10-11, da ZenFit): `<details>` nativi con lo stesso nome, una risposta aperta alla
  volta, senza JavaScript e trovabili col «trova» del browser. La risposta scende e risale anche in Safari (2026-10-19,
  da Martina Bussolino): una riga di griglia al posto dell'altezza fino ad `auto`, e `Accordion` per la chiusura.
- **WhatsApp** (2026-10-11, da ZenFit): se l'anagrafica ha WhatsApp, un bottone fermo in basso, col messaggio già
  scritto, che si ferma sopra il piede; da `xl` a sinistra, perché il bordo destro è del righello.
- **Principi nuovi**, contro i difetti del prototipo:
  - l'HTML del server è lo stato fermo e leggibile, e il movimento lo arricchisce: niente sopra la piega nasce
    invisibile in attesa di JavaScript (nel prototipo titolo e immagine in cima aspettavano l'idratazione, e il LCP con
    loro). Lo stato fermo sta nelle varianti `motion-reduce:` e `noscript:` di Tailwind, così server e browser rendono
    lo stesso HTML;
  - lo stato condiviso ha un modulo suo, non un componente: la posizione del puntatore sta in `src/lib/pointer.ts`, e
    la leggono cursore, bottone, menu e gallerie. Nel prototipo stava in `cursor.tsx`, e quattro componenti la
    importavano da lì;
  - il top layer ha un ordine solo, deciso in un posto: tenda e cursore sopra i dialog, senza osservare tutto il
    documento come nel prototipo;
  - CSS dove basta (righe dei link, gallerie che si allargano, effetti di scroll che il CSS sa fare in ogni browser),
    Motion dove serve.

### D13 · Popup e marquee

- **Scelta dell'utente** (dal prototipo): il cliente programma popup e marquee dal CMS, con un inizio e una fine, in
  due post type senza indirizzi, `popups` e `marquees`; senza CMS stanno in `content/popups.json` e
  `content/marquees.json`. Di ognuno si mostra il più recente fra quelli attivi oggi, cioè quello con l'inizio più
  recente; le date sono giorni, compresi, nell'ora di Roma; senza inizio vale da subito, senza fine non scade. La query
  `Layout` ne chiede fino a 50 per tipo e lingua, il massimo che il costo del CMS ammette.
- **Cambia rispetto al prototipo**: li sceglie il server, in una funzione in cache che scade alla mezzanotte di Roma
  (`cacheLife` calcolata, D5). Nel prototipo li sceglieva il browser dopo l'idratazione, e il marquee spostava la
  pagina di 40 px. Il tetto: il primo visitatore dopo mezzanotte vede ancora quelli di ieri, mentre la pagina si
  rigenera.
- **Il popup** è un `<dialog>` modale nel layout, col titolo del contenuto e testo, immagine e link facoltativi; il
  link lo chiude prima di navigare. Il browser decide solo se aprirlo: chiuso non torna, e lo ricorda `localStorage`
  con l'id del contenuto, lo stesso nelle traduzioni.
- **Il marquee** sta fisso in cima alla pagina, sopra la testata e sopra il menu mobile aperto. Col mouse sopra
  rallenta fino a fermarsi, col focus si ferma col link sullo schermo, con «riduci movimento» resta fermo, e i lettori
  di schermo lo leggono una volta sola. **Scelta dell'utente**: niente bottone di pausa. Non rispetta WCAG 2.2.2
  (livello A), ed è una deviazione scritta in `docs/architecture.md`; lo stesso vale per `ScrollVelocity`.

### D14 · Breadcrumb e filtri

- **Scelta dell'utente** (dal prototipo): ogni pagina tranne la home dice dove sta, con un breadcrumb: Home, il
  percorso, la pagina, che non è un link e ha `aria-current="page"`. Una pagina prende gli antenati da `ancestors`;
  ogni altro nodo prende il nodo dell'indirizzo padre (`genitore`): un articolo il blog, una categoria figlia la madre.
  È un `<nav>` con un `<ol>`, con gli stessi passi in `BreadcrumbList`. **Scartato**: il nome dell'archivio dalla voce
  del menu.
- **I filtri**: una riga di link sopra le schede del blog e delle sue categorie. «Tutti» porta all'archivio e ogni
  categoria alla sua pagina, che esiste già con i suoi articoli, «Mostra altri» e le traduzioni; il link della pagina
  aperta ha `aria-current="page"`. Le pagine restano statiche e indicizzabili, e funzionano senza JavaScript. I tag
  restano nell'articolo. L'indirizzo di «Tutti» sta in `messages/` (`archive.filters.post.href`), perché l'API non dà
  l'archivio a partire da un termine. Il tetto è un filtro alla volta.
- **Scelta dell'utente** (2026-10-09): un filtro cambia la pagina sul posto, come se filtrasse le schede: senza velo,
  senza tornare in cima, e col focus che resta sul filtro. Restano link a pagine statiche, quindi indirizzi da
  condividere, indietro del browser e la pagina senza JavaScript.

### D15 · Ogni componente in una sezione vera

- **Scelta dell'utente** (2026-10-08): niente pagina vetrina. Ogni componente del modello, effetti compresi, lavora in
  una sezione di «Demo» (§3), coi contenuti del CMS o dei messaggi. La base li ha tutti, provati nel loro uso, e un
  sito nuovo toglie quelli che non usa.
- **Eccezioni** (`SITES_ONLY` di `test/unit/components.test.ts`): `ClipReveal` (**scelta dell'utente**, 2026-10-19),
  il riquadro che si apre arrivando, di AB Strength e Martina Bussolino, dove i suoi test stanno: in «Demo» ogni
  immagine ha già il suo effetto.
- Un componente sta in `src/components/` (gli effetti in `src/components/effects/`), uno per file, e riceve i suoi
  contenuti come props o figli; le sezioni che li compongono stanno nei template. Il commento in testa dice in poche
  righe cosa fa e come si usa.
- Gli effetti vengono dalle guide di Olivier Larose, come nel prototipo, che resta il riferimento di misure e
  comportamento di ognuno (sorgenti su GitHub, `olivierlarose/<nome>`). Bastano Motion e Lenis: niente GSAP né
  three.js.

### D16 · Impostazioni e pacchetti

- Valgono le regole di `AGENTS.md`, come nel CMS: impostazioni predefinite di `create-next-app` 16.4 più `src/`, ogni
  deviazione col suo motivo in `docs/architecture.md`; prima la piattaforma, poi un pacchetto standard, poi il codice
  scritto a mano; `npm i nome` senza versione.
- Pacchetti oltre il template, ognuno nella fase che lo usa: `next-intl` e `zod` (S1); `nodemailer` con
  `@types/nodemailer` (S4); `@vercel/analytics` (S5), e `@vercel/speed-insights` (2026-10-10); `motion`,
  `next-transition-router`, `lenis`, `swiper` e `lucide-react` (S6). Per i test: `vitest` (S1), `@playwright/test` e
  `@axe-core/playwright` (S4), `@next/playwright` (S11, sperimentale, per i test `instant()` delle skill di Next).
  Niente librerie di componenti, perché l'aspetto è di ogni cliente, e niente librerie GraphQL.
- Le skill del progetto stanno in `.claude/skills/`, registrate in `skills-lock.json`: di Next
  `next-cache-components-optimizer`, `next-partial-prefetching-optimizer` e `next-bundle-optimizer`; di Vercel
  `vercel-react-best-practices`, `vercel-composition-patterns` e `web-design-guidelines`; `ponytail`. La conoscenza di
  Next non è più una skill: sta in `node_modules/next/dist/docs/` e nel blocco in cima ad `AGENTS.md`.

---

## 3. Le pagine di «Demo»

Ogni componente ha almeno un posto, e qui si legge dove. Le sezioni sono gruppi dei template di «Demo» nel CMS,
coi nomi in italiano come il resto del seed; in `content/` hanno gli stessi nomi. Il gruppo `hero` ha gli stessi
campi in ogni template: `titolo` (testo, obbligatorio), `sottotitolo`, `immagine`, `cta` (link).

**In ogni pagina**, dal layout:

| Parte             | Componenti                                                                                    | Dati                         |
| ----------------- | --------------------------------------------------------------------------------------------- | ---------------------------- |
| Marquee           | `Marquee`                                                                                     | `marquees`                   |
| Testata (la rende la pagina) | nome del sito, menu, `Languages`, `MobileMenu`, l'hamburger in `FillButton` | `navigation`, anagrafica, traduzioni del nodo |
| Movimento         | `Lenis`, `PageTransition`, `Cursor`, `ScrollRuler` (da `xl`, al posto della barra)            | gli `h2` della pagina        |
| Breadcrumb        | `Breadcrumb` e il suo JSON-LD, tranne in home                                                 | `ancestors`, `genitore`      |
| Piede             | `StickyFooter`; `TextPath` con l'invito a scrivere, verso Contatti; `ElasticLine` fra le parti; email e telefono in `DisperseLink`; gli orari in `Hours` (2026-10-11); social senza bordo (scelta dell'utente, 2026-10-09), `FillButton` tondi in `Magnet` (2026-12-04); le pagine legali; «Torna su», che porta il focus al contenuto (2026-10-19, da AB Strength e Martina Bussolino); `FitText` col nome del sito largo quanto la colonna (2026-10-09) | anagrafica, `footer` dei messaggi |
| Popup             | `Popup`                                                                                       | `popups`                     |
| WhatsApp          | `WhatsAppButton` (2026-10-11)                                                                 | anagrafica, `whatsapp` dei messaggi |
| Dati e visite     | JSON-LD `Organization`, `Analytics`                                                           | anagrafica                   |

**Home** (`/`, template Home), dall'alto:

| #   | Sezione e campi                                                                                | Componenti                          |
| --- | ---------------------------------------------------------------------------------------------- | ----------------------------------- |
| 1   | `hero`: titolo, sottotitolo, cta (senza immagine: la prima immagine è il collage)               | `SplitText`, `Reveal`, `FillButton`; `ImageTrail` con le foto del collage (2026-10-09) |
| 2   | `collage`: `immagini` (galleria, da 3 a 7)                                                      | `ZoomParallax`                      |
| 3   | `manifesto`: `testo`                                                                           | `ScrollText`                        |
| 4   | `numeri`: `titolo`, `elenco` (ripetitore, al più 4: `valore` numero, `etichetta`)              | `MaskLines`, `CountUp`              |
| 5   | `servizi`: `titolo`, `elenco` (ripetitore, al più 8: `titolo`, `testo`, `immagine`, `link`)    | `HoverGallery`                      |
| 6   | `metodo`: `titolo`, `passi` (ripetitore, al più 6: `titolo`, `testo`)                          | `StackedCards` sopra `ScrollPath`   |
| 7   | `visione`: `titolo`, `testo`, `immagine`                                                       | `PerspectiveSections`               |
| 8   | `parole`: `righe` (ripetitore, al più 3: `testo`, `immagine`)                                  | `TextParallax`                      |
| 9   | `lavori`: `titolo`, `elenco` (ripetitore, al più 8: `titolo`, `testo`, `immagine`)             | `HorizontalScroll`, `ScrollHint` (2026-10-19) |
| 10  | `galleria`: `immagini` (galleria, al più 12)                                                   | `ParallaxColumns`, `FadeImage`      |
| 11  | `marchio`: `parola`, `immagine`                                                                | `TextClip`                          |
| 12  | `clienti`: `righe` (ripetitore, al più 2: `testo`)                                             | `ScrollVelocity`                    |
| 13  | `recensioni`: `titolo`, `elenco` (ripetitore, al più 8: `testo`, `nome`, `ruolo`; 2026-12-04)  | `Carousel`                          |
| 14  | `dal-blog`: `titolo`, `articoli` (relazione con gli articoli, al più 4)                        | `ExpandGallery`                     |
| 15  | `sede`: `titolo`, `testo`, `immagine` (la stessa sezione di Contatti; 2026-10-09)               | `ScrollMask`                        |
| 16  | `invito`: `titolo`, `nascosto`, `cta` e `secondaria` (link)                                    | `MaskCursor`, `DotButton`, `SwapButton` |

**Blog** (`/blog/`, l'archivio degli articoli) e le pagine dei termini (`/category/…/`, `/tag/…/`): il titolo in
`SplitText` (`ImageTrail` è passato all'apertura della Home, per scelta dell'utente, 2026-10-09); i filtri delle
categorie (D14); le schede in `ItemGrid` (`FadeImage`, `data-cursor="open"`); «Mostra altri» in `ItemList`, con
`FillButton`.

**Articolo** (`/blog/{slug}/`, template Articolo): `ScrollProgress`; il titolo in `SplitText`, la data, categorie e tag
in `TermLinks`; l'immagine in evidenza in `ParallaxImage`; la sezione `articolo`: `sommario` (testo, nelle schede e
come descrizione), `testo` (testo formattato, in `RichText`), `galleria` (al più 12, in `Gallery` con Swiper e
`Lightbox`),
`correlati` (relazione con gli articoli, al più 3, in `ItemGrid`), con `ElasticLine` fra testo e correlati.

**Contatti** (template Contatti): `hero` con l'immagine, la foto della sede, in `ParallaxImage`; i moduli «contatti»
e «preventivo» in `SiteForm`, accanto ai recapiti dell'anagrafica (email e telefono in `DisperseLink`), alla `sede`
(`titolo`, `testo`: l'indirizzo) e agli orari dell'anagrafica in `Hours`, fermi nella loro corsia mentre i moduli
scorrono. **Scelta dell'utente** (2026-10-09): `ScrollMask` passa alla sede della Home, la parallasse va sulla foto in
cima, che è quella della sede, e la sede di Contatti non ha una foto sua. Sotto (2026-10-11): la mappa della sede a due
clic in `OfficeMap`, dalle coordinate dell'anagrafica, e `domande` (`titolo`, `elenco`: ripetitore, al più 10, di
`domanda` e `risposta`) in `Faq`.

**Note legali**, **Privacy Policy** e **Cookie Policy** (template Pagina, il template generico di ogni altra pagina, a
`/note-legali/`, `/privacy-policy/` e `/cookie-policy/`): `hero` senza immagine, `contenuto` (`testo`, testo formattato,
in `RichText`). **Scelte dell'utente** (2026-10-20), con l'HTML che il CMS sa rendere (elenchi con l'etichetta in
grassetto); Privacy e Cookie Policy restano due pagine, la spunta «Ho letto» resta nei moduli, e la barra di quanto si è
letto (`ScrollProgress`) resta all'Articolo, come nei tre siti:

- la Privacy Policy ha almeno ciò che scrive la privacy policy generata da iubenda, con la sua struttura e il suo
  linguaggio: Riepilogo, Titolare, Tipologie di Dati, Modalità e luogo, Finalità, i Dettagli per finalità e servizio
  (Contattare l'Utente col modulo e il contatto diretto; Gestione contatti e invio di messaggi con Aruba Webmail;
  Hosting ed infrastruttura backend con Vercel; Statistica con Web Analytics e Speed Insights; Visualizzazione di
  contenuti da piattaforme esterne con la mappa; Interazione con le piattaforme di live chat con WhatsApp), gli
  annunci, la Cookie Policy, le Ulteriori informazioni per gli utenti nell'Unione Europea e sul trattamento, le
  Definizioni. In più di iubenda, per ogni servizio, base giuridica, conservazione e trasferimento, e i dettagli veri
  del sito: WhatsApp è un link e non il widget che iubenda presuppone, la mappa si carica solo col clic, e il modulo
  non chiede un consenso, quindi l'«acconsente» di iubenda diventa «li comunica». Niente DPO né PEC;
- la Cookie Policy (art. 122 del Codice privacy e Linee guida cookie del Garante del 10 giugno 2021) ha gli strumenti
  tecnici (il popup in `localStorage`, la verifica di sicurezza di Vercel, Web Analytics e Speed Insights), la mappa a
  due clic, i link ai social, come cancellare i dati e il titolare. Non c'è un banner: l'unico consenso è il clic che
  carica la mappa;
- le Note legali hanno i dati che chiede la forma giuridica di chi gestisce il sito, fittizi come «Demo»: per una
  società denominazione, sede legale, P. IVA, ufficio e numero del Registro delle imprese, capitale versato e il socio
  unico, se c'è (D.Lgs. 70/2003, art. 7, e Codice civile, art. 2250); per un'impresa individuale nome, sede, P. IVA e
  REA; per una professione con albo, in più, titolo e Stato che l'ha rilasciato, albo col numero e Ordine, e il codice
  deontologico col link; per una professione senza albo il rimando alla Legge 14 gennaio 2013, n. 4. Sempre email e
  telefono, la PEC no.

I testi di «Demo» sono anche in `scripts/demo-legal.ts` di AF Console, per il seed: un testo cambiato si ricopia lì.

**404**: «Questa pagina non c'è» in `SplitText`, e il ritorno alla home in `DisperseLink`, con testata e piede.

**I contenuti di «Demo»**, nel CMS e in `content/`:

- un'azienda di servizi inventata, «Demo», senza un settore che la renda specifica: consulenza, progettazione,
  assistenza; testi brevi, plausibili e neutri, che un sito nuovo riscrive;
- `it` predefinita ed `en`, con slug tradotti; Home, Contatti, Note legali, Privacy Policy e Cookie Policy nelle due
  lingue;
- un'anagrafica con la sede, le sue coordinate e gli orari, dal lunedì al venerdì;
- almeno 13 articoli in italiano, così il blog ha «Mostra altri», una parte tradotti in inglese; almeno uno con
  galleria e correlati; categorie su due livelli (`notizie`, `eventi` › `workshop`) e qualche tag;
- un popup e un marquee per lingua, attivi, col marquee senza fine;
- i moduli «contatti» (nome, email, telefono, messaggio, privacy) e «preventivo» (nome, email, servizio a scelta,
  budget, data d'inizio, messaggio, privacy);
- le immagini segnaposto dello store «demo» del CMS, con gli stessi indirizzi in `content/`.

---

## 4. Architettura

**Stack**: Node 24, Next 16.4 (App Router, Cache Components, Partial Prefetching, Turbopack), React 19.3, TypeScript,
Tailwind 4, next-intl, Zod, nodemailer, Motion, next-transition-router, Lenis, Swiper, lucide-react, Vercel Web
Analytics e Speed Insights; Vitest, Playwright con axe-core. Tutto con le impostazioni predefinite (D16).

```text
messages/                          i testi per lingua (D2)
config/                            forms.json, redirects.json (D2)
content/                           senza CMS: site.json, popups.json, marquees.json, un file per indirizzo (D4)
src/
  i18n/routing.ts · request.ts     lingue, predefinita, prefisso; i messaggi della richiesta (D7)
  proxy.ts                         il proxy di next-intl, e la barra finale
  instrumentation.ts               valida l'ambiente all'avvio
  app/
    [locale]/
      layout.tsx                   <html lang>, piede, marquee, popup, velo, cursore, JSON-LD
      query.ts · load.ts · content.ts             la query Layout, dal CMS o da content/ (D4)
      site-header.tsx              la testata coi dati del layout e le traduzioni del nodo (D6)
      [[...uri]]/                  page.tsx, con query.ts · load.ts · content.ts · actions.ts: la query Pagina di ogni
                                   indirizzo, home compresa, e «Mostra altri»
      not-found.tsx · error.tsx
    api/revalidate/route.ts        il webhook del CMS (D5)
    sitemap.ts · robots.ts         con la loro query.ts e load.ts
    global-error.tsx               al posto del layout radice quando si rompe lui
    globals.css · icon.png · apple-icon.png · share-image.png (l'immagine di condivisione del sito)
  templates/                       un componente per ramo o template; home/ con una sezione per file
  components/                      testata, piede, menu mobile, lingue, cursore, velo, bottoni, entrate, immagini,
                                   galleria e lightbox, schede, breadcrumb, testo formattato, popup, marquee, orari,
                                   domande frequenti, mappa, WhatsApp
    form/                          il modulo: campi, errori, conferma
    effects/                       gli effetti, uno per file (D15)
  lib/
    env.ts                         gli schemi dell'ambiente e `usesCms()` (D4)
    af-console.ts                    la chiamata all'API, in cache coi tag (D5)
    content.ts                     senza CMS: i file, l'indice e ciò che il CMS calcola (D4)
    config.ts                      gli schemi dei JSON di config/
    forms.ts · form-schema.ts · form-action.ts    moduli: email e submitForm; lo schema dei valori; sendForm (D8)
    metadata.ts                    dal nodo al Metadata di Next (D9)
    schedule.ts                    il giorno di Roma, il popup e il marquee del giorno (D13)
    pointer.ts                     la posizione del puntatore, che le interazioni condividono (D12)
test/
  unit/                            testi, JSON, contenuti, moduli, audit delle query e della modalità
  acceptance/                      contro il CMS vero: query, lingue, menu, redirect, parità con content/
  e2e/                             nel browser, sulla build senza CMS
```

**Comune e del sito.** È comune, e si corregge solo nel modello (D1): `src/lib/`, `src/proxy.ts`,
`src/instrumentation.ts`, `src/i18n/request.ts`, `src/app/api/`, `site-header.tsx`, `sitemap.ts` e `robots.ts`, i
componenti e gli effetti, il comportamento di `components/form/`. Il resto lo scrive ogni sito: testi, configurazione,
lingue, le query coi loro `content.ts`, i template, il layout, `globals.css`, il marchio, `content/`.

**Le variabili d'ambiente**, validate all'avvio in `src/instrumentation.ts`:

```bash
AF_CONSOLE_URL=https://cms.example.com       # senza, il sito legge content/
AF_CONSOLE_KEY=afc_…                        # col CMS
AF_CONSOLE_WEBHOOK_SECRET=…                  # col CMS
SMTP_URL=smtp://…                          # in produzione
MAIL_FROM="Demo <sito@demo.example>"       # in produzione
```

**I controlli**: `npm run check` è lint senza avvisi, tipi (`next typegen` e `tsc`) e test; `npm run test:e2e` fa la
build senza CMS e la prova in Chromium, WebKit e Firefox. Il test col CMS vuole `AF_CONSOLE_URL` e `AF_CONSOLE_KEY`, e
senza si salta: nel modello gira in locale contro `../AF-Console`, nella CI di un sito col CMS mancare la chiave è un
errore. La CI del modello fa `check`, la build senza CMS e i test nel browser.

| Test                           | Cosa prova                                                                                               |
| ------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `test/unit/messages.test.ts`   | le stesse chiavi in ogni lingua; gli `href` del menu e dei filtri; un testo per campo, scelta ed email di `forms.json` |
| `test/unit/config.test.ts`     | `forms.json` e `redirects.json` contro i loro schemi, con un caso che sbaglia per ogni regola             |
| `test/unit/forms.test.ts`      | lo schema di un modulo, il campo trappola, le email, i campi per `submitForm`, l'ordine di D8, senza CMS |
| `test/unit/queries.test.ts`    | ogni `query.ts` ha un'operazione con nome e nessun `fragment`; `usesCms()` solo nei quattro posti di D4  |
| `test/unit/content.test.ts`    | ogni file di `content/` col suo schema; traduzioni reciproche, termini, relazioni, menu e link che portano a un file; i calcoli di D4 |
| `test/unit/schedule.test.ts`   | il giorno di Roma, inizio e fine compresi, il più recente, la scadenza a mezzanotte                     |
| `test/unit/revalidate.test.ts` | il webhook: segreto, tag conosciuti, 404 senza CMS                                                       |
| `test/acceptance/cms.test.ts`  | ogni query risponde senza errori; le lingue di `routing.ts`; i percorsi del menu e le destinazioni dei redirect; la parità di ogni indirizzo di `content/` |
| `test/e2e/*.spec.ts`           | navigazione e velo, 404, menu mobile, moduli con e senza JavaScript, popup e marquee, «riduci movimento», le sezioni del §3, axe-core in chiaro e in scuro, metadati, sitemap, redirect e header |

---

## 5. Fasi

```text
S1 → S2 → S3 → S4 → S5 → S6 → S7 → S8 → S9 → S10 → S11
```

Stato: completate tutte, da S1 a S11.

### S1 — Fondamenta

- **Obiettivo**: il modello parte nelle due modalità, con lingue, controlli e CI, e un layout vero ma ancora vuoto.
- **Implementare**:
  - il codice in `src/` (`app/` spostata e `@/*` su `./src/*`, come li scrive `create-next-app --src-dir`); via la
    pagina d'esempio, `public/` e `favicon.ico` del template; `docs/architecture.md`, la voce di S1 in
    `docs/journal.md`, il README dello sviluppo in locale;
  - i controlli: `check` e `typecheck`, Vitest con la struttura di `test/`, ESLint con
    `consistent-type-assertions: never`, `@types/node` di Node 24 come nel CMS, `.env.example` (con `!.env.example`
    in `.gitignore`), la CI;
  - `src/lib/env.ts` e `src/instrumentation.ts`; next-intl con le scelte di D7, e `messages/it.json` ed `en.json` con
    le chiavi di `site`, tipizzate; nel layout di `[locale]` `generateStaticParams` ed `ensureStatic`;
  - `afConsole()` (D5) e il webhook; la query `Layout` (nome, indirizzo, anagrafica) col suo `load.ts` nelle due
    modalità, e `content/site.json` di «Demo»;
  - `globals.css` coi token e il carattere di D10; il layout con `<html lang>`, «Salta al contenuto», la testata col
    nome del sito e il menu di `navigation`, `<main id="content">` e il piede con l'anagrafica; una home provvisoria;
    `not-found` ed `error`;
  - i test di `messages`, `queries` (con l'audit di `usesCms()`), `revalidate` e dell'ambiente; nel test col CMS la
    query `Layout`, le lingue e la parità di `Layout`.
- **Completa quando**: `npm run check` è verde; `/` e `/en/` rendono il layout col nome del sito, da `../AF-Console` in
  locale e da `content/`, e la build li dà statici; `/it/` porta a `/`; il webhook risponde 401 senza il segreto, 400
  senza tag conosciuti, 200 coi tag e 404 senza CMS; una chiave che manca in `en.json` ferma `check`.
- **Completata** (2026-10-08). Deviazioni: i messaggi hanno già `navigation.header` e `footer` oltre a `site`, perché
  testata e piede li usano; `error.tsx` riceve `retry` (Next 16.4). Restano a S2 il 404 con la testata per gli
  indirizzi che non esistono e la home vera.

### S2 — Rotte, pagine e contenuti senza CMS

- **Obiettivo**: ogni indirizzo di «Demo» risponde con la sua pagina, nelle due modalità, con una richiesta sola.
- **Implementare**:
  - la query `Pagina` coi rami di D6 e i suoi tipi; la query `Home` con la sola sezione `hero` (le altre arrivano in
    S8 e S9); i loro `load.ts` e `content.ts`; `src/lib/content.ts` con l'indice e i calcoli di D4; tutti i file di
    «Demo» in `content/`;
  - i template: Pagina (la Privacy), Contatti (hero e recapiti, i moduli in S4), Articolo (data, immagine in
    evidenza, `RichText`, termini, correlati in `ItemGrid`), Archivio (titolo e schede: filtri e «Mostra altri» in
    S3), Home (hero);
  - `@languages` nella testata e `aria-current` sul menu; `RichText`; `next/image` coi `remotePatterns`;
    `generateStaticParams` del catch-all dagli indirizzi della sitemap, con la funzione che S5 riusa per
    `sitemap.ts`; `generateMetadata` col solo titolo;
  - i test: i casi di `content.test.ts`; nel test col CMS la parità di `Home` e `Pagina` per ogni indirizzo, e i
    percorsi del menu.
- **Completa quando**: ogni indirizzo di «Demo» risponde nelle due modalità, con una richiesta sola al CMS oltre a
  `Layout`; `/non-esiste/` dà un 404 con la testata; la parità passa contro `../AF-Console`; un contenuto salvato nel
  CMS cambia la pagina senza deploy; la build dà statica ogni pagina.
- **Completata** (2026-10-08). Deviazioni: per scelta dell'utente niente query `Home` né `@languages` (D6): la home
  passa da `Pagina` nel catch-all facoltativo `[[...uri]]`, e la testata la rende la pagina; `TermLinks` arriva qui,
  perché l'articolo mostra i termini; la query `Uris` chiede tutti i contenuti e i termini e salta gli `uri` nulli, e
  col CMS gli archivi ne restano fuori (si generano alla prima visita); la 404 ha la testata ma la disegna il browser,
  perché Next manda per `notFound()` un HTML d'errore vuoto, con Cache Components e senza (vercel/next.js#99287 e
  #99793, aperti): senza JavaScript è bianca.

### S3 — Il blog: filtri, «Mostra altri» e breadcrumb

- **Obiettivo**: il blog si sfoglia per categoria e a pagine, e ogni pagina dice dove sta.
- **Implementare**: i filtri delle categorie (D14), con `archive.filters` nei messaggi; «Mostra altri» nelle due
  modalità, col focus e l'annuncio dei contenuti nuovi; il breadcrumb e il suo JSON-LD (`genitore` e `ancestors`, i
  prefissi dell'indirizzo senza CMS); `TermLinks` negli articoli; i casi nuovi di `content.test.ts` e del test col CMS.
- **Completa quando**: `/blog/` e `/category/eventi/` filtrano e segnano la pagina aperta; «Mostra altri» porta gli
  articoli dopo i primi 12, col CMS e senza; un articolo ha Home › Blog › il suo titolo, `/category/eventi/workshop/`
  Home › Eventi › Workshop, e la home niente; il JSON-LD ha gli stessi passi.
- **Completata** (2026-10-08). Deviazioni: l'action `loadMore` riceve l'indirizzo e ne ricava la lingua; le categorie
  dei filtri sono un campo radice di `Pagina`, chiesto da ogni pagina, e la riga sta dove uno dei suoi link è la pagina
  aperta, con «Tutti» in `archive.all`; il blog di «Demo» nel CMS si chiama «Articoli», quindi un articolo ha Home ›
  Articoli › il suo titolo; menu della testata e filtri sono un componente solo, `NavLinks`; senza `generalSettings.url`
  il JSON-LD ha percorsi; `TermLinks` era già in S2.

### S4 — Moduli e test nel browser

- **Obiettivo**: i moduli di «Demo» mandano le loro email, poi arrivano al CMS; il modello ha i suoi test nel browser.
- **Implementare**: `config/forms.json` («contatti» e «preventivo»), col suo schema in `src/lib/config.ts` e i testi in
  `messages/`; `SiteForm` e i campi con `useActionState`, lo schema dei valori comune a server e browser, `sendForm`
  (D8); le email con nodemailer, in console in sviluppo; i moduli nel template Contatti; Playwright con axe-core sulla
  build senza CMS, nei tre browser, `npm run test:e2e` e il suo passo nella CI, coi primi casi: navigazione, 404,
  moduli con e senza JavaScript.
- **Completa quando**: un messaggio di ogni modulo, nelle due lingue, manda in console avvisi e conferma e compare in
  Moduli → Messaggi del CMS; con l'SMTP spento il visitatore vede l'errore e nel CMS non arriva niente; un campo
  sbagliato mostra l'errore accanto a sé, coi valori rimasti e senza una richiesta al server; il campo trappola pieno
  non manda niente; senza CMS partono solo le email; i test nel browser sono verdi nei tre browser.
- **Completata** (2026-10-08). Deviazioni: l'SMTP finto del test nel browser è `smtp-server`, fra i pacchetti di
  sviluppo, perché la build di produzione vuole un SMTP e il test prova anche le email rifiutate; la mutation
  `SubmitForm`, che non ha una rotta, sta in `src/lib/query.ts`; il consenso porta a `navigation.footer.privacy`, che
  il piede mostra; i campi hanno `autocomplete` in `forms.json`; gli errori sono nel colore d'accento; `color-scheme`
  nei token, per i controlli nativi in scuro; il test col CMS prova la mutation con un messaggio vuoto, perché uno slug
  si prova solo scrivendo un messaggio; nella CI `test:e2e` fa anche la build senza CMS.

### S5 — SEO, redirect e produzione

- **Obiettivo**: il modello è pronto per il primo sito vero.
- **Implementare**: `generateMetadata` completo (D9) con `src/lib/metadata.ts`; `sitemap.ts` e `robots.ts`; JSON-LD
  `Organization` e `Article`; icone e immagine di condivisione; `<Analytics />`; `config/redirects.json` col suo schema
  e i suoi test; gli header di `next.config.ts` (D5); il README col deploy su Vercel e la lista «un sito nuovo dal
  modello», col CMS e senza.
- **Completa quando**: ogni pagina ha titolo, descrizione, canonico e hreflang con `x-default`; la sitemap elenca gli
  indirizzi di Q12, e senza CMS tutti i file; i redirect di «Demo» rispondono 308 e 307, e una partenza doppia o un
  giro fermano `check`; una build di produzione in locale legge da `../AF-Console`, e un'altra senza CMS da `content/`.
- **Completata** (2026-10-08). Deviazioni: `opengraph-image.png` sta in `src/app/[locale]/`, perché in `src/app/` non
  avrebbe il `metadataBase` del layout; il modello del titolo è un testo, `site.titleTemplate`; la 404 ha il suo titolo,
  con `notFound()` anche in `generateMetadata`; le partenze dei redirect finiscono con la barra, perché Next le
  confronta per intero; i JSON-LD passano da un componente, `JsonLd`; la CI passa le variabili del CMS dal repository;
  il test nel browser prova anche metadati, sitemap, redirect e header. `content/` arriva alle funzioni di Vercel col
  tracing di Next, senza configurazione.

### S6 — Movimento di base

- **Obiettivo**: il sito si muove come il prototipo, senza i suoi difetti (D11, D12).
- **Implementare**: per prima la prova di next-transition-router con Next 16.4 (D11); `src/lib/pointer.ts`; Lenis; il
  velo; il cursore (`open`, `stick`, i toni); `FillButton`; la riga dei link; `SplitText`, `Reveal` e `MaskLines`;
  `FadeImage`; `Gallery` negli articoli; i testi nuovi; i casi del test nel browser.
- **Completa quando**: il velo copre lo schermo prima che l'indirizzo cambi; il titolo in cima è nell'HTML, visibile
  senza aspettare l'idratazione; il cursore c'è solo col puntatore fine e senza «riduci movimento»; con «riduci
  movimento» niente si muove; senza JavaScript tutto si legge; axe-core non trova violazioni, in chiaro e in scuro.
- **Completata** (2026-10-08). next-transition-router regge con Activity e Partial Prefetching, anche fra due lingue.
  Deviazioni: il cambio di lingua cambia il layout radice, che Activity tiene nascosto con la sua tenda, quindi le
  tende sono una per layout e lo stato del velo uno per documento; le entrate sono in CSS («CSS dove basta», D12), e
  `SplitText` è un componente server che rende il titolo, col nome in `aria-label`; `Reveal` e `FadeImage` fanno
  aspettare solo ciò che nasce sotto lo schermo; `MaskLines` arriva in S8 con `numeri`, la sua sola sezione (D15);
  `stick` e i toni del cursore ci sono ma nessuna sezione li usa ancora, e il test li prova su un elemento aggiunto; la
  galleria monta il core di Swiper in un effetto, perché `swiper/react` legge `Date.now()` nel render e Cache
  Components ferma il prerender; l'ordine del top layer sta in `src/lib/top-layer.ts`; `autoToggle` di Lenis arriva in
  S7 col primo dialog; axe-core gira con «riduci movimento», sullo stato finale della pagina; `articolo.galleria` entra
  in `Pagina` e nei file di «nuova-sede».

### S7 — Menu mobile, popup e marquee

- **Obiettivo**: il menu mobile di ZenFit, e popup e marquee che il cliente programma.
- **Implementare**: il menu mobile di D12, con la fascia che segue il punto, la sede e i social; popup e marquee nella
  query `Layout`, nei tipi e nei loro file; `schedule.ts` con la scelta in cache fino a mezzanotte (D13); `Popup` e
  `Marquee`; i casi nuovi dei test, con una data finta.
- **Completa quando**: col mouse, la tastiera e il tocco il menu si apre, si chiude con Esc e porta alle pagine, e
  tornando a una pagina è chiuso; popup e marquee si vedono solo fra inizio e fine, il più recente se ce n'è più d'uno,
  già nell'HTML del server; il popup chiuso non torna; il marquee si ferma col mouse e col focus, ed è fermo con
  «riduci movimento»; la pagina non salta all'arrivo del marquee.
- **Completata** (2026-10-08). Deviazioni: `loadLayout()` riceve la lingua, e sitemap e robots leggono il `Layout`
  della predefinita; le aree del `Layout` sono anche `posts` e `media`; `today()` riceve gli elementi già in props e ne
  restituisce uno, e le pagine scadono alla mezzanotte di Roma con lui (la rigenerazione rifà la scelta, provato);
  `readContent` accetta un file che manca, così `popups.json` e `marquees.json` sono facoltativi; senza JavaScript il
  menu sta nella testata anche sotto `lg`; con «riduci movimento» e senza JavaScript il marquee si scorre a mano; le
  copie del marquee sono `inert` e `aria-hidden`; la dissolvenza dei dialog è in CSS; i test nel browser hanno i popup
  di `content/` già chiusi e gli aiuti in `test/e2e/helpers.ts`. Sopra un dialog modale la tenda è inerte: si vede, ma
  i clic arrivano al menu sotto di lei.

### S8 — La Home, prima parte

- **Obiettivo**: la Home fino alla sezione 7 del §3, con le scene di scroll.
- **Implementare**: le sezioni `hero`, `collage`, `manifesto`, `numeri`, `servizi`, `metodo` e `visione` nel ramo
  `Page` della query `Pagina`, nei tipi, in `content.ts` e nei file; `ZoomParallax`, `ScrollText`, `CountUp`, `HoverGallery`,
  `StackedCards`, `ScrollPath` e `PerspectiveSections`; il template della Home, una sezione per file; i casi del test
  nel browser.
- **Completa quando**: ogni sezione risponde allo scroll o al mouse, è ferma con «riduci movimento» e si legge senza
  JavaScript; la parità della home passa; niente allarga la pagina da 320 a 1920 px; lo scroll resta fluido.
- **Completata** (2026-10-08). Deviazioni: in `numeri` ogni numero con la sua etichetta è una riga di `MaskLines`, che
  riceve blocchi, e l'attesa di `Reveal` è un aiuto, `useWaiting()`, che `MaskLines` riusa; `CountUp` ha il numero
  finale nell'HTML e conta solo se nasce sotto lo schermo; in `HoverGallery` il link della riga, col testo del CMS, la
  copre tutta, una riga senza link mostra l'immagine senza «Apri», e l'anteprima è fissa sullo schermo e carica le
  immagini alla prima riga sotto il mouse; `ScrollPath` resta fermo sullo schermo per tutta la scena del metodo, alta
  più schermi, e il titolo sta fuori dalla linea; `StackedCards` è un elenco ordinato, e l'ultima scheda non si
  rimpicciolisce; la visione è il testo su fondo d'accento e poi l'immagine, e senza immagine resta il testo; le schede
  e la visione d'accento sono le prime sezioni coi toni del cursore; `ScrollText` scrive `--progress` con
  `useMotionValueEvent`, perché i tipi di Motion non ammettono variabili CSS in `style`; `galleryProps()` serve anche
  l'articolo.

### S9 — La Home, seconda parte

- **Obiettivo**: la Home intera.
- **Implementare**: le sezioni da 8 a 14 del §3 (`parole`, `lavori`, `galleria`, `marchio`, `clienti`, `dal-blog`,
  `invito`), come in S8; `TextParallax`, `HorizontalScroll`, `ParallaxColumns`, `TextClip`, `ScrollVelocity`,
  `ExpandGallery`, `MaskCursor`, `DotButton` e `SwapButton`; il ritmo della pagina intera (D10).
- **Completa quando**: come S8, per ogni sezione nuova; l'utente ha provato la Home intera e ne approva il ritmo.
- **Completata** (2026-10-09), col ritmo della Home intera approvato dall'utente. Deviazioni: `DotButton` e `SwapButton`
  stanno in `src/components/`, accanto a `FillButton`, e non fra gli effetti; `TextParallax` ripete il testo quattro
  volte, perché le parole di «Demo» sono corte; i pannelli di `HorizontalScroll` non hanno link (`ponytail:`), e i test
  aspettano la striscia misurata, che sposta lo scroll; `ParallaxColumns` ferma è una griglia con tutte le immagini,
  anche sotto `sm`, e chiede le immagini in `vh`, perché sono alte e strette; Motion porta l'opacità del velo di
  `TextClip` su una `ScrollTimeline`, sempre «running», e l'attesa dei test (`settled()`) la ignora; `ScrollVelocity`
  calcola la spinta dallo scroll di ogni fotogramma, fino a quindici volte, perché `useVelocity` di Motion vale 0 sotto
  i 33 fps; in `ExpandGallery` il nome tiene due righe; il riquadro di `MaskCursor` è largo quanto lo schermo e alto
  quanto il più lungo dei due testi, e il testo nascosto lo legge il lettore di schermo; `dalBlog` chiede degli articoli
  solo indirizzo, titolo e immagine.

### S10 — Gli effetti delle altre pagine

- **Obiettivo**: ogni componente del §3 è al suo posto.
- **Implementare**: nel piede `StickyFooter`, `TextPath`, `ElasticLine`, `DisperseLink`, `FitText` e i social con
  `stick`; negli articoli `ScrollProgress`, `ParallaxImage` ed `ElasticLine`; nel blog `ImageTrail`; in Contatti
  `ScrollMask` e `DisperseLink`; nella Privacy `ScrollProgress`; la 404; un test che vuole ogni file di
  `src/components/` usato da un template o dal layout.
- **Completa quando**: come S8, per ogni componente nuovo; nessun componente resta senza una sezione.
- **Completata** (2026-10-09). Deviazioni: `StickyFooter` è in CSS, `sticky` in cima e in fondo, con la pagina in uno
  strato `relative z-10` opaco, e un piede più alto dello schermo si scopre dall'alto (nel prototipo la sua cima restava
  fuori); il focus della tastiera lo scopre, perché il browser non scorre verso un link che crede sullo schermo;
  l'invito (`TextPath`) sta fuori dal piede fermo, in un `<aside>` sopra di lui, perché Motion misura con `offsetTop` e
  dentro un `sticky` non vedrebbe lo scroll, e il suo indirizzo è `footer.invite` dei messaggi; il piede ha i colori
  invertiti, e il cursore il tono `inverse`, che agganciato si fonde al contrario; le icone dei social vengono da
  `@fortawesome/free-brands-svg-icons`, un pacchetto in più, perché lucide 1 non ha più i marchi e `simple-icons` non ha
  LinkedIn; `ScrollMask` apre la foto da un arco, senza le ombre del prototipo, e `sede` entra in `Pagina` e nei file di
  Contatti; `ParallaxImage` si muove solo mentre l'immagine esce in alto, così l'idratazione non la sposta;
  `ScrollProgress` segue lo scroll anche con «riduci movimento»; `ImageTrail` carica le immagini al primo movimento, e
  la scia sparisce quando il mouse esce; `DisperseLink` calcola le mosse con una formula e ha il nome nell'`aria-label`;
  il test del cursore usa i social del piede e la visione della Home, non più un elemento aggiunto.

### S11 — Rifinitura e consegna

- **Obiettivo**: il modello è veloce, accessibile e pronto da copiare.
- **Implementare**: con `next-cache-components-optimizer` e `next-partial-prefetching-optimizer` navigazioni del menu
  istantanee, coi test `instant()` di `@next/playwright` che restano; con `next-bundle-optimizer` il JavaScript di
  ogni pagina, con gli effetti solo dove servono; una passata di accessibilità (tastiera, lettore di schermo,
  contrasto) e di `web-design-guidelines`; i debiti `ponytail:` rimasti; la lista «un sito nuovo dal modello» del
  README provata davvero, con una landing senza CMS in sola lingua inglese creata da una copia del modello e poi
  buttata.
- **Completa quando**: su mobile simulato Home, Blog e un articolo hanno LCP sotto 2,5 s e CLS sotto 0,1, e Lighthouse
  dà 100 in accessibilità; i test `instant()` sono verdi; la landing di prova parte con i soli passi del README.
- **Completata** (2026-10-09). Deviazioni: i link del menu (testata, menu mobile, filtri) hanno `prefetch`, perché il
  prefetch predefinito scarica solo il guscio comune della rotta, vuoto col catch-all; il velo ripassa il clic al
  `<Link>` invece di `router.push`, che per Next non viene da un link; `experimental.optimisticRouting` è spento, perché
  col catch-all il router di Next 16.4.0 ripeteva il prefetch di una pagina all'infinito (migliaia di richieste dal
  blog, già prima di S11), e un test nel browser dice quando si può riaccendere; Swiper e Zod stanno in file loro
  (`lazy.ts`), gli effetti della Home no (8 KB, `ponytail:`), perché con un `Suspense` loro l'HTML non si leggerebbe
  senza JavaScript e senza la pagina aspetterebbe più file per idratarsi; per scelta dell'utente i filtri e il menu
  restano su una riga che scorre di lato, perché andando a capo con il carattere di riserva davano CLS 0,12 sul blog;
  LCP e CLS sono misurati con la limitazione applicata (`--throttling-method=devtools`), perché la stima simulata di
  Lighthouse in locale mette tutto il JavaScript sul percorso critico (3–4 s); il README corretto dalla landing di
  prova: href dei messaggi verso pagine che ci sono, moduli e template da togliere, test legati a «Demo» elencati, e
  nel modello la testata senza menu vuoto e l'informativa del modulo fuori dai tipi.

---

## 6. Rimandato, e dove si aggancia

| Cosa                                      | Aggancio                                                                          |
| ----------------------------------------- | --------------------------------------------------------------------------------- |
| Banner dei cookie e script di terzi       | `config/scripts.json` per categoria di consenso, e un banner che li carica dopo  |
| Ricerca                                   | Q13 di `../AF-Console/docs/wp-queries.md`, in una pagina sua                      |
| Anteprima delle bozze                     | quella del CMS (§6 del suo piano), con `draftMode()` di Next                      |
| Post type del cliente                     | un ramo in `Pagina` e un template; il README dice i passi                         |
| Corpo degli articoli come in WPGraphQL    | `content` ed `excerpt` (L1 del CMS) al posto della sezione `articolo`             |
| Sottomenu                                 | voci annidate in `navigation`                                                     |
| Più di 1024 redirect                      | una tabella letta dal proxy                                                       |
| Antispam oltre il campo trappola          | Vercel BotID Basic (gratuito) nel modulo, solo per gli invii da JavaScript        |
| Il blog a pagine con indirizzi            | `/blog/page/2/` con link veri accanto a «Mostra altri», per un blog grande        |
| CSP a hash                                | `experimental.sri` di Next, da provare con Turbopack                              |
| Cache condivisa fra istanze o fuori Vercel | `"use cache: remote"` con `cacheHandlers`                                        |
| Completamento dei JSON nell'editor        | `z.toJSONSchema()` dagli schemi di `config.ts`, citati con `$schema`              |
| L'infrastruttura in un pacchetto npm      | la parte comune del §4, quando i siti da riallineare sono troppi                  |
| Lingua dal browser                        | `localeDetection` e `localeCookie` di next-intl                                   |
| Filtri combinati                          | `where: { taxQuery }` sulla lista degli articoli, coi parametri dell'indirizzo    |
| Breadcrumb dei termini su più livelli     | `ancestors` sui termini, da aggiungere al CMS come in WPGraphQL                   |
