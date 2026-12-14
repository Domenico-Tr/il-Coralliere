/* ==========================================================================
   Il Coralliere — v2 "Le stanze": regia del sito
   Stanze a tutto schermo (soglia, collezioni, su misura, bottega, contatti),
   un palcoscenico 3D condiviso e il velo di corallo tra una stanza e l'altra.
   ========================================================================== */
import { Palco, supportaWebGL } from "./palco.js";
import { Velo } from "./velo.js";
import { avviaMisura } from "./misura.js";

const D = window.CORALLIERE_DATA;
const C = window.CORALLIERE_CONFIG;
const gsap = window.gsap;
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const riduci = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const puntatoreFine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mobile = () => window.innerWidth <= 900;
const fotogramma = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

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

/* ---------------------------------------------------------------------
   Palcoscenico (3D o, senza WebGL, illustrazioni SVG)
   --------------------------------------------------------------------- */
class PalcoRipiego {
  constructor(el) {
    this.el = el; el.hidden = false;
    this.giro = { attivo: false };
    this.layoutCorrente = { x: 0.5, y: 0.5, h: 0.5 };
    window.addEventListener("resize", () => this.applicaLayout(this.layoutCorrente, 0));
  }
  mostra(spec) {
    const s = spec.tipo === "corallo" ? { tipo: "fase", n: 1 } : spec;
    this.el.innerHTML = window.CoralArt.render(s, { seme: "ripiego" });
    return Promise.resolve();
  }
  applicaLayout(l) {
    this.layoutCorrente = Object.assign({}, this.layoutCorrente, l);
    const L = this.layoutCorrente;
    const h = L.h * window.innerHeight * 1.3, w = h * 0.8;
    Object.assign(this.el.style, { width: w + "px", height: h + "px", left: L.x * window.innerWidth - w / 2 + "px", top: L.y * window.innerHeight - h / 2 + "px" });
  }
  crescita() {}
  haCrescita() { return false; }
  abilitaTrascinamento() {}
  istantanea() { return null; }
}

const canvasPalco = $("#palco");
let palco;
try {
  palco = supportaWebGL() ? new Palco(canvasPalco) : null;
} catch (e) {
  console.warn("WebGL non disponibile, uso le illustrazioni", e);
  palco = null;
}
if (!palco) { canvasPalco.hidden = true; palco = new PalcoRipiego($("#ripiego")); }
palco.abilitaTrascinamento(canvasPalco);

const velo = new Velo($("#velo"));
velo.chiuso();

/* Posizione del gioiello per ogni stanza */
function layoutPer(stanza, extra) {
  const m = mobile();
  const L = {
    soglia: m ? { x: 0.5, y: 0.36, h: 0.52 } : { x: 0.68, y: 0.5, h: 0.84 },
    categoria: m ? { x: 0.5, y: 0.34, h: 0.36 } : { x: 0.6, y: 0.47, h: 0.56 },
    dettagli: m ? { x: 0.5, y: 0.1, h: 0.16 } : { x: 0.37, y: 0.47, h: 0.5 },
    "su-misura": m ? { x: 0.5, y: 0.19, h: 0.25 } : { x: 0.72, y: 0.41, h: 0.46 },
    bottega: m ? { x: 0.62, y: 0.55, h: 0.7 } : { x: 0.74, y: 0.52, h: 0.8 },
    contatti: m ? { x: 0.5, y: 0.19, h: 0.24 } : { x: 0.77, y: 0.5, h: 0.56 },
    menu: { x: 0.78, y: 0.48, h: 0.5 }
  };
  return L[extra || stanza] || L.categoria;
}

/* ---------------------------------------------------------------------
   Testi che entrano lettera per lettera
   --------------------------------------------------------------------- */
function dividi(el, testo) {
  const t = testo != null ? testo : (el.dataset.testo || el.textContent.trim());
  el.dataset.testo = t;
  el.setAttribute("aria-label", t);
  el.innerHTML = `<span aria-hidden="true">${t.split(" ").map((w) =>
    `<span style="display:inline-block;white-space:nowrap">${Array.from(w).map((ch) => `<span class="maschera"><span class="lettera">${esc(ch)}</span></span>`).join("")}</span>`
  ).join(" ")}</span>`;
  return $$(".lettera", el);
}

