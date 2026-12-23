# Plan: neuer Nyu in der UwUSuite

Stand 05.12.2026. Erst wird alles im Nyu-Repo und in UwUSuite-Design fertig, dann bekommen alle Apps in einer Runde gleichzeitig ein Redesign-Update.

## Entscheidungen (Lorin, 05.12.2026)

| Thema | Entscheidung |
|---|---|
| App-Bezug | Beides: Allgemeine Posen für Zustände (leer, fertig, laden, Abschied …) plus je App eine Pose mit Requisit (Nyu mit Brief, Schloss, Terminal …) für Willkommen, Onboarding und den Über-Dialog. |
| Umfang | In-App-Illustrationen, Website + Styleguide und Server-Weboberflächen |
| App-Icons | Neu für alle Apps, in derselben Runde. Der Hintergrund bleibt, Nyu kommt aus dem Icon raus und wird durch ein aussagekräftiges Symbol ersetzt. Ausnahme: UwUMail behält den Katzen-Umschlag (06.12.). Claude schlägt die Symbole vor (Vergleichsbogen), Lorin gibt sie frei. |
| Format | Nur gemalte Posen als Bilder, höchstens leichte CSS-Animation mit `prefers-reduced-motion`. Das Rig kommt nicht in die UwU-Apps. |
| Alter SVG-Nyu | Er wird ersetzt: `<Nyu shell=…>` fliegt raus, UwUSuite-Design wird 2.0.0. |
| Dunkelmodus | Weißer Stickerrand um jede Pose, so sieht sie auf hellem und dunklem Grund gleich aus. |
| Fehler | Bei leichten Fehlern darf Nyu bleiben (offline, keine Treffer, keine Vorschau). Bei echten Fehlern nicht (Laden fehlgeschlagen, Sicherheit, Datenverlust): dort nur Text und Icon. |
| Neue Posen | Per KI-Bildgenerator (ElevenLabs-Connector) nach den Referenzbögen. Danach werden sie freigestellt und angeglichen, Lorin wählt aus. |
| Lizenz | Die Bilder bleiben privat. UwUSuite-Design wird in der Redesign-Runde privat gestellt, nicht vorher (sonst brechen alle Builds). Apps laden dann den Tarball und `uwu-macos` mit Token. |
| Apps in der Runde | UwUMail-Client, -Webmail, -Server web/ · UwULock-Client, -Server web/ · UwUAuth-Server web/ · UwUSSH, UwURDP, UwUNotes, UwUMirror · UwUStatus, UwUPulse (Mac mini) · UwUSuite-Website, mfxweb |

## Bestand

- Jede App hat eine eigene Kopie von `src/components/nyu/` (`scenes.tsx`, `Nyu.tsx`, `NyuStage`, `NyuThinking`). Das Paket hat nur den SVG-Katalog (`src/nyu/svg.ts`).
- Benutzte Szenen: addons, connecting, done, empty, emptyFolder, family, files, goodbye, inbox, invite, keys, letter, loadError, noAccount, noPreview, noResults, offline, pair, pick, puzzled, sad, search, sleepy, startup, vault, welcome
- Benutzte Stimmungen (`NyuFigure mood`): happy 86 · puzzled 37 · cheer 27 · sparkle 26 · sleepy 25 · sad 24 · uwu 13
- Fertige Posen (`references/jjkitadmin/posen/`): erschrocken, froh, glitzer, guckt, jubelt, muede, schlaeft, winkt, zeigt, zwinkert

## Zuordnung (Entwurf, wird in Phase 1 freigegeben)

| Stimmung / Szene | Pose | neu nötig? |
|---|---|---|
| happy | froh | – |
| cheer, done | jubelt | – |
| sparkle | glitzer | – |
| uwu | zwinkert | – |
| sleepy, empty, emptyFolder, inbox (leer) | schlaeft / muede | – |
| puzzled, search, noResults, noPreview | guckt | ggf. Pose mit Lupe |
| pick, addons, files | zeigt | – |
| welcome, goodbye | winkt | – |
| sad, offline | – | traurig (leichter Fehler) |
| connecting, startup, Laden (`NyuThinking`/`NyuBusy`) | – | wartet/tippt |
| loadError | **kein Nyu** (echter Fehler) | – |
| keys, vault, pair, invite, family, letter, noAccount | Requisit-Pose der App | ja |

