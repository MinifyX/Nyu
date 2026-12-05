// Schneidet beide Arme entlang der Ärmelnaht aus der Vorlage (dort sind sie unverdeckt) und setzt an der
// Schulter eine weiche Kappe in Hoodie-Farbe an, damit beim Heben des Arms keine Lücke entsteht.
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';
import { freistellen } from './freistellen.mjs';
import { VORLAGE, M } from './ebenen-konst.mjs';
import { leer, zuschneiden, alsSharp } from './bild.mjs';

const ARME = {
  arm_l: {
    poly: [[366, 684], [382, 720], [390, 760], [388, 788], [372, 800], [352, 830], [333, 870], [331, 900], [346, 928], [338, 962], [300, 1010], [125, 1010], [125, 662], [355, 662], [362, 682]],
    kappe: [386, 728], probe: [330, 760],
  },
  arm_r: {
    poly: [[690, 690], [665, 730], [658, 770], [668, 810], [688, 858], [697, 890], [690, 925], [702, 962], [740, 1010], [872, 1010], [872, 662], [700, 662], [694, 686]],
    kappe: [664, 728], probe: [720, 760],
  },
};
const innen = (poly, x, y) => {
  let drin = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
};

const v = await freistellen('kunst/roh/master.webp', VORLAGE);
const lage = JSON.parse(readFileSync('teile/teile.json', 'utf8'));
for (const [id, a] of Object.entries(ARME)) {
  const o = leer(v.width, v.height);
  // Hoodie-Farbe nahe der Schulter
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = a.probe[1] - 8; y < a.probe[1] + 8; y++)
    for (let x = a.probe[0] - 8; x < a.probe[0] + 8; x++) { const i = (y * v.width + x) * 4; r += v.data[i]; g += v.data[i + 1]; b += v.data[i + 2]; n++; }
  r /= n; g /= n; b /= n;
  const R = 44, weich = 12;
  for (let y = 0; y < v.height; y++)
    for (let x = 0; x < v.width; x++) {
      const i = (y * v.width + x) * 4;
      if (v.data[i + 3] > 0 && innen(a.poly, x + 0.5, y + 0.5)) { v.data.copy(o.data, i, i, i + 4); continue; }
      const d = Math.hypot(x - a.kappe[0], y - a.kappe[1]);
      if (d < R) { o.data[i] = r; o.data[i + 1] = g; o.data[i + 2] = b; o.data[i + 3] = Math.round(255 * Math.min(1, (R - d) / weich)); }
    }
  const z = zuschneiden(o, 4);
  await alsSharp(z.bild).resize(z.bild.width * M, z.bild.height * M, { kernel: 'lanczos3' }).webp({ lossless: true }).toFile(`teile/${id}.webp`);
  lage[id] = { x: z.x * M, y: z.y * M, w: z.bild.width * M, h: z.bild.height * M };
  console.log(id, JSON.stringify(lage[id]), 'farbe', r | 0, g | 0, b | 0);
}
writeFileSync('teile/teile.json', JSON.stringify(lage, null, 1));
