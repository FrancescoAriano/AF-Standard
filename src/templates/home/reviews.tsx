import { getTranslations } from "next-intl/server";

import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { Carousel } from "@/components/lazy";
import { Reveal } from "@/components/reveal";

/**
 * 13 · Le recensioni: una scheda per cliente in un carosello che si trascina, con le frecce e la barra di quanto si è
 * visto; la scheda che sporge a destra dice che ce ne sono altre
 */
export async function ReviewsSection({ reviews }: { reviews: PageNode["recensioni"] }) {
  if (!reviews?.elenco?.length) return null;
  const t = await getTranslations("home.reviews");
  return (
    <section className="mx-auto grid max-w-5xl gap-12 px-6 py-24">
      {reviews.titolo && (
        <Reveal>
          <h2 className="text-2xl text-balance">{reviews.titolo}</h2>
        </Reveal>
      )}
      <Carousel
        labels={{ previous: t("previous"), next: t("next") }}
        slide="mr-6 h-auto! w-[85%]! last:mr-0 sm:w-[45%]! lg:w-[38%]!"
        slides={reviews.elenco.map(({ testo, nome, ruolo }, index) => (
          <figure key={index} className="grid h-full content-between gap-12 bg-current/5 p-8">
            {/* Decorativo: Swiper dice già al lettore di schermo il posto della scheda («1 / 6») */}
            <p aria-hidden="true" className="text-sm uppercase tracking-widest">
              {String(index + 1).padStart(2, "0")}
            </p>
            <div className="grid gap-8">
              <blockquote className="text-xl text-pretty">{testo}</blockquote>
              <figcaption className="text-sm">
                <span className="block uppercase tracking-widest">{nome}</span>
                {ruolo}
              </figcaption>
            </div>
          </figure>
        ))}
      />
    </section>
  );
}
