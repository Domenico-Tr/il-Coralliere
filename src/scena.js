/* ==========================================================================
   Il Coralliere — la scena 3D
   Un'unica tela fissa dietro la pagina. Ogni gioiello è "appeso" a una
   finestra della pagina (un elemento HTML) e la segue mentre scorri.
   Quando il gioiello cambia, il vecchio si dissolve in polvere di corallo e
   oro che vola e si ricompone nel nuovo.
   ========================================================================== */
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { costruisci, libera } from "./gioielli3d.js";

const gsap = window.gsap;
const riduci = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function supportaWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) { return false; }
}

/* ---------- Shader: dissoluzione con bordo incandescente e crescita ---------- */
const RUMORE = `
float hash13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float rumore3(vec3 p){
  vec3 i = floor(p), f = fract(p); vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1,0,0)), u.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), u.x), u.y),
             mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), u.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), u.x), u.y), u.z);
}`;

function materialeVivo(base, uni, crescita) {
  const m = base.clone();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSciogli = uni.uSciogli;
    sh.uniforms.uCentro = uni.uCentro;
    sh.uniforms.uScala = uni.uScala;
    sh.uniforms.uBordo = uni.uBordo;
    sh.uniforms.uCrescita = uni.uCrescita;
    sh.vertexShader = (crescita ? "attribute float aCrescita;\nattribute vec3 aCentro;\nvarying float vCrescita;\n" : "") +
      "uniform float uCrescita;\nvarying vec3 vPosMondo;\n" +
      sh.vertexShader
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (crescita
          ? "vCrescita = aCrescita;\ntransformed = mix(aCentro, transformed, smoothstep(uCrescita + 0.001, uCrescita - 0.04, aCrescita));"
          : ""))
        .replace("#include <project_vertex>", "#include <project_vertex>\nvPosMondo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = "uniform float uSciogli;\nuniform vec3 uCentro;\nuniform float uScala;\nuniform vec3 uBordo;\nuniform float uCrescita;\nvarying vec3 vPosMondo;\n" +
      (crescita ? "varying float vCrescita;\n" : "") + RUMORE + "\n" +
      sh.fragmentShader
        .replace("void main() {", "void main() {\n" +
          (crescita ? "  if (vCrescita > uCrescita + 0.002) discard;\n" : "") +
          "  vec3 qq = (vPosMondo - uCentro) / max(uScala, 0.0001);\n" +
          "  float nn = rumore3(qq * 3.4) * 0.65 + rumore3(qq * 9.0 + 7.0) * 0.35;\n" +
          "  float soglia = uSciogli * 1.12 - 0.06;\n" +
          "  if (nn < soglia) discard;\n" +
          "  float bordoSciolto = (1.0 - smoothstep(0.0, 0.07, nn - soglia)) * step(0.001, uSciogli) * step(uSciogli, 0.999);\n")
        .replace("#include <tonemapping_fragment>", "gl_FragColor.rgb += uBordo * bordoSciolto * 2.6;\n#include <tonemapping_fragment>");
  };
  m.customProgramCacheKey = () => (crescita ? "vivo-crescita" : "vivo");
  return m;
}

function materialePolipi(base, uni) {
  const m = base.clone();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCrescita = uni.uCrescita;
    sh.vertexShader = "attribute float aCrescita;\nvarying float vCrescita;\n" +
      sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvCrescita = aCrescita;");
    sh.fragmentShader = "uniform float uCrescita;\nvarying float vCrescita;\n" +
      sh.fragmentShader.replace("void main() {", "void main() {\n  if (vCrescita > uCrescita - 0.03) discard;");
  };
  m.customProgramCacheKey = () => "polipi";
  return m;
}

