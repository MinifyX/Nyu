// Nyu-Studio: Nyu ansehen, ausprobieren und als VTuber-Figur nutzen.
// Adresse mit ?obs als Browserquelle (ohne Bedienfeld, durchsichtig). Weitere Angaben siehe README.

import { AUSDRUECKE, AUSDRUCK_NAMEN, EFFEKT_ARTEN, GESTEN, GESTEN_NAMEN, Nyu, PARAMETER, PARAM_NAMEN, type AusdruckName, type Ausschnitt, type Bewegung, type EffektArt, type GesteName, type Param, type Werte } from '../src/index.ts';
import { Gesichtstracking } from '../src/verfolgung/gesicht.ts';
import { Stimme } from '../src/verfolgung/stimme.ts';

const frage = new URLSearchParams(location.search);
const obs = frage.has('obs');
document.body.classList.toggle('obs', obs);

const el = <K extends keyof HTMLElementTagNameMap>(art: K, eig: Record<string, unknown> = {}, ...kinder: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const e = document.createElement(art);
  Object.assign(e, eig);
  e.append(...kinder);
  return e;
};

const app = document.getElementById('app')!;
const buehne = el('div', { id: 'buehne' });
const flaeche = el('canvas', { id: 'nyu' });
flaeche.setAttribute('role', 'img');
flaeche.setAttribute('aria-label', 'Nyu, das MinifyX-Maskottchen');
const hinweis = el('div', { id: 'hinweis' });
hinweis.setAttribute('role', 'status');
buehne.append(flaeche, hinweis);
const feld = el('aside');
app.append(buehne, feld);

const melde = (text: string, ms = 5000) => {
  hinweis.textContent = text;
  if (ms) setTimeout(() => hinweis.textContent === text && (hinweis.textContent = ''), ms);
};

// ---------------------------------------------------------------- Hintergrund
const HINTERGRUENDE: Record<string, { text: string; farbe: [number, number, number] | null; css?: string }> = {
  blau: { text: 'Blaugrau', farbe: null, css: '#8aa0b8' },
  transparent: { text: 'Durchsichtig', farbe: null },
  gruen: { text: 'Grün (Chroma-Key)', farbe: [0, 1, 0] },
  magenta: { text: 'Magenta (Chroma-Key)', farbe: [1, 0, 1] },
  dunkel: { text: 'Dunkel', farbe: null, css: '#17151c' },
  hell: { text: 'Hell', farbe: null, css: '#f6f2f8' },
};
let nyu: Nyu;
function setzeHintergrund(name: string): void {
  const h = HINTERGRUENDE[name] ?? HINTERGRUENDE.blau;
  nyu.hintergrund = h.farbe;
  buehne.classList.toggle('karo', !obs && name === 'transparent');
  buehne.style.setProperty('--bg', h.css ?? 'transparent');
  nyu.passeGroesseAn();
}

try {
  nyu = await Nyu.lade({ flaeche, bewegung: (frage.get('bewegung') as Bewegung) ?? 'auto', ausschnitt: (frage.get('ausschnitt') as Ausschnitt) ?? 'ganz' });
} catch (e) {
  hinweis.textContent = `Nyu lässt sich nicht laden: ${e instanceof Error ? e.message : e}`;
  throw e;
}
Object.assign(window, { nyu });
setzeHintergrund(frage.get('bg') ?? (obs ? 'transparent' : 'blau'));

// ---------------------------------------------------------------- Quellen mischen: Tracking, Stimme, Regler
let vomGesicht: Partial<Werte> | null = null;
let vonStimme: { mundOffen: number; mundForm: number } | null = null;
const fest: Partial<Werte> = {};
const reglerListe = new Map<Param, { zeile: HTMLElement; eingabe: HTMLInputElement; aus: HTMLOutputElement }>();

function mische(): void {
  const w: Partial<Werte> = { ...(vomGesicht ?? {}) };
  if (vonStimme) {
    // Stimme und Kamera zusammen: der weiter geöffnete Mund gewinnt
    if (vonStimme.mundOffen >= (w.mundOffen ?? 0)) Object.assign(w, vonStimme);
  }
  Object.assign(w, fest);
  nyu.loese();
  nyu.setze(w);
}

const gesicht = new Gesichtstracking({ beiWerten: (w) => ((vomGesicht = w), mische()) });
const stimme = new Stimme({ beiWerten: (w) => ((vonStimme = w), mische()) });

