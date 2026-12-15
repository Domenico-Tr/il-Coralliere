/* ==========================================================================
   Il Coralliere — regia della pagina
   Scorrimento morbido, sfondo che cambia colore, titoli che si svelano,
   vetrina con gioielli 3D che si trasformano l'uno nell'altro, galleria,
   menu con anteprima 3D, velo di transizione tra le sezioni, libro con la
   storia interattiva, configuratore "Su misura".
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
const tocco = window.matchMedia("(hover: none)").matches;
const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const attesa = (ms) => new Promise((ok) => setTimeout(ok, riduci ? 0 : ms));
const html = document.documentElement;
const body = document.body;
const animare = !!gsap && !riduci;

if (gsap && ST) gsap.registerPlugin(ST);

/* ---------------------------------------------------------------------
   Dati
   --------------------------------------------------------------------- */
const CATEGORIE = D.categorie.map((c) => c.id);
const nomeCategoria = (id) => (D.categorie.find((c) => c.id === id) || {}).nome || "";
const pezziDi = (cat) => D.gioielli.filter((g) => g.categoria === cat);
const gioiello = (id) => D.gioielli.find((g) => g.id === id) || D.gioielli[0];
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

/* Rami di corallo usati in più punti */
const corallo1 = { tipo: "corallo", seme: 7, livelli: 5, tronchi: 3, spessore: 0.062, dimensione: 2.2, senzaOmbra: true, riempimento: 0.98 };
const corallo2 = { tipo: "corallo", seme: 19, livelli: 5, tronchi: 1, lunghezza: 0.72, spessore: 0.06, dimensione: 2.2, senzaOmbra: true, riempimento: 0.98 };
const corallo3 = { tipo: "corallo", seme: 31, livelli: 5, tronchi: 2, spessore: 0.058, dimensione: 2.2, senzaOmbra: true, riempimento: 0.96 };
const cornetto = Object.assign({}, gioiello("cornetto").arte, { senzaCatena: true, dimensione: 1.9 });

/* ---------------------------------------------------------------------
   Scorrimento morbido e blocco dello scorrimento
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

function scorriA(el, durata) {
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0, duration: durata || 1.6 });
  else el.scrollIntoView({ behavior: riduci ? "auto" : "smooth", block: "start" });
}
/* Salto immediato (usato sotto il velo o con movimento ridotto) */
function saltaAY(y) {
  y = Math.max(0, Math.round(y));
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  window.scrollTo(0, y);
}
const saltaA = (el) => saltaAY(el.getBoundingClientRect().top + window.scrollY);

const blocchi = new Set();
function blocca(motivo, si) {
  if (si) blocchi.add(motivo); else blocchi.delete(motivo);
  const fermo = blocchi.size > 0;
  if (lenis) { if (fermo) lenis.stop(); else lenis.start(); }
  html.style.overflow = fermo ? "hidden" : "";
}

/* ---------------------------------------------------------------------
   Scena 3D (o illustrazioni, se il 3D non è disponibile)
   --------------------------------------------------------------------- */
class ScenaRipiego {
  constructor() { this.attuale = null; this.inTransizione = false; this.presenze = []; }
  disegna(finestra, spec, seme) {
    let box = $(".finestra-ripiego", finestra);
    if (!box) { box = document.createElement("span"); box.className = "finestra-ripiego"; finestra.appendChild(box); }
    const s = spec.tipo === "corallo" ? { tipo: "fase", n: 1 } : spec;
    box.style.opacity = "0";
    setTimeout(() => { box.innerHTML = window.CoralArt.render(s, { seme: seme || "ripiego" }); box.style.opacity = "1"; }, riduci ? 0 : 180);
  }
  mostra(spec, finestra) {
    if (!spec || !finestra) { this.attuale = null; return; }
    const chiave = JSON.stringify(spec);
    if (this.attuale && this.attuale.chiave === chiave && this.attuale.finestra === finestra) return;
    this.disegna(finestra, spec);
    this.attuale = { chiave, finestra };
  }
  galleriaAssicura(finestra, spec) { if (!$(".finestra-ripiego", finestra)) this.disegna(finestra, spec, "galleria"); }
  azzera() { this.attuale = null; }
  spingi() {}
  mostraGalleria() {}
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
    richiestiG.clear(); codaG.length = 0;
    aggiornaGalleria();
    aggiornaStazione(true);
  };
}
$$("[data-ruota]").forEach((el) => scena.abilitaTrascinamento(el));

/* Le "stazioni": i punti della pagina in cui appare il gioiello principale */
let misura = null;
const stazioni = [
  { id: "inizio", finestra: $('[data-finestra="inizio"]'), spec: () => corallo1 },
  { id: "vetrina", finestra: $('[data-finestra="vetrina"]'), spec: () => pezzoCorrente().arte },
  { id: "galleria", finestra: $("#galleria-schermo"), spec: () => null },
  { id: "misura", finestra: $('[data-finestra="misura"]'), spec: () => misura.spec() },
  { id: "storia", finestra: $(".storia-palco"), spec: () => null },
  { id: "contatti", finestra: $('[data-finestra="contatti"]'), spec: () => cornetto }
];
let stazioneAttuale = null;
const sovrapposto = () => !$("#menu").hidden || !$("#racconto").hidden;

