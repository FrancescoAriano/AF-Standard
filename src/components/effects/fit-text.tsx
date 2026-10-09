"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Dove sta l'inchiostro della riga, in pixel dal suo bordo sinistro. Le lettere hanno ai lati un margine loro (side
 * bearing), che a queste misure si vede come uno spazio: la «D» di Geist comincia otto centesimi dopo il suo bordo. I
 * margini della prima e dell'ultima lettera li misura un canvas col carattere della riga; dove sta l'ultima lo dice il
 * testo nella pagina, con la sua spaziatura
 */
function inkOf(line: HTMLElement, context: CanvasRenderingContext2D | null) {
  const node = line.firstChild;
  const characters = [...(node?.textContent ?? "")];
  const [first, last] = [characters[0], characters.at(-1)];
  if (!(node instanceof Text) || !context || !first || !last) return { left: 0, width: line.offsetWidth };
  const style = getComputedStyle(line);
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  // Le lettere come si vedono, anche quando le cambia il CSS
  const shown = (character: string) =>
    style.textTransform === "uppercase"
      ? character.toUpperCase()
      : style.textTransform === "lowercase"
        ? character.toLowerCase()
        : character;
  const range = document.createRange();
  range.setStart(node, node.length - last.length);
  range.setEnd(node, node.length);
  const left = -context.measureText(shown(first)).actualBoundingBoxLeft;
  const right =
    range.getBoundingClientRect().left -
    line.getBoundingClientRect().left +
    context.measureText(shown(last)).actualBoundingBoxRight;
  return { left, width: right - left };
}

/**
 * Un testo su una riga, grande quanto basta a riempire in larghezza il blocco che lo contiene: per il nome del sito nel
 * piede. Si usa dentro il blocco, che gli dà il carattere di partenza e lo spazio (`<p className="…"><FitText
 * text={…} /></p>`), e che non deve allargarsi con lui (`min-w-0` in una griglia o in un flex). Riempie il blocco con
 * l'inchiostro delle lettere, non con la loro scatola: la prima lettera comincia col blocco e l'ultima finisce col
 * blocco, come il testo sopra di lui (`inkOf`). La larghezza di una riga cresce col suo carattere, quindi basta una
 * proporzione: il carattere di adesso, per la larghezza del blocco, diviso quella dell'inchiostro. Misura prima del
 * primo disegno, così la pagina non cambia altezza dopo, e rimisura quando cambiano il blocco o la riga, come all'arrivo
 * del carattere del sito. Senza JavaScript il testo ha il carattere del blocco, e va a capo se non ci sta
 */
export function FitText({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const line = ref.current;
    const box = line?.parentElement;
    if (!line || !box) return;
    const context = document.createElement("canvas").getContext("2d");
    function fit() {
      if (!line || !box) return;
      // Lo spazio dentro il blocco, senza il suo padding
      const { paddingLeft, paddingRight } = getComputedStyle(box);
      const room = box.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
      const size = Number.parseFloat(getComputedStyle(line).fontSize);
      const ink = inkOf(line, context);
      // Il margine della prima lettera esce a sinistra, in `em`, così segue il carattere
      line.style.marginLeft = `${-ink.left / size}em`;
      const fitted = (size * room) / ink.width;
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
