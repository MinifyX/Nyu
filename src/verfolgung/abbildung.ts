// Rechnet Messwerte in Nyus Parameter um – ohne Kamera und Mikrofon, damit es sich prüfen lässt.
// Nyu verhält sich wie ein Spiegel: neigt man den Kopf zur eigenen linken Schulter, neigt sie sich im Bild
// nach links; das linke Auge des Menschen steuert das Auge auf der linken Bildseite (augeL).

import type { Werte } from '../rig/parameter.ts';

export type Punkt = { x: number; y: number; z?: number };
/** Blendshape-Werte von MediaPipe (0–1) nach Namen */
export type Formen = Record<string, number>;

const klemme = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const GRAD = 180 / Math.PI;

/** Kopfhaltung aus den Gesichtspunkten (Bildkoordinaten 0–1, ungespiegeltes Kamerabild). */
export function kopfAusPunkten(p: readonly Punkt[], seitenverhaeltnis = 4 / 3): { drehen: number; nicken: number; neigen: number; mitteX: number; mitteY: number; groesse: number } {
  const re = p[33], li = p[263]; // äußere Augenwinkel: rechtes Auge des Menschen liegt links im Bild
  const wr = p[234], wl = p[454]; // Gesichtsränder
  const nase = p[1], stirn = p[10], kinn = p[152];
  const neigen = Math.atan2(li.y - re.y, (li.x - re.x) * seitenverhaeltnis) * GRAD;
  // Nase zwischen den Gesichtsrändern: wandert beim Drehen zur Seite
  const breite = Math.hypot((wl.x - wr.x) * seitenverhaeltnis, wl.y - wr.y) || 1e-6;
  const mx = (wl.x + wr.x) / 2, my = (wl.y + wr.y) / 2;
  const ux = ((wl.x - wr.x) * seitenverhaeltnis) / breite, uy = (wl.y - wr.y) / breite;
  const quer = ((nase.x - mx) * seitenverhaeltnis * ux + (nase.y - my) * uy) / breite;
  const hoehe = Math.hypot((kinn.x - stirn.x) * seitenverhaeltnis, kinn.y - stirn.y) || 1e-6;
  const hx = ((kinn.x - stirn.x) * seitenverhaeltnis) / hoehe, hy = (kinn.y - stirn.y) / hoehe;
  const laengs = ((nase.x - stirn.x) * seitenverhaeltnis * hx + (nase.y - stirn.y) * hy) / hoehe;
  return {
    drehen: Math.asin(klemme(quer * 2.1, -1, 1)) * GRAD,
    nicken: Math.asin(klemme((0.56 - laengs) * 2.6, -1, 1)) * GRAD,
    neigen,
    mitteX: mx,
    mitteY: my,
    groesse: breite,
  };
}

export type Nullage = { drehen: number; nicken: number; neigen: number; mitteX: number; mitteY: number; groesse: number };

