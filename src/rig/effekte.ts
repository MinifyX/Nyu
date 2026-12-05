// Effekte um Nyu herum: Herzen, Funkeln, Zzz, Ausrufstriche, Noten, Schweißtropfen, Fragezeichen.
// Die Bildchen werden gezeichnet (keine Dateien) und hängen am Kopf, damit sie mitwandern.

import type { Netz } from '../gl/zeichner.ts';
import type { Mat } from './modell.ts';

export type EffektArt = 'herzen' | 'funkeln' | 'zzz' | 'ausruf' | 'noten' | 'tropfen' | 'frage';
export const EFFEKT_ARTEN: EffektArt[] = ['herzen', 'funkeln', 'zzz', 'ausruf', 'noten', 'tropfen', 'frage'];

export { SPRITES, SPRITE_GROESSE } from './sprites.ts';

type Teilchen = Netz & { lebt: boolean; t: number; dauer: number; x: number; y: number; vx: number; vy: number; g: number; dreh: number; vdreh: number; welle: number; puls: boolean };

const UV = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
const IDX = new Uint16Array([0, 1, 2, 1, 3, 2]);

/** Kopfmitte und -maß im Modellraum (für die Lage der Effekte) */
const K = { x: 1042, y: 800 };

export class Effekte {
  readonly netze: Teilchen[] = [];
  /** Effekt, der dauernd nachgelegt wird (vom Ausdruck) */
  private dauerArt: EffektArt | null = null;
  private naechstes = 0;

  constructor(private zufall: () => number = Math.random, max = 28) {
    for (let i = 0; i < max; i++)
      this.netze.push({ bild: ':herz', pos: new Float32Array(8), uv: UV, idx: IDX, alpha: 0, lebt: false, t: 0, dauer: 1, x: 0, y: 0, vx: 0, vy: 0, g: 100, dreh: 0, vdreh: 0, welle: 0, puls: false });
  }

  get aktiv(): boolean {
    return this.dauerArt !== null || this.netze.some((n) => n.lebt);
  }

  /** Legt fest, welcher Effekt dauernd läuft (null = keiner). */
  dauernd(art: EffektArt | null): void {
    if (art === this.dauerArt) return;
    this.dauerArt = art;
    this.naechstes = 0;
    // was vom alten Ausdruck noch schwebt, klingt rasch aus
    for (const n of this.netze) if (n.lebt) n.t < 0 ? (n.lebt = false) : (n.dauer = Math.min(n.dauer, n.t + 0.25));
  }

  leere(): void {
    for (const n of this.netze) (n.lebt = false), (n.alpha = 0);
  }

  private neu(bild: string, v: Partial<Teilchen>): void {
    const n = this.netze.find((n) => !n.lebt);
    if (!n) return;
    Object.assign(n, { lebt: true, t: 0, dauer: 1, vx: 0, vy: 0, g: 100, dreh: 0, vdreh: 0, welle: 0, puls: false, alpha: 0 }, v, { bild: `:${bild}` });
  }

  /** Einmaliger Schub; `viel` für den Schub auf Knopfdruck oder aus einer Geste. */
  stoss(art: EffektArt, viel = false): void {
    const menge = viel ? 7 : 3;
    const z = this.zufall;
    const rund = (r0: number, r1: number) => {
      const w = -Math.PI * (0.05 + z() * 0.9) , r = r0 + z() * (r1 - r0);
      return [K.x + Math.cos(w) * r * 1.15, K.y + Math.sin(w) * r] as const;
    };
    if (art === 'herzen')
      for (let i = 0; i < menge; i++) {
        const [x, y] = rund(520, 680);
        this.neu('herz', { x, y: y + 120, vy: -150 - z() * 90, vx: (z() - 0.5) * 60, g: 120 + z() * 100, dauer: 1.5 + z() * 0.7, t: -i * 0.12, welle: 20 + z() * 20, dreh: (z() - 0.5) * 0.5 });
      }
    else if (art === 'funkeln')
      for (let i = 0; i < menge; i++) {
        const [x, y] = rund(560, 760);
        this.neu('stern', { x, y: y + 60, g: 130 + z() * 150, dauer: 0.8 + z() * 0.5, t: -i * 0.09, puls: true, vdreh: (z() - 0.5) * 1.2 });
      }
    else if (art === 'zzz')
      for (let i = 0; i < 3; i++) this.neu('z', { x: K.x + 430, y: K.y - 330, vx: 85, vy: -120, g: 120 + i * 14, dauer: 2.4, t: -i * 0.55, welle: 26, dreh: 0.18 });
    else if (art === 'ausruf') this.neu('ausruf', { x: K.x + 560, y: K.y - 470, g: 330, dauer: 0.9, puls: true });
    else if (art === 'noten')
      for (let i = 0; i < 4; i++) {
        const [x, y] = rund(540, 660);
        this.neu('note', { x, y, vy: -110 - z() * 60, vx: (z() - 0.5) * 80, g: 110 + z() * 50, dauer: 1.7, t: -i * 0.22, welle: 30, dreh: (z() - 0.5) * 0.5 });
      }
    else if (art === 'tropfen') this.neu('tropfen', { x: K.x + 470, y: K.y - 250, vy: 150, g: 130, dauer: 1.3, dreh: -0.25 });
    else if (art === 'frage') this.neu('frage', { x: K.x + 520, y: K.y - 500, g: 230, dauer: 1.5, puls: true, dreh: 0.2 });
  }

  /** Rechnet weiter und legt die Vierecke an die Kopfmatrix. */
  schritt(dt: number, kopf: Mat): void {
    if (this.dauerArt && (this.naechstes -= dt) <= 0) {
      this.stoss(this.dauerArt);
      this.naechstes = { herzen: 0.75, funkeln: 0.6, zzz: 1.65, ausruf: 1e9, noten: 1.1, tropfen: 2.2, frage: 2.5 }[this.dauerArt];
    }
    for (const n of this.netze) {
      if (!n.lebt) continue;
      n.t += dt;
      if (n.t < 0) {
        n.alpha = 0;
        continue;
      }
      if (n.t >= n.dauer) {
        n.lebt = false;
        n.alpha = 0;
        continue;
      }
      const u = n.t / n.dauer;
      n.dreh += n.vdreh * dt;
      const ein = Math.min(1, u / 0.18), aus = Math.min(1, (1 - u) / 0.3);
      // kleiner Überschwinger beim Erscheinen
      const pop = ein < 1 ? ein * (1 + 0.35 * Math.sin(ein * Math.PI)) : 1;
      const g = n.g * (n.puls ? pop * (0.4 + 0.6 * aus) : pop * (0.85 + 0.15 * u)) * 0.5;
      n.alpha = n.puls ? Math.min(1, aus * 1.6) : aus;
      const x = n.x + n.vx * n.t + Math.sin(n.t * 4 + n.g) * n.welle, y = n.y + n.vy * n.t;
      const c = Math.cos(n.dreh) * g, s = Math.sin(n.dreh) * g;
      const ecken = [-c + s, -s - c, c + s, s - c, -c - s, -s + c, c - s, s + c];
      for (let i = 0; i < 4; i++) {
        const px = x + ecken[i * 2], py = y + ecken[i * 2 + 1];
        n.pos[i * 2] = kopf[0] * px + kopf[2] * py + kopf[4];
        n.pos[i * 2 + 1] = kopf[1] * px + kopf[3] * py + kopf[5];
      }
    }
  }
}
