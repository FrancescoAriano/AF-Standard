import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";

import { loadUris } from "@/app/load";
import { Breadcrumb } from "@/components/breadcrumb";
import { homePath, localeOf, uriOf } from "@/i18n/routing";
import { pageMetadata } from "@/lib/metadata";
import { ArchiveTemplate } from "@/templates/archive";
import { ArticleTemplate } from "@/templates/article";
import { ContactTemplate } from "@/templates/contact";
import { HomeTemplate } from "@/templates/home";
import { PageTemplate } from "@/templates/page";
import { metadataProps, trailProps } from "@/templates/props";

import { loadLayout } from "../load";
import { SiteHeader } from "../site-header";
import { loadMore } from "./actions";
import { loadPagina } from "./load";
import type { PaginaQuery, Term } from "./query";

/**
 * Tutta la pagina dipende dall'indirizzo, quindi il guscio comune della rotta è vuoto e Next, in sviluppo, avvisa che
 * una navigazione col solo guscio non è istantanea. Lo è col prefetch della pagina intera, che hanno i link del menu
 * (`nav-links.tsx`, provato da `instant.spec.ts`); gli altri aspettano la pagina statica sotto la tenda del velo. La
 * via dell'avviso, `params` dentro un `<Suspense>`, darebbe alla 404 lo stato 200. Il controllo che resta è
 * `ensureStatic` del layout, che `instant = false` non allenta
 */
export const instant = false;

/**
 * Gli indirizzi della lingua, home compresa, dalla stessa funzione della sitemap: quelli nuovi si generano alla prima
 * visita, e restano (D5)
 */
export async function generateStaticParams() {
  const [locale, uris] = await Promise.all([getLocale(), loadUris()]);
  const home = homePath(locale);
  return uris
    .filter((uri) => localeOf(uri) === locale)
    .map((uri) => ({ uri: uri.slice(home.length, -1).split("/").filter(Boolean) }));
}

/** L'indirizzo del CMS e la sua query: una richiesta sola, in cache, per `generateMetadata` e la pagina */
async function loadNode(params: PageProps<"/[locale]/[[...uri]]">["params"]) {
  const [locale, { uri: segments }] = await Promise.all([getLocale(), params]);
  const uri = uriOf(locale, segments);
  return { locale, uri, ...(await loadPagina(uri)) };
}

export async function generateMetadata({ params }: PageProps<"/[locale]/[[...uri]]">): Promise<Metadata> {
  const { uri, nodeByUri: node } = await loadNode(params);
  // Da qui, e non solo dalla pagina: così Next usa i metadati di `not-found.tsx`
  if (!node) notFound();
  return pageMetadata(metadataProps(uri, node));
}

/** Il template dal tipo del nodo e, per le pagine, dal loro template (D6) */
async function render(locale: Locale, uri: string, node: NonNullable<PaginaQuery["nodeByUri"]>, categories: Term[]) {
  switch (node.__typename) {
    case "Page":
      switch (node.template.templateName) {
        case "Home":
          return <HomeTemplate page={node} />;
        case "Contatti":
          return <ContactTemplate page={node} details={(await loadLayout(locale)).details} />;
        default:
          return <PageTemplate page={node} />;
      }
    case "Post":
      return <ArticleTemplate post={node} />;
    case "ContentType":
    case "Category":
    case "Tag":
      return (
        <ArchiveTemplate uri={uri} node={node} categories={categories} loadAction={loadMore.bind(null, uri)} />
      );
    // Un tipo che la query non conosce, se il CMS ne aggiunge
    default:
      notFound();
  }
}

/** Ogni indirizzo, home compresa: la testata con le traduzioni del nodo, il breadcrumb tranne in home, e il template */
export default async function Pagina({ params }: PageProps<"/[locale]/[[...uri]]">) {
  const { locale, uri, nodeByUri: node, genitore, categories } = await loadNode(params);
  if (!node) notFound();
  const [t, { generalSettings }] = await Promise.all([getTranslations("breadcrumb"), loadLayout(locale)]);
  const home = homePath(locale);

  return (
    <>
      {/* Un archivio non ha traduzioni: le altre lingue portano alla loro home */}
      <SiteHeader uri={uri} translations={"translations" in node ? node.translations : []} />
      {/*
        Ogni pagina ha il suo <main id="content">, anche quelle che Next tiene nascoste dopo una visita (Activity): la
        pagina aperta viene per prima, quindi «Salta al contenuto» arriva alla sua
      */}
      <main id="content" tabIndex={-1} className="flex-1 outline-none">
        {uri !== home && (
          <Breadcrumb
            label={t("label")}
            items={[{ name: t("home"), href: home }, ...trailProps(uri, node, genitore)]}
            url={generalSettings.url}
          />
        )}
        {await render(locale, uri, node, categories.nodes)}
      </main>
    </>
  );
}
