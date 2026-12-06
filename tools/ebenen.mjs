// Zerlegt die erzeugten Ebenenbilder (kunst/roh) in Teile, richtet sie an der Vorlage aus und schreibt
// sie in Modellauflösung nach teile/ samt teile/teile.json (Lage im Modellraum).
// Modellraum: Ausschnitt der Vorlage (840,40 – 1040×1480) in doppelter Auflösung = 2080×2960.
// Aufruf: node tools/ebenen.mjs [nur-diese-ids …]
import sharp from 'sharp';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { freistellen, flaechen, ausschneiden, alsSharp } from './freistellen.mjs';
import { ausrichten, ausrichtenAugen } from './ausrichten.mjs';

import { VORLAGE, M } from './ebenen-konst.mjs';
const K = 880 / 3312, B = 940 / 2880;
const KOPF = { x0: 40, y0: 0, x1: 1000, y1: 740 };
const UNTEN = { x0: 60, y0: 520, x1: 1040, y1: 1480 };

// wahl: welche Fläche(n) – nach Größe sortiert, dann nach x. ziel: 'vorlage' oder id eines fertigen Teils.
const EBENEN = [
  { datei: 'k2-gesicht', nom: K, bereich: KOPF, augen: { x0: 300, y0: 380, x1: 740, y1: 560 }, teile: ['gesicht_voll'] },
  { datei: 'k1-gesicht-leer', nom: K, bereich: KOPF, ziel: 'gesicht_voll', teile: ['kopf'] },
  { datei: 'k3-vorderhaar', nom: K, bereich: KOPF, teile: ['vorderhaar'] },
  { datei: 'k4-hinterhaar', nom: K, bereich: KOPF, teile: ['haar_hinten'] },
  { datei: 'k5-ohren', nom: K, bereich: KOPF, teile: ['ohr_l', 'ohr_r', 'schleife'], ordnung: 'ohren',
    je: { ohr_l: { s: [0.95, 1.1], bereich: { x0: 40, y0: 0, x1: 520, y1: 420 } }, ohr_r: { s: [0.95, 1.1], bereich: { x0: 520, y0: 0, x1: 1000, y1: 420 } } } },
  { datei: 'b1-torso', nom: B, bereich: UNTEN, teile: ['torso'], je: { torso: { fest: { s: 0.775, anker: 'herz', auf: [578, 728] } } } },
  { datei: 'b3-shorts', nom: B, bereich: UNTEN, teile: ['shorts'], je: { shorts: { fest: { s: 0.99, anker: [0.5, 1], auf: [515, 1043] } } } },
  { datei: 'b4-beine', nom: B, bereich: UNTEN, teile: ['bein_l', 'bein_r'] },
  { datei: 'b5-schweif', nom: B, bereich: UNTEN, teile: ['schweif'] },
];

const nur = process.argv.slice(2);
mkdirSync('teile', { recursive: true });
const lageDatei = 'teile/teile.json';
const lage = existsSync(lageDatei) ? JSON.parse(readFileSync(lageDatei, 'utf8')) : {};
const vorlage = await freistellen('kunst/roh/master.webp', VORLAGE);

