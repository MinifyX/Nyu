import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { UWU_POSEN, UWU_POSEN_NAMEN } from '../src/uwu.ts';

describe('Posen für die UwUSuite', () => {
  it('hat für jede Datei in assets/ einen Eintrag mit 1x und 2x', () => {
    const dateien = readdirSync(new URL('../assets/', import.meta.url)).filter((d) => d.endsWith('.webp'));
    const namen = dateien.filter((d) => !d.includes('@2x')).map((d) => d.replace('.webp', ''));
    expect([...UWU_POSEN_NAMEN].sort()).toEqual(namen.sort());
    for (const name of namen) expect(dateien).toContain(`${name}@2x.webp`);
  });

  it('kennt die Größe jeder Pose', () => {
    for (const pose of Object.values(UWU_POSEN)) {
      expect(pose.width).toBeGreaterThan(100);
      expect(pose.height).toBeGreaterThan(100);
    }
  });

  it('liefert uwu.json für loadNyuPoses() mit denselben Posen und Größen', () => {
    const json = JSON.parse(readFileSync(new URL('../assets/uwu.json', import.meta.url), 'utf8'));
    for (const name of UWU_POSEN_NAMEN) {
      const { width, height } = UWU_POSEN[name];
      expect(json[name]).toEqual({ width, height });
    }
    expect(Object.keys(json).sort()).toEqual([...UWU_POSEN_NAMEN].sort());
  });
});