function punteggio(s) {
  const r = s.finestra.getBoundingClientRect();
  const H = window.innerHeight;
  const visibile = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0));
  if (visibile <= 0 || r.height < 2) return -1;
  const frazione = visibile / Math.min(r.height, H);
  const centro = Math.abs((r.top + r.bottom) / 2 - H / 2) / H;
  return frazione - centro * 0.6;
}
function aggiornaStazione(forza, opz) {
  if (sovrapposto()) return;
  let migliore = null, punti = -1;
  stazioni.forEach((s) => { const p = punteggio(s); if (p > punti) { punti = p; migliore = s; } });
  if (!migliore) return;
  if (stazioneAttuale && migliore !== stazioneAttuale && !forza) {
    const attuali = punteggio(stazioneAttuale);
    if (attuali > -1 && punti < attuali + 0.12) return;
  }
  if (migliore !== stazioneAttuale || forza) {
    stazioneAttuale = migliore;
    const spec = migliore.spec();
    scena.mostra(spec, spec ? migliore.finestra : null, opz);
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
  const y = window.scrollY || html.scrollTop;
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
  aggiornaGalleria();
  aggiornaStazione();
}
let inAttesaScroll = false;
function pianificaScorrimento() {
  if (inAttesaScroll) return;
  inAttesaScroll = true;
  requestAnimationFrame(() => { inAttesaScroll = false; suScorrimento(); });
}
if (lenis) lenis.on("scroll", pianificaScorrimento);
window.addEventListener("scroll", pianificaScorrimento, { passive: true });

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
  if (!animare) return;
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
/* Dopo un cambio di sezione i titoli si ricompongono */
function ingresso(el) {
  if (!animare || !el) return;
  const parti = $$("[data-rivela] .maschera > span", el);
  if (parti.length) gsap.fromTo(parti, { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.07, ease: "power4.out", overwrite: true });
  if (el.id === "inizio") {
    gsap.fromTo("#titolo-sito .maschera > span", { yPercent: 120, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.04, ease: "power4.out", overwrite: true });
  }
}

function introduzione() {
  const lettere = $$("[data-lettere]").map((el) => maschere(el, true)).flat();
  const appare = $$("#inizio [data-appare]");
  if (!animare) { appare.forEach((el) => el.classList.add("visto")); return; }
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
  $("#vetrina-nome").removeAttribute("aria-label");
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
  if (!dettagli.hidden && dettagliDaVetrina) riempiDettagli(g);
}
let turnoInfo = 0;
function cambiaInfo() {
  const turno = ++turnoInfo;
  const testi = $("#vetrina-testi");
  if (!animare) { scriviInfo(); return; }
  gsap.to(testi, {
    opacity: 0, y: -18, duration: 0.3, ease: "power2.in",
    onComplete: () => {
      if (turno !== turnoInfo) return;
      scriviInfo();
      const lettere = maschere($("#vetrina-nome"), true);
      gsap.set(testi, { opacity: 1, y: 0 });
      gsap.fromTo(lettere, { yPercent: 115 }, { yPercent: 0, duration: 1, stagger: 0.03, ease: "power4.out" });
      gsap.fromTo([".vetrina-etichetta", "#vetrina-materiali", "#vetrina-descrizione"], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.07, delay: 0.15, ease: "power3.out" });
    }
  });
}
function aggiornaGioielloVetrina() {
  if (stazioneAttuale && stazioneAttuale.id === "vetrina" && !sovrapposto()) scena.mostra(pezzoCorrente().arte, stazioneAttuale.finestra);
}
function selezionaCategoria(cat, subito) {
  if (CATEGORIE.indexOf(cat) < 0) return;
  if (cat === vetrina.cat && !subito) return;
  vetrina.cat = cat;
  vetrina.indice = 0;
  disegnaPezzi();
  if (subito) { turnoInfo++; gsap && gsap.set("#vetrina-testi", { opacity: 1, y: 0 }); scriviInfo(); return; }
  if (animare) gsap.fromTo("#lista-pezzi li", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, delay: 0.25, ease: "power3.out" });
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

/* ---------------------------------------------------------------------
   Scheda dei dettagli
   --------------------------------------------------------------------- */
const dettagli = $("#dettagli"), velatura = $("#velatura");
let origineDettagli = null, gioielloDettagli = null, dettagliDaVetrina = false;
function riempiDettagli(g) {
  gioielloDettagli = g;
  $("#dettagli-cat").textContent = nomeCategoria(g.categoria) + (g.pezzoUnico ? ", pezzo unico" : "");
  $("#dettagli-nome").textContent = g.nome;
  $("#dettagli-descrizione").textContent = g.descrizione;
  $("#dettagli-lista").innerHTML = (g.dettagli || []).map((d) => `<li>${esc(d)}</li>`).join("");
  $("#dettagli-prezzo").textContent = g.prezzo || "Prezzo su richiesta";
  $("#dettagli-mail").href = `mailto:${C.contatti.email}?subject=${encodeURIComponent("Informazioni su " + g.nome)}&body=${encodeURIComponent("Buongiorno, vorrei avere informazioni sul gioiello \"" + g.nome + "\" (" + nomeCategoria(g.categoria) + ").\n\n")}`;
  const foto = Array.isArray(g.foto) ? g.foto : (g.foto ? [g.foto] : []);
  $("#dettagli-foto").innerHTML = foto.map((f) => `<img src="${esc(f)}" alt="${esc(g.nome)}" loading="lazy">`).join("");
}
function apriDettagli(g, daVetrina) {
  origineDettagli = document.activeElement;
  dettagliDaVetrina = !!daVetrina;
  riempiDettagli(g);
  dettagli.scrollTop = 0;
  dettagli.classList.add("fuori"); velatura.classList.add("fuori");
  dettagli.hidden = false; velatura.hidden = false;
  void dettagli.offsetWidth;
  dettagli.classList.remove("fuori"); velatura.classList.remove("fuori");
  blocca("dettagli", true);
  $("#dettagli-chiudi").focus({ preventScroll: true });
}
function chiudiDettagli(subito) {
  if (dettagli.hidden) return;
  const fine = () => {
    dettagli.hidden = true; velatura.hidden = true;
    blocca("dettagli", false);
    if (!subito && origineDettagli && document.contains(origineDettagli)) origineDettagli.focus({ preventScroll: true });
  };
  if (subito || riduci) return fine();
  dettagli.classList.add("fuori"); velatura.classList.add("fuori");
  setTimeout(fine, 550);
}
$("#apri-dettagli").addEventListener("click", () => apriDettagli(pezzoCorrente(), true));
$("#dettagli-chiudi").addEventListener("click", () => chiudiDettagli());
velatura.addEventListener("click", () => chiudiDettagli());
function personalizza(g) {
  vai("su-misura", { poi: () => misura.precompila(g) });
}
$("#personalizza").addEventListener("click", () => personalizza(pezzoCorrente()));
$("#dettagli-personalizza").addEventListener("click", () => personalizza(gioielloDettagli || pezzoCorrente()));

