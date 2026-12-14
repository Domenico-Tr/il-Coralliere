/* ==========================================================================
   Il Coralliere — gioielli in 3D (three.js)
   Ogni gioiello del catalogo viene costruito a partire dalla sua "ricetta"
   (tipo, stile, pietra, metallo, contorno) definita in data.js.
   ========================================================================== */
import * as T from "../assets/vendor/three.min.js";

/* ---------- Generatore pseudo-casuale con seme ---------- */
export function generatore(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/* ---------- Materiali ---------- */
const COLORI_METALLO = {
  "oro-giallo": 0xF4C870, "oro-rosa": 0xF2B096, "oro-bianco": 0xE6E8EC, "argento": 0xD8DBE0
};
const PIETRE = {
  "corallo": { colore: 0xA0180D, velluto: 0xFF6A4D },
  "corallo-rosa": { colore: 0xDC8A74, velluto: 0xFFD0C0 },
  "zaffiro": { colore: 0x1435A6 },
  "smeraldo": { colore: 0x07804C },
  "diamante": { colore: 0xF4F8FF }
};
const cache = new Map();
function memo(chiave, crea) {
  if (!cache.has(chiave)) cache.set(chiave, crea());
  return cache.get(chiave);
}

export function matMetallo(k) {
  return memo("m-" + k, () => new T.MeshPhysicalMaterial({
    color: COLORI_METALLO[k] || COLORI_METALLO["oro-giallo"],
    metalness: 1, roughness: k === "argento" ? 0.2 : 0.13, envMapIntensity: 1.15
  }));
}
export function matCorallo(k) {
  const p = PIETRE[k] || PIETRE.corallo;
  return memo("c-" + k, () => new T.MeshPhysicalMaterial({
    color: p.colore, roughness: 0.4, metalness: 0,
    clearcoat: 0.85, clearcoatRoughness: 0.07,
    sheen: 0.2, sheenColor: new T.Color(p.velluto), sheenRoughness: 0.5,
    envMapIntensity: 0.62
  }));
}
export function matGemma(k) {
  const p = PIETRE[k] || PIETRE.zaffiro;
  const diamante = k === "diamante";
  return memo("g-" + k, () => new T.MeshPhysicalMaterial({
    color: p.colore, metalness: 0, roughness: 0.02, flatShading: true,
    clearcoat: 1, clearcoatRoughness: 0, specularIntensity: 1,
    ior: diamante ? 2.42 : 1.77, envMapIntensity: diamante ? 3.4 : 1.7,
    emissive: new T.Color(p.colore), emissiveIntensity: diamante ? 0.04 : 0.1,
    iridescence: diamante ? 0.9 : 0.15, iridescenceIOR: 1.5
  }));
}
export function matPietra(k) {
  return k && k.indexOf("corallo") === 0 ? matCorallo(k) : matGemma(k);
}

/* Materiale che "cresce": nasconde i punti oltre la soglia di crescita */
export function materialeCrescita(base) {
  const m = base.clone();
  m.userData.uCrescita = { value: 1 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCrescita = m.userData.uCrescita;
    const conCentro = !base.isPointsMaterial;
    sh.vertexShader = "attribute float aCrescita;\n" + (conCentro ? "attribute vec3 aCentro;\n" : "") + "uniform float uCrescita;\nvarying float vCrescita;\n" +
      sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvCrescita = aCrescita;\n" +
        (conCentro ? "transformed = mix(aCentro, transformed, smoothstep(uCrescita + 0.001, uCrescita - 0.04, aCrescita));" : ""));
    sh.fragmentShader = "uniform float uCrescita;\nvarying float vCrescita;\n" +
      sh.fragmentShader.replace("void main() {", "void main() {\n\tif (vCrescita > uCrescita + 0.002) discard;");
  };
  m.customProgramCacheKey = () => "crescita-" + base.uuid;
  return m;
}

/* ---------- Geometrie di base ---------- */
const V2 = (x, y) => new T.Vector2(x, y);

