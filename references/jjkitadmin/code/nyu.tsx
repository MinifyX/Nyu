// Nyu, das Maskottchen der Farbwelt MinifyX (Entwurf freigegeben 04.12.2026: Chibi-Catgirl mit rosa Haaren,
// Katzenohren, Flieder-Schleife und Pflaume-Hoodie; Bogen in documentation/nyu-konzept/nyu-bogen.webp).
// Die Posen sind freigestellte Bilder aus dem Bogen (../nyu/*.webp); bewegt werden sie in nyu.css.
//
// - `NyuAuftritte`: einmal im Rahmen; Nyu guckt zufällig vom Rand herein, grüßt beim Start und jubelt mit,
//   wenn Konfetti fliegt. Nie klickbar, nie über Dialogen, nicht beim Tippen, nicht im Hintergrund.
// - `NyuBild`: eine Pose für Leerzustände, Anmeldung, Credits und die Ladeanzeige.
// Alles nur in MinifyX und abschaltbar (data-nyu); die Regeln stehen in logik/nyu.ts.

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import erschrocken from '../nyu/erschrocken.webp';
import froh from '../nyu/froh.webp';
import glitzer from '../nyu/glitzer.webp';
import guckt from '../nyu/guckt.webp';
import jubelt from '../nyu/jubelt.webp';
import muede from '../nyu/muede.webp';
import schlaeft from '../nyu/schlaeft.webp';
import winkt from '../nyu/winkt.webp';
import zeigt from '../nyu/zeigt.webp';
import zwinkert from '../nyu/zwinkert.webp';
import {
  abonniereAuftritt,
  aktuellerAuftritt,
  beende,
  leseNyuwahl,
  nyuDarfJetzt,
  setzeNyuwahl,
  stelleEntlang,
  trittAuf,
  waehleRand,
  wartezeit,
  type Auftritt,
  type Nyuwahl,
} from '../logik/nyu.ts';

export const NYU_POSEN = {
  erschrocken,
  froh,
  glitzer,
  guckt,
  jubelt,
  muede,
  schlaeft,
  winkt,
  zeigt,
  zwinkert,
} as const;
export type NyuPose = keyof typeof NYU_POSEN;

/** Eine Pose als Bild; schmückt nur (alt leer), außerhalb von MinifyX blendet nyu.css sie aus. */
export function NyuBild({ pose, className = '' }: { pose: NyuPose; className?: string }) {
  return <img className={`nyu-bild ${className}`} src={NYU_POSEN[pose]} alt="" draggable={false} />;
}

