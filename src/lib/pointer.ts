import { springValue } from "motion";

/** La molla con cui il punto insegue la freccia */
const SPRING = { stiffness: 600, damping: 40, mass: 0.5 };

/**
 * Lo stato che le interazioni condividono (D12): dove sta il punto del cursore, nelle coordinate della finestra. Lo
 * muove `Cursor`, che insegue la freccia con la molla o si aggancia a un elemento, anche quando il punto non si vede
 * (con «riduci movimento» senza molla); lo legge chi parte da lì, come `FillButton`, che si riempie da quel punto
 */
export const dot = { x: springValue<number>(0, SPRING), y: springValue<number>(0, SPRING) };

/** Come il punto cambia forma e il bottone si colora: 0,3 s con `ease-out-quint` di `globals.css` (D12) */
export const GROW = { duration: 0.3, ease: [0.22, 1, 0.36, 1] } as const;
