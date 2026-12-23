# Nyu-Repo

Öffentlich seit 23.12.2026, ohne Lizenz (alle Rechte vorbehalten, Nyu ist eine Marke von MinifyX). Branch `main`. Siehe README.md für Inhalt und Bedienung.

## Ziel

- Nyu hat hier ihr eigenes Paket `@minifyx/nyu`: Bilder, Rig und React-Komponente, die Apps einbinden.
- Das Rig steht (README „Aufbau"): Teile als Netze im Modellraum 2080 × 2960, bewegt über Parameter in
  `src/rig/parameter.ts`. Das alte DOM-Rig unter `references/jjkitadmin/code/` ist nur noch Vorlage.
- Erster Nutzer ist JJKITAdmin (`@minifyx/design`-Farbwelt). Dort wird später die eingebaute Kopie durch das Paket ersetzt.

## Arbeiten am Rig

- Teile nie von Hand ändern: Sie entstehen aus `kunst/roh/` über `pnpm teile` (`tools/ebenen.mjs`, `arme.mjs`,
  `gesicht.mjs`, `haende.mjs`). Lage und Maße landen in `teile/teile.json` und `teile/gesicht.json`.
- l/r heißt überall Bildschirm-links/-rechts. Positive Drehung = im Uhrzeigersinn.
- Neue Bewegung = neuer Parameter in `parameter.ts` plus Verformer in `modell.ts`. Ausdrücke und Gesten setzen nur Parameter.
- Ansehen: `pnpm dev`, in der Konsole steht `nyu` bereit (`nyu.setze({ kopfX: 30 })`). Prüfbild ohne Browser: `node tools/probe.mjs ziel.png <teile…>`.
- Vor dem Commit: `pnpm typecheck && pnpm test` (läuft in unter einer Sekunde, so soll es bleiben).
- Die PSD (`pnpm psd`) ist ein Erzeugnis und liegt nicht im Repo.

## Regeln

- `references/` bleibt unverändert als Vorlage. Neues entsteht außerhalb davon.
- Der gemalte Stil der Posen gilt. Der flache SVG-Nyu in `references/uwusuite-svg/` ist nur der alte Stand.
- Nyu erscheint nie bei echten Fehlern (Laden fehlgeschlagen, Sicherheit, Datenverlust), die bleiben sachlich. Bei leichten Fehlern (offline, keine Treffer) darf sie bleiben. Animationen müssen sich abschalten lassen und `prefers-reduced-motion` beachten.
- MinifyX-Design (`@minifyx/design`) enthält bewusst kein Maskottchen. Nyu gehört nicht dort hinein, sondern hierher.
- Der Umstieg der UwUSuite auf den neuen Nyu ist entschieden, siehe `docs/plan-uwusuite.md`. Dort gilt: nur Posen, kein Rig. Bei leichten Fehlern darf Nyu bleiben.

## Offen

- Tracking vor einer echten Kamera prüfen und nachstellen (`src/verfolgung/abbildung.ts`).
- Für kleine Darstellungen in Apps verlustbehaftete, kleinere Teile ausliefern (jetzt 4,6 MB verlustfrei).
- Das Repo ist seit 23.12.2026 öffentlich (Lorin), ohne Lizenz. Die Bilder kommen trotzdem nie in ein anderes Repo oder einen öffentlichen Tarball; Apps holen sie beim Build von hier. Woher die gemalten Posen ursprünglich stammen, ist noch nicht festgehalten; die Rig-Teile sind KI-erzeugt (README „Herkunft der Bilder").
