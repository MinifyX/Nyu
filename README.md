# Nyu

Nyu ist das Maskottchen von MinifyX: ein Katzenmädchen mit rosa Haaren, lila Schleife, braunem Hoodie mit Herz und rosa Schweif.
Dieses Repo ist ihr eigenes Zuhause. Hier liegen alle Bilder, das Rig (die Figur aus Einzelteilen) und später das Paket, das Apps einbinden.

> **Öffentlich, aber nicht frei:** Nyu darf man ansehen, aber nicht in eigenen Projekten verwenden. Details in [LICENSE](LICENSE). / *Public, but not free to use: see LICENSE.*

## Stand

Das Rig ist fertig und läuft im Browser: Nyu als Figur aus 35 Teilen, stufenlos bewegbar über Parameter
(Kopf in drei Achsen, Augen, Brauen, Mund, Arme, Ohren, Schweif …), mit Physik, Ausdrücken, Gesten, Effekten,
Webcam-Tracking und Lipsync. Dazu gibt es eine React-Komponente und einen Ebenen-Export als PSD für Live2D.

```bash
pnpm install
pnpm dev          # Studio unter http://localhost:5183
pnpm test         # Vitest (Rig, Steuerung, Tracking-Abbildung)
pnpm typecheck
pnpm psd          # dist/nyu-ebenen.psd (2080 × 2960, 47 Ebenen in Gruppen)
```

### Studio und VTuber-Betrieb

`pnpm dev` öffnet das Studio: Ausdrücke (Tasten 0–8), Gesten (Q W E R T Z), Effekte (A S D F G H J),
Ausschnitt, Hintergrund, Regler für jeden Parameter. **C** startet das Gesichtstracking über die Webcam,
**M** den Lipsync über das Mikrofon, **K** legt die jetzige Kopfhaltung als Mitte fest. Bild und Ton werden nur
im Browser ausgewertet und nirgends hingeschickt.

Als OBS-Browserquelle: `http://localhost:5183/?obs` (durchsichtig, ohne Bedienfeld). Angaben in der Adresse:

| Angabe | Werte |
|---|---|
| `ausschnitt` | `ganz`, `bueste`, `kopf` |
| `bg` | `transparent`, `gruen`, `magenta`, `blau`, `dunkel`, `hell` |
| `kamera=1`, `mikro=1` | Tracking und Lipsync gleich starten |
| `bewegung` | `auto` (wie System), `voll`, `ruhig`, `aus` |
| `ausdruck` | Name eines Ausdrucks, z. B. `froh` |

OBS gibt seiner Browserquelle von sich aus keine Kamera. Entweder OBS mit `--use-fake-ui-for-media-stream`
starten oder das Studio im Browser laufen lassen (Hintergrund Grün) und das Fenster in OBS mit Chroma-Key aufnehmen.
Das Erkennungsmodell (3,7 MB) kommt beim ersten Start von Google; `pnpm tracking-modell` legt es lokal ab,
dann läuft alles ohne Netz.

### In einer App

```tsx
import { Nyu } from '@minifyx/nyu/react';

<Nyu ausdruck="froh" ausschnitt="bueste" schaerfe={0.5} beschriftung="Nyu freut sich" />
```

Ohne React: `Nyu.lade({ flaeche })` aus `@minifyx/nyu`, dann `nyu.ausdruck = 'glitzer'`, `nyu.geste('winken')`,
`nyu.effekt('herzen')`, `nyu.setze({ kopfX: 12 })`. `bewegung: 'auto'` (Standard) zeigt ein Standbild, wenn das
System „Bewegung reduzieren" meldet; `'aus'` schaltet Animationen ganz ab.

### In einer UwUSuite-App (ohne Rig)

Die UwUSuite zeigt nur die gemalten Posen. Die Komponenten (`<Nyu pose>`, `<NyuScene>`, `<NyuBusy>`)
kommen aus dem öffentlichen `@uwusuite/design`, die Bilder nur aus diesem Paket:

```tsx
import { setNyuPoses } from '@uwusuite/design';
import { UWU_POSEN } from '@minifyx/nyu/uwu';

setNyuPoses(UWU_POSEN); // einmal beim Start, vor dem ersten Render
```

Wo der Build das Paket nicht einbindet (ein Server, der aus öffentlichem Quelltext gebaut
wird), lädt die App die Posen zur Laufzeit aus einem Ordner. Das offizielle Image kopiert dafür im
CI `assets/` (mit `uwu.json`) nach z. B. `/nyu/` (Action `nyu-assets` aus UwUSuite-Design, ohne Token); ein Build ohne diesen Ordner zeigt dann
einfach keine Nyu, keine Platzhalter und keine kaputten Bilder:

```tsx
import { loadNyuPoses } from '@uwusuite/design';

loadNyuPoses('/nyu/', { app: 'brief' }); // vor dem ersten Render, ohne await
```

Neue Posen: Quelle nach `assets-src/`, `python scripts/build.py`, dann `python tools/uwu-posen.py`.
Installiert wird über Git (`"@minifyx/nyu": "github:MinifyX/Nyu#v0.3.0"`), nie über eine Registry.

