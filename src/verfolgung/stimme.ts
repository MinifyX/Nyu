// Lippenbewegung aus dem Mikrofon: Lautstärke öffnet den Mund, die Klangfarbe formt ihn.
// Es wird nichts aufgenommen oder gesendet – nur der Pegel wird ausgewertet.

import { ausSpektrum } from './abbildung.ts';

export type StimmeOptionen = {
  beiWerten: (w: { mundOffen: number; mundForm: number } | null) => void;
  geraet?: string;
  /** ab diesem Pegel (dB) gilt es als Sprechen; Standard −62 */
  schwelle?: number;
};

export class Stimme {
  private ctx: AudioContext | null = null;
  private strom: MediaStream | null = null;
  private analyse: AnalyserNode | null = null;
  private daten: Float32Array<ArrayBuffer> = new Float32Array(0);
  private lauf = 0;
  private offen = 0;
  private form = 0;
  private zuletzt = 0;
  aktiv = false;
  schwelle: number;
  /** letzter Pegel 0–1 (für eine Anzeige) */
  pegel = 0;

  constructor(private o: StimmeOptionen) {
    this.schwelle = o.schwelle ?? -62;
  }

  async start(): Promise<void> {
    if (this.aktiv) return;
    this.strom = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, ...(this.o.geraet ? { deviceId: { exact: this.o.geraet } } : {}) },
      video: false,
    });
    this.ctx = new AudioContext();
    await this.ctx.resume();
    this.analyse = this.ctx.createAnalyser();
    this.analyse.fftSize = 1024;
    this.analyse.smoothingTimeConstant = 0.35;
    this.ctx.createMediaStreamSource(this.strom).connect(this.analyse);
    this.daten = new Float32Array(this.analyse.frequencyBinCount);
    this.aktiv = true;
    this.zuletzt = 0;
    this.lauf = requestAnimationFrame(this.takt);
  }

  stopp(): void {
    this.aktiv = false;
    cancelAnimationFrame(this.lauf);
    this.strom?.getTracks().forEach((t) => t.stop());
    this.strom = null;
    void this.ctx?.close();
    this.ctx = null;
    this.offen = this.form = this.pegel = 0;
    this.o.beiWerten(null);
  }

  private takt = (jetzt: number): void => {
    if (!this.aktiv || !this.analyse || !this.ctx) return;
    this.lauf = requestAnimationFrame(this.takt);
    const dt = this.zuletzt ? Math.min(0.1, (jetzt - this.zuletzt) / 1000) : 0.016;
    this.zuletzt = jetzt;
    this.analyse.getFloatFrequencyData(this.daten);
    const { laut, form } = ausSpektrum(this.daten, this.ctx.sampleRate, this.schwelle);
    this.pegel = laut;
    // schnell auf, etwas langsamer zu – so flattert der Mund nicht
    const tempo = laut > this.offen ? 38 : 16;
    this.offen += (laut - this.offen) * (1 - Math.exp(-dt * tempo));
    this.form += (form - this.form) * (1 - Math.exp(-dt * 10));
    this.o.beiWerten({ mundOffen: this.offen < 0.03 ? 0 : Math.min(1, this.offen * 1.15), mundForm: this.form * Math.min(1, this.offen * 3) });
  };
}
