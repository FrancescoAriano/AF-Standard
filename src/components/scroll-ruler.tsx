"use client";

import { useLenis } from "lenis/react";
import { animate, type MotionValue, useMotionValue, useReducedMotion, useScroll } from "motion/react";
import { usePathname } from "next/navigation";
import { type PointerEvent, useEffect, useMemo, useRef, useState } from "react";

/**
 * Ogni quanti centesimi della pagina il nastro ha un numero, il primo che li tiene ad almeno `SPACE` pixel l'uno
 * dall'altro: in una pagina lunga ogni centesimo, in una corta ogni dieci. Fra due numeri, quattro tacche corte
 */
const STEPS = [1, 2, 5, 10, 20, 25, 50];
const SPACE = 120;
const DIGITS = [..."0123456789"];
/** Il nome di una sezione non sta sopra un altro più vicino di così, in pixel */
const GAP = 192;
/** Le tacche della panoramica, alta quanto lo schermo: una ogni centesimo, lunga e col numero ogni cinque */
const OVERVIEW = Array.from({ length: 101 }, (_, at) => ({ at, long: at % 5 === 0 }));
/** Dove c'è il righello: da `xl` e col mouse, le condizioni con cui `globals.css` nasconde la barra del browser */
const MEDIA = "(width >= 80rem) and (pointer: fine)";
/** La larghezza del nastro (`w-14`), e dal bordo destro dello schermo a dove finiscono i titoli in riga, in pixel */
const TAPE = 56;
const RIGHT = 72;
/**
 * I titoli, in pixel: grande quello della sezione aperta, largo al più `WIDEST`, che con `RIGHT` sta nei 28rem del
 * loro riquadro; piccoli quelli nelle file e nella panoramica, a righe di `LINE`; in verticale sul nastro, lunghi al
 * più quanto lo spazio fra due titoli
 */
const SIZE = 30;
const SMALL = 14 / SIZE;
const UPRIGHT = 13 / SIZE;
const WIDEST = 352;
const LINE = 20;
/** Quante sezioni lette sopra il titolo aperto, e quante da leggere in fondo */
const AROUND = 2;
/**
 * Il passaggio di un titolo, in pixel di scroll: dalla fila in fondo al nastro quando la sua tacca entra dal basso, e
 * dal nastro al posto in alto quando passa `READING` dello schermo. Ogni lettera vola per `FLIGHT` del passaggio, una
 * dopo l'altra, prima quella in cima al nastro
 */
const PASSAGE = 200;
const READING = 0.35;
const FLIGHT = 0.5;
/** Fermi a metà del passaggio di un titolo verso l'alto, dopo tanto la pagina va al capo più vicino, in millisecondi */
const SETTLE = 500;

type Mark = { label: string; top: number };
/** Una lettera di un titolo: il suo centro nella riga, e ciò che le è stato scritto l'ultima volta */
type Glyph = { element: HTMLElement; x: number; y: number; transform: string; opacity: string; events: string };
type Row = { width: number; height: number; glyphs: Glyph[] };
/** Dove sta il centro di una lettera sullo schermo, girata, in scala e quanto si vede */
type Pose = { x: number; y: number; rotate: number; scale: number; opacity: number };

/** Le tacche del nastro di una pagina alta `height` pixel, in centesimi: lunghe e col numero, o corte */
function ticksOf(height: number) {
  const step = STEPS.find((candidate) => (candidate * height) / 100 >= SPACE) ?? 100;
  return Array.from({ length: (100 / step) * 5 + 1 }, (_, index) => ({ at: (index * step) / 5, long: index % 5 === 0 }));
}

/** Dove sta un elemento nella pagina, senza i suoi spostamenti (`transform`) e fuori dalle scene ferme (`sticky`) */
function pageTop(element: HTMLElement) {
  let top = 0;
  for (let node: Element | null = element; node instanceof HTMLElement; node = node.offsetParent) top += node.offsetTop;
  return top;
}