const geoGemmaTonda = memo("geo-gemma", () => {
  const g = new T.LatheGeometry([V2(0.001, -0.64), V2(0.56, -0.34), V2(1, -0.03), V2(1, 0.04), V2(0.84, 0.17), V2(0.56, 0.3), V2(0, 0.3)], 16, Math.PI / 16);
  g.computeVertexNormals();
  return g;
});
const geoGemmaSmeraldo = memo("geo-smeraldo", () => {
  const g = new T.LatheGeometry([V2(0.001, -0.56), V2(0.42, -0.42), V2(0.74, -0.24), V2(1, -0.03), V2(1, 0.03), V2(0.94, 0.11), V2(0.82, 0.2), V2(0.64, 0.28), V2(0, 0.28)], 8, Math.PI / 8);
  g.computeVertexNormals();
  return g;
});
const geoCabochon = memo("geo-cabochon", () => {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI / 2;
    pts.push(V2(Math.max(0.0001, Math.sin(a)), Math.cos(a) * 0.55));
  }
  pts.push(V2(1, -0.04), V2(0.0001, -0.04));
  return new T.LatheGeometry(pts.reverse(), 48);
});
const geoSfera = memo("geo-sfera", () => new T.SphereGeometry(1, 32, 22));
const geoSferaBassa = memo("geo-sfera-b", () => new T.SphereGeometry(1, 12, 8));
const geoGoccia = memo("geo-goccia", () => {
  const pts = [];
  for (let i = 0; i <= 32; i++) {
    const f = (i / 32) * Math.PI;
    const x = 0.62 * Math.sin(f) * Math.sin(f / 2);
    pts.push(V2(Math.max(0.0001, x), Math.cos(f)));
  }
  return new T.LatheGeometry(pts.reverse(), 40);
});

function gemma(k, taglio) {
  const geo = taglio === "smeraldo" ? geoGemmaSmeraldo : geoGemmaTonda;
  return new T.Mesh(geo, matGemma(k));
}

/* Tubo a raggio variabile lungo una curva, con attributo di crescita */
function tuboVariabile(punti, raggi, radiali, t0, t1) {
  const curva = new T.CatmullRomCurve3(punti, false, "centripetal");
  const seg = Math.max(6, (punti.length - 1) * 6);
  const geo = new T.TubeGeometry(curva, seg, 1, radiali || 10, false);
  const pos = geo.attributes.position;
  const crescita = new Float32Array(pos.count);
  const centri = new Float32Array(pos.count * 3);
  const c = new T.Vector3(), v = new T.Vector3();
  const R = radiali || 10;
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    curva.getPointAt(u, c);
    const f = u * (raggi.length - 1);
    const k = Math.min(raggi.length - 2, Math.floor(f));
    const r = raggi[k] + (raggi[k + 1] - raggi[k]) * (f - k);
    for (let j = 0; j <= R; j++) {
      const idx = i * (R + 1) + j;
      v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
      crescita[idx] = t0 + (t1 - t0) * u;
      centri[idx * 3] = c.x; centri[idx * 3 + 1] = c.y; centri[idx * 3 + 2] = c.z;
    }
  }
  geo.setAttribute("aCrescita", new T.BufferAttribute(crescita, 1));
  geo.setAttribute("aCentro", new T.BufferAttribute(centri, 3));
  return geo;
}
function sferaCrescita(p, r, t) {
  const g = new T.SphereGeometry(r, 12, 10);
  g.translate(p.x, p.y, p.z);
  const n = g.attributes.position.count;
  const a = new Float32Array(n).fill(t);
  const cc = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { cc[i * 3] = p.x; cc[i * 3 + 1] = p.y; cc[i * 3 + 2] = p.z; }
  g.setAttribute("aCrescita", new T.BufferAttribute(a, 1));
  g.setAttribute("aCentro", new T.BufferAttribute(cc, 3));
  return g;
}

