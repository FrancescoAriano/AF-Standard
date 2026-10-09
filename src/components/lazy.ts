"use client";

import dynamic from "next/dynamic";

// I componenti client coi pacchetti pesanti, Swiper e Zod, in file JavaScript loro: la rotta è una sola
// (`[[...uri]]`), e importati direttamente finirebbero nei file di ogni pagina, che li scaricherebbe tutti (45 KB
// compressi). Così li scarica solo la pagina che li rende. Il server li rende come gli altri, e nell'HTML mette il loro
// CSS e precarica il loro JavaScript. Senza `loading` non hanno un `Suspense` loro, che metterebbe il loro HTML in fondo
// al documento, da spostare con JavaScript: la pagina li aspetta per idratarsi, come quando stavano nei suoi file.
// ponytail: gli effetti della Home stanno nei file di ogni pagina (8 KB compressi); se crescono, passano da qui
export const Gallery = dynamic(() => import("./gallery").then((m) => m.Gallery));
export const FormFields = dynamic(() => import("./form/form-fields").then((m) => m.FormFields));