function still() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Da una posa all'altra in linea retta */
function blend(from: Pose, to: Pose, amount: number): Pose {
  return {
    x: mix(from.x, to.x, amount),
    y: mix(from.y, to.y, amount),
    rotate: mix(from.rotate, to.rotate, amount),
    scale: mix(from.scale, to.scale, amount),
    opacity: mix(from.opacity, to.opacity, amount),
  };
}

/** In volo: in orizzontale la lettera rallenta e in verticale accelera, quindi va lungo una curva */
function fly(from: Pose, to: Pose, amount: number): Pose {
  return { ...blend(from, to, amount), x: mix(from.x, to.x, 1 - (1 - amount) ** 2), y: mix(from.y, to.y, amount ** 2) };
}

/**
 * Lo scroll da cui il titolo di una sezione passa dal nastro al posto in alto: quando la sua tacca ha passato `READING`
 * dello schermo, o prima, se la pagina finisce prima che il passaggio si compia
 */
function opening(top: number, room: number) {
  return Math.min(top - innerHeight * READING, room - PASSAGE);
}

function write(glyph: Glyph, pose: Pose, clickable: boolean) {
  const transform = `translate(${(pose.x - glyph.x).toFixed(1)}px, ${(pose.y - glyph.y).toFixed(1)}px) rotate(${pose.rotate.toFixed(1)}deg) scale(${pose.scale.toFixed(3)})`;
  if (transform !== glyph.transform) {
    glyph.element.style.transform = transform;
    glyph.transform = transform;
  }
  const opacity = pose.opacity.toFixed(2);
  if (opacity !== glyph.opacity) {
    glyph.element.style.opacity = opacity;
    glyph.opacity = opacity;
  }
  // Si clicca la lettera che si vede
  const events = clickable && pose.opacity > 0 ? "auto" : "none";
  if (events !== glyph.events) {
    glyph.element.style.pointerEvents = events;
    glyph.events = events;
  }
}

/**
 * Il righello al posto della barra di scorrimento, come quello di getartcraft.com: da `xl`, col mouse e con JavaScript
 * (`globals.css` nasconde la barra alle stesse condizioni). Niente fondo: tacche e testi si invertono su ciò che sta
 * sotto (`mix-blend-difference`), neri sul chiaro e bianchi sullo scuro.
 *
 * - Il nastro, alto quanto la pagina, si sposta con lei: una tacca ogni centesimo della pagina, lunga e col numero ogni
 *   cinque. L'indicatore d'accento, fisso, sta sullo schermo alto quanto la pagina è letta, quindi sulla tacca della
 *   sua percentuale, scritta su un'etichetta piena. Un clic porta lì la pagina, e trascinando la si scorre.
 * - Il titolo di ogni sezione (gli `h2` di `<main>`) è fatto di lettere che lo scroll sposta, una dopo l'altra e lungo
 *   una curva, fra quattro posti: in piccolo nella fila in fondo, delle sezioni da leggere; in verticale sul nastro,
 *   accanto alla sua tacca, quando la tacca entra nello schermo; in grande in alto a destra, quando passa un terzo
 *   dello schermo; in piccolo sopra di lui, fra le lette, quando lo raggiunge il titolo dopo. Fermi a metà di un
 *   passaggio verso l'alto, la pagina va al capo più vicino. Finite le sezioni, i titoli spariscono. Un clic su un
 *   titolo porta la pagina dove lui è aperto in alto.
 * - Col mouse sopra, il nastro diventa una panoramica alta quanto lo schermo: le tacche della pagina intera e la linea
 *   della freccia, che dice dove porta il clic; le lettere dei titoli volano accanto, dove stanno le loro sezioni, e la
 *   panoramica resta finché il mouse sta sulla loro fascia, larga fino al titolo più lungo, da un titolo all'altro.
 *
 * È decorativo per i lettori di schermo, che scorrono come sempre e leggono i titoli nella pagina; con «riduci
 * movimento» i titoli cambiano posto interi, senza volare, la pagina non scatta e non scorre da sé
 */
