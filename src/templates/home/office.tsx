import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { ScrollMask } from "@/components/effects/scroll-mask";
import { FadeImage } from "@/components/fade-image";
import { Reveal } from "@/components/reveal";

import { imageProps } from "../props";

/** 14 · La sede: titolo e testo, e la sua foto, che si apre da un arco mentre la pagina scende finché copre lo schermo */
export function OfficeSection({ office }: { office: PageNode["sede"] }) {
  const image = imageProps(office?.immagine ?? null);
  if (!office?.titolo && !office?.testo && !image) return null;
  return (
    <section className="grid gap-12 pt-24">
      {(office?.titolo || office?.testo) && (
        <Reveal className="mx-auto grid w-full max-w-5xl gap-4 px-6">
          {office.titolo && <h2 className="text-2xl text-balance">{office.titolo}</h2>}
          {office.testo && <p className="max-w-2xl text-lg text-pretty">{office.testo}</p>}
        </Reveal>
      )}
      {image && (
        <ScrollMask>
          <FadeImage src={image.src} alt={image.alt} fill sizes="100vw" className="object-cover" />
        </ScrollMask>
      )}
    </section>
  );
}
