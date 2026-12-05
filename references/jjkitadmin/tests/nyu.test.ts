import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  aktuellerAuftritt,
  beende,
  nyuDarf,
  stelleEntlang,
  trittAuf,
  waehleRand,
  wartezeit,
  wuerfleVariante,
} from '../../src/jjkitadmin-web/logik/nyu.ts';

test('Nyu_nur_in_MinifyX_mit_voller_Bewegung_und_nicht_abgeschaltet', () => {
  assert.equal(nyuDarf('minifyx', 'voll', 'an'), true);
  assert.equal(nyuDarf('minifyx', 'voll', undefined), true);
  assert.equal(nyuDarf('jjk', 'voll', 'an'), false);
  assert.equal(nyuDarf('minifyx', 'reduziert', 'an'), false);
  assert.equal(nyuDarf('minifyx', 'voll', 'aus'), false);
});

test('Erster_Auftritt_nach_einer_halben_bis_anderthalb_Minuten', () => {
  assert.equal(wartezeit(true, 0), 30_000);
  assert.equal(wartezeit(true, 1), 90_000);
});

test('Weitere_Auftritte_alle_drei_bis_acht_Minuten_auch_bei_Ausreissern', () => {
  assert.equal(wartezeit(false, 0), 180_000);
  assert.equal(wartezeit(false, 1), 480_000);
  assert.equal(wartezeit(false, 5), 480_000);
  assert.equal(wartezeit(false, -1), 180_000);
});

test('Rand_meist_unten_sonst_rechts_oder_oben', () => {
  assert.equal(waehleRand(0.1), 'unten');
  assert.equal(waehleRand(0.6), 'rechts');
  assert.equal(waehleRand(0.9), 'oben');
});

test('Stelle_entlang_des_Rands_haelt_Abstand_zu_den_Ecken', () => {
  assert.equal(stelleEntlang(0), 0.15);
  assert.ok(Math.abs(stelleEntlang(1) - 0.85) < 1e-9);
});

test('Ohne_Erlaubnis_tritt_Nyu_nicht_auf', () => {
  beende();
  assert.equal(trittAuf({ art: 'gucken', rand: 'unten', entlang: 0.5 }, false), false);
  assert.equal(aktuellerAuftritt(), null);
});

test('Jubel_verdraengt_Gucken_aber_nicht_umgekehrt', () => {
  beende();
  assert.equal(trittAuf({ art: 'gucken', rand: 'unten', entlang: 0.5 }, true), true);
  assert.equal(trittAuf({ art: 'jubel', rand: 'unten', entlang: 0.5, x: 10, y: 20 }, true), true);
  assert.equal(aktuellerAuftritt()?.art, 'jubel');
  assert.equal(trittAuf({ art: 'gucken', rand: 'oben', entlang: 0.5 }, true), false);
  const id = aktuellerAuftritt()!.id;
  beende(id - 1);
  assert.equal(aktuellerAuftritt()?.art, 'jubel', 'ein alter Auftritt beendet keinen neueren');
  beende(id);
  assert.equal(aktuellerAuftritt(), null);
});

test('Jeder_Auftritt_bekommt_eine_eigene_Spielart', () => {
  assert.deepEqual(wuerfleVariante(0.2, 0, 0), { spiegel: true, schwung: -1.3, tiefe: 4 });
  assert.deepEqual(wuerfleVariante(0.8, 1, 1), { spiegel: false, schwung: 1.3, tiefe: 30 });
  const mitte = wuerfleVariante(0.5, 0.5, 0.5);
  assert.equal(mitte.schwung, 0.7);
  assert.equal(mitte.tiefe, 17);
});
