import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LAGEN, Modell, PUNKTE } from '../src/rig/modell.ts';
import { mundKanten } from '../src/rig/mund.ts';
import { PARAMETER, PARAM_NAMEN, begrenze, begrenzeAlle, grundwerte, type Schalter } from '../src/rig/parameter.ts';
import { FEDER_NAMEN, Physik } from '../src/rig/physik.ts';
import { Effekte } from '../src/rig/effekte.ts';

const ruhe = () => new Physik().aus;
const faust: Schalter = { handL: 'faust', handR: 'faust' };
const mitte = (pos: Float32Array) => {
  let x = 0, y = 0;
  for (let i = 0; i < pos.length; i += 2) (x += pos[i]), (y += pos[i + 1]);
  return [x / (pos.length / 2), y / (pos.length / 2)];
};
const hoehe = (pos: Float32Array) => {
  let a = Infinity, b = -Infinity;
  for (let i = 1; i < pos.length; i += 2) (a = Math.min(a, pos[i])), (b = Math.max(b, pos[i]));
  return b - a;
};

describe('Parameter', () => {
  it('begrenzt auf den Wertebereich und fängt Unsinn ab', () => {
    expect(begrenze('kopfX', 99)).toBe(30);
    expect(begrenze('augeL', -1)).toBe(0);
    expect(begrenze('mundOffen', NaN)).toBe(0);
    expect(begrenzeAlle({ armL: 500 }).armL).toBe(PARAMETER.armL.max);
  });
  it('hat für jeden Parameter einen Standard im Bereich', () => {
    for (const n of PARAM_NAMEN) expect(PARAMETER[n].std).toBeGreaterThanOrEqual(PARAMETER[n].min), expect(PARAMETER[n].std).toBeLessThanOrEqual(PARAMETER[n].max);
  });
});

describe('Modell', () => {
  it('hat zu jedem Teil ein Bild und eine Lage', () => {
    const m = new Modell();
    for (const t of m.teile) {
      expect(t.lage.w, t.id).toBeGreaterThan(0);
      if (!t.bild.startsWith(':')) expect(existsSync(`teile/${t.bild}.webp`), t.bild).toBe(true);
      expect(Math.max(...t.idx)).toBeLessThan(t.pos.length / 2);
    }
    for (const id of ['hand_offen_l', 'hand_offen_r', 'hand_zeigen_l', 'hand_zeigen_r']) expect(m.teil(id), id).toBeDefined();
  });

  it('lässt in Ruhe alles genau dort, wo die Vorlage es hat', () => {
    const m = new Modell();
    m.rechne(grundwerte(), ruhe(), faust);
    for (const t of m.teile) {
      if (t.alpha <= 0) continue;
      for (let i = 0; i < t.pos.length; i++) expect(Math.abs(t.pos[i] - t.ruhe[i]), t.id).toBeLessThan(0.01);
    }
  });

  it('dreht den Kopf: das Gesicht wandert weiter als das Hinterhaar', () => {
    const m = new Modell();
    m.rechne({ ...grundwerte(), kopfX: 30 }, ruhe(), faust);
    const dx = (id: string) => mitte(m.teil(id)!.pos)[0] - mitte(m.teil(id)!.ruhe)[0];
    expect(dx('mund')).toBeGreaterThan(60);
    expect(dx('haar_hinten')).toBeLessThan(-10);
    expect(dx('vorderhaar')).toBeGreaterThan(dx('kopf') - 1);
  });

  it('schließt die Augen einzeln und bewegt die Iris mit dem Blick', () => {
    const m = new Modell();
    m.rechne({ ...grundwerte(), augeL: 0, blickX: 1 }, ruhe(), faust);
    expect(hoehe(m.teil('weiss_l')!.pos)).toBeLessThan(100); // nur noch der Bogen der Schlusslinie
    expect(hoehe(m.teil('weiss_r')!.pos)).toBeGreaterThan(200);
    expect(mitte(m.teil('iris_r')!.pos)[0] - mitte(m.teil('iris_r')!.ruhe)[0]).toBeGreaterThan(20);
  });

  it('hebt den Arm um die Schulter, wechselt auf die Konturfassung und holt ihn nach vorn', () => {
    const m = new Modell();
    m.rechne({ ...grundwerte(), armL: 90 }, ruhe(), { handL: 'offen', handR: 'faust' });
    expect(m.teil('arm_l')!.alpha).toBe(0);
    expect(m.teil('arm_l_kontur')!.alpha).toBe(1);
    expect(m.teil('hand_l')!.alpha).toBe(0);
    expect(m.teil('hand_offen_l')!.alpha).toBe(1);
    expect(mitte(m.teil('hand_offen_l')!.pos)[1]).toBeLessThan(PUNKTE.schulterL[1]);
    const ordnung = m.reihenfolge.map((t) => t.id);
    expect(ordnung.indexOf('arm_l_kontur')).toBeGreaterThan(ordnung.indexOf('vorderhaar'));
    expect(ordnung.indexOf('arm_r')).toBeLessThan(ordnung.indexOf('kopf'));
  });

  it('lässt die Füße beim Wiegen am Boden', () => {
    const m = new Modell();
    m.rechne({ ...grundwerte(), koerperX: 10 }, ruhe(), faust);
    const b = m.teil('bein_l')!;
    let unten = 0;
    for (let i = 0; i < b.pos.length; i += 2) if (b.ruhe[i + 1] > LAGEN.bein_l.y + LAGEN.bein_l.h - 1) unten = Math.max(unten, Math.abs(b.pos[i] - b.ruhe[i]));
    expect(unten).toBeLessThan(0.01);
    expect(mitte(m.teil('shorts')!.pos)[0] - mitte(m.teil('shorts')!.ruhe)[0]).toBeGreaterThan(40);
  });
});

