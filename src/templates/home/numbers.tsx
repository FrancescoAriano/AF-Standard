import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { CountUp } from "@/components/effects/count-up";
import { MaskLines } from "@/components/mask-lines";
import { Reveal } from "@/components/reveal";

/** 4 · I numeri: ognuno sale da sotto la sua maschera, uno dopo l'altro, e conta da zero */
export function NumbersSection({ numbers }: { numbers: PageNode["numeri"] }) {
  if (!numbers?.elenco?.length) return null;
  return (
    <section className="mx-auto grid max-w-5xl gap-12 px-6 py-24">
      {numbers.titolo && (
        <Reveal>
          <h2 className="text-2xl text-balance">{numbers.titolo}</h2>
        </Reveal>
      )}
      <MaskLines
        className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4"
        lines={numbers.elenco.map(({ valore, etichetta }, index) => (
          <p key={index} className="grid gap-2 border-t border-current/15 pt-4">
            <span className="text-6xl">
              <CountUp value={valore} />
            </span>
            {etichetta && <span className="text-sm text-pretty uppercase tracking-widest">{etichetta}</span>}
          </p>
        ))}
      />
    </section>
  );
}
