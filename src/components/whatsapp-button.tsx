import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";

type Props = {
  /** Il link `wa.me` dell'anagrafica */
  href: string;
  /** Il messaggio già scritto nella chat */
  text: string;
  /** Il nome per i lettori di schermo, e la nuova scheda */
  label: string;
  newTab: string;
};

/**
 * Il bottone di WhatsApp, fermo in basso mentre la pagina scorre: un link `wa.me` col messaggio già scritto,
 * senza script di terzi. Sta in fondo alla pagina in un riquadro alto zero e `sticky`, quindi quando il piede si scopre
 * sale con la pagina e non lo copre. Il riquadro è largo quanto la colonna del sito (`max-w-5xl`), e il bottone sta sul
 * suo margine, allineato al contenuto. Da `xl` sta in basso a sinistra: a destra ci sono il righello e i suoi titoli
 */
export function WhatsAppButton({ href, text, label, newTab }: Props) {
  const url = new URL(href);
  url.searchParams.set("text", text);
  const [width, height, , , path] = faWhatsapp.icon;

  return (
    // Una regione col suo nome, perché nessun contenuto resti fuori da un landmark
    <aside aria-label={label} className="pointer-events-none sticky bottom-0 z-20 mx-auto h-0 w-full max-w-5xl">
      <a
        href={url.href}
        target="_blank"
        aria-label={`${label} (${newTab})`}
        // Sull'accento il punto del cursore sparirebbe: lascia il posto al bottone, come sopra `FillButton`
        data-cursor=""
        className="pointer-events-auto absolute right-6 bottom-6 flex size-12 items-center justify-center rounded-full bg-accent text-background transition-colors duration-300 ease-out-quint hover:bg-foreground focus-visible:bg-foreground xl:right-auto xl:left-6"
      >
        <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} className="size-7 fill-current">
          {[path].flat().map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
      </a>
    </aside>
  );
}
