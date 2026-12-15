/* ==========================================================================
   Il Coralliere — regia del sito
   Stanze a tutto schermo (soglia, collezioni, su misura, bottega, contatti)
   con un palcoscenico 3D condiviso. Ogni stanza ha una "finestra" nella sua
   griglia: il gioiello viene inquadrato lì dentro, così non copre mai i testi.
   ========================================================================== */
import { Palco, supportaWebGL } from "./palco.js";
import { avviaMisura } from "./misura.js";

const D = window.CORALLIERE_DATA;
const C = window.CORALLIERE_CONFIG;
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const riduci = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const attesa = (ms) => new Promise((ok) => setTimeout(ok, riduci ? 0 : ms));
const fotogramma = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));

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

/* La cronologia del browser può essere bloccata (anteprime, iframe):
   in quel caso il sito continua a funzionare senza aggiornare l'indirizzo. */
function scriviIndirizzo(hash, sostituisci) {
  try {
    if (location.hash === hash) return;
    if (sostituisci) history.replaceState(null, "", hash); else history.pushState(null, "", hash);
  } catch (e) { /* indirizzo non modificabile qui */ }
}

/* ---------------------------------------------------------------------
   Palcoscenico: 3D, oppure illustrazioni SVG se WebGL non c'è
   --------------------------------------------------------------------- */
class PalcoRipiego {
  constructor(el) {
    this.el = el;
    el.hidden = false;
    this.giro = { attivo: false };
    this.chiave = "";
  }
  mostra(spec) {
    this.chiave = JSON.stringify(spec);
    const s = spec.tipo === "corallo" ? { tipo: "fase", n: 1 } : spec;
    this.el.innerHTML = window.CoralArt.render(s, { seme: "ripiego" });
    return Promise.resolve();
  }
  inquadra(finestra) {
    if (!finestra) return;
    const r = finestra.getBoundingClientRect();
    const h = Math.min(r.height, r.width * 1.25) * 0.92, w = h * 0.8;
    Object.assign(this.el.style, { width: w + "px", height: h + "px", left: r.left + (r.width - w) / 2 + "px", top: r.top + (r.height - h) / 2 + "px" });
  }
  istantanea() { return null; }
}

const canvasPalco = $("#palco");
let palco = null;
try { if (supportaWebGL()) palco = new Palco(canvasPalco); } catch (e) { console.warn("WebGL non disponibile:", e); palco = null; }
function passaAlRipiego() {
  canvasPalco.hidden = true;
  const vecchio = palco;
  palco = new PalcoRipiego($("#ripiego"));
  if (vecchio && vecchio.chiave) palco.mostra(JSON.parse(vecchio.chiave));
  inquadra();
}
if (palco) {
  palco.abilitaTrascinamento(canvasPalco);
  palco.suPerdita = passaAlRipiego;
} else {
  canvasPalco.hidden = true;
  palco = new PalcoRipiego($("#ripiego"));
}
const tela = () => (canvasPalco.hidden ? $("#ripiego") : canvasPalco);

/* ---------------------------------------------------------------------
   Stato, percorsi, inquadratura
   --------------------------------------------------------------------- */
const corrente = { stanza: null, cat: null, indice: 0 };
let occupato = false, richiestaInAttesa = null, misura = null;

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
const sezione = (nome) => $(`.stanza[data-stanza="${nome}"]`);

function finestraAttiva() {
  if (!$("#menu").hidden && window.getComputedStyle($("#menu-anteprima")).display !== "none") return $("#menu-finestra");
  const s = sezione(corrente.stanza);
  return s ? $("[data-finestra]", s) : null;
}
function inquadra(durata) { palco.inquadra(finestraAttiva(), durata); }

/* ---------------------------------------------------------------------
   Ingresso nelle stanze
   --------------------------------------------------------------------- */
