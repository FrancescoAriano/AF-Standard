import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { ImageTrail } from "@/components/effects/image-trail";
import { Hero } from "@/components/hero";

import { galleryProps, linkProps } from "../props";

/**
 * 1 · L'apertura: titolo, sottotitolo e invito, senza immagine, perché la prima è il collage. Il mouse ci lascia una
 * scia con le foto del collage, che si scaricano al primo movimento
 */
export function HeroSection({ page }: { page: PageNode }) {
  return (
    <ImageTrail images={galleryProps(page.collage?.immagini ?? null).map(({ src }) => src)}>
      <div className="mx-auto max-w-5xl px-6 py-24">
        <Hero
          title={page.hero?.titolo ?? page.title}
          subtitle={page.hero?.sottotitolo ?? null}
          image={null}
          cta={linkProps(page.hero?.cta ?? null)}
        />
      </div>
    </ImageTrail>
  );
}
