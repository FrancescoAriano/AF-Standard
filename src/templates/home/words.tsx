import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { TextParallax } from "@/components/effects/text-parallax";

/** Da dove parte ogni riga, così righe vicine non partono insieme: le misure della guida */
const STARTS = ["-left-[40%]", "-left-[25%]", "-left-[75%]"];

/** 8 · Le parole: righe grandi, ognuna con la sua immagine, che scorrono di lato in versi opposti */
export function WordsSection({ words }: { words: PageNode["parole"] }) {
  if (!words?.righe?.length) return null;
  return (
    <section className="grid gap-2 py-24 text-[15vw] leading-tight motion-reduce:px-6 noscript:px-6 sm:text-[7.5vw]">
      {words.righe.map(({ testo, immagine }, index) => (
        <TextParallax
          key={index}
          text={testo}
          image={immagine?.node.sourceUrl ?? null}
          reverse={index % 2 === 1}
          className={STARTS[index % STARTS.length]}
        />
      ))}
    </section>
  );
}