async function schalte(was: 'kamera' | 'mikro', knopf?: HTMLButtonElement): Promise<void> {
  const q = was === 'kamera' ? gesicht : stimme;
  try {
    if (q.aktiv) q.stopp();
    else {
      melde(was === 'kamera' ? 'Kamera und Gesichtserkennung starten …' : 'Mikrofon startet …', 0);
      await q.start();
      melde(was === 'kamera' ? 'Tracking läuft. Geradeaus schauen und K drücken, um die Mitte festzulegen.' : 'Lipsync läuft.');
    }
  } catch (e) {
    const name = e instanceof DOMException ? e.name : '';
    melde(
      name === 'NotAllowedError' ? `Kein Zugriff auf ${was === 'kamera' ? 'die Kamera' : 'das Mikrofon'}. Bitte im Browser erlauben.`
      : name === 'NotFoundError' ? `${was === 'kamera' ? 'Keine Kamera' : 'Kein Mikrofon'} gefunden.`
      : `${was === 'kamera' ? 'Tracking' : 'Lipsync'} lässt sich nicht starten: ${e instanceof Error ? e.message : e}`,
      9000,
    );
  }
  knopf?.setAttribute('aria-pressed', String(q.aktiv));
  if (was === 'kamera') {
    document.getElementById('vorschau')?.remove();
    if (q.aktiv && !obs) buehne.append(Object.assign(gesicht.video, { id: 'vorschau' }));
  }
}

// ---------------------------------------------------------------- Bedienfeld
const knopf = (text: string, taste: string | null, tun: (k: HTMLButtonElement) => void): HTMLButtonElement => {
  const k = el('button', { type: 'button' }, text);
  if (taste) k.append(el('kbd', {}, taste));
  k.addEventListener('click', () => tun(k));
  return k;
};
const tasten = new Map<string, () => void>();
const abschnitt = (titel: string, ...kinder: Node[]) => feld.append(el('h2', {}, titel), ...kinder);

feld.append(el('h1', {}, 'Nyu-Studio'), el('p', { className: 'klein' }, 'Tasten gelten, solange kein Eingabefeld gewählt ist. Tab blendet das Bedienfeld aus.'));

const kKamera = knopf('Kamera', 'C', (k) => void schalte('kamera', k));
const kMikro = knopf('Mikrofon', 'M', (k) => void schalte('mikro', k));
const kMitte = knopf('Mitte festlegen', 'K', () => (gesicht.kalibriere(), melde('Mitte festgelegt.')));
kKamera.setAttribute('aria-pressed', 'false');
kMikro.setAttribute('aria-pressed', 'false');
const pegel = el('div', { id: 'pegel' }, el('i'));
abschnitt('Tracking', el('div', { className: 'reihe' }, kKamera, kMikro, kMitte), pegel, el('p', { className: 'klein' }, 'Bild und Ton bleiben auf diesem Rechner.'));
tasten.set('c', () => kKamera.click()).set('m', () => kMikro.click()).set('k', () => kMitte.click());
setInterval(() => ((pegel.firstElementChild as HTMLElement).style.width = `${Math.round(stimme.pegel * 100)}%`), 80);

const ausdruckKnoepfe = new Map<AusdruckName, HTMLButtonElement>();
const setzeAusdruck = (n: AusdruckName) => {
  nyu.ausdruck = nyu.ausdruck === n ? 'neutral' : n;
  for (const [name, k] of ausdruckKnoepfe) k.setAttribute('aria-pressed', String(name === nyu.ausdruck));
};
const reiheA = el('div', { className: 'reihe' });
AUSDRUCK_NAMEN.forEach((n, i) => {
  const taste = n === 'neutral' ? '0' : String(i);
  const k = knopf(AUSDRUECKE[n].text, taste, () => setzeAusdruck(n));
  k.setAttribute('aria-pressed', String(n === 'neutral'));
  ausdruckKnoepfe.set(n, k);
  reiheA.append(k);
  tasten.set(taste, () => setzeAusdruck(n));
});
abschnitt('Ausdruck', reiheA);

const reiheG = el('div', { className: 'reihe' });
GESTEN_NAMEN.forEach((n, i) => {
  const taste = 'qwertz'[i] ?? null;
  const tun = () => nyu.geste(n as GesteName);
  reiheG.append(knopf(GESTEN[n].text, taste?.toUpperCase() ?? null, tun));
  if (taste) tasten.set(taste, tun);
});
abschnitt('Gesten', reiheG);

