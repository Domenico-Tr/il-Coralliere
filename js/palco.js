/* ==========================================================================
   Il Coralliere — il palcoscenico 3D
   Un'unica scena three.js dietro a tutte le stanze: mostra un gioiello alla
   volta, lo fa ruotare, lo sostituisce con un'animazione e ne scatta foto.
   ========================================================================== */
import * as T from "../assets/vendor/three.min.js";
import { costruisci, libera } from "./gioielli3d.js";

const gsap = window.gsap;
const riduci = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function supportaWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) { return false; }
}

export class Palco {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = T.SRGBColorSpace;

    this.scena = new T.Scene();
    const pmrem = new T.PMREMGenerator(this.renderer);
    this.scena.environment = pmrem.fromScene(new T.RoomEnvironment(), 0.035).texture;
    pmrem.dispose();

    this.camera = new T.PerspectiveCamera(26, 1, 0.1, 60);
    this.camera.position.set(0, 0.9, 9);
    this.camera.lookAt(0, 0, 0);

    const luce = new T.DirectionalLight(0xffffff, 1.6);
    luce.position.set(3, 6, 5);
    this.scena.add(luce);
    const controluce = new T.DirectionalLight(0xffd6c6, 1.1);
    controluce.position.set(-5, 2, -4);
    this.scena.add(controluce);
    this.scena.add(new T.HemisphereLight(0xffffff, 0x8a6a60, 0.35));

    // supporto (posizione nello schermo) > rotatore (trascinamento) > oggetto
    this.supporto = new T.Group();
    this.rotatore = new T.Group();
    this.supporto.add(this.rotatore);
    this.scena.add(this.supporto);

    this.ombra = this.creaOmbra();
    this.supporto.add(this.ombra);

    this.oggetto = null;
    this.chiave = "";
    this.layoutCorrente = { x: 0.5, y: 0.5, h: 0.5 };
    this.giro = { vel: 0.0022, trascina: false, vx: 0, vy: 0, inclinazione: 0, attivo: true };
    this.tempo = 0;
    this.visibile = true;
    this.tonoScuro = false;

