import { getTranslations } from "next-intl/server";

import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { HorizontalScroll } from "@/components/effects/horizontal-scroll";
import { FadeImage } from "@/components/fade-image";

import { imageProps } from "../props";

/**
 * 9 · I lavori: il titolo e una scheda per lavoro, in una striscia che scorre di lato mentre la pagina scende; a chi si
 * ferma a metà, l'invito a continuare (`ScrollHint`)
 */
export async function WorkSection({ work }: { work: PageNode["lavori"] }) {
  if (!work?.elenco?.length) return null;
  const t = await getTranslations("home");
  return (
    <section className="py-24">
      <HorizontalScroll label={work.titolo} hint={t("keepScrolling")} className="items-center gap-12 px-6 sm:gap-16">
        {work.titolo && <h2 className="w-[70vw] text-4xl text-balance sm:w-[30vw] sm:text-6xl">{work.titolo}</h2>}
        {work.elenco.map(({ titolo, testo, immagine }, index) => {
          const image = imageProps(immagine);
          return (
            // Le schede non cambiano: la posizione è la loro identità
            <div key={index} className="grid w-[min(80vw,60vh)] gap-4">
              <div className="relative aspect-4/3 bg-current/5">
                {image && (
                  <FadeImage
                    src={image.src}
                    alt={image.alt}
                    fill
                    sizes="(min-width: 40rem) 60vh, 80vw"
                    className="object-cover"
                  />
                )}
              </div>
              <p className="text-sm uppercase tracking-widest">{String(index + 1).padStart(2, "0")}</p>
              <h3 className="text-2xl text-balance">{titolo}</h3>
              {testo && <p className="text-pretty">{testo}</p>}
            </div>
          );
        })}
      </HorizontalScroll>
    </section>
  );
}
