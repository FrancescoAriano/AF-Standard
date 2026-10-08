import Link from "next/link";

type Props = {
  name: string;
  homeHref: string;
  /** Il nome del menu per i lettori di schermo */
  menuLabel: string;
  items: { label: string; href: string }[];
};

/** La testata: il nome del sito verso la home e il menu, un livello solo */
export function Header({ name, homeHref, menuLabel, items }: Props) {
  return (
    <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-12 gap-y-4 px-6 py-6">
      <Link href={homeHref} className="text-sm font-semibold uppercase tracking-widest">
        {name}
      </Link>
      <nav aria-label={menuLabel}>
        <ul className="flex flex-wrap gap-x-8 gap-y-2 text-sm uppercase tracking-widest">
          {items.map(({ label, href }) => (
            <li key={href}>
              <Link href={href}>{label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
