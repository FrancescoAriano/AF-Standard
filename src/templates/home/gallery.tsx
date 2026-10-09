import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { ParallaxColumns } from "@/components/effects/parallax-columns";

import { galleryProps } from "../props";

/** 10 · La galleria: colonne di immagini che scendono a velocità diverse mentre la pagina scorre */
export function GallerySection({ gallery }: { gallery: PageNode["galleria"] }) {
  const images = galleryProps(gallery?.immagini ?? null);
  if (!images.length) return null;
  return (
    <section>
      <ParallaxColumns images={images} />
    </section>
  );
}