export function ScrollRuler() {
  // Il righello nasce nel browser, dove si vede: niente HTML del server, e niente da idratare in un telefono
  const [shown, setShown] = useState(false);
  // Ciò che lo scroll e il mouse muovono, scritto direttamente: una variabile sul contenitore la erediterebbero tutte le
  // tacche, e il browser le ricalcolerebbe a ogni fotogramma
  const tape = useRef<HTMLDivElement>(null);
  const titles = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLDivElement>(null);
  const pointer = useRef<HTMLSpanElement>(null);
  const [marks, setMarks] = useState<Mark[]>([]);
  // L'altezza della pagina, che sceglie il passo del nastro (prima di misurarla, ogni cinque centesimi), e dove finisce
  // il suo `<main>`
  const [height, setHeight] = useState(SPACE * 20);
  const [end, setEnd] = useState(Infinity);
  const [hovering, setHovering] = useState(false);
  // Quanto i titoli stanno nella panoramica, da 0 a 1: va col tempo, non con lo scroll
  const overview = useMotionValue(0);
  const reduced = useReducedMotion();
  const pathname = usePathname();
  const lenis = useLenis();
  const { scrollY } = useScroll();

  useEffect(() => {
    const query = matchMedia(MEDIA);
    const update = () => setShown(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // I titoli della pagina aperta, rimisurati quando la pagina cambia indirizzo o altezza
  useEffect(() => {
    if (!shown) return;
    function measure() {
      const headings = [...document.querySelectorAll<HTMLElement>("main h2")].filter((heading) => heading.checkVisibility());
      const found = headings.map((heading) => ({ label: heading.textContent ?? "", top: pageTop(heading) }));
      // Nell'ordine della pagina, senza quelli troppo vicini al precedente
      const kept: Mark[] = [];
      for (const mark of found.toSorted((a, b) => a.top - b.top)) {
        const previous = kept.at(-1);
        if (!previous || mark.top - previous.top >= GAP) kept.push(mark);
      }
      setMarks(kept);
      setHeight(document.body.offsetHeight);
      const main = [...document.querySelectorAll<HTMLElement>("main")].find((element) => element.checkVisibility());
      setEnd(main ? pageTop(main) + main.offsetHeight : Infinity);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [shown, pathname]);

  // Lo scroll e la panoramica spostano nastro, indicatore e lettere, senza ridisegnare. La percentuale la segue
  // `Percent`, che ridisegna solo sé stesso
  useEffect(() => {
    const layer = titles.current;
    if (!shown || !layer) return;
    let rows: Row[] = [];
    // Le misure, prese qui e non a ogni fotogramma, dove una lettura dopo una scrittura farebbe ricalcolare al browser
    // la pagina intera: l'altezza della pagina, la larghezza dei titoli, e dove stanno il titolo aperto e la fila in
    // fondo, dal loro padding
    let page = 0;
    let width = 0;
    let top = 0;
    let bottom = 0;

    // Le lettere nella loro riga, rimisurate quando cambiano, come all'arrivo del carattere del sito, e la pagina
    function measure() {
      if (!layer) return;
      page = document.documentElement.scrollHeight;
      width = layer.clientWidth;
      const style = getComputedStyle(layer);
      top = Number.parseFloat(style.paddingTop);
      bottom = Number.parseFloat(style.paddingBottom);
      rows = [...layer.querySelectorAll<HTMLElement>("[data-ruler-title]")].map((row) => ({
        width: row.offsetWidth,
        height: row.offsetHeight,
        glyphs: [...row.querySelectorAll<HTMLElement>("span")].map((element) => ({
          element,
          x: element.offsetLeft + element.offsetWidth / 2,
          y: element.offsetTop + element.offsetHeight / 2,
          transform: "",
          opacity: "",
          events: "",
        })),
      }));
      // La fascia arriva fino al titolo più lungo nella panoramica
      const widest = Math.max(0, ...rows.map((row) => row.width));
      band.current?.style.setProperty("width", `${RIGHT + widest * SMALL}px`);
      draw();
    }

    function draw() {
      if (!layer) return;
      const y = scrollY.get();
      const room = page - innerHeight;
      tape.current?.style.setProperty("transform", `translate3d(0, ${-y}px, 0)`);
      indicator.current?.style.setProperty("translate", `0 ${room > 0 ? (y / room) * 100 : 0}dvh`);
      // Finite le sezioni, i titoli lasciano il posto all'invito e al piede, tranne nella panoramica
      const ended = y + innerHeight * READING > end;
      layer.toggleAttribute("data-ended", ended);

      // Con «riduci movimento» un titolo passa intero, a metà del passaggio
      const settled = (amount: number) => (reduced ? Math.round(amount) : amount);
      const passes = marks.map((mark) => ({
        entered: settled(clamp((innerHeight - (mark.top - y)) / PASSAGE)),
        opened: settled(clamp((y - opening(mark.top, room)) / PASSAGE)),
      }));
      // Quanti titoli hanno lasciato la fila in fondo, e quale è aperto, con la parte di quelli in passaggio
      const left = passes.reduce((sum, { entered }) => sum + entered, 0);
      const open = passes.reduce((sum, { opened }) => sum + opened, 0) - 1;
      // Il titolo aperto scende con le lette sopra di lui, fino a `AROUND`
      const openTop = top + Math.min(Math.max(open, 0), AROUND) * LINE;
      const hovered = overview.get();

      rows.forEach((row, index) => {
        const mark = marks[index];
        const pass = passes[index];
        if (!mark || !pass) return;
        const small = row.height * SMALL;
        // Il posto nella fila in fondo, dalla prima da leggere, e fra le lette, dall'ultima
        const queued = index - left;
        const read = Math.max(open - index - 1, 0);
        const queueTop = innerHeight - bottom - small - (AROUND - 1 - queued) * LINE;
        const readTop = openTop - (read + 1) * LINE;
        // Il titolo aperto lascia il posto entro la prima metà del passaggio del prossimo, quando atterra la prima lettera
        const demoted = clamp((open - index) / FLIGHT);
        const large = Math.min(1, WIDEST / row.width);
        const upright = Math.min(UPRIGHT, (GAP - 24) / row.width);
        const count = row.glyphs.length;
        const flight = count > 1 ? FLIGHT : 1;
        const stagger = count > 1 ? (1 - FLIGHT) / (count - 1) : 0;
        row.glyphs.forEach((glyph, position) => {
          // Prima vola la lettera in cima al nastro, cioè l'ultima
          const delay = (count - 1 - position) * stagger;
          const step = (amount: number) => clamp((amount - delay) / flight);
          // In riga, allineata a destra
          const inRow = (rowTop: number, scale: number, opacity: number): Pose => ({
            x: width - RIGHT - (row.width - glyph.x) * scale,
            y: rowTop + glyph.y * scale,
            rotate: 0,
            scale,
            opacity,
          });
          let pose = inRow(queueTop, SMALL, 0.5 * clamp(AROUND - queued));
          if (pass.entered > 0) {
            // Sul nastro, dalla tacca in giù, da leggere dal basso
            const onTape = {
              x: width - TAPE + 8 + (row.height * upright) / 2,
              y: mark.top - y + (row.width - glyph.x) * upright,
              rotate: -90,
              scale: upright,
              opacity: 0.5,
            };
            pose = fly(pose, onTape, step(pass.entered));
          }
          if (pass.opened > 0) pose = fly(pose, inRow(openTop, large, 1), step(pass.opened));
          if (demoted > 0) pose = blend(pose, inRow(readTop, SMALL, 0.5 * clamp(AROUND - read)), demoted);
          if (hovered > 0) pose = blend(pose, inRow((mark.top / page) * innerHeight - small / 2, SMALL, 1), hovered);
          write(glyph, pose, !ended || hovered > 0);
        });
      });
    }

    measure();
    const observer = new ResizeObserver(measure);
    for (const row of layer.querySelectorAll("[data-ruler-title]")) observer.observe(row);
    const stops = [scrollY.on("change", draw), overview.on("change", draw)];
    addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      for (const stop of stops) stop();
      removeEventListener("resize", measure);
    };
  }, [shown, marks, end, reduced, scrollY, overview]);

  // Fermi a metà del passaggio di un titolo verso l'alto, la pagina va al capo più vicino: dopo la rotella, non dopo i
  // tasti o la presa, e con «riduci movimento» mai
  useEffect(() => {
    if (!shown || !lenis || reduced) return;
    let timer: number | undefined;
    function settle() {
      if (!lenis) return;
      const target = lenis.targetScroll;
      const room = document.documentElement.scrollHeight - innerHeight;
      for (const mark of marks) {
        const start = opening(mark.top, room);
        if (target > start + 1 && target < start + PASSAGE - 1) {
          lenis.scrollTo(target - start < PASSAGE / 2 ? start : start + PASSAGE);
          return;
        }
      }
    }
    const stop = lenis.on("virtual-scroll", ({ event }) => {
      if (!(event instanceof WheelEvent)) return;
      clearTimeout(timer);
      timer = window.setTimeout(settle, SETTLE);
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [shown, lenis, reduced, marks]);

  function scrollPage(top: number, immediate: boolean) {
    if (lenis) lenis.scrollTo(top, { immediate: immediate || still() });
    else scrollTo({ top, behavior: "instant" });
  }

  /** La pagina va alla percentuale del punto dello schermo sotto la freccia */
  function scrub(event: PointerEvent<HTMLDivElement>, immediate: boolean) {
    const progress = Math.min(Math.max(event.clientY / innerHeight, 0), 1);
    scrollPage(progress * (document.documentElement.scrollHeight - innerHeight), immediate);
  }

  /** La pagina va dove il titolo della sezione alta `top` è aperto in alto, alla fine del suo passaggio */
  function reach(top: number) {
    scrollPage(opening(top, document.documentElement.scrollHeight - innerHeight) + PASSAGE, false);
  }

  /** La panoramica si apre col mouse sul nastro, e si chiude quando il mouse lascia nastro e fascia dei titoli */
  function hover(on: boolean) {
    setHovering(on);
    animate(overview, on ? 1 : 0, { duration: reduced ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] });
  }

  // Le tacche cambiano con l'altezza della pagina, non con lo scroll né col mouse
  const ticks = useMemo(() => ticksOf(height).map(({ at, long }) => <Tick key={at} at={at} long={long} />), [height]);
  const overviewTicks = useMemo(() => OVERVIEW.map(({ at, long }) => <Tick key={at} at={at} long={long} />), []);
  if (!shown) return null;

  return (
    // Senza riquadro (`contents`): porta lo stato e il mouse. Le parti che si invertono stanno ognuna al primo livello
    // della pagina, perché un contenitore loro le invertirebbe su di lui e non sulla pagina
    <div data-hovering={hovering || undefined} onPointerLeave={() => hover(false)} className="group/ruler contents">
      {/* Il nastro, alto quanto la pagina e spostato con lei */}
      <div
        ref={tape}
        aria-hidden="true"
        data-scroll-ruler
        style={{ height }}
        className="pointer-events-none fixed top-0 right-0 z-30 w-14 text-white mix-blend-difference transition-opacity duration-300 will-change-transform group-data-hovering/ruler:opacity-0"
      >
        {ticks}
      </div>
      {/*
        Nella panoramica, la fascia dei titoli, alta quanto lo schermo e sotto di loro: il mouse passa da un titolo
        all'altro senza uscire dal righello, e un clic fra due titoli non arriva alla pagina
      */}
      <div
        ref={band}
        aria-hidden="true"
        data-scroll-ruler
        className="pointer-events-none fixed inset-y-0 right-0 z-30 group-data-hovering/ruler:pointer-events-auto"
      />
      {/*
        I titoli, una riga ciascuno, che resta dov'è: le sue lettere la lasciano, ognuna col suo `transform`. Il padding
        dice dove stanno il titolo aperto e la fila in fondo. Largo quanto serve alle lettere, a destra: il browser
        inverte i colori su tutto il riquadro, e a tutto schermo la Home perdeva fotogrammi
      */}
      <div
        ref={titles}
        aria-hidden="true"
        data-scroll-ruler
        className="pointer-events-none fixed inset-y-0 right-0 z-30 w-md pt-[calc(var(--marquee-height)+6rem)] pb-8 text-white mix-blend-difference transition-opacity duration-300 data-ended:opacity-0 group-data-hovering/ruler:data-ended:opacity-100"
      >
        {marks.map(({ label, top }) => (
          <p
            key={`${top} ${label}`}
            data-ruler-title
            onClick={() => reach(top)}
            style={{ fontSize: SIZE }}
            className="absolute top-0 left-0 leading-none font-semibold whitespace-pre uppercase tracking-tight"
          >
            {[...label].map((character, index) =>
              character === " " ? (
                " "
              ) : (
                // Le lettere non cambiano: la posizione è la loro identità
                <span key={index} className="inline-block cursor-pointer opacity-0">
                  {character}
                </span>
              ),
            )}
          </p>
        ))}
      </div>
      {/* La panoramica, col mouse sopra: la pagina intera nell'altezza dello schermo */}
      <div
        aria-hidden="true"
        data-scroll-ruler
        data-ruler-overview
        className="pointer-events-none fixed inset-y-0 right-0 z-30 w-14 text-white opacity-0 mix-blend-difference transition-opacity duration-300 group-data-hovering/ruler:opacity-100"
      >
        {overviewTicks}
        {/* Dove porta il clic */}
        <span ref={pointer} className="absolute -top-2 -left-2 right-0 h-0.5 bg-current" />
      </div>
      {/* La presa, con l'indicatore: il punto del cursore lascia il posto al mirino */}
      <div
        aria-hidden="true"
        data-scroll-ruler
        data-cursor=""
        onPointerEnter={(event) => event.pointerType === "mouse" && hover(true)}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse" || event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          scrub(event, false);
        }}
        onPointerMove={(event) => {
          pointer.current?.style.setProperty("top", `${event.clientY}px`);
          if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event, true);
        }}
        className="fixed inset-y-0 right-0 z-30 w-14 cursor-crosshair touch-none"
      >
        <div
          ref={indicator}
          data-ruler-indicator
          className="absolute inset-x-0 top-0 h-px bg-accent shadow-[0_0_6px_var(--accent)]"
        >
          <Percent scrollY={scrollY} />
        </div>
      </div>
    </div>
  );
}

/**
 * La percentuale letta, su un'etichetta piena, che si legge su ogni fondo: le cifre scorrono come in un contachilometri.
 * Segue lo scroll da sé, così a ogni centesimo si ridisegna lei e non il righello
 */
function Percent({ scrollY }: { scrollY: MotionValue<number> }) {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    function update(y: number) {
      const page = document.documentElement.scrollHeight;
      setPercent(page > innerHeight ? Math.round((y / (page - innerHeight)) * 100) : 0);
    }
    update(scrollY.get());
    return scrollY.on("change", update);
  }, [scrollY]);

  return (
    <span className="absolute top-1 right-1 flex rounded-sm bg-accent px-1 py-0.5 text-[0.625rem] leading-none tabular-nums text-background">
      {[...String(percent).padStart(3, "0")].map((digit, index) => (
        // Le cifre non cambiano posto: la posizione è la loro identità
        <span key={index} className="h-[1em] overflow-hidden">
          <span
            style={{ translate: `0 -${digit}em` }}
            className="flex flex-col transition-[translate] duration-300 ease-out-quint motion-reduce:transition-none"
          >
            {DIGITS.map((value) => (
              <span key={value}>{value}</span>
            ))}
          </span>
        </span>
      ))}
      &nbsp;%
    </span>
  );
}

/** Una tacca a una percentuale del suo contenitore: lunga e col numero, o corta */
function Tick({ at, long }: { at: number; long: boolean }) {
  return (
    <span style={{ top: `${at}%` }} className="absolute inset-x-0">
      <span className={`absolute right-0 h-px bg-current ${long ? "w-5" : "w-2.5 opacity-50"}`} />
      {long && (
        <span className="absolute right-6 -translate-y-1/2 text-[0.625rem] leading-none tabular-nums">{at}</span>
      )}
    </span>
  );
}
