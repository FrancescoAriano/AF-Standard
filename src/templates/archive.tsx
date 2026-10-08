import type { ArchiveNode, TermNode } from "@/app/[locale]/[[...uri]]/query";
import { ItemGrid } from "@/components/item-grid";

import { cardProps } from "./props";

/** Il template di archivi e termini: il titolo e le schede dei contenuti. Filtri e «Mostra altri» arrivano in S3 */
export function ArchiveTemplate({ node }: { node: ArchiveNode | TermNode }) {
  const [title, cards] =
    node.__typename === "ContentType" ? [node.label, node.contentNodes.nodes] : [node.name, node.posts.nodes];
  return (
    <section className="mx-auto grid max-w-5xl gap-12 px-6 py-16">
      <h1 className="text-4xl text-balance">{title}</h1>
      <ItemGrid items={cards.map(cardProps)} />
    </section>
  );
}
