// Nyus Rig (Wunsch 04.12.2026: „komplettes Rig, jede Animation selbst animieren“). Nyu ist in Einzelteile
// zerlegt (../nyu/rig/*.webp, aus zwei Teilebögen freigestellt) und hängt an einem Skelett: Hüfte → Torso →
// Kopf/Arme/Hände, Hüfte → Beine/Schweif. Hier stehen nur Daten und Rechnungen ohne Oberfläche, damit sie
// getestet werden können; gezeichnet und abgespielt wird in komponenten/nyu-figur.tsx.
//
// Welt-Einheiten: etwa Pixel des Original-Bogens (Nyu stehend ≈ 460 hoch), y nach unten, Ursprung = Hüfte.
// Jeder Knoten sitzt mit seinem Drehpunkt an (x, y) relativ zum Drehpunkt des Elternknotens; Drehungen
// vererben sich. Ein Bild wird mit seinem Ankerpunkt (ax, ay, in Bildpixeln) auf den Drehpunkt gelegt und
// mit s skaliert (nur das Bild, nicht die Kinder). Zeichenreihenfolge = Reihenfolge der Kinder.

export type Bild = {
  bild: string;
  ax: number;
  ay: number;
  s: number;
  /** feste Grunddrehung des Bilds in Grad (z. B. offene Hand am erhobenen Arm) */
  r0?: number;
};

export type Knoten = {
  id: string;
  x: number;
  y: number;
  bild?: Bild;
  /** Austauschbare Bilder (Augen, Mund, Hände); `standard` ist zu Beginn sichtbar */
  varianten?: Record<string, Bild>;
  standard?: string;
  kinder?: Knoten[];
};

// ---------------------------------------------------------------- Skelett

const KS = 0.92; // Kopfteile
const AUGE = 0.74; // Augen vom ersten Bogen
const AUGE2 = 0.4; // Augen vom zweiten Bogen (dort größer gezeichnet)
const MUND = 0.62;
const MUND2 = 0.3;
const HAND = 0.36;

const auge = (seite: 'l' | 'r'): Record<string, Bild> => ({
  offen: { bild: `auge-offen-${seite}`, ax: 37, ay: 36, s: AUGE },
  halb: { bild: `auge-halb-${seite}`, ax: 39, ay: 34, s: AUGE },
  froh: { bild: `auge-froh-${seite}`, ax: 35, ay: 26, s: AUGE },
  zu: { bild: `auge-schlaf-${seite}`, ax: 35, ay: 26, s: AUGE },
  stern: { bild: `auge-stern-${seite}`, ax: 70, ay: 70, s: AUGE2 },
  zwinker: { bild: `auge-zwinker-${seite}`, ax: 63, ay: 60, s: AUGE2 },
  staunen: { bild: `auge-staunen-${seite}`, ax: 71, ay: 70, s: AUGE2 },
});

const hand = (seite: 'l' | 'r'): Record<string, Bild> => ({
  faust: { bild: `faust-${seite}`, ax: 45, ay: 14, s: HAND },
  winken: { bild: `hand-winken-${seite}`, ax: 60, ay: 96, s: HAND, r0: seite === 'r' ? 150 : -150 },
  pfote: { bild: `pfote-${seite}`, ax: 44, ay: 50, s: HAND, r0: seite === 'r' ? 140 : -140 },
  ...(seite === 'r' ? { zeigen: { bild: 'hand-zeigen', ax: 50, ay: 104, s: HAND, r0: 180 } } : {}),
});

/** Arm: Ärmel hängt an der Schulter, die Hand am Handgelenk (Ärmelsaum). */
const arm = (seite: 'l' | 'r', x: number): Knoten => ({
  id: `arm_${seite}`,
  x,
  y: -112,
  bild:
    seite === 'l'
      ? { bild: 'aermel-l', ax: 82, ay: 14, s: 0.66 }
      : { bild: 'aermel-r', ax: 30, ay: 14, s: 0.66 },
  kinder: [
    {
      id: `hand_${seite}`,
      x: seite === 'l' ? -27 : 27,
      y: 98,
      varianten: hand(seite),
      standard: 'faust',
    },
  ],
});

