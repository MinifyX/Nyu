// Nyus Animationen, von Hand gesetzt: Schlüsselbilder je Knochen (Hüfte, Torso, Kopf, Arme, Hände, Beine)
// und ein Zeitplan für den Ausdruck. Haare, Ohren, Schleife und Schweif schwingen von selbst nach (Federn in
// nyu-rig.ts); Blinzeln und Ohrzucken kommen in komponenten/nyu-figur.tsx dazu.
//
// Richtung: positive Drehung = im Uhrzeigersinn. Der linke Arm (Bildschirm) hebt sich mit +, der rechte mit −.
// Die Hüfte ist der Ursprung; Stauchen an der Hüfte hebt die Füße an, darum wird dabei dy mit ausgeglichen.

import type { Animation } from './nyu-rig.ts';

/** Kurven bis zum nächsten Schlüsselbild */
const E = {
  weich: 'cubic-bezier(0.45, 0, 0.55, 1)',
  raus: 'cubic-bezier(0.2, 0.7, 0.3, 1)', // schnell los, sanft ankommen
  rein: 'cubic-bezier(0.6, 0, 0.9, 0.4)', // sanft los, schnell weg
  sprung: 'cubic-bezier(0.25, 0.9, 0.4, 1)',
  fall: 'cubic-bezier(0.55, 0, 0.85, 0.35)',
  feder:
    'linear(0, 0.24 7%, 0.6 14%, 0.92 22%, 1.08 30%, 1.11 36%, 1.07 42%, 1.01 50%, 0.98 60%, 0.985 70%, 1)',
};

/** Ruhe: atmet, wiegt den Kopf, die Arme pendeln ein wenig nach. Schleife. */
const ruhe: Animation = {
  dauer: 3600,
  schleife: true,
  spuren: {
    huefte: [
      { t: 0, r: 0, dx: 0, e: E.weich },
      { t: 0.5, r: 0.8, dx: 1.5, e: E.weich },
      { t: 1, r: 0, dx: 0 },
    ],
    torso: [
      { t: 0, sy: 1, sx: 1, r: 0, e: E.weich },
      { t: 0.4, sy: 1.018, sx: 0.992, r: -0.6, e: E.weich },
      { t: 1, sy: 1, sx: 1, r: 0 },
    ],
    kopf: [
      { t: 0, r: -2, dy: 0, e: E.weich },
      { t: 0.45, r: 2.5, dy: -1.5, e: E.weich },
      { t: 1, r: -2, dy: 0 },
    ],
    arm_l: [
      { t: 0, r: 4, e: E.weich },
      { t: 0.55, r: 7, e: E.weich },
      { t: 1, r: 4 },
    ],
    arm_r: [
      { t: 0, r: -4, e: E.weich },
      { t: 0.6, r: -7.5, e: E.weich },
      { t: 1, r: -4 },
    ],
    hand_l: [{ t: 0, r: -4 }],
    hand_r: [{ t: 0, r: 4 }],
  },
  ausdruck: [{ t: 0, augen: 'offen', mund: 'katze', hand_l: 'faust', hand_r: 'faust' }],
};

