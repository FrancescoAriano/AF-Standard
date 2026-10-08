import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { ScrollText } from "@/components/effects/scroll-text";

/** 3 · Il manifesto, una frase grande che si accende scorrendo */
export function ManifestoSection({ manifesto }: { manifesto: PageNode["manifesto"] }) {
  if (!manifesto?.testo) return null;
  return (
    <section className="mx-auto max-w-5xl px-6 py-32">
      <ScrollText text={manifesto.testo} className="text-3xl text-balance sm:text-5xl" />
    </section>
  );
}
