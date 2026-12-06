// Nyu als Ganzes: lädt die Bilder, mischt Tracking, Ausdruck, Gesten und Eigenleben zu Parameterwerten,
// rechnet Physik und Netze und zeichnet. Läuft in jeder Zeichenfläche (Seite, React, OBS-Browserquelle).

import { Zeichner, type Ansicht, type Netz } from './gl/zeichner.ts';
import { Effekte, SPRITES, SPRITE_GROESSE, type EffektArt } from './rig/effekte.ts';
import { WANGE_GROESSE, zeichneSternIris, zeichneWange } from './rig/gezeichnet.ts';
import { LAGEN, MODELL, Modell } from './rig/modell.ts';
import { MUND_GROESSE, mundSchluessel, zeichneMund } from './rig/mund.ts';
import { PARAM_NAMEN, PARAMETER, begrenze, type Param, type Schalter, type Werte } from './rig/parameter.ts';
import { Physik, type Auslenkung, type FederName } from './rig/physik.ts';
import { AUSDRUECKE, Ausdruck, type AusdruckDef, type AusdruckName } from './steuerung/ausdruck.ts';
import { Gesten, type GesteName } from './steuerung/gesten.ts';
import { Leben } from './steuerung/leben.ts';

/** voll: alles · ruhig: nur Blinzeln und was von außen kommt · aus: Standbild · auto: richtet sich nach dem System */
export type Bewegung = 'voll' | 'ruhig' | 'aus' | 'auto';
export type Ausschnitt = 'ganz' | 'bueste' | 'kopf' | Ansicht;

export const AUSSCHNITTE: Record<'ganz' | 'bueste' | 'kopf', Ansicht> = {
  ganz: { x: 0, y: 0, w: MODELL.breite, h: MODELL.hoehe },
  bueste: { x: 180, y: 40, w: 1720, h: 1560 },
  kopf: { x: 240, y: 60, w: 1600, h: 1260 },
};

export type NyuOptionen = {
  flaeche: HTMLCanvasElement;
  /** Bildadressen je Teil; Standard: die mitgelieferten */
  bilder?: Record<string, string>;
  ausschnitt?: Ausschnitt;
  /** RGB 0–1; null = durchsichtig */
  hintergrund?: readonly [number, number, number] | null;
  bewegung?: Bewegung;
  /** Texturgröße 0.25–1 (kleiner spart Speicher, wenn Nyu klein gezeigt wird) */
  schaerfe?: number;
  /** höchstes Verhältnis Gerätepixel je CSS-Pixel */
  maxDpr?: number;
  zufall?: () => number;
};

const flaeche2d = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
};

export class Nyu {
  readonly modell = new Modell();
  readonly physik = new Physik();
  readonly leben: Leben;
  readonly ausdruecke = new Ausdruck();
  readonly gesten = new Gesten();
  readonly effekte: Effekte;
  readonly zeichner: Zeichner;
  /** die zuletzt gezeichneten Werte */
  readonly werte = {} as Werte;
  readonly schalter: Schalter = { handL: 'faust', handR: 'faust' };
  hintergrund: readonly [number, number, number] | null;

  private extern: Partial<Werte> = {};
  private externSchalter: Partial<Schalter> = {};
  private ansichtSoll: Ansicht;
  private bewegungSoll: Bewegung;
  private ruhigMedia: MediaQueryList | null = null;
  private lauf = 0;
  private zuletzt = 0;
  private schmutzig = true;
  private mund: [HTMLCanvasElement, CanvasRenderingContext2D];
  private mundStand = -1;
  private beobachter: ResizeObserver | null = null;
  private maxDpr: number;
  private ruhe: Auslenkung;
  private zu = false;

  private constructor(private o: NyuOptionen) {
    this.zeichner = new Zeichner(o.flaeche);
    this.leben = new Leben(o.zufall);
    this.effekte = new Effekte(o.zufall);
    this.hintergrund = o.hintergrund ?? null;
    this.ansichtSoll = typeof o.ausschnitt === 'object' ? o.ausschnitt : AUSSCHNITTE[o.ausschnitt ?? 'ganz'];
    this.bewegungSoll = o.bewegung ?? 'auto';
    this.maxDpr = o.maxDpr ?? 2;
    this.mund = flaeche2d(MUND_GROESSE.w, MUND_GROESSE.h);
    this.ruhe = { ...new Physik().aus };
    this.gesten.beiEffekt = (a) => this.effekt(a);
    if (typeof matchMedia === 'function') {
      this.ruhigMedia = matchMedia('(prefers-reduced-motion: reduce)');
      this.ruhigMedia.addEventListener('change', this.neuZeichnen);
    }
    if (typeof ResizeObserver === 'function') {
      this.beobachter = new ResizeObserver(() => this.passeGroesseAn());
      this.beobachter.observe(o.flaeche);
    }
    document.addEventListener('visibilitychange', this.sichtbar);
  }

