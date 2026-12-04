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

## 2026-12-04 · Dopo S11 — La CI ferma sulla Home: `FitText` che oscillava, e WebKit su Linux

- **Fatto**: la CI non era mai stata verde, e l'ultimo giro è scaduto ai 30 minuti coi test della Home fermi in
  `ready()`. Riprodotta in Docker: in Chromium su Linux il testo si allarga a scatti di pixel, e `FitText` alternava
  due caratteri a ogni fotogramma, e con loro l'altezza della pagina; `ScrollRuler`, che la osserva, rifaceva
  `setMarks` a ogni fotogramma, e React rimandava di 4–16 s l'idratazione della Home. Ora `FitText` non torna al
  carattere di prima per lo stesso spazio: la Home si idrata in mezzo secondo. Nei test: l'hamburger perde il focus che
  WebKit su Linux restituisce `:focus-visible` anche dopo un clic; il marquee si prova con la freccia che entra dopo
  l'idratazione; «niente allarga» ha il tempo triplo; i clienti non si provano in WebKit su Linux (12 fotogrammi al
  secondo scorrendo la Home).
- **Deviazioni dal piano**: nessuna.
- **Pattern nuovi**: nessuno.
- **Debiti**: i clienti accelerati in WebKit su Linux. `ScrollRuler` si ridisegna a ogni cambio d'altezza della pagina.
- **Per la prossima sessione**: la CI si riproduce in Docker (`mcr.microsoft.com/playwright:v<versione>-noble`,
  `--cpuset-cpus=0-3`, `CI=true`; la suite, 11 minuti). Non riproporre `FitText` che riparte dal carattere del blocco:
  lo stato di mezzo sposta il WhatsApp in WebKit (`pages.spec.ts:69`). `FitText` va riportato a mano nei siti.

## 2026-12-04 · Dopo S11 — Il titolo fermo coi filtri, i bottoni, il cursore, l'hamburger e i tempi

- **Fatto**: su richiesta dell'utente. Cambiando filtro nel blog il titolo non rientra più: `NavLinks`, sul posto, porta
  alla fine le entrate CSS di ciò che in `<main>` sta sopra la riga. `FillButton` copre la pillola in 0,7 s (era un
  lampo di 0,3), si vuota in 0,5, prende il bordo d'accento, premuto si stringe, e con `held` resta pieno. I social del
  piede sono `FillButton` tondi in `Magnet`, al posto del punto che si agganciava (`stick`). Sui bottoni che cambiano
  solo col mouse il punto resta, col tono `page`, e sopra un `Carousel` che scorre dice «Trascina». L'icona del menu è
  `Bars`, tre righe che diventano croce, e la X è un `FillButton` tenuto pieno: a mouse fermo l'hamburger non si svuota
  più. Ogni `<button>` acceso ha la mano. Ogni animazione a tempo dura un quarto in più (`duration-*` 200 → 250,
  300 → 400, 400 → 500, 500 → 600, 700 → 850, 750 → 950; il velo 1,2 s); le molle, lo scroll e il marquee no.
- **Deviazioni dal piano**: D11 e D12, con la data. Il magnete, scartato sulla pillola, c'è sui social tondi, dove
  c'era già con l'aggancio: da confermare con l'utente.
- **Pattern nuovi**: nessuno.
- **Debiti**: nessuno.
- **Per la prossima sessione**: `Magnet` sente la freccia sull'elemento che muove: un'area ferma lasciava il bottone
  vuoto dopo uno scatto, e non va riproposta. `Bars` è in Motion perché nel dialog, da `display: none`, il CSS non
  anima. Nella galleria le foto dicono «Apri», e «Trascina» lì non si vede. Tutto va riportato a mano nei siti.

## 2026-12-04 · Dopo S11 — Le recensioni in un carosello, con frecce e barra

- **Fatto**: su richiesta dell'utente, una sezione con uno Swiper. Quello della galleria degli articoli è ora `Carousel`
  (`src/components/carousel.tsx`), per qualsiasi slide: frecce, barra, tastiera e trascinamento, e senza JavaScript
  scorre da sé; `Gallery` lo usa con un'immagine per volta e la lightbox. Nella Home la sezione 13, `recensioni`
  (`titolo`, `elenco`: `testo`, `nome`, `ruolo`), fra i clienti e il blog: schede affiancate, e quella che sporge dice
  che ce ne sono altre. Le sezioni dopo scalano di un numero.
