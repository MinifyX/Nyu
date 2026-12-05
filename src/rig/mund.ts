// Nyus Mund wird gezeichnet statt aus Bildern gewählt: so geht er stufenlos von der Katzenschnute (ω) über das
// offene Lachen (D-Form mit Zunge und Eckzahn) bis zum kleinen „o" – passend für Lipsync.

export const MUND_GROESSE = { w: 280, h: 240, x0: 140, y0: 60 };
const LINIE = '#6a2a2c';
const INNEN = '#8f3040';
const ZUNGE = '#f48d9d';
const N = 40;

export type MundForm = { offen: number; form: number };

/** Ober- und Unterkante als Punktlisten (Koordinaten um die Mundspitze) – auch für Tests. */
export function mundKanten(offen: number, form: number): { oben: [number, number][]; unten: [number, number][]; w: number; h: number } {
  const breit = Math.max(0, form), rund = Math.max(0, -form);
  const auf = Math.min(1, offen / 0.3);
  const w = 50 * (1 + breit * (0.18 + 0.3 * auf) - rund * (0.25 + 0.3 * auf));
  const h = offen * (86 + 12 * breit - 14 * rund);
  const schnute = 1 - auf * (0.75 + 0.25 * rund);
  const oben: [number, number][] = [], unten: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const x = -w + (2 * w * i) / N;
    const t = Math.abs(x) / w;
    const bogen = Math.sqrt(Math.max(0, 1 - t * t));
    // Katzenschnute: zwei Bögen, Ecken etwas höher als die Bogenmitte; breit = Ecken hoch, rund = flach
    const yKatze = (15 * Math.sin(Math.PI * t) + 9 * t * t) * schnute - breit * 10 * t * t * (1 - auf * 0.5) + rund * (1 - auf) * 6 * (1 - t);
    const yD = yKatze, yO = -h * 0.38 * bogen + 8;
    const o = rund * auf;
    oben.push([x, yD + (yO - yD) * o]);
    const uD = yKatze + h * Math.pow(bogen, 0.75), uO = h * 0.7 * bogen + 8;
    unten.push([x, uD + (uO - uD) * o]);
  }
  return { oben, unten, w, h };
}

/** Zeichnet den Mund in eine 2D-Fläche der Größe MUND_GROESSE. */
export function zeichneMund(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, { offen, form }: MundForm): void {
  const { w: W, h: H, x0, y0 } = MUND_GROESSE;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.setTransform(1, 0, 0, 1, x0, y0);
  const { oben, unten, w, h } = mundKanten(offen, form);
  ctx.lineWidth = 10.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = LINIE;
  const linie = (p: [number, number][], weiter = false) => p.forEach(([x, y], i) => (i === 0 && !weiter ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  if (h < 5) {
    ctx.beginPath();
    linie(oben);
    ctx.stroke();
    return;
  }
  const umriss = () => {
    ctx.beginPath();
    linie(oben);
    linie([...unten].reverse(), true);
    ctx.closePath();
  };
  ctx.save();
  umriss();
  ctx.fillStyle = INNEN;
  ctx.fill();
  ctx.clip();
  // Zunge
  ctx.fillStyle = ZUNGE;
  ctx.beginPath();
  ctx.ellipse(0, h + 12, w * 0.62, Math.max(6, h * 0.5), 0, 0, Math.PI * 2);
  ctx.fill();
  // Eckzahn (nur beim Lachen)
  const zahn = Math.min(1, h / 40) * Math.min(1, Math.max(0, form + 0.6) / 0.5);
  if (zahn > 0.05) {
    const zx = -w * 0.46, zy = oben[Math.round(N * 0.27)][1] - 4;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(zx - 11, zy);
    ctx.lineTo(zx + 11, zy);
    ctx.lineTo(zx + 1, zy + 26 * zahn);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  umriss();
  ctx.stroke();
}

/** Auf Stufen runden, damit die Textur nur bei sichtbarer Änderung neu gezeichnet wird. */
export const mundSchluessel = (m: MundForm): number => Math.round(m.offen * 60) * 1000 + Math.round((m.form + 1) * 40);
