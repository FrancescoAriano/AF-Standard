import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { PerspectiveSections } from "@/components/effects/perspective-sections";
import { FadeImage } from "@/components/fade-image";

import { imageProps } from "../props";

/**
 * 7 · La visione: il testo su un fondo d'accento, che si allontana inclinandosi mentre l'immagine sale e lo copre. Sul
 * fondo d'accento il punto del cursore ha il colore della pagina; senza immagine resta il testo
 */
export function VisionSection({ vision }: { vision: PageNode["visione"] }) {
  if (!vision?.testo) return null;
  const image = imageProps(vision.immagine);
  const text = (
    <div data-cursor-color="page" className="flex h-full items-center bg-accent py-24 text-background">
      <div className="mx-auto grid w-full max-w-5xl gap-8 px-6">
        {vision.titolo && <h2 className="text-2xl text-balance">{vision.titolo}</h2>}
        <p className="text-3xl text-balance sm:text-5xl">{vision.testo}</p>
      </div>
    </div>
  );

  return (
    <section>
      {image ? (
        <PerspectiveSections
          first={text}
          second={
            <div className="relative h-full bg-background">
              <FadeImage src={image.src} alt={image.alt} fill sizes="100vw" className="object-cover" />
            </div>
          }
        />
      ) : (
        text
      )}
    </section>
  );
}
