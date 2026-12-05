// Ausdrücke: benannte Gesichter, die weich ineinander übergehen. Jeder Ausdruck gibt Zielwerte für einige
// Parameter vor; alles andere bleibt, wie Tracking und Eigenleben es wollen.

import type { Param, Werte } from '../rig/parameter.ts';
import type { EffektArt } from '../rig/effekte.ts';

export type AusdruckDef = {
  text: string;
  werte: Partial<Werte>;
  /** Effekt, der läuft, solange der Ausdruck steht */
  effekt?: EffektArt;
  /** der Mund folgt weiter der Stimme, statt fest zu stehen */
  mundFrei?: boolean;
};

export const AUSDRUECKE = {
  neutral: { text: 'Neutral', werte: {} },
  froh: { text: 'Froh', werte: { laecheln: 1, augeL: 0, augeR: 0, mundOffen: 0.75, mundForm: 0.85, braueL: 0.35, braueR: 0.35, wangen: 0.5, ohrL: 0.4, ohrR: 0.4 } },
  laecheln: { text: 'Lächeln', werte: { laecheln: 0.6, augeL: 0.72, augeR: 0.72, mundForm: 0.9, braueL: 0.2, braueR: 0.2 }, mundFrei: true },
  glitzer: { text: 'Sternaugen', werte: { stern: 1, augeL: 1.15, augeR: 1.15, mundOffen: 0.7, mundForm: 0.8, braueL: 0.6, braueR: 0.6, wangen: 0.5, ohrL: 1, ohrR: 1 }, effekt: 'funkeln' },
  erschrocken: { text: 'Erschrocken', werte: { augeL: 1.25, augeR: 1.25, pupille: 0.72, mundOffen: 0.42, mundForm: -1, braueL: 1, braueR: 1, ohrL: 1, ohrR: 1 }, effekt: 'ausruf' },
  muede: { text: 'Müde', werte: { augeL: 0.1, augeR: 0.1, laecheln: 0, braueForm: 0.9, braueL: -0.3, braueR: -0.3, mundOffen: 0.1, mundForm: -0.9, ohrL: -0.7, ohrR: -0.7, kopfY: -9, kopfZ: 5 }, effekt: 'zzz' },
  zwinkern: { text: 'Zwinkern', werte: { augeL: 0, laecheln: 1, mundOffen: 0.5, mundForm: 0.7, braueR: 0.4, wangen: 0.4 } },
  verliebt: { text: 'Verliebt', werte: { laecheln: 0.5, augeL: 0.8, augeR: 0.8, wangen: 1, mundForm: 0.8, pupille: 1.15 }, effekt: 'herzen', mundFrei: true },
  boese: { text: 'Schmollen', werte: { braueForm: -1, braueL: -0.5, braueR: -0.5, augeL: 0.8, augeR: 0.8, mundForm: -0.7, ohrL: -0.5, ohrR: -0.5, wangen: 0.3 } },
} satisfies Record<string, AusdruckDef>;

export type AusdruckName = keyof typeof AUSDRUECKE;
export const AUSDRUCK_NAMEN = Object.keys(AUSDRUECKE) as AusdruckName[];

export class Ausdruck {
  private gewicht = new Map<AusdruckName, number>();
  aktiv: AusdruckName = 'neutral';
  /** Sekunden für einen Übergang */
  dauer = 0.16;

  setze(name: AusdruckName): void {
    this.aktiv = name;
  }

  schritt(dt: number, w: Werte): void {
    for (const n of AUSDRUCK_NAMEN) {
      if (n === 'neutral') continue;
      const ziel = n === this.aktiv ? 1 : 0;
      let g = this.gewicht.get(n) ?? 0;
      if (g === ziel && g === 0) continue;
      g += Math.sign(ziel - g) * Math.min(Math.abs(ziel - g), this.dauer > 0 ? dt / this.dauer : 1);
      this.gewicht.set(n, g);
      if (g <= 0) continue;
      const weich = g * g * (3 - 2 * g);
      const d: AusdruckDef = AUSDRUECKE[n];
      for (const k of Object.keys(d.werte) as Param[]) {
        if (d.mundFrei && (k === 'mundOffen' || k === 'mundForm') && w.mundOffen > 0.05) continue;
        const z = d.werte[k]!;
        // Augen: der Ausdruck gibt vor, wie weit sie höchstens offen sind – Blinzeln und Tracking wirken weiter
        if ((k === 'augeL' || k === 'augeR') && z <= 1) w[k] += (Math.min(w[k], z) - w[k]) * weich;
        else if (k === 'augeL' || k === 'augeR') w[k] += (w[k] * z - w[k]) * weich;
        else if (k === 'kopfY' || k === 'kopfZ' || k === 'kopfX') w[k] += z * weich;
        else w[k] += (z - w[k]) * weich;
      }
    }
  }
}
