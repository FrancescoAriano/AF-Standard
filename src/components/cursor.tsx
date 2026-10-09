"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { dot, GROW } from "@/lib/pointer";

/** Il cerchio col testo è grande 80 px (`size-20`), il punto un ottavo: 10 px */
const SIZE = 80;
const DOT = 1 / 8;

/**
 * Agganciato a un elemento (`data-cursor="stick"`), come nella guida «Sticky Cursor» di Olivier Larose: il punto e
 * l'elemento vanno verso la freccia di un decimo della distanza dal centro, il punto resta agganciato finché la freccia
 * sta in un'area grande il triplo dell'elemento, e non su un altro link, e si allunga verso di lei. L'elemento ci va
 * con una molla elastica
 */
const PULL = 0.1;
const HOLD = 3;
const MAGNET = { type: "spring", stiffness: 350, damping: 5, mass: 0.5 } as const;

/**
 * I toni del punto, per nome: una sezione ne sceglie uno con `data-cursor-color`, e il punto lo prende quando la
 * freccia ci entra; senza, o con un nome che qui non c'è, è d'accento. Dove lo sfondo è d'accento il punto ha il
 * colore della pagina (`page`). Un sito con sezioni dei suoi colori aggiunge qui i loro toni
 */
const TONES: Partial<Record<string, string>> = { page: "bg-background text-accent" };

type Props = {
  /** Il testo del cerchio per ogni valore di `data-cursor`, come `{ open: "Apri" }` */
  labels: Partial<Record<string, string>>;
};

/**
 * Il cursore (D12): un punto d'accento che segue la freccia, che resta. Sopra un elemento con `data-cursor` cambia: se
 * il valore ha un testo in `labels` diventa un cerchio con quel testo; con `stick` si aggancia all'elemento col
 * magnete, e sopra di sé ripete ciò che l'elemento mostra, come un'icona, che altrimenti coprirebbe: una fusione dei
 * colori (`mix-blend-mode`) dal top layer non arriva al piede `sticky` in ogni browser. Con un valore vuoto sparisce,
 * come sopra un `FillButton`, che si riempie al suo posto. Il colore lo decide la sezione con `data-cursor-color`.
 * Mentre il velo si muove resta un punto. Si vede solo col puntatore fine e senza «riduci movimento», nel top layer
 * sopra tenda e dialog (`src/lib/top-layer.ts`); la sua posizione sta in `src/lib/pointer.ts`, che la tiene aggiornata
 * anche quando il punto non si vede
 */
