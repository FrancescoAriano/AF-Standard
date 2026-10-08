import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { Hero } from "@/components/hero";

import { linkProps } from "../props";

/** 1 · L'apertura: titolo, sottotitolo e invito, senza immagine, perché la prima è il collage */
export function HeroSection({ page }: { page: PageNode }) {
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