async function entraStanza(r) {
  corrente.stanza = r.stanza;
  document.body.dataset.stanza = r.stanza;
  document.body.dataset.tema = TEMI[r.stanza];
  $$(".stanza").forEach((s) => { s.hidden = s.dataset.stanza !== r.stanza; });
  palco.giro.attivo = true;
  let spec;
  if (r.stanza === "soglia") {
    spec = { tipo: "corallo", seme: 7, livelli: 5, tronchi: 3, spessore: 0.062, dimensione: 2.2, senzaOmbra: true };
  } else if (r.stanza === "categoria") {
    corrente.cat = r.cat;
    const lista = pezziDi(r.cat);
    let i = r.pezzo ? lista.findIndex((g) => g.id === r.pezzo) : 0;
    if (r.ultimo) i = lista.length - 1;
    corrente.indice = Math.max(0, i);
    disegnaCategoria();
    spec = lista[corrente.indice].arte;
  } else if (r.stanza === "su-misura") {
    misura.attiva();
    spec = misura.spec();
  } else if (r.stanza === "bottega") {
    $("#bottega-scorri").scrollTop = 0;
    spec = { tipo: "corallo", seme: 19, livelli: 5, tronchi: 1, lunghezza: 0.72, spessore: 0.06, dimensione: 2.2, senzaOmbra: true };
  } else {
    const cornetto = D.gioielli.find((g) => g.arte.stile === "cornetto") || D.gioielli[0];
    spec = Object.assign({}, cornetto.arte, { senzaCatena: true, dimensione: 1.9 });
  }
  await palco.mostra(spec, "subito");
  await fotogramma();
  inquadra(0);
  const nomi = { soglia: "Inizio", categoria: nomeCategoria(r.cat), "su-misura": "Su misura", bottega: "La bottega", contatti: "Contatti" };
  $("#annuncio").textContent = nomi[r.stanza];
  document.title = r.stanza === "soglia" ? "Il Coralliere — Gioielli in corallo e pietre preziose" : `${nomi[r.stanza]} — Il Coralliere`;
}

/* Cambio di stanza con dissolvenza morbida */
async function vai(hash, opz) {
  const o = opz || {};
  const r = analizza(hash);
  if (o.ultimo) r.ultimo = true;
  if (occupato) { richiestaInAttesa = [hash, o]; return; }
  const stessa = r.stanza === corrente.stanza && (r.stanza !== "categoria" || r.cat === corrente.cat);
  if (stessa && !o.forza) {
    if (!$("#menu").hidden) chiudiMenu(true);
    if (!$("#dettagli").hidden && !o.prima) chiudiDettagli();
    if (o.prima) o.prima();
    if (r.stanza === "categoria" && r.pezzo) {
      const i = pezziDi(r.cat).findIndex((g) => g.id === r.pezzo);
      if (i >= 0 && i !== corrente.indice) mostraPezzo(i);
    }
    return;
  }
  occupato = true;
  const body = document.body;
  try {
    body.classList.add("in-uscita");
    await attesa(280);
    if (!$("#menu").hidden) chiudiMenu(false);
    if (!$("#dettagli").hidden) chiudiDettagli(true);
    if (o.prima) o.prima();
    if (!o.daStoria) scriviIndirizzo(percorso(r));
    body.classList.add("in-entrata");
    body.classList.remove("in-uscita");
    await entraStanza(r);
    void body.offsetWidth;
    body.classList.remove("in-entrata");
    if (palco.oggetto && window.gsap && !riduci) {
      palco.oggetto.scale.setScalar(0.94);
      window.gsap.to(palco.oggetto.scale, { x: 1, y: 1, z: 1, duration: 0.8, ease: "power3.out" });
    }
    const titolo = $("[tabindex='-1']", sezione(r.stanza));
    if (titolo) titolo.focus({ preventScroll: true });
  } catch (e) {
    console.error(e);
  } finally {
    body.classList.remove("in-uscita", "in-entrata");
    occupato = false;
    if (richiestaInAttesa) { const [h, oo] = richiestaInAttesa; richiestaInAttesa = null; vai(h, oo); }
  }
}