    this.perso = false;
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.perso = true; if (this.suPerdita) this.suPerdita(); });
    this.ridimensiona = this.ridimensiona.bind(this);
    window.addEventListener("resize", this.ridimensiona);
    this.ridimensiona();
    this.ultimo = performance.now();
    this.ciclo = this.ciclo.bind(this);
    requestAnimationFrame(this.ciclo);
    document.addEventListener("visibilitychange", () => { this.visibile = !document.hidden; });
  }

  creaOmbra() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(40,20,16,0.55)");
    g.addColorStop(0.5, "rgba(40,20,16,0.18)");
    g.addColorStop(1, "rgba(40,20,16,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(c);
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.6 }));
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = -1;
    return m;
  }

  ridimensiona() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.applicaLayout(this.layoutCorrente, 0);
  }

  /* Dimensioni visibili alla distanza dell'oggetto */
  vista() {
    const d = this.camera.position.length();
    const altezza = 2 * d * Math.tan(T.MathUtils.degToRad(this.camera.fov / 2));
    return { altezza, larghezza: altezza * this.camera.aspect };
  }

  /* x, y: posizione sullo schermo (0-1); h: altezza dell'oggetto rispetto allo schermo */
  applicaLayout(l, durata) {
    this.layoutCorrente = Object.assign({}, this.layoutCorrente, l);
    const v = this.vista();
    const L = this.layoutCorrente;
    const pos = { x: (L.x - 0.5) * v.larghezza, y: (0.5 - L.y) * v.altezza };
    const scala = (L.h * v.altezza) / 2.2;
    if (gsap && durata && !riduci) {
      gsap.to(this.supporto.position, { x: pos.x, y: pos.y, duration: durata, ease: "power3.inOut" });
      gsap.to(this.supporto.scale, { x: scala, y: scala, z: scala, duration: durata, ease: "power3.inOut" });
    } else {
      this.supporto.position.set(pos.x, pos.y, 0);
      this.supporto.scale.setScalar(scala);
    }
  }

  posizionaOmbra() {
    if (!this.oggetto) { this.ombra.visible = false; return; }
    const h = this.oggetto.userData.altezza || 2;
    const w = this.oggetto.userData.larghezza || 2;
    this.ombra.visible = !this.oggetto.userData.senzaOmbra;
    this.ombra.position.y = -h / 2 - 0.12;
    this.ombra.scale.set(w * 1.25, w * 0.6, 1);
  }

  /* Mostra un gioiello. modo: "subito" oppure "entra" (comparsa morbida) */
  mostra(spec, modo) {
    const chiave = JSON.stringify(spec);
    if (chiave === this.chiave && this.oggetto) return Promise.resolve();
    this.chiave = chiave;
    const gen = (this.gen = (this.gen || 0) + 1);
    let nuovo;
    try { nuovo = costruisci(spec); } catch (e) { console.error(e); return Promise.resolve(); }
    if (spec.senzaOmbra) nuovo.userData.senzaOmbra = true;
    if (gen !== this.gen) { libera(nuovo); return Promise.resolve(); }
    this.rotatore.children.slice().forEach((c) => {
      this.rotatore.remove(c);
      if (gsap) gsap.killTweensOf(c.scale);
      libera(c);
    });
    this.oggetto = nuovo;
    this.rotatore.add(nuovo);
    this.rotatore.rotation.set(0, 0.5, 0);
    this.giro.inclinazione = 0;
    this.giro.vx = 0;
    this.posizionaOmbra();
    if (modo === "entra" && gsap && !riduci) {
      nuovo.scale.setScalar(0.92);
      return new Promise((fatto) => gsap.to(nuovo.scale, { x: 1, y: 1, z: 1, duration: 0.8, ease: "power3.out", onComplete: fatto }));
    }
    return Promise.resolve();
  }

  /* Inquadra il gioiello dentro un elemento della pagina (la "finestra") */
  inquadra(el, durata) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const W = window.innerWidth, H = window.innerHeight;
    const lato = Math.min(r.height, r.width * 1.05);
    this.applicaLayout({ x: (r.left + r.width / 2) / W, y: (r.top + r.height / 2) / H, h: (lato * 0.8) / H }, durata || 0);
  }

  crescita(v) {
    if (this.oggetto && this.oggetto.userData.crescita) this.oggetto.userData.crescita(v);
  }
  haCrescita() { return !!(this.oggetto && this.oggetto.userData.crescita); }

  /* Trascinamento con inerzia */
  abilitaTrascinamento(el) {
    let x0 = 0, y0 = 0, id = null;
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY;
      this.giro.trascina = true;
      el.setPointerCapture(id);
      document.body.classList.add("trascina");
    });
    el.addEventListener("pointermove", (e) => {
      if (!this.giro.trascina || e.pointerId !== id) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = e.clientX; y0 = e.clientY;
      this.giro.vx = dx * 0.008;
      this.giro.vy = dy * 0.004;
      this.rotatore.rotation.y += this.giro.vx;
      this.giro.inclinazione = T.MathUtils.clamp(this.giro.inclinazione + this.giro.vy, -0.6, 0.6);
    });
    const fine = (e) => {
      if (e.pointerId !== id) return;
      this.giro.trascina = false;
      id = null;
      document.body.classList.remove("trascina");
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
    if (!this.giro.trascina) {
      this.giro.vx *= 0.94;
      const auto = this.giro.attivo && !riduci ? this.giro.vel : 0;
      this.rotatore.rotation.y += this.giro.vx + auto * dt * 60;
      this.giro.inclinazione *= 0.97;
    }
    this.rotatore.rotation.x = this.giro.inclinazione;
    if (!riduci) this.rotatore.position.y = Math.sin(this.tempo * 0.9) * 0.035;
    this.renderer.render(this.scena, this.camera);
  }

  /* Foto del gioiello attuale, centrata, su sfondo trasparente */
  istantanea(larghezza, altezza) {
    if (!this.oggetto) return null;
    const r = this.renderer;
    const tela = r.domElement;
    const w = Math.min(larghezza, tela.width), h = Math.min(altezza, tela.height);
    const cam = this.camera.clone();
    cam.aspect = w / h;
    cam.fov = 24;
    cam.updateProjectionMatrix();
    const centro = new T.Vector3();
    this.rotatore.getWorldPosition(centro);
    const raggio = 1.35 * this.supporto.scale.x;
    const dist = raggio / Math.tan(T.MathUtils.degToRad(cam.fov / 2)) * 1.05;
    cam.position.copy(centro).add(new T.Vector3(0, dist * 0.11, dist));
    cam.lookAt(centro);
    const dpr = r.getPixelRatio();
    const posa = { rx: this.rotatore.rotation.x, ry: this.rotatore.rotation.y, py: this.rotatore.position.y };
    this.rotatore.rotation.set(0, 0.45, 0);
    this.rotatore.position.y = 0;
    if (this.oggetto) this.oggetto.scale.setScalar(1);
    r.setScissorTest(true);
    r.setViewport(0, 0, w / dpr, h / dpr);
    r.setScissor(0, 0, w / dpr, h / dpr);
    r.setClearColor(0x000000, 0);
    r.clear();
    r.render(this.scena, cam);
    const out = document.createElement("canvas");
    out.width = w; out.height = h;
    out.getContext("2d").drawImage(tela, 0, tela.height - h, w, h, 0, 0, w, h);
    r.setScissorTest(false);
    r.setViewport(0, 0, tela.width / dpr, tela.height / dpr);
    this.rotatore.rotation.set(posa.rx, posa.ry, 0);
    this.rotatore.position.y = posa.py;
    r.render(this.scena, this.camera);
    return out;
  }
}