describe('Physik', () => {
  it('schwingt nach einem Ruck nach und kommt wieder zur Ruhe', () => {
    const p = new Physik();
    const q = (x: number) => ({ kopf: { x, y: 0, r: 0 }, koerper: { x, y: 0, r: 0 } });
    p.schritt(1 / 60, q(0));
    let groesste = 0;
    for (let i = 0; i < 12; i++) groesste = Math.max(groesste, Math.abs(p.schritt(1 / 60, q(i * 25)).straehneL));
    expect(groesste).toBeGreaterThan(0.05);
    for (let i = 0; i < 600; i++) p.schritt(1 / 60, q(300));
    for (const n of FEDER_NAMEN) expect(Math.abs(p.aus[n]), n).toBeLessThan(0.002);
  });
  it('bleibt in den Grenzen, auch bei wilden Eingaben und langen Pausen', () => {
    const p = new Physik();
    for (let i = 0; i < 300; i++) {
      const v = Math.sin(i * 1.7) * 4000;
      const a = p.schritt(i % 50 === 0 ? 3 : 1 / 30, { kopf: { x: v, y: -v, r: Math.sin(i) * 3 }, koerper: { x: v, y: v, r: 1 } });
      for (const n of FEDER_NAMEN) expect(Number.isFinite(a[n]) && Math.abs(a[n]) <= 0.61, n).toBe(true);
    }
  });
});

describe('Mund', () => {
  it('ist zu eine Linie und geht stufenlos auf', () => {
    expect(mundKanten(0, 0).h).toBe(0);
    const klein = mundKanten(0.3, 0.5), gross = mundKanten(1, 0.5);
    expect(gross.h).toBeGreaterThan(klein.h);
    const k = mundKanten(0.7, 1);
    k.oben.forEach(([x, y], i) => {
      expect(k.unten[i][1]).toBeGreaterThanOrEqual(y - 0.001);
      expect(k.oben[k.oben.length - 1 - i][0]).toBeCloseTo(-x, 6);
    });
  });
  it('wird beim „o" schmal und beim Lachen breit', () => {
    expect(mundKanten(0.6, -1).w).toBeLessThan(mundKanten(0.6, 0).w);
    expect(mundKanten(0.6, 1).w).toBeGreaterThan(mundKanten(0.6, 0).w);
  });
});

describe('Effekte', () => {
  it('entstehen, hängen am Kopf und vergehen wieder', () => {
    let s = 7;
    const e = new Effekte(() => ((s = (s * 16807) % 2147483647) / 2147483647));
    e.stoss('herzen', true);
    e.schritt(0.8, [1, 0, 0, 1, 100, 0]);
    const lebend = e.netze.filter((n) => n.alpha > 0);
    expect(lebend.length).toBeGreaterThan(3);
    expect(lebend.every((n) => n.pos.every(Number.isFinite))).toBe(true);
    for (let i = 0; i < 40; i++) e.schritt(0.1, [1, 0, 0, 1, 0, 0]);
    expect(e.aktiv).toBe(false);
  });
});
