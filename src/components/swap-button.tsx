import Link from "next/link";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<typeof Link>, "children" | "className"> & { children: string; className?: string };

/** I passaggi, con la curva della guida, fermi con «riduci movimento» */
const MOVE = "transition-all duration-500 ease-[cubic-bezier(0.33,1,0.68,1)] motion-reduce:transition-none";

/**
 * Un link col gesto dello scambio, dalla guida «Creative Buttons» di Olivier Larose: col mouse sopra o col focus della
 * tastiera il testo sale e sparisce, e da sotto arriva lo stesso testo su un'ellisse d'accento, che si allarga fino a
 * diventare la pillola. In CSS: col tocco resta fermo, con «riduci movimento» cambia senza moto. Sopra di lui il punto
 * del cursore resta, col colore della pagina, che sull'accento si vede. Il testo è una stringa, perché lo scambio lo
 * ripete; il lettore di schermo legge il primo
 */
export function SwapButton({ children, className = "", ...props }: Props) {
  return (
    <Link
      {...props}
      data-cursor-color="page"
      className={`group/swap relative isolate inline-flex overflow-hidden rounded-full border border-current px-8 py-4 text-sm uppercase tracking-widest ${className}`}
    >
      <span className={`group-hover/swap:-translate-y-[150%] group-focus-visible/swap:-translate-y-[150%] ${MOVE}`}>
        {children}
      </span>
      <span
        aria-hidden="true"
        className={`absolute inset-0 flex translate-y-[110%] items-center justify-center group-hover/swap:translate-y-0 group-focus-visible/swap:translate-y-0 ${MOVE}`}
      >
        <span
          className={`absolute h-full w-3/5 rounded-[50%] bg-accent group-hover/swap:w-full group-hover/swap:rounded-full group-focus-visible/swap:w-full group-focus-visible/swap:rounded-full ${MOVE}`}
        />
        <span className="relative text-background">{children}</span>
      </span>
    </Link>
  );
}
