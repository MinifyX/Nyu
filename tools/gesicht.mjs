// Zerlegt das Gesicht (teile/gesicht_voll.webp) in Rig-Ebenen: Kopf ohne Züge, je Auge Augenweiß, Iris und
// Lid (Wimpern + Lidfalte), Brauen und Ruhemund. Schreibt die Teile, ihre Lage (teile.json) und Maße
// (teile/gesicht.json: Iris-Ellipsen, Lidkanten je Spalte) fürs Rig.
import { readFileSync, writeFileSync } from 'node:fs';
import { laden, leer, speichern, zuschneiden, weiten, fuellen, flaechenVon } from './bild.mjs';

const lage = JSON.parse(readFileSync('teile/teile.json', 'utf8'));
const G = await laden('teile/gesicht_voll.webp');
const { width: W, height: H } = G;
const OX = lage.gesicht_voll.x, OY = lage.gesicht_voll.y;
const N = W * H;
const rgb = (p) => [G.data[p * 4], G.data[p * 4 + 1], G.data[p * 4 + 2]];
const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;

// ---- Züge finden
const alpha = new Uint8Array(N);
for (let p = 0; p < N; p++) alpha[p] = G.data[p * 4 + 3] > 128 ? 1 : 0;
const innen = weiten(alpha, W, H, -14);
const zug = new Uint8Array(N);
for (let p = 0; p < N; p++) {
  if (!innen[p]) continue;
  const [r, g, b] = rgb(p);
  if (lum(r, g, b) < 150 || b - g > -4) zug[p] = 1;
}
const alle = flaechenVon(weiten(zug, W, H, 2), W, H, 60).filter((f) => f.cx > 0.1 * W && f.cx < 0.9 * W && f.cy > 0.3 * H && f.cy < 0.9 * H);
const augen = alle.filter((f) => f.cy > 0.45 * H && f.cy < 0.78 * H).slice(0, 2).sort((a, b) => a.cx - b.cx);
const augeOben = Math.min(...augen.map((a) => a.y0)), augeUnten = Math.max(...augen.map((a) => a.y1));
const rest = alle.filter((f) => !augen.includes(f));
const mund = rest.filter((f) => f.cy > augeUnten - 20 && Math.abs(f.cx - W / 2) < 0.12 * W).sort((a, b) => b.n - a.n)[0];
const brauen = rest.filter((f) => f.cy < augeOben && Math.abs(f.cx - W / 2) > 0.06 * W).slice(0, 2).sort((a, b) => a.cx - b.cx);
console.log('Augen', augen.map((a) => [a.x0, a.y0, a.x1, a.y1]), 'Mund', mund && [mund.x0, mund.y0, mund.x1, mund.y1], 'Brauen', brauen.map((a) => [a.x0, a.y0, a.x1, a.y1]));

// Lidfalte: bräunliche Striche knapp über dem Auge
const falte = augen.map((a) => {
  const m = new Uint8Array(N);
  for (let y = Math.max(0, a.y0 - 70); y < a.y0 + 30; y++)
    for (let x = a.x0; x < a.x1; x++) {
      const p = y * W + x;
      const [r, g, b] = rgb(p);
      if (innen[p] && lum(r, g, b) < 208 && r - g > 40 && lum(r, g, b) > 120) m[p] = 1;
    }
  return m;
});

const maskeVon = (fl, extra) => {
  const m = new Uint8Array(N);
  for (const f of fl) for (const p of f.pixel) m[p] = 1;
  if (extra) for (const e of extra) for (let p = 0; p < N; p++) if (e[p]) m[p] = 1;
  return m;
};

// ---- Kopf ohne Züge: Züge mit Haut füllen
const kopf = { data: Buffer.from(G.data), width: W, height: H };
const loch = weiten(maskeVon([...augen, ...brauen, mund].filter(Boolean), falte), W, H, 12);
fuellen(kopf, loch);
// Füllung ausgleichen (Laplace mit Überrelaxation): Haut und Wangenrot laufen weich ineinander, keine Streifen
{
  const punkte = [];
  for (let p = 0; p < N; p++) if (loch[p]) punkte.push(p);
  const f = [0, 1, 2].map((c) => Float32Array.from(punkte, (p) => kopf.data[p * 4 + c]));
  const nr = new Int32Array(N).fill(-1);
  punkte.forEach((p, i) => (nr[p] = i));
  for (let runde = 0; runde < 500; runde++)
    for (let c = 0; c < 3; c++)
      for (let i = 0; i < punkte.length; i++) {
        const p = punkte[i];
        let s = 0;
        for (const d of [-1, 1, -W, W]) { const q = p + d; s += nr[q] >= 0 ? f[c][nr[q]] : kopf.data[q * 4 + c]; }
        f[c][i] += 1.9 * (s / 4 - f[c][i]);
      }
  punkte.forEach((p, i) => { for (let c = 0; c < 3; c++) kopf.data[p * 4 + c] = Math.round(f[c][i]); });
}

