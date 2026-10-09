"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Un testo su una riga, grande quanto basta a riempire in larghezza il blocco che lo contiene: per il nome del sito nel
 * piede. Si usa dentro il blocco, che gli dà il carattere di partenza e lo spazio (`<p className="…"><FitText
 * text={…} /></p>`), e che non deve allargarsi con lui (`min-w-0` in una griglia o in un flex). La larghezza di una riga
 * cresce col suo carattere, quindi basta una proporzione: il carattere di adesso, per la larghezza del blocco, diviso
 * quella della riga. Misura prima del primo disegno, così la pagina non cambia altezza dopo, e rimisura quando cambiano
 * il blocco o la riga, come all'arrivo del carattere del sito. Senza JavaScript il testo ha il carattere del blocco, e va
 * a capo se non ci sta
 */
export function FitText({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const line = ref.current;
    const box = line?.parentElement;
    if (!line || !box) return;
    function fit() {
      if (!line || !box) return;
      // Lo spazio dentro il blocco, senza il suo padding
      const { paddingLeft, paddingRight } = getComputedStyle(box);
      const room = box.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
      const size = Number.parseFloat(getComputedStyle(line).fontSize);
      const fitted = (size * room) / line.getBoundingClientRect().width;
      // Mezzo pixel di scarto: gli arrotondamenti del testo non lo fanno rimisurare all'infinito
      if (Math.abs(fitted - size) > 0.5) line.style.fontSize = `${fitted}px`;
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    observer.observe(line);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={ref} className="block w-max noscript:w-auto">
      {text}
    </span>
  );
}
