/** Dati strutturati di schema.org per i motori di ricerca (D9), come `<JsonLd data={{ "@type": "Article", … }} />` */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // Un valore `null` resta fuori, come un campo vuoto del CMS
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }, (_, value) => value ?? undefined);
  // Il minore diventa il suo codice Unicode: un testo non può chiudere lo script (guida JSON-LD di Next)
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json.replaceAll("<", "\\u003c") }} />;
}