- **Deviazioni dal piano**: una sezione in più nel §3, e il carosello in D12.
- **Pattern nuovi**: una libreria che tocca il DOM → ora `src/components/carousel.tsx`.
- **Debiti**: il seed di AF Console non ha il gruppo `recensioni`: col CMS la query `Pagina`, che è di ogni pagina,
  fallisce finché non c'è. La Home ora scarica Swiper: 26 KB compressi in più (301 in tutto). In WebKit il test dei
  clienti che accelerano con lo scroll cade sotto carico, e non per questa sezione: da solo, 40 volte in parallelo, 14
  sul commit prima e 6 con lei.
- **Per la prossima sessione**: prima di pubblicare col CMS, nel seed di AF Console il template Home vuole `recensioni`
  dopo `clienti` (`titolo` stringa; `elenco` ripetitore, al più 8: `testo` testo e `nome` stringa obbligatori, `ruolo`
  stringa), coi contenuti di `content/{lingua}/index.json`; poi il seed, e il test di accettazione col CMS.

## 2026-12-04 · Dopo S11 — L'audit: marquee e clienti vuoti al ritorno, i link del marquee, i test instabili

- **Fatto**: da un audit del modello. Nascosti da Activity, marquee e `ScrollVelocity` misuravano zero e perdevano le
  copie: tornando a una lingua o a una pagina già vista restavano vuoti. I link del marquee non si cliccavano col
  mouse: il focus del clic spostava la striscia (ora solo `:focus-visible`), e le copie erano `inert` (ora
  `aria-hidden`, col link a `tabindex="-1"`). `ExpandGallery` col tocco non spegne più i nomi, e `sizes` si ferma alla
  colonna; `MaskCursor` senza testo nascosto non apre il cerchio; `[--clip:0]` di `ClipReveal` vale anche dove anima il
  browser; `hasMap` usa `mapsHref()`; `NavLinks` ignora i clic con Cmd, Ctrl, Maiusc e Alt. Nei test: `ready()` aspetta
  anche l'idratazione della pagina (il velo fra le lingue era rosso 1 volta su 15, la lightbox in WebKit 1 su 2), il
  test di guardia di `optimisticRouting` vuole almeno una richiesta, `actions.test.ts` prova «Mostra altri». La CI ha
  `timeout-minutes` e `permissions`. I percorsi `../HelloCMS` sono `../AF-Console`, nel commit prima.
- **Deviazioni dal piano**: nessuna. `optimisticRouting` resta spento: riacceso con 16.4.6, il giro di prefetch torna.
- **Pattern nuovi**: nessuno.
- **Debiti**: in Firefox `popup-marquee.spec.ts:57` resta appeso su `goto` 1 volta su 10 circa, e c'era già: causa non
  trovata. Le action della CI sono a v5 e v4, le ultime a v7.
- **Per la prossima sessione**: marquee, `ScrollVelocity`, `ExpandGallery`, `MaskCursor`, i fotogrammi di `ClipReveal`
  e `ready()` vanno riportati a mano nei siti. `../HelloStandard-prototipo` non è più accanto al progetto.

## 2026-12-03 · Dopo S11 — Next 16.4.6, zod e nodemailer, per le falle di sicurezza

- **Fatto**: `next`, `eslint-config-next` e `@next/playwright` da 16.4.0 a 16.4.6, e `npm audit fix`: zod 4.6.7 e
  nodemailer 10.6.3. Gli avvisi toccano Next fino a 16.4.4 (codice remoto dall'ottimizzazione delle immagini con gli
  SVG e da `use cache`, cache mescolate fra richieste e fra parametri di rotta, cookie HttpOnly esposti sulle rotte
  Edge), zod fino a 4.6.5 (memoria esaurita da array enormi) e il parser degli indirizzi di nodemailer fino a 10.1.3.
  `npm audit` non segnala più niente. Verdi `npm run check`, la build, che con 16.4.0 si fermava, e i tre motori.
  `agentUpgrade: "security"` in `next.config.ts`, come nei siti.
- **Deviazioni dal piano**: nessuna.
- **Pattern nuovi**: nessuno.
- **Debiti**: nessuno.
- **Per la prossima sessione**: da zod 4.6.6 un array oltre il suo `.max()` dentro una `z.union` dà «Invalid input»
  al posto del messaggio (AF Console ha dovuto passare a `.nullable()`); qui nessuna union ha array col massimo.

