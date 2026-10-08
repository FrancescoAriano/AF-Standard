import type { PageNode } from "@/app/[locale]/[[...uri]]/query";

import { CollageSection } from "./home/collage";
import { HeroSection } from "./home/hero";
import { ManifestoSection } from "./home/manifesto";
import { MethodSection } from "./home/method";
import { NumbersSection } from "./home/numbers";
import { ServicesSection } from "./home/services";
import { VisionSection } from "./home/vision";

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
    </>
  );
}
