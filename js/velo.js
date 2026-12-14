/* ==========================================================================
   Il Coralliere — il velo di transizione
   Uno shader a tutto schermo: un velo blu profondo avanza dal punto del clic
   con un bordo organico di corallo incandescente, copre la stanza, poi si
   apre sulla nuova come un'onda che si ritira.
   ========================================================================== */
const riduci = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform vec2 uOrigine;
uniform float uP;
uniform float uFase;
uniform float uTempo;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}

void main(){
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 p = vUv * asp;
  vec2 o = uOrigine * asp;
  float d = length(p - o);
  float n = fbm(p * 2.4 + vec2(uTempo * 0.06, -uTempo * 0.04));
  float campo = d + (n - 0.5) * 0.85;
  float massimo = length(asp) + 0.6;
  float fronte = mix(-0.55, massimo, uP);
  float x = campo - fronte;

  // copertura: dentro il fronte (fase 0) oppure fuori dal buco che si allarga (fase 1)
  float coperto = uFase < 0.5 ? smoothstep(0.012, -0.012, x) : smoothstep(-0.012, 0.012, x);
  float bordo = 1.0 - smoothstep(0.0, 0.03, abs(x));
  float alone = 1.0 - smoothstep(0.0, 0.14, abs(x));
  if (uP <= 0.0001 && uFase < 0.5) { coperto = 0.0; bordo = 0.0; alone = 0.0; }
  if (uP >= 0.9999 && uFase > 0.5) { coperto = 0.0; bordo = 0.0; alone = 0.0; }

  // fondo: blu del Mediterraneo profondo con venature di corallo
  vec3 fondo = mix(vec3(0.024, 0.098, 0.141), vec3(0.055, 0.2, 0.27), smoothstep(0.0, 1.2, vUv.y + n * 0.3));
  float vena = 1.0 - smoothstep(0.0, 0.012, abs(fbm(p * 2.6 + 4.0) - 0.5));
  fondo += vec3(1.0, 0.55, 0.45) * vena * 0.07 * (1.0 - smoothstep(0.2, 1.4, d));
  float lume = 1.0 - smoothstep(0.0, 0.9, d);
  fondo += vec3(0.1, 0.18, 0.2) * lume * 0.25;

  vec3 corallo = vec3(0.886, 0.267, 0.184);
  vec3 incandescente = vec3(1.0, 0.72, 0.6);
  vec3 dentro = mix(fondo, corallo, alone * 0.72);
  vec3 fuori = mix(corallo, incandescente, 0.35);
  vec3 col = mix(fuori, dentro, coperto);
  col = mix(col, incandescente, bordo * 0.9);

  // pagliuzze d'oro sul bordo
  vec2 cella = p * 150.0;
  float scintilla = step(0.986, hash(floor(cella) + floor(uTempo * 6.0))) * (1.0 - smoothstep(0.08, 0.42, length(fract(cella) - 0.5)));
  col += vec3(1.0, 0.86, 0.6) * scintilla * alone * 1.4;

  float a = clamp(coperto + alone * 0.32 * (1.0 - coperto) + bordo + scintilla * alone, 0.0, 1.0);
  gl_FragColor = vec4(col * a, a);
}`;

export class Velo {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = null;
    this.stato = { p: 0, fase: 0 };
    this.origine = [0.5, 0.5];
    this.inizio = performance.now();
    try {
      this.gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    } catch (e) { this.gl = null; }
    if (this.gl) this.prepara();
    this.ridimensiona = this.ridimensiona.bind(this);
    window.addEventListener("resize", this.ridimensiona);
    this.ridimensiona();
  }

  prepara() {
    const gl = this.gl;
    const sh = (tipo, src) => {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    ["uRes", "uOrigine", "uP", "uFase", "uTempo"].forEach((n) => { this.u[n] = gl.getUniformLocation(prog, n); });
  }

  ridimensiona() {
    const scala = Math.min(window.devicePixelRatio || 1, 1.25);
    this.canvas.width = Math.round(window.innerWidth * scala);
    this.canvas.height = Math.round(window.innerHeight * scala);
    if (this.gl) this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.disegna();
  }

  disegna() {
    const gl = this.gl;
    if (!gl) {
      // ripiego senza WebGL: una semplice dissolvenza
      const coperto = this.stato.fase < 0.5 ? this.stato.p : 1 - this.stato.p;
      this.canvas.style.background = "#0B2B3C";
      this.canvas.style.opacity = coperto.toFixed(3);
      return;
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(this.u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.u.uOrigine, this.origine[0], this.origine[1]);
    gl.uniform1f(this.u.uP, this.stato.p);
    gl.uniform1f(this.u.uFase, this.stato.fase);
    gl.uniform1f(this.u.uTempo, (performance.now() - this.inizio) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  anima(fase, da, a, durata, easing) {
    this.stato.fase = fase;
    this.canvas.classList.add("attivo");
    return new Promise((fatto) => {
      const t0 = performance.now();
      const passo = (ora) => {
        const t = Math.min(1, (ora - t0) / (durata * 1000));
        this.stato.p = da + (a - da) * easing(t);
        this.disegna();
        if (t < 1) requestAnimationFrame(passo);
        else {
          if (fase === 1) this.canvas.classList.remove("attivo");
          fatto();
        }
      };
      requestAnimationFrame(passo);
    });
  }

  /* origine: coordinate del clic in pixel (o null per il centro) */
  imposta(origine) {
    if (origine && origine.x != null) this.origine = [origine.x / window.innerWidth, 1 - origine.y / window.innerHeight];
    else this.origine = [0.5, 0.5];
  }
  copri(origine) {
    this.imposta(origine);
    if (riduci) return this.anima(0, 0, 1, 0.25, (t) => t);
    return this.anima(0, 0, 1, 0.85, (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2));
  }
  rivela() {
    if (riduci) return this.anima(1, 0, 1, 0.3, (t) => t);
    return this.anima(1, 0, 1, 1.05, (t) => 1 - Math.pow(1 - t, 3));
  }
  /* Velo già chiuso (per il caricamento iniziale) */
  chiuso() {
    this.stato = { p: 1, fase: 0 };
    this.canvas.classList.add("attivo");
    this.disegna();
  }
}
