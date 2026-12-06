// Richtet einen freigestellten Teil an einem Zielbild aus (Maßstab + Versatz), indem Farben verglichen werden.
// ziel: RGBA-Bild. teil: RGBA-Ausschnitt. Liefert { s, tx, ty, fehler }: zielX = teilX * s + tx.

function proben(teil, anzahl = 900) {
  const p = [];
  const schritt = Math.max(1, Math.floor(Math.sqrt((teil.width * teil.height) / (anzahl * 2.5))));
  for (let y = 0; y < teil.height; y += schritt)
    for (let x = 0; x < teil.width; x += schritt) {
      const i = (y * teil.width + x) * 4;
      if (teil.data[i + 3] > 200) p.push([x, y, teil.data[i], teil.data[i + 1], teil.data[i + 2]]);
    }
  return p;
}

function kleiner(bild, f) {
  // Mittelwert über f×f, Alpha vormultipliziert
  const w = Math.floor(bild.width / f), h = Math.floor(bild.height / f);
  const d = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let dy = 0; dy < f; dy++)
        for (let dx = 0; dx < f; dx++) {
          const i = ((y * f + dy) * bild.width + x * f + dx) * 4;
          const al = bild.data[i + 3] / 255;
          r += bild.data[i] * al; g += bild.data[i + 1] * al; b += bild.data[i + 2] * al; a += al;
        }
      const o = (y * w + x) * 4;
      d[o] = a ? r / a : 0; d[o + 1] = a ? g / a : 0; d[o + 2] = a ? b / a : 0; d[o + 3] = a / (f * f);
    }
  return { d, w, h, f };
}

const T = 48;
// Güte: getroffene Fläche zählt +1, verdeckte (andere Farbe) −0,35, außerhalb der Figur −1,2; mal s²,
// damit nicht das Schrumpfen in eine gleichfarbige Fläche gewinnt. Zurück kommt der negative Wert (kleiner = besser).
function fehler(pr, z, s, tx, ty) {
  let sum = 0;
  const inv = 1 / z.f;
  for (let k = 0; k < pr.length; k++) {
    const p = pr[k];
    const x = ((p[0] * s + tx) * inv) | 0, y = ((p[1] * s + ty) * inv) | 0;
    if (x < 0 || y < 0 || x >= z.w || y >= z.h) { sum -= 1.2; continue; }
    const o = (y * z.w + x) * 4;
    if (z.d[o + 3] < (z.f === 1 ? 128 : 0.5)) { sum -= 1.2; continue; }
    const dr = z.d[o] - p[2], dg = z.d[o + 1] - p[3], db = z.d[o + 2] - p[4];
    sum += dr * dr + dg * dg + db * db < T * T ? 1 : -0.35;
  }
  return (-sum / pr.length) * s * s * 1e3;
}

const cache = new WeakMap();
function stufen(ziel) {
  if (!cache.has(ziel)) cache.set(ziel, { grob: kleiner(ziel, 4), fein: { d: ziel.data, w: ziel.width, h: ziel.height, f: 1 } });
  return cache.get(ziel);
}

export function ausrichten(ziel, teil, { sMin, sMax, bereich } = {}) {
  const z = stufen(ziel);
  const pr = proben(teil);
  let best = { e: Infinity };
  const b = bereich ?? { x0: -40, y0: -40, x1: ziel.width + 40, y1: ziel.height + 40 };
  for (let i = 0; i <= 36; i++) {
    const s = sMin + ((sMax - sMin) * i) / 36;
    const tw = teil.width * s, th = teil.height * s;
    for (let ty = b.y0; ty <= b.y1 - th; ty += 6)
      for (let tx = b.x0; tx <= b.x1 - tw; tx += 6) {
        const e = fehler(pr, z.grob, s, tx, ty);
        if (e < best.e) best = { e, s, tx, ty };
      }
  }
  if (!isFinite(best.e)) throw new Error('kein Platz im Suchbereich');
  // verfeinern in zwei Runden
  for (const [ds, dt, st] of [[0.03, 8, 2], [0.008, 3, 1]]) {
    const mitte = { ...best };
    for (let i = -6; i <= 6; i++) {
      const s = mitte.s * (1 + (ds * i) / 6);
      // Versatz mitziehen, damit die Teilmitte beim Skalieren stehen bleibt
      const cx = (teil.width / 2) * (mitte.s - s), cy = (teil.height / 2) * (mitte.s - s);
      for (let dy = -dt; dy <= dt; dy += st)
        for (let dx = -dt; dx <= dt; dx += st) {
          const e = fehler(pr, z.fein, s, mitte.tx + cx + dx, mitte.ty + cy + dy);
          if (e < best.e) best = { e, s, tx: mitte.tx + cx + dx, ty: mitte.ty + cy + dy };
        }
    }
  }
  return { s: best.s, tx: best.tx, ty: best.ty, fehler: best.e };
}

/** Schwerpunkte der beiden violetten Iris-Flächen (links, rechts) in einem RGBA-Bild, optional nur in einem Bereich. */
export function irisPunkte(bild, b = { x0: 0, y0: 0, x1: bild.width, y1: bild.height }) {
  const pts = [];
  for (let y = b.y0; y < b.y1; y++)
    for (let x = b.x0; x < b.x1; x++) {
      const i = (y * bild.width + x) * 4;
      const r = bild.data[i], g = bild.data[i + 1], bl = bild.data[i + 2];
      if (bild.data[i + 3] > 200 && bl > 90 && bl - g > 45 && bl > r + 8 && r > g) pts.push([x, y]);
    }
  const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const mitte = (l) => [l.reduce((a, p) => a + p[0], 0) / l.length, l.reduce((a, p) => a + p[1], 0) / l.length, l.length];
  return [mitte(pts.filter((p) => p[0] < mx)), mitte(pts.filter((p) => p[0] >= mx))];
}

/** Ausrichtung über die Augen: Maßstab aus dem Irisabstand, Versatz aus der Mitte. */
export function ausrichtenAugen(ziel, teil, bereich) {
  const [zl, zr] = irisPunkte(ziel, bereich);
  const [tl, tr] = irisPunkte(teil);
  const s = (zr[0] - zl[0]) / (tr[0] - tl[0]);
  return { s, tx: (zl[0] + zr[0]) / 2 - ((tl[0] + tr[0]) / 2) * s, ty: (zl[1] + zr[1]) / 2 - ((tl[1] + tr[1]) / 2) * s, fehler: 0, iris: { zl, zr, tl, tr } };
}
