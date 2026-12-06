// Ausschnitt eines Bildes vergrößert mit Messraster. Aufruf: node tools/raster.mjs bild ziel x0 y0 w h zoom schritt [dx dy]
import sharp from 'sharp';
const [bild, ziel, ...z] = process.argv.slice(2);
const [x0, y0, w, h, zoom, schritt, dx = 0, dy = 0] = z.map(Number);
const buf = await sharp(bild).extract({ left: x0 + dx, top: y0 + dy, width: w, height: h }).flatten({ background: '#7799bb' }).resize(w * zoom, h * zoom, { kernel: 'nearest' }).png().toBuffer();
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * zoom}" height="${h * zoom}">`;
for (let x = Math.ceil(x0 / schritt) * schritt; x < x0 + w; x += schritt)
  svg += `<line x1="${(x - x0) * zoom}" y1="0" x2="${(x - x0) * zoom}" y2="${h * zoom}" stroke="#fff" stroke-opacity=".45"/><text x="${(x - x0) * zoom + 2}" y="11" font-size="11" fill="#ff0" stroke="#000" stroke-width=".4">${x}</text>`;
for (let y = Math.ceil(y0 / schritt) * schritt; y < y0 + h; y += schritt)
  svg += `<line x1="0" y1="${(y - y0) * zoom}" x2="${w * zoom}" y2="${(y - y0) * zoom}" stroke="#fff" stroke-opacity=".45"/><text x="2" y="${(y - y0) * zoom - 2}" font-size="11" fill="#ff0" stroke="#000" stroke-width=".4">${y}</text>`;
await sharp(buf).composite([{ input: Buffer.from(svg + '</svg>') }]).toFile(ziel);
