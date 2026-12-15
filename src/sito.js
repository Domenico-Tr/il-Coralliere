/* ==========================================================================
   Il Coralliere — regia della pagina
   Scorrimento morbido, sfondo che cambia colore, titoli che si svelano,
   vetrina con categorie e gioielli 3D che si trasformano l'uno nell'altro,
   menu a tutto schermo, configuratore "Su misura".
   Questo file viene impacchettato in js/sito.js (vedi README).
   ========================================================================== */
import { Scena, supportaWebGL } from "./scena.js";
import { avviaMisura } from "./misura.js";

const D = window.CORALLIERE_DATA;
const C = window.CORALLIERE_CONFIG;
const gsap = window.gsap;
const ST = window.ScrollTrigger;
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const riduci = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const attesa = (ms) => new Promise((ok) => setTimeout(ok, riduci ? 0 : ms));
const html = document.documentElement;

if (gsap && ST) gsap.registerPlugin(ST);

/* ---------------------------------------------------------------------
   Dati
   --------------------------------------------------------------------- */
const CATEGORIE = D.categorie.map((c) => c.id);
const nomeCategoria = (id) => (D.categorie.find((c) => c.id === id) || {}).nome || "";
const pezziDi = (cat) => D.gioielli.filter((g) => g.categoria === cat);
const nomeMateriale = (id) => (D.materiali.find((m) => m.id === id) || {}).nome || id;
const NOMI_METALLO = { "oro-giallo": "oro giallo", "oro-rosa": "oro rosa", "oro-bianco": "oro bianco", "argento": "argento" };
function descriviMateriali(g) {
  const parti = g.materiali.filter((m) => m !== "oro" && m !== "argento").map((m) => nomeMateriale(m).toLowerCase());
  parti.push(NOMI_METALLO[g.arte && g.arte.metallo] || "oro");
  const t = parti.join(", ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
const vetrina = { cat: CATEGORIE[0], indice: 0 };
const pezzoCorrente = () => pezziDi(vetrina.cat)[vetrina.indice];

/* ---------------------------------------------------------------------
   Scorrimento morbido
   --------------------------------------------------------------------- */
let lenis = null;
try {
  if (!riduci && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.2, smoothWheel: true });
    if (gsap) {
      if (ST) lenis.on("scroll", ST.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
} catch (e) { console.warn("Scorrimento morbido non disponibile", e); lenis = null; }

function scorriA(destinazione, durata) {
  const el = typeof destinazione === "string" ? $(destinazione) : destinazione;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0, duration: durata || 1.6 });
  else el.scrollIntoView({ behavior: riduci ? "auto" : "smooth", block: "start" });
}
function bloccaScorrimento(si) {
  if (lenis) { if (si) lenis.stop(); else lenis.start(); }
  html.style.overflow = si ? "hidden" : "";
}

document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.hasAttribute("data-informativa")) return;
  const id = a.getAttribute("href");
  if (id.length < 2) return;
  const el = document.getElementById(id.slice(1));
  if (!el) return;
  e.preventDefault();
  if (!$("#menu").hidden) chiudiMenu(() => scorriA(el));
  else scorriA(el);
});

/* ---------------------------------------------------------------------
   Scena 3D (o illustrazioni, se il 3D non è disponibile)
   --------------------------------------------------------------------- */
class ScenaRipiego {
  constructor() { this.attuale = null; this.inTransizione = false; }
  mostra(spec, finestra) {
    if (!finestra) return;
    const chiave = JSON.stringify(spec);
    if (this.attuale && this.attuale.chiave === chiave && this.attuale.finestra === finestra) return;
    let box = $(".finestra-ripiego", finestra);
    if (!box) { box = document.createElement("div"); box.className = "finestra-ripiego"; finestra.appendChild(box); }
    const s = spec.tipo === "corallo" ? { tipo: "fase", n: 1 } : spec;
    box.style.opacity = "0";
    setTimeout(() => { box.innerHTML = window.CoralArt.render(s, { seme: "ripiego" }); box.style.opacity = "1"; }, riduci ? 0 : 200);
    this.attuale = { chiave, finestra };
  }
  crescita() {}
  impostaTono() {}
  abilitaTrascinamento() {}
  istantanea() { return null; }
}