function intrappolaFocus(e, contenitore, extra) {
  if (e.key !== "Tab") return;
  const f = $$("a[href], button:not([disabled]), input, select, textarea", contenitore).filter((el) => el.offsetParent !== null || el === document.activeElement).concat(extra || []);
  if (!f.length) return;
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
}
dettagli.addEventListener("keydown", (e) => intrappolaFocus(e, dettagli));

/* ---------------------------------------------------------------------
   Galleria: tutti i gioielli in 3D, scorrendo sfilano in orizzontale
   --------------------------------------------------------------------- */
const galleria = $("#galleria"), schermoG = $("#galleria-schermo"), binario = $("#galleria-binario");
$("#galleria-lista").innerHTML = D.gioielli.map((g) =>
  `<li class="galleria-pezzo"><button type="button" class="galleria-carta" data-gioiello="${esc(g.id)}" aria-label="${esc(g.nome)}, ${esc(nomeCategoria(g.categoria).toLowerCase())}: apri i dettagli">` +
  `<span class="galleria-finestra" data-galleria></span>` +
  `<span class="galleria-didascalia"><span class="galleria-cat">${esc(nomeCategoria(g.categoria))}</span><span class="galleria-nome">${esc(g.nome)}</span><span class="galleria-mat">${esc(descriviMateriali(g))}</span></span></button></li>`).join("");
const carte = $$(".galleria-carta");
let distanzaG = 0;
/* Sui dispositivi touch la galleria è un carosello: si sfoglia di lato con il dito,
   mentre lo scorrimento verticale continua a portare giù nella pagina */
const galleriaTocco = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
if (galleriaTocco) {
  galleria.classList.add("scorrevole");
  galleria.insertBefore($(".galleria-testa", binario), schermoG);
  galleria.appendChild($(".galleria-piede", schermoG));
  $(".galleria-testa .intro", galleria).textContent = "L'intera collezione, un pezzo accanto all'altro. Scorri di lato con il dito per farla sfilare; tocca un gioiello per i dettagli.";
  schermoG.addEventListener("scroll", () => pianificaScorrimento(), { passive: true });
}
const codaG = [], richiestiG = new Set();
function misuraGalleria() {
  if (galleriaTocco) { distanzaG = 0; return false; }
  galleria.classList.add("attiva");
  const prima = galleria.offsetHeight;
  distanzaG = Math.max(0, binario.scrollWidth - window.innerWidth);
  galleria.style.height = (schermoG.offsetHeight + distanzaG) + "px";
  return Math.abs(galleria.offsetHeight - prima) > 1;
}
function elaboraCodaG() {
  const c = codaG.shift();
  if (c) scena.galleriaAssicura($(".galleria-finestra", c), gioiello(c.dataset.gioiello).arte);
  if (codaG.length) requestAnimationFrame(elaboraCodaG);
}
function richiediG(c) {
  if (richiestiG.has(c)) return;
  richiestiG.add(c);
  codaG.push(c);
  if (codaG.length === 1) requestAnimationFrame(elaboraCodaG);
}
let ultimoG = -1;
function aggiornaGalleria() {
  const r = galleria.getBoundingClientRect();
  const W = window.innerWidth, H = window.innerHeight;
  let p;
  if (galleriaTocco) {
    const max = schermoG.scrollWidth - schermoG.clientWidth;
    p = max > 0 ? Math.min(1, Math.max(0, schermoG.scrollLeft / max)) : 0;
  } else {
    p = distanzaG ? Math.min(1, Math.max(0, -r.top / distanzaG)) : 0;
    binario.style.transform = `translate3d(${(-p * distanzaG).toFixed(1)}px,0,0)`;
  }
  $("#galleria-barra").style.transform = `scaleX(${p.toFixed(4)})`;
  if (r.bottom < -H * 0.5 || r.top > H * 1.6) return;
  let vicino = 0, distanza = Infinity;
  carte.forEach((c, i) => {
    const q = c.getBoundingClientRect();
    if (q.right > -W * 0.6 && q.left < W * 1.6) richiediG(c);
    const d = Math.abs((q.left + q.right) / 2 - W / 2);
    if (d < distanza) { distanza = d; vicino = i; }
  });
  if (vicino !== ultimoG) { ultimoG = vicino; $("#galleria-conta").textContent = `${vicino + 1} di ${carte.length}`; }
}
carte.forEach((c) => {
  const g = gioiello(c.dataset.gioiello);
  c.addEventListener("click", () => apriDettagli(g, false));
  c.addEventListener("pointerenter", () => scena.spingi($(".galleria-finestra", c)));
  c.addEventListener("focus", () => {
    if (!c.matches(":focus-visible") || !distanzaG) return;
    // con la tastiera la galleria scorre fino al gioiello selezionato
    const x = c.getBoundingClientRect().left - binario.getBoundingClientRect().left;
    const p = Math.min(1, Math.max(0, (x + c.offsetWidth / 2 - window.innerWidth / 2) / distanzaG));
    saltaAY(galleria.getBoundingClientRect().top + window.scrollY + p * distanzaG);
  });
});

/* ---------------------------------------------------------------------
   Velo di transizione tra le sezioni
   --------------------------------------------------------------------- */