/* Ramo di corallo ramificato in 3D */
export function geoRamo(opz) {
  const o = Object.assign({ seme: 1, lunghezza: 0.7, spessore: 0.07, livelli: 4, tronchi: 1, direzione: new T.Vector3(0, 1, 0), apertura: 1, origine: new T.Vector3() }, opz || {});
  const rnd = generatore(o.seme);
  const geos = [], punte = [];
  let maxT = 0;
  const verso = o.direzione.clone().normalize();
  const casuale = () => new T.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5);
  function cresci(orig, dir, L, r, liv, t0) {
    const n = 3 + Math.floor(rnd() * 3);
    const pts = [orig.clone()], rr = [r];
    let p = orig.clone();
    const d = dir.clone();
    for (let i = 0; i < n; i++) {
      d.addScaledVector(casuale(), 0.42).addScaledVector(verso, 0.1).normalize();
      p = p.clone().addScaledVector(d, L / n);
      pts.push(p);
      rr.push(r * (1 - 0.24 * (i + 1) / n));
    }
    const t1 = t0 + L;
    geos.push(tuboVariabile(pts, rr, r > 0.02 ? 12 : 8, t0, t1));
    maxT = Math.max(maxT, t1);
    const rf = rr[rr.length - 1];
    geos.push(sferaCrescita(p, rf, t1));
    if (liv <= 0 || rf < 0.0045) { punte.push({ p: p.clone(), t: t1, r: rf }); return; }
    const figli = rnd() < 0.34 ? 3 : 2;
    for (let f = 0; f < figli; f++) {
      const asse = new T.Vector3().crossVectors(d, casuale()).normalize();
      const ang = (0.32 + rnd() * 0.5) * o.apertura;
      const nd = d.clone().applyAxisAngle(asse, ang);
      cresci(p, nd, L * (0.62 + rnd() * 0.2), rf * 0.96, liv - 1, t1);
    }
  }
  for (let k = 0; k < o.tronchi; k++) {
    const dir = verso.clone();
    if (o.tronchi > 1) dir.applyAxisAngle(new T.Vector3(0, 0, 1), (k - (o.tronchi - 1) / 2) * 0.45).applyAxisAngle(verso, rnd() * 6.28);
    cresci(o.origine.clone().add(new T.Vector3((k - (o.tronchi - 1) / 2) * o.spessore * 1.4, 0, 0)), dir, o.lunghezza * (k === Math.floor(o.tronchi / 2) ? 1 : 0.82), o.spessore * (k === Math.floor(o.tronchi / 2) ? 1 : 0.8), o.livelli, 0);
  }
  const geo = T.mergeGeometries(geos);
  geos.forEach((g) => g.dispose());
  const a = geo.attributes.aCrescita;
  for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) / maxT);
  punte.forEach((q) => { q.t /= maxT; });
  return { geo, punte };
}

/* ---------- Componenti ---------- */
function castone(met, rx, rz, alto) {
  const m = new T.Mesh(memo("geo-castone", () => new T.CylinderGeometry(1.08, 0.94, 1, 64, 1)), met);
  m.scale.set(rx, alto || 0.16, rz);
  return m;
}
function griffe(met, rx, rz, y, n) {
  const g = new T.Group();
  const geo = memo("geo-griffa", () => new T.CylinderGeometry(0.022, 0.03, 1, 10));
  const N = n || 4;
  const k = Math.max(rx, rz);
  const L = k * 0.62, sp = k / 0.36;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + Math.PI / N;
    const m = new T.Mesh(geo, met);
    m.scale.set(sp, L, sp);
    m.position.set(Math.cos(a) * rx * 1.02, y * k / 0.36, Math.sin(a) * rz * 1.02);
    g.add(m);
    const s = new T.Mesh(geoSferaBassa, met);
    s.scale.setScalar(0.03 * sp);
    s.position.set(Math.cos(a) * rx * 0.97, y * k / 0.36 + L / 2, Math.sin(a) * rz * 0.97);
    g.add(s);
  }
  return g;
}
/* Pietra principale (con castone o griffe), con il tavolo rivolto verso +y */
function pietraIncastonata(spec, met, rx, rz) {
  const g = new T.Group();
  const k = spec.pietra || "corallo";
  const corallo = k.indexOf("corallo") === 0;
  const taglio = corallo ? "cabochon" : (spec.taglio === "cabochon" ? "cabochon" : spec.taglio || "ovale");
  if (taglio === "cabochon") {
    const c = castone(met, rx, rz, 0.14);
    c.position.y = 0.02;
    g.add(c);
    const s = new T.Mesh(geoCabochon, matPietra(k));
    s.scale.set(rx, rx * 0.95, rz);
    s.position.y = 0.09;
    g.add(s);
  } else {
    const sm = taglio === "smeraldo";
    const sx = sm ? rx * 1.12 : (taglio === "tondo" ? (rx + rz) / 2 : rx);
    const sz = sm ? rz * 0.95 : (taglio === "tondo" ? (rx + rz) / 2 : rz);
    const s = gemma(k, sm ? "smeraldo" : "tondo");
    s.scale.set(sx, (sx + sz) / 2, sz);
    s.position.y = 0.16 * Math.max(sx, sz) / 0.36;
    g.add(s);
    const base = new T.Mesh(memo("geo-cestello", () => new T.CylinderGeometry(0.8, 0.35, 1, 32, 1, true)), met);
    base.scale.set(sx, 0.2 * Math.max(sx, sz) / 0.36, sz);
    base.position.y = 0.0;
    g.add(base);
    g.add(griffe(met, sx, sz, 0.12, sm ? 4 : 6));
  }
  return g;
}
function contornoPietre(tipo, met, rx, rz, y) {
  const g = new T.Group();
  const k = tipo === "corallo" ? "corallo" : tipo === "zaffiri" ? "zaffiro" : tipo === "smeraldi" ? "smeraldo" : "diamante";
  const N = 22;
  const anello = new T.Mesh(memo("geo-toro-c", () => new T.TorusGeometry(1, 0.06, 12, 96)), met);
  anello.rotation.x = Math.PI / 2;
  anello.scale.set(rx + 0.07, rz + 0.07, 0.9);
  anello.position.y = y - 0.02;
  g.add(anello);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const x = Math.cos(a) * (rx + 0.07), z = Math.sin(a) * (rz + 0.07);
    let m;
    if (k === "corallo") { m = new T.Mesh(geoSfera, matCorallo("corallo")); m.scale.setScalar(0.045); }
    else { m = gemma(k, "tondo"); m.scale.setScalar(0.048); }
    m.position.set(x, y + 0.03, z);
    g.add(m);
  }
  return g;
}
function catena(curva, met, raggio) {
  return new T.Mesh(new T.TubeGeometry(curva, 220, raggio || 0.011, 8, true), met);
}

