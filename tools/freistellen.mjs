// Stellt ein Bild auf grünem Grund (Chroma-Key) frei: Grün → transparent, Grünstich an Kanten entfernt.
// Aufruf: node tools/freistellen.mjs <quelle> <ziel.png>
import sharp from 'sharp';

export async function freistellen(quelle) {
  const { data, info } = await sharp(quelle).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height;
  for (let i = 0; i < n; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    // wie stark Grün die anderen Kanäle überragt
    const ueber = g - Math.max(r, b);
    let a = 255;
    if (ueber > 90) a = 0;
    else if (ueber > 30) a = Math.round(255 * (1 - (ueber - 30) / 60));
    if (ueber > 0) data[i * 4 + 1] = Math.max(r, b); // Grünstich raus
    data[i * 4 + 3] = Math.min(data[i * 4 + 3], a);
  }
  return sharp(data, { raw: info }).png();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [quelle, ziel] = process.argv.slice(2);
  await (await freistellen(quelle)).toFile(ziel);
}
