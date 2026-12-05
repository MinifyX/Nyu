import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  RIG,
  bildnamen,
  knotenIds,
  nachschwingen,
  vorfahren,
  wertBei,
  zuKeyframes,
  FEDERN,
} from '../../src/jjkitadmin-web/logik/nyu-rig.ts';
import { ANIMATIONEN } from '../../src/jjkitadmin-web/logik/nyu-animationen.ts';

test('Jedes_Bild_des_Rigs_liegt_als_Datei_vor', () => {
  for (const name of bildnamen()) {
    assert.ok(existsSync(new URL(`../../src/jjkitadmin-web/nyu/rig/${name}.webp`, import.meta.url)), name);
  }
});

test('Knoten_IDs_sind_eindeutig', () => {
  const ids = knotenIds();
  assert.equal(new Set(ids).size, ids.length);
});

test('Animationen_bewegen_nur_vorhandene_Knoten', () => {
  const ids = new Set(knotenIds(RIG));
  for (const [name, a] of Object.entries(ANIMATIONEN)) {
    for (const id of Object.keys(a.spuren)) assert.ok(ids.has(id), `${name}: ${id}`);
  }
});

test('Federteile_haengen_im_Skelett', () => {
  for (const id of Object.keys(FEDERN)) assert.ok(vorfahren(id), id);
  assert.deepEqual(vorfahren('ohr_l'), ['huefte', 'torso', 'kopf']);
});

test('Werte_zwischen_Schluesseln_und_ohne_Angabe', () => {
  const spur = [
    { t: 0, r: 0 },
    { t: 1, r: 10 },
  ];
  assert.equal(wertBei(spur, 0.5, 'r'), 5);
  assert.equal(wertBei(spur, 0.5, 'sx'), 1);
  assert.equal(wertBei(undefined, 0.3, 'dy'), 0);
});

test('Schluesselbilder_fuellen_fehlende_Werte_auf', () => {
  const k = zuKeyframes([{ t: 0.5, r: 10 }]);
  assert.equal(k.length, 3);
  assert.equal(k[0].offset, 0);
  assert.match(String(k[2].transform), /rotate\(10deg\)/);
});

test('Nachschwingen_bleibt_in_Grenzen_und_ruht_ohne_Bewegung', () => {
  for (const [name, a] of Object.entries(ANIMATIONEN)) {
    for (const [id, f] of Object.entries(FEDERN)) {
      for (const s of nachschwingen(a, id)) assert.ok(Math.abs(s.r!) <= f.max, `${name}/${id}`);
    }
  }
  const still = nachschwingen({ dauer: 1000, spuren: {} }, 'pony');
  assert.ok(still.every((s) => s.r === 0));
});