const velo = $("#velo");
const ONDA_A = "M0,120 L0,72 C180,12 360,8 540,52 C720,96 900,112 1080,64 C1260,16 1350,22 1440,48 L1440,120 Z";
const ONDA_B = "M0,120 L0,40 C180,92 360,110 540,70 C720,30 900,6 1080,40 C1260,74 1350,96 1440,70 L1440,120 Z";
const PIATTA = "M0,120 L0,119 C180,119 360,119 540,119 C720,119 900,119 1080,119 C1260,119 1350,119 1440,119 L1440,120 Z";
const NOMI_SEZIONI = {
  inizio: ["Gioielli dal Golfo di Napoli", "Il Coralliere"],
  manifesto: ["Il Coralliere", "Senza fretta"],
  collezioni: ["Collezioni", "La vetrina"],
  galleria: ["Galleria", "Tutti i gioielli"],
  "su-misura": ["Su misura", "Il tuo gioiello"],
  storia: ["La storia", "Un ramo alla volta"],
  contatti: ["Contatti", "Vieni a trovarci"]
};
let inViaggio = false;
function chiudiTutto() {
  if (!$("#informativa").hidden) chiudiInformativa(true);
  if (!dettagli.hidden) chiudiDettagli(true);
  if (!$("#racconto").hidden) chiudiRacconto({ subito: true });
  if (!menu.hidden) chiudiMenu({ subito: true });
}
function vai(id, opz) {
  opz = opz || {};
  const el = document.getElementById(id);
  if (!el || inViaggio) return;
  const arrivo = () => {
    chiudiTutto();
    saltaA(el);
    if (opz.poi) opz.poi();
    suScorrimento();
    aggiornaStazione(true, animare ? { trasforma: false, ritardo: 0.5 } : undefined);
  };
  if (!animare) { arrivo(); focusSezione(el); return; }
  inViaggio = true;
  blocca("velo", true);
  const nomi = opz.titolo || NOMI_SEZIONI[id] || ["Il Coralliere", ""];
  $("#velo-sopra").textContent = nomi[0];
  const titolo = $("#velo-titolo");
  titolo.textContent = nomi[1];
  const lettere = maschere(titolo, true);
  const strati = $$(".velo-strato", velo);
  const ondeSu = $$(".velo-onda-su path", velo), ondeGiu = $$(".velo-onda-giu path", velo);
  const ramo = $$(".velo-ramo path", velo);
  velo.hidden = false;
  gsap.set(strati, { y: 0, yPercent: 118 });
  ondeSu.forEach((p, i) => p.setAttribute("d", i % 2 ? ONDA_B : ONDA_A));
  ondeGiu.forEach((p) => p.setAttribute("d", PIATTA));
  gsap.set(ramo, { strokeDashoffset: 160, opacity: 1 });
  gsap.set(lettere, { yPercent: 110 });
  gsap.set("#velo-sopra", { opacity: 0, y: 10 });
  const tl = gsap.timeline({
    onComplete: () => {
      velo.hidden = true;
      inViaggio = false;
      focusSezione(el);
    }
  });
  tl.to(strati, { yPercent: 0, duration: 0.95, ease: "power3.inOut", stagger: 0.12 }, 0)
    .to(ondeSu, { attr: { d: PIATTA }, duration: 0.75, ease: "power2.inOut", stagger: 0.12 }, 0.3)
    .to(ramo, { strokeDashoffset: 0, duration: 0.9, stagger: 0.05, ease: "power2.out" }, 0.8)
    .to("#velo-sopra", { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, 0.95)
    .to(lettere, { yPercent: 0, duration: 0.8, stagger: 0.03, ease: "power4.out" }, 0.9)
    .add(arrivo, 1.4)
    .add(() => { ondeGiu.forEach((p, i) => p.setAttribute("d", i % 2 ? ONDA_A : ONDA_B)); }, 1.85)
    .to(lettere, { yPercent: -110, duration: 0.5, stagger: 0.02, ease: "power3.in" }, 1.9)
    .to(["#velo-sopra", ramo], { opacity: 0, duration: 0.35 }, 1.95)
    .add(() => blocca("velo", false), 2.05)
    .to(strati.slice().reverse(), { yPercent: -118, duration: 1.05, ease: "power3.inOut", stagger: 0.1 }, 2.05)
    .add(() => ingresso(el), 2.4);
}
function focusSezione(el) {
  const t = $("h1, h2", el);
  if (!t) return;
  t.setAttribute("tabindex", "-1");
  t.focus({ preventScroll: true });
}

document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.hasAttribute("data-informativa") || a.closest("#menu-categorie")) return;
  const id = a.getAttribute("href").slice(1);
  const el = id && document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  if (a.classList.contains("salta")) { chiudiTutto(); saltaA(el); focusSezione(el); return; }
  if (id === "manifesto") { scorriA(el); return; }
  vai(id);
});

/* ---------------------------------------------------------------------
   Menu a tutto schermo, con il gioiello in 3D
   --------------------------------------------------------------------- */
const menu = $("#menu"), tastoMenu = $("#tasto-menu"), finestraMenu = $('[data-finestra="menu"]');
let menuInMovimento = false, anteprimaAttuale = null, timerAnteprima = 0, giroCasuale = 0;
$("#menu-categorie").innerHTML = D.categorie.map((c) =>
  `<li><a href="#collezioni" data-categoria="${c.id}" data-anteprima="cat:${c.id}">${esc(c.nome)}<sup>${pezziDi(c.id).length}</sup></a></li>`).join("");
$("#menu-piede").innerHTML = `<a href="mailto:${esc(C.contatti.email)}">${esc(C.contatti.email)}</a><a href="tel:${esc(C.contatti.telefono.replace(/[^\d+]/g, ""))}">${esc(C.contatti.telefono)}</a>`;