/** Zug als eigene Ebene: Deckkraft aus dem Abstand zur gefüllten Haut, Farbe entmischt. */
function ebene(maske, rand = 3) {
  const m = weiten(maske, W, H, rand);
  const o = leer(W, H);
  for (let p = 0; p < N; p++) {
    if (!m[p]) continue;
    const d = Math.hypot(G.data[p * 4] - kopf.data[p * 4], G.data[p * 4 + 1] - kopf.data[p * 4 + 1], G.data[p * 4 + 2] - kopf.data[p * 4 + 2]);
    const a = Math.max(0, Math.min(1, (d - 8) / 26));
    if (a <= 0) continue;
    for (let c = 0; c < 3; c++) o.data[p * 4 + c] = Math.max(0, Math.min(255, (G.data[p * 4 + c] - (1 - a) * kopf.data[p * 4 + c]) / a));
    o.data[p * 4 + 3] = Math.round(a * 255);
  }
  return o;
}
async function schreibe(id, bild, rand = 6) {
  const z = zuschneiden(bild, rand);
  await speichern(z.bild, `teile/${id}.webp`);
  lage[id] = { x: OX + z.x, y: OY + z.y, w: z.bild.width, h: z.bild.height };
}

const masse = { augen: {} };
for (let k = 0; k < 2; k++) {
  const seite = k === 0 ? 'l' : 'r';
  const a = augen[k];
  const am = maskeVon([a]);
  const viol = new Uint8Array(N), hell = new Uint8Array(N), wimper = new Uint8Array(N);
  for (const p of a.pixel) {
    if (!zug[p]) continue;
    const [r, g, b] = rgb(p);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx < 80 && b - g < 14) wimper[p] = 1;
    else if (b - g >= 14 && r - g >= 6 && mx - mn > 24) viol[p] = 1;
    else if (lum(r, g, b) > 140) hell[p] = 1;
  }
  // Iris-Ellipse aus der größten violetten Fläche
  const iv = flaechenVon(viol, W, H, 200)[0];
  const breite = new Map();
  for (const p of iv.pixel) { const y = (p / W) | 0, x = p % W; const e = breite.get(y) ?? [x, x]; e[0] = Math.min(e[0], x); e[1] = Math.max(e[1], x); breite.set(y, e); }
  const maxB = Math.max(...[...breite.values()].map((e) => e[1] - e[0]));
  const breit = [...breite.entries()].filter(([, e]) => e[1] - e[0] >= maxB - 3).map(([y]) => y);
  const cx = (iv.x0 + iv.x1 - 1) / 2, rx = (iv.x1 - iv.x0) / 2 + 1;
  const cy = breit.reduce((s, y) => s + y, 0) / breit.length, ry = iv.y1 - cy + 1;
  const inEll = (x, y, plus = 0) => ((x - cx) / (rx + plus)) ** 2 + ((y - cy) / (ry + plus)) ** 2 <= 1;
  // dünne dunkle Striche in der Ellipse sind der Irisrand, keine Wimper: Maske öffnen (schrumpfen + weiten)
  {
    const auf = weiten(weiten(wimper, W, H, -5), W, H, 5);
    for (const p of a.pixel) if (wimper[p] && !auf[p] && inEll(p % W, (p / W) | 0, 8)) { wimper[p] = 0; viol[p] = 1; }
    // Reste: nur die große Wimpernfläche und Flächen außerhalb der Iris behalten
    const fl = flaechenVon(wimper, W, H, 1);
    for (const f of fl.slice(1)) if (inEll(f.cx, f.cy, 10)) for (const p of f.pixel) { wimper[p] = 0; viol[p] = 1; }
  }

  // Iris: alles in der Ellipse außer Wimpern; Verdecktes von unten her füllen
  const iris = leer(W, H);
  const irisLoch = new Uint8Array(N);
  const y0 = Math.floor(cy - ry - 2), y1 = Math.ceil(cy + ry + 2), x0 = Math.floor(cx - rx - 2), x1 = Math.ceil(cx + rx + 2);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (!inEll(x, y, 1.5)) continue;
      const p = y * W + x;
      if (wimper[p] || !am[p] || (!viol[p] && !hell[p]) || !inEll(x, y, -1)) { irisLoch[p] = 1; continue; }
      G.data.copy(iris.data, p * 4, p * 4, p * 4 + 3); iris.data[p * 4 + 3] = 255;
    }
  // ein paar Pixel am Wimpernrand sind Mischfarben: Loch etwas weiten, ehe gefüllt wird
  const wimperNah = weiten(wimper, W, H, 3);
  for (let p = 0; p < N; p++) if (wimperNah[p] && iris.data[p * 4 + 3]) { irisLoch[p] = 1; iris.data[p * 4 + 3] = 0; }
  fuellen(iris, irisLoch);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const p = y * W + x;
      const d = 1 - Math.sqrt(((x - cx) / (rx + 0.5)) ** 2 + ((y - cy) / (ry + 0.5)) ** 2);
      iris.data[p * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, (d * Math.min(rx, ry)) / 1.5)));
    }
  await schreibe(`iris_${seite}`, iris, 4);

  // Augenweiß: helle Fläche + Iris, Löcher zu, unter die Wimpern verlängert
  let wm = new Uint8Array(N);
  for (const p of a.pixel) { const x = p % W, y = (p / W) | 0; if (hell[p] || (viol[p] && inEll(x, y, 2)) || (zug[p] && inEll(x, y, 0) && !wimper[p])) wm[p] = 1; }
  wm = weiten(weiten(wm, W, H, 4), W, H, -4); // schließen
  const gross = flaechenVon(wm, W, H, 100)[0];
  wm = new Uint8Array(N); for (const p of gross.pixel) wm[p] = 1;
  const weiss = leer(W, H);
  const wLoch = new Uint8Array(N), wDrin = new Uint8Array(N);
  const kern = weiten(hell, W, H, -1);
  for (let x = gross.x0; x < gross.x1; x++) {
    let yo = -1, yu = -1;
    for (let y = gross.y0; y < gross.y1; y++) if (wm[y * W + x]) { if (yo < 0) yo = y; yu = y; }
    if (yo < 0) continue;
    let oben = yo;
    while (oben > yo - 30 && (wimper[(oben - 1) * W + x] || wimperNah[(oben - 1) * W + x])) oben--;
    for (let y = oben; y <= yu; y++) wDrin[y * W + x] = 1;
  }
  { const zu = weiten(weiten(wDrin, W, H, 14), W, H, -14); for (let p = 0; p < N; p++) if (zu[p] && (wDrin[p] || wimper[p] || wimperNah[p] || am[p])) wDrin[p] = 1; }
  for (let y = gross.y0 - 30; y < gross.y1; y++) { // Zeilen schließen (keine Kerben)
    let a = -1, b = -1;
    for (let x = gross.x0; x < gross.x1; x++) if (wDrin[y * W + x]) { if (a < 0) a = x; b = x; }
    for (let x = a; a >= 0 && x <= b; x++) wDrin[y * W + x] = 1;
  }
  for (let p = 0; p < N; p++) {
    if (!wDrin[p]) continue;
    if (kern[p] && !inEll(p % W, (p / W) | 0, 3)) { G.data.copy(weiss.data, p * 4, p * 4, p * 4 + 3); weiss.data[p * 4 + 3] = 255; } else wLoch[p] = 1;
  }
  {
    // Verdecktes in reinem Augenweiß (Mittel der hellsten Pixel), danach Übergänge glätten
    let r = 0, g = 0, b = 0, n = 0;
    for (let p = 0; p < N; p++) if (weiss.data[p * 4 + 3] && lum(weiss.data[p * 4], weiss.data[p * 4 + 1], weiss.data[p * 4 + 2]) > 238) { r += weiss.data[p * 4]; g += weiss.data[p * 4 + 1]; b += weiss.data[p * 4 + 2]; n++; }
    for (let p = 0; p < N; p++) if (wLoch[p]) { weiss.data[p * 4] = r / n; weiss.data[p * 4 + 1] = g / n; weiss.data[p * 4 + 2] = b / n; weiss.data[p * 4 + 3] = 255; }
  }
  for (let runde = 0; runde < 12; runde++) {
    const alt = Buffer.from(weiss.data);
    for (let p = 0; p < N; p++) {
      if (!wLoch[p]) continue;
      for (let c = 0; c < 3; c++) {
        let sum = 0, n = 0;
        for (const d of [-1, 1, -W, W, 0]) { const q = p + d; if (q >= 0 && q < N && alt[q * 4 + 3]) { sum += alt[q * 4 + c]; n++; } }
        weiss.data[p * 4 + c] = sum / n;
      }
    }
  }
  // weicher Rand nach außen (zur Haut hin)
  const rand = weiten(wDrin, W, H, -1);
  for (let p = 0; p < N; p++) if (weiss.data[p * 4 + 3] && !rand[p]) weiss.data[p * 4 + 3] = 140;
  await schreibe(`weiss_${seite}`, weiss, 4);

  // Lid: Wimpern (saubere Kante aus der Dunkelheit) + Lidfalte
  const lid = ebene(falte[k], 2);
  let wr = 0, wg = 0, wb = 0, wn = 0;
  for (let p = 0; p < N; p++) if (wimper[p]) { wr += G.data[p * 4]; wg += G.data[p * 4 + 1]; wb += G.data[p * 4 + 2]; wn++; }
  wr /= wn; wg /= wn; wb /= wn;
  const wRand = weiten(wimper, W, H, 2);
  for (let p = 0; p < N; p++) {
    if (!wRand[p] || viol[p]) continue;
    const [r, g, b] = rgb(p);
    const al = wimper[p] ? 1 : Math.max(0, Math.min(1, (170 - lum(r, g, b)) / 120));
    if (al * 255 < lid.data[p * 4 + 3]) continue;
    lid.data[p * 4] = wimper[p] ? r : wr; lid.data[p * 4 + 1] = wimper[p] ? g : wg; lid.data[p * 4 + 2] = wimper[p] ? b : wb; lid.data[p * 4 + 3] = Math.round(al * 255);
  }
  await schreibe(`lid_${seite}`, lid, 6);

  // Lidkanten je Spalte (Öffnung des Auges)
  const SP = 13, oben = [], unten = [];
  for (let i = 0; i < SP; i++) {
    const x = Math.round(gross.x0 + ((gross.x1 - 1 - gross.x0) * i) / (SP - 1));
    let yo = null, yu = null;
    for (let y = gross.y0; y < gross.y1; y++) if (wm[y * W + x]) { if (yo === null) yo = y; yu = y; }
    oben.push(OY + (yo ?? cy)); unten.push(OY + (yu ?? cy));
  }
  masse.augen[seite] = {
    iris: { cx: OX + cx, cy: OY + cy, rx, ry },
    oeffnung: { x0: OX + gross.x0, x1: OX + gross.x1 - 1, oben, unten },
    mitte: [OX + (gross.x0 + gross.x1) / 2, OY + (gross.y0 + gross.y1) / 2],
  };
}
for (let k = 0; k < brauen.length; k++) await schreibe(`braue_${k === 0 ? 'l' : 'r'}`, ebene(maskeVon([brauen[k]])));
if (mund) { await schreibe('mund_ruhe', ebene(maskeVon([mund]))); masse.mund = [OX + mund.cx, OY + mund.cy, mund.x1 - mund.x0, mund.y1 - mund.y0]; }

