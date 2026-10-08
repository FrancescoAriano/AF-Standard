import Link from "next/link";

import { Languages } from "./languages";

type Props = {
  name: string;
  homeHref: string;
  /** Il nome del menu per i lettori di schermo */
  menuLabel: string;
  /** `current` è la pagina aperta */
  items: { label: string; href: string; current: boolean }[];
  /** Ogni altra lingua, verso la traduzione della pagina o la sua home */
  languages: { label: string; items: { locale: string; name: string; href: string }[] };
};

/** La testata: il nome del sito verso la home, il menu di un livello solo con la pagina aperta, e le altre lingue */
export function Header({ name, homeHref, menuLabel, items, languages }: Props) {
  return (
    <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-12 gap-y-4 px-6 py-6">
      <Link href={homeHref} className="text-sm font-semibold uppercase tracking-widest">
        {name}
      </Link>
      <div className="flex flex-wrap items-center gap-x-12 gap-y-4">
        <nav aria-label={menuLabel}>
          <ul className="flex flex-wrap gap-x-8 gap-y-2 text-sm uppercase tracking-widest">
            {items.map(({ label, href, current }) => (
              <li key={href}>
                <Link href={href} aria-current={current ? "page" : undefined} className="aria-[current=page]:text-accent">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Languages label={languages.label} items={languages.items} />
      </div>
    </header>
  );
}