/* ---------------------------------------------------------------------
   Stato e percorsi
   --------------------------------------------------------------------- */
const corrente = { stanza: null, cat: null, indice: 0 };
let inTransizione = false;
let misura = null;

function analizza(hash) {
  const parti = (hash || "").replace(/^#\/?/, "").split("/").filter(Boolean);
  if (!parti.length) return { stanza: "soglia" };
  if (CATEGORIE.indexOf(parti[0]) >= 0) return { stanza: "categoria", cat: parti[0], pezzo: parti[1] || null };
  if (["su-misura", "bottega", "contatti"].indexOf(parti[0]) >= 0) return { stanza: parti[0] };
  return { stanza: "soglia" };
}
function percorso(r) {
  if (r.stanza === "soglia") return "#/";
  if (r.stanza === "categoria") return "#/" + r.cat + (r.pezzo ? "/" + r.pezzo : "");
  return "#/" + r.stanza;
}

const TEMI = { soglia: "notte", categoria: "pelle", "su-misura": "pelle", bottega: "pelle", contatti: "notte" };
const ETICHETTE = { soglia: "", categoria: "Collezioni", "su-misura": "Su misura", bottega: "La bottega", contatti: "Contatti" };
const crescitaSoglia = { v: 0 };

async function entraStanza(r) {
  corrente.stanza = r.stanza;
  document.body.dataset.stanza = r.stanza;
  document.body.dataset.tema = TEMI[r.stanza];
  $$(".stanza").forEach((s) => { s.hidden = s.dataset.stanza !== r.stanza; });
  $("#barra-stanza").textContent = ETICHETTE[r.stanza];
  const parola = $("#parola");
  delete parola.dataset.testo;
  parola.textContent = r.stanza === "categoria" ? nomeCategoria(r.cat) : "";
  palco.giro.attivo = true;
  gsap && gsap.killTweensOf(crescitaSoglia);

  if (r.stanza === "soglia") {
    await palco.mostra({ tipo: "corallo", seme: 7, livelli: 5, tronchi: 3, spessore: 0.062, dimensione: 2.2, senzaOmbra: true }, "subito");
    palco.crescita(riduci ? 1 : 0.02);
  } else if (r.stanza === "categoria") {
    corrente.cat = r.cat;
    const lista = pezziDi(r.cat);
    const i = r.pezzo ? lista.findIndex((g) => g.id === r.pezzo) : (r.ultimo ? lista.length - 1 : 0);
    corrente.indice = Math.max(0, i);
    disegnaCategoria();
    await palco.mostra(lista[corrente.indice].arte, "subito");
  } else if (r.stanza === "su-misura") {
    await palco.mostra(misura.spec(), "subito");
    misura.attiva();
  } else if (r.stanza === "bottega") {
    $("#bottega-scorri").scrollTop = 0;
    await palco.mostra({ tipo: "corallo", seme: 19, livelli: 5, tronchi: 1, lunghezza: 0.72, spessore: 0.06, dimensione: 2.2, senzaOmbra: true }, "subito");
    palco.crescita(riduci ? 1 : 0.1);
    aggiornaBottega();
  } else if (r.stanza === "contatti") {
    const cornetto = D.gioielli.find((g) => g.arte.stile === "cornetto") || D.gioielli[0];
    await palco.mostra(Object.assign({}, cornetto.arte, { senzaCatena: true, dimensione: 1.9 }), "subito");
  }
  palco.applicaLayout(layoutPer(r.stanza), 0);
  $("#annuncio").textContent = r.stanza === "categoria" ? nomeCategoria(r.cat) : (ETICHETTE[r.stanza] || "Inizio");
}

function ingresso(r) {
  const stanza = $(`.stanza[data-stanza="${r.stanza}"]`);
  const titoli = $$(".dividi", stanza);
  if (r.stanza === "categoria") titoli.push($("#cat-pezzo"));
  if (!gsap || riduci) return;
  titoli.forEach((t, k) => {
    const lettere = dividi(t);
    gsap.fromTo(lettere, { yPercent: 115, rotate: 5 }, { yPercent: 0, rotate: 0, duration: 1.2, delay: 0.25 + k * 0.1, stagger: 0.035, ease: "power4.out" });
  });
  const parola = $("#parola");
  if (parola.textContent) {
    const l = dividi(parola);
    gsap.fromTo(l, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.6, delay: 0.2, stagger: 0.05, ease: "power3.out" });
  }
  gsap.fromTo($$("[data-entra]", stanza).filter((e) => !e.hidden), { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 1, delay: 0.45, stagger: 0.07, ease: "power3.out", clearProps: "transform" });
  if (r.stanza === "soglia") {
    crescitaSoglia.v = 0.02;
    gsap.to(crescitaSoglia, { v: 1, duration: 4.5, delay: 0.1, ease: "power2.out", onUpdate: () => palco.crescita(crescitaSoglia.v) });
  }
}

