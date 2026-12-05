// Werkstatt für Nyus Rig (nur im Entwicklungsserver: /nyu-werkstatt.html). Zeigt die Figur groß neben dem
// Original zum Vergleich und spielt jede Animation auf Knopfdruck ab.
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NyuFigur } from './komponenten/nyu-figur.tsx';
import { ANIMATIONEN, type Animationsname } from './logik/nyu-animationen.ts';
import winkt from './nyu/winkt.webp';
import './nyu.css';

function Werkstatt() {
  const [name, setName] = useState<Animationsname | ''>('');
  const [runde, setRunde] = useState(0);
  return (
    <div className="ws">
      <div className="ws-knoepfe">
        <button onClick={() => setName('')}>Ruhe</button>
        {(Object.keys(ANIMATIONEN) as Animationsname[]).map((n) => (
          <button
            key={n}
            onClick={() => {
              setName(n);
              setRunde((r) => r + 1);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="ws-buehne">
        <NyuFigur key={`${name}-${runde}`} animation={name ? ANIMATIONEN[name] : undefined} hoehe={520} />
        <img src={winkt} alt="" className="ws-vorbild" />
      </div>
    </div>
  );
}

createRoot(document.getElementById('wurzel')!).render(
  <StrictMode>
    <Werkstatt />
  </StrictMode>,
);