const tela = $("#scena");
let scena = null;
try { if (supportaWebGL()) scena = new Scena(tela); } catch (e) { console.warn("3D non disponibile, uso le illustrazioni", e); scena = null; }
if (!scena) { tela.hidden = true; scena = new ScenaRipiego(); }
else {
  scena.suPerdita = () => {
    tela.hidden = true;
    scena = new ScenaRipiego();
    stazioneAttuale = null;
    aggiornaStazione();
  };
}
$$("[data-ruota]").forEach((el) => scena.abilitaTrascinamento(el));

/* Le "stazioni": le finestre della pagina in cui appare un gioiello */
const corallo1 = { tipo: "corallo", seme: 7, livelli: 5, tronchi: 3, spessore: 0.062, dimensione: 2.2, senzaOmbra: true, riempimento: 0.98 };
const corallo2 = { tipo: "corallo", seme: 19, livelli: 5, tronchi: 1, lunghezza: 0.72, spessore: 0.06, dimensione: 2.2, senzaOmbra: true, riempimento: 0.98 };
const cornetto = D.gioielli.find((g) => g.arte.stile === "cornetto") || D.gioielli[0];
let misura = null;
const stazioni = [
  { id: "inizio", finestra: $('[data-finestra="inizio"]'), spec: () => corallo1 },
  { id: "vetrina", finestra: $('[data-finestra="vetrina"]'), spec: () => pezzoCorrente().arte },
  { id: "misura", finestra: $('[data-finestra="misura"]'), spec: () => misura.spec() },
  { id: "bottega", finestra: $('[data-finestra="bottega"]'), spec: () => corallo2 },
  { id: "contatti", finestra: $('[data-finestra="contatti"]'), spec: () => Object.assign({}, cornetto.arte, { senzaCatena: true, dimensione: 1.9 }) }
];
let stazioneAttuale = null;

/* Il corallo della bottega cresce mentre si legge la storia */
function crescitaBottega() {
  if (riduci) return 1;
  const r = $("#bottega").getBoundingClientRect();
  const H = window.innerHeight;
  const t = Math.max(0, Math.min(1, (H * 0.85 - r.top) / Math.max(1, r.height * 0.75)));
  return 0.1 + 0.9 * (1 - Math.pow(1 - t, 2));
}
const opzioniStazione = (s) => (s.id === "bottega" ? { crescita: crescitaBottega() } : undefined);

function punteggio(s) {
  const r = s.finestra.getBoundingClientRect();
  const H = window.innerHeight;
  const visibile = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0));
  if (visibile <= 0 || r.height < 2) return -1;
  const frazione = visibile / Math.min(r.height, H);
  const centro = Math.abs((r.top + r.bottom) / 2 - H / 2) / H;
  return frazione - centro * 0.6;
}
function aggiornaStazione(forza) {
  let migliore = null, punti = -1;
  stazioni.forEach((s) => { const p = punteggio(s); if (p > punti) { punti = p; migliore = s; } });
  if (!migliore) return;
  if (stazioneAttuale && migliore !== stazioneAttuale && !forza) {
    const attuali = punteggio(stazioneAttuale);
    if (attuali > -1 && punti < attuali + 0.12) return;
  }
  if (migliore !== stazioneAttuale || forza) {
    stazioneAttuale = migliore;
    scena.mostra(migliore.spec(), migliore.finestra, opzioniStazione(migliore));
  }
}

/* ---------------------------------------------------------------------
   Sfondo e barra: colori che sfumano mentre scorri
   --------------------------------------------------------------------- */
