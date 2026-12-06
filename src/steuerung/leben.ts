// Eigenleben: Atmen, Blinzeln, kleines Wiegen, Blickwechsel, Ohrzucken, Schweifwedeln.
// Rechnet nur dazu – was Tracking, Ausdruck und Gesten vorgeben, bleibt die Grundlage.

import type { Werte } from '../rig/parameter.ts';
import type { FederName } from '../rig/physik.ts';

export type Zufall = () => number;

export class Leben {
  private t = 0;
  private blinz = { in: 2, lauf: -1, doppelt: false };
  private blick = { in: 1.5, x: 0, y: 0, zx: 0, zy: 0 };
  private ohr = { in: 5, lauf: -1, seite: 'ohrL' as 'ohrL' | 'ohrR' };
  /** wahr, solange jemand die Figur führt (Tracking): dann kein Wiegen und keine Blickwechsel */
  gefuehrt = false;
  /** Blinzeln kommt vom Tracking */
  blinzeltSelbst = true;

  constructor(private zufall: Zufall = Math.random) {}

  schritt(dt: number, w: Werte, antrieb: Partial<Record<FederName, number>>): void {
    const z = this.zufall;
    this.t += dt;
    const t = this.t;
    w.atem = 0.5 - 0.5 * Math.cos((t * Math.PI * 2) / 3.8);

    if (this.blinzeltSelbst) {
      const b = this.blinz;
      if (b.lauf < 0 && (b.in -= dt) <= 0) b.lauf = 0;
      if (b.lauf >= 0) {
        b.lauf += dt;
        const zu = b.lauf < 0.06 ? b.lauf / 0.06 : Math.max(0, 1 - (b.lauf - 0.09) / 0.12);
        const f = 1 - Math.min(1, zu);
        w.augeL *= f;
        w.augeR *= f;
        if (b.lauf > 0.21) {
          b.lauf = -1;
          b.in = b.doppelt ? 2.4 + z() * 4 : z() < 0.18 ? 0.12 : 2.4 + z() * 4;
          b.doppelt = b.in < 1;
        }
      }
    }

    if (!this.gefuehrt) {
      w.kopfZ += 1.3 * Math.sin(t * 0.52) + 0.5 * Math.sin(t * 1.13 + 2);
      w.kopfX += 1.6 * Math.sin(t * 0.37 + 1);
      w.kopfY += 1.1 * Math.sin(t * 0.61 + 0.4);
      w.koerperZ += 0.55 * Math.sin(t * 0.43 + 0.8);
      w.koerperX += 0.5 * Math.sin(t * 0.31);
      const g = this.blick;
      if ((g.in -= dt) <= 0) {
        g.in = 1.2 + z() * 3.5;
        const weit = z() < 0.25;
        g.zx = weit ? (z() - 0.5) * 0.9 : (z() - 0.5) * 0.24;
        g.zy = weit ? (z() - 0.5) * 0.4 : (z() - 0.5) * 0.14;
      }
      const m = Math.min(1, dt * 14);
      g.x += (g.zx - g.x) * m;
      g.y += (g.zy - g.y) * m;
      w.blickX += g.x;
      w.blickY += g.y;
      w.kopfX += g.x * 4;
    }

    const o = this.ohr;
    if (o.lauf < 0 && (o.in -= dt) <= 0) {
      o.lauf = 0;
      o.seite = z() < 0.5 ? 'ohrL' : 'ohrR';
    }
    if (o.lauf >= 0) {
      o.lauf += dt;
      antrieb[o.seite] = (antrieb[o.seite] ?? 0) + (o.seite === 'ohrL' ? -1 : 1) * 0.22 * Math.sin(Math.min(1, o.lauf / 0.16) * Math.PI);
      if (o.lauf > 0.16) {
        o.lauf = -1;
        o.in = z() < 0.3 ? 0.25 : 3.5 + z() * 7;
      }
    }
    antrieb.schweif = (antrieb.schweif ?? 0) + 0.15 * Math.sin(t * 1.25) + 0.05 * Math.sin(t * 2.9 + 1);
    antrieb.locke = (antrieb.locke ?? 0) + 0.03 * Math.sin(t * 1.7);
  }
}
