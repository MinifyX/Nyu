// Setzt Teile in Ruhelage zusammen und stellt sie neben die Vorlage. Aufruf: node tools/probe.mjs ziel.png id1 id2 …
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { VORLAGE, M } from './ebenen-konst.mjs';
const [ziel, ...ids] = process.argv.slice(2);
const lage = JSON.parse(readFileSync('teile/teile.json', 'utf8'));
const W = VORLAGE.width, H = VORLAGE.height;
const lagen = [];
for (const id of ids) {
  const l = lage[id];
  let b = sharp(`teile/${id}.webp`).resize(Math.round(l.w / M), Math.round(l.h / M));
  let left = Math.round(l.x / M), top = Math.round(l.y / M);
  const buf = await b.png().toBuffer();
  // Zuschnitt, falls über den Rand
  const m = await sharp(buf).metadata();
  const cx = Math.max(0, -left), cy = Math.max(0, -top);
  const cw = Math.min(m.width - cx, W - Math.max(0, left)), ch = Math.min(m.height - cy, H - Math.max(0, top));
  lagen.push({ input: await sharp(buf).extract({ left: cx, top: cy, width: cw, height: ch }).toBuffer(), left: Math.max(0, left), top: Math.max(0, top) });
}
const fig = await sharp({ create: { width: W, height: H, channels: 4, background: '#8fa3b8' } }).composite(lagen).png().toBuffer();
const vor = await sharp('kunst/roh/master.webp').extract(VORLAGE).png().toBuffer();
await sharp({ create: { width: W * 2, height: H, channels: 4, background: '#8fa3b8' } })
  .composite([{ input: fig, left: 0, top: 0 }, { input: vor, left: W, top: 0 }]).png().toFile(ziel);