const sezioni = $$("main > section[data-tono]");
const strato = $("#fondale-pelle");
const barra = $("#barra");
function suScorrimento() {
  const H = window.innerHeight;
  const banda = [H * 0.3, H * 0.7];
  let peso = 0, pelle = 0;
  sezioni.forEach((s) => {
    const r = s.getBoundingClientRect();
    const v = Math.max(0, Math.min(r.bottom, banda[1]) - Math.max(r.top, banda[0]));
    if (v <= 0) return;
    peso += v;
    if (s.dataset.tono === "pelle") pelle += v;
  });
  const t = peso ? pelle / peso : 0;
  strato.style.opacity = t.toFixed(3);
  if (scena.impostaTono) scena.impostaTono(t);
  // la barra prende il tono della sezione che ha sotto
  const y = window.scrollY || document.documentElement.scrollTop;
  const linea = barra.offsetHeight + 2;
  const sotto = sezioni.find((s) => { const r = s.getBoundingClientRect(); return r.top <= linea && r.bottom > linea; });
  barra.dataset.tono = sotto ? sotto.dataset.tono : "notte";
  barra.classList.toggle("solida", y > 30);
  $$(".barra-nav a").forEach((a) => {
    const s = $(a.getAttribute("href"));
    if (!s) return;
    const r = s.getBoundingClientRect();
    a.classList.toggle("attiva", r.top <= H * 0.5 && r.bottom > H * 0.5);
  });
  aggiornaStazione();
  if (stazioneAttuale && stazioneAttuale.id === "bottega" && scena.attuale && scena.attuale.spec === corallo2 && scena.attuale.uni) {
    scena.attuale.uni.uCrescita.value = crescitaBottega();
  }
}
let inAttesaScroll = false;
function pianificaScorrimento() {
  if (inAttesaScroll) return;
  inAttesaScroll = true;
  requestAnimationFrame(() => { inAttesaScroll = false; suScorrimento(); });
}
if (lenis) lenis.on("scroll", pianificaScorrimento);
window.addEventListener("scroll", pianificaScorrimento, { passive: true });
window.addEventListener("resize", pianificaScorrimento);

/* ---------------------------------------------------------------------
   Testi che si svelano
   --------------------------------------------------------------------- */
function maschere(el, perLettera) {
  const testo = el.textContent.trim();
  el.setAttribute("aria-label", testo);
  const parole = testo.split(/\s+/);
  el.innerHTML = parole.map((w) => perLettera
    ? `<span class="maschera" aria-hidden="true">${Array.from(w).map((ch) => `<span>${esc(ch)}</span>`).join("")}</span>`
    : `<span class="maschera" aria-hidden="true"><span>${esc(w)}</span></span>`).join(" ");
  return $$(".maschera > span", el);
}
function preparaRivelazioni() {
  if (!gsap || riduci) return;
  $$("[data-rivela]").forEach((el) => {
    const parti = maschere(el, false);
    gsap.set(parti, { yPercent: 115 });
    const via = () => gsap.to(parti, { yPercent: 0, duration: 1.25, stagger: 0.08, ease: "power4.out" });
    if (ST) ST.create({ trigger: el, start: "top 88%", once: true, onEnter: via });
    else via();
  });
  const m = $("#manifesto-testo");
  if (m && ST) {
    m.innerHTML = m.textContent.trim().split(/\s+/).map((w) => `<span class="parola">${esc(w)}</span>`).join(" ");
    const parole = $$(".parola", m);
    ST.create({
      trigger: m, start: "top 80%", end: "bottom 40%", scrub: true,
      onUpdate: (st) => {
        const n = st.progress * parole.length;
        parole.forEach((w, i) => { w.style.opacity = Math.max(0.16, Math.min(1, n - i + 0.6)).toFixed(2); });
      }
    });
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((voci) => voci.forEach((v) => {
      if (v.isIntersecting) { v.target.classList.add("visto"); io.unobserve(v.target); }
    }), { threshold: 0.15 });
    $$("[data-appare]").filter((el) => !el.closest("#inizio")).forEach((el) => io.observe(el));
  } else $$("[data-appare]").forEach((el) => el.classList.add("visto"));
}

function introduzione() {
  const lettere = $$("[data-lettere]").map((el) => maschere(el, true)).flat();
  const appare = $$("#inizio [data-appare]");
  if (!gsap || riduci) { appare.forEach((el) => el.classList.add("visto")); return; }
  gsap.fromTo(lettere, { yPercent: 120, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 1.4, stagger: 0.045, ease: "power4.out", delay: 0.15 });
  appare.forEach((el, i) => { el.style.transitionDelay = 0.7 + i * 0.12 + "s"; el.classList.add("visto"); });
  gsap.from(".barra > *", { opacity: 0, y: -16, duration: 1, stagger: 0.08, delay: 0.5, ease: "power3.out", clearProps: "opacity,transform" });
}