async function vai(hash, origine, opz) {
  const o = opz || {};
  const r = analizza(hash);
  if (r.stanza === "categoria" && o.ultimo) r.ultimo = true;
  if (inTransizione) return;
  const stessa = r.stanza === corrente.stanza && (r.stanza !== "categoria" || r.cat === corrente.cat);
  if (stessa && !o.forza) {
    if (!$("#menu").hidden) chiudiMenu(true);
    if (r.stanza === "categoria" && r.pezzo) {
      const i = pezziDi(r.cat).findIndex((g) => g.id === r.pezzo);
      if (i >= 0 && i !== corrente.indice) mostraPezzo(i, i > corrente.indice ? 1 : -1);
    }
    if (o.prima) o.prima();
    return;
  }
  inTransizione = true;
  document.body.classList.add("in-transizione");
  await velo.copri(origine);
  if (!$("#menu").hidden) chiudiMenu(false);
  if (!$("#dettagli").hidden) chiudiDettagli(true);
  if (o.prima) o.prima();
  if (!o.daStoria) history.pushState(null, "", percorso(r));
  await entraStanza(r);
  await fotogramma();
  const rivelato = velo.rivela();
  ingresso(r);
  await rivelato;
  document.body.classList.remove("in-transizione");
  inTransizione = false;
  const titolo = $(`.stanza[data-stanza="${r.stanza}"] [tabindex="-1"]`);
  if (titolo) titolo.focus({ preventScroll: true });
}

document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href^='#/'], [data-vai]");
  if (!a) return;
  const href = a.getAttribute("href");
  if (!href || href.indexOf("#/") !== 0) return;
  e.preventDefault();
  vai(href, { x: e.clientX || window.innerWidth / 2, y: e.clientY || window.innerHeight / 2 });
});
window.addEventListener("popstate", () => vai(location.hash, null, { daStoria: true }));

/* ---------------------------------------------------------------------
   Stanza della collezione
   --------------------------------------------------------------------- */
