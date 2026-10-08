import { afterEach, describe, expect, it, vi } from "vitest";

import { pick, romeDay, today, untilMidnight } from "@/lib/schedule";

// Fuori da Next `"use cache"` non c'è: qui si legge solo la durata che `today()` chiede
const cacheLife = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ cacheLife }));

afterEach(() => {
  vi.useRealTimers();
  cacheLife.mockClear();
});

const at = (iso: string) => new Date(iso);
const item = (inizio: string | null, fine: string | null, name = "") => ({ inizio, fine, name });

describe("il giorno di Roma (D13)", () => {
  it("cambia alla mezzanotte di Roma, con l'ora legale e senza", () => {
    expect(romeDay(at("2026-10-08T21:59:59Z"))).toBe("2026-10-08");
    expect(romeDay(at("2026-10-08T22:00:00Z"))).toBe("2026-10-09");
    expect(romeDay(at("2026-01-15T22:59:59Z"))).toBe("2026-01-15");
    expect(romeDay(at("2026-01-15T23:00:00Z"))).toBe("2026-01-16");
  });

  it("dice quanti secondi mancano alla prossima mezzanotte, anche nelle notti del cambio d'ora", () => {
    expect(untilMidnight(at("2026-10-08T10:00:00Z"))).toBe(12 * 3600);
    expect(untilMidnight(at("2026-10-08T22:00:00Z"))).toBe(24 * 3600);
    expect(untilMidnight(at("2026-01-15T22:59:59.500Z"))).toBe(1);
    // Il 25 ottobre alle 2:30 di Roma, prima che l'ora torni indietro: la giornata ha 25 ore
    expect(untilMidnight(at("2026-10-25T00:30:00Z"))).toBe(22.5 * 3600);
    // Il 29 marzo all'1:30 di Roma, prima che l'ora vada avanti: la giornata ha 23 ore
    expect(untilMidnight(at("2026-03-29T00:30:00Z"))).toBe(21.5 * 3600);
  });
});

describe("l'elemento del giorno (D13)", () => {
  it("vale dall'inizio alla fine, compresi, e senza date sempre", () => {
    const [from, until, always] = [item("2026-10-08", null), item(null, "2026-10-08"), item(null, null)];
    expect(pick([from], "2026-10-07")).toBeNull();
    expect(pick([from], "2026-10-08")).toBe(from);
    expect(pick([until], "2026-10-08")).toBe(until);
    expect(pick([until], "2026-10-09")).toBeNull();
    expect(pick([always], "1999-01-01")).toBe(always);
    expect(pick([], "2026-10-08")).toBeNull();
  });

  it("è il più recente fra quelli attivi, cioè quello con l'inizio più recente; a pari inizio il primo", () => {
    const old = item(null, null, "senza inizio");
    const recent = item("2026-10-01", "2026-10-31", "recente");
    const future = item("2026-10-20", null, "futuro");
    const twin = item("2026-10-01", null, "gemello");
    expect(pick([old, recent, future, twin], "2026-10-08")?.name).toBe("recente");
    expect(pick([old, future], "2026-10-08")?.name).toBe("senza inizio");
    expect(pick([old, recent, future], "2026-10-25")?.name).toBe("futuro");
  });

  it("si sceglie con la data di oggi, e resta in cache fino alla mezzanotte di Roma", async () => {
    vi.useFakeTimers({ now: at("2026-12-31T20:00:00Z") });
    const items = [item("2026-12-01", "2026-12-31", "dicembre"), item("2027-01-01", null, "gennaio")];
    expect((await today(items))?.name).toBe("dicembre");
    expect(cacheLife).toHaveBeenLastCalledWith({ revalidate: 3 * 3600 });

    vi.setSystemTime(at("2026-12-31T23:00:00Z"));
    expect((await today(items))?.name).toBe("gennaio");
    expect(cacheLife).toHaveBeenLastCalledWith({ revalidate: 24 * 3600 });
  });
});
