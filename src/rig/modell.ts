// Nyus Modell: Teilbilder als Netze, die an Knochen hängen und von Verformern bewegt werden.
//
// Modellraum: die Vorlage in doppelter Auflösung (2080 × 2960), y nach unten, Ruhelage = Vorlage.
// Jeder Teil ist ein Gitter über seinem Bild. Pro Bild werden die Gitterpunkte erst im Ruheraum verformt
// (Lider, Blick, Haarschwung, Ellbogen, Schweif, Kopfdrehung über eine Kugel), dann mit der Matrix ihres
// Knochens bewegt (Hüfte → Torso → Kopf/Arme). Hier wird nur gerechnet; gezeichnet wird in gl/zeichner.ts.
//
// Richtungen: l/r meint Bildschirm-links/-rechts. Positive Drehung = im Uhrzeigersinn.

import lagenRoh from '../../teile/teile.json';
import gesicht from '../../teile/gesicht.json';
import type { Schalter, Werte } from './parameter.ts';
import type { Auslenkung } from './physik.ts';

export type Lage = { x: number; y: number; w: number; h: number };
export const LAGEN = lagenRoh as Record<string, Lage>;
export const MODELL = { breite: 2080, hoehe: 2960 };

type P = readonly [number, number];
export const PUNKTE = {
  boden: 2890,
  huefte: [1030, 1960] as P,
  nacken: [1040, 1240] as P,
  kopfMitte: [1042, 860] as P,
  kopfRadius: 470,
  schulterL: [744, 1410] as P,
  schulterR: [1360, 1410] as P,
  ellbogenL: [566, 1640] as P,
  ellbogenR: [1536, 1648] as P,
  handL: [402, 1880] as P,
  handR: [1660, 1884] as P,
  ohrL: [770, 610] as P,
  ohrR: [1320, 600] as P,
  schleife: [1470, 560] as P,
  locke: [1010, 262] as P,
  schweif: [1290, 2080] as P,
  /** Spitze des Katzenmunds (Mitte der Oberlippe) */
  mund: [1039, 1054] as P,
};

