import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { Hero } from "@/components/hero";

import { linkProps } from "./props";

/** Il template Home: per ora l'apertura, senza immagine perché la prima è il collage (§3 del piano) */
export function HomeTemplate({ page }: { page: PageNode }) {
  return (
    <div className="mx-auto max-w-5xl px-6 py-24">
      <Hero
        title={page.hero?.titolo ?? page.title}
        subtitle={page.hero?.sottotitolo ?? null}
        image={null}
        cta={linkProps(page.hero?.cta ?? null)}
      />
    </div>
  );
}
