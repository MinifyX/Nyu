import { describe, expect, it } from 'vitest';
import { PARAMETER, PARAM_NAMEN, begrenze, grundwerte, type Schalter } from '../src/rig/parameter.ts';
import { AUSDRUECKE, AUSDRUCK_NAMEN, Ausdruck } from '../src/steuerung/ausdruck.ts';
import { GESTEN, GESTEN_NAMEN, Gesten } from '../src/steuerung/gesten.ts';
import { Leben } from '../src/steuerung/leben.ts';
import { Glaetter, ausGesicht, ausSpektrum, kopfAusPunkten, type Punkt } from '../src/verfolgung/abbildung.ts';

const zufall = () => {
  let s = 42;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
};

describe('Ausdrücke', () => {
  it('blenden weich ein und wieder aus', () => {
    const a = new Ausdruck();
    a.setze('glitzer');
    const w = grundwerte();
    a.schritt(0.05, w);
    expect(w.stern).toBeGreaterThan(0);
    expect(w.stern).toBeLessThan(1);
    const voll = grundwerte();
    a.schritt(1, voll);
    expect(voll.stern).toBe(1);
    a.setze('neutral');
    const weg = grundwerte();
    a.schritt(1, weg);
    expect(weg).toEqual(grundwerte());
  });
  it('lassen Blinzeln und Tracking an den Augen weiter zu', () => {
    const a = new Ausdruck();
    a.setze('laecheln');
    const w = { ...grundwerte(), augeL: 0 };
    a.schritt(1, w);
    expect(w.augeL).toBe(0);
    expect(w.augeR).toBeCloseTo(AUSDRUECKE.laecheln.werte.augeR!, 5);
  });
  it('nennen nur gültige Werte', () => {
    for (const n of AUSDRUCK_NAMEN) for (const [k, v] of Object.entries(AUSDRUECKE[n].werte)) expect(begrenze(k as keyof typeof PARAMETER, v), `${n}.${k}`).toBe(v);
  });
});

describe('Gesten', () => {
  it('laufen ab, bleiben im Wertebereich und geben danach alles frei', () => {
    for (const n of GESTEN_NAMEN) {
      const g = new Gesten();
      g.spiele(n);
      let bewegt = false;
      for (let t = 0; t < GESTEN[n].dauer + 0.2; t += 1 / 30) {
        const w = grundwerte();
        const s: Schalter = { handL: 'faust', handR: 'faust' };
        g.schritt(1 / 30, w, s);
        for (const k of PARAM_NAMEN) {
          expect(Number.isFinite(w[k]), `${n}.${k}`).toBe(true);
          if (Math.abs(w[k] - PARAMETER[k].std) > 0.01) bewegt = true;
        }
      }
      expect(bewegt, n).toBe(true);
      expect(g.aktiv, n).toBeNull();
    }
  });
  it('winken mit offener Hand und melden ihren Effekt', () => {
    const g = new Gesten();
    const s: Schalter = { handL: 'faust', handR: 'faust' };
    g.spiele('winken');
    for (let i = 0; i < 30; i++) g.schritt(1 / 30, grundwerte(), s);
    expect(s.handL).toBe('offen');
    const gemeldet: string[] = [];
    g.beiEffekt = (a) => gemeldet.push(a);
    g.spiele('jubeln');
    for (let i = 0; i < 30; i++) g.schritt(1 / 30, grundwerte(), s);
    expect(gemeldet).toEqual(['funkeln']);
  });
});

describe('Eigenleben', () => {
  it('blinzelt von selbst und atmet', () => {
    const l = new Leben(zufall());
    let zu = 0, atemMin = 1, atemMax = 0;
    for (let i = 0; i < 60 * 20; i++) {
      const w = grundwerte();
      l.schritt(1 / 60, w, {});
      if (w.augeL < 0.2) zu++;
      atemMin = Math.min(atemMin, w.atem);
      atemMax = Math.max(atemMax, w.atem);
    }
    expect(zu).toBeGreaterThan(3);
    expect(zu).toBeLessThan(200);
    expect(atemMax - atemMin).toBeGreaterThan(0.9);
  });
  it('hält den Kopf still, wenn jemand führt', () => {
    const l = new Leben(zufall());
    l.gefuehrt = true;
    l.blinzeltSelbst = false;
    for (let i = 0; i < 300; i++) {
      const w = grundwerte();
      l.schritt(1 / 60, w, {});
      expect([w.kopfX, w.kopfY, w.kopfZ, w.blickX, w.augeL]).toEqual([0, 0, 0, 0, 1]);
    }
  });
});

