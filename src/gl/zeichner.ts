// Zeichnet Netze mit WebGL2: vormultipliziertes Alpha, Mipmaps, Schablone (Stencil) für die Augen.
// Kennt das Rig nicht – bekommt nur Netze mit Bildnamen.

export type Netz = {
  bild: string;
  pos: Float32Array;
  uv: Float32Array;
  idx: Uint16Array;
  alpha: number;
  maske?: { art: 'schreib' | 'lies'; nr: number };
};

/** Ausschnitt des Modellraums, der die Zeichenfläche füllt */
export type Ansicht = { x: number; y: number; w: number; h: number };

const VS = `#version 300 es
in vec2 a_pos; in vec2 a_uv;
uniform vec4 u_ansicht;
out vec2 v_uv;
void main() {
  vec2 p = (a_pos - u_ansicht.xy) / u_ansicht.zw;
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
  v_uv = a_uv;
}`;
const FS = `#version 300 es
precision mediump float;
in vec2 v_uv;
uniform sampler2D u_bild;
uniform float u_alpha;
uniform float u_schnitt;
out vec4 farbe;
void main() {
  vec4 c = texture(u_bild, v_uv);
  if (c.a < u_schnitt) discard;
  farbe = c * u_alpha;
}`;

type Puffer = { vao: WebGLVertexArrayObject; pos: WebGLBuffer; n: number };

export class Zeichner {
  readonly gl: WebGL2RenderingContext;
  private prog: WebGLProgram;
  private u: Record<'ansicht' | 'bild' | 'alpha' | 'schnitt', WebGLUniformLocation | null>;
  private tex = new Map<string, WebGLTexture>();
  private puffer = new WeakMap<Netz, Puffer>();
  private verloren = false;

  constructor(readonly flaeche: HTMLCanvasElement | OffscreenCanvas) {
    const gl = flaeche.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, stencil: true, depth: false, preserveDrawingBuffer: false }) as WebGL2RenderingContext | null;
    if (!gl) throw new Error('Nyu: WebGL2 steht nicht zur Verfügung');
    this.gl = gl;
    const baue = (art: number, text: string) => {
      const s = gl.createShader(art)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`Nyu: Shader – ${gl.getShaderInfoLog(s)}`);
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, baue(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, baue(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(p, 0, 'a_pos');
    gl.bindAttribLocation(p, 1, 'a_uv');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Nyu: Programm – ${gl.getProgramInfoLog(p)}`);
    this.prog = p;
    this.u = {
      ansicht: gl.getUniformLocation(p, 'u_ansicht'),
      bild: gl.getUniformLocation(p, 'u_bild'),
      alpha: gl.getUniformLocation(p, 'u_alpha'),
      schnitt: gl.getUniformLocation(p, 'u_schnitt'),
    };
    if ('addEventListener' in flaeche) {
      flaeche.addEventListener('webglcontextlost', (e) => (e.preventDefault(), (this.verloren = true)));
    }
  }

  get kaputt(): boolean {
    return this.verloren || this.gl.isContextLost();
  }

  hatBild(name: string): boolean {
    return this.tex.has(name);
  }

  /** Lädt ein Bild als Textur hoch (oder ersetzt es). */
  setzeBild(name: string, quelle: TexImageSource, mip = true): void {
    const gl = this.gl;
    let t = this.tex.get(name);
    if (!t) {
      t = gl.createTexture()!;
      this.tex.set(name, t);
    }
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, quelle);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  }

  private pufferFuer(n: Netz): Puffer {
    let b = this.puffer.get(n);
    if (b) return b;
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const pos = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, pos);
    gl.bufferData(gl.ARRAY_BUFFER, n.pos.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, n.uv, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, n.idx, gl.STATIC_DRAW);
    b = { vao, pos, n: n.idx.length };
    this.puffer.set(n, b);
    return b;
  }

  /** Zeichnet die Netze in der gegebenen Reihenfolge. `hintergrund`: RGB 0–1 oder null für durchsichtig. */
  zeichne(netze: readonly Netz[], ansicht: Ansicht, hintergrund: readonly [number, number, number] | null = null): void {
    const gl = this.gl;
    if (this.kaputt) return;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    if (hintergrund) gl.clearColor(hintergrund[0], hintergrund[1], hintergrund[2], 1);
    else gl.clearColor(0, 0, 0, 0);
    gl.clearStencil(0);
    gl.stencilMask(0xff);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.useProgram(this.prog);
    gl.uniform4f(this.u.ansicht, ansicht.x, ansicht.y, ansicht.w, ansicht.h);
    gl.uniform1i(this.u.bild, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    for (const n of netze) {
      if (n.alpha <= 0) continue;
      const t = this.tex.get(n.bild);
      if (!t) continue;
      const b = this.pufferFuer(n);
      gl.bindVertexArray(b.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, b.pos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, n.pos);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1f(this.u.alpha, n.alpha);
      gl.uniform1f(this.u.schnitt, 0);

      if (n.maske?.art === 'schreib') {
        // erst die Fläche in die Schablone schreiben (weiche Kante über Alpha-to-Coverage), dann normal zeichnen
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.ALWAYS, n.maske.nr, 0xff);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.colorMask(false, false, false, false);
        gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
        gl.uniform1f(this.u.schnitt, 0.04);
        gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_SHORT, 0);
        gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
        gl.colorMask(true, true, true, true);
        gl.uniform1f(this.u.schnitt, 0);
        gl.disable(gl.STENCIL_TEST);
      } else if (n.maske?.art === 'lies') {
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.EQUAL, n.maske.nr, 0xff);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
      }
      gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_SHORT, 0);
      if (n.maske) gl.disable(gl.STENCIL_TEST);
    }
    gl.bindVertexArray(null);
  }

  /** Gibt alle Texturen frei. */
  schliesse(): void {
    for (const t of this.tex.values()) this.gl.deleteTexture(t);
    this.tex.clear();
    this.gl.deleteProgram(this.prog);
  }
}