const GRAD = Math.PI / 180;
const klemme = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const weich = (a: number, b: number, v: number) => {
  const t = klemme((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------- Matrizen (a b c d e f): x' = a·x + c·y + e, y' = b·x + d·y + f
export type Mat = [number, number, number, number, number, number];
const EINS: Mat = [1, 0, 0, 1, 0, 0];
const mal = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const schieb = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];
const drehUm = (p: P, rad: number): Mat => {
  const c = Math.cos(rad), s = Math.sin(rad);
  return [c, s, -s, c, p[0] - c * p[0] + s * p[1], p[1] - s * p[0] - c * p[1]];
};
const dehnUm = (p: P, sx: number, sy: number): Mat => [sx, 0, 0, sy, p[0] * (1 - sx), p[1] * (1 - sy)];
export const wende = (m: Mat, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

// ---------------------------------------------------------------- Teile

export type Knochen = 'wurzel' | 'huefte' | 'torso' | 'kopf' | 'armL' | 'armR';
export type Kontext = {
  p: Werte;
  f: Auslenkung;
  s: Schalter;
  /** abgeleitet: Hüftversatz, Sinus/Kosinus der Kopfdrehung */
  hueftDx: number;
  sinX: number;
  cosX: number;
  sinY: number;
  cosY: number;
};

type Form = (pos: Float32Array, k: Kontext) => void;

export type TeilDef = {
  id: string;
  /** Bildname (ohne Endung); Standard = id. Mit `:` beginnend: zur Laufzeit erzeugte Textur. */
  bild?: string;
  lage?: Lage;
  knochen: Knochen;
  /** Tiefe auf der Kopfkugel (nur Kopfteile): Versatz + Anteil der Wölbung */
  tiefe?: number;
  woelb?: number;
  form?: Form;
  /** Deckkraft 0–1; 0 = wird nicht gezeichnet */
  sichtbar?: (k: Kontext) => number;
  /** Schablone: 'schreib' legt die Fläche fest, 'lies' zeichnet nur darin */
  maske?: { art: 'schreib' | 'lies'; nr: number };
  /** Ebene: Teile mit `vorn` wandern vor den Kopf, wenn die Funktion wahr ist (gehobene Arme) */
  vorn?: (k: Kontext) => boolean;
  zelle?: number;
};

export type Teil = TeilDef & {
  bild: string;
  lage: Lage;
  ruhe: Float32Array;
  pos: Float32Array;
  uv: Float32Array;
  idx: Uint16Array;
  alpha: number;
};

// --- Verformer

/** dreht Punkte um einen Drehpunkt, der Winkel wächst mit dem Abstand (Biegen: Ohren, Schweif, Locke) */
function biege(pos: Float32Array, um: P, laenge: number, winkel: (t: number) => number): void {
  for (let i = 0; i < pos.length; i += 2) {
    const dx = pos[i] - um[0], dy = pos[i + 1] - um[1];
    const t = klemme(Math.hypot(dx, dy) / laenge);
    const w = winkel(t);
    if (w === 0) continue;
    const c = Math.cos(w), s = Math.sin(w);
    pos[i] = um[0] + dx * c - dy * s;
    pos[i + 1] = um[1] + dx * s + dy * c;
  }
}

function dreheAlle(pos: Float32Array, um: P, rad: number, gewicht?: (x: number, y: number) => number): void {
  for (let i = 0; i < pos.length; i += 2) {
    const w = rad * (gewicht ? gewicht(pos[i], pos[i + 1]) : 1);
    if (w === 0) continue;
    const dx = pos[i] - um[0], dy = pos[i + 1] - um[1];
    const c = Math.cos(w), s = Math.sin(w);
    pos[i] = um[0] + dx * c - dy * s;
    pos[i + 1] = um[1] + dx * s + dy * c;
  }
}

type Auge = { iris: { cx: number; cy: number; rx: number; ry: number }; oeffnung: { x0: number; x1: number; oben: number[]; unten: number[] } };
const AUGEN = gesicht.augen as { l: Auge; r: Auge };

/** Ober- und Unterkante der Augenöffnung in Spalte x */
function kanten(a: Auge, x: number): [number, number] {
  const o = a.oeffnung;
  const u = klemme((x - o.x0) / (o.x1 - o.x0)) * (o.oben.length - 1);
  const i = Math.min(o.oben.length - 2, Math.floor(u)), r = u - i;
  return [o.oben[i] + (o.oben[i + 1] - o.oben[i]) * r, o.unten[i] + (o.unten[i + 1] - o.unten[i]) * r];
}
/** Linie, auf der sich das Auge schließt: unten (‿, ruhig) oder oben (∩, lächelnd) */
function schlusslinie(a: Auge, x: number, laecheln: number): number {
  const [yo, yu] = kanten(a, x);
  const ruhig = yu - (yu - yo) * 0.1;
  const froh = yo + (yu - yo) * 0.38;
  return ruhig + (froh - ruhig) * laecheln;
}
const offenVon = (k: Kontext, seite: 'l' | 'r') => (seite === 'l' ? k.p.augeL : k.p.augeR);

const augenweiss = (seite: 'l' | 'r'): Form => (pos, k) => {
  const a = AUGEN[seite], o = offenVon(k, seite);
  const zu = 1 - Math.min(1, o), weit = Math.max(0, o - 1);
  for (let i = 0; i < pos.length; i += 2) {
    const linie = schlusslinie(a, pos[i], k.p.laecheln);
    pos[i + 1] = linie + (pos[i + 1] - linie) * (1 - zu);
    // weit aufgerissen: nach oben und unten größer
    pos[i + 1] = a.iris.cy + (pos[i + 1] - a.iris.cy) * (1 + weit * 0.5);
  }
};
const lid = (seite: 'l' | 'r'): Form => (pos, k) => {
  const a = AUGEN[seite], o = offenVon(k, seite);
  const zu = 1 - Math.min(1, o), weit = Math.max(0, o - 1);
  for (let i = 0; i < pos.length; i += 2) {
    const [yo, yu] = kanten(a, pos[i]);
    const linie = schlusslinie(a, pos[i], k.p.laecheln);
    // die Unterkante der Wimper wandert auf die Schlusslinie; beim Lächeln wölbt sie sich mit
    pos[i + 1] += (linie - yo) * zu - (yu - yo) * 0.22 * weit;
  }
};
const iris = (seite: 'l' | 'r'): Form => (pos, k) => {
  const a = AUGEN[seite].iris;
  const g = k.p.pupille;
  const dx = k.p.blickX * a.rx * 0.5, dy = -k.p.blickY * a.ry * 0.3;
  for (let i = 0; i < pos.length; i += 2) {
    pos[i] = a.cx + (pos[i] - a.cx) * g + dx;
    pos[i + 1] = a.cy + (pos[i + 1] - a.cy) * g + dy;
  }
};
const braue = (seite: 'l' | 'r'): Form => (pos, k) => {
  const l = LAGEN[`braue_${seite}`];
  const um: P = [l.x + l.w / 2, l.y + l.h / 2];
  const hoch = seite === 'l' ? k.p.braueL : k.p.braueR;
  // böse (−1): innen tiefer; traurig (+1): innen höher
  dreheAlle(pos, um, (seite === 'l' ? -1 : 1) * k.p.braueForm * 16 * GRAD);
  for (let i = 1; i < pos.length; i += 2) pos[i] -= hoch * 26;
};

/** Haar schwingt: je weiter unten, desto mehr; links/Mitte/rechts hängen an eigenen Federn */
const vorderhaar: Form = (pos, k) => {
  const { straehneL, straehneL2, straehneR, straehneR2, pony, locke } = k.f;
  for (let i = 0; i < pos.length; i += 2) {
    const x = pos[i], y = pos[i + 1];
    const tief = klemme((y - 520) / 760);
    const l = 1 - weich(560, 800, x), r = weich(1290, 1520, x), m = 1 - l - r;
    const spitze = tief * tief;
    const w = l * (straehneL * tief + straehneL2 * spitze) + r * (straehneR * tief + straehneR2 * spitze) + m * pony * klemme((y - 420) / 500) * 0.8;
    pos[i] += w * 330;
    pos[i + 1] -= Math.abs(w) * tief * 30;
  }
  // die Locke oben biegt sich für sich
  const B = PUNKTE.locke;
  for (let i = 0; i < pos.length; i += 2) {
    const x = pos[i], y = pos[i + 1];
    if (y > B[1] + 10 || x < 840 || x > 1100) continue;
    const t = klemme((B[1] - y) / 130) * (1 - weich(1060, 1100, x)) * weich(840, 880, x);
    const c = Math.cos(locke * t), s = Math.sin(locke * t);
    const dx = x - B[0], dy = y - B[1];
    pos[i] = B[0] + dx * c - dy * s;
    pos[i + 1] = B[1] + dx * s + dy * c;
  }
};
const haarHinten: Form = (pos, k) => {
  for (let i = 0; i < pos.length; i += 2) {
    const tief = klemme((pos[i + 1] - 560) / 720);
    pos[i] += (k.f.haarHinten * tief + k.f.haarHinten2 * tief * tief) * 300;
  }
};
const ohr = (seite: 'l' | 'r'): Form => (pos, k) => {
  const v = seite === 'l' ? k.p.ohrL : k.p.ohrR;
  const aussen = seite === 'l' ? -1 : 1;
  const flach = Math.max(0, -v), spitz = Math.max(0, v);
  const feder = seite === 'l' ? k.f.ohrL : k.f.ohrR;
  const um = seite === 'l' ? PUNKTE.ohrL : PUNKTE.ohrR;
  const w = aussen * (flach * 0.6 - spitz * 0.13) + feder;
  biege(pos, um, 470, (t) => w * (0.45 + 0.55 * t));
  if (flach > 0) for (let i = 1; i < pos.length; i += 2) pos[i] += flach * 40 * klemme((um[1] - pos[i]) / 470);
};
const schleife: Form = (pos, k) => dreheAlle(pos, PUNKTE.schleife, k.f.schleife + Math.max(0, -k.p.ohrR) * 0.5 + k.f.ohrR * 0.5);
const schweif: Form = (pos, k) => biege(pos, PUNKTE.schweif, 940, (t) => (k.f.schweif + k.p.schweif * 0.45) * t + k.f.schweif2 * t * t * 0.8);

const bein: Form = (pos, k) => {
  const H = PUNKTE.huefte[1], B = PUNKTE.boden - 60;
  for (let i = 0; i < pos.length; i += 2) pos[i] += k.hueftDx * klemme((B - pos[i + 1]) / (B - H));
};
const hals: Form = (pos, k) => {
  for (let i = 0; i < pos.length; i += 2) pos[i] += k.p.kopfX * 0.7 + k.p.kopfZ * 1.2 * klemme((1300 - pos[i + 1]) / 200);
};

/** Ellbogen: alles jenseits des Ellbogens dreht sich um ihn (weicher Übergang) */
function arm(seite: 'L' | 'R', hand = false): Form {
  const S = seite === 'L' ? PUNKTE.schulterL : PUNKTE.schulterR;
  const E = seite === 'L' ? PUNKTE.ellbogenL : PUNKTE.ellbogenR;
  const Hd = seite === 'L' ? PUNKTE.handL : PUNKTE.handR;
  const ax = E[0] - S[0], ay = E[1] - S[1];
  const n = Math.hypot(ax, ay);
  const ux = ax / n, uy = ay / n;
  const vz = seite === 'L' ? 1 : -1;
  return (pos, k) => {
    const beuge = vz * (seite === 'L' ? k.p.ellbogenL : k.p.ellbogenR) * GRAD;
    const dreh = vz * (seite === 'L' ? k.p.handL : k.p.handR) * GRAD;
    if (hand && dreh !== 0) dreheAlle(pos, Hd, dreh);
    if (beuge !== 0) dreheAlle(pos, E, beuge, (x, y) => weich(-70, 70, (x - E[0]) * ux + (y - E[1]) * uy));
  };
}

const armHoch = (seite: 'L' | 'R') => (k: Kontext) => (seite === 'L' ? k.p.armL : k.p.armR) > 9;
const armVorn = (seite: 'L' | 'R') => (k: Kontext) => (seite === 'L' ? k.p.armL : k.p.armR) > 62;

const feld = (um: P, w: number, h: number): Lage => ({ x: um[0] - w / 2, y: um[1] - h / 2, w, h });
const GESICHT = { tiefe: 0.2, woelb: 0.8 };
/** Mitte des zusätzlichen Wangenrots */
export const WANGEN = { l: [815, 1052] as P, r: [1262, 1052] as P };
/** Fläche der Mund-Textur; die Mundspitze liegt bei (140, 60) darin */
export const MUND_FELD: Lage = { x: PUNKTE.mund[0] - 140, y: PUNKTE.mund[1] - 60, w: 280, h: 240 };

/** Alle Teile in Zeichenreihenfolge (hinten → vorn). */
export function teileListe(): TeilDef[] {
  const handTeile = (seite: 'L' | 'R'): TeilDef[] => {
    const s = seite.toLowerCase();
    const wahl = (k: Kontext) => (seite === 'L' ? k.s.handL : k.s.handR);
    const hat = (f: string) => LAGEN[`hand_${f}_${s}`] !== undefined;
    const liste: TeilDef[] = [
      { id: `hand_${s}`, knochen: `arm${seite}`, form: arm(seite, true), vorn: armVorn(seite), sichtbar: (k) => (wahl(k) === 'faust' || !hat(wahl(k)) ? 1 : 0) },
    ];
    for (const f of ['offen', 'zeigen'] as const)
      if (hat(f)) liste.push({ id: `hand_${f}_${s}`, knochen: `arm${seite}`, form: arm(seite, true), vorn: armVorn(seite), sichtbar: (k) => (wahl(k) === f ? 1 : 0) });
    return liste;
  };
  // Reihenfolge: offene/zeigende Hand steckt hinter dem Ärmel, die Faust liegt davor
  const armTeile = (seite: 'L' | 'R'): TeilDef[] => {
    const s = seite.toLowerCase();
    const [faust, ...andere] = handTeile(seite);
    return [
      ...andere,
      { id: `arm_${s}`, knochen: `arm${seite}`, form: arm(seite), vorn: armVorn(seite), sichtbar: (k) => (armHoch(seite)(k) ? 0 : 1) },
      { id: `arm_${s}_kontur`, knochen: `arm${seite}`, form: arm(seite), vorn: armVorn(seite), sichtbar: (k) => (armHoch(seite)(k) ? 1 : 0) },
      faust,
    ];
  };
  const auge = (s: 'l' | 'r', nr: number): TeilDef[] => [
    { id: `weiss_${s}`, knochen: 'kopf', ...GESICHT, form: augenweiss(s), maske: { art: 'schreib', nr }, zelle: 24 },
    { id: `iris_${s}`, knochen: 'kopf', ...GESICHT, form: iris(s), maske: { art: 'lies', nr }, sichtbar: (k) => 1 - k.p.stern, zelle: 40 },
    { id: `iris_stern_${s}`, bild: `:stern_${s}`, lage: LAGEN[`iris_${s}`], knochen: 'kopf', ...GESICHT, form: iris(s), maske: { art: 'lies', nr }, sichtbar: (k) => k.p.stern, zelle: 40 },
    { id: `lid_${s}`, knochen: 'kopf', ...GESICHT, form: lid(s), zelle: 24 },
    { id: `braue_${s}`, knochen: 'kopf', ...GESICHT, form: braue(s), zelle: 40 },
  ];
  return [
    { id: 'schweif', knochen: 'huefte', form: schweif, zelle: 50 },
    { id: 'haar_hinten', knochen: 'kopf', tiefe: -0.5, woelb: 0, form: haarHinten },
    { id: 'bein_l', knochen: 'wurzel', form: bein },
    { id: 'bein_r', knochen: 'wurzel', form: bein },
    { id: 'shorts', knochen: 'huefte' },
    { id: 'hals', knochen: 'torso', form: hals },
    { id: 'torso', knochen: 'torso' },
    ...armTeile('L'),
    ...armTeile('R'),
    { id: 'ohr_l', knochen: 'kopf', tiefe: -0.12, woelb: 0, form: ohr('l'), zelle: 50 },
    { id: 'ohr_r', knochen: 'kopf', tiefe: -0.12, woelb: 0, form: ohr('r'), zelle: 50 },
    { id: 'kopf', knochen: 'kopf', ...GESICHT },
    { id: 'wange_l', bild: ':wange', lage: feld(WANGEN.l, 230, 150), knochen: 'kopf', ...GESICHT, sichtbar: (k) => k.p.wangen },
    { id: 'wange_r', bild: ':wange', lage: feld(WANGEN.r, 230, 150), knochen: 'kopf', ...GESICHT, sichtbar: (k) => k.p.wangen },
    ...auge('l', 1),
    ...auge('r', 2),
    { id: 'mund', bild: ':mund', lage: MUND_FELD, knochen: 'kopf', ...GESICHT, zelle: 70 },
    { id: 'vorderhaar', knochen: 'kopf', tiefe: 0.32, woelb: 0.78, form: vorderhaar, zelle: 48 },
    { id: 'schleife', knochen: 'kopf', tiefe: 0.3, woelb: 0, form: schleife },
  ];
}

function baue(def: TeilDef): Teil {
  const lage = def.lage ?? LAGEN[def.id];
  if (!lage) throw new Error(`Nyu: keine Lage für Teil „${def.id}“`);
  const zelle = def.zelle ?? 64;
  const nx = Math.max(1, Math.round(lage.w / zelle)), ny = Math.max(1, Math.round(lage.h / zelle));
  const n = (nx + 1) * (ny + 1);
  const ruhe = new Float32Array(n * 2), uv = new Float32Array(n * 2), idx = new Uint16Array(nx * ny * 6);
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const o = (j * (nx + 1) + i) * 2;
      uv[o] = i / nx;
      uv[o + 1] = j / ny;
      ruhe[o] = lage.x + (lage.w * i) / nx;
      ruhe[o + 1] = lage.y + (lage.h * j) / ny;
    }
  let q = 0;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      idx.set([a, b, c, b, d, c], q);
      q += 6;
    }
  return { ...def, bild: def.bild ?? def.id, lage, ruhe, pos: new Float32Array(n * 2), uv, idx, alpha: 1 };
}

export class Modell {
  readonly teile: Teil[];
  /** Zeichenreihenfolge für das letzte `rechne` (Verweise in `teile`) */
  reihenfolge: Teil[] = [];
  /** Knochenmatrizen des letzten `rechne` (für Effekte, die am Kopf hängen) */
  knochen: Record<Knochen, Mat> = { wurzel: EINS, huefte: EINS, torso: EINS, kopf: EINS, armL: EINS, armR: EINS };

  constructor() {
    this.teile = teileListe().map(baue);
  }

  teil(id: string): Teil | undefined {
    return this.teile.find((t) => t.id === id);
  }

  /** Lage von Kopf und Körper für die Physik */
  quellen(p: Werte): { kopf: { x: number; y: number; r: number }; koerper: { x: number; y: number; r: number } } {
    return {
      kopf: { x: p.kopfX * 9 + p.koerperX * 9, y: -p.sprung * 260 - p.kopfY * 3, r: (p.kopfZ * 0.85 + p.koerperZ) * GRAD },
      koerper: { x: p.koerperX * 7, y: -p.sprung * 260, r: p.koerperZ * GRAD },
    };
  }

  rechne(p: Werte, f: Auslenkung, s: Schalter): void {
    const wX = (p.kopfX / 30) * 13 * GRAD, wY = (p.kopfY / 30) * 11 * GRAD;
    const k: Kontext = { p, f, s, hueftDx: p.koerperX * 7, sinX: Math.sin(wX), cosX: Math.cos(wX), sinY: Math.sin(wY), cosY: Math.cos(wY) };
    const { huefte: H, nacken: N, schulterL, schulterR } = PUNKTE;

    const wurzel = schieb(0, -p.sprung * 260);
    const huefte = mal(wurzel, mal(schieb(k.hueftDx, 0), drehUm(H, p.koerperZ * 0.35 * GRAD)));
    const torso = mal(huefte, mal(drehUm(H, (p.koerperZ * 0.65 + p.koerperX * 0.3) * GRAD), dehnUm(H, 1 + p.atem * 0.006, 1 + p.atem * 0.013 + p.koerperY * 0.004)));
    const kopf = mal(torso, mal(schieb(p.kopfX * 1.1, -p.kopfY * 0.6), drehUm(N, p.kopfZ * 0.85 * GRAD)));
    const armL = mal(torso, drehUm(schulterL, (p.armL + p.atem * 1.2) * GRAD));
    const armR = mal(torso, drehUm(schulterR, -(p.armR + p.atem * 1.2) * GRAD));
    this.knochen = { wurzel, huefte, torso, kopf, armL, armR };

    const [cx, cy] = PUNKTE.kopfMitte, R = PUNKTE.kopfRadius;
    const hinten: Teil[] = [], vorn: Teil[] = [];
    for (const t of this.teile) {
      t.alpha = t.sichtbar ? klemme(t.sichtbar(k)) : 1;
      (t.vorn?.(k) ? vorn : hinten).push(t);
      if (t.alpha <= 0) continue;
      t.pos.set(t.ruhe);
      t.form?.(t.pos, k);
      if (t.tiefe !== undefined) {
        const tiefe = t.tiefe, woelb = t.woelb ?? 0;
        for (let i = 0; i < t.pos.length; i += 2) {
          const nx = (t.pos[i] - cx) / R, ny = (t.pos[i + 1] - cy) / R;
          const z = tiefe + (woelb ? woelb * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) : 0);
          t.pos[i] = cx + R * (nx * k.cosX + z * k.sinX);
          t.pos[i + 1] = cy + R * (ny * k.cosY - z * k.sinY);
        }
      }
      const m = this.knochen[t.knochen];
      for (let i = 0; i < t.pos.length; i += 2) {
        const x = t.pos[i], y = t.pos[i + 1];
        t.pos[i] = m[0] * x + m[2] * y + m[4];
        t.pos[i + 1] = m[1] * x + m[3] * y + m[5];
      }
    }
    this.reihenfolge = hinten.concat(vorn);
  }
}
