// Nyu, die UwU-Katze, in der Farbwelt MinifyX (Wunsch 04.12.2026: „kleine Nyu-Animationen wie bei UwUMail,
// das Maskottchen taucht überall zufällig auf“). Hier steht nur, was ohne Oberfläche geht und getestet wird:
// die Wahl „Nyu: An/Aus“, wann Nyu überhaupt darf, wann und wo sie das nächste Mal auftaucht, und die
// Bühne, auf der immer höchstens ein Auftritt läuft. Gezeichnet wird in komponenten/nyu.tsx, bewegt in nyu.css.
//
// Regeln (wie in UwUNotes/UwUMail): nur bei voller Bewegung, nie über einem Dialog, nie beim Tippen, nie
// im Hintergrund, nie klickbar und nie im Weg; ein Auftritt dauert ein paar Sekunden, nichts stellt sich an.

export type Nyuwahl = 'an' | 'aus';

const SCHLUESSEL = 'jjkitadmin.nyu';

export function leseNyuwahl(): Nyuwahl {
  try {
    return localStorage.getItem(SCHLUESSEL) === 'aus' ? 'aus' : 'an';
  } catch {
    return 'an';
  }
}

/** Steht als `data-nyu="an|aus"` am <html>; nyu.css blendet Nyu danach ein oder aus. */
function anwenden() {
  if (typeof document !== 'undefined') document.documentElement.dataset.nyu = leseNyuwahl();
}

export function setzeNyuwahl(wahl: Nyuwahl) {
  try {
    if (wahl === 'an') localStorage.removeItem(SCHLUESSEL);
    else localStorage.setItem(SCHLUESSEL, wahl);
  } catch {
    // Ohne Speicher gilt die Wahl bis zum Neustart.
  }
  anwenden();
  for (const hoerer of hoerer_) hoerer();
}

/** Vor dem ersten Zeichnen aufrufen (wie starteThema/starteBewegung). */
export function starteNyu() {
  anwenden();
}

/** Darf Nyu gerade auftreten? Nur MinifyX, nur mit voller Bewegung, nur wenn nicht abgeschaltet. */
export function nyuDarf(
  farbwelt: string | undefined,
  bewegung: string | undefined,
  wahl: string | undefined,
): boolean {
  return farbwelt === 'minifyx' && bewegung === 'voll' && wahl !== 'aus';
}

/** Dasselbe mit den Werten am <html>. */
export function nyuDarfJetzt(): boolean {
  if (typeof document === 'undefined') return false;
  const d = document.documentElement.dataset;
  return nyuDarf(d.farbwelt, d.bewegung, d.nyu);
}

// ---------------------------------------------------------------- Wann und wo

const MINUTE = 60_000;

/** Wartezeit bis zum nächsten zufälligen Auftritt: der erste bald, danach alle paar Minuten. */
export function wartezeit(erster: boolean, zufall: number = Math.random()): number {
  const [von, bis] = erster ? [0.5, 1.5] : [3, 8];
  return Math.round((von + Math.min(1, Math.max(0, zufall)) * (bis - von)) * MINUTE);
}

export type Rand = 'unten' | 'rechts' | 'oben';

/** Von welchem Rand Nyu hereinschaut; unten am häufigsten. */
export function waehleRand(zufall: number = Math.random()): Rand {
  if (zufall < 0.5) return 'unten';
  return zufall < 0.8 ? 'rechts' : 'oben';
}

/** Stelle entlang des Rands (0–1), mit Abstand zu den Ecken. */
export function stelleEntlang(zufall: number = Math.random()): number {
  return 0.15 + Math.min(1, Math.max(0, zufall)) * 0.7;
}

// ---------------------------------------------------------------- Bühne

export type Auftrittsart = 'gucken' | 'jubel' | 'gruss';

export type Auftritt = {
  id: number;
  art: Auftrittsart;
  rand: Rand;
  /** 0–1 entlang des Rands (gucken, gruss) */
  entlang: number;
  /** Bildschirmpunkt beim Jubel (Mitte des Konfettis) */
  x?: number;
  y?: number;
  dauer: number;
  /** Spielraum, damit kein Auftritt dem anderen gleicht (wuerfleVariante) */
  spiegel: boolean;
  /** Ausschlag beim Umschauen, Vorzeichen = Richtung (±0,7–1,3) */
  schwung: number;
  /** Wie weit sie beim Gucken herauskommt, in % ihrer Höhe von oben (4 = ganz, 30 = nur die Augen) */
  tiefe: number;
};

export type Variante = Pick<Auftritt, 'spiegel' | 'schwung' | 'tiefe'>;

/** Zufällige Spielart eines Auftritts: gespiegelt oder nicht, Richtung und Stärke, Tiefe. */
export function wuerfleVariante(
  z1: number = Math.random(),
  z2: number = Math.random(),
  z3: number = Math.random(),
): Variante {
  const k = (z: number) => Math.min(1, Math.max(0, z));
  const richtung = k(z2) < 0.5 ? -1 : 1;
  return {
    spiegel: k(z1) < 0.5,
    schwung: (richtung * Math.round((0.7 + Math.abs(k(z2) - 0.5) * 2 * 0.6) * 100)) / 100,
    tiefe: Math.round(4 + k(z3) * 26),
  };
}

export const DAUER: Record<Auftrittsart, number> = { gucken: 4_200, jubel: 2_400, gruss: 3_800 };
/** Ein Jubel verdrängt ein Gucken; ein Gucken wartet nie auf irgendetwas. */
const VORRANG: Record<Auftrittsart, number> = { gucken: 0, gruss: 1, jubel: 2 };

let aktuell: Auftritt | null = null;
let zaehler = 0;
let uhr: ReturnType<typeof setTimeout> | undefined;
const hoerer_ = new Set<() => void>();

export function abonniereAuftritt(hoerer: () => void): () => void {
  hoerer_.add(hoerer);
  return () => hoerer_.delete(hoerer);
}

export function aktuellerAuftritt(): Auftritt | null {
  return aktuell;
}

function melden() {
  for (const hoerer of hoerer_) hoerer();
}

/**
 * Lässt Nyu auftreten, sofern sie darf und nichts Wichtigeres läuft. Gibt zurück, ob sie auftritt.
 * `darf` ist für Tests; sonst gelten die Werte am <html>.
 */
export function trittAuf(
  teil: Omit<Auftritt, 'id' | 'dauer' | keyof Variante> & Partial<Pick<Auftritt, 'dauer' | keyof Variante>>,
  darf: boolean = nyuDarfJetzt(),
): boolean {
  if (!darf) return false;
  if (aktuell && VORRANG[aktuell.art] > VORRANG[teil.art]) return false;
  zaehler += 1;
  const id = zaehler;
  aktuell = { ...wuerfleVariante(), ...teil, id, dauer: teil.dauer ?? DAUER[teil.art] };
  clearTimeout(uhr);
  uhr = setTimeout(() => beende(id), aktuell.dauer);
  melden();
  return true;
}

/** Nimmt den Auftritt mit dieser id von der Bühne (einen neueren nicht). */
export function beende(id?: number) {
  if (!aktuell || (id !== undefined && aktuell.id !== id)) return;
  clearTimeout(uhr);
  aktuell = null;
  melden();
}

/** Nyu jubelt mit, wo Konfetti fliegt (feiern in effekte.tsx). */
export function nyuJubelt(x: number, y: number) {
  trittAuf({ art: 'jubel', rand: 'unten', entlang: 0.5, x, y });
}
