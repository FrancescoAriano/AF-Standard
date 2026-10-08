import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { ScrollPath } from "@/components/effects/scroll-path";
import { StackedCards } from "@/components/effects/stacked-cards";
import { Reveal } from "@/components/reveal";

/**
 * 6 · Il metodo: i passi in schede che si impilano, d'accento e del colore del testo a turno, sopra una linea che si
 * disegna scorrendo. Sulle schede d'accento il punto del cursore ha il colore della pagina
 */
export function MethodSection({ method }: { method: PageNode["metodo"] }) {
  if (!method?.passi?.length) return null;
  return (
    <section className="grid gap-12 pt-24">
      {method.titolo && (
        <Reveal className="mx-auto w-full max-w-5xl px-6">
          <h2 className="text-2xl text-balance">{method.titolo}</h2>
        </Reveal>
      )}
      <ScrollPath>
        <StackedCards
          cards={method.passi.map(({ titolo, testo }, index) => (
            <div
              key={index}
              data-cursor-color={index % 2 ? undefined : "page"}
              className={`grid min-h-[50vh] content-between gap-12 p-8 text-background sm:p-12 ${index % 2 ? "bg-foreground" : "bg-accent"}`}
            >
              <p className="text-sm uppercase tracking-widest">{String(index + 1).padStart(2, "0")}</p>
              <div className="grid gap-4">
                <h3 className="text-4xl text-balance sm:text-6xl">{titolo}</h3>
                {testo && <p className="max-w-xl text-lg text-pretty">{testo}</p>}
              </div>
            </div>
          ))}
        />
      </ScrollPath>
    </section>
  );
}