/** Winken: rechter Arm oben, Hand winkt aus dem Handgelenk, Körper wippt mit. Schleife (Anmeldung, Credits). */
const winken: Animation = {
  dauer: 1500,
  schleife: true,
  spuren: {
    huefte: [
      { t: 0, dy: 0, r: 0, e: E.weich },
      { t: 0.25, dy: -3, r: -1, e: E.weich },
      { t: 0.5, dy: 0, r: 0, e: E.weich },
      { t: 0.75, dy: -3, r: 1, e: E.weich },
      { t: 1, dy: 0, r: 0 },
    ],
    torso: [
      { t: 0, r: -1.5, e: E.weich },
      { t: 0.5, r: 1.5, e: E.weich },
      { t: 1, r: -1.5 },
    ],
    kopf: [
      { t: 0, r: 5, dy: 0, e: E.weich },
      { t: 0.3, r: 8, dy: -2, e: E.weich },
      { t: 0.6, r: 4, dy: 0, e: E.weich },
      { t: 1, r: 5, dy: 0 },
    ],
    arm_r: [
      { t: 0, r: -146, e: E.weich },
      { t: 0.25, r: -138, e: E.weich },
      { t: 0.5, r: -150, e: E.weich },
      { t: 0.75, r: -138, e: E.weich },
      { t: 1, r: -146 },
    ],
    hand_r: [
      { t: 0, r: -18, e: E.weich },
      { t: 0.25, r: 22, e: E.weich },
      { t: 0.5, r: -18, e: E.weich },
      { t: 0.75, r: 22, e: E.weich },
      { t: 1, r: -18 },
    ],
    arm_l: [
      { t: 0, r: 6, e: E.weich },
      { t: 0.5, r: 9, e: E.weich },
      { t: 1, r: 6 },
    ],
  },
  ausdruck: [{ t: 0, augen: 'froh', mund: 'zahn', hand_l: 'faust', hand_r: 'winken' }],
};

/**
 * Gucken: kommt hinter einer Kante hoch (die Bühne schneidet bei Kinnhöhe ab), hält sich mit den Pfoten fest,
 * schaut nach links und rechts, zwinkert, duckt sich mit Anlauf wieder weg. Einmalig.
 */
const gucken: Animation = {
  dauer: 4600,
  spuren: {
    huefte: [
      { t: 0, dy: 300, sy: 1.06, sx: 0.96, e: E.feder },
      { t: 0.16, dy: 0, sy: 1, sx: 1, e: E.weich },
      { t: 0.19, dy: 6, sy: 0.97, sx: 1.03, e: E.raus },
      { t: 0.24, dy: 0, sy: 1, sx: 1, e: E.weich },
      { t: 0.62, dy: 0, e: E.raus },
      { t: 0.68, dy: -14, sy: 1.02, sx: 0.99, e: E.weich },
      { t: 0.76, dy: 0, sy: 1, sx: 1, e: E.weich },
      { t: 0.84, dy: 0, e: E.weich },
      { t: 0.88, dy: 10, sy: 0.96, sx: 1.04, e: E.fall },
      { t: 1, dy: 320, sy: 1.06, sx: 0.96 },
    ],
    kopf: [
      { t: 0, r: 0, dy: -10, e: E.weich },
      { t: 0.14, r: 0, dy: -30, e: E.feder },
      { t: 0.2, r: 0, dy: -44, e: E.raus },
      { t: 0.3, r: -12, e: E.weich },
      { t: 0.38, r: -12, e: E.raus },
      { t: 0.5, r: 10, e: E.weich },
      { t: 0.58, r: 10, e: E.raus },
      { t: 0.66, r: -3, dy: -54, e: E.weich },
      { t: 0.76, r: 2, dy: -44, e: E.weich },
      { t: 0.86, r: 0, dy: -40, e: E.rein },
      { t: 1, r: -4, dy: -10 },
    ],
    torso: [
      { t: 0, r: 0, e: E.weich },
      { t: 0.3, r: -3, e: E.weich },
      { t: 0.5, r: 3, e: E.weich },
      { t: 0.7, r: 0 },
    ],
    arm_l: [
      { t: 0, r: 160, e: E.raus },
      { t: 0.18, r: 116, e: E.weich },
      { t: 0.32, r: 119, e: E.weich },
      { t: 0.5, r: 113, e: E.weich },
      { t: 0.86, r: 116, e: E.rein },
      { t: 1, r: 165 },
    ],
    arm_r: [
      { t: 0, r: -160, e: E.raus },
      { t: 0.2, r: -116, e: E.weich },
      { t: 0.34, r: -113, e: E.weich },
      { t: 0.52, r: -119, e: E.weich },
      { t: 0.86, r: -116, e: E.rein },
      { t: 1, r: -165 },
    ],
    hand_l: [
      { t: 0, r: 0, e: E.weich },
      { t: 0.2, r: 6, e: E.weich },
      { t: 0.28, r: 0, e: E.weich },
      { t: 1, r: 0 },
    ],
    hand_r: [
      { t: 0, r: 0, e: E.weich },
      { t: 0.22, r: -6, e: E.weich },
      { t: 0.3, r: 0, e: E.weich },
      { t: 1, r: 0 },
    ],
  },
  ausdruck: [
    { t: 0, augen: 'offen', mund: 'o', hand_l: 'pfote', hand_r: 'pfote' },
    { t: 0.22, mund: 'katze' },
    { t: 0.6, augen: 'staunen', mund: 'o' },
    { t: 0.68, auge_l: 'zwinker', auge_r: 'offen', mund: 'zahnzu' },
    { t: 0.8, augen: 'offen', mund: 'katze' },
  ],
};