function anteprimaDi(chiave) {
  if (chiave.indexOf("cat:") === 0) {
    const cat = chiave.slice(4);
    const g = pezziDi(cat)[0];
    return { spec: g.arte, testo: `${g.nome}, dalla collezione ${nomeCategoria(cat)}` };
  }
  if (chiave === "galleria") { const g = gioiello("fiore-di-mare"); return { spec: g.arte, testo: `${g.nome}, uno dei pezzi della galleria` }; }
  if (chiave === "su-misura") return { spec: misura.spec(), testo: "Il gioiello che stai creando" };
  if (chiave === "storia") return { spec: corallo2, testo: "Il ramo da cui tutto comincia" };
  if (chiave === "contatti") return { spec: cornetto, testo: "Il cornetto, portafortuna della bottega" };
  return { spec: corallo1, testo: "Corallo rosso del Mediterraneo" };
}
function mostraAnteprima(chiave) {
  if (menu.hidden || !chiave || chiave === anteprimaAttuale) return;
  anteprimaAttuale = chiave;
  $$("#menu [data-anteprima]").forEach((a) => a.classList.toggle("anteprima", a.dataset.anteprima === chiave));
  const a = anteprimaDi(chiave);
  const did = $("#menu-didascalia");
  if (animare) gsap.fromTo(did, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.6, delay: 0.25, ease: "power2.out" });
  did.textContent = a.testo;
  scena.mostra(a.spec, finestraMenu, { veloce: true });
}
function chiaveIniziale() {
  const id = stazioneAttuale && stazioneAttuale.id;
  if (id === "vetrina") return "cat:" + vetrina.cat;
  if (id === "misura") return "su-misura";
  if (id === "galleria" || id === "storia" || id === "contatti") return id;
  return "inizio";
}
menu.addEventListener("pointerover", (e) => {
  if (e.pointerType && e.pointerType !== "mouse") return;
  const a = e.target.closest("[data-anteprima]");
  if (!a) return;
  clearTimeout(timerAnteprima);
  timerAnteprima = setTimeout(() => mostraAnteprima(a.dataset.anteprima), 90);
});
menu.addEventListener("focusin", (e) => {
  const a = e.target.closest("[data-anteprima]");
  if (a && a.matches(":focus-visible")) mostraAnteprima(a.dataset.anteprima);
});
function avviaGiroCasuale() {
  clearInterval(giroCasuale);
  const chiavi = $$("#menu [data-anteprima]").map((a) => a.dataset.anteprima);
  giroCasuale = setInterval(() => {
    const altre = chiavi.filter((k) => k !== anteprimaAttuale);
    mostraAnteprima(altre[Math.floor(Math.random() * altre.length)]);
  }, 3600);
}

