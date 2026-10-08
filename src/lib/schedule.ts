import { cacheLife } from "next/cache";

// Popup e marquee del giorno (D13): li sceglie il server, in una funzione in cache che scade alla mezzanotte di Roma.
// Un `new Date()` fuori da una funzione in cache fermerebbe il prerender (D5)

/** Le date di un popup o di un marquee: giorni `AAAA-MM-GG`, compresi; senza inizio da subito, senza fine per sempre */
export type Schedule = { inizio: string | null; fine: string | null };

const ROME = "Europe/Rome";
/** Il formato svedese è `AAAA-MM-GG`, quello delle date del CMS: due giorni così si confrontano come testo */
const days = new Intl.DateTimeFormat("sv-SE", { timeZone: ROME });
const hours = new Intl.DateTimeFormat("en-GB", { timeZone: ROME, hour: "numeric", hourCycle: "h23" });

/** Il giorno di Roma di un istante */
export function romeDay(date: Date): string {
  return days.format(date);
}

/** I secondi da un istante alla mezzanotte di Roma che viene */
export function untilMidnight(now: Date): number {
  const [year, month, day] = romeDay(now).split("-").map(Number);
  // L'ora legale cambia di notte: a mezzogiorno Roma ha già, da UTC, la distanza in ore che avrà a mezzanotte
  const offset = Number(hours.format(Date.UTC(year, month - 1, day, 12))) - 12;
  return Math.ceil((Date.UTC(year, month - 1, day + 1, -offset) - now.getTime()) / 1000);
}

/**
 * Fra gli elementi attivi nel giorno, quello con l'inizio più recente: a pari inizio il primo, e senza inizio è il più
 * vecchio
 */
export function pick<T extends Schedule>(items: T[], day: string): T | null {
  let best: T | null = null;
  for (const item of items) {
    const { inizio, fine } = item;
    if ((inizio && inizio > day) || (fine && fine < day)) continue;
    if (!best || (inizio ?? "") > (best.inizio ?? "")) best = item;
  }
  return best;
}

/**
 * L'elemento del giorno, in cache fino alla mezzanotte di Roma: le pagine che lo mostrano scadono allora con lui. Il
 * tetto: il primo visitatore dopo mezzanotte vede ancora quello di ieri, mentre la pagina si rigenera
 */
export async function today<T extends Schedule>(items: T[]): Promise<T | null> {
  "use cache";
  const now = new Date();
  cacheLife({ revalidate: untilMidnight(now) });
  return pick(items, romeDay(now));
}