export const RIG: Knoten = {
  id: 'huefte',
  x: 0,
  y: 0,
  kinder: [
    { id: 'schweif', x: 34, y: 6, bild: { bild: 'schweif', ax: 22, ay: 214, s: 0.52 } },
    { id: 'bein_l', x: -24, y: 8, bild: { bild: 'bein-l', ax: 56, ay: 14, s: 0.5 } },
    { id: 'bein_r', x: 24, y: 8, bild: { bild: 'bein-r', ax: 54, ay: 14, s: 0.5 } },
    { id: 'shorts', x: 0, y: -14, bild: { bild: 'shorts', ax: 122, ay: 12, s: 0.6 } },
    {
      id: 'torso',
      x: 0,
      y: 0,
      kinder: [
        { id: 'rumpf', x: 0, y: 0, bild: { bild: 'torso', ax: 131, ay: 186, s: 0.7 } },
        {
          id: 'kopf',
          x: 0,
          y: -118,
          kinder: [
            { id: 'haar_hinten', x: 0, y: -80, bild: { bild: 'haar-hinten', ax: 125, ay: 118, s: 0.9 } },
            { id: 'ohr_l', x: -50, y: -128, bild: { bild: 'ohr-l', ax: 66, ay: 118, s: 0.62 } },
            { id: 'ohr_r', x: 50, y: -128, bild: { bild: 'ohr-r', ax: 48, ay: 118, s: 0.62 } },
            { id: 'gesicht', x: 0, y: -74, bild: { bild: 'kopf', ax: 96, ay: 92, s: KS } },
            { id: 'wange_l', x: -46, y: -40, bild: { bild: 'wange-l', ax: 29, ay: 22, s: 0.55 } },
            { id: 'wange_r', x: 46, y: -40, bild: { bild: 'wange-r', ax: 28, ay: 22, s: 0.55 } },
            { id: 'auge_l', x: -37, y: -50, varianten: auge('l'), standard: 'offen' },
            { id: 'auge_r', x: 37, y: -50, varianten: auge('r'), standard: 'offen' },
            {
              id: 'mund',
              x: 0,
              y: -22,
              varianten: {
                laecheln: { bild: 'mund-laecheln', ax: 23, ay: 12, s: MUND },
                offen: { bild: 'mund-offen', ax: 26, ay: 16, s: MUND },
                o: { bild: 'mund-o', ax: 16, ay: 19, s: MUND },
                katze: { bild: 'mund-katze', ax: 24, ay: 13, s: MUND },
                zahn: { bild: 'mund-zahn', ax: 57, ay: 28, s: MUND2 },
                schmoll: { bild: 'mund-schmoll', ax: 35, ay: 18, s: MUND2 },
                ogross: { bild: 'mund-o-gross', ax: 32, ay: 34, s: MUND2 },
                zahnzu: { bild: 'mund-zahn-zu', ax: 56, ay: 20, s: MUND2 },
              },
              standard: 'katze',
            },
            { id: 'straehne_l', x: -66, y: -126, bild: { bild: 'straehne-l', ax: 70, ay: 16, s: 0.56 } },
            { id: 'straehne_r', x: 66, y: -126, bild: { bild: 'straehne-r', ax: 52, ay: 16, s: 0.56 } },
            { id: 'pony', x: 0, y: -168, bild: { bild: 'pony', ax: 92, ay: 22, s: 0.86 } },
            { id: 'schleife', x: 58, y: -128, bild: { bild: 'schleife', ax: 55, ay: 62, s: 0.42 } },
          ],
        },
        arm('r', 62),
        arm('l', -62),
      ],
    },
  ],
};

/** Alle Knoten-IDs in Zeichenreihenfolge. */
export function knotenIds(k: Knoten = RIG): string[] {
  return [k.id, ...(k.kinder ?? []).flatMap((kind) => knotenIds(kind))];
}

/** Alle Bildnamen, die das Rig braucht. */
export function bildnamen(k: Knoten = RIG): string[] {
  const eigene = [k.bild?.bild, ...Object.values(k.varianten ?? {}).map((v) => v.bild)].filter(
    (b): b is string => !!b,
  );
  return [...new Set([...eigene, ...(k.kinder ?? []).flatMap((kind) => bildnamen(kind))])];
}

