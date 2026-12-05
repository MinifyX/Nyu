// React-Komponente: Nyu als Zeichenfläche. Lädt die Figur beim Einhängen und räumt beim Aushängen auf.
// Animationen richten sich nach `bewegung` (Standard: wie das System, also aus bei „Bewegung reduzieren").
// Lässt sich Nyu nicht laden, bleibt die Fläche leer – sie zeigt nie einen Fehler an.

import { useEffect, useRef, type CSSProperties } from 'react';
import { Nyu as Figur, type Ausschnitt, type Bewegung, type NyuOptionen } from '../nyu.ts';
import type { Werte } from '../rig/parameter.ts';
import type { AusdruckName } from '../steuerung/ausdruck.ts';

export type NyuProps = {
  ausdruck?: AusdruckName;
  ausschnitt?: Ausschnitt;
  bewegung?: Bewegung;
  /** feste Werte (z. B. Blickrichtung); nicht Genanntes bleibt frei */
  werte?: Partial<Werte>;
  /** Texturgröße 0.25–1; für kleine Darstellungen reicht 0.5 */
  schaerfe?: number;
  /** Text für Screenreader; leer = rein schmückend */
  beschriftung?: string;
  /** eigene Bildadressen (Standard: die mitgelieferten) */
  bilder?: NyuOptionen['bilder'];
  className?: string;
  style?: CSSProperties;
  /** gibt die geladene Figur heraus (für Gesten und Effekte) – und null beim Aushängen */
  bereit?: (nyu: Figur | null) => void;
  /** wird gerufen, wenn das Laden scheitert */
  fehler?: (grund: unknown) => void;
};

export function Nyu({ ausdruck = 'neutral', ausschnitt = 'ganz', bewegung = 'auto', werte, schaerfe, beschriftung = '', bilder, className, style, bereit, fehler }: NyuProps) {
  const flaeche = useRef<HTMLCanvasElement>(null);
  const figur = useRef<Figur | null>(null);
  const stand = useRef({ ausdruck, ausschnitt, bewegung, werte, bereit, fehler });
  stand.current = { ausdruck, ausschnitt, bewegung, werte, bereit, fehler };

  useEffect(() => {
    const c = flaeche.current;
    if (!c) return;
    let weg = false;
    let geladen: Figur | null = null;
    Figur.lade({ flaeche: c, schaerfe, bilder, ausschnitt: stand.current.ausschnitt, bewegung: stand.current.bewegung })
      .then((n) => {
        if (weg) return n.schliesse();
        geladen = figur.current = n;
        n.ausdruck = stand.current.ausdruck;
        if (stand.current.werte) n.setze(stand.current.werte);
        stand.current.bereit?.(n);
      })
      .catch((e: unknown) => stand.current.fehler?.(e));
    return () => {
      weg = true;
      if (geladen) {
        stand.current.bereit?.(null);
        geladen.schliesse();
      }
      figur.current = null;
    };
  }, [schaerfe, bilder]);

  useEffect(() => {
    if (figur.current) figur.current.ausdruck = ausdruck;
  }, [ausdruck]);
  useEffect(() => {
    if (figur.current) figur.current.ausschnitt = ausschnitt;
  }, [ausschnitt]);
  useEffect(() => {
    if (figur.current) figur.current.bewegung = bewegung;
  }, [bewegung]);
  useEffect(() => {
    const n = figur.current;
    if (!n) return;
    n.loese();
    if (werte) n.setze(werte);
  }, [werte]);

  return <canvas ref={flaeche} className={className} style={{ display: 'block', width: '100%', height: '100%', ...style }} role={beschriftung ? 'img' : undefined} aria-label={beschriftung || undefined} aria-hidden={beschriftung ? undefined : true} />;
}