function disegnaCategoria() {
  const lista = pezziDi(corrente.cat);
  const k = CATEGORIE.indexOf(corrente.cat);
  const prossima = CATEGORIE[(k + 1) % CATEGORIE.length];
  $("#cat-nome").textContent = nomeCategoria(corrente.cat);
  $("#cat-lista").innerHTML = lista.map((g, i) =>
    `<li><button type="button" data-pezzo="${i}" aria-current="${i === corrente.indice}">${esc(g.nome)}</button></li>`).join("");
  $("#cat-prossima").setAttribute("href", "#/" + prossima);
  $("#cat-prossima-nome").textContent = nomeCategoria(prossima);
  testiPezzo();
}
function testiPezzo() {
  const lista = pezziDi(corrente.cat);
  const g = lista[corrente.indice];
  $("#cat-posizione").textContent = `${corrente.indice + 1} di ${lista.length}`;
  const titolo = $("#cat-pezzo");
  titolo.dataset.testo = g.nome;
  titolo.textContent = g.nome;
  $("#cat-materiali").textContent = descriviMateriali(g);
  $("#cat-unico").hidden = !g.pezzoUnico;
  $$("#cat-lista button").forEach((b, i) => b.setAttribute("aria-current", i === corrente.indice));
  if (!$("#dettagli").hidden) riempiDettagli();
}
function mostraPezzo(i, verso) {
  const lista = pezziDi(corrente.cat);
  corrente.indice = i;
  const g = lista[i];
  history.replaceState(null, "", percorso({ stanza: "categoria", cat: corrente.cat, pezzo: g.id }));
  const titolo = $("#cat-pezzo");
  if (gsap && !riduci) {
    const vecchie = $$(".lettera", titolo);
    gsap.to([vecchie, "#cat-materiali", "#cat-unico"], {
      yPercent: -110 * verso, opacity: 0, duration: 0.35, stagger: 0.008, ease: "power2.in",
      onComplete: () => {
        testiPezzo();
        const nuove = dividi(titolo);
        gsap.fromTo(nuove, { yPercent: 115 * verso }, { yPercent: 0, duration: 0.9, stagger: 0.03, ease: "power4.out" });
        gsap.fromTo(["#cat-materiali", "#cat-unico"], { yPercent: 60 * verso, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, delay: 0.15, ease: "power3.out" });
      }
    });
  } else testiPezzo();
  palco.mostra(g.arte, "gira");
}
function passo(verso) {
  if (inTransizione) return;
  const lista = pezziDi(corrente.cat);
  const i = corrente.indice + verso;
  const k = CATEGORIE.indexOf(corrente.cat);
  if (i >= lista.length) {
    vai("#/" + CATEGORIE[(k + 1) % CATEGORIE.length], { x: window.innerWidth / 2, y: window.innerHeight });
  } else if (i < 0) {
    vai("#/" + CATEGORIE[(k - 1 + CATEGORIE.length) % CATEGORIE.length], { x: window.innerWidth / 2, y: 0 }, { ultimo: true });
  } else mostraPezzo(i, verso);
}
$("#cat-lista").addEventListener("click", (e) => {
  const b = e.target.closest("[data-pezzo]");
  if (!b) return;
  const i = +b.dataset.pezzo;
  if (i !== corrente.indice) mostraPezzo(i, i > corrente.indice ? 1 : -1);
});
$("#pezzo-prec").addEventListener("click", () => passo(-1));
$("#pezzo-succ").addEventListener("click", () => passo(1));

/* Rotella, tastiera e dita */
let accumulo = 0, fermo = false;
function sopraUnaFinestra() { return !$("#menu").hidden || !$("#dettagli").hidden || !$("#informativa").hidden; }
window.addEventListener("wheel", (e) => {
  if (inTransizione || sopraUnaFinestra() || e.target.closest(".scorrevole")) return;
  if (corrente.stanza === "soglia") {
    if (e.deltaY > 25) vai("#/" + CATEGORIE[0], { x: window.innerWidth / 2, y: window.innerHeight });
    return;
  }
  if (corrente.stanza !== "categoria") return;
  accumulo += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  if (fermo || Math.abs(accumulo) < 45) return;
  passo(accumulo > 0 ? 1 : -1);
  accumulo = 0;
  fermo = true;
  setTimeout(() => { fermo = false; accumulo = 0; }, 950);
}, { passive: true });

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!$("#informativa").hidden) return chiudiInformativa();
    if (!$("#dettagli").hidden) return chiudiDettagli();
    if (!$("#menu").hidden) return chiudiMenu(true);
  }
  if (inTransizione || sopraUnaFinestra()) return;
  const campo = e.target.closest("input, textarea, select, [contenteditable]");
  if (campo) return;
  if (corrente.stanza === "categoria") {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); passo(1); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); passo(-1); }
  } else if (corrente.stanza === "soglia" && (e.key === "ArrowDown" || e.key === "PageDown")) {
    vai("#/" + CATEGORIE[0], null);
  }
});

(function dita() {
  let x0 = null, y0 = null;
  window.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  window.addEventListener("touchend", (e) => {
    if (x0 === null || inTransizione || sopraUnaFinestra() || e.target.closest(".scorrevole")) { x0 = null; return; }
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dy) < 60 || Math.abs(dy) < Math.abs(dx) * 1.2) return;
    if (corrente.stanza === "soglia" && dy < 0) vai("#/" + CATEGORIE[0], { x: window.innerWidth / 2, y: window.innerHeight });
    else if (corrente.stanza === "categoria") passo(dy < 0 ? 1 : -1);
  }, { passive: true });
})();

