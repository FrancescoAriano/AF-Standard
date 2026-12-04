"use client";

import dynamic from "next/dynamic";
import { createElement, useEffect, useState } from "react";

// I componenti client coi pacchetti pesanti, Swiper e Zod, in file JavaScript loro: la rotta è una sola
// (`[[...uri]]`), e importati direttamente finirebbero nei file di ogni pagina, che li scaricherebbe tutti (45 KB
// compressi). Così li scarica solo la pagina che li rende. Il server li rende come gli altri, e nell'HTML mette il loro
// CSS e precarica il loro JavaScript. Senza `loading` non hanno un `Suspense` loro, che metterebbe il loro HTML in fondo
// al documento, da spostare con JavaScript: la pagina li aspetta per idratarsi, come quando stavano nei suoi file.
// ponytail: gli effetti della Home stanno nei file di ogni pagina (8 KB compressi); se crescono, passano da qui
export const Carousel = dynamic(() => import("./carousel").then((m) => m.Carousel));
export const Gallery = dynamic(() => import("./gallery").then((m) => m.Gallery));
export const FormFields = dynamic(() => import("./form/form-fields").then((m) => m.FormFields));

const Ruler = dynamic(() => import("./scroll-ruler").then((m) => m.ScrollRuler));

/** Dove c'è il righello: da `xl` e col mouse, le condizioni con cui `globals.css` nasconde la barra del browser */
const RULER = "(width >= 80rem) and (pointer: fine)";

/**
 * Il righello (`scroll-ruler.tsx`), che nasce solo nel browser e solo dove si vede: il server non lo rende, quindi
 * nell'HTML non c'è e i suoi file li scarica solo uno schermo da `xl` col mouse, mai un telefono
 */
export function ScrollRuler() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const query = matchMedia(RULER);
    const update = () => setShown(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return shown ? createElement(Ruler) : null;
}
