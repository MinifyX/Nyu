// Schneidet beide Arme entlang der Ärmelnaht aus der Vorlage (dort sind sie unverdeckt) und setzt an der
// Schulter eine weiche Kappe in Hoodie-Farbe an, damit beim Heben des Arms keine Lücke entsteht.
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';
import { freistellen } from './freistellen.mjs';
import { VORLAGE, M } from './ebenen-konst.mjs';
import { leer, zuschneiden, alsSharp, weiten, flaechenVon } from './bild.mjs';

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
  // Faust abtrennen (eigene Ebene, damit andere Handformen sie ersetzen können)
  const N = v.width * v.height;
  const haut = new Uint8Array(N);
  for (let p = 0; p < N; p++) if (o.data[p * 4 + 3] > 200 && o.data[p * 4] > 215 && o.data[p * 4 + 1] > 170 && o.data[p * 4 + 2] > 150) haut[p] = 1;
  const hm = new Uint8Array(N);
  for (const fl of flaechenVon(haut, v.width, v.height, 30)) for (const p of fl.pixel) hm[p] = 1;
  // Splitter außerhalb der Hauptfläche entfernen
  { const am = new Uint8Array(N); for (let p = 0; p < N; p++) am[p] = o.data[p * 4 + 3] > 0 ? 1 : 0;
    for (const f of flaechenVon(am, v.width, v.height, 1).slice(1)) for (const p of f.pixel) o.data[p * 4 + 3] = 0; }
  const handM = weiten(weiten(hm, v.width, v.height, 9), v.width, v.height, -4);
  const hand = leer(v.width, v.height);
  for (let p = 0; p < N; p++) {
    if (!handM[p] || !o.data[p * 4 + 3]) continue;
    o.data.copy(hand.data, p * 4, p * 4, p * 4 + 4);
  }
  const hautKern = weiten(hm, v.width, v.height, 2);
  for (let p = 0; p < N; p++) if (hautKern[p]) o.data[p * 4 + 3] = 0; // Haut raus, Bündchenkante bleibt
  // auch die Kontur der Faust raus (sonst bleibt sie stehen, wenn eine andere Hand gezeigt wird):
  // alles nahe der Haut, das nicht dicht am Ärmelstoff liegt
  {
    const stoff = new Uint8Array(N);
    for (let p = 0; p < N; p++) {
      const r = o.data[p * 4], g = o.data[p * 4 + 1], b = o.data[p * 4 + 2];
      if (o.data[p * 4 + 3] > 200 && b - g > 8 && r > 70 && r < 170) stoff[p] = 1;
    }
    const amStoff = weiten(stoff, v.width, v.height, 5), umHand = weiten(hm, v.width, v.height, 12);
    for (let p = 0; p < N; p++) if (umHand[p] && !amStoff[p]) o.data[p * 4 + 3] = 0;
  }
  const hid = id.replace('arm', 'hand');
  const hz = zuschneiden(hand, 4);
  await alsSharp(hz.bild).resize(hz.bild.width * M, hz.bild.height * M, { kernel: 'lanczos3' }).webp({ lossless: true }).toFile(`teile/${hid}.webp`);
  lage[hid] = { x: hz.x * M, y: hz.y * M, w: hz.bild.width * M, h: hz.bild.height * M };
  const z = zuschneiden(o, 4);
  await alsSharp(z.bild).resize(z.bild.width * M, z.bild.height * M, { kernel: 'lanczos3' }).webp({ lossless: true }).toFile(`teile/${id}.webp`);
  lage[id] = { x: z.x * M, y: z.y * M, w: z.bild.width * M, h: z.bild.height * M };
  console.log(hid, JSON.stringify(lage[hid]));
  // Variante mit Kontur an der Schnittkante und um die Kappe: für gehobene Arme, wo die Kante frei liegt
  const k = { data: Buffer.from(o.data), width: v.width, height: v.height };
  const mk = new Uint8Array(N);
  for (let y = 0; y < v.height; y++)
    for (let x = 0; x < v.width; x++) {
      const p = y * v.width + x;
      const inKappe = Math.hypot(x - a.kappe[0], y - a.kappe[1]) < R - 4;
      if (o.data[p * 4 + 3] > 128 && (inKappe || innen(a.poly, x + 0.5, y + 0.5) || handM[p])) mk[p] = 1;
      else if (inKappe) { mk[p] = 1; }
      if (mk[p] && !hautKern[p]) { if (k.data[p * 4 + 3] < 255) { k.data[p * 4] = r; k.data[p * 4 + 1] = g; k.data[p * 4 + 2] = b; } k.data[p * 4 + 3] = 255; } else if (!hautKern[p]) k.data[p * 4 + 3] = 0;
    }
  const mkInnen = weiten(mk, v.width, v.height, -3);
  for (let p = 0; p < N; p++) {
    if (!mk[p] || mkInnen[p] || hautKern[p]) continue;
    // Kunstkante: außen liegt in der Vorlage noch Figur (also Schnitt) oder die Kappe
    const x = p % v.width, y = (p / v.width) | 0;
    let schnitt = false;
    for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) {
      const q = (y + dy) * v.width + x + dx;
      if (!mk[q] && v.data[q * 4 + 3] > 128) schnitt = true;
    }
    if (schnitt) { k.data[p * 4] = 62; k.data[p * 4 + 1] = 26; k.data[p * 4 + 2] = 34; }
  }
  const kz = zuschneiden(k, 4);
  await alsSharp(kz.bild).resize(kz.bild.width * M, kz.bild.height * M, { kernel: 'lanczos3' }).webp({ lossless: true }).toFile(`teile/${id}_kontur.webp`);
  lage[`${id}_kontur`] = { x: kz.x * M, y: kz.y * M, w: kz.bild.width * M, h: kz.bild.height * M };
  console.log(id, JSON.stringify(lage[id]), 'farbe', r | 0, g | 0, b | 0);
}
writeFileSync('teile/teile.json', JSON.stringify(lage, null, 1));
