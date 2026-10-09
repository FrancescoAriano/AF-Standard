import Link from "next/link";

type Props = {
  /** Il nome della navigazione per i lettori di schermo */
  label: string;
  /** `current` è la pagina aperta */
  items: { label: string; href: string; current: boolean }[];
};

/**
 * Una riga di link con la pagina aperta segnata: il menu della testata, i filtri di un archivio. Resta una riga, e
 * se non ci sta scorre di lato: andando a capo la sua altezza dipenderebbe dal carattere, e quando Geist prende il
 * posto di quello di riserva tutto ciò che sta sotto salterebbe (CLS). Il `p-1` tiene dentro il contorno del focus,
 * che chi scorre taglierebbe, e il `-m-1` lo toglie dalle misure
 */
export function NavLinks({ label, items }: Props) {
  return (
    <nav aria-label={label} className="-m-1 overflow-x-auto p-1">
      <ul className="flex gap-x-8 text-sm whitespace-nowrap uppercase tracking-widest">
        {items.map(({ label, href, current }) => (
          <li key={href}>
            {/*
              Il link scarica la pagina intera appena è sullo schermo, così il clic la mostra subito: senza `prefetch`
              scaricherebbe solo la parte comune alle pagine della rotta, che qui è vuota, perché tutto dipende
              dall'indirizzo. Le pagine sono statiche, quindi lo scaricamento non costa al server (D5)
            */}
            <Link href={href} prefetch aria-current={current ? "page" : undefined} className="link aria-[current=page]:text-accent">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