/** Weg vom Wurzelknoten zum Knoten (für Weltbewegung der Vorfahren). */
export function vorfahren(id: string, k: Knoten = RIG, weg: string[] = []): string[] | null {
  if (k.id === id) return weg;
  for (const kind of k.kinder ?? []) {
    const w = vorfahren(id, kind, [...weg, k.id]);
    if (w) return w;
  }
  return null;
}

// ---------------------------------------------------------------- Bewegung

/** Ein Schlüsselbild: t (0–1), Drehung r (Grad), Versatz dx/dy (Welt), Dehnung sx/sy, Kurve e bis zum nächsten. */
export type Schluessel = {
  t: number;
  r?: number;
  dx?: number;
  dy?: number;
  sx?: number;
  sy?: number;
  e?: string;
};
export type Spur = Schluessel[];
type Wert = 'r' | 'dx' | 'dy' | 'sx' | 'sy';
const GRUND: Record<Wert, number> = { r: 0, dx: 0, dy: 0, sx: 1, sy: 1 };

/** Wert einer Spur zur Zeit t (linear zwischen Schlüsseln, fehlende Werte gelten weiter). */
export function wertBei(spur: Spur | undefined, t: number, w: Wert): number {
  if (!spur || spur.length === 0) return GRUND[w];
  const mit = spur.filter((s) => s[w] !== undefined);
  if (mit.length === 0) return GRUND[w];
  if (t <= mit[0].t) return mit[0][w]!;
  for (let i = 1; i < mit.length; i++) {
    const a = mit[i - 1];
    const b = mit[i];
    if (t <= b.t) {
      const u = b.t === a.t ? 1 : (t - a.t) / (b.t - a.t);
      // weich statt linear, damit die Physik keine Knicke sieht
      const g = u * u * (3 - 2 * u);
      return a[w]! + (b[w]! - a[w]!) * g;
    }
  }
  return mit[mit.length - 1][w]!;
}

/** Ausdruck zu einem Zeitpunkt: Augen, Mund, Hände. */
export type Ausdruck = {
  t: number;
  augen?: string;
  auge_l?: string;
  auge_r?: string;
  mund?: string;
  hand_l?: string;
  hand_r?: string;
};

export type Animation = {
  dauer: number;
  schleife?: boolean;
  spuren: Record<string, Spur>;
  ausdruck?: Ausdruck[];
};

// ---------------------------------------------------------------- Nachschwingen (Haare, Ohren, Schweif)

export type Feder = {
  /** Steifigkeit und Dämpfung der Feder */
  k: number;
  d: number;
  /** wie stark Drehung bzw. waagerechte/senkrechte Beschleunigung der Vorfahren den Teil auslenkt */
  dreh: number;
  quer: number;
  hoch: number;
  /** größte Auslenkung in Grad */
  max: number;
};

/** Teile, die nicht animiert werden, sondern der Bewegung ihrer Vorfahren nachschwingen. */
export const FEDERN: Record<string, Feder> = {
  pony: { k: 260, d: 14, dreh: 0.5, quer: 0.05, hoch: 0, max: 9 },
  straehne_l: { k: 140, d: 9, dreh: 0.9, quer: 0.12, hoch: 0.04, max: 22 },
  straehne_r: { k: 140, d: 9, dreh: 0.9, quer: 0.12, hoch: -0.04, max: 22 },
  haar_hinten: { k: 300, d: 16, dreh: 0.3, quer: 0.03, hoch: 0, max: 5 },
  ohr_l: { k: 320, d: 11, dreh: 0.6, quer: 0.06, hoch: -0.08, max: 16 },
  ohr_r: { k: 320, d: 11, dreh: 0.6, quer: 0.06, hoch: 0.08, max: 16 },
  schleife: { k: 220, d: 10, dreh: 0.6, quer: 0.08, hoch: 0.05, max: 14 },
  schweif: { k: 90, d: 6, dreh: 0.8, quer: 0.18, hoch: 0.05, max: 26 },
};

const SCHRITTE = 120; // Abtastungen pro Animation für die Feder
const PROBEN = 32; // daraus erzeugte Schlüsselbilder

