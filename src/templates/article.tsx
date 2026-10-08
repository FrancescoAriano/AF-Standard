import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";

import type { PostNode } from "@/app/[locale]/[[...uri]]/query";
import { Gallery } from "@/components/gallery";
import { ItemGrid } from "@/components/item-grid";
import { JsonLd } from "@/components/json-ld";
import { Reveal } from "@/components/reveal";
import { RichText } from "@/components/rich-text";
import { SplitText } from "@/components/split-text";
import { TermLinks } from "@/components/term-links";

import { cardProps, imageProps } from "./props";

/**
 * Il template Articolo: titolo e data, l'immagine in evidenza, il testo, la galleria, categorie e tag, i correlati, e
 * gli stessi titolo, data e immagine in `Article` per i motori di ricerca
 */
export async function ArticleTemplate({ post }: { post: PostNode }) {
  const [t, format] = await Promise.all([getTranslations("article"), getFormatter()]);
  // `dateGmt` è in UTC senza fuso; il giorno si scrive nell'ora di Roma, il fuso di next-intl
  const date = new Date(`${post.dateGmt}Z`);
  const image = imageProps(post.featuredImage);
  const related = post.articolo.correlati?.nodes ?? [];
  const gallery = post.articolo.galleria?.nodes ?? [];

  return (
    <article className="mx-auto grid max-w-5xl gap-12 px-6 py-16">
      <header className="grid gap-4">
        <SplitText text={post.title} className="max-w-3xl text-4xl text-balance" />
        <Reveal delay={0.2}>
          <time dateTime={date.toISOString()} className="text-sm uppercase tracking-widest">
            {format.dateTime(date, { dateStyle: "long" })}
          </time>
        </Reveal>
      </header>
      {image && (
        <div
          className="relative aspect-video bg-current/5"
          style={image.width && image.height ? { aspectRatio: `${image.width} / ${image.height}` } : undefined}
        >
          <Image src={image.src} alt={image.alt} fill preload sizes="(min-width: 64rem) 64rem, 100vw" className="object-cover" />
        </div>
      )}
      {post.articolo.testo && (
        <Reveal>
          <RichText html={post.articolo.testo} />
        </Reveal>
      )}
      {gallery.length > 0 && (
        <Reveal>
          <Gallery
            images={gallery.map(({ sourceUrl, altText }) => ({ src: sourceUrl, alt: altText }))}
            labels={{ previous: t("gallery.previous"), next: t("gallery.next") }}
          />
        </Reveal>
      )}
      <Reveal className="grid gap-2">
        <TermLinks
          label={t("categories")}
          terms={post.categories.nodes.map(({ name, uri }) => ({ name, href: uri }))}
        />
        <TermLinks label={t("tags")} terms={post.tags.nodes.map(({ name, uri }) => ({ name, href: uri }))} />
      </Reveal>
      {related.length > 0 && (
        <section className="grid gap-8 border-t border-current/10 pt-12">
          <h2 className="text-2xl">{t("related")}</h2>
          <ItemGrid items={related.map(cardProps)} heading="h3" />
        </section>
      )}
      <JsonLd
        data={{ "@type": "Article", headline: post.title, datePublished: date.toISOString(), image: image?.src }}
      />
    </article>
  );
}