document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href^='#/']");
  if (!a) return;
  e.preventDefault();
  vai(a.getAttribute("href"));
});
window.addEventListener("popstate", () => vai(location.hash, { daStoria: true }));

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
  $("#cat-pezzo").textContent = g.nome;
  $("#cat-materiali").textContent = descriviMateriali(g);
  $("#cat-unico").hidden = !g.pezzoUnico;
  $$("#cat-lista button").forEach((b, i) => {
    b.setAttribute("aria-current", i === corrente.indice);
    if (i === corrente.indice) {
      const lista = b.closest(".cat-lista");
      const sx = b.offsetLeft - lista.offsetLeft, dx = sx + b.offsetWidth;
      if (sx < lista.scrollLeft) lista.scrollLeft = sx;
      else if (dx > lista.scrollLeft + lista.clientWidth) lista.scrollLeft = dx - lista.clientWidth;
    }
  });
  $("#pezzo-prec").disabled = false;
  $("#pezzo-succ").disabled = false;
  if (!$("#dettagli").hidden) riempiDettagli();
}

let cambioPezzo = 0;
async function mostraPezzo(i) {
  const lista = pezziDi(corrente.cat);
  if (!lista[i]) return;
  corrente.indice = i;
  const turno = ++cambioPezzo;
  const g = lista[i];
  scriviIndirizzo(percorso({ stanza: "categoria", cat: corrente.cat, pezzo: g.id }), true);
  const testi = $("#cat-testi");
  testi.classList.add("sfuma");
  tela().classList.add("sfuma");
  await attesa(200);
  if (turno !== cambioPezzo) return;
  testiPezzo();
  palco.mostra(g.arte, "entra");
  testi.classList.remove("sfuma");
  tela().classList.remove("sfuma");
}
// sicurezza: dopo ogni cambio la tela torna sempre visibile
function ripristinaVisibilita() {
  $("#cat-testi").classList.remove("sfuma");
  tela().classList.remove("sfuma");
}
function passo(verso) {
  const lista = pezziDi(corrente.cat);
  const i = (corrente.indice + verso + lista.length) % lista.length;
  mostraPezzo(i).finally(() => setTimeout(() => { if (!occupato) ripristinaVisibilita(); }, 50));
}
$("#cat-lista").addEventListener("click", (e) => {
  const b = e.target.closest("[data-pezzo]");
  if (!b) return;
  const i = +b.dataset.pezzo;
  if (i !== corrente.indice) mostraPezzo(i).finally(() => setTimeout(ripristinaVisibilita, 50));
});
$("#pezzo-prec").addEventListener("click", () => passo(-1));
$("#pezzo-succ").addEventListener("click", () => passo(1));

/* Tastiera */
const finestraAperta = () => !$("#menu").hidden || !$("#dettagli").hidden || !$("#informativa").hidden;
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!$("#informativa").hidden) return chiudiInformativa();
    if (!$("#dettagli").hidden) return chiudiDettagli();
    if (!$("#menu").hidden) return chiudiMenu(true);
  }
  if (occupato || finestraAperta() || e.target.closest("input, textarea, select")) return;
  if (corrente.stanza === "categoria") {
    if (e.key === "ArrowRight") { e.preventDefault(); passo(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); passo(-1); }
  }
});

/* ---------------------------------------------------------------------
   Scheda dei dettagli
   --------------------------------------------------------------------- */