Requisit-Posen (je App eine): Box (Suite/Website) · Brief (Mail) · Handspiegel (Mirror) · Notizblatt (Notes) · Schloss (Lock) · Terminal (SSH) · Monitor (RDP) · Ausweis (Auth) · Statuslampe (Status) · Herz mit Pulslinie (Pulse).

## Phasen

1. **Material und Freigabe**: Zuordnung festziehen, fehlende allgemeine Posen und die Requisit-Posen generieren und freistellen, Stickerrand. Icon-Entwürfe für alle Apps als Vergleichsbogen. Lorin gibt frei.
2. **Nyu-Repo**: `assets/` mit den freigegebenen Posen. Ein Build-Skript erzeugt Stickerrand und WebP in 1x und 2x (Ziel ≤ 40 KB pro Pose bei 2x), Tests prüfen, dass jede Szene eine Pose hat.
3. **UwUSuite-Design 2.0.0**: `<Nyu pose>`, `<NyuScene name>`, `NyuBusy` zentral im Paket (Szenen-Katalog aus den App-Kopien zusammengeführt), alter SVG-Nyu raus, Styleguide und `docs/nyu.md` neu, neue Icon-Quellen für `uwu-icons`. Repo auf privat stellen, Release.
4. **Apps gleichzeitig**: je App ein Worktree, die eigene `components/nyu/`-Kopie löschen, auf 2.0.0 heben, Icons neu erzeugen, Tarball/Crate mit Token laden (CI-Secret), Screenshots hell/dunkel prüfen. Danach Releases nach Repo-Ablauf.
5. **Website, Styleguide, mfxweb**: Nyu und Produktbilder tauschen, OG-Bilder.

## Stand

- [x] Entscheidungen, Plan
- [ ] Phase 1: 12 neue Posen generiert und freigegeben (05.12.). Lorin nimmt die Flash-Fassungen (gemini-3.1-flash-image), außer bei der Lupe (Pro, weil Nyu dort wirklich durch die Lupe schaut). Terminal: Laptop von hinten, MinifyX-X als silbernes Deckel-Logo wie bei einem Mac (lokal umgefärbt).
  - [x] Quellen in `assets-src/` (verlustfreies WebP, 10 alte + 12 neue Posen), `scripts/build.py` stellt frei, setzt den weißen Stickerrand mit leichtem Schatten und schreibt `assets/<pose>.webp` und `@2x` (512 px, alle ≤ 36 KB).
  - [x] Icon-Entwurf 1 in `docs/icon-entwurf/` (Bogen `bogen.webp`, SVGs aus `gen.py`): Kachel bleibt, Symbol mit weißem Rand, 1–2 Funkel/Herz. Mirror zeigt ein Handy mit Funkwellen statt Handspiegel (der sah aus wie eine Lupe). 16/32 px brauchen später einen kleinen Schnitt ohne Requisiten.
  - [x] Icons freigegeben (06.12.). Ausnahme Mail: Das Icon bleibt unverändert (Umschlag mit Katzenohren und UwU-Gesicht, zu markant zum Ändern). Runde 2 für Auth (Schild mit Haken), RDP (Monitor mit Zeiger), Sync (Wolke mit zwei Kreispfeilen), Suite (2×2 App-Kacheln). Diese kommen aus `gen2.py`/`gen3.py`, die übrigen aus `gen.py`.
  - [ ] Zuordnung der Posen festziehen.
  - Hinweis: Die 10 alten Posen sind nur ca. 250 px groß und wirken bei @2x etwas weich. Bei Bedarf hochskalieren oder neu generieren.
- [x] 12.12.2026: 7 Cameo-Posen für UwUMail (weihnacht, party, nacht, verschickt, papierkorb, freund, kamera), gemini-3.1-flash-image über ElevenLabs nach nyu-bogen + nyu-referenz-winkt, von Lorin ausgewählt; papierkorb ohne Winkehand nachbearbeitet.
- [x] 22.12.2026: Requisit-Pose `herz` für UwUPulse, gemini-3-pro-image über ElevenLabs nach nyu-bogen + nyu-winkt, von Lorin freigegeben. Der Stickerrand füllt die Lücke zwischen den Beinen nicht (`OPEN_GAPS` in `scripts/build.py`).
- [x] 23.12.2026: 4 Requisit-Posen, gemini/gpt-image über ElevenLabs, von Lorin ausgewählt: ordner (UwUDocs/UwUFiles), laser (UwUKeygen), briefkasten (UwUMail-Server), tresor (UwULock-Server).
