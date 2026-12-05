# Nyu

Nyu ist das Maskottchen von MinifyX: ein Katzenmädchen mit rosa Haaren, lila Schleife, braunem Hoodie mit Herz und rosa Schweif.
Dieses Repo ist ihr eigenes Zuhause. Hier liegen alle Bilder, das Rig (die Figur aus Einzelteilen) und später das Paket, das Apps einbinden.

## Stand

Bisher liegen hier nur Referenzen. Das Paket und das Rig entstehen hier neu.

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