/** Gruß beim Start: springt von unten herein, landet, winkt mit Freude, nimmt Anlauf und springt wieder weg. */
const gruss: Animation = {
  dauer: 4200,
  spuren: {
    huefte: [
      { t: 0, dy: 520, sy: 1.08, sx: 0.94, r: 0, e: E.sprung },
      { t: 0.13, dy: -30, sy: 1.05, sx: 0.96, e: E.fall },
      { t: 0.19, dy: 12, sy: 0.9, sx: 1.08, e: E.raus },
      { t: 0.25, dy: 0, sy: 1, sx: 1, e: E.weich },
      { t: 0.35, r: -2, dy: -3, e: E.weich },
      { t: 0.45, r: 2, dy: 0, e: E.weich },
      { t: 0.55, r: -2, dy: -3, e: E.weich },
      { t: 0.65, r: 2, dy: 0, e: E.weich },
      { t: 0.76, r: 0, dy: 0, sy: 1, sx: 1, e: E.weich },
      { t: 0.84, dy: 14, sy: 0.88, sx: 1.08, e: E.raus },
      { t: 0.9, dy: -40, sy: 1.08, sx: 0.94, e: E.fall },
      { t: 1, dy: 560, sy: 1.06, sx: 0.96 },
    ],
    bein_l: [
      { t: 0, r: 14, e: E.weich },
      { t: 0.15, r: 6, e: E.raus },
      { t: 0.22, r: 0, e: E.weich },
      { t: 0.86, r: 0, e: E.weich },
      { t: 0.94, r: 12 },
    ],
    bein_r: [
      { t: 0, r: -18, e: E.weich },
      { t: 0.15, r: -8, e: E.raus },
      { t: 0.22, r: 0, e: E.weich },
      { t: 0.86, r: 0, e: E.weich },
      { t: 0.94, r: -14 },
    ],
    torso: [
      { t: 0, r: 0, e: E.weich },
      { t: 0.19, r: 0, sy: 0.97, e: E.raus },
      { t: 0.26, r: -2, sy: 1, e: E.weich },
      { t: 0.5, r: 2, e: E.weich },
      { t: 0.76, r: 0 },
    ],
    kopf: [
      { t: 0, r: 0, dy: 0, e: E.weich },
      { t: 0.19, r: 0, dy: 5, e: E.raus },
      { t: 0.27, r: 7, dy: -2, e: E.weich },
      { t: 0.4, r: 10, dy: 0, e: E.weich },
      { t: 0.55, r: 5, e: E.weich },
      { t: 0.7, r: 9, e: E.weich },
      { t: 0.8, r: 0, dy: 3, e: E.weich },
      { t: 1, r: -3, dy: 0 },
    ],
    arm_r: [
      { t: 0, r: -165, e: E.weich },
      { t: 0.13, r: -150, e: E.raus },
      { t: 0.19, r: -40, e: E.raus },
      { t: 0.28, r: -150, e: E.weich },
      { t: 0.36, r: -138, e: E.weich },
      { t: 0.44, r: -150, e: E.weich },
      { t: 0.52, r: -138, e: E.weich },
      { t: 0.6, r: -150, e: E.weich },
      { t: 0.68, r: -140, e: E.weich },
      { t: 0.78, r: -20, e: E.weich },
      { t: 0.86, r: -30, e: E.fall },
      { t: 1, r: -170 },
    ],
    hand_r: [
      { t: 0, r: 0, e: E.weich },
      { t: 0.28, r: -16, e: E.weich },
      { t: 0.36, r: 24, e: E.weich },
      { t: 0.44, r: -16, e: E.weich },
      { t: 0.52, r: 24, e: E.weich },
      { t: 0.6, r: -16, e: E.weich },
      { t: 0.68, r: 20, e: E.weich },
      { t: 0.78, r: 0 },
    ],
    arm_l: [
      { t: 0, r: 165, e: E.weich },
      { t: 0.13, r: 140, e: E.raus },
      { t: 0.19, r: 30, e: E.raus },
      { t: 0.3, r: 10, e: E.weich },
      { t: 0.5, r: 14, e: E.weich },
      { t: 0.78, r: 10, e: E.weich },
      { t: 0.86, r: 30, e: E.fall },
      { t: 1, r: 170 },
    ],
  },
  ausdruck: [
    { t: 0, augen: 'froh', mund: 'zahn', hand_l: 'faust', hand_r: 'faust' },
    { t: 0.2, augen: 'stern', mund: 'zahn' },
    { t: 0.26, hand_r: 'winken', augen: 'froh' },
    { t: 0.72, augen: 'offen', mund: 'katze' },
    { t: 0.78, hand_r: 'faust' },
    { t: 0.83, augen: 'froh', mund: 'zahn' },
  ],
};

