// Bildchen, die gezeichnet statt geladen werden: Sternaugen und das zusätzliche Wangenrot.
// Läuft im Browser und in Node (PSD-Export), darum nur die gemeinsame 2D-Schnittstelle.

import { SPRITES } from './sprites.ts';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export const WANGE_GROESSE = { w: 230, h: 150 };

/** Iris mit gelbem Funkelstern in der Mitte (Ausdruck „Sternaugen"). */
export function zeichneSternIris(x: Ctx, iris: CanvasImageSource, w: number, h: number): void {
  x.drawImage(iris, 0, 0, w, h);
  const g = Math.min(w, h) * 0.86;
  x.save();
  x.translate(w / 2 - g / 2, h / 2 - g / 2);
  SPRITES.stern(x, g);
  x.fillStyle = 'rgba(255,255,255,.9)';
  x.beginPath();
  x.arc(g / 2, g / 2, g * 0.07, 0, Math.PI * 2);
  x.fill();
  x.restore();
}

/** Weiches Rot mit drei Strichen, liegt über dem gemalten Wangenrot. */
export function zeichneWange(x: Ctx): void {
  const { w, h } = WANGE_GROESSE;
  const v = x.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, 112);
  v.addColorStop(0, 'rgba(255,128,146,.62)');
  v.addColorStop(0.55, 'rgba(255,128,146,.3)');
  v.addColorStop(1, 'rgba(255,128,146,0)');
  x.save();
  x.translate(0, 26);
  x.scale(1, 0.65);
  x.fillStyle = v;
  x.fillRect(0, 0, w, h);
  x.restore();
  x.strokeStyle = 'rgba(232,92,116,.55)';
  x.lineWidth = 5;
  x.lineCap = 'round';
  for (const dx of [-30, 0, 30]) {
    x.beginPath();
    x.moveTo(121 + dx, 58);
    x.lineTo(107 + dx, 90);
    x.stroke();
  }
}
