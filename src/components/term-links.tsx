import Link from "next/link";

/** I termini di un contenuto, come categorie o tag: l'etichetta della lista e i link alle loro pagine */
export function TermLinks({ label, terms }: { label: string; terms: { name: string; href: string }[] }) {
  if (!terms.length) return null;
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
      <dt className="uppercase tracking-widest">{label}</dt>
      <dd>
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          {terms.map(({ name, href }) => (
            <li key={href}>
              <Link href={href} className="underline underline-offset-4">
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </dd>
    </dl>
  );
}
