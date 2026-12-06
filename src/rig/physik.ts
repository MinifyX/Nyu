// Nachschwingen in Echtzeit: Haare, Ohren, Schleife und Schweif hängen als gedämpfte Federn an der
// Bewegung von Kopf und Körper. Eingang sind Lage und Neigung, daraus werden Geschwindigkeiten gebildet.

export type FederDef = {
  /** Steifigkeit und Dämpfung */
  k: number;
  d: number;
  /** Auslenkung (rad) je Einheit waagerechter bzw. senkrechter Geschwindigkeit (Modell-Einheiten/s) */
  quer: number;
  hoch?: number;
  /** Auslenkung je Drehgeschwindigkeit (rad/s) der Quelle */
  dreh: number;
  /** wie weit der Teil senkrecht hängen bleibt, wenn sich die Quelle neigt (0–1) */
  haengt: number;
  /** größte Auslenkung (rad) */
  max: number;
  quelle: 'kopf' | 'koerper';
  /** zweites Glied, das dem ersten nachläuft (Schweifspitze, Haarspitzen): eigene Steifigkeit */
  kette?: number;
};

export const FEDERN = {
  pony: { k: 190, d: 15, quer: 0.00022, dreh: 0.055, haengt: 0.25, max: 0.22, quelle: 'kopf' },
  straehneL: { k: 95, d: 9, quer: 0.00042, hoch: 0.00008, dreh: 0.09, haengt: 0.5, max: 0.4, quelle: 'kopf', kette: 60 },
  straehneR: { k: 105, d: 9.5, quer: 0.00042, hoch: -0.00008, dreh: 0.09, haengt: 0.5, max: 0.4, quelle: 'kopf', kette: 66 },
  haarHinten: { k: 80, d: 10, quer: 0.00034, dreh: 0.07, haengt: 0.45, max: 0.32, quelle: 'kopf', kette: 50 },
  locke: { k: 150, d: 7, quer: 0.0006, hoch: 0.0002, dreh: 0.16, haengt: 0.1, max: 0.5, quelle: 'kopf' },
  ohrL: { k: 320, d: 14, quer: 0.00022, hoch: -0.00018, dreh: 0.06, haengt: 0, max: 0.28, quelle: 'kopf' },
  ohrR: { k: 320, d: 14, quer: 0.00022, hoch: 0.00018, dreh: 0.06, haengt: 0, max: 0.28, quelle: 'kopf' },
  schleife: { k: 210, d: 11, quer: 0.00035, hoch: 0.0002, dreh: 0.1, haengt: 0.15, max: 0.35, quelle: 'kopf' },
  schweif: { k: 46, d: 6.5, quer: 0.00055, hoch: 0.00025, dreh: 0.2, haengt: 0, max: 0.6, quelle: 'koerper', kette: 30 },
} satisfies Record<string, FederDef>;

export type FederName = keyof typeof FEDERN;
export const FEDER_NAMEN = Object.keys(FEDERN) as FederName[];

/** Lage einer Quelle: Ort (Modell-Einheiten) und Neigung (rad) */
export type Quelle = { x: number; y: number; r: number };
export type Auslenkung = Record<FederName, number> & Record<`${FederName}2`, number>;

type Zustand = { w: number; v: number; w2: number; v2: number };

const SCHRITT = 1 / 120;

export class Physik {
  private z = new Map<FederName, Zustand>();
  private alt: Record<'kopf' | 'koerper', Quelle> | null = null;
  private rest = 0;
  private gesch = { kopf: { x: 0, y: 0, r: 0 }, koerper: { x: 0, y: 0, r: 0 } };
  readonly aus = {} as Auslenkung;

  constructor() {
    for (const n of FEDER_NAMEN) {
      this.z.set(n, { w: 0, v: 0, w2: 0, v2: 0 });
      this.aus[n] = 0;
      this.aus[`${n}2`] = 0;
    }
  }

  /** Stellt alles ruhig (z. B. nach einem Sprung in der Zeit). */
  ruhe(): void {
    this.alt = null;
    for (const n of FEDER_NAMEN) {
      Object.assign(this.z.get(n)!, { w: 0, v: 0, w2: 0, v2: 0 });
      this.aus[n] = 0;
      this.aus[`${n}2`] = 0;
    }
  }

  /** Rechnet dt Sekunden weiter. `antrieb` sind Zielwinkel von außen (Schweifwedeln, Ohrzucken). */
  schritt(dt: number, quellen: Record<'kopf' | 'koerper', Quelle>, antrieb: Partial<Record<FederName, number>> = {}): Auslenkung {
    if (!this.alt || dt <= 0 || dt > 0.25) {
      // erster Schritt oder Pause: keine Geschwindigkeit erfinden
      this.alt = { kopf: { ...quellen.kopf }, koerper: { ...quellen.koerper } };
      if (dt > 0.25) this.ruhe(), (this.alt = { kopf: { ...quellen.kopf }, koerper: { ...quellen.koerper } });
      return this.aus;
    }
    for (const q of ['kopf', 'koerper'] as const) {
      const g = this.gesch[q];
      const a = this.alt[q];
      const n = quellen[q];
      // leicht geglättet, damit Tracking-Rauschen die Federn nicht zappeln lässt
      const m = Math.min(1, dt * 30);
      g.x += ((n.x - a.x) / dt - g.x) * m;
      g.y += ((n.y - a.y) / dt - g.y) * m;
      g.r += ((n.r - a.r) / dt - g.r) * m;
      this.alt[q] = { ...n };
    }
    this.rest += dt;
    while (this.rest >= SCHRITT) {
      this.rest -= SCHRITT;
      for (const n of FEDER_NAMEN) {
        const f: FederDef = FEDERN[n];
        const z = this.z.get(n)!;
        const g = this.gesch[f.quelle];
        const ziel = -f.quer * g.x - (f.hoch ?? 0) * g.y - f.dreh * g.r - f.haengt * quellen[f.quelle].r + (antrieb[n] ?? 0);
        z.v += (f.k * (ziel - z.w) - f.d * z.v) * SCHRITT;
        z.w += z.v * SCHRITT;
        if (z.w > f.max) (z.w = f.max), (z.v = Math.min(0, z.v));
        if (z.w < -f.max) (z.w = -f.max), (z.v = Math.max(0, z.v));
        if (f.kette) {
          z.v2 += (f.kette * (z.w * 1.2 - z.w2) - f.d * 0.55 * z.v2) * SCHRITT;
          z.w2 += z.v2 * SCHRITT;
          const m2 = f.max * 1.4;
          if (z.w2 > m2) (z.w2 = m2), (z.v2 = Math.min(0, z.v2));
          if (z.w2 < -m2) (z.w2 = -m2), (z.v2 = Math.max(0, z.v2));
        }
      }
    }
    for (const n of FEDER_NAMEN) {
      const z = this.z.get(n)!;
      this.aus[n] = z.w;
      this.aus[`${n}2`] = (FEDERN[n] as FederDef).kette ? z.w2 : z.w;
    }
    return this.aus;
  }
}