/* ---------------------------------------------------------------------
   Pannello dei dettagli
   --------------------------------------------------------------------- */
const dettagli = $("#dettagli");
let origineDettagli = null;
function riempiDettagli() {
  const g = pezziDi(corrente.cat)[corrente.indice];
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
  dettagli.hidden = false;
  palco.applicaLayout(layoutPer("categoria", "dettagli"), 1.1);
  if (gsap && !riduci) {
    gsap.fromTo(dettagli, mobile() ? { yPercent: 100 } : { xPercent: 100 }, { xPercent: 0, yPercent: 0, duration: 0.9, ease: "power4.out" });
    gsap.fromTo($$(".dettagli-corpo > *", dettagli), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.25, stagger: 0.05, ease: "power3.out" });
    gsap.to(".cat-info, .cat-prossima, .suggerimento", { opacity: 0, x: -20, duration: 0.5 });
  }
  $("#dettagli-chiudi").focus({ preventScroll: true });
}
function chiudiDettagli(subito) {
  const fine = () => {
    dettagli.hidden = true;
    gsap && gsap.set(".cat-info, .cat-prossima, .suggerimento", { clearProps: "opacity,transform" });
    if (!subito && origineDettagli) origineDettagli.focus({ preventScroll: true });
  };
  if (!subito) palco.applicaLayout(layoutPer(corrente.stanza), 1);
  if (gsap && !riduci && !subito) {
    gsap.to(".cat-info, .cat-prossima, .suggerimento", { opacity: 1, x: 0, duration: 0.6, delay: 0.3 });
    gsap.to(dettagli, Object.assign(mobile() ? { yPercent: 100 } : { xPercent: 100 }, { duration: 0.6, ease: "power3.in", onComplete: fine }));
  } else fine();
}
$("#apri-dettagli").addEventListener("click", apriDettagli);
$("#dettagli-chiudi").addEventListener("click", () => chiudiDettagli());
function personalizza(e) {
  const g = pezziDi(corrente.cat)[corrente.indice];
  vai("#/su-misura", { x: e.clientX || window.innerWidth / 2, y: e.clientY || window.innerHeight / 2 }, { prima: () => misura.precompila(g) });
}
$("#dettagli-personalizza").addEventListener("click", personalizza);
$("#cat-personalizza").addEventListener("click", personalizza);

/* ---------------------------------------------------------------------
   Menu a tutto schermo con anteprima 3D
   --------------------------------------------------------------------- */
const menu = $("#menu");
const tastoMenu = $("#tasto-menu");
let anteprimaTimer = null, specPrimaDelMenu = null;
$("#menu-categorie").innerHTML = D.categorie.map((c) =>
  `<li><a href="#/${c.id}" data-vai data-categoria="${c.id}">${esc(c.nome)}<sup>${pezziDi(c.id).length}</sup></a></li>`).join("");
$("#menu-piede").innerHTML = `<a href="mailto:${esc(C.contatti.email)}">${esc(C.contatti.email)}</a><a href="tel:${esc(C.contatti.telefono.replace(/[^\d+]/g, ""))}">${esc(C.contatti.telefono)}</a>`;

