# Nyu-Repo

Privat. Branch `main`. Siehe README.md für den Inhalt.

## Ziel

- Nyu bekommt hier ein eigenes Paket: Bilder, Rig und React-Komponenten, die Apps einbinden.
- Das Rig wird hier fertig gebaut. Vorlage ist `references/jjkitadmin/code/nyu-rig.ts` mit den Teilen aus `references/jjkitadmin/rig-teile/`. Teilbilder sind am Skelett aufgehängt (Hüfte → Torso → Kopf/Arme/Hände, Hüfte → Beine/Schweif) und haben Federn, Blinzeln und Ohrzucken.
- Erster Nutzer ist JJKITAdmin (`@minifyx/design`-Farbwelt). Dort wird später die eingebaute Kopie durch das Paket ersetzt.

## Regeln

- `references/` bleibt unverändert als Vorlage. Neues entsteht außerhalb davon.
- Der gemalte Stil der Posen gilt. Der flache SVG-Nyu in `references/uwusuite-svg/` ist nur der alte Stand.
- Nyu erscheint nie bei echten Fehlern (Laden fehlgeschlagen, Sicherheit, Datenverlust), die bleiben sachlich. Bei leichten Fehlern (offline, keine Treffer) darf sie bleiben. Animationen müssen sich abschalten lassen und `prefers-reduced-motion` beachten.
- MinifyX-Design (`@minifyx/design`) enthält bewusst kein Maskottchen. Nyu gehört nicht dort hinein, sondern hierher.
- Der Umstieg der UwUSuite auf den neuen Nyu ist entschieden, siehe `docs/plan-uwusuite.md`. Dort gilt: nur Posen, kein Rig. Bei leichten Fehlern darf Nyu bleiben.

## Offen

- Die Liste, was im Rig noch fehlt, steht in der Nyu-Notiz im Memory des Rechners, auf dem JJKITAdmin entstanden ist. Beim Start dort nachlesen oder Lorin fragen.
- Die Bilder bleiben privat (Lorin, 05.12.2026) und kommen nie in ein öffentliches Repo oder einen öffentlichen Tarball. Woher die gemalten Posen ursprünglich stammen, ist noch nicht festgehalten.