/* ---------- Composizioni ---------- */
function anello(spec) {
  const g = new T.Group();
  const met = matMetallo(spec.metallo);
  const fascia = new T.Mesh(memo("geo-fascia", () => new T.TorusGeometry(1, 0.075, 28, 180)), met);
  fascia.scale.set(1, 1, 2.3);
  g.add(fascia);
  // spalle che salgono verso la pietra
  const spalla = memo("geo-spalla", () => new T.CylinderGeometry(0.06, 0.1, 0.34, 20));
  [-1, 1].forEach((s) => {
    const m = new T.Mesh(spalla, met);
    m.position.set(s * 0.16, 1.1, 0);
    m.rotation.z = s * 0.7;
    m.scale.set(1, 1, 1.5);
    g.add(m);
  });
  const rx = 0.42, rz = 0.34;
  const corona = new T.Group();
  corona.position.y = 1.2;
  if (spec.contorno) corona.add(contornoPietre(spec.contorno, met, rx, rz, 0.1));
  corona.add(pietraIncastonata(spec, met, rx, rz));
  g.add(corona);
  g.rotation.x = 0.62;
  return g;
}

function anelloDiPerle(a, b, h, rMin, rMax, mat, pend) {
  const g = new T.Group();
  const N = 1600, pts = [];
  for (let i = 0; i <= N; i++) {
    const th = Math.PI + (i / N) * Math.PI * 2;
    const fronte = (1 + Math.cos(th)) / 2;
    pts.push(new T.Vector3(a * Math.sin(th), -h * Math.pow(fronte, pend || 1.6), b * Math.cos(th)));
  }
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const tot = L[L.length - 1];
  const raggio = (d) => { const th = Math.PI + (d / tot) * Math.PI * 2; return rMin + (rMax - rMin) * Math.pow((1 + Math.cos(th)) / 2, 1.4); };
  let d = tot * 0.04, j = 0;
  const fine = tot * 0.96;
  while (d < fine) {
    while (j < L.length - 2 && L[j + 1] < d) j++;
    const f = (d - L[j]) / Math.max(1e-6, L[j + 1] - L[j]);
    const p = pts[j].clone().lerp(pts[j + 1], f);
    const r = raggio(d);
    const m = new T.Mesh(geoSfera, mat);
    m.scale.setScalar(r);
    m.position.copy(p);
    g.add(m);
    d += r + raggio(d + r * 2) + 0.004;
  }
  return g;
}