  /** Lädt alle Bilder und zeichnet das erste Bild. */
  static async lade(o: NyuOptionen): Promise<Nyu> {
    const n = new Nyu(o);
    const bilder = o.bilder ?? (await import('./bilder.ts')).BILDER;
    const schaerfe = Math.min(1, Math.max(0.25, o.schaerfe ?? 1));
    const namen = [...new Set(n.modell.teile.map((t) => t.bild).filter((b) => !b.startsWith(':')))];
    const roh = new Map<string, ImageBitmap>();
    await Promise.all(
      namen.map(async (name) => {
        const url = bilder[name];
        if (!url) throw new Error(`Nyu: Bild „${name}“ fehlt`);
        const antwort = await fetch(url);
        if (!antwort.ok) throw new Error(`Nyu: „${name}“ lässt sich nicht laden (${antwort.status})`);
        const blob = await antwort.blob();
        const l = LAGEN[name];
        const klein = schaerfe < 1 && l ? { resizeWidth: Math.max(8, Math.round(l.w * schaerfe)), resizeHeight: Math.max(8, Math.round(l.h * schaerfe)), resizeQuality: 'high' as const } : {};
        roh.set(name, await createImageBitmap(blob, { premultiplyAlpha: 'premultiply', ...klein }));
      }),
    );
    if (n.zu) return n;
    for (const [name, bild] of roh) n.zeichner.setzeBild(name, bild);
    n.baueGezeichnetes(roh);
    for (const b of roh.values()) b.close();
    n.passeGroesseAn();
    n.bild(0);
    n.start();
    return n;
  }

  /** Texturen, die nicht aus Dateien kommen: Sternaugen, Wangen, Effekte. */
  private baueGezeichnetes(roh: Map<string, ImageBitmap>): void {
    for (const s of ['l', 'r'] as const) {
      const iris = roh.get(`iris_${s}`)!;
      const [c, x] = flaeche2d(iris.width, iris.height);
      zeichneSternIris(x, iris, iris.width, iris.height);
      this.zeichner.setzeBild(`:stern_${s}`, c);
    }
    {
      const [c, x] = flaeche2d(WANGE_GROESSE.w, WANGE_GROESSE.h);
      zeichneWange(x);
      this.zeichner.setzeBild(':wange', c);
    }
    for (const [name, male] of Object.entries(SPRITES)) {
      const [c, x] = flaeche2d(SPRITE_GROESSE, SPRITE_GROESSE);
      male(x, SPRITE_GROESSE);
      this.zeichner.setzeBild(`:${name}`, c);
    }
  }

  // ------------------------------------------------------------ Steuerung von außen

  /** Werte von außen (Tracking, Regler). Sie bleiben, bis `loese` sie wieder freigibt. */
  setze(w: Partial<Werte>): void {
    for (const k of Object.keys(w) as Param[]) if (k in PARAMETER && w[k] !== undefined) this.extern[k] = begrenze(k, w[k]!);
    this.neuZeichnen();
  }

  /** Gibt von außen gesetzte Werte frei (ohne Angabe: alle). */
  loese(namen?: readonly Param[]): void {
    if (!namen) this.extern = {};
    else for (const k of namen) delete this.extern[k];
    this.neuZeichnen();
  }

  setzeHand(seite: 'L' | 'R', form: Schalter['handL'] | null): void {
    const k = seite === 'L' ? 'handL' : 'handR';
    if (form) this.externSchalter[k] = form;
    else delete this.externSchalter[k];
    this.neuZeichnen();
  }

  get ausdruck(): AusdruckName {
    return this.ausdruecke.aktiv;
  }
  set ausdruck(name: AusdruckName) {
    if (!(name in AUSDRUECKE)) return;
    this.ausdruecke.setze(name);
    this.neuZeichnen();
  }

  geste(name: GesteName): void {
    if (this.bewegung === 'aus') return;
    this.gesten.spiele(name);
  }

  effekt(art: EffektArt): void {
    if (this.bewegung !== 'voll') return;
    this.effekte.stoss(art, true);
  }

  set ausschnitt(a: Ausschnitt) {
    this.ansichtSoll = typeof a === 'object' ? a : AUSSCHNITTE[a];
    this.neuZeichnen();
  }

  /** Wie viel Bewegung tatsächlich gilt (auto ist hier schon aufgelöst). */
  get bewegung(): Exclude<Bewegung, 'auto'> {
    if (this.bewegungSoll !== 'auto') return this.bewegungSoll;
    return this.ruhigMedia?.matches ? 'aus' : 'voll';
  }
  set bewegung(b: Bewegung) {
    this.bewegungSoll = b;
    this.neuZeichnen();
  }

