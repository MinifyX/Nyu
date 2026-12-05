// Nyu als Gliederpuppe: zeichnet das Rig aus logik/nyu-rig.ts und spielt Animationen mit der Web Animations
// API ab. Obendrauf läuft, was eine Figur lebendig macht und nicht von Hand animiert wird: Blinzeln zu
// zufälligen Zeiten, ab und zu ein Ohrzucken, und Haare, Ohren, Schleife und Schweif schwingen der
// Bewegung nach (Federn in logik/nyu-rig.ts). Stile in nyu.css (`nyu-k`, `nyu-v`).

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import {
  FEDERN,
  RIG,
  addiere,
  nachschwingen,
  zuKeyframes,
  type Animation,
  type Ausdruck,
  type Bild,
  type Knoten,
} from '../logik/nyu-rig.ts';

const BILDER = import.meta.glob<string>('../nyu/rig/*.webp', { eager: true, import: 'default' });
/** Die Teile sind gegenüber dem Teilebogen auf 60 % verkleinert (reicht für die Anzeigegrößen, auch hochauflösend). */
const TEILMASSSTAB = 0.6;
function bildUrl(name: string): string {
  return BILDER[`../nyu/rig/${name}.webp`] ?? '';
}

/** Welt-Ausschnitt, in den Nyu stehend passt (Ursprung = Hüfte). */
export const WELT = { links: -150, rechts: 150, oben: -340, unten: 150 };

type Register = {
  bew: Map<string, HTMLDivElement>;
  varianten: Map<string, Map<string, HTMLImageElement>>;
};

function BildEl({ b, variante, reg, knoten }: { b: Bild; variante?: string; reg: Register; knoten: string }) {
  const ref = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // CSP: Lage nur über CSSOM, nie als style-Attribut
    // Teile liegen verkleinert vor (TEILMASSSTAB), Anker und Maßstab beziehen sich auf den Teilebogen
    const ax = b.ax * TEILMASSSTAB;
    const ay = b.ay * TEILMASSSTAB;
    el.style.left = `${-ax}px`;
    el.style.top = `${-ay}px`;
    el.style.transformOrigin = `${ax}px ${ay}px`;
    el.style.transform = `rotate(${b.r0 ?? 0}deg) scale(${b.s / TEILMASSSTAB})`;
    if (variante) {
      const m = reg.varianten.get(knoten) ?? new Map();
      m.set(variante, el);
      reg.varianten.set(knoten, m);
    }
  }, [b, variante, reg, knoten]);
  return (
    <img
      ref={ref}
      className={variante ? 'nyu-teil nyu-v' : 'nyu-teil'}
      data-v={variante}
      src={bildUrl(b.bild)}
      alt=""
      draggable={false}
    />
  );
}

function KnotenEl({ k, reg }: { k: Knoten; reg: Register }) {
  const aussen = useRef<HTMLDivElement>(null);
  const bew = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (aussen.current) aussen.current.style.translate = `${k.x}px ${k.y}px`;
    if (bew.current) reg.bew.set(k.id, bew.current);
  }, [k, reg]);
  return (
    <div ref={aussen} className="nyu-k" data-k={k.id}>
      <div ref={bew} className="nyu-k-bew">
        {k.bild && <BildEl b={k.bild} reg={reg} knoten={k.id} />}
        {k.varianten &&
          Object.entries(k.varianten).map(([name, b]) => (
            <BildEl key={name} b={b} variante={name} reg={reg} knoten={k.id} />
          ))}
        {k.kinder?.map((kind) => (
          <KnotenEl key={kind.id} k={kind} reg={reg} />
        ))}
      </div>
    </div>
  );
}

function zeige(reg: Register, knoten: string, variante: string | undefined) {
  if (!variante) return;
  const m = reg.varianten.get(knoten);
  if (!m || !m.has(variante)) return;
  for (const [name, el] of m) el.toggleAttribute('data-an', name === variante);
}

function sichtbar(reg: Register, knoten: string): string | undefined {
  for (const [name, el] of reg.varianten.get(knoten) ?? []) if (el.hasAttribute('data-an')) return name;
  return undefined;
}

function wende(reg: Register, a: Ausdruck) {
  zeige(reg, 'auge_l', a.auge_l ?? a.augen);
  zeige(reg, 'auge_r', a.auge_r ?? a.augen);
  zeige(reg, 'mund', a.mund);
  zeige(reg, 'hand_l', a.hand_l);
  zeige(reg, 'hand_r', a.hand_r);
}

const OFFENE_AUGEN = new Set(['offen', 'stern', 'staunen']);

/** Volle Bewegung an? (data-bewegung am <html>, logik/bewegung.ts) */
function abonniereHtml(hoerer: () => void) {
  const b = new MutationObserver(hoerer);
  b.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bewegung'] });
  return () => b.disconnect();
}
function useBewegungVoll(): boolean {
  return useSyncExternalStore(
    abonniereHtml,
    () => document.documentElement.dataset.bewegung === 'voll',
    () => false,
  );
}