function collana(spec) {
  const g = new T.Group();
  const met = matMetallo(spec.metallo);
  const k = spec.pietra || "corallo";
  const stile = spec.stile || "boule";
  if (stile === "pendente") {
    const pts = [];
    for (let i = 0; i < 120; i++) {
      const th = (i / 120) * Math.PI * 2;
      const fronte = (1 + Math.cos(th)) / 2;
      pts.push(new T.Vector3(1.0 * Math.sin(th) * (1 - 0.35 * Math.pow(fronte, 4)), -1.35 * Math.pow(fronte, 2.2), 0.75 * Math.cos(th)));
    }
    g.add(catena(new T.CatmullRomCurve3(pts, true), met, 0.012));
    const ciondolo = new T.Group();
    ciondolo.position.set(0, -1.38, 0.75);
    const gancio = new T.Mesh(memo("geo-gancio", () => new T.TorusGeometry(0.05, 0.014, 10, 32)), met);
    gancio.position.y = -0.04;
    ciondolo.add(gancio);
    const p = new T.Group();
    if (spec.contorno) p.add(contornoPietre(spec.contorno, met, 0.26, 0.21, 0.06));
    p.add(pietraIncastonata(Object.assign({}, spec, { taglio: spec.taglio || "ovale" }), met, 0.26, 0.21));
    p.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    p.position.set(0, -0.36, 0.02);
    ciondolo.add(p);
    g.add(ciondolo);
    return g;
  }
  const mat = matPietra(k);
  const fili = stile === "fili" ? [[0.82, 0.62, 1.15, 0.032, 0.06], [0.92, 0.7, 1.35, 0.034, 0.068], [1.02, 0.78, 1.55, 0.036, 0.076]] : [[1.0, 0.78, 1.6, 0.035, 0.11]];
  fili.forEach((f) => g.add(anelloDiPerle(f[0], f[1], f[2], f[3], f[4], mat)));
  // chiusura sul retro
  const chiusura = new T.Mesh(memo("geo-chiusura", () => new T.CylinderGeometry(0.05, 0.05, 0.16, 24)), met);
  chiusura.rotation.z = Math.PI / 2;
  chiusura.position.set(0, 0, -0.78);
  g.add(chiusura);
  return g;
}

function orecchino(spec, met) {
  const g = new T.Group();
  const k = spec.pietra || "corallo";
  const stile = spec.stile || "goccia";
  const gancio = new T.CatmullRomCurve3([
    new T.Vector3(0, 0.02, 0), new T.Vector3(0, 0.2, 0), new T.Vector3(0.01, 0.34, 0.03),
    new T.Vector3(0, 0.44, -0.05), new T.Vector3(-0.01, 0.42, -0.14), new T.Vector3(-0.01, 0.28, -0.2)
  ]);
  g.add(new T.Mesh(new T.TubeGeometry(gancio, 40, 0.012, 8, false), met));
  const testa = new T.Group();
  const castoncino = new T.Mesh(geoSfera, met);
  castoncino.scale.setScalar(0.075);
  testa.add(castoncino);
  if (k.indexOf("corallo") === 0) {
    const b = new T.Mesh(geoSfera, matCorallo(k));
    b.scale.setScalar(0.062);
    b.position.z = 0.03;
    testa.add(b);
  } else {
    const d = gemma(k === "zaffiro" ? "diamante" : k, "tondo");
    d.scale.setScalar(0.06);
    d.rotation.x = Math.PI / 2;
    d.position.z = 0.05;
    testa.add(d);
  }
  testa.position.y = -0.04;
  g.add(testa);
  const anellino = new T.Mesh(memo("geo-anellino", () => new T.TorusGeometry(0.035, 0.01, 8, 24)), met);
  anellino.position.y = -0.14;
  g.add(anellino);
  if (stile === "goccia") {
    const goccia = new T.Mesh(geoGoccia, matPietra(k));
    goccia.scale.set(0.36, 0.36, 0.36);
    goccia.position.y = -0.5;
    g.add(goccia);
    const cappuccio = new T.Mesh(memo("geo-capp", () => new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.6)), met);
    cappuccio.scale.set(0.07, 0.06, 0.07);
    cappuccio.position.y = -0.2;
    g.add(cappuccio);
  } else if (stile === "rametto") {
    const r = geoRamo({ seme: 11, lunghezza: 0.32, spessore: 0.028, livelli: 3, direzione: new T.Vector3(0, -1, 0), origine: new T.Vector3(0, -0.17, 0) });
    g.add(new T.Mesh(r.geo, matPietra(k)));
  } else {
    const p = new T.Group();
    p.add(pietraIncastonata(Object.assign({}, spec, { taglio: "ovale" }), met, 0.17, 0.13));
    p.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    p.position.y = -0.38;
    g.add(p);
    const d = new T.Group();
    const s = new T.Mesh(geoSfera, met); s.scale.setScalar(0.045); d.add(s);
    const gem = gemma("diamante", "tondo"); gem.scale.setScalar(0.04); gem.rotation.x = Math.PI / 2; gem.position.z = 0.03; d.add(gem);
    d.position.y = -0.62;
    g.add(d);
  }
  return g;
}
function orecchini(spec) {
  const g = new T.Group();
  const met = matMetallo(spec.metallo);
  const a = orecchino(spec, met), b = orecchino(spec, met);
  a.position.x = -0.42; a.rotation.y = 0.35;
  b.position.set(0.42, -0.1, 0); b.rotation.y = -0.35;
  g.add(a, b);
  return g;
}

