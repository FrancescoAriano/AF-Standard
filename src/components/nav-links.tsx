import Link from "next/link";

type Props = {
  /** Il nome della navigazione per i lettori di schermo */
  label: string;
  /** `current` è la pagina aperta */
  items: { label: string; href: string; current: boolean }[];
};

/** Una riga di link con la pagina aperta segnata: il menu della testata, i filtri di un archivio */
export function NavLinks({ label, items }: Props) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-x-8 gap-y-2 text-sm uppercase tracking-widest">
        {items.map(({ label, href, current }) => (
          <li key={href}>
            <Link href={href} aria-current={current ? "page" : undefined} className="link aria-[current=page]:text-accent">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
