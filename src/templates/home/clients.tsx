import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { ScrollVelocity } from "@/components/effects/scroll-velocity";

/** 12 · I clienti: righe di nomi che scorrono da sole, in versi opposti, e accelerano con lo scroll */
export function ClientsSection({ clients }: { clients: PageNode["clienti"] }) {
  if (!clients?.righe?.length) return null;
  return (
    <section className="grid gap-2 py-24 text-[12vw] leading-tight motion-reduce:px-6 noscript:px-6 sm:text-[8vw]">
      {clients.righe.map(({ testo }, index) => (
        <ScrollVelocity
          key={index}
          text={testo}
          reverse={index % 2 === 1}
          className={index % 2 ? "text-accent" : undefined}
        />
      ))}
    </section>
  );
}