## 2026-11-08 · Dopo S11 — «Mappa» accanto alla sede, il popup che si chiude da fuori e favicon.ico

- **Fatto**: dalle correzioni dell'utente ad AB Strength e Zenfit, riportate qui. Accanto alla sede del piede e del menu
  mobile «— Mappa» (`site.map`) porta a Google Maps (`mapsHref()` e `addressLinkProps()` di `src/templates/props.ts`),
  in una scheda nuova (scelta dell'utente); `menu.spec.ts` ne prova l'indirizzo. Il popup si chiude anche con un clic
  sullo sfondo, e non torna, come con la X (scelta dell'utente). `src/app/favicon.ico`, 16, 32 e 48 px ridotte da
  `icon.png`: S1 l'aveva tolto col template, e `/favicon.ico` rispondeva 404 (AB in produzione su Safari non mostrava
  l'icona).
- **Deviazioni dal piano**: nessuna.
- **Pattern nuovi**: nessuno.
- **Debiti**: nessuno.
- **Per la prossima sessione**: un luogo nuovo da mostrare (Contatti, una sede in più) ha accanto «— Mappa» con
  `mapsHref()`, in una scheda nuova come gli altri.
  Next è ancora 16.4.0, con le falle che i siti hanno chiuso con 16.4.2: `next build` si ferma.

## 2026-10-20 · Dopo S11 — I testi legali sulla legge e sulla privacy policy di iubenda

- **Fatto**: dalla richiesta dell'utente. Note legali e Cookie Policy, in it ed en, dicono solo ciò che chiede la legge
  (D.Lgs. 70/2003, art. 7; Codice civile, art. 2250; Codice privacy, art. 122, con le Linee guida cookie del Garante):
  escono PEC, REA e la frase sulla professione regolamentata, e le Note legali per forma giuridica sono nel §3. La
  Privacy Policy ha almeno ciò che scrive quella generata da iubenda, con la sua struttura e il suo linguaggio, e per
  ogni servizio i dettagli veri del sito. Copiati in `scripts/demo-legal.ts` di AF Console, dove il test che li rende
  torna lo stesso HTML. Nel righello di `motion.spec.ts` il mouse esce dal bordo sinistro: il titolo degli annunci
  passa la metà dello schermo. Il template Pagina non ha più `ScrollProgress`, come i tre siti: resta all'Articolo, e
  `pages.spec.ts` prova che nei tre testi non c'è. Verde nei tre motori.
- **Deviazioni dal piano**: §3, scelte dell'utente: Privacy e Cookie Policy restano due pagine, e la spunta «Ho letto»
  resta nei moduli.
- **Pattern nuovi**: nessuno.
- **Debiti**: il progetto «Demo» del CMS locale ha i testi di prima finché non si rifà dal seed.
- **Per la prossima sessione**: Zenfit, AB Strength e Martina Bussolino hanno gli stessi testi, adattati.

## 2026-10-19 · Nome — HelloStandard diventa AF Standard

- **Fatto**: il modello dei siti si chiama AF Standard e il CMS AF Console. Le variabili sono `AF_CONSOLE_URL`,
  `AF_CONSOLE_KEY` (col prefisso `afc_`) e `AF_CONSOLE_WEBHOOK_SECRET`; il client è `src/lib/af-console.ts`, con
  `afConsole()` e `afConsoleMutation()`; il package è `af-standard`. Le voci vecchie del diario restano coi nomi di
  allora.
- **Deviazioni dal piano**: nessuna.
- **Pattern nuovi**: nessuno.
- **Debiti**: su GitHub la variabile e i segreti della CI vanno creati coi nomi nuovi; repository e cartella hanno
  ancora il nome vecchio, e così i percorsi `../HelloCMS`.
- **Per la prossima sessione**: una chiave `hcms_` non passa più `validateEnv()`, se ne crea una nuova nel CMS.

## 2026-10-19 · Dopo S11 — Da AB Strength e Martina Bussolino

- **Fatto**: dai due siti, per scelta dell'utente, coi file comuni uguali nei tre repository (codice di Martina, aspetto
  di ogni sito passato da fuori): `useWaiting` che riaspetta a ogni arrivo, col selettore; `overflow-anchor: none` sulle
  entrate; la barra che resta durante il velo (D11); lo scarto di un pixel di `FitText`; la FAQ che scende e risale
  anche in Safari (`accordion` a riga di griglia e `Accordion`); `HorizontalScroll` e `ScrollText` coi palchi in `svh`
  e le opzioni dei siti; `ScrollHint` sui lavori; `ClipReveal`; `className` di `StickyFooter`; «Torna su»; il dominio
  più corto di `VERCEL_PROJECT_PRODUCTION_URL` nel README. Note legali, Privacy Policy e Cookie Policy da Martina,
  adattate a «Demo», in it ed en, anche nel seed di HelloCMS. 439 verdi nei tre motori, 5 saltati.
- **Deviazioni dal piano**: D11, D12, D15 (`ClipReveal` senza una sezione di «Demo», in `SITES_ONLY`) e §3.
- **Pattern nuovi**: un `<details>` che risale anche in WebKit → `Accordion`; l'aspetto di un sito in un componente
  comune → `className` delle sue parti e variabili CSS (`progressClassName`, `--clip-round`).
- **Debiti**: la parità col CMS non è girata (il seed di «Demo» va rifatto, `db:reset`); nel testo, il luogo dei dati
  di Neon e chi è responsabile dell'archivio delle richieste vanno verificati; i testi vanno fatti rileggere.
- **Per la prossima sessione**: modello, AB Strength e Zenfit usano le porte 3100 e 2525: Playwright riusa un server
  acceso da un altro repository e prova il sito sbagliato. Prima di un giro, porte libere, o `CI=1`. I testi legali si
  cambiano qui e si ricopiano nel seed (`scripts/demo-legal.ts` di HelloCMS), che `fromHtml` converte e un test prova.

## 2026-10-11 · Dopo S11 — Da ZenFit

- **Fatto**: dal confronto con ZenFit, per scelta dell'utente: timeout di 10 s sul CMS e sull'SMTP; nei log dei moduli
  il solo codice d'errore; tempo minimo di compilazione; email in HTML; `@id` che legano azienda, sito e articoli;
  orari e coordinate dell'anagrafica (anche in HelloCMS), con `LocalBusiness` e gli orari nel piede e in Contatti;
  `Faq`, `Lightbox`, `OfficeMap` (a due clic, `frame-src` di Google), `WhatsAppButton` nella colonna del sito; Cookie
  policy in «Demo»; la messa online nel README; il nome del piede pieno anche in Safari. Casi nuovi nel browser.
- **Deviazioni dal piano**: §1 (la mappa, unico terzo), D5, D8, D9, D12 e §3 con le scelte dell'utente.
- **Pattern nuovi**: un servizio di terzi a due clic → `src/components/office-map.tsx`.
- **Debiti**: la parità col CMS vuole il seed rifatto (`db:reset`): colonne nuove, `domande`, Cookie policy.
- **Per la prossima sessione**: scartati da ZenFit la galleria WebGL, la paginazione con `?p=`, il limite d'invii in
  memoria, `FAQPage`. In una griglia, un riquadro con `aspect-ratio` e il testo più alto di lui la allarga fino alla
  larghezza che quelle proporzioni danno a quell'altezza: il riquadro va in un blocco con `min-w-0`. Swiper, al clic,
  non lascia il focus al link della slide. In WebKit `measureText` dà la scatola delle lettere anche negli
  `actualBoundingBox*`: l'inchiostro si legge dai pixel di un canvas, e nei test da una foto.

## 2026-10-10 · Dopo S11 — Le linee guida di Vercel, col solo piano Hobby, e la SEO

- **Fatto**: dall'analisi sulle guide di Vercel e di Next, per scelta dell'utente e con ciò che il piano Hobby dà
  gratis: l'indirizzo del sito ripiega su quello di produzione di Vercel; sitemap con l'ultima modifica, termini a
  pagine e archivi dei menu; Open Graph intero in ogni pagina, con `share-image.png` importata; `WebSite`, logo in
  `Organization`, `Article` più ricco; CSP intera senza nonce, `Referrer-Policy`, `Permissions-Policy`, HSTS, `noindex`
  sulle anteprime; `/it/…` con un 308; Speed Insights; `fra1`, Node 24 in `engines`, immagini in cache un mese;
  `global-error.tsx`; `theme-color` e `translate="no"`; il righello che un telefono non scarica; i tetti di Hobby nel
  README. Casi nuovi nel browser per ognuno.
- **Deviazioni dal piano**: D5, D8, D9 e D16 con le scelte dell'utente; il blog a pagine nel §6.
- **Pattern nuovi**: componente solo di certi schermi → `ScrollRuler` di `src/components/lazy.ts`.
- **Debiti**: la parità del `Layout` col CMS locale; `global-error.tsx` senza test, che vorrebbe un layout rotto apposta.
- **Per la prossima sessione**: scartati: Motion con `LazyMotion` e `m`, che toglie 3 KB per pagina su 271 toccando 21
  file, perché `animate` e gli hook di scroll portano con sé il motore; Skew Protection, del piano Pro. Il blog a pagine
  ribalterebbe D6. Vercel riserva Hobby all'uso personale, non commerciale, e un sito per un cliente pagante è
  commerciale: va deciso prima della produzione. Le quote di Hobby sono per account, divise fra i suoi siti.

## 2026-10-09 · Dopo S11 — Verifica prima del commit

- **Fatto**: i controlli di S11 rifatti sulle sette prove dell'utente: `check` verde, tranne la parità del `Layout`
  (`generalSettings.url`); 389 casi nel browser nei tre motori, al primo giro; Lighthouse mobile con accessibilità 100
  e CLS 0,003 su cinque pagine; `web-design-guidelines` sui file cambiati, senza problemi nuovi. Corretti i testi
  rimasti alla testata che tornava o al marquee (ancore, metodo, lavori, corsia di Contatti) e `office` fra le sezioni;
  l'id del popup di `content/` è quello del seed rifatto.
- **Deviazioni dal piano**: nessuna.
- **Pattern nuovi**: nessuno.
- **Debiti**: la parità del `Layout` col CMS locale; `theme-color` e `translate="no"` della rassegna di S11.
- **Per la prossima sessione**: il seed del CMS dà id nuovi a ogni giro, e dopo un seed l'id dei popup di `content/`
  va riallineato. Il JavaScript si misura come in Prestazioni di `docs/architecture.md`: con quel metodo il commit di
  S11 dava 268 KB, e i 231 scritti allora venivano da un'altra misura. In uno script zsh una variabile `path` svuota il
  `PATH`.

## 2026-10-09 · Dopo S11 — Settima prova dell'utente

- **Fatto**: un clic su un titolo del righello, anche nella panoramica, porta alla sua sezione; nella panoramica una
  fascia trasparente, larga fino al titolo più lungo, la tiene aperta da un titolo all'altro; via la fascia grigia
  della parte visibile, che all'utente non piaceva. La testata sempre ferma in cima (via `Headroom`), con le scene
  `sticky` sotto di lei (`--header-bottom`). Nel piede il punto agganciato ripete l'icona sopra di sé, e si stacca su
  un altro link anche dentro l'area dell'aggancio. Le immagini del collage hanno `sizes` per «riduci movimento» e
  senza JavaScript, dove restano piccole: via il warning di `next/image` su `100vw`; `ScrollMask` e `TextClip` danno
  all'immagine un genitore `absolute`, via il warning sullo `sticky`. Un giro di tutte le pagine nelle due lingue, a
  375, 768 e 1440 px e scorse fino in fondo, non dà più messaggi di `next/image`. I filtri e il menu della testata
  scorrono di lato senza barra, sfumati dal lato dove c'è altro (`scroll-fade-x`); lingue e hamburger a 24 px. Un
  giro di overflow su tutte le pagine, nelle due lingue, da 320 a 430 px in Chromium e WebKit (e a 768 e 1024 in
  Chromium), col menu e il popup aperti, non trova scroll di lato né testo che esce o sborda.
- **Deviazioni dal piano**: D12 con la testata sempre ferma (headroom scartato), col cursore senza fusione e con la
  panoramica senza la parte visibile; il tono `inverse` del cursore non c'è più. Scartata: un'attesa di 300 ms prima
  di chiudere la panoramica, che non bastava a passare da un titolo a uno lontano.
- **Pattern nuovi**: nessuno.
- **Debiti**: la parità di Contatti col CMS aspetta il seed, quella del `Layout` resta.
- **Per la prossima sessione**: la fusione del punto sull'icona del piede, che nel browser dell'utente spariva, negli
  screenshot di Playwright c'era in tutti e tre i motori, anche a 2560 px: un difetto del compositore non si prova
  con uno screenshot. Le lettere del righello sul nastro stanno sotto la presa, che prende il clic per sé. Turbopack
  può servire un `globals.css` vecchio: in sviluppo un file allungato dalla shell (`cat >>`) non si ricompila, nemmeno
  con `touch`, finché non lo salva l'editor; la build di produzione, con la cache su disco di Next 16.4
  (`turbopackFileSystemCacheForBuild`), ha dato più volte il CSS di una modifica prima, e i test nel browser ci
  giravano sopra. Quando un cambio di CSS non si vede nella build, si svuota `.next/cache/turbopack`.

## 2026-10-09 · Dopo S11 — Sesta prova dell'utente

- **Fatto**: i titoli del righello come in getartcraft.com: ognuno è fatto di lettere che lo scroll sposta, una dopo
  l'altra e lungo una curva, fra la fila in fondo, il nastro (in verticale), il posto grande in alto e le lette; fermi
  a metà di un passaggio, la pagina va al capo più vicino. Col mouse sopra, le lettere volano accanto alla panoramica.
  Il nastro è fisso e spostato dallo scroll, insieme alle lettere; il `<body>` non è più `relative`.
- **Deviazioni dal piano**: D12 coi titoli in lettere e lo scatto; scartato il titolo che arrivava a tempo.
- **Pattern nuovi**: nessuno.
- **Debiti**: la parità di Contatti col CMS aspetta il seed, quella del `Layout` resta.
- **Per la prossima sessione**: nel riferimento il volo segue lo scroll (fermi, le lettere restano a metà) e lo scatto
  parte solo dalla rotella, mezzo secondo dopo: misurato con Playwright su getartcraft.com, prima di scriverlo.
  I test del righello aspettano che le lettere siano disegnate: prima la rotella non arriva al righello. Un
  riquadro in `mix-blend-difference` costa quanto è grande: a tutto schermo la Home scorsa veloce perdeva un
  fotogramma su quindici (il test dei clienti), a 28rem quasi niente.

## 2026-10-09 · Dopo S11 — Quinta prova dell'utente

- **Fatto**: il righello come quello di getartcraft.com: senza fondo, in `mix-blend-difference`; il titolo della
  sezione aperta in alto a destra, con le lettere che arrivano lungo una curva; la panoramica della pagina col mouse
  sopra. Nasce solo nel browser e da `xl`. Due casi nel browser in più, e `axe()` fra gli aiuti dei test.
- **Deviazioni dal piano**: D12 col righello completo; la striscia di fondo scartata. Il righello è escluso da axe,
  come decorazione (in `docs/architecture.md`).
- **Pattern nuovi**: nessuno.
- **Debiti**: la parità di Contatti col CMS aspetta il seed, quella del `Layout` resta. In Firefox sotto carico la
  Home a volte non si idrata in 5 s (`ready()`), già prima del righello.
- **Per la prossima sessione**: una variabile CSS scritta a ogni fotogramma su un contenitore la ricalcolano tutti i
  suoi discendenti: si scrive sull'elemento che la usa. Un elemento in `mix-blend-mode` dentro un contenitore con un
  suo contesto (fisso con `z-index`) si inverte sul contenitore, non sulla pagina. Gli script di prova si lanciano
  dallo scratchpad: i file che scrivono finiscono nella cartella da cui partono.

## 2026-10-09 · Dopo S11 — Quarta prova dell'utente

- **Fatto**: il cerchio dell'invito nasce dal punto del cursore e si richiude su di lui, che non sparisce più; il nome
  nel piede allinea l'inchiostro delle lettere alla colonna (`FitText`); `ScrollRuler`, il righello al posto della
  barra di scorrimento da `xl`, dal sito che l'utente ha indicato (getartcraft.com/apps). Un caso nel browser per
  ognuno.
- **Deviazioni dal piano**: D11 e D12 col righello, scelta dell'utente; il `<body>` è `relative`, per il nastro.
- **Pattern nuovi**: nessuno.
- **Debiti**: la parità di Contatti col CMS aspetta il seed, quella del `Layout` resta.
- **Per la prossima sessione**: un test che muove la freccia fino al bordo destro, da `xl`, passa sul righello. Un
  glifo grande ha ai lati un margine suo, che `measureText` dà in `actualBoundingBoxLeft` e `actualBoundingBoxRight`.

## 2026-10-09 · Dopo S11 — Terza prova dell'utente

- **Fatto**: la scia sparisce in dissolvenza e sta solo nell'apertura della Home; il cerchio dell'invito sullo spazio
  intorno è grande quanto il punto; il nome nel piede largo quanto la colonna; la riga dei filtri resta ferma sullo
  schermo cambiando categoria; in Contatti la sede nella corsia ferma e una foto sola, quella della sede, in cima; le
  voci del menu mobile al centro. Un caso nel browser per ognuno, tranne il menu mobile.
- **Deviazioni dal piano**: §3 (blog, Contatti, piede) e D12 (menu mobile) con le scelte dell'utente; in
  `../HelloCMS/scripts/demo.ts` Contatti ha la sezione `sede` senza foto e la foto della sede in cima, ancora da
  committare là e da scrivere nel database col seed.
- **Pattern nuovi**: nessuno.
- **Debiti**: la parità di Home e Contatti col CMS è rossa finché il seed non è rifatto, oltre a quella del `Layout`.
  Swiper resta solo nella galleria degli articoli: l'utente non l'aveva vista, e un carosello nuovo aspetta la sua
  scelta.
- **Per la prossima sessione**: lo scroll anchoring sposta lo scroll quando Activity scambia due pagine di altezza
  diversa, dopo uno scroll con la rotella e non dopo `scrollTo`. Con la macchina carica (load average oltre 30, coi dev
  server e l'editor aperti) i test di Firefox vanno in timeout a catena, anche `setViewportSize`: si ripetono coi casi
  caduti (`--last-failed`) e meno processi.

## 2026-10-09 · Dopo S11 — Seconda prova dell'utente

- **Fatto**: il velo fra due lingue scopre anche in sviluppo; i filtri del blog cambiano la pagina sul posto, col focus
  che resta; il cerchio dell'invito non si taglia ai bordi; il menu della testata al centro; `ScrollMask` nella sezione
  `sede` della Home (nuova, prima dell'invito), `ImageTrail` anche nell'apertura della Home, con le foto del collage; in
  Contatti la foto in cima in parallasse (`parallax` di `Hero`) e i recapiti in una corsia `sticky`. Un caso nel
  browser per ognuno, tranne il velo in sviluppo.
- **Deviazioni dal piano**: D11, D14 e §3 aggiornati con le scelte dell'utente; la sezione `sede` anche nel template Home
  di `../HelloCMS/scripts/demo.ts`, lasciato da committare là, col seed sul database da rifare.
- **Pattern nuovi**: link che cambiano la pagina sul posto → `inPlace` di `nav-links.tsx`.
- **Debiti**: finché il seed del CMS non è rifatto, la parità della Home è rossa (manca `sede`), oltre a quella del
  `Layout`; il velo in sviluppo non ha un test, perché i test nel browser girano sulla build.
- **Per la prossima sessione**: in sviluppo React smonta e rimonta gli effetti per prova (Strict Mode): una pulizia che
  chiude ciò che l'effetto ha appena aperto non si vede nella build. Le immagini decorative (`alt=""`) non hanno il
  ruolo `img`. I gruppi del CMS sono per nome in tutto il progetto: due template con la stessa sezione la condividono.

## 2026-10-09 · Dopo S11 — Correzioni dalla prova dell'utente

- **Fatto**: la tenda del velo scende davvero (prima compariva nera di colpo); il cerchio «Apri» torna dritto dopo un
  aggancio; la linea del metodo si ferma sotto il marquee insieme alle schede; social del piede senza bordo; la testata
  ferma sotto il marquee che esce scendendo e torna risalendo (`Headroom`); `instant = false` nella pagina `[[...uri]]`,
  che toglie l'avviso di Next sui `params` fuori da `Suspense` (S4). Un caso nuovo nel browser per ciascuno, tranne i
  social.
- **Deviazioni dal piano**: la testata nel D12 e i social nel §3, per richiesta dell'utente; `instant = false` fra le
  deviazioni di `docs/architecture.md`.
- **Pattern nuovi**: nessuno.
- **Debiti**: la parità del `Layout` resta rossa col CMS locale (`generalSettings.url`).
- **Per la prossima sessione**: Motion interpola due stringhe col modello di quella d'arrivo: `"0 -100%"` → `"0 0"`
  dà `"0 -50"`, che il CSS scarta, e l'animazione salta alla fine senza errori. I due capi vogliono le stesse unità.
  Una scena `sticky` sta a `top-(--marquee-height)`, come le schede, o scorre del marquee più di loro.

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