function bracciale(spec) {
  const g = new T.Group();
  const met = matMetallo(spec.metallo);
  const k = spec.pietra || "corallo";
  if ((spec.stile || "boule") === "rigido") {
    const fascia = new T.Mesh(memo("geo-rigido", () => new T.TorusGeometry(1, 0.07, 28, 200)), met);
    fascia.rotation.x = Math.PI / 2;
    fascia.scale.set(1, 1, 2.4);
    g.add(fascia);
    [-0.5, -0.25, 0, 0.25, 0.5].forEach((a, i) => {
      const p = new T.Group();
      const r = i === 2 ? 0.13 : 0.1;
      p.add(pietraIncastonata(Object.assign({}, spec, { taglio: "ovale" }), met, r, r * 0.8));
      const ang = Math.PI / 2 + a;
      p.position.set(Math.cos(ang) * 1.075, 0, Math.sin(ang) * 1.075);
      p.lookAt(Math.cos(ang) * 3, 0, Math.sin(ang) * 3);
      p.rotateX(Math.PI / 2);
      g.add(p);
    });
    g.rotation.x = 0.45;
    return g;
  }
  const mat = matPietra(k);
  const N = 30;
  for (let i = 1; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const m = new T.Mesh(geoSfera, mat);
    m.scale.setScalar(0.1);
    m.position.set(Math.sin(a), 0, Math.cos(a));
    g.add(m);
  }
  const barile = new T.Mesh(memo("geo-barile", () => new T.CylinderGeometry(0.075, 0.075, 0.2, 28)), met);
  barile.rotation.x = Math.PI / 2;
  barile.position.set(0, 0, 1);
  barile.rotation.z = 0;
  barile.lookAt(1, 0, 1);
  barile.rotateX(Math.PI / 2);
  g.add(barile);
  g.rotation.x = 0.5;
  return g;
}

function catenaCiondolo(met) {
  const pts = [];
  for (let i = 0; i < 120; i++) {
    const th = (i / 120) * Math.PI * 2;
    const fronte = (1 + Math.cos(th)) / 2;
    pts.push(new T.Vector3(0.6 * Math.sin(th) * (1 - 0.4 * Math.pow(fronte, 4)), 0.35 - 0.88 * Math.pow(fronte, 2.2), 0.42 * Math.cos(th)));
  }
  return catena(new T.CatmullRomCurve3(pts, true), met, 0.009);
}

