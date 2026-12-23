// Die gemalten Posen für die UwUSuite (docs/plan-uwusuite.md), im Format, das
// @uwusuite/design mit setNyuPoses() erwartet. Erzeugt von tools/uwu-posen.py, nicht von Hand ändern.
// Die Bilder bleiben privat: nur dieses Paket liefert sie aus, nie UwUSuite-Design.
import ausweis from '../assets/ausweis.webp';
import ausweis2x from '../assets/ausweis@2x.webp';
import box from '../assets/box.webp';
import box2x from '../assets/box@2x.webp';
import brief from '../assets/brief.webp';
import brief2x from '../assets/brief@2x.webp';
import briefkasten from '../assets/briefkasten.webp';
import briefkasten2x from '../assets/briefkasten@2x.webp';
import erschrocken from '../assets/erschrocken.webp';
import erschrocken2x from '../assets/erschrocken@2x.webp';
import freund from '../assets/freund.webp';
import freund2x from '../assets/freund@2x.webp';
import froh from '../assets/froh.webp';
import froh2x from '../assets/froh@2x.webp';
import glitzer from '../assets/glitzer.webp';
import glitzer2x from '../assets/glitzer@2x.webp';
import guckt from '../assets/guckt.webp';
import guckt2x from '../assets/guckt@2x.webp';
import herz from '../assets/herz.webp';
import herz2x from '../assets/herz@2x.webp';
import jubelt from '../assets/jubelt.webp';
import jubelt2x from '../assets/jubelt@2x.webp';
import kamera from '../assets/kamera.webp';
import kamera2x from '../assets/kamera@2x.webp';
import lampe from '../assets/lampe.webp';
import lampe2x from '../assets/lampe@2x.webp';
import laser from '../assets/laser.webp';
import laser2x from '../assets/laser@2x.webp';
import lupe from '../assets/lupe.webp';
import lupe2x from '../assets/lupe@2x.webp';
import monitor from '../assets/monitor.webp';
import monitor2x from '../assets/monitor@2x.webp';
import muede from '../assets/muede.webp';
import muede2x from '../assets/muede@2x.webp';
import musik from '../assets/musik.webp';
import musik2x from '../assets/musik@2x.webp';
import nacht from '../assets/nacht.webp';
import nacht2x from '../assets/nacht@2x.webp';
import notiz from '../assets/notiz.webp';
import notiz2x from '../assets/notiz@2x.webp';
import ordner from '../assets/ordner.webp';
import ordner2x from '../assets/ordner@2x.webp';
import papierkorb from '../assets/papierkorb.webp';
import papierkorb2x from '../assets/papierkorb@2x.webp';
import party from '../assets/party.webp';
import party2x from '../assets/party@2x.webp';
import schlaeft from '../assets/schlaeft.webp';
import schlaeft2x from '../assets/schlaeft@2x.webp';
import schloss from '../assets/schloss.webp';
import schloss2x from '../assets/schloss@2x.webp';
import spiegel from '../assets/spiegel.webp';
import spiegel2x from '../assets/spiegel@2x.webp';
import terminal from '../assets/terminal.webp';
import terminal2x from '../assets/terminal@2x.webp';
import traurig from '../assets/traurig.webp';
import traurig2x from '../assets/traurig@2x.webp';
import tresor from '../assets/tresor.webp';
import tresor2x from '../assets/tresor@2x.webp';
import verschickt from '../assets/verschickt.webp';
import verschickt2x from '../assets/verschickt@2x.webp';
import wartet from '../assets/wartet.webp';
import wartet2x from '../assets/wartet@2x.webp';
import weihnacht from '../assets/weihnacht.webp';
import weihnacht2x from '../assets/weihnacht@2x.webp';
import winkt from '../assets/winkt.webp';
import winkt2x from '../assets/winkt@2x.webp';
import zeigt from '../assets/zeigt.webp';
import zeigt2x from '../assets/zeigt@2x.webp';
import zwinkert from '../assets/zwinkert.webp';
import zwinkert2x from '../assets/zwinkert@2x.webp';

export interface UwuPose {
  src: string;
  src2x: string;
  /** Breite und Höhe der 1x-Datei in px, damit nichts springt. */
  width: number;
  height: number;
}

export const UWU_POSEN = {
  ausweis: { src: ausweis, src2x: ausweis2x, width: 175, height: 256 },
  box: { src: box, src2x: box2x, width: 256, height: 248 },
  brief: { src: brief, src2x: brief2x, width: 186, height: 256 },
  briefkasten: { src: briefkasten, src2x: briefkasten2x, width: 256, height: 236 },
  erschrocken: { src: erschrocken, src2x: erschrocken2x, width: 256, height: 208 },
  freund: { src: freund, src2x: freund2x, width: 193, height: 256 },
  froh: { src: froh, src2x: froh2x, width: 256, height: 214 },
  glitzer: { src: glitzer, src2x: glitzer2x, width: 256, height: 199 },
  guckt: { src: guckt, src2x: guckt2x, width: 256, height: 183 },
  herz: { src: herz, src2x: herz2x, width: 204, height: 256 },
  jubelt: { src: jubelt, src2x: jubelt2x, width: 196, height: 256 },
  kamera: { src: kamera, src2x: kamera2x, width: 166, height: 256 },
  lampe: { src: lampe, src2x: lampe2x, width: 199, height: 256 },
  laser: { src: laser, src2x: laser2x, width: 256, height: 252 },
  lupe: { src: lupe, src2x: lupe2x, width: 197, height: 256 },
  monitor: { src: monitor, src2x: monitor2x, width: 244, height: 256 },
  muede: { src: muede, src2x: muede2x, width: 256, height: 218 },
  musik: { src: musik, src2x: musik2x, width: 236, height: 256 },
  nacht: { src: nacht, src2x: nacht2x, width: 198, height: 256 },
  notiz: { src: notiz, src2x: notiz2x, width: 185, height: 256 },
  ordner: { src: ordner, src2x: ordner2x, width: 172, height: 256 },
  papierkorb: { src: papierkorb, src2x: papierkorb2x, width: 213, height: 256 },
  party: { src: party, src2x: party2x, width: 184, height: 256 },
  schlaeft: { src: schlaeft, src2x: schlaeft2x, width: 256, height: 163 },
  schloss: { src: schloss, src2x: schloss2x, width: 183, height: 256 },
  spiegel: { src: spiegel, src2x: spiegel2x, width: 189, height: 256 },
  terminal: { src: terminal, src2x: terminal2x, width: 207, height: 256 },
  traurig: { src: traurig, src2x: traurig2x, width: 170, height: 256 },
  tresor: { src: tresor, src2x: tresor2x, width: 256, height: 186 },
  verschickt: { src: verschickt, src2x: verschickt2x, width: 256, height: 252 },
  wartet: { src: wartet, src2x: wartet2x, width: 192, height: 256 },
  weihnacht: { src: weihnacht, src2x: weihnacht2x, width: 168, height: 256 },
  winkt: { src: winkt, src2x: winkt2x, width: 163, height: 256 },
  zeigt: { src: zeigt, src2x: zeigt2x, width: 161, height: 256 },
  zwinkert: { src: zwinkert, src2x: zwinkert2x, width: 256, height: 218 },
} satisfies Record<string, UwuPose>;

export type UwuPoseName = keyof typeof UWU_POSEN;
export const UWU_POSEN_NAMEN = Object.keys(UWU_POSEN) as UwuPoseName[];
