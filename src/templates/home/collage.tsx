import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { ZoomParallax } from "@/components/effects/zoom-parallax";

import { galleryProps } from "../props";

/** 2 · Il collage, che scorrendo cresce finché la prima immagine copre lo schermo */
export function CollageSection({ collage }: { collage: PageNode["collage"] }) {
  const images = galleryProps(collage?.immagini ?? null);
  if (!images.length) return null;
  return (
    <section>
      <ZoomParallax images={images} />
    </section>
  );
}