export function Cursor({ labels }: Props) {
  const element = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  // Il valore di `data-cursor` sotto la freccia, il tono, e agganciato il lato più lungo dell'elemento
  const [target, setTarget] = useState<string | null>(null);
  const [tone, setTone] = useState<string | null>(null);
  const [stuck, setStuck] = useState<number | null>(null);
  const rotate = useMotionValue(0);
  const stretchX = useMotionValue(1);
  const stretchY = useMotionValue(1);

  useEffect(() => {
    const popover = element.current;
    popover?.showPopover();
    const html = document.documentElement;
    let shown = false;
    // L'elemento agganciato
    let hooked: HTMLElement | null = null;

    function release() {
      if (hooked) animate(hooked, { x: 0, y: 0 }, MAGNET);
      hooked = null;
      copy.current?.replaceChildren();
      setStuck(null);
      // Dritto, o il testo del cerchio («Apri») resterebbe girato verso l'ultimo elemento agganciato
      rotate.set(0);
      stretchX.set(1);
      stretchY.set(1);
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const under = event.target instanceof Element && html.dataset.transition === undefined ? event.target : null;
      const marked = under?.closest("[data-cursor]");
      const value = marked?.getAttribute("data-cursor") ?? null;
      let [x, y] = [event.clientX, event.clientY];

      // L'elemento sotto la freccia, o quello di prima finché la freccia sta nella sua area e non su un altro link
      let stick = value === "stick" && marked instanceof HTMLElement ? marked : null;
      if (!stick && hooked && under && !under.closest("a, button, [data-cursor]")) {
        const box = hooked.getBoundingClientRect();
        const [cx, cy] = [box.left + box.width / 2, box.top + box.height / 2];
        if (Math.abs(x - cx) < (box.width * HOLD) / 2 && Math.abs(y - cy) < (box.height * HOLD) / 2) stick = hooked;
      }
      if (stick) {
        if (hooked !== stick) {
          if (hooked) release();
          hooked = stick;
          // La copia di ciò che mostra, nel suo colore
          copy.current?.replaceChildren(...[...stick.childNodes].map((node) => node.cloneNode(true)));
          copy.current?.style.setProperty("color", getComputedStyle(stick).color);
        }
        // Dal centro dell'elemento dov'è adesso, già spostato dal magnete, come nella guida
        const box = stick.getBoundingClientRect();
        const [cx, cy] = [box.left + box.width / 2, box.top + box.height / 2];
        const [dx, dy] = [x - cx, y - cy];
        const far = Math.max(Math.abs(dx), Math.abs(dy));
        [x, y] = [cx + dx * PULL, cy + dy * PULL];
        rotate.set((Math.atan2(dy, dx) * 180) / Math.PI);
        stretchX.set(1 + 0.3 * Math.min(far / ((box.height * HOLD) / 2), 1));
        stretchY.set(1 - 0.2 * Math.min(far / ((box.width * HOLD) / 2), 1));
        if (!still) animate(stick, { x: dx * PULL, y: dy * PULL }, MAGNET);
        setStuck(Math.max(box.width, box.height));
      } else if (hooked) release();

      // Quando compare il punto parte dalla freccia; con «riduci movimento» la segue senza molla
      const method = shown && !still ? "set" : "jump";
      dot.x[method](x);
      dot.y[method](y);
      shown = true;
      setVisible(true);
      setTarget(stick ? "stick" : value);
      setTone(under?.closest("[data-cursor-color]")?.getAttribute("data-cursor-color") ?? null);
    }

    // La freccia esce dalla finestra
    function leave(event: PointerEvent) {
      if (event.relatedTarget) return;
      shown = false;
      setVisible(false);
    }

    addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", leave);
    // Il velo parte o finisce anche sotto la freccia ferma: il punto torna un punto d'accento
    const observer = new MutationObserver(() => {
      setTarget(null);
      setTone(null);
      release();
    });
    observer.observe(html, { attributeFilter: ["data-transition"] });
    return () => {
      removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", leave);
      observer.disconnect();
      release();
      popover?.hidePopover();
    };
  }, [rotate, stretchX, stretchY]);

  const label = target === null ? undefined : labels[target];
  const scale = stuck !== null ? stuck / SIZE : label ? 1 : target === null ? DOT : 0;
  const look = (tone && TONES[tone]) || "bg-accent text-background";

  return (
    <motion.div
      ref={element}
      popover="manual"
      data-top-layer
      aria-hidden="true"
      style={{ x: dot.x, y: dot.y }}
      className="pointer-events-none fixed inset-auto top-0 left-0 m-0 hidden overflow-visible border-0 bg-transparent p-0 pointer-fine:motion-safe:block"
    >
      {/* Girano e si allungano intorno al punto, che sta nel loro angolo in alto a sinistra */}
      <motion.div style={{ rotate }} className="origin-top-left">
        <motion.div style={{ scaleX: stretchX, scaleY: stretchY }} className="origin-top-left">
          <motion.div
            data-cursor-dot
            initial={false}
            // Cambia in scala, non in misura: il testo cresce col cerchio
            animate={{ scale, opacity: visible ? 1 : 0 }}
            transition={GROW}
            className={`flex size-20 -translate-1/2 items-center justify-center rounded-full text-xs font-medium uppercase transition-colors duration-300 ease-out-quint ${look}`}
          >
            {label}
          </motion.div>
        </motion.div>
      </motion.div>
      {/* Agganciato, ciò che l'elemento mostra, dritto e al centro del punto: compare mentre il punto cresce */}
      <motion.div
        ref={copy}
        data-cursor-copy
        initial={false}
        animate={{ opacity: visible && stuck !== null ? 1 : 0 }}
        transition={GROW}
        className="absolute top-0 left-0 flex -translate-1/2"
      />
    </motion.div>
  );
}