// ---- Schädel auf die Haarsilhouette stutzen (der erzeugte Kahlkopf ist größer als das Haar)
const vh = await laden('teile/vorderhaar.webp');
const vl = lage.vorderhaar;
const vAlpha = (X, Y) => { const x = X - vl.x, y = Y - vl.y; return x >= 0 && y >= 0 && x < vh.width && y < vh.height && vh.data[(y * vh.width + x) * 4 + 3] > 128; };
// je Zeile die Spanne des Vorderhaars, je Spalte seine Oberkante: dazwischen liegt das Gesicht
const RAND = 18;
const zeile = Array.from({ length: H }, (_, y) => { let a = -1, b = -1; for (let x = 0; x < W; x++) if (vAlpha(x + OX, y + OY)) { if (a < 0) a = x; b = x; } return [a, b]; });
const spalte = Array.from({ length: W }, (_, x) => { for (let y = 0; y < H; y++) if (vAlpha(x + OX, y + OY)) return y; return H; });
const GRENZE = masse.augen.l.oeffnung.unten[6] - OY + 60; // darunter (Wangen, Kinn, Hals) bleibt alles
let gestutzt = 0;
for (let y = 0; y < GRENZE; y++)
  for (let x = 0; x < W; x++) {
    const p = y * W + x;
    if (!kopf.data[p * 4 + 3]) continue;
    const [a, b] = zeile[y];
    if (a < 0 || x < a + RAND || x > b - RAND || y < spalte[x] + RAND) { kopf.data[p * 4 + 3] = 0; gestutzt++; }
  }