/** Schalter „Nyu: An/Aus“ für die Einstellungen (IT-Admin und Portal). */
export function NyuWahl() {
  const [wahl, setWahl] = useState<Nyuwahl>(leseNyuwahl);
  return (
    <>
      <span className="leise klein">Nyu (Maskottchen in MinifyX)</span>
      <div className="segmente" role="radiogroup" aria-label="Nyu">
        {(
          [
            ['an', 'An'],
            ['aus', 'Aus'],
          ] as Array<[Nyuwahl, string]>
        ).map(([wert, text]) => (
          <button
            key={wert}
            type="button"
            role="radio"
            aria-checked={wahl === wert}
            className={wahl === wert ? 'is-aktiv' : ''}
            onClick={() => {
              setzeNyuwahl(wert);
              setWahl(wert);
            }}
          >
            {text}
          </button>
        ))}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Auftritte

const TIPPPAUSE = 4_000;
const GRUSS_SCHLUESSEL = 'jjkitadmin.nyu.gegruesst';

/** Läuft gerade etwas, bei dem Nyu stören würde? */
function stoertGerade(letzteTaste: number): boolean {
  if (document.hidden) return true;
  if (Date.now() - letzteTaste < TIPPPAUSE) return true;
  // Dialoge des IT-Admins und des Portals, Rundgang, Ersteinrichtung
  return !!document.querySelector('.dialog-hintergrund, .rg-schicht, .ob-hintergrund, [role="dialog"]');
}

function useAuftritt(): Auftritt | null {
  return useSyncExternalStore(abonniereAuftritt, aktuellerAuftritt, () => null);
}

/** Bühne für Nyus Auftritte; einmal im Rahmen einbinden. */
export function NyuAuftritte({ gruss = true }: { gruss?: boolean }) {
  const auftritt = useAuftritt();
  const buehne = useRef<HTMLDivElement>(null);

  // Zufällige Auftritte: der erste nach ½–1½ Minuten, danach alle 3–8 Minuten.
  useEffect(() => {
    let letzteTaste = 0;
    const taste = () => {
      letzteTaste = Date.now();
    };
    window.addEventListener('keydown', taste, true);
    let uhr: ReturnType<typeof setTimeout>;
    const planen = (erster: boolean) => {
      uhr = setTimeout(() => {
        if (!stoertGerade(letzteTaste)) {
          trittAuf({ art: 'gucken', rand: waehleRand(), entlang: stelleEntlang() });
        }
        planen(false);
      }, wartezeit(erster));
    };
    planen(true);

    // Gruß einmal je Sitzung, kurz nach dem Start.
    let grussUhr: ReturnType<typeof setTimeout> | undefined;
    if (gruss) {
      let schonGegruesst = true;
      try {
        schonGegruesst = sessionStorage.getItem(GRUSS_SCHLUESSEL) === '1';
        sessionStorage.setItem(GRUSS_SCHLUESSEL, '1');
      } catch {
        schonGegruesst = false;
      }
      if (!schonGegruesst) {
        grussUhr = setTimeout(() => {
          if (!stoertGerade(letzteTaste)) trittAuf({ art: 'gruss', rand: 'unten', entlang: 1 });
        }, 2_500);
      }
    }
    return () => {
      clearTimeout(uhr);
      clearTimeout(grussUhr);
      window.removeEventListener('keydown', taste, true);
    };
  }, [gruss]);

  // Animationen oder Nyu mitten im Auftritt abgeschaltet: sofort weg.
  useEffect(() => {
    if (!auftritt) return;
    const beobachter = new MutationObserver(() => {
      if (!nyuDarfJetzt()) beende();
    });
    beobachter.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-farbwelt', 'data-bewegung', 'data-nyu'],
    });
    return () => beobachter.disconnect();
  }, [auftritt]);

  // Ort und Dauer als CSS-Variablen über CSSOM (CSP: kein style-Attribut).
  useLayoutEffect(() => {
    const el = buehne.current;
    if (!el || !auftritt) return;
    el.style.setProperty('--nyu-ms', `${auftritt.dauer}ms`);
    el.style.setProperty('--nyu-entlang', String(auftritt.entlang));
    el.style.setProperty('--nyu-schwung', String(auftritt.schwung));
    el.style.setProperty('--nyu-tiefe', `${auftritt.tiefe}%`);
    if (auftritt.x !== undefined) el.style.setProperty('--nyu-x', `${auftritt.x}px`);
    if (auftritt.y !== undefined) el.style.setProperty('--nyu-y', `${auftritt.y}px`);
  }, [auftritt]);

  if (!auftritt) return null;
  const pose: NyuPose = auftritt.art === 'jubel' ? 'jubelt' : auftritt.art === 'gruss' ? 'winkt' : 'guckt';
  return (
    <div
      key={auftritt.id}
      ref={buehne}
      className="nyu-buehne"
      data-art={auftritt.art}
      data-rand={auftritt.art === 'gucken' ? auftritt.rand : undefined}
      data-spiegel={auftritt.spiegel ? '' : undefined}
      aria-hidden="true"
    >
      {/* innen: Ausrichtung zum Rand · Körper: Weg mit Federung · Bild: Atmen und Wackeln obendrauf */}
      <div className="nyu-buehne-innen">
        <div className="nyu-koerper">
          <NyuBild pose={pose} />
        </div>
      </div>
    </div>
  );
}