const dettagli = $("#dettagli"), velatura = $("#velatura");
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
  $(".dettagli-corpo", dettagli).scrollTop = 0;
  dettagli.classList.add("fuori"); velatura.classList.add("fuori");
  dettagli.hidden = false; velatura.hidden = false;
  void dettagli.offsetWidth;
  dettagli.classList.remove("fuori"); velatura.classList.remove("fuori");
  $("#dettagli-chiudi").focus({ preventScroll: true });
}
function chiudiDettagli(subito) {
  if (dettagli.hidden) return;
  const fine = () => {
    dettagli.hidden = true; velatura.hidden = true;
    if (!subito && origineDettagli && document.contains(origineDettagli)) origineDettagli.focus({ preventScroll: true });
  };
  if (subito || riduci) return fine();
  dettagli.classList.add("fuori"); velatura.classList.add("fuori");
  setTimeout(fine, 420);
}
$("#apri-dettagli").addEventListener("click", apriDettagli);
$("#dettagli-chiudi").addEventListener("click", () => chiudiDettagli());
velatura.addEventListener("click", () => chiudiDettagli());
function personalizza() {
  const g = pezziDi(corrente.cat)[corrente.indice];
  vai("#/su-misura", { prima: () => misura.precompila(g) });
}
$("#dettagli-personalizza").addEventListener("click", personalizza);
$("#cat-personalizza").addEventListener("click", personalizza);
dettagli.addEventListener("keydown", (e) => intrappolaFocus(e, dettagli));

function intrappolaFocus(e, contenitore, extra) {
  if (e.key !== "Tab") return;
  const f = $$("a[href], button:not([disabled]), input, select, textarea", contenitore).filter((el) => el.offsetParent !== null).concat(extra || []);
  if (!f.length) return;
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
}

/* ---------------------------------------------------------------------
   Menu
   --------------------------------------------------------------------- */
const menu = $("#menu"), tastoMenu = $("#tasto-menu");
let anteprimaTimer = null, specPrimaDelMenu = null, turnoAnteprima = 0;
$("#menu-categorie").innerHTML = D.categorie.map((c) =>
  `<li><a href="#/${c.id}" data-categoria="${c.id}">${esc(c.nome)}<sup>${pezziDi(c.id).length}</sup></a></li>`).join("");
$("#menu-piede").innerHTML = `<a href="mailto:${esc(C.contatti.email)}">${esc(C.contatti.email)}</a><a href="tel:${esc(C.contatti.telefono.replace(/[^\d+]/g, ""))}">${esc(C.contatti.telefono)}</a>`;

function apriMenu() {
  if (occupato || !menu.hidden) return;
  if (!dettagli.hidden) chiudiDettagli(true);
  specPrimaDelMenu = palco.chiave || null;
  menu.classList.add("entrando");
  menu.hidden = false;
  document.body.classList.add("menu-aperto");
  tastoMenu.setAttribute("aria-expanded", "true");
  $(".tasto-menu-testo", tastoMenu).textContent = "Chiudi";
  $$("#menu-categorie a").forEach((a) => a.classList.toggle("corrente", corrente.stanza === "categoria" && a.dataset.categoria === corrente.cat));
  $("#menu-anteprima-nome").textContent = "";
  void menu.offsetWidth;
  menu.classList.remove("entrando");
  requestAnimationFrame(() => inquadra(0.7));
  const primo = $("#menu-categorie a");
  if (primo) primo.focus({ preventScroll: true });
}
function chiudiMenu(ripristina) {
  if (menu.hidden) return;
  clearTimeout(anteprimaTimer);
  turnoAnteprima++;
  menu.hidden = true;
  document.body.classList.remove("menu-aperto");
  tastoMenu.setAttribute("aria-expanded", "false");
  $(".tasto-menu-testo", tastoMenu).textContent = "Menu";
  tela().classList.remove("sfuma");
  if (ripristina) {
    if (specPrimaDelMenu && palco.chiave !== specPrimaDelMenu) palco.mostra(JSON.parse(specPrimaDelMenu), "entra");
    inquadra(0.6);
    tastoMenu.focus({ preventScroll: true });
  }
}
tastoMenu.addEventListener("click", () => (menu.hidden ? apriMenu() : chiudiMenu(true)));
$("#menu-anteprima").addEventListener("click", () => chiudiMenu(true));
function anteprima(cat) {
  clearTimeout(anteprimaTimer);
  anteprimaTimer = setTimeout(async () => {
    if (menu.hidden || window.getComputedStyle($("#menu-anteprima")).display === "none") return;
    const g = pezziDi(cat)[0];
    const spec = JSON.stringify(g.arte);
    if (palco.chiave === spec) return;
    const turno = ++turnoAnteprima;
    tela().classList.add("sfuma");
    await attesa(180);
    if (turno !== turnoAnteprima || menu.hidden) { if (turno === turnoAnteprima) tela().classList.remove("sfuma"); return; }
    palco.mostra(g.arte, "entra");
    $("#menu-anteprima-nome").textContent = `${nomeCategoria(cat)}: ${g.nome}`;
    tela().classList.remove("sfuma");
  }, 120);
}
$("#menu-categorie").addEventListener("pointerover", (e) => { const a = e.target.closest("[data-categoria]"); if (a) anteprima(a.dataset.categoria); });
$("#menu-categorie").addEventListener("focusin", (e) => { const a = e.target.closest("[data-categoria]"); if (a) anteprima(a.dataset.categoria); });
menu.addEventListener("keydown", (e) => intrappolaFocus(e, menu, [tastoMenu]));

