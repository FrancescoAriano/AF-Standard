import type { PageNode } from "@/app/[locale]/[[...uri]]/query";

import { BlogSection } from "./home/blog";
import { BrandSection } from "./home/brand";
import { ClientsSection } from "./home/clients";
import { CollageSection } from "./home/collage";
import { GallerySection } from "./home/gallery";
import { HeroSection } from "./home/hero";
import { InviteSection } from "./home/invite";
import { ManifestoSection } from "./home/manifesto";
import { MethodSection } from "./home/method";
import { NumbersSection } from "./home/numbers";
import { OfficeSection } from "./home/office";
import { ReviewsSection } from "./home/reviews";
import { ServicesSection } from "./home/services";
import { VisionSection } from "./home/vision";
import { WordsSection } from "./home/words";
import { WorkSection } from "./home/work";

/**
 * Il template Home: le sezioni del §3 del piano dall'alto, una per file in `home/`, che alternano sezioni calme e scene
 * di scroll. Una sezione senza contenuti non c'è
 */
export function HomeTemplate({ page }: { page: PageNode }) {
  return (
    <>
      <HeroSection page={page} />
      <CollageSection collage={page.collage} />
      <ManifestoSection manifesto={page.manifesto} />
      <NumbersSection numbers={page.numeri} />
      <ServicesSection services={page.servizi} />
      <MethodSection method={page.metodo} />
      <VisionSection vision={page.visione} />
      <WordsSection words={page.parole} />
      <WorkSection work={page.lavori} />
      <GallerySection gallery={page.galleria} />
      <BrandSection brand={page.marchio} />
      <ClientsSection clients={page.clienti} />
      <ReviewsSection reviews={page.recensioni} />
      <BlogSection blog={page.dalBlog} />
      <OfficeSection office={page.sede} />
      <InviteSection invite={page.invito} />
    </>
  );
}
