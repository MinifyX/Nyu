// Gesten: kurze, gespielte Bewegungen (Winken, Zeigen, Jubeln …). Jede Geste ist eine Funktion der Zeit,
// die Parameter überschreibt; Ein- und Ausblenden übernimmt die Klasse.

import type { Schalter, Werte } from '../rig/parameter.ts';
import type { EffektArt } from '../rig/effekte.ts';

const weich = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 0 → 1 → 0 über die Dauer, mit Ein- und Ausblendzeit */
const huelle = (t: number, dauer: number, ein = 0.28, aus = 0.34) => Math.min(weich(0, ein, t), 1 - weich(dauer - aus, dauer, t));

export type GesteDef = {
  text: string;
  dauer: number;
  /** schreibt Zielwerte in `w`; `g` (0–1) ist die Hülle der Geste */
  bild: (t: number, g: number, w: Partial<Werte>, s: Schalter) => void;
  effekt?: EffektArt;
  /** Zeitpunkt, an dem der Effekt startet */
  effektBei?: number;
};

export const GESTEN = {
  winken: {
    text: 'Winken',
    dauer: 2.6,
    bild: (t, g, w, s) => {
      const schwung = Math.sin(t * 11) * weich(0.25, 0.6, t);
      w.armL = 84 * g;
      w.ellbogenL = (62 + schwung * 18) * g;
      w.handL = schwung * 22 * g;
      if (g > 0.25) s.handL = 'offen';
      w.kopfZ = -5 * g;
      w.koerperZ = -2 * g;
      w.mundOffen = 0.6 * g;
      w.mundForm = 0.8 * g;
    },
  },
  zeigen: {
    text: 'Zeigen',
    dauer: 2.4,
    bild: (t, g, w, s) => {
      const stoss = 1 + 0.06 * Math.sin(t * 9) * weich(0.3, 0.5, t);
      w.armL = 74 * g * stoss;
      w.ellbogenL = -4 * g;
      if (g > 0.25) s.handL = 'zeigen';
      w.armR = 22 * g;
      w.ellbogenR = 70 * g;
      w.kopfX = -9 * g;
      w.kopfZ = 4 * g;
      w.koerperZ = 3 * g;
      w.blickX = -0.6 * g;
      w.mundOffen = 0.55 * g;
      w.mundForm = 0.7 * g;
    },
  },
  jubeln: {
    text: 'Jubeln',
    dauer: 2.4,
    effekt: 'funkeln',
    effektBei: 0.3,
    bild: (t, g, w) => {
      const huepf = Math.abs(Math.sin((t - 0.2) * 5.2)) * weich(0.2, 0.4, t) * (1 - weich(1.75, 2.0, t));
      w.sprung = huepf * 0.55;
      w.koerperY = (huepf - 0.3) * 6 * g;
      w.armL = (96 + huepf * 10) * g;
      w.armR = (96 + huepf * 10) * g;
      w.ellbogenL = -6 * g;
      w.ellbogenR = -6 * g;
      w.laecheln = g;
      w.augeL = 1 - g;
      w.augeR = 1 - g;
      w.mundOffen = 0.85 * g;
      w.mundForm = 0.9 * g;
      w.wangen = 0.5 * g;
      w.schweif = Math.sin(t * 9) * 0.6 * g;
    },
  },
  nicken: {
    text: 'Nicken',
    dauer: 1.3,
    bild: (t, g, w) => {
      w.kopfY = -11 * Math.max(0, Math.sin(t * 9.6)) * g;
      w.mundForm = 0.6 * g;
    },
  },
  kopfschuetteln: {
    text: 'Kopf schütteln',
    dauer: 1.4,
    bild: (t, g, w) => {
      w.kopfX = 16 * Math.sin(t * 11) * g;
      w.braueForm = 0.5 * g;
    },
  },
  huepfen: {
    text: 'Hüpfen',
    dauer: 1.0,
    bild: (t, g, w) => {
      const h = Math.max(0, Math.sin((t - 0.18) * 4.6));
      w.sprung = h * 0.5;
      w.koerperY = (t < 0.18 ? -6 * weich(0, 0.18, t) : 4 * h) * g;
      w.armL = 30 * h;
      w.armR = 30 * h;
    },
  },
} satisfies Record<string, GesteDef>;

export type GesteName = keyof typeof GESTEN;
export const GESTEN_NAMEN = Object.keys(GESTEN) as GesteName[];

export class Gesten {
  private lauf: { name: GesteName; t: number; effektLos: boolean } | null = null;
  private puffer: Partial<Werte> = {};
  /** wird gerufen, wenn eine Geste einen Effekt auslöst */
  beiEffekt: (art: EffektArt) => void = () => {};

  get aktiv(): GesteName | null {
    return this.lauf?.name ?? null;
  }

  spiele(name: GesteName): void {
    this.lauf = { name, t: 0, effektLos: false };
  }

  stopp(): void {
    this.lauf = null;
  }

  schritt(dt: number, w: Werte, s: Schalter): void {
    const l = this.lauf;
    if (!l) return;
    l.t += dt;
    const d: GesteDef = GESTEN[l.name];
    if (l.t >= d.dauer) {
      this.lauf = null;
      return;
    }
    if (d.effekt && !l.effektLos && l.t >= (d.effektBei ?? 0)) {
      l.effektLos = true;
      this.beiEffekt(d.effekt);
    }
    const g = huelle(l.t, d.dauer);
    const z = this.puffer;
    for (const k in z) delete z[k as keyof Werte];
    d.bild(l.t, g, z, s);
    // Arme, Körper und Sprung ersetzen; Kopf und Blick kommen dazu; Gesicht wird überblendet
    for (const k of Object.keys(z) as (keyof Werte)[]) {
      const v = z[k]!;
      if (k === 'kopfX' || k === 'kopfY' || k === 'kopfZ' || k === 'koerperX' || k === 'koerperY' || k === 'koerperZ' || k === 'blickX' || k === 'blickY') w[k] += v;
      else if (k === 'augeL' || k === 'augeR') w[k] = Math.min(w[k], v);
      else if (k === 'mundOffen' || k === 'mundForm' || k === 'laecheln' || k === 'wangen') w[k] = Math.max(w[k], v);
      else w[k] = v;
    }
  }
}
