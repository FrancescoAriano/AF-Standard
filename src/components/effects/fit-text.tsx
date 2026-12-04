"use client";

import { useLayoutEffect, useRef } from "react";

/** La misura a cui il canvas disegna le lettere, in pixel: i loro margini si leggono al centesimo di `em` */
const PROBE = 200;

/**
 * Dove comincia e dove finisce l'inchiostro di una lettera, in `em` dalla sua origine: la disegna il canvas, e lo
 * dicono i suoi pixel. `measureText` lo saprebbe dire (`actualBoundingBoxLeft`), ma WebKit risponde con la scatola
 * della lettera, quindi coi suoi margini. `null` per una lettera senza inchiostro, come lo spazio
 */
function glyphInk(context: CanvasRenderingContext2D, font: string, character: string) {
  // Una lettera di margine per parte, per l'inchiostro che esce dalla scatola, come nei corsivi. Cambiare la misura
  // svuota il canvas e ne azzera il carattere
  context.canvas.width = context.canvas.height = 3 * PROBE;
  context.font = font;
  context.textBaseline = "middle";
  context.fillText(character, PROBE, 1.5 * PROBE);
  const { data, width } = context.getImageData(0, 0, context.canvas.width, context.canvas.height);
  let [from, to] = [width, 0];
  // Il quarto byte di ogni pixel dice quanto è coperto: contano quelli coperti almeno per metà, così il bordo sbaglia
  // al più di mezzo pixel
  for (let alpha = 3; alpha < data.length; alpha += 4) {
    if (data[alpha] < 128) continue;
    const x = ((alpha - 3) / 4) % width;
    from = Math.min(from, x);
    to = Math.max(to, x + 1);
  }
  return to > from ? { left: (from - PROBE) / PROBE, right: (to - PROBE) / PROBE } : null;
}

/**
 * Dove sta l'inchiostro della riga, in pixel dal suo bordo sinistro. Le lettere hanno ai lati un margine loro (side
 * bearing), che a queste misure si vede come uno spazio: la «D» di Geist comincia otto centesimi dopo il suo bordo. I
 * margini della prima e dell'ultima lettera li misura il canvas col carattere della riga (`glyphInk`); dove sta
 * l'ultima lo dice il testo nella pagina, con la sua spaziatura
 */
function inkOf(line: HTMLElement, context: CanvasRenderingContext2D | null) {
  const node = line.firstChild;
  const characters = [...(node?.textContent ?? "")];
  const [first, last] = [characters[0], characters.at(-1)];
  if (!(node instanceof Text) || !context || !first || !last) return { left: 0, width: line.offsetWidth };
  const style = getComputedStyle(line);
  const size = Number.parseFloat(style.fontSize);
  const font = `${style.fontStyle} ${style.fontWeight} ${PROBE}px ${style.fontFamily}`;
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
  const box = range.getBoundingClientRect();
  const start = box.left - line.getBoundingClientRect().left;
  const left = (glyphInk(context, font, shown(first))?.left ?? 0) * size;
  const end = glyphInk(context, font, shown(last));
  const right = end ? start + end.right * size : start + box.width;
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
    // Il canvas lo rileggono `glyphInk`, a ogni misura
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    // Lo spazio dell'ultima misura, e il carattere che c'era prima dell'ultimo scritto per lui
    let last = { room: 0, before: 0 };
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
      if (room !== last.room) last = { room, before: 0 };
      // Un pixel di scarto nella larghezza, non nel carattere, che in un nome di 300 px ne vale quattro: gli
      // arrotondamenti del testo non lo fanno rimisurare all'infinito. Dove il testo si allarga a scatti di pixel,
      // come in Chromium su Linux, nessun carattere sta entro il pixel: tornare a quello di prima ne alternerebbe due a
      // ogni fotogramma, e con loro l'altezza della pagina, che il righello osserva
      const near = (other: number) => (Math.abs(fitted - other) * ink.width) / size <= 1;
      if (near(size) || near(last.before)) return;
      last.before = size;
      line.style.fontSize = `${fitted}px`;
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