/** Jubel: ploppt auf, hüpft zweimal mit Armen hoch und angezogenen Beinen, Sternaugen. Einmalig. */
const jubel: Animation = {
  dauer: 2600,
  spuren: {
    huefte: [
      { t: 0, dy: 60, sx: 0.4, sy: 0.4, e: E.feder },
      { t: 0.12, dy: 0, sx: 1, sy: 1, e: E.weich },
      { t: 0.17, dy: 12, sx: 1.08, sy: 0.9, e: E.sprung },
      { t: 0.3, dy: -70, sx: 0.95, sy: 1.06, r: -5, e: E.fall },
      { t: 0.41, dy: 10, sx: 1.1, sy: 0.88, r: 0, e: E.raus },
      { t: 0.45, dy: 0, sx: 1, sy: 1, e: E.sprung },
      { t: 0.56, dy: -46, sx: 0.96, sy: 1.05, r: 5, e: E.fall },
      { t: 0.66, dy: 8, sx: 1.07, sy: 0.92, r: 0, e: E.raus },
      { t: 0.72, dy: 0, sx: 1, sy: 1, e: E.weich },
      { t: 0.86, dy: 0, sx: 1, sy: 1, e: E.rein },
      { t: 1, dy: 30, sx: 0.6, sy: 0.6 },
    ],
    bein_l: [
      { t: 0.17, r: 0, e: E.raus },
      { t: 0.3, r: 28, e: E.weich },
      { t: 0.41, r: 0, e: E.raus },
      { t: 0.56, r: 22, e: E.weich },
      { t: 0.66, r: 0 },
    ],
    bein_r: [
      { t: 0.17, r: 0, e: E.raus },
      { t: 0.3, r: -10, e: E.weich },
      { t: 0.41, r: 0, e: E.raus },
      { t: 0.56, r: -26, e: E.weich },
      { t: 0.66, r: 0 },
    ],
    kopf: [
      { t: 0, r: 0, dy: 0, e: E.weich },
      { t: 0.17, dy: 6, e: E.raus },
      { t: 0.3, r: 6, dy: -4, e: E.weich },
      { t: 0.41, r: 0, dy: 6, e: E.raus },
      { t: 0.56, r: -6, dy: -3, e: E.weich },
      { t: 0.66, r: 0, dy: 4, e: E.weich },
      { t: 0.76, r: 4, dy: 0, e: E.weich },
      { t: 1, r: 0 },
    ],
    arm_l: [
      { t: 0, r: 30, e: E.raus },
      { t: 0.14, r: 40, e: E.raus },
      { t: 0.17, r: 25, e: E.sprung },
      { t: 0.3, r: 132, e: E.weich },
      { t: 0.41, r: 118, e: E.weich },
      { t: 0.56, r: 138, e: E.weich },
      { t: 0.66, r: 124, e: E.weich },
      { t: 0.86, r: 130, e: E.rein },
      { t: 1, r: 20 },
    ],
    arm_r: [
      { t: 0, r: -30, e: E.raus },
      { t: 0.14, r: -40, e: E.raus },
      { t: 0.17, r: -25, e: E.sprung },
      { t: 0.3, r: -130, e: E.weich },
      { t: 0.41, r: -116, e: E.weich },
      { t: 0.56, r: -138, e: E.weich },
      { t: 0.66, r: -122, e: E.weich },
      { t: 0.86, r: -130, e: E.rein },
      { t: 1, r: -20 },
    ],
  },
  ausdruck: [
    { t: 0, augen: 'staunen', mund: 'ogross', hand_l: 'faust', hand_r: 'faust' },
    { t: 0.16, augen: 'froh', mund: 'zahn' },
    { t: 0.6, augen: 'stern' },
    { t: 0.84, augen: 'froh', mund: 'zahnzu' },
  ],
};