/* ---------------------------------------------------------------------
   Vetrina
   --------------------------------------------------------------------- */
function disegnaCategorie() {
  $("#lista-categorie").innerHTML = D.categorie.map((c) =>
    `<li><button class="categoria" type="button" data-categoria="${c.id}" aria-current="${c.id === vetrina.cat}">${esc(c.nome)}<sup>${pezziDi(c.id).length}</sup></button></li>`).join("");
}
function disegnaPezzi() {
  $("#lista-pezzi").innerHTML = pezziDi(vetrina.cat).map((g, i) =>
    `<li><button type="button" data-pezzo="${i}" aria-current="${i === vetrina.indice}">${esc(g.nome)}</button></li>`).join("");
}
function scriviInfo() {
  const g = pezzoCorrente();
  const lista = pezziDi(vetrina.cat);
  $("#vetrina-categoria").textContent = nomeCategoria(vetrina.cat);
  $("#vetrina-posizione").textContent = `${vetrina.indice + 1} di ${lista.length}`;
  $("#vetrina-nome").textContent = g.nome;
  $("#vetrina-materiali").textContent = descriviMateriali(g) + (g.pezzoUnico ? ". Pezzo unico" : "");
  $("#vetrina-descrizione").textContent = g.descrizione;
  $$("#lista-categorie .categoria").forEach((b) => b.setAttribute("aria-current", b.dataset.categoria === vetrina.cat));
  $$("#lista-pezzi button").forEach((b, i) => {
    b.setAttribute("aria-current", i === vetrina.indice);
    if (i === vetrina.indice) {
      const l = b.closest(".lista-pezzi");
      const sx = b.offsetLeft - l.offsetLeft, dx = sx + b.offsetWidth;
      if (sx < l.scrollLeft) l.scrollLeft = sx; else if (dx > l.scrollLeft + l.clientWidth) l.scrollLeft = dx - l.clientWidth;
    }
  });
  if (!$("#dettagli").hidden) riempiDettagli();
}
let turnoInfo = 0;
function cambiaInfo() {
  const turno = ++turnoInfo;
  const testi = $("#vetrina-testi");
  if (!gsap || riduci) { scriviInfo(); return; }
  gsap.to(testi, {
    opacity: 0, y: -18, duration: 0.3, ease: "power2.in",
    onComplete: () => {
      if (turno !== turnoInfo) return;
      scriviInfo();
      const nome = $("#vetrina-nome");
      const lettere = maschere(nome, true);
      gsap.set(testi, { opacity: 1, y: 0 });
      gsap.fromTo(lettere, { yPercent: 115 }, { yPercent: 0, duration: 1, stagger: 0.03, ease: "power4.out" });
      gsap.fromTo([".vetrina-etichetta", "#vetrina-materiali", "#vetrina-descrizione"], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.07, delay: 0.15, ease: "power3.out" });
    }
  });
}
function aggiornaGioielloVetrina() {
  if (stazioneAttuale && stazioneAttuale.id === "vetrina") scena.mostra(pezzoCorrente().arte, stazioneAttuale.finestra);
}
function selezionaCategoria(cat) {
  if (CATEGORIE.indexOf(cat) < 0) return;
  if (cat === vetrina.cat) return;
  vetrina.cat = cat;
  vetrina.indice = 0;
  disegnaPezzi();
  if (gsap && !riduci) gsap.fromTo("#lista-pezzi li", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, delay: 0.25, ease: "power3.out" });
  cambiaInfo();
  aggiornaGioielloVetrina();
}
function selezionaPezzo(i) {
  const n = pezziDi(vetrina.cat).length;
  const k = ((i % n) + n) % n;
  if (k === vetrina.indice) return;
  vetrina.indice = k;
  cambiaInfo();
  aggiornaGioielloVetrina();
}
$("#lista-categorie").addEventListener("click", (e) => { const b = e.target.closest("[data-categoria]"); if (b) selezionaCategoria(b.dataset.categoria); });
$("#lista-pezzi").addEventListener("click", (e) => { const b = e.target.closest("[data-pezzo]"); if (b) selezionaPezzo(+b.dataset.pezzo); });
$("#pezzo-prec").addEventListener("click", () => selezionaPezzo(vetrina.indice - 1));
$("#pezzo-succ").addEventListener("click", () => selezionaPezzo(vetrina.indice + 1));
document.addEventListener("keydown", (e) => {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  if (!$("#menu").hidden || !$("#dettagli").hidden || !$("#informativa").hidden) return;
  if (e.target.closest("input, textarea, select")) return;
  const nellaVetrina = e.target.closest && e.target.closest("#collezioni");
  if (!nellaVetrina && (!stazioneAttuale || stazioneAttuale.id !== "vetrina")) return;
  if (e.target.closest(".vetrina-categorie")) return;
  e.preventDefault();
  selezionaPezzo(vetrina.indice + (e.key === "ArrowRight" ? 1 : -1));
});