const EFFEKT_TEXT: Record<EffektArt, string> = { herzen: 'Herzen', funkeln: 'Funkeln', zzz: 'Zzz', ausruf: 'Ausruf', noten: 'Noten', tropfen: 'Tropfen', frage: 'Frage' };
const reiheE = el('div', { className: 'reihe' });
EFFEKT_ARTEN.forEach((a, i) => {
  const taste = 'asdfghj'[i] ?? null;
  const tun = () => nyu.effekt(a);
  reiheE.append(knopf(EFFEKT_TEXT[a], taste?.toUpperCase() ?? null, tun));
  if (taste) tasten.set(taste, tun);
});
abschnitt('Effekte', reiheE);

const wahl = (werte: Record<string, string>, start: string, tun: (v: string) => void, name: string): HTMLSelectElement => {
  const s = el('select');
  s.setAttribute('aria-label', name);
  for (const [v, t] of Object.entries(werte)) s.append(el('option', { value: v, selected: v === start }, t));
  s.addEventListener('change', () => tun(s.value));
  return s;
};
abschnitt(
  'Ansicht',
  el(
    'div',
    { className: 'reihe' },
    wahl({ ganz: 'Ganze Figur', bueste: 'Büste', kopf: 'Kopf' }, frage.get('ausschnitt') ?? 'ganz', (v) => (nyu.ausschnitt = v as Ausschnitt), 'Ausschnitt'),
    wahl(Object.fromEntries(Object.entries(HINTERGRUENDE).map(([k, v]) => [k, v.text])), frage.get('bg') ?? 'blau', setzeHintergrund, 'Hintergrund'),
    wahl({ auto: 'Bewegung: wie System', voll: 'Bewegung: voll', ruhig: 'Bewegung: ruhig', aus: 'Bewegung: aus' }, frage.get('bewegung') ?? 'auto', (v) => (nyu.bewegung = v as Bewegung), 'Bewegung'),
  ),
);

const kasten = el('details');
kasten.append(el('summary', {}, 'Regler (alle Parameter)'));
const kLos = knopf('Alle Regler lösen', null, () => {
  for (const k of Object.keys(fest) as Param[]) delete fest[k];
  for (const [n, r] of reglerListe) {
    r.zeile.classList.remove('fest');
    r.eingabe.value = String(PARAMETER[n].std);
    r.aus.value = String(PARAMETER[n].std);
  }
  mische();
});
kasten.append(el('div', { className: 'reihe' }, kLos));
for (const n of PARAM_NAMEN) {
  const d = PARAMETER[n];
  const id = `r-${n}`;
  const eingabe = el('input', { type: 'range', id, min: String(d.min), max: String(d.max), step: String((d.max - d.min) / 200), value: String(d.std) });
  const aus = el('output', { value: String(d.std) });
  const los = el('button', { type: 'button', title: 'Regler lösen' }, '↺');
  los.setAttribute('aria-label', `${d.text} lösen`);
  const zeile = el('div', { className: 'regler' }, el('label', { htmlFor: id }, d.text), eingabe, aus, los);
  eingabe.addEventListener('input', () => {
    fest[n] = Number(eingabe.value);
    aus.value = Number(eingabe.value).toFixed(d.max - d.min > 5 ? 0 : 2);
    zeile.classList.add('fest');
    mische();
  });
  los.addEventListener('click', () => {
    delete fest[n];
    eingabe.value = String(d.std);
    aus.value = String(d.std);
    zeile.classList.remove('fest');
    mische();
  });
  reglerListe.set(n, { zeile, eingabe, aus });
  kasten.append(zeile);
}
feld.append(kasten);

feld.append(
  el('h2', {}, 'In OBS'),
  el('p', { className: 'klein' }, 'Diese Seite mit ?obs als Browserquelle einbinden (durchsichtig, ohne Bedienfeld). Mit &kamera=1 und &mikro=1 starten Tracking und Lipsync gleich mit; Tasten wirken über „Interagieren".'),
);

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const ziel = e.target as HTMLElement;
  if (ziel.matches('input, select, textarea')) return;
  if (e.key === 'Tab' && !obs) {
    e.preventDefault();
    document.body.classList.toggle('obs');
    nyu.passeGroesseAn();
    return;
  }
  const tun = tasten.get(e.key.toLowerCase());
  if (tun) {
    e.preventDefault();
    tun();
  }
});

if (frage.get('kamera') === '1') void schalte('kamera', kKamera);
if (frage.get('mikro') === '1') void schalte('mikro', kMikro);
const startAusdruck = frage.get('ausdruck') as AusdruckName | null;
if (startAusdruck && startAusdruck in AUSDRUECKE) setzeAusdruck(startAusdruck);