/** Parameter aus Gesichtspunkten und Blendshapes. `null0` ist die Haltung, die als „geradeaus" gilt. */
export function ausGesicht(punkte: readonly Punkt[], f: Formen, null0: Nullage | null, seitenverhaeltnis = 4 / 3): { werte: Partial<Werte>; haltung: Nullage } {
  const h = kopfAusPunkten(punkte, seitenverhaeltnis);
  const n = null0 ?? h;
  const g = (name: string) => f[name] ?? 0;
  // Spiegel: Bild-rechts des Menschen ist Bild-links bei Nyu
  const kopfX = -(h.drehen - n.drehen) * 1.15;
  const kopfY = (h.nicken - n.nicken) * 1.1;
  const kopfZ = -(h.neigen - n.neigen);
  const laechelt = (g('mouthSmileLeft') + g('mouthSmileRight')) / 2;
  // Lächeln kneift die Augen etwas zu – das soll nicht als Blinzeln zählen
  const auge = (blinzel: number, kneif: number) => klemme(1.12 - Math.max(0, blinzel - kneif * 0.35 * laechelt) / 0.62, 0, 1.12);
  const weit = (g('eyeWideLeft') + g('eyeWideRight')) / 2;
  const blickX = -((g('eyeLookOutLeft') - g('eyeLookInLeft') + g('eyeLookInRight') - g('eyeLookOutRight')) / 2) * 1.5;
  const blickY = ((g('eyeLookUpLeft') + g('eyeLookUpRight')) / 2 - (g('eyeLookDownLeft') + g('eyeLookDownRight')) / 2) * 1.4;
  const brauenHoch = (seite: 'Left' | 'Right') => klemme(g('browInnerUp') * 0.7 + g(`browOuterUp${seite}`) * 0.9 - g(`browDown${seite}`) * 1.3, -1, 1);
  const spitz = Math.max(g('mouthPucker'), g('mouthFunnel') * 0.8);
  return {
    haltung: h,
    werte: {
      kopfX: klemme(kopfX, -30, 30),
      kopfY: klemme(kopfY, -30, 30),
      kopfZ: klemme(kopfZ, -30, 30),
      koerperX: klemme(-(h.mitteX - n.mitteX) * 60 + kopfX * 0.12, -10, 10),
      koerperY: klemme((h.groesse / n.groesse - 1) * 22, -10, 10),
      koerperZ: klemme(kopfZ * 0.22, -10, 10),
      augeL: Math.min(1.25, auge(g('eyeBlinkLeft'), g('eyeSquintLeft')) + weit * 0.35),
      augeR: Math.min(1.25, auge(g('eyeBlinkRight'), g('eyeSquintRight')) + weit * 0.35),
      laecheln: klemme((laechelt - 0.35) * 1.8),
      blickX: klemme(blickX, -1, 1),
      blickY: klemme(blickY, -1, 1),
      braueL: brauenHoch('Left'),
      braueR: brauenHoch('Right'),
      braueForm: klemme(g('browInnerUp') * 0.9 - (g('browDownLeft') + g('browDownRight')) * 0.6, -1, 1),
      mundOffen: klemme((g('jawOpen') - 0.04) * 1.9),
      mundForm: klemme(laechelt * 1.5 - spitz * 1.3 - (g('mouthFrownLeft') + g('mouthFrownRight')) * 0.4, -1, 1),
    },
  };
}

/** Glättet Messwerte: träge bei kleinem Zittern, flink bei echten Bewegungen. */
export class Glaetter {
  private stand: Partial<Werte> = {};
  /** Grundtempo (1/s) je Parameter; nicht Genanntes nutzt `tempo` */
  constructor(private tempo = 16, private eigene: Partial<Record<keyof Werte, number>> = { augeL: 38, augeR: 38, mundOffen: 30, mundForm: 18, blickX: 24, blickY: 24 }) {}

  schritt(dt: number, ziel: Partial<Werte>): Partial<Werte> {
    for (const k of Object.keys(ziel) as (keyof Werte)[]) {
      const z = ziel[k]!;
      const a = this.stand[k];
      if (a === undefined || dt <= 0) {
        this.stand[k] = z;
        continue;
      }
      const tempo = this.eigene[k] ?? this.tempo;
      this.stand[k] = a + (z - a) * (1 - Math.exp(-dt * tempo));
    }
    return this.stand;
  }

  leere(): void {
    this.stand = {};
  }
}

/** Mundöffnung und -form aus einem Frequenzspektrum (Betrag in dB je Band, wie AnalyserNode). */
export function ausSpektrum(db: Float32Array | readonly number[], abtastrate: number, schwelle = -62): { laut: number; form: number } {
  const hz = abtastrate / 2 / db.length;
  let tief = 0, hoch = 0, gesamt = 0;
  for (let i = 0; i < db.length; i++) {
    const f = (i + 0.5) * hz;
    if (f < 120 || f > 4200) continue;
    const e = Math.pow(10, Math.max(-120, db[i]) / 10);
    gesamt += e;
    if (f < 900) tief += e;
    else if (f > 1300) hoch += e;
  }
  const pegel = 10 * Math.log10(gesamt + 1e-12);
  const laut = klemme((pegel - schwelle) / 26);
  // helle Laute (i, e) ziehen den Mund breit, dunkle (o, u) machen ihn rund
  const form = laut > 0.05 ? klemme((Math.log10((hoch + 1e-12) / (tief + 1e-12)) + 1.1) * 0.9, -1, 1) : 0;
  return { laut, form };
}