/* Dettagli */
const dettagli = $("#dettagli"), velatura = $("#velatura");
let origineDettagli = null;
function riempiDettagli() {
  const g = pezzoCorrente();
  $("#dettagli-cat").textContent = nomeCategoria(g.categoria) + (g.pezzoUnico ? ", pezzo unico" : "");
  $("#dettagli-nome").textContent = g.nome;
  $("#dettagli-descrizione").textContent = g.descrizione;
  $("#dettagli-lista").innerHTML = (g.dettagli || []).map((d) => `<li>${esc(d)}</li>`).join("");
  $("#dettagli-prezzo").textContent = g.prezzo || "Prezzo su richiesta";
  $("#dettagli-mail").href = `mailto:${C.contatti.email}?subject=${encodeURIComponent("Informazioni su " + g.nome)}&body=${encodeURIComponent("Buongiorno, vorrei avere informazioni sul gioiello \"" + g.nome + "\" (" + nomeCategoria(g.categoria) + ").\n\n")}`;
  const foto = Array.isArray(g.foto) ? g.foto : (g.foto ? [g.foto] : []);
  $("#dettagli-foto").innerHTML = foto.map((f) => `<img src="${esc(f)}" alt="${esc(g.nome)}" loading="lazy">`).join("");
}
function apriDettagli() {
  origineDettagli = document.activeElement;
  riempiDettagli();
  dettagli.scrollTop = 0;
  dettagli.classList.add("fuori"); velatura.classList.add("fuori");
  dettagli.hidden = false; velatura.hidden = false;
  void dettagli.offsetWidth;
  dettagli.classList.remove("fuori"); velatura.classList.remove("fuori");
  bloccaScorrimento(true);
  $("#dettagli-chiudi").focus({ preventScroll: true });
}
function chiudiDettagli(subito) {
  if (dettagli.hidden) return;
  const fine = () => {
    dettagli.hidden = true; velatura.hidden = true;
    bloccaScorrimento(false);
    if (!subito && origineDettagli && document.contains(origineDettagli)) origineDettagli.focus({ preventScroll: true });
  };
  if (subito || riduci) return fine();
  dettagli.classList.add("fuori"); velatura.classList.add("fuori");
  setTimeout(fine, 550);
}
$("#apri-dettagli").addEventListener("click", apriDettagli);
$("#dettagli-chiudi").addEventListener("click", () => chiudiDettagli());
velatura.addEventListener("click", () => chiudiDettagli());
function personalizza() {
  const g = pezzoCorrente();
  misura.precompila(g);
  chiudiDettagli(true);
  scorriA("#su-misura", 1.8);
}
$("#personalizza").addEventListener("click", personalizza);
$("#dettagli-personalizza").addEventListener("click", personalizza);

function intrappolaFocus(e, contenitore, extra) {
  if (e.key !== "Tab") return;
  const f = $$("a[href], button:not([disabled]), input, select, textarea", contenitore).filter((el) => el.offsetParent !== null).concat(extra || []);
  if (!f.length) return;
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
}
dettagli.addEventListener("keydown", (e) => intrappolaFocus(e, dettagli));

