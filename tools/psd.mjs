// Schreibt alle Rig-Teile als Ebenen-PSD (für Live2D Cubism oder zum Nachmalen): Leinwand = Modellraum
// (2080 × 2960), Gruppen in Zeichenreihenfolge, Zusatzformen (Hände, Münder, Sternaugen, Effekte) ausgeblendet.
// Aufruf: node tools/psd.mjs [ziel.psd]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import agPsd from 'ag-psd';
import sharp from 'sharp';
import { zeichneMund, MUND_GROESSE } from '../src/rig/mund.ts';
import { SPRITES } from '../src/rig/sprites.ts';
import { zeichneSternIris, zeichneWange, WANGE_GROESSE } from '../src/rig/gezeichnet.ts';

const { writePsdBuffer } = agPsd;
const ziel = process.argv[2] ?? 'dist/nyu-ebenen.psd';
const L = JSON.parse(readFileSync('teile/teile.json', 'utf8'));
const W = 2080, H = 2960;
const MUND = { x: 1039 - MUND_GROESSE.x0, y: 1054 - MUND_GROESSE.y0 };

const ausDatei = async (id) => {
  const { data, info } = await sharp(`teile/${id}.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { imageData: { width: info.width, height: info.height, data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length) }, left: L[id].x, top: L[id].y };
};
const ausFlaeche = (c, x, y) => {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
  return { imageData: { width: c.width, height: c.height, data: d.data }, left: Math.round(x), top: Math.round(y) };
};
const ebene = async (name, id, verborgen = false) => ({ name, hidden: verborgen, ...(await ausDatei(id)) });
const gezeichnet = (name, w, h, x, y, male, verborgen = true) => {
  const c = createCanvas(w, h);
  male(c.getContext('2d'));
  return { name, hidden: verborgen, ...ausFlaeche(c, x, y) };
};
const mund = (name, offen, form) => gezeichnet(name, MUND_GROESSE.w, MUND_GROESSE.h, MUND.x, MUND.y, (x) => zeichneMund(x, { offen, form }));
const gruppe = (name, children, opened = false) => ({ name, opened, children });

const auge = async (s, S) => {
  const iris = await loadImage(`teile/iris_${s}.webp`);
  const l = L[`iris_${s}`];
  return gruppe(`Auge ${S}`, [
    await ebene(`Augenweiss ${S}`, `weiss_${s}`),
    await ebene(`Iris ${S}`, `iris_${s}`),
    gezeichnet(`Iris Stern ${S}`, l.w, l.h, l.x, l.y, (x) => zeichneSternIris(x, iris, l.w, l.h)),
    await ebene(`Lid ${S} (Wimpern)`, `lid_${s}`),
  ]);
};
const arm = async (s, S) =>
  gruppe(`Arm ${S}`, [
    await ebene(`Hand ${S} offen`, `hand_offen_${s}`, true),
    await ebene(`Hand ${S} zeigend`, `hand_zeigen_${s}`, true),
    await ebene(`Arm ${S}`, `arm_${s}`),
    await ebene(`Arm ${S} gehoben (mit Kontur)`, `arm_${s}_kontur`, true),
    await ebene(`Hand ${S} Faust`, `hand_${s}`),
  ]);
const effekt = (name, sprite, x, y, g = 200) => gezeichnet(name, g, g, x, y, (c) => SPRITES[sprite](c, g));

// von unten nach oben
const children = [
  gruppe('Schweif', [await ebene('Schweif', 'schweif')]),
  gruppe('Haar hinten', [await ebene('Haar hinten', 'haar_hinten')]),
  gruppe('Beine', [await ebene('Bein L', 'bein_l'), await ebene('Bein R', 'bein_r')]),
  gruppe('Koerper', [await ebene('Shorts', 'shorts'), await ebene('Hals', 'hals'), await ebene('Torso (Hoodie)', 'torso')]),
  await arm('l', 'L'),
  await arm('r', 'R'),
  gruppe('Ohren', [await ebene('Ohr L', 'ohr_l'), await ebene('Ohr R', 'ohr_r')]),
  gruppe('Kopf', [await ebene('Kopf (Haut)', 'kopf')]),
  gruppe('Gesicht', [
    gezeichnet('Wangenrot L', WANGE_GROESSE.w, WANGE_GROESSE.h, 815 - 115, 1052 - 75, zeichneWange),
    gezeichnet('Wangenrot R', WANGE_GROESSE.w, WANGE_GROESSE.h, 1262 - 115, 1052 - 75, zeichneWange),
    await auge('l', 'L'),
    await auge('r', 'R'),
    gruppe('Brauen', [await ebene('Braue L', 'braue_l'), await ebene('Braue R', 'braue_r')]),
    gruppe('Mund', [
      await ebene('Mund Ruhe (gemalt)', 'mund_ruhe'),
      mund('Mund A (offen)', 0.8, 0),
      mund('Mund Lachen', 0.85, 0.9),
      mund('Mund Laecheln (zu)', 0, 1),
      mund('Mund O', 0.5, -1),
      mund('Mund klein', 0.15, -0.8),
    ]),
  ]),
  gruppe('Haar vorn', [await ebene('Haar vorn (Pony, Straehnen, Locke)', 'vorderhaar')]),
  gruppe('Schleife', [await ebene('Schleife', 'schleife')]),
  gruppe('Effekte', [
    effekt('Herz', 'herz', 1560, 300),
    effekt('Funkelstern', 'stern', 340, 420),
    effekt('Z', 'z', 1500, 120),
    effekt('Ausruf', 'ausruf', 1560, 60, 300),
    effekt('Note', 'note', 300, 180),
    effekt('Tropfen', 'tropfen', 1480, 500, 140),
    effekt('Frage', 'frage', 1540, 40, 260),
  ]),
];

// Gesamtbild (sichtbare Ebenen) für die Vorschau
const gesamt = createCanvas(W, H);
{
  const x = gesamt.getContext('2d');
  const male = async (liste) => {
    for (const e of liste) {
      if (e.children) await male(e.children);
      else if (!e.hidden) {
        const c = createCanvas(e.imageData.width, e.imageData.height);
        c.getContext('2d').putImageData(new (await import('@napi-rs/canvas')).ImageData(new Uint8ClampedArray(e.imageData.data), e.imageData.width, e.imageData.height), 0, 0);
        x.drawImage(c, e.left, e.top);
      }
    }
  };
  await male(children);
}
const psd = { width: W, height: H, children, imageData: ausFlaeche(gesamt, 0, 0).imageData };
mkdirSync(dirname(ziel), { recursive: true });
const puffer = writePsdBuffer(psd, { generateThumbnail: false, noBackground: true });
writeFileSync(ziel, puffer);
const zaehle = (l) => l.reduce((n, e) => n + (e.children ? zaehle(e.children) : 1), 0);
console.log(`${ziel}: ${zaehle(children)} Ebenen, ${(puffer.length / 1e6).toFixed(1)} MB`);
