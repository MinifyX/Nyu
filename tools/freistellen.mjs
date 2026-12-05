// Stellt ein Bild auf grünem Grund (Chroma-Key) frei: Grün → transparent, Grünstich an Kanten entfernt.
import sharp from 'sharp';

/** Liefert { data (RGBA), width, height } */
export async function freistellen(quelle, ausschnitt) {
  let s = sharp(quelle);
  if (ausschnitt) s = s.extract(ausschnitt);
  const { data, info } = await s.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height;
  for (let i = 0; i < n; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    const ueber = g - Math.max(r, b); // wie stark Grün die anderen Kanäle überragt
    let a = 255;
    if (ueber > 80) a = 0;
    else if (ueber > 24) a = Math.round(255 * (1 - (ueber - 24) / 56));
    if (ueber > 0) data[i * 4 + 1] = Math.max(r, b); // Grünstich raus
    data[i * 4 + 3] = Math.min(data[i * 4 + 3], a); // schon freigestellte Bilder behalten ihr Alpha
  }
  return { data, width: info.width, height: info.height };
}

/** Zusammenhängende Flächen (Alpha > 128), grob auf 1/f abgetastet. Liefert Liste mit Maske und Rahmen. */
export function flaechen(bild, f = 8, minAnteil = 0.002) {
  const w = Math.ceil(bild.width / f), h = Math.ceil(bild.height / f);
  const voll = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const X = Math.min(bild.width - 1, x * f + (f >> 1)), Y = Math.min(bild.height - 1, y * f + (f >> 1));
      voll[y * w + x] = bild.data[(Y * bild.width + X) * 4 + 3] > 128 ? 1 : 0;
    }
  const marke = new Int32Array(w * h);
  const liste = [];
  for (let start = 0; start < w * h; start++) {
    if (!voll[start] || marke[start]) continue;
    const id = liste.length + 1;
    const stapel = [start];
    marke[start] = id;
    let n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
    while (stapel.length) {
      const p = stapel.pop();
      const x = p % w, y = (p / w) | 0;
      n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const q of [p - 1, p + 1, p - w, p + w]) {
        if (q < 0 || q >= w * h) continue;
        if (Math.abs((q % w) - x) > 1) continue;
        if (voll[q] && !marke[q]) { marke[q] = id; stapel.push(q); }
      }
    }
    liste.push({ id, n, x0: x0 * f, y0: y0 * f, x1: (x1 + 1) * f, y1: (y1 + 1) * f });
  }
  const gross = liste.filter((l) => l.n > minAnteil * w * h);
  return { marke, w, h, f, liste: gross };
}

/** Schneidet eine Fläche aus (nur ihre Pixel, Rand 2 Zellen), liefert RGBA-Ausschnitt mit Lage. */
export function ausschneiden(bild, fl, eintrag, rand = 12) {
  const x0 = Math.max(0, eintrag.x0 - rand), y0 = Math.max(0, eintrag.y0 - rand);
  const x1 = Math.min(bild.width, eintrag.x1 + rand), y1 = Math.min(bild.height, eintrag.y1 + rand);
  const w = x1 - x0, h = y1 - y0;
  const data = Buffer.alloc(w * h * 4);
  const { marke, f } = fl;
  const nah = (X, Y) => {
    const cx = (X / f) | 0, cy = (Y / f) | 0;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= fl.w || y >= fl.h) continue;
        if (marke[y * fl.w + x] === eintrag.id) return true;
      }
    return false;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = ((y + y0) * bild.width + x + x0) * 4;
      if (bild.data[i + 3] === 0 || !nah(x + x0, y + y0)) continue;
      bild.data.copy(data, (y * w + x) * 4, i, i + 4);
    }
  return { data, width: w, height: h, x: x0, y: y0 };
}

export const alsSharp = (b) => sharp(b.data, { raw: { width: b.width, height: b.height, channels: 4 } });
