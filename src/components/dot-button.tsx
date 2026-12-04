import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<typeof Link>, "children" | "className"> & { children: string; className?: string };

/** I passaggi, fermi con «riduci movimento» */
const MOVE = "transition duration-400 ease-out motion-reduce:transition-none";

/**
 * Un link col gesto del punto, dalla guida «Creative Buttons» di Olivier Larose: un pallino davanti al testo che, col
 * mouse sopra o col focus della tastiera, cresce e riempie la pillola del colore d'accento, mentre il testo si sposta
 * a sinistra e da destra entra una freccia. In CSS: col tocco resta fermo, con «riduci movimento» cambia senza moto.
 * Sopra di lui il punto del cursore resta, col colore della pagina, che sull'accento si vede. Il bottone del sito resta
 * `FillButton`: questo è per una sezione che vuole un gesto suo, come `SwapButton`
 */
export function DotButton({ children, className = "", ...props }: Props) {
  return (
    <Link
      {...props}
      data-cursor-color="page"
      className={`group/dot relative isolate inline-flex items-center gap-4 overflow-hidden rounded-full border border-current px-8 py-4 text-sm uppercase tracking-widest ${className}`}
    >
      <span
        aria-hidden="true"
        className={`size-2 shrink-0 rounded-full bg-current group-hover/dot:scale-[60] group-hover/dot:bg-accent group-focus-visible/dot:scale-[60] group-focus-visible/dot:bg-accent ${MOVE}`}
      />
      <span
        className={`relative group-hover/dot:-translate-x-6 group-hover/dot:text-background group-focus-visible/dot:-translate-x-6 group-focus-visible/dot:text-background ${MOVE}`}
      >
        {children}
      </span>
      <ArrowRight
        aria-hidden="true"
        className={`absolute left-full size-4 text-background group-hover/dot:-translate-x-12 group-focus-visible/dot:-translate-x-12 ${MOVE}`}
      />
    </Link>
  );
}
