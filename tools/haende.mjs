// Handformen (offen, zeigend) aus dem KI-Bogen kunst/roh/h1-haende.webp: Kontur auf Nyus Strichstärke bringen,
// drehen und so an die Ärmel setzen, dass das Handgelenk unter dem Bündchen steckt.
// Die Hände werden HINTER dem Arm gezeichnet. Rechte Seite = gespiegelte linke.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { laden, leer, alsSharp, zuschneiden, weiten, rahmen } from './bild.mjs';

const lage = JSON.parse(readFileSync('teile/teile.json', 'utf8'));
const bogen = await laden('kunst/roh/h1-haende.webp');
const KONTUR = [84, 38, 34];
const DICK = 13; // Kontur im Bogen um so viele Pixel verbreitern
const FORMEN = { offen: { x0: 0, x1: 1024, mass: 0.215 }, zeigen: { x0: 1024, x1: 2048, mass: 0.215 } };
/** Mitte der Bündchenöffnung und Richtung aus dem Ärmel heraus (Modellraum, hängender Arm) */
const AERMEL = {
  l: { mitte: [434, 1885], richtung: [-0.663, 0.747] },
  r: { mitte: [1634, 1887], richtung: [0.663, 0.747] },
};
const TIEF = 34; // so weit steckt das Handgelenk im Ärmel

for (const [form, f] of Object.entries(FORMEN)) {
  const w = f.x1 - f.x0, h = bogen.height;
  const b = leer(w, h);
  for (let y = 0; y < h; y++) bogen.data.copy(b.data, y * w * 4, (y * bogen.width + f.x0) * 4, (y * bogen.width + f.x1) * 4);
  // Kontur verbreitern
  const dunkel = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) {
    const l = 0.3 * b.data[p * 4] + 0.59 * b.data[p * 4 + 1] + 0.11 * b.data[p * 4 + 2];
    if (b.data[p * 4 + 3] > 128 && l < 120) dunkel[p] = 1;
  }
  const breit = weiten(dunkel, w, h, DICK);
  for (let p = 0; p < w * h; p++) if (breit[p]) { b.data[p * 4] = KONTUR[0]; b.data[p * 4 + 1] = KONTUR[1]; b.data[p * 4 + 2] = KONTUR[2]; b.data[p * 4 + 3] = 255; }
  // Unterkante des Handgelenks gerade abschneiden (dort ist die Kontur offen)
  const r0 = rahmen(b);
  for (let y = r0.y1 - 26; y < h; y++) for (let x = 0; x < w; x++) b.data[(y * w + x) * 4 + 3] = 0;
  const z = zuschneiden(b, 2);
  const zb = z.bild;
  // Handgelenk: Mitte der untersten Zeilen
  let a = zb.width, e = 0;
  for (let x = 0; x < zb.width; x++) if (zb.data[((zb.height - 10) * zb.width + x) * 4 + 3] > 128) { a = Math.min(a, x); e = Math.max(e, x); }
  const gelenk = [(a + e) / 2, zb.height - 3];

  for (const seite of ['l', 'r']) {
    const A = AERMEL[seite];
    let bild = alsSharp(zb).png();
    let gx = gelenk[0];
    if (seite === 'r') { bild = sharp(await bild.toBuffer()).flop().png(); gx = zb.width - gelenk[0]; }
    // „oben" (0,−1) soll auf die Ärmelrichtung zeigen
    const grad = (Math.atan2(A.richtung[1], A.richtung[0]) * 180) / Math.PI + 90;
    const gedreht = sharp(await bild.toBuffer()).rotate(grad, { background: { r: 0, g: 0, b: 0, alpha: 0 } });
    const { data, info } = await gedreht.raw().toBuffer({ resolveWithObject: true });
    const klein = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
      .resize(Math.round(info.width * f.mass), Math.round(info.height * f.mass), { kernel: 'lanczos3' })
      .raw().toBuffer({ resolveWithObject: true });
    // wo liegt das Handgelenk nach Drehen und Verkleinern?
    const t = (grad * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    const dx = gx - zb.width / 2, dy = gelenk[1] - zb.height / 2;
    const px = (info.width / 2 + dx * c - dy * s) * f.mass, py = (info.height / 2 + dx * s + dy * c) * f.mass;
    const ziel = [A.mitte[0] - A.richtung[0] * TIEF, A.mitte[1] - A.richtung[1] * TIEF];
    const fertig = zuschneiden({ data: klein.data, width: klein.info.width, height: klein.info.height }, 3);
    const id = `hand_${form}_${seite}`;
    await alsSharp(fertig.bild).webp({ lossless: true }).toFile(`teile/${id}.webp`);
    lage[id] = { x: Math.round(ziel[0] - px + fertig.x), y: Math.round(ziel[1] - py + fertig.y), w: fertig.bild.width, h: fertig.bild.height };
    console.log(id, JSON.stringify(lage[id]));
  }
}
writeFileSync('teile/teile.json', JSON.stringify(lage, null, 1) + '\n');
