import Link from "next/link";

type Props = {
  /** Il nome della navigazione per i lettori di schermo */
  label: string;
  /** Dalla home alla pagina aperta, che è l'ultima e non è un link */
  items: { name: string; href: string }[];
  /** L'indirizzo del sito, per gli indirizzi interi del JSON-LD; senza, restano percorsi */
  url: string | null;
};

/** Dove sta la pagina: i passi dalla home, e gli stessi in `BreadcrumbList` per i motori di ricerca (D14) */
export function Breadcrumb({ label, items, url }: Props) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ name, href }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: url ? new URL(href, url).href : href,
    })),
  };

  return (
    <>
      <nav aria-label={label} className="mx-auto w-full max-w-5xl px-6 pt-8 text-sm">
        <ol className="flex flex-wrap gap-x-2 gap-y-1">
          {items.map(({ name, href }, index) => (
            <li key={href} className="flex gap-x-2">
              {index > 0 && <span aria-hidden="true">›</span>}
              {index < items.length - 1 ? (
                <Link href={href}>{name}</Link>
              ) : (
                <span aria-current="page">{name}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      {/* Il minore diventa il suo codice Unicode: un nome non può chiudere lo script (guida JSON-LD di Next) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c") }}
      />
    </>
  );
}