async function alsZiel(id) {
  // fertigen Teil in Vorlagenauflösung auf leere Fläche legen
  const l = lage[id];
  const klein = await sharp(`teile/${id}.webp`).resize(Math.round(l.w / M), Math.round(l.h / M)).png().toBuffer();
  const { data, info } = await sharp({ create: { width: VORLAGE.width, height: VORLAGE.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: klein, left: Math.round(l.x / M), top: Math.round(l.y / M) }]).raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** Feste Lage: Maßstab (relativ zum Nennwert) und ein Ankerpunkt des Teils, der auf einen Vorlagenpunkt fällt. */
function festLage(teil, fest, nom) {
  const s = fest.s * nom;
  let sx = 0, sy = 0, n = 0, x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
  for (let y = 0; y < teil.height; y++)
    for (let x = 0; x < teil.width; x++) {
      const i = (y * teil.width + x) * 4;
      if (teil.data[i + 3] < 128) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      const r = teil.data[i], g = teil.data[i + 1], b = teil.data[i + 2];
      if (r > 215 && g > 80 && g < 160 && b > 60 && b < 140) { sx += x; sy += y; n++; } // Koralle (Herz)
    }
  const [ax, ay] = fest.anker === 'herz' ? [sx / n, sy / n] : [x0 + (x1 - x0) * fest.anker[0], y0 + (y1 - y0) * fest.anker[1]];
  return { s, tx: fest.auf[0] - ax * s, ty: fest.auf[1] - ay * s, fehler: 0 };
}

/** Gleicht die Farben des Teils an die Vorlage an (Verstärkung je Kanal aus den übereinstimmenden Pixeln). */
function farbabgleich(ziel, teil, r) {
  const sumT = [0, 0, 0], sumZ = [0, 0, 0];
  let n = 0;
  for (let y = 0; y < teil.height; y += 3)
    for (let x = 0; x < teil.width; x += 3) {
      const i = (y * teil.width + x) * 4;
      if (teil.data[i + 3] < 250) continue;
      const X = Math.round(x * r.s + r.tx), Y = Math.round(y * r.s + r.ty);
      if (X < 0 || Y < 0 || X >= ziel.width || Y >= ziel.height) continue;
      const j = (Y * ziel.width + X) * 4;
      if (ziel.data[j + 3] < 250) continue;
      const d = Math.hypot(ziel.data[j] - teil.data[i], ziel.data[j + 1] - teil.data[i + 1], ziel.data[j + 2] - teil.data[i + 2]);
      if (d > 45) continue;
      for (let c = 0; c < 3; c++) { sumT[c] += teil.data[i + c]; sumZ[c] += ziel.data[j + c]; }
      n++;
    }
  if (n < 200) return [1, 1, 1];
  const gain = sumT.map((t, c) => Math.max(0.85, Math.min(1.2, sumZ[c] / t)));
  for (let i = 0; i < teil.data.length; i += 4) for (let c = 0; c < 3; c++) teil.data[i + c] = Math.min(255, Math.round(teil.data[i + c] * gain[c]));
  return gain;
}

for (const e of EBENEN) {
  if (nur.length && !e.teile.some((t) => nur.includes(t))) continue;
  const bild = await freistellen(`kunst/roh/${e.datei}.webp`);
  const fl = flaechen(bild);
  let liste = [...fl.liste].sort((a, b) => b.n - a.n).slice(0, e.teile.length);
  if (e.ordnung === 'ohren') {
    const [a, b, c] = liste; // zwei größte = Ohren, kleinste = Schleife
    liste = [...[a, b].sort((p, q) => p.x0 - q.x0), c];
  } else liste.sort((a, b) => a.x0 - b.x0);
  const ziel = e.ziel ? await alsZiel(e.ziel) : vorlage;
  for (let i = 0; i < e.teile.length; i++) {
    const id = e.teile[i];
    const teil = ausschneiden(bild, fl, liste[i]);
    const fest = e.je?.[id]?.fest;
    const r = fest ? festLage(teil, fest, e.nom) : e.augen ? ausrichtenAugen(ziel, teil, e.augen) : ausrichten(ziel, teil, { sMin: e.nom * (e.je?.[id]?.s?.[0] ?? 0.5), sMax: e.nom * (e.je?.[id]?.s?.[1] ?? 1.2), bereich: e.je?.[id]?.bereich ?? e.bereich });
    if (r.iris) console.log(JSON.stringify(r.iris));
    const gain = farbabgleich(vorlage, teil, r);
    const w = Math.round(teil.width * r.s * M), h = Math.round(teil.height * r.s * M);
    await alsSharp(teil).resize(w, h, { kernel: 'lanczos3' }).webp({ lossless: true }).toFile(`teile/${id}.webp`);
    lage[id] = { x: Math.round(r.tx * M), y: Math.round(r.ty * M), w, h };
    console.log(id.padEnd(14), 's/nom', (r.s / e.nom).toFixed(3), 'farbe', gain.map((g) => g.toFixed(3)).join(' '), JSON.stringify(lage[id]));
    writeFileSync(lageDatei, JSON.stringify(lage, null, 1));
  }
}