Das Repo ist seit 23.12.2026 öffentlich, aber ohne Lizenz: alle Rechte vorbehalten, Nyu ist eine Marke von MinifyX.
Die Posen kommen beim Build aus diesem Repo und werden nie in App-Repos eingecheckt.

### Aufbau

| Ordner | Inhalt |
|---|---|
| `teile/` | Die Teilbilder (WebP, verlustfrei) im Modellraum 2080 × 2960, Lage in `teile.json`, Augenmaße in `gesicht.json` |
| `src/rig/` | Parameter, Modell (Netze, Knochen, Verformer), Physik, Mund, Effekte |
| `src/gl/` | WebGL2-Zeichner |
| `src/steuerung/` | Eigenleben (Atmen, Blinzeln …), Ausdrücke, Gesten |
| `src/verfolgung/` | Webcam-Tracking (MediaPipe), Lipsync, Umrechnung in Parameter |
| `src/react/` | React-Komponente |
| `studio/` | Studio-Seite |
| `kunst/` | Vorlage und Rohbilder, aus denen die Teile geschnitten sind |
| `tools/` | Werkzeuge: Teile aus der Vorlage schneiden (`pnpm teile`), PSD schreiben, Prüfbilder |
| `references/` | Unveränderte Vorlagen aus JJKITAdmin und UwUSuite (siehe unten) |

Die Parameter tragen in `src/rig/parameter.ts` die Namen ihrer Live2D-Gegenstücke (`ParamAngleX` …). Wer Nyu in
Cubism riggen will, nimmt die PSD als Ausgangspunkt; die Ebenen heißen wie die Teile hier.

### Herkunft der Bilder

Die Posen und Bögen unter `references/` sind die ursprünglichen gemalten Bilder. Für das Rig waren sie zu klein
(Kopf 115 px breit). Die Vorlage `kunst/roh/master.webp` und die Ebenen daraus (`kunst/roh/k*`, `b*`, `h1-haende`)
sind am 05.12.2026 mit dem KI-Bildmodell Seedream 5.5 (über ElevenLabs) nach diesen Referenzen erzeugt und per
Skript freigestellt, ausgerichtet und zerlegt worden. Mund, Sternaugen, Wangenrot und Effekte zeichnet der Code.

Die Posen `schlaeft` (neu, eingerollt) und `musik` (Kopfhörer) in `assets-src/` sind am 19.12.2026 mit dem KI-Bildmodell
Gemini 3 Pro Image (über ElevenLabs) nach `winkt` und dem Posenbogen erzeugt. Die alte Schlafpose liegt noch unter `references/`.
Die Pose `herz` (UwUPulse) ist am 22.12.2026 auf demselben Weg entstanden.

### Bekannte Grenzen

- Das Tracking ist mit erfundenen Messpunkten getestet, nicht vor einer echten Kamera. Vorzeichen und Stärke
  stehen in `src/verfolgung/abbildung.ts`.
- Beine und Füße bleiben am Boden und wiegen nur mit; laufen oder sitzen kann Nyu nicht.
- Die Kordeln am Hoodie sind Teil des Torsos und schwingen nicht mit.

## Referenzen

| Ordner | Inhalt | Herkunft |
|---|---|---|
| `references/jjkitadmin/posen/` | 10 fertige Posen (erschrocken, froh, glitzer, guckt, jubelt, muede, schlaeft, winkt, zeigt, zwinkert), live in IT-Admin und Portal | MinifyX/JJKITAdmin `src/jjkitadmin-web/nyu/` |
| `references/jjkitadmin/rig-teile/` | 111 freigestellte Einzelteile fürs Rig (Kopf, Augen, Münder, Hände, Ohren, Schweif, Effekte …) | `src/jjkitadmin-web/nyu/rig/` |
| `references/jjkitadmin/konzept/` | Entwurfsbögen und Konzeptseiten (Stile, Auswahl, Redesign, Charaktere) | `documentation/nyu-konzept/` |
| `references/jjkitadmin/code/` | Bisheriger Code: Bild-Version (`nyu.ts/.tsx`, `nyu.css`), Rig (`nyu-rig.ts`, `nyu-animationen.ts`, `nyu-figur.tsx`), Werkstatt-Seite | `src/jjkitadmin-web/…` |
| `references/jjkitadmin/tests/` | Vitest-Tests zu Bild-Version und Rig | `tests/jjkitadmin-web/` |
| `references/uwusuite-svg/` | Der alte, flache SVG-Nyu | MinifyX/UwUSuite-Design `src/nyu/` |

Alles unter `references/jjkitadmin/` stammt aus JJKITAdmin, Commit `f832b4d` vom 04.12.2026 („Nyu: Maskottchen in MinifyX, leicht animiert, Rig in Arbeit“).
Der Code dort läuft hier nicht, weil die Importpfade auf die JJKITAdmin-Struktur zeigen. Er dient nur als Vorlage.