/** Nyu als Figur. `hoehe` in Pixeln für den ganzen Welt-Ausschnitt; ohne Animation steht sie still. */
export function NyuFigur({
  animation,
  hoehe,
  className = '',
  leben = true,
}: {
  animation?: Animation;
  hoehe: number;
  className?: string;
  /** Blinzeln und Ohrzucken */
  leben?: boolean;
}) {
  const reg = useRef<Register>({ bew: new Map(), varianten: new Map() }).current;
  // Ohne volle Bewegung steht Nyu still (Grundpose, Grundausdruck)
  const voll = useBewegungVoll();
  const spielt = voll ? animation : undefined;
  const welt = useRef<HTMLDivElement>(null);
  const rahmen = useRef<HTMLDivElement>(null);
  const breite = WELT.rechts - WELT.links;
  const hoeheWelt = WELT.unten - WELT.oben;
  const massstab = hoehe / hoeheWelt;

  useLayoutEffect(() => {
    if (rahmen.current) {
      rahmen.current.style.width = `${breite * massstab}px`;
      rahmen.current.style.height = `${hoehe}px`;
    }
    if (welt.current) {
      welt.current.style.translate = `${-WELT.links * massstab}px ${-WELT.oben * massstab}px`;
      welt.current.style.scale = String(massstab);
    }
  }, [breite, hoehe, massstab]);

  // Grundausdruck
  useLayoutEffect(() => {
    const grund = (k: Knoten) => {
      if (k.varianten && k.standard) zeige(reg, k.id, k.standard);
      k.kinder?.forEach(grund);
    };
    grund(RIG);
  }, [reg]);

  // Animation abspielen
  useEffect(() => {
    if (!spielt) return;
    const animation = spielt;
    const laufend: globalThis.Animation[] = [];
    const ids = new Set([...Object.keys(animation.spuren), ...Object.keys(FEDERN)]);
    for (const id of ids) {
      const el = reg.bew.get(id);
      if (!el) continue;
      const spur = FEDERN[id]
        ? addiere(animation.spuren[id], nachschwingen(animation, id))
        : animation.spuren[id];
      laufend.push(
        el.animate(zuKeyframes(spur), {
          duration: animation.dauer,
          iterations: animation.schleife ? Infinity : 1,
          fill: 'both',
        }),
      );
    }
    // Ausdruck nach Zeitplan, bei Schleifen in jeder Runde
    const uhren: ReturnType<typeof setTimeout>[] = [];
    const runde = () => {
      for (const a of animation.ausdruck ?? [])
        uhren.push(setTimeout(() => wende(reg, a), a.t * animation.dauer));
    };
    runde();
    const schleife = animation.schleife ? setInterval(runde, animation.dauer) : undefined;
    return () => {
      laufend.forEach((a) => a.cancel());
      uhren.forEach(clearTimeout);
      clearInterval(schleife);
    };
  }, [spielt, reg]);

  // Blinzeln und Ohrzucken zu zufälligen Zeiten
  useEffect(() => {
    if (!leben || !voll) return;
    let aus = false;
    const uhren: ReturnType<typeof setTimeout>[] = [];
    const spaeter = (f: () => void, ms: number) => uhren.push(setTimeout(() => !aus && f(), ms));
    const blinzeln = () => {
      const l = sichtbar(reg, 'auge_l');
      const r = sichtbar(reg, 'auge_r');
      if (l && r && OFFENE_AUGEN.has(l) && OFFENE_AUGEN.has(r)) {
        wende(reg, { t: 0, augen: 'halb' });
        spaeter(() => wende(reg, { t: 0, augen: 'zu' }), 45);
        spaeter(() => wende(reg, { t: 0, augen: 'halb' }), 125);
        spaeter(() => wende(reg, { t: 0, auge_l: l, auge_r: r }), 170);
        // manchmal doppelt
        if (Math.random() < 0.2) spaeter(blinzelnJetzt, 320);
      }
      spaeter(blinzeln, 1800 + Math.random() * 3600);
    };
    const blinzelnJetzt = () => {
      const l = sichtbar(reg, 'auge_l');
      const r = sichtbar(reg, 'auge_r');
      if (!l || !r) return;
      wende(reg, { t: 0, augen: 'zu' });
      spaeter(() => wende(reg, { t: 0, auge_l: l, auge_r: r }), 110);
    };
    const zucken = () => {
      const ohr = reg.bew.get(Math.random() < 0.5 ? 'ohr_l' : 'ohr_r');
      const r = ohr?.closest('[data-k]')?.getAttribute('data-k') === 'ohr_l' ? -1 : 1;
      ohr?.animate(
        [
          { transform: 'rotate(0deg)' },
          { transform: `rotate(${r * 16}deg) scale(1, 0.94)`, offset: 0.3 },
          { transform: `rotate(${r * -5}deg)`, offset: 0.6 },
          { transform: 'rotate(0deg)' },
        ],
        { duration: 300, easing: 'ease-out', composite: 'add' },
      );
      spaeter(zucken, 2500 + Math.random() * 5000);
    };
    spaeter(blinzeln, 900 + Math.random() * 1500);
    spaeter(zucken, 1500 + Math.random() * 3000);
    return () => {
      aus = true;
      uhren.forEach(clearTimeout);
    };
  }, [leben, voll, reg]);

  return (
    <div ref={rahmen} className={`nyu-figur nyu-bild ${className}`} aria-hidden="true">
      <div ref={welt} className="nyu-welt">
        <KnotenEl k={RIG} reg={reg} />
      </div>
    </div>
  );
}