/* ---------------------------------------------------------------------
   Menu a tutto schermo
   --------------------------------------------------------------------- */
const menu = $("#menu"), tastoMenu = $("#tasto-menu");
let menuInMovimento = false;
$("#menu-categorie").innerHTML = D.categorie.map((c) =>
  `<li><a href="#collezioni" data-categoria="${c.id}">${esc(c.nome)}<sup>${pezziDi(c.id).length}</sup></a></li>`).join("");
$("#menu-piede").innerHTML = `<a href="mailto:${esc(C.contatti.email)}">${esc(C.contatti.email)}</a><a href="tel:${esc(C.contatti.telefono.replace(/[^\d+]/g, ""))}">${esc(C.contatti.telefono)}</a>`;

function apriMenu() {
  if (menuInMovimento || !menu.hidden) return;
  if (!dettagli.hidden) chiudiDettagli(true);
  menu.hidden = false;
  document.body.classList.add("menu-aperto");
  tastoMenu.setAttribute("aria-expanded", "true");
  $(".tasto-menu-testo", tastoMenu).textContent = "Chiudi";
  bloccaScorrimento(true);
  $$("#menu-categorie a").forEach((a) => a.classList.toggle("corrente", a.dataset.categoria === vetrina.cat));
  if (gsap && !riduci) {
    menuInMovimento = true;
    const r = tastoMenu.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const R = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy));
    gsap.fromTo(".menu-sipario", { clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${R + 40}px at ${cx}px ${cy}px)`, duration: 0.9, ease: "power4.inOut", onComplete: () => { menuInMovimento = false; } });
    gsap.fromTo("#menu-categorie a", { yPercent: 80, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.05, delay: 0.3, ease: "power4.out", clearProps: "transform,opacity" });
    gsap.fromTo([".menu-gruppo", ".menu-altro li", ".menu-piede"], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.04, delay: 0.5, ease: "power3.out", clearProps: "transform,opacity" });
  }
  const primo = $("#menu-categorie a");
  if (primo) primo.focus({ preventScroll: true });
}
function chiudiMenu(poi) {
  if (menu.hidden) { if (poi) poi(); return; }
  const fine = () => {
    menu.hidden = true;
    menuInMovimento = false;
    document.body.classList.remove("menu-aperto");
    tastoMenu.setAttribute("aria-expanded", "false");
    $(".tasto-menu-testo", tastoMenu).textContent = "Menu";
    bloccaScorrimento(false);
    gsap && gsap.set(".menu-sipario", { clearProps: "clipPath" });
    if (poi) poi(); else tastoMenu.focus({ preventScroll: true });
  };
  if (!gsap || riduci) return fine();
  menuInMovimento = true;
  const r = tastoMenu.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  gsap.to(".menu-contenuto > *", { opacity: 0, duration: 0.25 });
  gsap.to(".menu-sipario", { clipPath: `circle(0px at ${cx}px ${cy}px)`, duration: 0.7, ease: "power4.inOut", onComplete: () => { gsap.set(".menu-contenuto > *", { clearProps: "opacity" }); fine(); } });
}
tastoMenu.addEventListener("click", () => (menu.hidden ? apriMenu() : chiudiMenu()));
$("#menu-categorie").addEventListener("click", (e) => {
  const a = e.target.closest("[data-categoria]");
  if (!a) return;
  e.preventDefault();
  e.stopPropagation();
  const cat = a.dataset.categoria;
  chiudiMenu(() => {
    scorriA("#collezioni", 1.6);
    setTimeout(() => selezionaCategoria(cat), riduci ? 0 : 500);
  });
});
menu.addEventListener("keydown", (e) => intrappolaFocus(e, menu, [tastoMenu]));
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("#informativa").hidden) return chiudiInformativa();
  if (!dettagli.hidden) return chiudiDettagli();
  if (!menu.hidden) return chiudiMenu();
});

/* ---------------------------------------------------------------------
   Bottega, contatti, informativa
   --------------------------------------------------------------------- */
(function bottega() {
  const S = D.storia;
  $("#chi-titolo").textContent = S.titolo;
  $("#chi-paragrafi").innerHTML = S.paragrafi.map((p) => `<p data-appare>${esc(p)}</p>`).join("");
  $("#chi-citazione").textContent = S.citazione;
  $("#chi-firma").textContent = S.firma;
  const romani = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
  $("#fasi").innerHTML = D.processo.map((f, i) => `<li data-appare><span class="elenco-numero" aria-hidden="true">${romani[i] || i + 1}</span><div><h4 class="elenco-titolo"><span class="visivamente-nascosto">Fase ${i + 1}: </span>${esc(f.titolo)}</h4><p class="elenco-testo">${esc(f.testo)}</p></div></li>`).join("");
  $("#tappe").innerHTML = D.cronologia.map((t) => `<li data-appare><span class="elenco-numero">${esc(t.anno)}</span><div><h4 class="elenco-titolo">${esc(t.titolo)}</h4><p class="elenco-testo">${esc(t.testo)}</p></div></li>`).join("");
})();

(function contatti() {
  const c = C.contatti;
  const em = $("#recapito-email"); em.textContent = c.email; em.href = "mailto:" + c.email;
  const tel = $("#recapito-telefono"); tel.innerHTML = esc(c.telefono).replace(/^\+/, '<span class="segno-piu">+</span>'); tel.href = "tel:" + c.telefono.replace(/[^\d+]/g, "");
  $("#recapito-whatsapp").href = "https://wa.me/" + String(c.whatsapp).replace(/\D/g, "");
  $("#recapito-indirizzo").textContent = c.indirizzo;
  $("#recapito-mappa").href = c.mappa;
  $("#recapito-orari").innerHTML = c.orari.map((o) => `<li>${esc(o)}</li>`).join("");
  $("#anno").textContent = new Date().getFullYear();
  $("#partita-iva").textContent = c.partitaIva || "";
  $$("[data-email-contatti]").forEach((a) => { a.textContent = c.email; a.href = "mailto:" + c.email; });
  $$("[data-tempo-risposta]").forEach((s) => { s.textContent = C.tempoRisposta; });
  const ICONE = {
    instagram: '<path d="M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3Zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM12 2.2c-2.7 0-3 0-4 .1-1 0-1.8.2-2.4.5a4.8 4.8 0 0 0-1.8 1.1A4.8 4.8 0 0 0 2.7 5.6c-.3.6-.4 1.3-.5 2.4L2.2 12l.1 4c0 1 .2 1.8.5 2.4.2.7.6 1.2 1.1 1.8.5.5 1.1.9 1.8 1.1.6.3 1.3.4 2.4.5h8c1 0 1.8-.2 2.4-.5a4.9 4.9 0 0 0 2.9-2.9c.3-.6.4-1.3.5-2.4l.1-4-.1-4c0-1-.2-1.8-.5-2.4a4.8 4.8 0 0 0-1.1-1.8A4.8 4.8 0 0 0 18.4 2.7c-.6-.3-1.3-.4-2.4-.5H12Zm0 1.8h3.9c1 0 1.5.2 1.8.3.5.2.8.4 1.1.7.3.3.6.7.7 1.1.1.3.3.8.3 1.8l.1 4.1-.1 3.9c0 1-.2 1.5-.3 1.8a3 3 0 0 1-1.8 1.8c-.3.1-.8.3-1.8.3H8.1c-1 0-1.5-.2-1.8-.3-.5-.2-.8-.4-1.1-.7a3 3 0 0 1-.7-1.1c-.1-.3-.3-.8-.3-1.8L4 12l.1-3.9c0-1 .2-1.5.3-1.8.2-.5.4-.8.7-1.1.3-.3.7-.6 1.1-.7.3-.1.8-.3 1.8-.3H12Z"/>',
    facebook: '<path d="M13.5 21.8v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.3H7.6v3.1h2.7v8h3.2Z"/>',
    tiktok: '<path d="M16.6 2.5h-3.3v13.2a2.9 2.9 0 1 1-2-2.8V9.5a6.2 6.2 0 1 0 5.3 6.2V9a7.6 7.6 0 0 0 4.4 1.4V7.1a4.4 4.4 0 0 1-4.4-4.6Z"/>',
    pinterest: '<path d="M12 2.2a9.8 9.8 0 0 0-3.6 18.9c-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.4 1.8-2.4.8 0 1.2.6 1.2 1.4 0 .9-.5 2.1-.8 3.3-.2 1 .5 1.8 1.5 1.8 1.8 0 3.1-1.9 3.1-4.6 0-2.4-1.7-4.1-4.2-4.1-2.9 0-4.5 2.1-4.5 4.4 0 .9.3 1.8.8 2.3l.1.4-.3 1.2c0 .2-.2.3-.4.2-1.3-.6-2.1-2.5-2.1-4 0-3.2 2.4-6.2 6.8-6.2 3.6 0 6.4 2.6 6.4 6 0 3.6-2.2 6.4-5.4 6.4-1 0-2-.5-2.3-1.2l-.6 2.4c-.2.9-.9 2-1.3 2.7A9.8 9.8 0 1 0 12 2.2Z"/>'
  };
  $("#social").innerHTML = (C.social || []).map((s) =>
    `<li><a href="${esc(s.url)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONE[s.icona] || ""}</svg>${esc(s.nome)}</a></li>`).join("");
})();