/* ---------------------------------------------------------------------
   Bottega e contatti
   --------------------------------------------------------------------- */
(function bottega() {
  const S = D.storia;
  $("#chi-titolo").textContent = S.titolo;
  $("#chi-paragrafi").innerHTML = S.paragrafi.map((p) => `<p>${esc(p)}</p>`).join("");
  $("#chi-citazione").textContent = S.citazione;
  $("#chi-firma").textContent = S.firma;
  const romani = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
  $("#fasi").innerHTML = D.processo.map((f, i) => `<li><span class="elenco-numero" aria-hidden="true">${romani[i] || i + 1}</span><div><h4 class="elenco-titolo"><span class="visivamente-nascosto">Fase ${i + 1}: </span>${esc(f.titolo)}</h4><p class="elenco-testo">${esc(f.testo)}</p></div></li>`).join("");
  $("#tappe").innerHTML = D.cronologia.map((t) => `<li><span class="elenco-numero">${esc(t.anno)}</span><div><h4 class="elenco-titolo">${esc(t.titolo)}</h4><p class="elenco-testo">${esc(t.testo)}</p></div></li>`).join("");
})();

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

/* Ridimensionamento e scorrimento: il gioiello resta nella sua finestra */
let timerRid;
window.addEventListener("resize", () => {
  inquadra(0);
  clearTimeout(timerRid);
  timerRid = setTimeout(() => inquadra(0), 200);
});
if (window.ResizeObserver) {
  const ro = new ResizeObserver(() => inquadra(0));
  $$("[data-finestra], #menu-finestra").forEach((f) => ro.observe(f));
}

/* ---------------------------------------------------------------------
   Avvio
   --------------------------------------------------------------------- */
misura = avviaMisura({
  palco: { mostra: (s, m) => palco.mostra(s, m), istantanea: (w, h) => palco.istantanea(w, h) },
  esc,
  attiva: () => corrente.stanza === "su-misura",
  aggiorna: async (spec) => {
    if (corrente.stanza !== "su-misura" || occupato) return;
    tela().classList.add("sfuma");
    await attesa(180);
    if (corrente.stanza === "su-misura") palco.mostra(spec, "entra");
    tela().classList.remove("sfuma");
  }
});

(async function avvio() {
  try {
    await entraStanza(analizza(location.hash));
    if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, attesa(2500)]);
    inquadra(0);
  } catch (e) {
    console.error(e);
  } finally {
    const car = $("#caricamento");
    car.classList.add("finito");
    setTimeout(() => car.remove(), 600);
    document.body.classList.remove("in-caricamento");
    window.CORALLIERE_PRONTO = true;
  }
})();