function ciondolo(spec) {
  const g = new T.Group();
  const met = matMetallo(spec.metallo);
  const k = spec.pietra || "corallo";
  const stile = spec.stile || "ramo";
  const attacco = new T.Vector3(0, -0.53, 0.42);
  if (!spec.senzaCatena) g.add(catenaCiondolo(met));
  const gancio = new T.Mesh(memo("geo-gancio", () => new T.TorusGeometry(0.05, 0.014, 10, 32)), met);
  gancio.position.copy(attacco).add(new T.Vector3(0, -0.03, 0));
  g.add(gancio);
  const p = new T.Group();
  p.position.copy(attacco).add(new T.Vector3(0, -0.09, 0.02));
  if (stile === "cornetto") {
    const pts = [new T.Vector3(0, 0, 0), new T.Vector3(0.03, -0.18, 0), new T.Vector3(0.1, -0.4, 0.02), new T.Vector3(0.1, -0.62, 0.03), new T.Vector3(0.02, -0.8, 0.04), new T.Vector3(-0.08, -0.9, 0.04)];
    const raggi = [0.1, 0.095, 0.075, 0.05, 0.025, 0.006];
    const geo = tuboVariabile(pts, raggi, 24, 0, 1);
    p.add(new T.Mesh(geo, matPietra(k)));
    const punta = new T.Mesh(geoSfera, matPietra(k)); punta.scale.setScalar(0.007); punta.position.copy(pts[5]); p.add(punta);
    const cappuccio = new T.Mesh(memo("geo-cappuccio", () => new T.CylinderGeometry(0.108, 0.104, 0.11, 40)), met);
    cappuccio.position.y = 0.01;
    p.add(cappuccio);
  } else if (stile === "stella") {
    const forma = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 0.14 : 0.33;
      if (i === 0) forma.moveTo(Math.cos(a) * r, Math.sin(a) * r); else forma.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    forma.closePath();
    const stella = new T.Mesh(new T.ExtrudeGeometry(forma, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.025, bevelSegments: 5, curveSegments: 1 }), matPietra(k));
    stella.position.set(0, -0.3, 0);
    p.add(stella);
    const bordo = new T.Mesh(new T.ExtrudeGeometry(forma, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.03, bevelSegments: 2, curveSegments: 1 }), met);
    bordo.scale.setScalar(1.07);
    bordo.position.set(0, -0.3, -0.03);
    p.add(bordo);
    const centro = new T.Group();
    centro.add(pietraIncastonata({ pietra: "diamante", taglio: "tondo" }, met, 0.05, 0.05));
    centro.rotation.x = Math.PI / 2;
    centro.position.set(0, -0.3, 0.1);
    p.add(centro);
  } else if (stile === "pietra") {
    const q = new T.Group();
    if (spec.contorno) q.add(contornoPietre(spec.contorno, met, 0.24, 0.19, 0.06));
    q.add(pietraIncastonata(Object.assign({}, spec, { taglio: spec.taglio || "ovale" }), met, 0.24, 0.19));
    q.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    q.position.y = -0.28;
    p.add(q);
  } else {
    const r = geoRamo({ seme: 23, lunghezza: 0.36, spessore: 0.05, livelli: 3, direzione: new T.Vector3(0, -1, 0), apertura: 1.1 });
    p.add(new T.Mesh(r.geo, matPietra(k)));
    const cappuccio = new T.Mesh(memo("geo-capp-r", () => new T.CylinderGeometry(0.06, 0.055, 0.08, 32)), met);
    p.add(cappuccio);
  }
  g.add(p);
  return g;
}

function foglia(met) {
  const f = new T.Shape();
  f.moveTo(0, 0);
  f.quadraticCurveTo(0.16, 0.12, 0, 0.5);
  f.quadraticCurveTo(-0.16, 0.12, 0, 0);
  return new T.Mesh(new T.ExtrudeGeometry(f, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 12 }), met);
}

function spilla(spec) {
  const g = new T.Group();
  const met = matMetallo(spec.metallo);
  const k = spec.pietra || "corallo";
  if ((spec.stile || "ramo") === "fiore") {
    const mat = matPietra(k);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petalo = new T.Mesh(geoSfera, mat);
      petalo.scale.set(0.16, 0.3, 0.07);
      petalo.position.set(Math.cos(a + Math.PI / 2) * 0.3, Math.sin(a + Math.PI / 2) * 0.3, 0);
      petalo.rotation.z = a;
      g.add(petalo);
      const bordo = new T.Mesh(geoSfera, met);
      bordo.scale.set(0.175, 0.315, 0.05);
      bordo.position.copy(petalo.position).add(new T.Vector3(0, 0, -0.03));
      bordo.rotation.z = a;
      g.add(bordo);
    }
    const centro = new T.Group();
    const ck = spec.centro || "smeraldo";
    centro.add(pietraIncastonata({ pietra: ck, taglio: "tondo" }, met, 0.15, 0.15));
    centro.rotation.x = Math.PI / 2;
    centro.position.z = 0.05;
    g.add(centro);
    const stelo = new T.CatmullRomCurve3([new T.Vector3(0, -0.4, -0.02), new T.Vector3(0.02, -0.7, -0.02), new T.Vector3(-0.08, -1.0, -0.02), new T.Vector3(-0.22, -1.25, -0.02)]);
    g.add(new T.Mesh(new T.TubeGeometry(stelo, 40, 0.025, 10, false), met));
    const f1 = foglia(met); f1.position.set(-0.02, -0.82, -0.02); f1.rotation.z = 1.1; g.add(f1);
    const f2 = foglia(met); f2.position.set(0.0, -0.66, -0.02); f2.rotation.z = -0.95; f2.scale.setScalar(0.8); g.add(f2);
    return g;
  }
  const r = geoRamo({ seme: 41, lunghezza: 0.5, spessore: 0.07, livelli: 4, direzione: new T.Vector3(0.45, 1, 0), apertura: 1.05 });
  g.add(new T.Mesh(r.geo, matPietra(k)));
  const f1 = foglia(met); f1.position.set(0, 0.02, 0); f1.rotation.z = 2.3; g.add(f1);
  const f2 = foglia(met); f2.position.set(0, 0.02, 0.02); f2.rotation.z = -2.6; f2.scale.setScalar(0.85); g.add(f2);
  const nodo = new T.Mesh(geoSfera, met); nodo.scale.setScalar(0.075); g.add(nodo);
  const punte = spec.punte || "diamante";
  r.punte.filter((q, i) => i % 3 === 0).slice(0, 7).forEach((q) => {
    const s = new T.Group();
    const b = new T.Mesh(geoSfera, met); b.scale.setScalar(0.035); s.add(b);
    const d = gemma(punte, "tondo"); d.scale.setScalar(0.03); d.rotation.x = Math.PI / 2; d.position.z = 0.02; s.add(d);
    s.position.copy(q.p);
    g.add(s);
  });
  return g;
}