function apriMenu() {
  if (inTransizione) return;
  specPrimaDelMenu = palco.chiave || null;
  menu.hidden = false;
  document.body.classList.add("menu-aperto");
  tastoMenu.setAttribute("aria-expanded", "true");
  $(".tasto-menu-testo", tastoMenu).textContent = "Chiudi";
  $$("#menu-categorie a").forEach((a) => a.classList.toggle("corrente", corrente.stanza === "categoria" && a.dataset.categoria === corrente.cat));
  if (!mobile()) palco.applicaLayout(layoutPer(null, "menu"), 1.1);
  $("#menu-anteprima-nome").textContent = "";
  if (gsap && !riduci) {
    gsap.fromTo(".menu-pannello", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.9, ease: "power4.inOut" });
    gsap.fromTo("#menu-categorie a", { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, delay: 0.3, stagger: 0.05, ease: "power3.out", clearProps: "transform,opacity" });
    gsap.fromTo([".menu-gruppo", ".menu-altro", ".menu-piede"], { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 0.55, stagger: 0.08 });
  }
  const primo = $("#menu-categorie a");
  if (primo) primo.focus({ preventScroll: true });
}
function chiudiMenu(ripristina) {
  clearTimeout(anteprimaTimer);
  const fine = () => {
    menu.hidden = true;
    document.body.classList.remove("menu-aperto");
    tastoMenu.setAttribute("aria-expanded", "false");
    $(".tasto-menu-testo", tastoMenu).textContent = "Menu";
  };
  if (ripristina) {
    if (specPrimaDelMenu && palco.chiave !== specPrimaDelMenu) palco.mostra(JSON.parse(specPrimaDelMenu), "gira");
    palco.applicaLayout(layoutPer(corrente.stanza, !dettagli.hidden ? "dettagli" : null), 1);
    if (gsap && !riduci) {
      gsap.to(".menu-pannello", { clipPath: "inset(0 100% 0 0)", duration: 0.7, ease: "power4.inOut", onComplete: () => { fine(); gsap.set(".menu-pannello", { clearProps: "clipPath" }); } });
      return;
    }
  }
  fine();
}
tastoMenu.addEventListener("click", () => (menu.hidden ? apriMenu() : chiudiMenu(true)));
$("#menu-anteprima").addEventListener("click", () => chiudiMenu(true));
function anteprima(cat) {
  clearTimeout(anteprimaTimer);
  anteprimaTimer = setTimeout(() => {
    if (menu.hidden || mobile()) return;
    const g = pezziDi(cat)[0];
    palco.mostra(g.arte, "gira");
    const nome = $("#menu-anteprima-nome");
    nome.textContent = `${nomeCategoria(cat)}: ${g.nome}`;
    if (gsap && !riduci) gsap.fromTo(nome, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6 });
  }, 140);
}
$("#menu-categorie").addEventListener("pointerover", (e) => { const a = e.target.closest("[data-categoria]"); if (a) anteprima(a.dataset.categoria); });
$("#menu-categorie").addEventListener("focusin", (e) => { const a = e.target.closest("[data-categoria]"); if (a) anteprima(a.dataset.categoria); });
menu.addEventListener("keydown", (e) => {
  if (e.key !== "Tab") return;
  const f = $$("a[href], button", menu).concat([tastoMenu]);
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
});

/* ---------------------------------------------------------------------
   Bottega: il ramo cresce mentre leggi
   --------------------------------------------------------------------- */