/* ---------- Polvere che vola da un gioiello all'altro ---------- */
const VERT_POLVERE = `
attribute vec3 aInizio;
attribute vec3 aFine;
attribute vec3 aColA;
attribute vec3 aColB;
attribute float aCaso;
uniform float uT;
uniform mat4 uMatFine;
uniform vec3 uCentroA;
uniform float uScalaA;
uniform float uScalaB;
uniform float uDimensione;
uniform float uTono;
varying vec3 vCol;
varying float vAlfa;
void main(){
  float rit = aCaso * 0.3;
  float t = clamp((uT - rit) / 0.7, 0.0, 1.0);
  float e = t * t * (3.0 - 2.0 * t);
  vec3 fine = (uMatFine * vec4(aFine, 1.0)).xyz;
  vec3 centroB = (uMatFine * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 centro = mix(uCentroA, centroB, e);
  vec3 p = mix(aInizio, fine, e);
  float picco = sin(3.14159265 * e);
  vec3 r = p - centro;
  float ang = picco * (2.2 + aCaso * 2.4);
  float c = cos(ang), s = sin(ang);
  r.xz = mat2(c, -s, s, c) * r.xz;
  float scala = mix(uScalaA, uScalaB, e);
  r *= 1.0 + picco * (0.35 + aCaso * 0.9);
  p = centro + r + vec3(0.0, picco * (aCaso - 0.35) * 0.9 * scala, 0.0);
  // qualche granello brilla mentre vola
  float luccica = step(0.93, aCaso) * picco;
  vec3 col = mix(aColA, aColB, e) * mix(1.0, 0.82, uTono);
  vCol = mix(col, mix(vec3(1.0, 0.96, 0.88), vec3(0.85, 0.62, 0.25), uTono), luccica * 0.8);
  vAlfa = smoothstep(0.0, 0.06, uT) * (1.0 - smoothstep(0.86, 1.0, uT));
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_PointSize = uDimensione * (0.75 + picco * 1.15 + aCaso * 0.4 + luccica * 1.6) / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG_POLVERE = `
varying vec3 vCol;
varying float vAlfa;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a = pow(a, 1.6) * vAlfa;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vCol, a);
}`;

/* ---------- Neve marina ---------- */
const VERT_NEVE = `
attribute float aCaso;
uniform float uTempo;
uniform vec2 uParallasse;
uniform float uDimensione;
varying float vA;
void main(){
  vec3 p = position;
  p.y = mod(p.y - uTempo * (0.05 + aCaso * 0.08) + 5.0, 10.0) - 5.0;
  p.x += sin(uTempo * 0.3 + aCaso * 20.0) * 0.15;
  p.xy += uParallasse * (p.z + 6.0) * 0.06;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uDimensione * (0.6 + aCaso) / -mv.z;
  vA = 0.35 + aCaso * 0.65;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG_NEVE = `
uniform vec3 uColore;
uniform float uOpacita;
varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vA * uOpacita;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColore, a);
}`;

/* ---------- Utilità ---------- */
const tmpV = new T.Vector3(), tmpA = new T.Vector3(), tmpB = new T.Vector3(), tmpC = new T.Vector3();
function areaGeometria(geo, matrice) {
  const pos = geo.attributes.position;
  const idx = geo.index;
  const n = idx ? idx.count : pos.count;
  let area = 0;
  const passo = Math.max(3, Math.floor(n / 6000) * 3);
  for (let i = 0; i + 2 < n; i += passo) {
    const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
    tmpA.fromBufferAttribute(pos, a).applyMatrix4(matrice);
    tmpB.fromBufferAttribute(pos, b).applyMatrix4(matrice);
    tmpC.fromBufferAttribute(pos, c).applyMatrix4(matrice);
    area += tmpB.sub(tmpA).cross(tmpC.sub(tmpA)).length() * 0.5;
  }
  return area * (passo / 3);
}
function colorePolvere(materiale) {
  const c = materiale.color ? materiale.color.clone() : new T.Color(0xffffff);
  if (materiale.metalness > 0.5) c.lerp(new T.Color(0xfff1d0), 0.25);
  else c.lerp(new T.Color(0xffffff), 0.08);
  return c;
}

/* ---------- La scena ---------- */
export class Scena {
  constructor(canvas) {
    this.canvas = canvas;
    this.mobile = window.innerWidth < 760;
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = T.SRGBColorSpace;

    this.scena = new T.Scene();
    const pmrem = new T.PMREMGenerator(this.renderer);
    this.scena.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
    pmrem.dispose();

    this.camera = new T.PerspectiveCamera(26, 1, 0.1, 80);
    this.camera.position.set(0, 0.9, 9);
    this.camera.lookAt(0, 0, 0);
    const luce = new T.DirectionalLight(0xffffff, 1.6); luce.position.set(3, 6, 5); this.scena.add(luce);
    const controluce = new T.DirectionalLight(0xffd6c6, 1.1); controluce.position.set(-5, 2, -4); this.scena.add(controluce);
    this.scena.add(new T.HemisphereLight(0xffffff, 0x8a6a60, 0.35));

    this.presenze = [];
    this.galleriaMappa = new Map();
    this.galleriaVisibile = true;
    this.attuale = null;
    this.inTransizione = false;
    this.inAttesa = null;
    this.tempo = 0;
    this.visibile = true;
    this.perso = false;
    this.parallasse = new T.Vector2();
    this.parallasseObiettivo = new T.Vector2();
    this.tono = 0;

    this.creaNeve();
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.perso = true; if (this.suPerdita) this.suPerdita(); });
    this.ridimensiona = this.ridimensiona.bind(this);
    window.addEventListener("resize", this.ridimensiona);
    document.addEventListener("visibilitychange", () => { this.visibile = !document.hidden; });
    window.addEventListener("pointermove", (e) => {
      this.parallasseObiettivo.set(e.clientX / window.innerWidth - 0.5, 0.5 - e.clientY / window.innerHeight);
    }, { passive: true });
    this.ridimensiona();
    this.ultimo = performance.now();
    this.ciclo = this.ciclo.bind(this);
    requestAnimationFrame(this.ciclo);
  }

  creaNeve() {
    const n = this.mobile ? 260 : 600;
    const pos = new Float32Array(n * 3), caso = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 2] = -6 + Math.random() * 9;
      caso[i] = Math.random();
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setAttribute("aCaso", new T.BufferAttribute(caso, 1));
    this.uNeve = {
      uTempo: { value: 0 }, uParallasse: { value: new T.Vector2() }, uDimensione: { value: 40 },
      uColore: { value: new T.Color(0xdff0f4) }, uOpacita: { value: 0.55 }
    };
    const m = new T.ShaderMaterial({ vertexShader: VERT_NEVE, fragmentShader: FRAG_NEVE, uniforms: this.uNeve, transparent: true, depthWrite: false });
    this.neve = new T.Points(g, m);
    this.neve.frustumCulled = false;
    this.neve.renderOrder = -2;
    this.scena.add(this.neve);
  }

  /* 0 = fondale scuro, 1 = sezione chiara */
  impostaTono(v) {
    this.tono = v;
    const scuro = new T.Color(0xdff0f4), chiaro = new T.Color(0xd9785f);
    this.uNeve.uColore.value.copy(scuro).lerp(chiaro, v);
    this.uNeve.uOpacita.value = 0.55 - v * 0.3;
    if (this.uPolvere) this.uPolvere.uTono.value = v;
  }

  /* Misure reali della tela (senza la barra di scorrimento, se c'è) */
  ridimensiona() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.W = w; this.H = h;
    this.mobile = w < 760;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1.5 : 1.75));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const dpr = this.renderer.getPixelRatio();
    if (this.uNeve) this.uNeve.uDimensione.value = 34 * dpr;
    if (this.uPolvere) this.uPolvere.uDimensione.value = 30 * dpr * (h / 900);
  }

  vista() {
    const d = this.camera.position.length();
    const altezza = 2 * d * Math.tan(T.MathUtils.degToRad(this.camera.fov / 2));
    return { altezza, larghezza: altezza * this.camera.aspect };
  }

  /* Posiziona una presenza dentro la sua finestra */
  inquadra(p) {
    const el = p.finestra;
    if (!el || !el.isConnected) return;
    const r = el.getBoundingClientRect();
    const W = this.W || window.innerWidth, H = this.H || window.innerHeight;
    if (r.width < 2 || r.height < 2) { if (!p.passaggio) p.perno.visible = false; return; }
    if (p.galleria) {
      const dentro = this.galleriaVisibile && r.right > -60 && r.left < W + 60 && r.bottom > -60 && r.top < H + 60;
      p.perno.visible = dentro;
      if (!dentro) return;
      if (!p.apparsa) {
        p.apparsa = true;
        if (gsap && !riduci) gsap.to(p.uni.uSciogli, { value: 0, duration: 1.3, delay: 0.1, ease: "power2.out" });
        else p.uni.uSciogli.value = 0;
      }
    } else p.perno.visible = true;
    const v = this.vista();
    const lato = Math.min(r.height, r.width * 1.02) * (p.riempimento || 0.82);
    const x = ((r.left + r.width / 2) / W - 0.5) * v.larghezza;
    const y = (0.5 - (r.top + r.height / 2) / H) * v.altezza;
    const s = ((lato / H) * v.altezza) / 2.2;
    if (p.passaggio && !riduci) {
      const t = Math.min(1, (performance.now() - p.passaggio.t0) / 1100);
      const e = 1 - Math.pow(1 - t, 3);
      p.perno.position.set(p.passaggio.da.x + (x - p.passaggio.da.x) * e, p.passaggio.da.y + (y - p.passaggio.da.y) * e, 0);
      p.perno.scale.setScalar(Math.max(0.0001, p.passaggio.scala + (s - p.passaggio.scala) * e));
      if (t >= 1) p.passaggio = null;
      return;
    }
    p.perno.position.set(x, y, 0);
    p.perno.scale.setScalar(Math.max(0.0001, s));
  }

  creaPresenza(spec, finestra) {
    const uni = {
      uSciogli: { value: 0 }, uCentro: { value: new T.Vector3() }, uScala: { value: 1 },
      uBordo: { value: new T.Color(1.0, 0.42, 0.26) }, uCrescita: { value: 1 }
    };
    const modello = costruisci(spec);
    const materiali = [];
    let polipi = null;
    modello.traverse((o) => {
      if (o.isPoints && o.userData.polipi) { o.material = materialePolipi(o.material, uni); materiali.push(o.material); polipi = o.material; return; }
      if (!o.isMesh) return;
      const crescita = !!o.userData.crescita;
      o.material = materialeVivo(o.material, uni, crescita);
      materiali.push(o.material);
    });
    const perno = new T.Group();
    const rotatore = new T.Group();
    rotatore.add(modello);
    perno.add(rotatore);
    const ombra = this.creaOmbra(modello, spec.senzaOmbra);
    if (ombra) perno.add(ombra);
    this.scena.add(perno);
    const p = {
      spec, chiave: JSON.stringify(spec), finestra, perno, rotatore, modello, ombra, uni, materiali,
      giro: { vx: 0, inclinazione: 0, trascina: false, auto: 0.0022 }, riempimento: spec.riempimento || 0.82, polipi
    };
    rotatore.rotation.y = 0.5;
    this.presenze.push(p);
    this.inquadra(p);
    return p;
  }

  creaOmbra(modello, senza) {
    if (senza) return null;
    if (!this.texOmbra) {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d");
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(40,20,16,0.55)"); g.addColorStop(0.5, "rgba(40,20,16,0.18)"); g.addColorStop(1, "rgba(40,20,16,0)");
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      this.texOmbra = new T.CanvasTexture(c);
    }
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: this.texOmbra, transparent: true, depthWrite: false, opacity: 0.6 }));
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = -1;
    m.userData.ombra = true;
    const h = modello.userData.altezza || 2, w = modello.userData.larghezza || 2;
    m.position.y = -h / 2 - 0.12;
    m.scale.set(w * 1.25, w * 0.6, 1);
    return m;
  }

  rimuovi(p) {
    this.scena.remove(p.perno);
    libera(p.modello);
    p.materiali.forEach((m) => m.dispose());
    if (p.ombra) { p.ombra.geometry.dispose(); p.ombra.material.dispose(); }
    this.presenze = this.presenze.filter((q) => q !== p);
  }

  /* Punti sulla superficie del gioiello, nello spazio del rotatore */
  campiona(p, N) {
    p.perno.updateMatrixWorld(true);
    const inv = p.rotatore.matrixWorld.clone().invert();
    const parti = [];
    let totale = 0;
    p.rotatore.traverse((o) => {
      if (!o.isMesh || o.userData.ombra) return;
      const rel = inv.clone().multiply(o.matrixWorld);
      const area = areaGeometria(o.geometry, rel);
      if (area > 0) { parti.push({ o, rel, area }); totale += area; }
    });
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    let k = 0;
    parti.forEach((q, i) => {
      const n = i === parti.length - 1 ? N - k : Math.min(N - k, Math.round((N * q.area) / totale));
      if (n <= 0) return;
      const s = new MeshSurfaceSampler(q.o);
      // corallo non ancora cresciuto del tutto: la polvere nasce solo dalla parte visibile
      const ac = q.o.geometry.attributes.aCrescita;
      const livello = p.uni.uCrescita.value;
      if (ac && q.o.userData.crescita && livello < 0.999) {
        const pesi = new Float32Array(ac.count);
        let somma = 0;
        for (let v = 0; v < ac.count; v++) { pesi[v] = ac.getX(v) <= livello ? 1 : 0; somma += pesi[v]; }
        if (somma > 3) { q.o.geometry.setAttribute("aPeso", new T.BufferAttribute(pesi, 1)); s.setWeightAttribute("aPeso"); }
      }
      s.build();
      const c = colorePolvere(q.o.material);
      for (let j = 0; j < n; j++) {
        s.sample(tmpV);
        tmpV.applyMatrix4(q.rel);
        pos[k * 3] = tmpV.x; pos[k * 3 + 1] = tmpV.y; pos[k * 3 + 2] = tmpV.z;
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
        k++;
      }
      if (q.o.geometry.attributes.aPeso) q.o.geometry.deleteAttribute("aPeso");
    });
    for (; k < N; k++) { pos[k * 3] = 0; pos[k * 3 + 1] = 0; pos[k * 3 + 2] = 0; col[k * 3] = 1; col[k * 3 + 1] = 0.5; col[k * 3 + 2] = 0.4; }
    return { pos, col };
  }

  /* Mostra un gioiello in una finestra. Con trasformazione se ce n'è già uno. */
  mostra(spec, finestra, opz) {
    const o = opz || {};
    if (!spec || !finestra) { this.nascondi(o); return; }
    const chiave = JSON.stringify(spec);
    if (this.attuale && this.attuale.chiave === chiave) {
      const p = this.attuale;
      if (p.finestra !== finestra) {
        // stesso gioiello, nuova finestra: scivola morbidamente fino al nuovo posto
        p.passaggio = { da: p.perno.position.clone(), scala: p.perno.scale.x, t0: performance.now() };
        p.finestra = finestra;
      }
      return;
    }
    if (this.inTransizione) { this.inAttesa = [spec, finestra, o]; return; }
    const vecchia = this.attuale;
    let nuova;
    try { nuova = this.creaPresenza(spec, finestra); } catch (e) { console.error(e); return; }
    this.attuale = nuova;
    if (o.crescita != null) nuova.uni.uCrescita.value = o.crescita;
    const animata = o.trasforma !== false && vecchia && gsap && !riduci && vecchia.perno.visible;
    if (o.cresci && gsap && !riduci) {
      nuova.uni.uCrescita.value = 0.12;
      gsap.to(nuova.uni.uCrescita, { value: 1, duration: 3.6, delay: animata ? 1.2 : 0.15 + (o.ritardo || 0), ease: "power2.out" });
    }
    if (!animata) {
      if (vecchia) this.rimuovi(vecchia);
      if (gsap && !riduci && o.entrata !== false) {
        nuova.uni.uSciogli.value = 1;
        gsap.to(nuova.uni.uSciogli, { value: 0, duration: 1.4, delay: o.ritardo || 0, ease: "power2.out" });
      }
      return;
    }
    this.trasforma(vecchia, nuova, o);
  }

  /* Il gioiello attuale si dissolve e non ne arriva un altro */
  nascondi(o) {
    o = o || {};
    if (this.inTransizione) { this.inAttesa = [null, null, o]; return; }
    const v = this.attuale;
    if (!v) return;
    this.attuale = null;
    if (!gsap || riduci || o.subito) { this.rimuovi(v); return; }
    if (v.ombra) gsap.to(v.ombra.material, { opacity: 0, duration: 0.4 });
    gsap.to(v.uni.uSciogli, {
      value: 1, duration: o.veloce ? 0.55 : 0.85, ease: "power2.in",
      onComplete: () => { if (this.presenze.indexOf(v) >= 0 && v !== this.attuale) this.rimuovi(v); }
    });
  }

  /* Ferma tutto all'istante: nessun gioiello principale, nessuna trasformazione */
  azzera() {
    if (this.timeline) { this.timeline.kill(); this.timeline = null; }
    if (this.polvere) { this.scena.remove(this.polvere.punti); this.polvere.punti.geometry.dispose(); this.polvere.punti.material.dispose(); this.polvere = null; }
    this.presenze.filter((p) => !p.galleria).forEach((p) => this.rimuovi(p));
    this.attuale = null;
    this.inTransizione = false;
    this.inAttesa = null;
  }

  /* Galleria: un gioiello per ogni finestra, creato quando serve */
  galleriaAssicura(finestra, spec) {
    let p = this.galleriaMappa.get(finestra);
    if (p) return p;
    try { p = this.creaPresenza(spec, finestra); } catch (e) { console.error(e); return null; }
    p.galleria = true;
    p.riempimento = 0.8;
    p.apparsa = false;
    p.uni.uSciogli.value = 1;
    p.giro.auto = 0.003;
    p.rotatore.rotation.y = Math.random() * Math.PI * 2;
    this.galleriaMappa.set(finestra, p);
    this.inquadra(p);
    return p;
  }
  spingi(finestra) {
    const p = this.galleriaMappa.get(finestra);
    if (p && !riduci) p.giro.vx = 0.085;
  }
  mostraGalleria(si) { this.galleriaVisibile = !!si; }

  trasforma(vecchia, nuova, o) {
    this.inTransizione = true;
    nuova.uni.uSciogli.value = 1;
    const N = this.mobile ? 2600 : 5200;
    let polvere = null;
    try {
      const A = this.campiona(vecchia, N);
      const B = this.campiona(nuova, N);
      vecchia.rotatore.updateMatrixWorld(true);
      const inizio = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        tmpV.set(A.pos[i * 3], A.pos[i * 3 + 1], A.pos[i * 3 + 2]).applyMatrix4(vecchia.rotatore.matrixWorld);
        inizio[i * 3] = tmpV.x; inizio[i * 3 + 1] = tmpV.y; inizio[i * 3 + 2] = tmpV.z;
      }
      // mescola le destinazioni per un volo più naturale
      const caso = new Float32Array(N);
      for (let i = 0; i < N; i++) caso[i] = Math.random();
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(new Float32Array(N * 3), 3));
      g.setAttribute("aInizio", new T.BufferAttribute(inizio, 3));
      g.setAttribute("aFine", new T.BufferAttribute(B.pos, 3));
      g.setAttribute("aColA", new T.BufferAttribute(A.col, 3));
      g.setAttribute("aColB", new T.BufferAttribute(B.col, 3));
      g.setAttribute("aCaso", new T.BufferAttribute(caso, 1));
      vecchia.rotatore.getWorldPosition(tmpV);
      this.uPolvere = {
        uT: { value: 0 }, uMatFine: { value: new T.Matrix4() }, uCentroA: { value: tmpV.clone() },
        uScalaA: { value: vecchia.perno.scale.x * 2.2 }, uScalaB: { value: nuova.perno.scale.x * 2.2 },
        uDimensione: { value: 30 * this.renderer.getPixelRatio() * (window.innerHeight / 900) },
        uTono: { value: this.tono }
      };
      const m = new T.ShaderMaterial({ vertexShader: VERT_POLVERE, fragmentShader: FRAG_POLVERE, uniforms: this.uPolvere, transparent: true, depthWrite: false });
      polvere = new T.Points(g, m);
      polvere.frustumCulled = false;
      polvere.renderOrder = 5;
      this.polvere = { punti: polvere, nuova };
      this.scena.add(polvere);
    } catch (e) {
      console.error(e);
      polvere = null;
    }
    const fine = () => {
      if (polvere) { this.scena.remove(polvere); polvere.geometry.dispose(); polvere.material.dispose(); }
      this.polvere = null;
      this.timeline = null;
      if (this.presenze.indexOf(vecchia) >= 0) this.rimuovi(vecchia);
      nuova.uni.uSciogli.value = 0;
      this.inTransizione = false;
      if (this.inAttesa) { const a = this.inAttesa; this.inAttesa = null; this.mostra(a[0], a[1], a[2]); }
    };
    const tl = gsap.timeline({ onComplete: fine });
    tl.to(vecchia.uni.uSciogli, { value: 1, duration: 0.75, ease: "power2.in" }, 0);
    if (vecchia.ombra) tl.to(vecchia.ombra.material, { opacity: 0, duration: 0.5 }, 0);
    if (polvere) tl.to(this.uPolvere.uT, { value: 1, duration: 2.2, ease: "power1.inOut" }, 0.05);
    tl.to(nuova.uni.uSciogli, { value: 0, duration: 0.95, ease: "power2.out" }, polvere ? 1.3 : 0.4);
    if (nuova.ombra) tl.fromTo(nuova.ombra.material, { opacity: 0 }, { opacity: 0.6, duration: 0.8 }, 1.4);
    if (o && o.veloce) tl.timeScale(1.6);
    else if (o && o.ritmo) tl.timeScale(o.ritmo);
    this.timeline = tl;
  }

  /* La finestra attuale cambia (per esempio una sezione diversa) senza cambiare gioiello */
  sposta(finestra) { if (this.attuale) this.attuale.finestra = finestra; }

  crescita(v) { if (this.attuale) this.attuale.uni.uCrescita.value = v; }

  /* Trascinamento: ruota il gioiello attuale */
  abilitaTrascinamento(el) {
    let x0 = 0, y0 = 0, id = null;
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !this.attuale) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY;
      this.attuale.giro.trascina = true;
      try { el.setPointerCapture(id); } catch (err) { /* niente */ }
      el.classList.add("trascina");
    });
    el.addEventListener("pointermove", (e) => {
      const p = this.attuale;
      if (!p || !p.giro.trascina || e.pointerId !== id) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = e.clientX; y0 = e.clientY;
      p.giro.vx = dx * 0.008;
      p.rotatore.rotation.y += p.giro.vx;
      p.giro.inclinazione = T.MathUtils.clamp(p.giro.inclinazione + dy * 0.004, -0.6, 0.6);
    });
    const fine = (e) => {
      if (e.pointerId !== id) return;
      if (this.attuale) this.attuale.giro.trascina = false;
      id = null;
      el.classList.remove("trascina");
    };
    el.addEventListener("pointerup", fine);
    el.addEventListener("pointercancel", fine);
  }

  ciclo(ora) {
    requestAnimationFrame(this.ciclo);
    const dt = Math.min(0.05, (ora - this.ultimo) / 1000);
    this.ultimo = ora;
    if (!this.visibile || this.perso) return;
    this.tempo += dt;
    this.parallasse.lerp(this.parallasseObiettivo, 0.04);
    this.uNeve.uTempo.value = this.tempo;
    this.uNeve.uParallasse.value.copy(this.parallasse);
    this.camera.position.x = this.parallasse.x * 0.25;
    this.camera.position.y = 0.9 + this.parallasse.y * 0.15;
    this.camera.lookAt(0, 0, 0);
    for (let i = 0; i < this.presenze.length; i++) {
      const p = this.presenze[i];
      this.inquadra(p);
      const g = p.giro;
      if (!g.trascina) {
        g.vx *= 0.94;
        p.rotatore.rotation.y += g.vx + (riduci ? 0 : g.auto * dt * 60);
        g.inclinazione *= 0.97;
      }
      p.rotatore.rotation.x = g.inclinazione;
      if (!riduci) p.rotatore.position.y = Math.sin(this.tempo * 0.9 + i) * 0.03;
      p.perno.updateMatrixWorld(true);
      p.rotatore.getWorldPosition(p.uni.uCentro.value);
      p.uni.uScala.value = p.perno.scale.x * 2.2;
      if (p.polipi) p.polipi.opacity = 0.95 * (1 - Math.min(1, p.uni.uSciogli.value * 3));
    }
    if (this.polvere) this.uPolvere.uMatFine.value.copy(this.polvere.nuova.rotatore.matrixWorld);
    this.renderer.render(this.scena, this.camera);
  }

  /* Foto del gioiello attuale, centrata, su sfondo trasparente (per il PDF) */
  istantanea(larghezza, altezza) {
    const p = this.attuale;
    if (!p) return null;
    const r = this.renderer, tela = r.domElement;
    const w = Math.min(larghezza, tela.width), h = Math.min(altezza, tela.height);
    const cam = this.camera.clone();
    cam.aspect = w / h; cam.fov = 24; cam.updateProjectionMatrix();
    const centro = new T.Vector3();
    p.rotatore.getWorldPosition(centro);
    const raggio = 1.35 * p.perno.scale.x;
    const dist = (raggio / Math.tan(T.MathUtils.degToRad(cam.fov / 2))) * 1.05;
    cam.position.copy(centro).add(new T.Vector3(0, dist * 0.11, dist));
    cam.lookAt(centro);
    const posa = { rx: p.rotatore.rotation.x, ry: p.rotatore.rotation.y, py: p.rotatore.position.y, s: p.uni.uSciogli.value };
    p.rotatore.rotation.set(0, 0.45, 0); p.rotatore.position.y = 0; p.uni.uSciogli.value = 0;
    this.neve.visible = false;
    const altri = this.presenze.filter((q) => q !== p && q.perno.visible);
    altri.forEach((q) => { q.perno.visible = false; });
    const dpr = r.getPixelRatio();
    r.setScissorTest(true);
    r.setViewport(0, 0, w / dpr, h / dpr); r.setScissor(0, 0, w / dpr, h / dpr);
    r.clear();
    r.render(this.scena, cam);
    const out = document.createElement("canvas");
    out.width = w; out.height = h;
    out.getContext("2d").drawImage(tela, 0, tela.height - h, w, h, 0, 0, w, h);
    r.setScissorTest(false);
    r.setViewport(0, 0, tela.width / dpr, tela.height / dpr);
    p.rotatore.rotation.set(posa.rx, posa.ry, 0); p.rotatore.position.y = posa.py; p.uni.uSciogli.value = posa.s;
    this.neve.visible = true;
    altri.forEach((q) => { q.perno.visible = true; });
    r.render(this.scena, this.camera);
    return out;
  }
}
