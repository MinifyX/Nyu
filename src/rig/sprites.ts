// Die Bildchen der Effekte (Herz, Stern, Z …), gezeichnet statt geladen. Eigenes Modul ohne Klassen, damit
// auch die Node-Werkzeuge (PSD-Export) es direkt laden können.

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Zeichner für die Bildchen, jeweils in ein Quadrat der Kantenlänge g */
export const SPRITES: Record<string, (c: Ctx, g: number) => void> = {
  herz: (c, g) => {
    const s = g / 100;
    c.beginPath();
    c.moveTo(50 * s, 86 * s);
    c.bezierCurveTo(8 * s, 58 * s, 6 * s, 22 * s, 30 * s, 16 * s);
    c.bezierCurveTo(42 * s, 13 * s, 50 * s, 24 * s, 50 * s, 30 * s);
    c.bezierCurveTo(50 * s, 24 * s, 58 * s, 13 * s, 70 * s, 16 * s);
    c.bezierCurveTo(94 * s, 22 * s, 92 * s, 58 * s, 50 * s, 86 * s);
    c.closePath();
    c.fillStyle = '#ff7f8e';
    c.fill();
    c.lineWidth = 6 * s;
    c.lineJoin = 'round';
    c.strokeStyle = '#c9485c';
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.beginPath();
    c.ellipse(32 * s, 32 * s, 8 * s, 5 * s, -0.7, 0, Math.PI * 2);
    c.fill();
  },
  stern: (c, g) => {
    const m = g / 2, a = g * 0.46, i = g * 0.11;
    c.beginPath();
    for (let k = 0; k < 8; k++) {
      const r = k % 2 ? i : a, w = (k * Math.PI) / 4 - Math.PI / 2;
      c[k ? 'lineTo' : 'moveTo'](m + Math.cos(w) * r, m + Math.sin(w) * r);
    }
    c.closePath();
    c.fillStyle = '#ffc94f';
    c.fill();
    c.lineWidth = g * 0.05;
    c.lineJoin = 'round';
    c.strokeStyle = '#e39a2d';
    c.stroke();
  },
  z: (c, g) => {
    c.font = `900 ${g * 0.8}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = g * 0.14;
    c.strokeStyle = '#7d6bb8';
    c.strokeText('Z', g / 2, g * 0.54);
    c.fillStyle = '#e9e2ff';
    c.fillText('Z', g / 2, g * 0.54);
  },
  ausruf: (c, g) => {
    c.lineCap = 'round';
    c.translate(g * 0.2, g * 0.85);
    for (const [w, l] of [[-1.25, 0.62], [-0.8, 0.78], [-0.3, 0.6]] as const) {
      const x0 = Math.cos(w) * g * 0.22, y0 = Math.sin(w) * g * 0.22, x1 = Math.cos(w) * g * l, y1 = Math.sin(w) * g * l;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.lineWidth = g * 0.13;
      c.strokeStyle = '#e39a2d';
      c.stroke();
      c.lineWidth = g * 0.075;
      c.strokeStyle = '#ffc94f';
      c.stroke();
    }
  },
  note: (c, g) => {
    const s = g / 100;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const form = () => {
      c.beginPath();
      c.ellipse(34 * s, 74 * s, 15 * s, 11 * s, -0.4, 0, Math.PI * 2);
      c.moveTo(47 * s, 72 * s);
      c.lineTo(47 * s, 20 * s);
      c.quadraticCurveTo(62 * s, 22 * s, 74 * s, 40 * s);
    };
    form();
    c.lineWidth = 15 * s;
    c.strokeStyle = '#7d6bb8';
    c.stroke();
    form();
    c.lineWidth = 7 * s;
    c.strokeStyle = '#c8b8f5';
    c.stroke();
    c.fillStyle = '#c8b8f5';
    c.beginPath();
    c.ellipse(34 * s, 74 * s, 13 * s, 9 * s, -0.4, 0, Math.PI * 2);
    c.fill();
  },
  tropfen: (c, g) => {
    const s = g / 100;
    c.beginPath();
    c.moveTo(50 * s, 10 * s);
    c.bezierCurveTo(56 * s, 34 * s, 78 * s, 48 * s, 78 * s, 66 * s);
    c.arc(50 * s, 66 * s, 28 * s, 0, Math.PI);
    c.bezierCurveTo(22 * s, 48 * s, 44 * s, 34 * s, 50 * s, 10 * s);
    c.closePath();
    c.fillStyle = '#bfe6ff';
    c.fill();
    c.lineWidth = 6 * s;
    c.lineJoin = 'round';
    c.strokeStyle = '#6fa9d6';
    c.stroke();
  },
  frage: (c, g) => {
    c.font = `900 ${g * 0.86}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = g * 0.14;
    c.strokeStyle = '#e39a2d';
    c.strokeText('?', g / 2, g * 0.54);
    c.fillStyle = '#ffd978';
    c.fillText('?', g / 2, g * 0.54);
  },
};
export const SPRITE_GROESSE = 192;