  // ------------------------------------------------------------ Ablauf

  private neuZeichnen = (): void => {
    this.schmutzig = true;
    if (!this.lauf && !this.zu && this.gestartet) this.lauf = requestAnimationFrame(this.takt);
  };
  private sichtbar = (): void => {
    this.zuletzt = 0;
    if (!document.hidden) this.neuZeichnen();
  };
  private gestartet = false;

  start(): void {
    this.gestartet = true;
    this.zuletzt = 0;
    if (!this.lauf) this.lauf = requestAnimationFrame(this.takt);
  }

  stopp(): void {
    this.gestartet = false;
    if (this.lauf) cancelAnimationFrame(this.lauf);
    this.lauf = 0;
  }

  private takt = (jetzt: number): void => {
    this.lauf = 0;
    if (this.zu || !this.gestartet) return;
    const dt = this.zuletzt ? Math.min(0.1, (jetzt - this.zuletzt) / 1000) : 0;
    this.zuletzt = jetzt;
    const steht = this.bewegung === 'aus';
    if (!steht || this.schmutzig) this.bild(dt);
    // im Standbild nur weiterlaufen, solange ein Übergang (Ausdruck) noch nicht fertig ist
    if (!steht || this.schmutzig) this.lauf = requestAnimationFrame(this.takt);
  };

  /** Rechnet `dt` Sekunden weiter und zeichnet. Von Hand nutzbar, wenn `start` nicht läuft. */
  bild(dt: number): void {
    const b = this.bewegung;
    const w = this.werte;
    for (const k of PARAM_NAMEN) w[k] = this.extern[k] ?? PARAMETER[k].std;
    this.schalter.handL = this.externSchalter.handL ?? 'faust';
    this.schalter.handR = this.externSchalter.handR ?? 'faust';

    this.schmutzig = false;
    this.ausdruecke.dauer = b === 'aus' ? 0 : 0.16;
    this.ausdruecke.schritt(dt, w);
    const antrieb: Partial<Record<FederName, number>> = {};
    if (b !== 'aus') this.gesten.schritt(dt, w, this.schalter);
    else this.gesten.stopp();
    this.leben.gefuehrt = b !== 'voll' || this.extern.kopfX !== undefined;
    this.leben.blinzeltSelbst = this.extern.augeL === undefined;
    if (b !== 'aus') this.leben.schritt(dt, w, antrieb);
    for (const k of PARAM_NAMEN) w[k] = begrenze(k, w[k]);

    const f = b === 'voll' ? this.physik.schritt(dt, this.modell.quellen(w), antrieb) : this.ruhe;
    this.modell.rechne(w, f, this.schalter);

    const schluessel = mundSchluessel({ offen: w.mundOffen, form: w.mundForm });
    if (schluessel !== this.mundStand) {
      this.mundStand = schluessel;
      zeichneMund(this.mund[1], { offen: w.mundOffen, form: w.mundForm });
      this.zeichner.setzeBild(':mund', this.mund[0], false);
    }

    const def: AusdruckDef = AUSDRUECKE[this.ausdruecke.aktiv];
    this.effekte.dauernd(b === 'voll' ? (def.effekt ?? null) : null);
    if (b === 'voll') this.effekte.schritt(dt, this.modell.knochen.kopf);
    else this.effekte.leere();

    const netze: Netz[] = b === 'voll' && this.effekte.aktiv ? [...this.modell.reihenfolge, ...this.effekte.netze] : this.modell.reihenfolge;
    this.zeichner.zeichne(netze, this.ansicht(), this.hintergrund);
  }

  /** Der Ausschnitt, auf das Seitenverhältnis der Fläche erweitert (Nyu steht unten mittig). */
  ansicht(): Ansicht {
    const a = this.ansichtSoll;
    const c = this.o.flaeche;
    const v = c.width / Math.max(1, c.height);
    if (v > a.w / a.h) {
      const w = a.h * v;
      return { x: a.x - (w - a.w) / 2, y: a.y, w, h: a.h };
    }
    const h = a.w / v;
    return { x: a.x, y: a.y - (h - a.h), w: a.w, h };
  }

  /** Passt die Pixelgröße der Fläche an ihre Anzeigegröße an. */
  passeGroesseAn(): void {
    const c = this.o.flaeche;
    const dpr = Math.min(this.maxDpr, globalThis.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.clientWidth && (c.width !== w || c.height !== h)) {
      c.width = w;
      c.height = h;
    }
    this.neuZeichnen();
  }

  schliesse(): void {
    this.zu = true;
    this.stopp();
    this.beobachter?.disconnect();
    this.ruhigMedia?.removeEventListener('change', this.neuZeichnen);
    document.removeEventListener('visibilitychange', this.sichtbar);
    this.zeichner.schliesse();
  }
}