/* Ramo di corallo vivo per la soglia, la bottega e i contatti */
let texPolipo = null;
function texturePolipo() {
  if (texPolipo) return texPolipo;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  x.translate(32, 32);
  x.strokeStyle = "rgba(255,250,244,1)";
  x.lineWidth = 3;
  x.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 26, Math.sin(a) * 26); x.stroke();
  }
  x.fillStyle = "#fff";
  x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill();
  texPolipo = new T.CanvasTexture(c);
  texPolipo.colorSpace = T.SRGBColorSpace;
  return texPolipo;
}
export function coralloVivo(opz) {
  const o = Object.assign({ seme: 7, livelli: 5, lunghezza: 0.62, spessore: 0.075, tronchi: 3 }, opz || {});
  const g = new T.Group();
  const r = geoRamo({ seme: o.seme, lunghezza: o.lunghezza, spessore: o.spessore, livelli: o.livelli, tronchi: o.tronchi, apertura: 0.95 });
  const mat = materialeCrescita(matCorallo("corallo"));
  const mesh = new T.Mesh(r.geo, mat);
  g.add(mesh);
  // polipi bianchi sulle punte
  const n = r.punte.length;
  const pos = new Float32Array(n * 3);
  const cre = new Float32Array(n);
  r.punte.forEach((q, i) => { pos[i * 3] = q.p.x; pos[i * 3 + 1] = q.p.y; pos[i * 3 + 2] = q.p.z; cre[i] = q.t; });
  const pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.BufferAttribute(pos, 3));
  pg.setAttribute("aCrescita", new T.BufferAttribute(cre, 1));
  const pm = new T.PointsMaterial({ map: texturePolipo(), size: 0.07, transparent: true, depthWrite: false, opacity: 0.95, sizeAttenuation: true });
  const pmC = materialeCrescita(pm);
  const punti = new T.Points(pg, pmC);
  g.add(punti);
  g.userData.crescita = (v) => {
    mat.userData.uCrescita.value = v;
    pmC.userData.uCrescita.value = v - 0.04;
  };
  g.userData.crescita(1);
  g.userData.vivo = true;
  return g;
}

/* ---------- API ---------- */
export function costruisci(spec) {
  let g;
  switch (spec.tipo) {
    case "anello": g = anello(spec); break;
    case "collana": g = collana(spec); break;
    case "orecchini": g = orecchini(spec); break;
    case "bracciale": g = bracciale(spec); break;
    case "ciondolo": g = ciondolo(spec); break;
    case "spilla": g = spilla(spec); break;
    case "corallo": g = coralloVivo(spec); break;
    default: g = anello(spec);
  }
  // normalizza: dimensione massima e centro
  const box = new T.Box3().setFromObject(g);
  const dim = new T.Vector3(); box.getSize(dim);
  const centro = new T.Vector3(); box.getCenter(centro);
  const s = (spec.dimensione || 2.2) / Math.max(dim.x, dim.y, dim.z);
  const perno = new T.Group();
  g.position.sub(centro);
  const inner = new T.Group();
  inner.add(g);
  inner.scale.setScalar(s);
  perno.add(inner);
  perno.userData.altezza = dim.y * s;
  perno.userData.larghezza = Math.max(dim.x, dim.z) * s;
  perno.userData.crescita = g.userData.crescita || null;
  return perno;
}

export function libera(oggetto) {
  oggetto.traverse((o) => {
    if (o.geometry && !Array.from(cache.values()).includes(o.geometry)) o.geometry.dispose();
  });
}
