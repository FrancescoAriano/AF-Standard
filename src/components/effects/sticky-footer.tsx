"use client";

import type { FocusEvent, ReactNode } from "react";

/**
 * Il focus della tastiera su un elemento del piede, che la pagina può coprire: il browser lo crede già sullo schermo,
 * perché il piede ci sta fermo, e non scorre. Scorre lui, fin dove il piede è scoperto: in fondo alla pagina, o per un
 * piede più alto dello schermo dove la sua cima arriva in cima, e poi fino all'elemento. Col mouse, che tocca solo ciò
 * che si vede, niente: la pagina si sposterebbe sotto la freccia fra la pressione e il rilascio
 */
function reveal(event: FocusEvent<HTMLDivElement>) {
  const target = event.target;
  // Dove il piede scorre con la pagina, il browser lo porta da sé sullo schermo
  if (!target.matches(":focus-visible") || getComputedStyle(event.currentTarget).position !== "sticky") return;
  const uncovered = document.documentElement.scrollHeight - Math.max(event.currentTarget.offsetHeight, innerHeight);
  if (scrollY >= uncovered) return;
  scrollTo({ top: uncovered, behavior: "instant" });
  target.scrollIntoView({ block: "nearest", behavior: "instant" });
}

/**
 * Un piede che si scopre da sotto la pagina, come se stesse fermo dietro di lei: la guida «Sticky Footer» di Olivier
 * Larose, in CSS. È `sticky` in cima e in fondo insieme: finché la pagina lo copre sta fermo in fondo allo schermo, e la
 * pagina scorrendo lo scopre; se è più alto dello schermo vince la cima, quindi sta fermo in cima, si scopre dall'alto e
 * poi scorre col resto. Vuole due cose da chi lo usa: stare in fondo al `<body>`, che è il riquadro dove si ferma, e la
 * pagina sopra di lui opaca e più in alto (`relative z-10` con lo sfondo), così lo copre, e dove non lo copre i clic
 * arrivano a lui. Si muove solo lo scroll, quindi vale anche con «riduci movimento» e senza JavaScript; il JavaScript
 * serve solo a scoprirlo quando ci arriva il focus della tastiera. `className` dice dove sta fermo, come `lg:sticky`
 * per un sito che lo vuole fermo solo da `lg`: altrove scorre con la pagina. Un effetto di scroll dentro di lui non vede
 * lo scroll mentre sta fermo: Motion misura la posizione con `offsetTop`, che è quella ferma
 */
export function StickyFooter({
  children,
  className = "sticky",
}: {
  children: ReactNode;
  /** Dove sta fermo, come `lg:sticky`: altrove scorre con la pagina, come un piede qualunque */
  className?: string;
}) {
  return (
    <div onFocus={reveal} className={`top-0 bottom-0 ${className}`}>
      {children}
    </div>
  );
}