function apriMenu() {
  if (menuInMovimento || !menu.hidden || inViaggio) return;
  if (!dettagli.hidden) chiudiDettagli(true);
  menu.hidden = false;
  body.classList.add("menu-aperto", "tela-menu");
  scena.mostraGalleria(false);
  tastoMenu.setAttribute("aria-expanded", "true");
  $(".tasto-menu-testo", tastoMenu).textContent = "Chiudi";
  blocca("menu", true);
  $$("#menu-categorie a").forEach((a) => a.classList.toggle("corrente", a.dataset.categoria === vetrina.cat));
  anteprimaAttuale = null;
  mostraAnteprima(chiaveIniziale());
  if (tocco) avviaGiroCasuale();
  if (animare) {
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
function chiudiMenu(opz) {
  opz = opz || {};
  if (menu.hidden) return;
  clearInterval(giroCasuale); clearTimeout(timerAnteprima);
  const fine = () => {
    menu.hidden = true;
    menuInMovimento = false;
    anteprimaAttuale = null;
    body.classList.remove("menu-aperto", "tela-menu");
    scena.mostraGalleria(true);
    tastoMenu.setAttribute("aria-expanded", "false");
    $(".tasto-menu-testo", tastoMenu).textContent = "Menu";
    blocca("menu", false);
    if (gsap) gsap.set([".menu-sipario", ".menu-contenuto > *"], { clearProps: "clipPath,opacity" });
    if (!opz.subito) { tastoMenu.focus({ preventScroll: true }); aggiornaStazione(true); }
  };
  if (opz.subito || !animare) { scena.azzera(); fine(); return; }
  menuInMovimento = true;
  scena.mostra(null, null, { veloce: true });
  const r = tastoMenu.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  gsap.to(".menu-contenuto > *", { opacity: 0, duration: 0.25 });
  gsap.to(".menu-sipario", { clipPath: `circle(0px at ${cx}px ${cy}px)`, duration: 0.7, ease: "power4.inOut", onComplete: fine });
}
tastoMenu.addEventListener("click", () => (menu.hidden ? apriMenu() : chiudiMenu()));
$("#menu-categorie").addEventListener("click", (e) => {
  const a = e.target.closest("[data-categoria]");
  if (!a) return;
  e.preventDefault();
  const cat = a.dataset.categoria;
  vai("collezioni", { titolo: ["Collezione", nomeCategoria(cat)], poi: () => selezionaCategoria(cat, true) });
});
menu.addEventListener("keydown", (e) => intrappolaFocus(e, menu, [tastoMenu]));

/* ---------------------------------------------------------------------
   La storia: il libro e il racconto interattivo
   --------------------------------------------------------------------- */
const S = D.storia, FASI = D.processo, TAPPE = D.cronologia;
$("#chi-citazione").textContent = S.citazione;
$("#chi-firma").textContent = S.firma;
const ROMANI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const ORDINALI = ["primo", "secondo", "terzo", "quarto", "quinto", "sesto"];
const PARTI = ["Parte prima: le origini", "Parte seconda: il mestiere", "Parte terza: le tappe"];
const specFasi = [corallo2, gioiello("ramo-di-corallo").arte, gioiello("ancora").arte, gioiello("posidonia").arte, gioiello("scoglio").arte];
const specTappe = [gioiello("marea").arte, gioiello("sirena").arte, gioiello("fondale").arte, gioiello("aurora").arte, corallo1];
const capitoli = [
  { parte: 0, segno: "I", occhiello: "Capitolo primo", titolo: S.titolo, testo: S.paragrafi[0], spec: corallo1, cresci: true },
  { parte: 0, segno: "II", occhiello: "Capitolo secondo", titolo: "Leggere il ramo", testo: S.paragrafi[1], spec: corallo3, cresci: true },
  { parte: 0, segno: "III", occhiello: "Capitolo terzo", titolo: "Il laboratorio", testo: S.paragrafi[2], spec: gioiello("notte-di-capri").arte },
  { parte: 0, segno: "IV", occhiello: "Capitolo quarto", titolo: "La regola", testo: S.citazione, citato: true, spec: cornetto }
].concat(FASI.map((f, i) => ({
  parte: 1, segno: ROMANI[i], occhiello: `Il mestiere, fase ${ORDINALI[i] ? ORDINALI[i].replace(/o$/, "a") : i + 1}`, titolo: f.titolo, testo: f.testo, spec: specFasi[i] || specFasi[4], cresci: i === 0
}))).concat(TAPPE.map((t, i) => ({
  parte: 2, segno: t.anno, occhiello: `Le tappe, ${t.anno}`, titolo: t.titolo, testo: t.testo, spec: specTappe[i] || corallo1, cresci: i === TAPPE.length - 1, fine: i === TAPPE.length - 1
})));
$$(".libro-prima-capo").forEach((el) => { el.textContent = capitoli[0].occhiello; });
$$(".libro-prima-titolo").forEach((el) => { el.textContent = capitoli[0].titolo; });

const racconto = $("#racconto"), scenaR = $("#racconto-scena"), aperturaR = $("#racconto-apertura"), fondoR = $(".racconto-fondo");
const finestraR = $('[data-finestra="racconto"]'), libroPagina = $("#libro");
let capitolo = 0, raccontoInMovimento = false, origineRacconto = null, tlRacconto = null, turnoCap = 0, libroVolo = null;

$("#percorso-tappe").innerHTML = capitoli.map((c, i) =>
  `<li><button type="button" data-capitolo="${i}" aria-label="${esc(c.occhiello)}: ${esc(c.titolo)}"></button></li>`).join("");

function scriviCapitolo(c, verso) {
  const turno = ++turnoCap;
  const blocco = $("#racconto-testo"), numero = $("#racconto-numero");
  const occhiello = $("#racconto-occhiello"), titolo = $("#racconto-titolo"), corpo = $("#racconto-corpo"), azioni = $("#racconto-azioni");
  const applica = () => {
    occhiello.textContent = c.occhiello;
    titolo.textContent = c.titolo;
    titolo.removeAttribute("aria-label");
    corpo.textContent = c.testo;
    corpo.classList.toggle("citato", !!c.citato);
    azioni.hidden = !c.fine;
    numero.textContent = c.segno;
    blocco.scrollTop = 0;
    misuraTestoRacconto();
  };
  if (!animare) { applica(); return; }
  gsap.to(blocco, {
    opacity: 0, x: -28 * verso, duration: 0.32, ease: "power2.in", overwrite: true,
    onComplete: () => {
      if (turno !== turnoCap) return;
      applica();
      const lettere = maschere(titolo, true);
      misuraTestoRacconto();
      gsap.set(blocco, { opacity: 1, x: 0 });
      gsap.fromTo(lettere, { yPercent: 115 }, { yPercent: 0, duration: 1, stagger: 0.022, ease: "power4.out" });
      gsap.fromTo([occhiello, corpo, azioni], { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.08, delay: 0.12, ease: "power3.out" });
    }
  });
  gsap.to(numero, {
    opacity: 0, x: -70 * verso, duration: 0.4, ease: "power2.in", overwrite: true,
    onComplete: () => { if (turno === turnoCap) gsap.fromTo(numero, { opacity: 0, x: 90 * verso }, { opacity: 1, x: 0, duration: 1.2, ease: "power3.out" }); }
  });
}
/* La barra di scorrimento del testo compare solo se il testo non entra davvero */
function misuraTestoRacconto() {
  const t = $("#racconto-testo");
  t.classList.remove("scorre", "in-fondo");
  if (t.scrollHeight - t.clientHeight > 6) t.classList.add("scorre");
}
$("#racconto-testo").addEventListener("scroll", (e) => {
  const t = e.currentTarget;
  t.classList.toggle("in-fondo", t.scrollTop + t.clientHeight >= t.scrollHeight - 4);
}, { passive: true });
window.addEventListener("resize", () => { if (!racconto.hidden) misuraTestoRacconto(); });
function mostraCapitolo(i, opz) {
  opz = opz || {};
  i = Math.max(0, Math.min(capitoli.length - 1, i));
  const verso = i >= capitolo ? 1 : -1;
  if (i === capitolo && !opz.forza) return;
  capitolo = i;
  const c = capitoli[i];
  $$(".racconto-strato", racconto).forEach((s) => s.classList.toggle("attivo", +s.dataset.parte === c.parte));
  $("#racconto-parte").textContent = PARTI[c.parte];
  $$("#percorso-tappe button").forEach((b, k) => {
    b.classList.toggle("fatto", k < i);
    if (k === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
  });
  $("#percorso-riempi").style.width = (capitoli.length > 1 ? (i / (capitoli.length - 1)) * 100 : 0) + "%";
  $("#racconto-prec").disabled = i === 0;
  $("#racconto-succ").disabled = i === capitoli.length - 1;
  scena.mostra(c.spec, finestraR, { ritmo: 1.25, cresci: c.cresci, ritardo: opz.ritardo || 0 });
  scriviCapitolo(c, verso);
}
const vaiCapitolo = (i) => { if (!raccontoInMovimento) mostraCapitolo(i); };

function costruisciLibroVolo() {
  const clone = libroPagina.cloneNode(true);
  clone.removeAttribute("id");
  const fogli = document.createElement("span");
  fogli.className = "libro-fogli";
  fogli.innerHTML = '<span class="libro-foglio"><span></span><span></span></span>'.repeat(3);
  clone.insertBefore(fogli, $(".libro-dorso", clone));
  const prosp = document.createElement("span");
  prosp.className = "libro-prospettiva";
  prosp.appendChild(clone);
  aperturaR.innerHTML = "";
  aperturaR.appendChild(prosp);
  const lw = Math.max(150, Math.min(window.innerWidth * 0.42, (window.innerHeight * 0.6) / 1.38, 400));
  clone.style.setProperty("--lw", lw + "px");
  return { el: clone, lw, anta: $(".libro-anta", clone), fogli: $$(".libro-foglio", clone) };
}
function posaPagina(L) {
  const r = libroPagina.getBoundingClientRect();
  return {
    x: r.left + r.width / 2 - window.innerWidth / 2, y: r.top + r.height / 2 - window.innerHeight / 2,
    scale: Math.max(0.2, libroPagina.offsetWidth / L.lw), rotationX: 10, rotationY: -26, rotation: -2
  };
}
function apriRacconto() {
  if (!racconto.hidden || raccontoInMovimento || inViaggio) return;
  origineRacconto = document.activeElement;
  if (!dettagli.hidden) chiudiDettagli(true);
  if (!menu.hidden) chiudiMenu({ subito: true });
  racconto.hidden = false;
  blocca("racconto", true);
  scena.mostraGalleria(false);
  capitolo = -1;
  const pronto = () => { raccontoInMovimento = false; $("#racconto-chiudi").focus({ preventScroll: true }); };
  if (!animare) {
    body.classList.add("tela-racconto");
    scena.azzera();
    mostraCapitolo(0, { forza: true });
    pronto();
    return;
  }
  raccontoInMovimento = true;
  const L = libroVolo = costruisciLibroVolo();
  gsap.set(scenaR, { autoAlpha: 0 });
  gsap.set(fondoR, { opacity: 0 });
  gsap.set(aperturaR, { opacity: 1 });
  gsap.set(L.el, posaPagina(L));
  libroPagina.style.visibility = "hidden";
  const tl = tlRacconto = gsap.timeline({ onComplete: pronto });
  tl.to(fondoR, { opacity: 1, duration: 0.8, ease: "power2.out" }, 0)
    .to(L.el, { x: 0, y: 0, scale: 1, rotationX: 6, rotationY: -14, rotation: 0, duration: 1.1, ease: "power3.inOut" }, 0)
    .to(L.el, { x: L.lw / 2, rotationX: 0, rotationY: 0, duration: 0.95, ease: "power2.inOut" }, 1.0)
    .to(L.anta, { rotationY: -179, duration: 1.15, ease: "power2.inOut" }, 1.0)
    .to(L.fogli, { rotationY: (k) => -176 + k * 3, duration: 0.75, ease: "power2.inOut", stagger: 0.16 }, 1.5)
    .add(() => {
      body.classList.add("tela-racconto");
      scena.azzera();
      mostraCapitolo(0, { forza: true, ritardo: 0.45 });
    }, 2.3)
    .to(L.el, { scale: 5, duration: 1.05, ease: "power3.in" }, 2.3)
    .to(aperturaR, { opacity: 0, duration: 0.45, ease: "power1.in" }, 2.9)
    .to(scenaR, { autoAlpha: 1, duration: 0.8, ease: "power2.out" }, 2.95);
}
function chiudiRacconto(opz) {
  opz = opz || {};
  if (racconto.hidden) return;
  if (raccontoInMovimento && !opz.subito) return;
  const fine = () => {
    racconto.hidden = true;
    raccontoInMovimento = false;
    body.classList.remove("tela-racconto");
    blocca("racconto", false);
    scena.mostraGalleria(true);
    libroPagina.style.visibility = "";
    aperturaR.innerHTML = "";
    libroVolo = null;
    if (gsap) gsap.set([scenaR, fondoR, aperturaR], { clearProps: "opacity,visibility" });
    if (!opz.subito) {
      const ritorno = origineRacconto && document.contains(origineRacconto) ? origineRacconto : $("#libro-tasto");
      ritorno.focus({ preventScroll: true });
      aggiornaStazione(true);
    }
  };
  if (tlRacconto) { tlRacconto.kill(); tlRacconto = null; }
  if (opz.subito || !animare || !libroVolo) { scena.azzera(); fine(); return; }
  raccontoInMovimento = true;
  const L = libroVolo;
  scena.mostra(null, null, { veloce: true });
  const tl = tlRacconto = gsap.timeline({ onComplete: fine });
  tl.to(scenaR, { autoAlpha: 0, duration: 0.4, ease: "power2.in" }, 0)
    .add(() => body.classList.remove("tela-racconto"), 0.5)
    .to(aperturaR, { opacity: 1, duration: 0.35 }, 0.35)
    .fromTo(L.el, { scale: 5 }, { scale: 1, duration: 0.9, ease: "power3.out" }, 0.35)
    .to(L.fogli.slice().reverse(), { rotationY: 0, duration: 0.55, ease: "power2.inOut", stagger: 0.1 }, 1.1)
    .to(L.anta, { rotationY: 0, duration: 0.9, ease: "power2.inOut" }, 1.35)
    .to(L.el, Object.assign(posaPagina(L), { duration: 1.0, ease: "power3.inOut" }), 1.55)
    .to(fondoR, { opacity: 0, duration: 0.6, ease: "power2.in" }, 1.95);
}
$("#libro-tasto").addEventListener("click", apriRacconto);
$("#apri-libro").addEventListener("click", apriRacconto);
$("#racconto-chiudi").addEventListener("click", () => chiudiRacconto());
$("#racconto-prec").addEventListener("click", () => vaiCapitolo(capitolo - 1));
$("#racconto-succ").addEventListener("click", () => vaiCapitolo(capitolo + 1));
$("#percorso-tappe").addEventListener("click", (e) => { const b = e.target.closest("[data-capitolo]"); if (b) vaiCapitolo(+b.dataset.capitolo); });
$("#racconto-ricomincia").addEventListener("click", () => vaiCapitolo(0));
$("#racconto-crea").addEventListener("click", () => vai("su-misura"));
racconto.addEventListener("keydown", (e) => {
  intrappolaFocus(e, racconto);
  if (e.target.closest("input, textarea, select")) return;
  if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); vaiCapitolo(capitolo + 1); }
  else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); vaiCapitolo(capitolo - 1); }
  else if (e.key === "Home") { e.preventDefault(); vaiCapitolo(0); }
  else if (e.key === "End") { e.preventDefault(); vaiCapitolo(capitoli.length - 1); }
});
/* Rotella e trascinamento: si percorre la storia capitolo dopo capitolo */
let ruotaFino = 0, ruotaSomma = 0, ruotaUltima = 0;
racconto.addEventListener("wheel", (e) => {
  const t = $("#racconto-testo");
  if (t.contains(e.target) && t.classList.contains("scorre")) {
    const giu = e.deltaY > 0;
    if ((giu && t.scrollTop + t.clientHeight < t.scrollHeight - 2) || (!giu && t.scrollTop > 2)) return;
  }
  e.preventDefault();
  if (raccontoInMovimento) return;
  const ora = performance.now();
  if (ora - ruotaUltima > 300) ruotaSomma = 0;
  ruotaUltima = ora;
  if (ora < ruotaFino) return;
  ruotaSomma += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  if (Math.abs(ruotaSomma) > 45) {
    vaiCapitolo(capitolo + Math.sign(ruotaSomma));
    ruotaSomma = 0;
    ruotaFino = ora + 1150;
  }
}, { passive: false });
let tocco0 = null;
scenaR.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button, a, [data-ruota]")) { tocco0 = null; return; }
  tocco0 = { x: e.clientX, y: e.clientY };
});
scenaR.addEventListener("pointerup", (e) => {
  if (!tocco0) return;
  const dx = e.clientX - tocco0.x, dy = e.clientY - tocco0.y;
  tocco0 = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) vaiCapitolo(capitolo + (dx < 0 ? 1 : -1));
});

