import type { ComponentProps } from "react";
import { getTranslations } from "next-intl/server";

import type { ArchiveNode, Term, TermNode } from "@/app/[locale]/[[...uri]]/query";
import { ImageTrail } from "@/components/effects/image-trail";
import { ItemList } from "@/components/item-list";
import { NavLinks } from "@/components/nav-links";
import { SplitText } from "@/components/split-text";

import { cardsProps } from "./props";

type Props = {
  uri: string;
  node: ArchiveNode | TermNode;
  /** Le categorie con dei contenuti nella lingua, per i filtri */
  categories: Term[];
  /** «Mostra altri», legato all'indirizzo dalla rotta */
  loadAction: ComponentProps<typeof ItemList>["loadAction"];
};

/**
 * Il template di archivi e termini: il titolo, dove il mouse lascia una scia con le immagini degli articoli elencati, i
 * filtri e le schede con «Mostra altri». I filtri sono link a pagine che esistono già, e stanno dove uno di loro è la
 * pagina aperta: il blog («Tutti») e le sue categorie, non i tag (D14)
 */
export async function ArchiveTemplate({ uri, node, categories, loadAction }: Props) {
  const t = await getTranslations("archive");
  const filters = [
    { label: t("all"), href: t("filters.post.href") },
    ...categories.map(({ name, uri }) => ({ label: name, href: uri })),
  ].map((filter) => ({ ...filter, current: filter.href === uri }));
  const { items, cursor } = cardsProps(node);

  return (
    <>
      <ImageTrail images={items.flatMap(({ image }) => (image ? [image] : []))}>
        <div className="mx-auto max-w-5xl px-6 py-24 sm:py-40">
          <SplitText
            text={node.__typename === "ContentType" ? node.label : node.name}
            className="text-4xl text-balance"
          />
        </div>
      </ImageTrail>
      <div className="mx-auto grid max-w-5xl gap-12 px-6 pb-16">
        {filters.some(({ current }) => current) && <NavLinks label={t("filters.post.label")} items={filters} />}
        {/* Un indirizzo nuovo è un elenco nuovo, anche se la navigazione riusa il componente */}
        <ItemList
          key={uri}
          items={items}
          cursor={cursor}
          loadAction={loadAction}
          labels={{ more: t("more"), error: t("error") }}
        />
      </div>
    </>
  );
}