// nur die größte zusammenhängende Fläche behalten (Splitter vom Stutzen weg)
{
  const km = new Uint8Array(N);
  for (let p = 0; p < N; p++) km[p] = kopf.data[p * 4 + 3] > 0 ? 1 : 0;
  const gr = new Uint8Array(N);
  for (const p of flaechenVon(km, W, H, 1)[0].pixel) gr[p] = 1;
  for (let p = 0; p < N; p++) if (!gr[p]) kopf.data[p * 4 + 3] = 0;
}
// Hals abtrennen: er gehört unter den Kragen und hängt am Torso, der Kopf liegt darüber
{
  const breite = (y) => { let a = -1, b = -1; for (let x = 0; x < W; x++) if (kopf.data[(y * W + x) * 4 + 3] > 128) { if (a < 0) a = x; b = x; } return [a, b]; };
  let yu = H - 1;
  while (breite(yu)[0] < 0) yu--;
  let kinn = yu;
  while (kinn > 0 && breite(kinn)[1] - breite(kinn)[0] < 0.4 * W) kinn--;
  const [ha, hb] = breite(Math.min(yu, kinn + 12));
  const hals = leer(W, H);
  const HOCH = 70; // so weit reicht der Hals unter das Kinn (verdeckt)
  for (let y = kinn - HOCH; y <= yu; y++)
    for (let x = ha - 2; x <= hb + 2; x++) {
      // oberhalb des Kinns nur Haut (ohne die dunkle Randlinie), schmaler als der Kopf
      if (y < kinn + 8 && (x < ha + 18 || x > hb - 18)) continue;
      const q = (Math.max(y, kinn + 8) * W + x) * 4;
      kopf.data.copy(hals.data, (y * W + x) * 4, q, q + 4);
    }
  for (let y = kinn + 3; y <= yu; y++) for (let x = 0; x < W; x++) kopf.data[(y * W + x) * 4 + 3] = 0;
  await schreibe('hals', hals, 2);
  masse.kinn = OY + kinn;
}
// Menschenohren weg (die KI hat dem kahlen Kopf welche gemalt; Nyu hat Katzenohren): an der Wangenlinie
// abschneiden und die Kontur dort nachziehen
{
  const linien = [
    { seite: -1, pkt: [[56, 640], [74, 700], [109, 760], [134, 800], [146, 866], [166, 896]] },
    { seite: 1, pkt: [[942, 640], [924, 700], [890, 760], [864, 800], [850, 866], [830, 896]] },
  ];
  const KONTUR = [84, 38, 34];
  for (const { seite, pkt } of linien)
    for (let y = pkt[0][1] - 30; y <= pkt[pkt.length - 1][1]; y++) {
      let i = 0;
      while (i < pkt.length - 2 && y > pkt[i + 1][1]) i++;
      const [x0, y0] = pkt[i], [x1, y1] = pkt[i + 1];
      const bx = y < pkt[0][1] ? pkt[0][0] : x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
      for (let x = 0; x < W; x++) {
        const a = (x - bx) * -seite; // > 0: innen
        const q = (y * W + x) * 4;
        if (!kopf.data[q + 3]) continue;
        if (a < 0) kopf.data[q + 3] = y < pkt[0][1] ? kopf.data[q + 3] : 0;
        else if (a < 8 && y >= pkt[0][1]) { kopf.data[q] = KONTUR[0]; kopf.data[q + 1] = KONTUR[1]; kopf.data[q + 2] = KONTUR[2]; }
        else if (a < 44 && y < pkt[1][1] && lum(kopf.data[q], kopf.data[q + 1], kopf.data[q + 2]) < 150) {
          // Reste der Ohrlinie innen: mit der Haut daneben übermalen
          const h = (y * W + Math.round(bx - seite * 48)) * 4;
          kopf.data.copy(kopf.data, q, h, h + 3);
        }
      }
    }
}
await schreibe('kopf', kopf, 4);
console.log('Schädel gestutzt um', gestutzt, 'Pixel');
writeFileSync('teile/gesicht.json', JSON.stringify(masse, null, 1));
writeFileSync('teile/teile.json', JSON.stringify(lage, null, 1));
console.log(JSON.stringify(masse.augen.l.iris), JSON.stringify(masse.augen.r.iris), masse.mund);
