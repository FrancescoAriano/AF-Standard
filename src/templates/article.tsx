import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";

import type { PostNode } from "@/app/[locale]/[[...uri]]/query";
import { ItemGrid } from "@/components/item-grid";
import { JsonLd } from "@/components/json-ld";
import { RichText } from "@/components/rich-text";
import { TermLinks } from "@/components/term-links";

import { cardProps, imageProps } from "./props";

/**
 * Il template Articolo: titolo e data, l'immagine in evidenza, il testo, categorie e tag, i correlati, e gli stessi
 * titolo, data e immagine in `Article` per i motori di ricerca
 */
export async function ArticleTemplate({ post }: { post: PostNode }) {
  const [t, format] = await Promise.all([getTranslations("article"), getFormatter()]);
  // `dateGmt` è in UTC senza fuso; il giorno si scrive nell'ora di Roma, il fuso di next-intl
  const date = new Date(`${post.dateGmt}Z`);
  const image = imageProps(post.featuredImage);
  const related = post.articolo.correlati?.nodes ?? [];

  return (
    <article className="mx-auto grid max-w-5xl gap-12 px-6 py-16">
      <header className="grid gap-4">
        <h1 className="max-w-3xl text-4xl text-balance">{post.title}</h1>
        <time dateTime={date.toISOString()} className="text-sm uppercase tracking-widest">
          {format.dateTime(date, { dateStyle: "long" })}
        </time>
      </header>
      {image && (
        <div
          className="relative aspect-video bg-current/5"
          style={image.width && image.height ? { aspectRatio: `${image.width} / ${image.height}` } : undefined}
        >
          <Image src={image.src} alt={image.alt} fill preload sizes="(min-width: 64rem) 64rem, 100vw" className="object-cover" />
        </div>
      )}
      {post.articolo.testo && <RichText html={post.articolo.testo} />}
      <div className="grid gap-2">
        <TermLinks label={t("categories")} terms={post.categories.nodes.map(({ name, uri }) => ({ name, href: uri }))} />
        <TermLinks label={t("tags")} terms={post.tags.nodes.map(({ name, uri }) => ({ name, href: uri }))} />
      </div>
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