/** Döst: nickt langsam ein, schreckt hoch, döst wieder. Schleife (leere Listen). */
const doesen: Animation = {
  dauer: 7000,
  schleife: true,
  spuren: {
    huefte: [
      { t: 0, r: 0, e: E.weich },
      { t: 0.5, r: 1.5, e: E.weich },
      { t: 0.62, r: 0, e: E.raus },
      { t: 1, r: 0 },
    ],
    torso: [
      { t: 0, sy: 1, r: 0, e: E.weich },
      { t: 0.2, sy: 1.02, e: E.weich },
      { t: 0.4, sy: 1, r: 2, e: E.weich },
      { t: 0.55, sy: 1.02, r: 3, e: E.raus },
      { t: 0.6, sy: 1, r: -1, e: E.weich },
      { t: 0.8, sy: 1.02, r: 0, e: E.weich },
      { t: 1, sy: 1, r: 0 },
    ],
    kopf: [
      { t: 0, r: -4, dy: 0, e: E.weich },
      { t: 0.25, r: 6, dy: 4, e: E.weich },
      { t: 0.5, r: 14, dy: 9, e: E.rein },
      { t: 0.56, r: 18, dy: 12, e: E.raus },
      { t: 0.6, r: -6, dy: -6, e: E.feder },
      { t: 0.7, r: -2, dy: 0, e: E.weich },
      { t: 1, r: -4, dy: 0 },
    ],
    arm_l: [
      { t: 0, r: 3, e: E.weich },
      { t: 0.55, r: 0, e: E.raus },
      { t: 0.6, r: 18, e: E.weich },
      { t: 0.75, r: 3 },
    ],
    arm_r: [
      { t: 0, r: -3, e: E.weich },
      { t: 0.55, r: 0, e: E.raus },
      { t: 0.6, r: -20, e: E.weich },
      { t: 0.75, r: -3 },
    ],
  },
  ausdruck: [
    { t: 0, augen: 'zu', mund: 'schmoll', hand_l: 'faust', hand_r: 'faust' },
    { t: 0.58, augen: 'staunen', mund: 'o' },
    { t: 0.7, augen: 'halb', mund: 'laecheln' },
    { t: 0.8, augen: 'zu', mund: 'schmoll' },
  ],
};

export const ANIMATIONEN = { ruhe, winken, gucken, gruss, jubel, doesen } satisfies Record<string, Animation>;
export type Animationsname = keyof typeof ANIMATIONEN;
