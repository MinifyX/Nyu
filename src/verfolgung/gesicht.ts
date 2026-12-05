// Gesichtstracking über die Webcam (MediaPipe FaceLandmarker). Läuft ganz im Browser – das Kamerabild
// verlässt den Rechner nicht.

import wasmLader from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaer from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';
import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import type { Werte } from '../rig/parameter.ts';
import { Glaetter, ausGesicht, type Formen, type Nullage } from './abbildung.ts';

/** Das Modell (3,7 MB). Liegt es nicht lokal unter /face_landmarker.task, wird es von Google geladen. */
export const MODELL_LOKAL = '/face_landmarker.task';
export const MODELL_NETZ = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

export type GesichtOptionen = {
  /** bekommt bei jedem Kamerabild die geglätteten Werte; null = kein Gesicht gefunden */
  beiWerten: (w: Partial<Werte> | null) => void;
  geraet?: string;
  modell?: string;
};

export class Gesichtstracking {
  readonly video = document.createElement('video');
  private strom: MediaStream | null = null;
  private fl: FaceLandmarker | null = null;
  private glaetter = new Glaetter();
  private nullage: Nullage | null = null;
  private letzte: Nullage | null = null;
  private zuletzt = 0;
  private lauf = 0;
  private verloren = 0;
  aktiv = false;

  constructor(private o: GesichtOptionen) {
    this.video.playsInline = true;
    this.video.muted = true;
  }

  async start(): Promise<void> {
    if (this.aktiv) return;
    this.strom = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, ...(this.o.geraet ? { deviceId: { exact: this.o.geraet } } : { facingMode: 'user' }) },
      audio: false,
    });
    try {
      this.video.srcObject = this.strom;
      await this.video.play();
      if (!this.fl) {
        const { FaceLandmarker } = await import('@mediapipe/tasks-vision');
        let modell = this.o.modell;
        if (!modell) {
          const lokal = await fetch(MODELL_LOKAL, { method: 'HEAD' }).catch(() => null);
          modell = lokal?.ok && !(lokal.headers.get('content-type') ?? '').includes('html') ? MODELL_LOKAL : MODELL_NETZ;
        }
        this.fl = await FaceLandmarker.createFromOptions(
          { wasmLoaderPath: wasmLader, wasmBinaryPath: wasmBinaer },
          { baseOptions: { modelAssetPath: modell, delegate: 'GPU' }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true },
        );
      }
    } catch (e) {
      this.stopp();
      throw e;
    }
    this.aktiv = true;
    this.zuletzt = 0;
    this.glaetter.leere();
    this.lauf = requestAnimationFrame(this.takt);
  }

  stopp(): void {
    this.aktiv = false;
    cancelAnimationFrame(this.lauf);
    this.strom?.getTracks().forEach((t) => t.stop());
    this.strom = null;
    this.video.srcObject = null;
    this.o.beiWerten(null);
  }

  /** Nimmt die jetzige Haltung als „geradeaus". */
  kalibriere(): void {
    this.nullage = this.letzte;
  }

  private bildZeit = -1;
  private takt = (jetzt: number): void => {
    if (!this.aktiv || !this.fl) return;
    this.lauf = requestAnimationFrame(this.takt);
    const v = this.video;
    if (v.readyState < 2 || v.currentTime === this.bildZeit) return;
    this.bildZeit = v.currentTime;
    const e = this.fl.detectForVideo(v, jetzt);
    const punkte = e.faceLandmarks[0];
    if (!punkte) {
      // Gesicht kurz weg: Werte halten, nach einer halben Sekunde loslassen
      if (++this.verloren === 15) this.o.beiWerten(null), this.glaetter.leere();
      return;
    }
    this.verloren = 0;
    const formen: Formen = {};
    for (const c of e.faceBlendshapes[0]?.categories ?? []) formen[c.categoryName] = c.score;
    const { werte, haltung } = ausGesicht(punkte, formen, this.nullage, v.videoWidth / Math.max(1, v.videoHeight));
    this.letzte = haltung;
    if (!this.nullage) this.nullage = haltung;
    const dt = this.zuletzt ? Math.min(0.1, (jetzt - this.zuletzt) / 1000) : 0;
    this.zuletzt = jetzt;
    this.o.beiWerten(this.glaetter.schritt(dt, werte));
  };
}