/** Ein grobes Gesicht aus Punkten: Mitte (0.5, 0.5), gedreht/geneigt nach Wunsch. */
function gesicht(neigenGrad = 0, naseQuer = 0, naseHoch = 0): Punkt[] {
  const p: Punkt[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  const r = (neigenGrad * Math.PI) / 180;
  const setze = (i: number, x: number, y: number) => (p[i] = { x: 0.5 + (x * Math.cos(r) - y * Math.sin(r)) / (4 / 3), y: 0.5 + x * Math.sin(r) + y * Math.cos(r) });
  setze(33, -0.06, -0.03);
  setze(263, 0.06, -0.03);
  setze(234, -0.1, 0);
  setze(454, 0.1, 0);
  setze(10, 0, -0.14);
  setze(152, 0, 0.14);
  setze(1, naseQuer, 0.017 + naseHoch);
  return p;
}

describe('Tracking-Abbildung', () => {
  it('liest geradeaus als Null', () => {
    const { werte } = ausGesicht(gesicht(), {}, null);
    expect(werte.kopfX).toBeCloseTo(0, 5);
    expect(werte.kopfZ).toBeCloseTo(0, 5);
    expect(werte.augeL).toBeGreaterThanOrEqual(1);
    expect(werte.mundOffen).toBe(0);
  });
  it('spiegelt: Kopf zur eigenen linken Schulter → Nyu neigt sich im Bild nach links', () => {
    const null0 = kopfAusPunkten(gesicht());
    // linke Schulter des Menschen ist im Kamerabild rechts: die Augenlinie fällt nach rechts ab
    const geneigt = ausGesicht(gesicht(15), {}, null0).werte;
    expect(geneigt.kopfZ).toBeCloseTo(-15, 1);
    const gedreht = ausGesicht(gesicht(0, 0.04), {}, null0).werte;
    expect(gedreht.kopfX!).toBeLessThan(-10);
    const hoch = ausGesicht(gesicht(0, 0, -0.03), {}, null0).werte;
    expect(hoch.kopfY!).toBeGreaterThan(5);
  });
  it('übersetzt Blinzeln, Mund und Lächeln', () => {
    const w = ausGesicht(gesicht(), { eyeBlinkLeft: 0.9, jawOpen: 0.5, mouthSmileLeft: 0.8, mouthSmileRight: 0.8 }, null).werte;
    expect(w.augeL).toBe(0);
    expect(w.augeR).toBeGreaterThan(0.9);
    expect(w.mundOffen).toBeGreaterThan(0.7);
    expect(w.mundForm).toBeGreaterThan(0.8);
    expect(ausGesicht(gesicht(), { mouthPucker: 0.8 }, null).werte.mundForm).toBeLessThan(-0.8);
  });
  it('glättet, ohne zu überschwingen', () => {
    const g = new Glaetter();
    g.schritt(0, { kopfX: 0 });
    const a = g.schritt(1 / 30, { kopfX: 10 }).kopfX!;
    expect(a).toBeGreaterThan(2);
    expect(a).toBeLessThan(10);
    for (let i = 0; i < 60; i++) g.schritt(1 / 30, { kopfX: 10 });
    expect(g.schritt(1 / 30, { kopfX: 10 }).kopfX).toBeCloseTo(10, 3);
  });
  it('öffnet den Mund nur bei Stimme und formt ihn nach der Klangfarbe', () => {
    const band = (von: number, bis: number, db: number) => Float32Array.from({ length: 512 }, (_, i) => ((i + 0.5) * (24000 / 512) >= von && (i + 0.5) * (24000 / 512) < bis ? db : -110));
    expect(ausSpektrum(band(0, 24000, -110), 48000).laut).toBe(0);
    const dunkel = ausSpektrum(band(200, 800, -35), 48000), hell = ausSpektrum(band(1500, 3500, -35), 48000);
    expect(dunkel.laut).toBeGreaterThan(0.5);
    expect(dunkel.form).toBeLessThan(0);
    expect(hell.form).toBeGreaterThan(0.5);
  });
});
