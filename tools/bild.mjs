// Kleine Bildhelfer auf RGBA-Puffern { data, width, height }.
import sharp from 'sharp';

export async function laden(datei) {
  const { data, info } = await sharp(datei).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
export const leer = (w, h) => ({ data: Buffer.alloc(w * h * 4), width: w, height: h });
export const alsSharp = (b) => sharp(b.data, { raw: { width: b.width, height: b.height, channels: 4 } });
export const speichern = (b, datei) => alsSharp(b).webp({ lossless: true }).toFile(datei);

/** Rahmen der Pixel mit Alpha > grenze */
export function rahmen(b, grenze = 8) {
  let x0 = b.width, y0 = b.height, x1 = -1, y1 = -1;
  for (let y = 0; y < b.height; y++)
    for (let x = 0; x < b.width; x++)
      if (b.data[(y * b.width + x) * 4 + 3] > grenze) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
  return { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}
/** Zuschneiden auf den Inhalt (+Rand); liefert Bild und Versatz */
export function zuschneiden(b, rand = 6) {
  const r = rahmen(b);
  const x0 = Math.max(0, r.x0 - rand), y0 = Math.max(0, r.y0 - rand);
  const x1 = Math.min(b.width, r.x1 + rand), y1 = Math.min(b.height, r.y1 + rand);
  const o = leer(x1 - x0, y1 - y0);
  for (let y = y0; y < y1; y++) b.data.copy(o.data, (y - y0) * o.width * 4, (y * b.width + x0) * 4, (y * b.width + x1) * 4);
  return { bild: o, x: x0, y: y0 };
}
/** Maske (Uint8Array 0/1) um r Pixel weiten (r<0: schrumpfen), Quadratkern in zwei Durchgängen */
export function weiten(m, w, h, r) {
  if (r === 0) return m;
  const ziel = r > 0 ? 1 : 0, n = Math.abs(r);
  const a = new Uint8Array(m), b = new Uint8Array(m);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let t = false;
      for (let d = -n; d <= n && !t; d++) { const X = x + d; t = X < 0 || X >= w ? ziel === 0 : m[y * w + X] === ziel; }
      a[y * w + x] = t ? ziel : 1 - ziel;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let t = false;
      for (let d = -n; d <= n && !t; d++) { const Y = y + d; t = Y < 0 || Y >= h ? ziel === 0 : a[Y * w + x] === ziel; }
      b[y * w + x] = t ? ziel : 1 - ziel;
    }
  return b;
}
/** Füllt Pixel mit loch=1 aus den bekannten Nachbarn (von außen nach innen), nur Farbe; Alpha wird 255. */
export function fuellen(b, loch) {
  const { width: w, height: h, data } = b;
  const offen = new Uint8Array(loch);
  let rand = [];
  const nachbarn = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1];
  for (let runde = 0; runde < 4000; runde++) {
    rand = [];
    for (let p = 0; p < w * h; p++) {
      if (!offen[p]) continue;
      let r = 0, g = 0, bl = 0, n = 0;
      const x = p % w;
      for (const d of nachbarn) {
        const q = p + d;
        if (q < 0 || q >= w * h || Math.abs((q % w) - x) > 1 || offen[q] || data[q * 4 + 3] < 250) continue;
        r += data[q * 4]; g += data[q * 4 + 1]; bl += data[q * 4 + 2]; n++;
      }
      if (n >= 2) rand.push([p, r / n, g / n, bl / n]);
    }
    if (!rand.length) break;
    for (const [p, r, g, bl] of rand) { data[p * 4] = r; data[p * 4 + 1] = g; data[p * 4 + 2] = bl; data[p * 4 + 3] = 255; offen[p] = 0; }
  }
}
/** Zusammenhängende Flächen einer Maske; liefert [{n, x0,y0,x1,y1, cx, cy, pixel:Int32Array}] */
export function flaechenVon(m, w, h, min = 20) {
  const gesehen = new Uint8Array(w * h), aus = [];
  for (let s = 0; s < w * h; s++) {
    if (!m[s] || gesehen[s]) continue;
    const st = [s], px = [];
    gesehen[s] = 1;
    let x0 = w, y0 = h, x1 = 0, y1 = 0, sx = 0, sy = 0;
    while (st.length) {
      const p = st.pop(); px.push(p);
      const x = p % w, y = (p / w) | 0;
      sx += x; sy += y;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && m[p - 1] && !gesehen[p - 1]) { gesehen[p - 1] = 1; st.push(p - 1); }
      if (x < w - 1 && m[p + 1] && !gesehen[p + 1]) { gesehen[p + 1] = 1; st.push(p + 1); }
      if (y > 0 && m[p - w] && !gesehen[p - w]) { gesehen[p - w] = 1; st.push(p - w); }
      if (y < h - 1 && m[p + w] && !gesehen[p + w]) { gesehen[p + w] = 1; st.push(p + w); }
    }
    if (px.length >= min) aus.push({ n: px.length, x0, y0, x1: x1 + 1, y1: y1 + 1, cx: sx / px.length, cy: sy / px.length, pixel: px });
  }
  return aus.sort((a, b) => b.n - a.n);
}