(function bottega() {
  const S = D.storia;
  $("#chi-titolo").textContent = S.titolo;
  $("#chi-paragrafi").innerHTML = S.paragrafi.map((p) => `<p>${esc(p)}</p>`).join("");
  $("#chi-citazione").textContent = S.citazione;
  $("#chi-firma").textContent = S.firma;
  const romani = ["I", "II", "III", "IV", "V", "VI", "VII"];
  $("#fasi").innerHTML = D.processo.map((f, i) => `<li><span class="fase-numero" aria-hidden="true">${romani[i] || i + 1}</span><div><h4 class="fase-titolo"><span class="visivamente-nascosto">Fase ${i + 1}: </span>${esc(f.titolo)}</h4><p class="fase-testo">${esc(f.testo)}</p></div></li>`).join("");
  $("#tappe").innerHTML = D.cronologia.map((t) => `<li><span class="tappa-anno">${esc(t.anno)}</span><div><h4 class="tappa-titolo">${esc(t.titolo)}</h4><p class="tappa-testo">${esc(t.testo)}</p></div></li>`).join("");
  const scorri = $("#bottega-scorri");
  scorri.addEventListener("scroll", aggiornaBottega, { passive: true });
  if ("IntersectionObserver" in window && gsap && !riduci) {
    const io = new IntersectionObserver((voci) => voci.forEach((v) => {
      if (!v.isIntersecting) return;
      io.unobserve(v.target);
      gsap.fromTo(v.target, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" });
    }), { root: scorri, threshold: 0.2 });
    $$(".fasi li, .tappe li, .capitolo-titolo, .capitolo-fine", scorri).forEach((el) => { el.style.opacity = 0; io.observe(el); });
  }
})();
function aggiornaBottega() {
  const s = $("#bottega-scorri");
  const p = s.scrollTop / Math.max(1, s.scrollHeight - s.clientHeight);
  $("#bottega-barra").style.transform = `scaleY(${p.toFixed(3)})`;
  if (corrente.stanza === "bottega") palco.crescita(riduci ? 1 : 0.1 + 0.9 * Math.min(1, p * 1.15));
}

/* ---------------------------------------------------------------------
   Contatti
   --------------------------------------------------------------------- */
(function contatti() {
  const c = C.contatti;
  const em = $("#contatto-email"); em.textContent = c.email; em.href = "mailto:" + c.email;
  const tel = $("#contatto-telefono"); tel.innerHTML = esc(c.telefono).replace(/^\+/, '<span class="segno-piu">+</span>'); tel.href = "tel:" + c.telefono.replace(/[^\d+]/g, "");
  $("#contatto-whatsapp").href = "https://wa.me/" + String(c.whatsapp).replace(/\D/g, "");
  $("#contatto-indirizzo").textContent = c.indirizzo;
  $("#contatto-mappa").href = c.mappa;
  $("#contatto-orari").innerHTML = c.orari.map((o) => `<li>${esc(o)}</li>`).join("");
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

/* Informativa */
const informativa = $("#informativa");
let origineInformativa = null;
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-informativa]")) return;
  e.preventDefault();
  origineInformativa = document.activeElement;
  informativa.hidden = false;
  $("#informativa-chiudi").focus();
});
function chiudiInformativa() { informativa.hidden = true; if (origineInformativa) origineInformativa.focus(); }
$("#informativa-chiudi").addEventListener("click", chiudiInformativa);
informativa.addEventListener("click", (e) => { if (e.target === informativa) chiudiInformativa(); });

/* ---------------------------------------------------------------------
   Cursore
   --------------------------------------------------------------------- */
if (puntatoreFine && !riduci) {
  const cur = $("#cursore"), et = $("#cursore-etichetta");
  const pos = { x: -100, y: -100, tx: -100, ty: -100 };
  window.addEventListener("pointermove", (e) => { pos.tx = e.clientX; pos.ty = e.clientY; cur.classList.add("visibile"); }, { passive: true });
  document.addEventListener("pointerleave", () => cur.classList.remove("visibile"));
  document.addEventListener("pointerover", (e) => {
    const interattivo = e.target.closest("a, button, label, input, select, textarea");
    cur.classList.toggle("mano", !!interattivo);
    const ruota = !interattivo && e.target === canvasPalco && corrente.stanza === "categoria";
    cur.classList.toggle("grande", ruota);
    et.textContent = ruota ? "Ruota" : "";
  });
  (function segui() {
    pos.x += (pos.tx - pos.x) * 0.2;
    pos.y += (pos.ty - pos.y) * 0.2;
    cur.style.transform = `translate(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px)`;
    requestAnimationFrame(segui);
  })();
}

/* Ridimensionamento */
let timerRid;
window.addEventListener("resize", () => {
  clearTimeout(timerRid);
  timerRid = setTimeout(() => palco.applicaLayout(layoutPer(corrente.stanza, !dettagli.hidden ? "dettagli" : (!menu.hidden && !mobile() ? "menu" : null)), 0.6), 150);
});

/* ---------------------------------------------------------------------
   Avvio
   --------------------------------------------------------------------- */
misura = avviaMisura({ palco, esc, attiva: () => corrente.stanza === "su-misura" });

(async function avvio() {
  const t0 = performance.now();
  const r = analizza(location.hash);
  await entraStanza(r);
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  await fotogramma();
  const attesa = riduci ? 0 : Math.max(0, 1500 - (performance.now() - t0));
  await new Promise((ok) => setTimeout(ok, attesa));
  const car = $("#caricamento");
  if (gsap && !riduci) gsap.to(car, { opacity: 0, duration: 0.5, onComplete: () => car.remove() });
  else car.remove();
  document.body.classList.remove("in-caricamento");
  const rivelato = velo.rivela();
  ingresso(r);
  await rivelato;
  window.CORALLIERE_PRONTO = true;
})();