/**
 * Lässt einen Teil der Bewegung seiner Vorfahren nachschwingen: eine gedämpfte Feder, angestoßen von
 * Drehbeschleunigung und Beschleunigung der Vorfahren. Gibt eine Spur mit Drehung zurück, die zur
 * eigenen Spur des Teils addiert wird.
 */
export function nachschwingen(
  anim: Animation,
  id: string,
  feder: Feder = FEDERN[id],
  weg: string[] = vorfahren(id) ?? [],
): Spur {
  const sek = anim.dauer / 1000;
  const dt = sek / SCHRITTE;
  const welt = (t: number) => {
    let r = 0;
    let x = 0;
    let y = 0;
    for (const v of weg) {
      r += wertBei(anim.spuren[v], t, 'r');
      x += wertBei(anim.spuren[v], t, 'dx');
      y += wertBei(anim.spuren[v], t, 'dy');
    }
    return { r, x, y };
  };
  // Geschwindigkeiten an jedem Schritt, daraus Beschleunigungen
  const tAt = (i: number) => Math.min(1, Math.max(0, i / SCHRITTE));
  const pos = Array.from({ length: SCHRITTE + 3 }, (_, i) => welt(tAt(i - 1)));
  let phi = 0;
  let om = 0;
  const werte: number[] = [];
  // bei Schleifen zweimal durchlaufen, damit Anfang und Ende zusammenpassen
  const runden = anim.schleife ? 2 : 1;
  for (let runde = 0; runde < runden; runde++) {
    werte.length = 0;
    for (let i = 0; i <= SCHRITTE; i++) {
      const a = pos[i];
      const b = pos[i + 1];
      const c = pos[i + 2];
      const ar = (c.r - 2 * b.r + a.r) / (dt * dt);
      const ax = (c.x - 2 * b.x + a.x) / (dt * dt);
      const ay = (c.y - 2 * b.y + a.y) / (dt * dt);
      const anstoss = -feder.dreh * ar - feder.quer * ax - feder.hoch * ay;
      // halbimplizit integriert, in kleinen Unterschritten (stabil bei steifen Federn)
      for (let u = 0; u < 4; u++) {
        const h = dt / 4;
        om += (-feder.k * phi - feder.d * om + anstoss) * h;
        phi += om * h;
      }
      werte.push(Math.max(-feder.max, Math.min(feder.max, phi)));
    }
  }
  return Array.from({ length: PROBEN + 1 }, (_, j) => {
    const t = j / PROBEN;
    return { t, r: Math.round(werte[Math.round(t * SCHRITTE)] * 100) / 100 };
  });
}

/** Zwei Drehspuren addieren (eigene Spur + Nachschwingen). */
export function addiere(a: Spur | undefined, b: Spur): Spur {
  if (!a) return b;
  const zeiten = [...new Set([...a.map((s) => s.t), ...b.map((s) => s.t)])].sort((x, y) => x - y);
  return zeiten.map((t) => ({
    t,
    r: wertBei(a, t, 'r') + wertBei(b, t, 'r'),
    dx: wertBei(a, t, 'dx'),
    dy: wertBei(a, t, 'dy'),
    sx: wertBei(a, t, 'sx'),
    sy: wertBei(a, t, 'sy'),
  }));
}

/** Spur → Schlüsselbilder für element.animate (transform), fehlende Werte gelten weiter. */
export function zuKeyframes(spur: Spur): Keyframe[] {
  const zuletzt: Record<Wert, number> = { ...GRUND };
  const sortiert = [...spur].sort((a, b) => a.t - b.t);
  if (sortiert[0]?.t !== 0) sortiert.unshift({ t: 0 });
  if (sortiert[sortiert.length - 1].t !== 1) sortiert.push({ t: 1 });
  return sortiert.map((s) => {
    for (const w of ['r', 'dx', 'dy', 'sx', 'sy'] as Wert[]) if (s[w] !== undefined) zuletzt[w] = s[w]!;
    const k: Keyframe = {
      offset: s.t,
      transform: `translate(${zuletzt.dx}px, ${zuletzt.dy}px) rotate(${zuletzt.r}deg) scale(${zuletzt.sx}, ${zuletzt.sy})`,
    };
    if (s.e) k.easing = s.e;
    return k;
  });
}
