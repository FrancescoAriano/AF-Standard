import Link from "next/link";

type Props = {
  /** Il nome del gruppo per i lettori di schermo */
  label: string;
  /** Ogni altra lingua, col nome nella lingua stessa */
  items: { locale: string; name: string; href: string }[];
};

/** I link alle altre lingue nella testata; con una lingua sola non c'è */
export function Languages({ label, items }: Props) {
  if (!items.length) return null;
  return (
    <nav aria-label={label}>
      <ul className="flex gap-4 text-sm uppercase tracking-widest">
        {items.map(({ locale, name, href }) => (
          <li key={locale}>
            <Link href={href} lang={locale} hrefLang={locale} className="link">
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
