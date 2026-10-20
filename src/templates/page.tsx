import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { Hero } from "@/components/hero";
import { RichText } from "@/components/rich-text";

import { imageProps, linkProps } from "./props";

/**
 * Il template Pagina, il generico di ogni altra pagina come la Privacy: l'apertura e il testo. Senza la barra di quanto
 * si è letto (`ScrollProgress`), che resta all'Articolo (scelta dell'utente, come in AB Strength, Martina e Zenfit)
 */
export function PageTemplate({ page }: { page: PageNode }) {
  return (
    <article className="mx-auto grid max-w-5xl gap-16 px-6 py-16">
      <Hero
        title={page.hero?.titolo ?? page.title}
        subtitle={page.hero?.sottotitolo ?? null}
        image={imageProps(page.hero?.immagine ?? null)}
        cta={linkProps(page.hero?.cta ?? null)}
      />
      {page.contenuto?.testo && <RichText html={page.contenuto.testo} />}
    </article>
  );
}
