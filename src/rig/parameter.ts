// Nyus Parameter: die Stellgrößen, über die alles am Rig bewegt wird (Tracking, Ausdrücke, Gesten, Regler).
// Aufbau und Wertebereiche lehnen sich an die Live2D-Standardparameter an; `live2d` nennt das Gegenstück,
// damit ein späteres Cubism-Modell dieselben Quellen nutzen kann.

export type ParamDef = { min: number; max: number; std: number; live2d?: string; text: string };

const p = (min: number, max: number, std: number, text: string, live2d?: string): ParamDef => ({ min, max, std, text, live2d });

export const PARAMETER = {
  kopfX: p(-30, 30, 0, 'Kopf drehen (links/rechts)', 'ParamAngleX'),
  kopfY: p(-30, 30, 0, 'Kopf nicken (unten/oben)', 'ParamAngleY'),
  kopfZ: p(-30, 30, 0, 'Kopf neigen', 'ParamAngleZ'),
  koerperX: p(-10, 10, 0, 'Körper seitlich', 'ParamBodyAngleX'),
  koerperY: p(-10, 10, 0, 'Körper ducken/strecken', 'ParamBodyAngleY'),
  koerperZ: p(-10, 10, 0, 'Körper neigen', 'ParamBodyAngleZ'),
  sprung: p(0, 1, 0, 'Sprunghöhe'),
  atem: p(0, 1, 0, 'Atem', 'ParamBreath'),
  augeL: p(0, 1.25, 1, 'Auge links offen', 'ParamEyeLOpen'),
  augeR: p(0, 1.25, 1, 'Auge rechts offen', 'ParamEyeROpen'),
  laecheln: p(0, 1, 0, 'Augen lächeln', 'ParamEyeLSmile'),
  blickX: p(-1, 1, 0, 'Blick links/rechts', 'ParamEyeBallX'),
  blickY: p(-1, 1, 0, 'Blick unten/oben', 'ParamEyeBallY'),
  pupille: p(0.55, 1.2, 1, 'Irisgröße'),
  stern: p(0, 1, 0, 'Sternaugen'),
  braueL: p(-1, 1, 0, 'Braue links (tief/hoch)', 'ParamBrowLY'),
  braueR: p(-1, 1, 0, 'Braue rechts (tief/hoch)', 'ParamBrowRY'),
  braueForm: p(-1, 1, 0, 'Brauen (böse/traurig)', 'ParamBrowLAngle'),
  mundOffen: p(0, 1, 0, 'Mund offen', 'ParamMouthOpenY'),
  mundForm: p(-1, 1, 0, 'Mundform (schmal/breit)', 'ParamMouthForm'),
  wangen: p(0, 1, 0, 'Erröten', 'ParamCheek'),
  armL: p(-25, 175, 0, 'Arm links heben', 'ParamArmLA'),
  armR: p(-25, 175, 0, 'Arm rechts heben', 'ParamArmRA'),
  ellbogenL: p(-30, 110, 0, 'Ellbogen links'),
  ellbogenR: p(-30, 110, 0, 'Ellbogen rechts'),
  handL: p(-60, 60, 0, 'Hand links drehen'),
  handR: p(-60, 60, 0, 'Hand rechts drehen'),
  ohrL: p(-1, 1, 0, 'Ohr links (angelegt/gespitzt)'),
  ohrR: p(-1, 1, 0, 'Ohr rechts (angelegt/gespitzt)'),
  schweif: p(-1, 1, 0, 'Schweif (links/rechts)'),
} satisfies Record<string, ParamDef>;

export type Param = keyof typeof PARAMETER;
export type Werte = Record<Param, number>;
export const PARAM_NAMEN = Object.keys(PARAMETER) as Param[];

/** Handformen und Zustände, die nicht stufenlos sind */
export type Handform = 'faust' | 'offen' | 'zeigen';
export type Schalter = { handL: Handform; handR: Handform };

export function grundwerte(): Werte {
  const w = {} as Werte;
  for (const n of PARAM_NAMEN) w[n] = PARAMETER[n].std;
  return w;
}

export function begrenze(name: Param, wert: number): number {
  const d = PARAMETER[name];
  return Number.isFinite(wert) ? Math.min(d.max, Math.max(d.min, wert)) : d.std;
}

export function begrenzeAlle(w: Partial<Werte>, ziel: Werte = grundwerte()): Werte {
  for (const n of PARAM_NAMEN) if (w[n] !== undefined) ziel[n] = begrenze(n, w[n]!);
  return ziel;
}
