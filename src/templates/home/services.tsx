import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { HoverGallery } from "@/components/effects/hover-gallery";
import { Reveal } from "@/components/reveal";

import { linkProps } from "../props";

/** 5 · I servizi, una riga ciascuno, con l'immagine che segue il mouse */
export function ServicesSection({ services }: { services: PageNode["servizi"] }) {
  if (!services?.elenco?.length) return null;
  return (
    <section className="mx-auto grid max-w-5xl gap-12 px-6 py-24">
      {services.titolo && (
        <Reveal>
          <h2 className="text-2xl text-balance">{services.titolo}</h2>
        </Reveal>
      )}
      <HoverGallery
        items={services.elenco.map(({ titolo, testo, immagine, link }) => ({
          title: titolo,
          text: testo,
          image: immagine?.node.sourceUrl ?? null,
          link: linkProps(link),
        }))}
      />
    </section>
  );
}
