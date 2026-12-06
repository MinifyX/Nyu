// Kontaktbogen: alle Bilder eines Ordners auf kariertem Grund, mit Namen und Größe.
// Aufruf: node tools/kontakt.mjs <ordner> <ziel.png> [filter-regex] [zelle]
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [dir, out, filter = '.', zelleArg = '200'] = process.argv.slice(2);
const Z = Number(zelleArg);
const files = readdirSync(dir).filter((f) => /\.(webp|png)$/.test(f) && new RegExp(filter).test(f)).sort();
const cols = Math.ceil(Math.sqrt(files.length * 1.6));
const rows = Math.ceil(files.length / cols);
const c = createCanvas(cols * Z, rows * (Z + 18));
const g = c.getContext('2d');
g.fillStyle = '#6a8'; g.fillRect(0, 0, c.width, c.height);
for (let i = 0; i < files.length; i++) {
  const img = await loadImage(join(dir, files[i]));
  const x = (i % cols) * Z, y = Math.floor(i / cols) * (Z + 18);
  g.fillStyle = (i + Math.floor(i / cols)) % 2 ? '#5b9' : '#7a9'; g.fillRect(x, y, Z, Z + 18);
  const s = Math.min((Z - 8) / img.width, (Z - 8) / img.height, 1.5);
  g.drawImage(img, x + (Z - img.width * s) / 2, y + (Z - img.height * s) / 2, img.width * s, img.height * s);
  g.fillStyle = '#000'; g.font = '11px sans-serif';
  g.fillText(`${files[i].replace(/\.\w+$/, '')} ${img.width}x${img.height}`, x + 3, y + Z + 12);
}
writeFileSync(out, c.toBuffer('image/png'));
console.log(files.length, 'Bilder', c.width, c.height);