/* ---------------------------------------------------------------------
   Contatti e informativa
   --------------------------------------------------------------------- */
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
  blocca("informativa", true);
  $("#informativa-chiudi").focus();
});
function chiudiInformativa(subito) {
  informativa.hidden = true;
  blocca("informativa", false);
  if (!subito && origineInformativa) origineInformativa.focus({ preventScroll: true });
}
$("#informativa-chiudi").addEventListener("click", () => chiudiInformativa());
informativa.addEventListener("click", (e) => { if (e.target === informativa) chiudiInformativa(); });

/* Tastiera: Esc chiude l'ultima cosa aperta, le frecce sfogliano la vetrina */
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (inViaggio) return;
    if (!informativa.hidden) return chiudiInformativa();
    if (!dettagli.hidden) return chiudiDettagli();
    if (!racconto.hidden) return chiudiRacconto();
    if (!menu.hidden) return chiudiMenu();
    return;
  }
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  if (!menu.hidden || !dettagli.hidden || !informativa.hidden || !racconto.hidden || inViaggio) return;
  if (e.target.closest("input, textarea, select")) return;
  const nellaVetrina = e.target.closest && e.target.closest("#collezioni");
  if (!nellaVetrina && (!stazioneAttuale || stazioneAttuale.id !== "vetrina")) return;
  if (e.target.closest(".vetrina-categorie")) return;
  e.preventDefault();
  selezionaPezzo(vetrina.indice + (e.key === "ArrowRight" ? 1 : -1));
});

