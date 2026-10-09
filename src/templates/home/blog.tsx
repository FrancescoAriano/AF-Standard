import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { ExpandGallery } from "@/components/effects/expand-gallery";
import { Reveal } from "@/components/reveal";

/** 13 · Dal blog: gli articoli scelti nel CMS, in una fila dove quello sotto il mouse si allarga */
export function BlogSection({ blog }: { blog: PageNode["dalBlog"] }) {
  if (!blog?.articoli?.nodes.length) return null;
  return (
    <section className="mx-auto grid max-w-5xl gap-12 px-6 py-24">
      {blog.titolo && (
        <Reveal>
          <h2 className="text-2xl text-balance">{blog.titolo}</h2>
        </Reveal>
      )}
      <ExpandGallery
        items={blog.articoli.nodes.map(({ uri, title, featuredImage }) => ({
          title,
          href: uri,
          image: featuredImage?.node.sourceUrl ?? null,
        }))}
      />
    </section>
  );
}
