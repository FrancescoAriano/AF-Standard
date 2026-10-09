import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { TextClip } from "@/components/effects/text-clip";
import { FadeImage } from "@/components/fade-image";

import { imageProps } from "../props";

/**
 * 11 · Il marchio: una parola grande con l'immagine dentro le lettere, che cresce finché l'immagine copre lo schermo.
 * Senza immagine resta la parola
 */
export function BrandSection({ brand }: { brand: PageNode["marchio"] }) {
  if (!brand?.parola) return null;
  const image = imageProps(brand.immagine);
  return (
    <section>
      {image ? (
        <TextClip text={brand.parola}>
          <FadeImage src={image.src} alt={image.alt} fill sizes="100vw" className="object-cover" />
        </TextClip>
      ) : (
        <p className="py-24 text-center text-[24vw] leading-none font-black uppercase sm:text-[18vw]">{brand.parola}</p>
      )}
    </section>
  );
}