/* ---------------------------------------------------------------------
   Configuratore su misura
   --------------------------------------------------------------------- */
const finestraMisura = $('[data-finestra="misura"]');
const attendiTrasformazione = async () => { for (let i = 0; i < 40 && scena.inTransizione; i++) await new Promise((r) => setTimeout(r, 100)); };
misura = avviaMisura({
  esc,
  attiva: () => !!stazioneAttuale && stazioneAttuale.id === "misura" && !sovrapposto(),
  aggiorna: (spec) => { if (stazioneAttuale && stazioneAttuale.id === "misura" && !sovrapposto()) scena.mostra(spec, finestraMisura); },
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
misuraGalleria();
preparaRivelazioni();

let larghezza = window.innerWidth;
window.addEventListener("resize", () => {
  const cambiata = misuraGalleria();
  if (cambiata && ST) ST.refresh();
  if (window.innerWidth !== larghezza) larghezza = window.innerWidth;
  pianificaScorrimento();
});

(async function avvio() {
  const t0 = performance.now();
  try {
    stazioneAttuale = stazioni[0];
    scena.mostra(corallo1, stazioni[0].finestra, { trasforma: false, entrata: false, crescita: riduci ? 1 : 0.02 });
    suScorrimento();
    if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, attesa(2500)]);
    if (misuraGalleria() && ST) ST.refresh();
  } catch (e) {
    console.error(e);
  }
  await attesa(Math.max(0, 1300 - (performance.now() - t0)));
  html.classList.add("caricato");
  introduzione();
  if (scena.attuale && scena.attuale.uni && animare) {
    gsap.fromTo(scena.attuale.uni.uCrescita, { value: 0.02 }, { value: 1, duration: 4.5, delay: 0.3, ease: "power2.out" });
  }
  if (ST) ST.refresh();
  aggiornaStazione(true);
  window.CORALLIERE_PRONTO = true;
  // piccolo aiuto per i controlli automatici: stato della pagina (non modifica nulla)
  window.CORALLIERE_STATO = () => ({
    treD: !!scena.renderer, transizione: !!scena.inTransizione, presenze: scena.presenze ? scena.presenze.filter((p) => !p.galleria).length : 0,
    galleria: scena.galleriaMappa ? scena.galleriaMappa.size : $$(".galleria-finestra .finestra-ripiego").length,
    polvere: !!scena.polvere, stazione: stazioneAttuale && stazioneAttuale.id, attuale: !!scena.attuale,
    menu: !menu.hidden, racconto: !racconto.hidden, capitolo, viaggio: inViaggio, anteprima: anteprimaAttuale,
    bloccato: html.style.overflow === "hidden"
  });
})();