const informativa = $("#informativa");
let origineInformativa = null;
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-informativa]")) return;
  e.preventDefault();
  origineInformativa = document.activeElement;
  informativa.hidden = false;
  bloccaScorrimento(true);
  $("#informativa-chiudi").focus();
});
function chiudiInformativa() {
  informativa.hidden = true;
  if (dettagli.hidden && menu.hidden) bloccaScorrimento(false);
  if (origineInformativa) origineInformativa.focus();
}
$("#informativa-chiudi").addEventListener("click", chiudiInformativa);
informativa.addEventListener("click", (e) => { if (e.target === informativa) chiudiInformativa(); });

/* ---------------------------------------------------------------------
   Configuratore su misura
   --------------------------------------------------------------------- */
const finestraMisura = $('[data-finestra="misura"]');
const attendiTrasformazione = async () => { for (let i = 0; i < 40 && scena.inTransizione; i++) await new Promise((r) => setTimeout(r, 100)); };
misura = avviaMisura({
  esc,
  attiva: () => !!stazioneAttuale && stazioneAttuale.id === "misura",
  aggiorna: (spec) => { if (stazioneAttuale && stazioneAttuale.id === "misura") scena.mostra(spec, finestraMisura); },
  palco: {
    mostra: async (spec) => {
      await attendiTrasformazione();
      scena.mostra(spec, finestraMisura, { trasforma: false, entrata: false });
      await attendiTrasformazione();
    },
    istantanea: (w, h) => scena.istantanea(w, h)
  }
});

/* ---------------------------------------------------------------------
   Avvio
   --------------------------------------------------------------------- */
disegnaCategorie();
disegnaPezzi();
scriviInfo();
preparaRivelazioni();

(async function avvio() {
  const t0 = performance.now();
  try {
    stazioneAttuale = stazioni[0];
    scena.mostra(corallo1, stazioni[0].finestra, { trasforma: false, entrata: false, crescita: riduci ? 1 : 0.02 });
    suScorrimento();
    if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, attesa(2500)]);
  } catch (e) {
    console.error(e);
  }
  await attesa(Math.max(0, 1300 - (performance.now() - t0)));
  html.classList.add("caricato");
  introduzione();
  if (scena.attuale && scena.attuale.uni && gsap && !riduci) {
    const u = scena.attuale.uni.uCrescita;
    gsap.fromTo(u, { value: 0.02 }, { value: 1, duration: 4.5, delay: 0.3, ease: "power2.out" });
  }
  if (ST) ST.refresh();
  aggiornaStazione(true);
  window.CORALLIERE_PRONTO = true;
  // piccolo aiuto per i controlli automatici: stato della scena (non modifica nulla)
  window.CORALLIERE_STATO = () => ({ treD: !!scena.renderer, transizione: !!scena.inTransizione, presenze: scena.presenze ? scena.presenze.length : 0, polvere: !!scena.polvere, stazione: stazioneAttuale && stazioneAttuale.id });
})();
