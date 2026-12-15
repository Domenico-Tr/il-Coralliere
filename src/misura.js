/* ==========================================================================
   Il Coralliere — stanza "Su misura"
   Configuratore in 5 passaggi: il gioiello prende forma in 3D mentre si
   sceglie; all'invio si crea una scheda PDF (con la foto del modello 3D)
   che arriva al laboratorio via email grazie a FormSubmit.
   ========================================================================== */
const C = window.CORALLIERE_CONFIG;
const Arte = window.CoralArt;
const gsap = window.gsap;
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const riduci = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const TIPI = [
  { id: "anello", nome: "Anello", stili: [["cabochon", "Cabochon liscio"], ["ovale", "Ovale sfaccettato"], ["tondo", "Tondo sfaccettato"], ["smeraldo", "Rettangolare a gradini"]] },
  { id: "collana", nome: "Collana", stili: [["boule", "Filo di boule"], ["fili", "Più fili"], ["pendente", "Catena con pendente"]] },
  { id: "orecchini", nome: "Orecchini", stili: [["goccia", "A goccia"], ["pietra", "Pietra pendente"], ["rametto", "Rametti naturali"]] },
  { id: "bracciale", nome: "Bracciale", stili: [["boule", "Filo di boule"], ["rigido", "Rigido con pietre"]] },
  { id: "ciondolo", nome: "Ciondolo", stili: [["cornetto", "Cornetto"], ["ramo", "Ramo naturale"], ["stella", "Stella"], ["pietra", "Pietra singola"]] },
  { id: "spilla", nome: "Spilla", stili: [["ramo", "Ramo di corallo"], ["fiore", "Fiore"]] }
];
const PIETRE = [["corallo", "Corallo rosso", "corallo-rosso"], ["corallo-rosa", "Corallo pelle d'angelo", "corallo-rosa"], ["zaffiro", "Zaffiro blu", "zaffiro"], ["smeraldo", "Smeraldo", "smeraldo"]];
const CONTORNI = [["diamanti", "Piccoli diamanti"], ["corallo", "Boule di corallo"], ["zaffiri", "Zaffiri"], ["smeraldi", "Smeraldi"]];
const METALLI = [["oro-giallo", "Oro giallo", "18 kt"], ["oro-rosa", "Oro rosa", "18 kt"], ["oro-bianco", "Oro bianco", "18 kt"], ["argento", "Argento", "925"]];
const CONTATTI = ["Email", "Telefono", "WhatsApp"];
const nomeDi = (lista, id) => { const x = lista.find((v) => v[0] === id); return x ? x[1] : ""; };
const tipoDi = (id) => TIPI.find((t) => t.id === id) || TIPI[0];

export function avviaMisura({ palco, esc, attiva, aggiorna }) {
  const form = $("#configuratore");
  const passi = $$(".passo", form);
  const tastiPassi = $$("#passi button");

  const iniziale = () => ({
    tipo: "anello", stile: "cabochon", pietra: "corallo", contorno: [], metallo: "oro-giallo",
    budget: "", occasione: "", misura: "", data: "", descrizione: "", immagine: null,
    nome: "", email: "", telefono: "", citta: "", contatto: "Email", ispirazione: ""
  });
  let S = iniziale();
  let passo = 0, passoMassimo = 0, codice = nuovoCodice(), ultimoPdf = null;

  function nuovoCodice() {
    const r = Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[O0]/g, "7");
    return `CR-${new Date().getFullYear()}-${r}`;
  }

  /* ---------- Controlli ---------- */
  const scelta = (nome, valore, etichetta, tipo, icona) => {
    const id = `${nome}-${valore}`.replace(/\s+/g, "-").toLowerCase();
    return `<div class="scelta"><input type="${tipo || "radio"}" name="${nome}" id="${id}" value="${esc(valore)}"><label for="${id}">${icona || ""}<span>${esc(etichetta)}</span></label></div>`;
  };
  $("#scelta-tipo").innerHTML = TIPI.map((t) => scelta("tipo", t.id, t.nome)).join("");
  $("#scelta-pietra").innerHTML = PIETRE.map((p) => scelta("pietra", p[0], p[1], "radio", Arte.campione(p[2]))).join("");
  $("#scelta-contorno").innerHTML = CONTORNI.map((c) => scelta("contorno", c[0], c[1], "checkbox")).join("");
  $("#scelta-metallo").innerHTML = METALLI.map((m) => scelta("metallo", m[0], `${m[1]} ${m[2]}`, "radio", Arte.campione(m[0]))).join("");
  $("#scelta-contatto").innerHTML = CONTATTI.map((c) => scelta("contatto", c, c)).join("");

  function disegnaStili() {
    const t = tipoDi(S.tipo);
    if (!t.stili.some((s) => s[0] === S.stile)) S.stile = t.stili[0][0];
    $("#scelta-stile").innerHTML = t.stili.map((s) => scelta("stile", s[0], s[1])).join("");
    sincronizza();
  }
  function sincronizza() {
    const spunta = (n, v) => $$(`input[name="${n}"]`, form).forEach((i) => { i.checked = Array.isArray(v) ? v.indexOf(i.value) >= 0 : i.value === v; });
    spunta("tipo", S.tipo); spunta("stile", S.stile); spunta("pietra", S.pietra);
    spunta("contorno", S.contorno); spunta("metallo", S.metallo); spunta("contatto", S.contatto);
    $("#budget").value = S.budget; $("#occasione").value = S.occasione; $("#misura").value = S.misura;
    $("#data-consegna").value = S.data; $("#descrizione").value = S.descrizione;
    $("#conta-caratteri").textContent = S.descrizione.length;
    $("#nome").value = S.nome; $("#email").value = S.email; $("#telefono").value = S.telefono; $("#citta").value = S.citta;
  }

  /* ---------- Modello 3D ---------- */
  function spec() {
    const s = { tipo: S.tipo, pietra: S.pietra, metallo: S.metallo };
    const corallo = S.pietra.indexOf("corallo") === 0;
    const cont = S.contorno[0] || null;
    if (S.tipo === "anello") {
      s.taglio = corallo ? "cabochon" : S.stile;
      if (cont) s.contorno = cont;
    } else {
      s.stile = S.stile;
      s.taglio = corallo ? "cabochon" : "ovale";
      if (cont && (S.stile === "pendente" || S.stile === "pietra")) s.contorno = cont;
      if (S.tipo === "spilla" && S.stile === "fiore") s.centro = cont === "zaffiri" ? "zaffiro" : cont === "diamanti" ? "diamante" : cont === "corallo" ? "corallo" : "smeraldo";
      if (S.tipo === "spilla" && S.stile === "ramo" && cont) s.punte = cont === "zaffiri" ? "zaffiro" : cont === "smeraldi" ? "smeraldo" : "diamante";
    }
    return s;
  }
  let timerModello = null;
  function aggiornaModello() {
    clearTimeout(timerModello);
    timerModello = setTimeout(() => { if (attiva()) aggiorna(spec()); }, 90);
  }

  /* ---------- Riepilogo ---------- */
  const descrizioneGioiello = () => `${tipoDi(S.tipo).nome}, ${nomeDi(tipoDi(S.tipo).stili, S.stile).toLowerCase()}`;
  const descrizioneMetallo = () => { const m = METALLI.find((x) => x[0] === S.metallo); return m ? `${m[1]} ${m[2]}` : ""; };
  const descrizioneContorno = () => (S.contorno.length ? S.contorno.map((c) => nomeDi(CONTORNI, c)).join(", ") : "Nessuna");
  const dataLeggibile = (v) => { if (!v) return ""; const d = new Date(v + "T12:00:00"); return isNaN(d) ? v : d.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" }); };
  let precedenti = {};
  function aggiornaScheda() {
    $("#scheda-codice").textContent = codice;
    const voci = [["Gioiello", descrizioneGioiello()], ["Pietra", nomeDi(PIETRE, S.pietra)], ["Contorno", descrizioneContorno()], ["Metallo", descrizioneMetallo()], ["Budget", S.budget || "Da definire"]];
    const dl = $("#scheda-voci");
    if (!dl.children.length) dl.innerHTML = voci.map((v) => `<dt>${esc(v[0])}</dt><dd data-voce="${esc(v[0])}"></dd>`).join("");
    voci.forEach((v) => {
      const dd = $(`dd[data-voce="${v[0]}"]`, dl);
      if (!dd || dd.textContent === v[1]) return;
      dd.textContent = v[1];
      if (precedenti[v[0]] !== undefined && !riduci) { dd.classList.remove("cambiato"); void dd.offsetWidth; dd.classList.add("cambiato"); }
      precedenti[v[0]] = v[1];
    });
  }

  /* ---------- Passaggi ---------- */
  function valida(n, mostra) {
    let ok = true;
    const errore = (id, campo, msg) => {
      const e = $("#errore-" + id);
      if (e && mostra) e.textContent = msg || "";
      if (campo && mostra) campo.classList.toggle("non-valido", !!msg);
      if (msg) ok = false;
    };
    if (n === 3) errore("descrizione", $("#descrizione"), S.descrizione.trim().length < 10 ? "Scrivi almeno qualche parola sull'idea (minimo 10 caratteri)." : "");
    if (n === 4) {
      errore("nome", $("#nome"), S.nome.trim().length < 2 ? "Inserisci nome e cognome." : "");
      errore("email", $("#email"), /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(S.email.trim()) ? "" : "Inserisci un indirizzo email valido, ad esempio nome@esempio.it.");
      errore("consenso", null, $("#consenso").checked ? "" : "Per inviare la richiesta serve il consenso al trattamento dei dati.");
    }
    return ok;
  }
  function vaiAlPasso(n, verso) {
    if (n === passo) return;
    passi[passo].classList.remove("attivo");
    passo = n;
    passoMassimo = Math.max(passoMassimo, n);
    passi[n].classList.add("attivo");
    if (gsap && !riduci) gsap.fromTo(passi[n], { opacity: 0, x: (verso || 1) * 30 }, { opacity: 1, x: 0, duration: 0.5, ease: "power3.out", clearProps: "transform,opacity" });
    aggiornaTasti();
    $("#stato-invio").textContent = "";
    const t = $(".passo-titolo", passi[n]);
    if (t) { t.setAttribute("tabindex", "-1"); t.focus({ preventScroll: true }); }
    const pannello = form.closest(".misura-pannello");
    const top = form.offsetTop - 20;
    if (pannello && pannello.scrollTop > top) pannello.scrollTo({ top, behavior: riduci ? "auto" : "smooth" });
  }
  function aggiornaTasti() {
    tastiPassi.forEach((b, i) => {
      b.classList.toggle("fatto", i <= passoMassimo && i !== passo);
      if (i === passo) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.disabled = i > passoMassimo;
    });
    $("#indietro").hidden = passo === 0;
    $("#avanti").hidden = passo === passi.length - 1;
    $("#invia").hidden = passo !== passi.length - 1;
  }
  function azzeraPassi() {
    passi[passo].classList.remove("attivo");
    passo = 0; passoMassimo = 0;
    passi[0].classList.add("attivo");
    aggiornaTasti();
    $("#stato-invio").textContent = "";
  }
  $("#avanti").addEventListener("click", () => {
    if (!valida(passo, true)) { const e = $(".non-valido", passi[passo]); if (e) e.focus(); return; }
    vaiAlPasso(passo + 1, 1);
  });
  $("#indietro").addEventListener("click", () => vaiAlPasso(passo - 1, -1));
  tastiPassi.forEach((b, i) => b.addEventListener("click", () => {
    if (i > passoMassimo || (i > passo && !valida(passo, true))) return;
    vaiAlPasso(i, i > passo ? 1 : -1);
  }));

  form.addEventListener("change", (e) => {
    const t = e.target;
    let modello = false;
    if (t.name === "tipo") { S.tipo = t.value; disegnaStili(); modello = true; }
    else if (t.name === "stile") { S.stile = t.value; modello = true; }
    else if (t.name === "pietra") { S.pietra = t.value; modello = true; }
    else if (t.name === "metallo") { S.metallo = t.value; modello = true; }
    else if (t.name === "contorno") { S.contorno = $$('input[name="contorno"]:checked', form).map((i) => i.value); modello = true; }
    else if (t.name === "contatto") S.contatto = t.value;
    else if (t.id === "budget") S.budget = t.value;
    else if (t.id === "occasione") S.occasione = t.value;
    else if (t.id === "data-consegna") S.data = t.value;
    else if (t.id === "consenso" && t.checked) $("#errore-consenso").textContent = "";
    if (modello) aggiornaModello();
    aggiornaScheda();
  });
  form.addEventListener("input", (e) => {
    const t = e.target;
    const mappa = { misura: "misura", descrizione: "descrizione", nome: "nome", email: "email", telefono: "telefono", citta: "citta" };
    if (mappa[t.id]) {
      S[mappa[t.id]] = t.value;
      if (t.classList.contains("non-valido")) { t.classList.remove("non-valido"); const er = $("#errore-" + t.id); if (er) er.textContent = ""; }
    }
    if (t.id === "descrizione") $("#conta-caratteri").textContent = t.value.length;
    aggiornaScheda();
  });
  $("#data-consegna").min = new Date().toISOString().slice(0, 10);

  /* ---------- Immagine di ispirazione ---------- */
  const inputImg = $("#immagine"), carica = $("#carica");
  function leggi(file) {
    if (!file || !/^image\//.test(file.type)) return;
    if (file.size > 15 * 1024 * 1024) { $("#carica-testo").textContent = "L'immagine supera i 15 MB: scegline una più leggera."; return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1000 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      S.immagine = { dati: c.toDataURL("image/jpeg", 0.82), w: c.width, h: c.height };
      URL.revokeObjectURL(url);
      const a = $("#carica-anteprima"); a.src = S.immagine.dati; a.hidden = false;
      $("#carica-testo").textContent = file.name + " (clicca per cambiarla)";
    };
    img.src = url;
  }
  inputImg.addEventListener("change", () => leggi(inputImg.files[0]));
  ["dragenter", "dragover"].forEach((ev) => carica.addEventListener(ev, (e) => { e.preventDefault(); carica.classList.add("trascina"); }));
  ["dragleave", "drop"].forEach((ev) => carica.addEventListener(ev, () => carica.classList.remove("trascina")));
  carica.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer.files[0]) leggi(e.dataTransfer.files[0]); });

  /* ---------- PDF ---------- */
  /* jsPDF si carica solo quando serve: prima la copia nel sito, poi (se manca) quella pubblica */
  function caricaScript(src) {
    return new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => (window.jspdf ? ok(window.jspdf) : ko(new Error("jsPDF assente")));
      s.onerror = () => ko(new Error("jsPDF non caricato: " + src));
      document.head.appendChild(s);
    });
  }
  function caricaJsPDF() {
    if (window.jspdf) return Promise.resolve(window.jspdf);
    return caricaScript("assets/vendor/jspdf.umd.min.js")
      .catch(() => caricaScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"));
  }
  function svgSuTela(svg, g, w, h) {
    return new Promise((ok) => {
      const img = new Image();
      const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
      img.onload = () => { g.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url); ok(); };
      img.onerror = () => { URL.revokeObjectURL(url); ok(); };
      img.src = url;
    });
  }
  async function fotoGioiello() {
    const w = 720, h = 900;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    const sf = g.createRadialGradient(w * 0.5, h * 0.42, 20, w * 0.5, h * 0.5, h * 0.7);
    sf.addColorStop(0, "#FCF3EE"); sf.addColorStop(0.55, "#F3E1D7"); sf.addColorStop(1, "#E3C6B8");
    g.fillStyle = sf; g.fillRect(0, 0, w, h);
    let scatto = null;
    try { if (attiva()) { await palco.mostra(spec(), "subito"); scatto = palco.istantanea(w, h); } } catch (e) { scatto = null; }
    if (scatto) g.drawImage(scatto, 0, 0, w, h);
    else await svgSuTela(Arte.render(spec(), { seme: "scheda" }), g, w, h);
    return c.toDataURL("image/jpeg", 0.9);
  }

  async function creaPdf() {
    const { jsPDF } = await caricaJsPDF();
    const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
    const W = 210, M = 18;
    const blu = [11, 43, 60], corallo = [226, 68, 47], tenue = [74, 99, 113], oro = [232, 207, 154];
    const oggi = new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
    doc.setProperties({ title: `Richiesta su misura ${codice}`, author: S.nome || "Cliente", subject: "Il Coralliere - richiesta di gioiello su misura" });
    doc.setFillColor(...blu); doc.rect(0, 0, W, 44, "F");
    doc.setFillColor(...corallo); doc.rect(0, 44, W, 1.4, "F");
    doc.setTextColor(255, 255, 255); doc.setFont("times", "italic"); doc.setFontSize(30);
    doc.text("Il Coralliere", M, 24);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...oro);
    doc.text("Richiesta di gioiello su misura", M, 32);
    doc.setTextColor(255, 255, 255); doc.setFontSize(10);
    doc.text(`Scheda n. ${codice}`, W - M, 21, { align: "right" });
    doc.setFontSize(9); doc.setTextColor(...oro);
    doc.text(oggi, W - M, 28, { align: "right" });

    let y = 56;
    try { doc.addImage(await fotoGioiello(), "JPEG", M, y, 70, 87.5); } catch (e) { /* facoltativa */ }
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(...tenue);
    doc.text("Modello 3D indicativo creato dal configuratore", M, y + 92);

    const x2 = 98, larg2 = W - M - x2;
    doc.setFont("times", "italic"); doc.setFontSize(17); doc.setTextColor(...blu);
    doc.text("Il gioiello", x2, y + 5);
    let yy = y + 14;
    const righe = [
      ["Tipo e forma", descrizioneGioiello()], ["Pietra protagonista", nomeDi(PIETRE, S.pietra)],
      ["Pietre di contorno", descrizioneContorno()], ["Metallo", descrizioneMetallo()],
      ["Budget indicativo", S.budget || "Da definire insieme"], ["Occasione", S.occasione || "Non indicata"],
      ["Misura", S.misura || "Non indicata"], ["Da consegnare entro", dataLeggibile(S.data) || "Nessuna scadenza"]
    ];
    if (S.ispirazione) righe.unshift(["Ispirato a", S.ispirazione]);
    righe.forEach((r) => {
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.8); doc.setTextColor(...tenue);
      doc.text(r[0], x2, yy);
      doc.setFontSize(10.5); doc.setTextColor(...blu);
      const val = doc.splitTextToSize(String(r[1]), larg2);
      doc.text(val, x2, yy + 5);
      yy += 5 + val.length * 4.6 - 1.6;
      doc.setDrawColor(225, 214, 206); doc.setLineWidth(0.2); doc.line(x2, yy, W - M, yy);
      yy += 5.4;
    });
    y = Math.max(y + 100, yy + 6);
    const spazio = (n) => { if (y + n > 278) { doc.addPage(); y = 22; } };
    doc.setFont("times", "italic"); doc.setFontSize(17); doc.setTextColor(...blu);
    spazio(20);
    doc.text("L'idea del cliente", M, y);
    y += 8;
    doc.setFont("helvetica", "normal"); doc.setFontSize(10.5); doc.setTextColor(40, 56, 66);
    doc.splitTextToSize(S.descrizione.trim(), W - 2 * M).forEach((riga) => { spazio(6); doc.text(riga, M, y); y += 5.2; });
    y += 4;
    if (S.immagine) {
      const k = Math.min(80 / S.immagine.w, 70 / S.immagine.h);
      const iw = S.immagine.w * k, ih = S.immagine.h * k;
      spazio(ih + 14);
      doc.setFontSize(7.8); doc.setTextColor(...tenue);
      doc.text("Immagine di ispirazione allegata dal cliente", M, y);
      doc.addImage(S.immagine.dati, "JPEG", M, y + 3, iw, ih);
      y += ih + 12;
    }
    spazio(48);
    doc.setFillColor(251, 243, 238); doc.rect(M, y - 2, W - 2 * M, 40, "F");
    doc.setFont("times", "italic"); doc.setFontSize(15); doc.setTextColor(...blu);
    doc.text("Recapiti del cliente", M + 6, y + 7);
    [["Nome", S.nome], ["Email", S.email], ["Telefono", S.telefono || "Non indicato"], ["Città", S.citta || "Non indicata"], ["Preferisce", S.contatto]].forEach((r, i) => {
      const cx = M + 6 + (i % 2) * 86, cy = y + 16 + Math.floor(i / 2) * 9;
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.8); doc.setTextColor(...tenue);
      doc.text(r[0], cx, cy);
      doc.setFontSize(10.2); doc.setTextColor(...blu);
      doc.text(doc.splitTextToSize(String(r[1]), 76)[0], cx + 20, cy);
    });
    const tot = doc.getNumberOfPages();
    for (let p = 1; p <= tot; p++) {
      doc.setPage(p);
      doc.setDrawColor(...corallo); doc.setLineWidth(0.4); doc.line(M, 284, W - M, 284);
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.8); doc.setTextColor(...tenue);
      doc.text(`Il Coralliere   ${C.contatti.email}   ${C.contatti.telefono}`, M, 289);
      doc.text(`${codice}   pagina ${p} di ${tot}`, W - M, 289, { align: "right" });
    }
    return doc;
  }
  const nomeFile = () => {
    const n = (S.nome || "cliente").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
    return `il-coralliere-${codice}-${n}.pdf`;
  };

  /* ---------- Invio con FormSubmit ---------- */
  function campiEmail() {
    return {
      "_subject": `Nuova richiesta su misura ${codice} - ${S.nome}`, "_template": "table", "_captcha": "false", "_replyto": S.email,
      "Codice richiesta": codice, "Ispirato a": S.ispirazione || "-", "Gioiello": descrizioneGioiello(),
      "Pietra": nomeDi(PIETRE, S.pietra), "Pietre di contorno": descrizioneContorno(), "Metallo": descrizioneMetallo(),
      "Budget": S.budget || "Da definire", "Occasione": S.occasione || "-", "Misura": S.misura || "-",
      "Entro il": dataLeggibile(S.data) || "-", "Descrizione": S.descrizione.trim(), "Nome": S.nome, "email": S.email,
      "Telefono": S.telefono || "-", "Citta": S.citta || "-", "Contatto preferito": S.contatto
    };
  }
  function invia(blob) {
    const dest = (C.aliasFormSubmit || C.emailRichieste || "").trim();
    if (!dest) return Promise.resolve({ demo: true });
    const file = new File([blob], nomeFile(), { type: "application/pdf" });
    const campi = campiEmail();
    const f = document.createElement("form");
    f.action = "https://formsubmit.co/" + dest; f.method = "POST"; f.enctype = "multipart/form-data"; f.target = "invio-richiesta"; f.hidden = true;
    Object.keys(campi).forEach((k) => { const i = document.createElement("input"); i.type = "hidden"; i.name = k; i.value = campi[k]; f.appendChild(i); });
    const fi = document.createElement("input"); fi.type = "file"; fi.name = "attachment";
    let ok = false;
    try { const dt = new DataTransfer(); dt.items.add(file); fi.files = dt.files; ok = fi.files && fi.files.length === 1; } catch (e) { ok = false; }
    f.appendChild(fi);
    if (!ok) {
      const fd = new FormData();
      Object.keys(campi).forEach((k) => fd.append(k, campi[k]));
      fd.append("attachment", file);
      return fetch("https://formsubmit.co/ajax/" + dest, { method: "POST", body: fd, headers: { Accept: "application/json" } })
        .then((r) => { if (!r.ok) throw new Error("Invio non riuscito"); return { demo: false }; });
    }
    document.body.appendChild(f);
    const iframe = document.querySelector('iframe[name="invio-richiesta"]');
    return new Promise((fatto, errore) => {
      let finito = false;
      const t = setTimeout(() => { if (!finito) { finito = true; f.remove(); errore(new Error("Tempo scaduto")); } }, 30000);
      iframe.addEventListener("load", function caricato() {
        iframe.removeEventListener("load", caricato);
        if (finito) return;
        finito = true; clearTimeout(t); f.remove(); fatto({ demo: false });
      });
      f.submit();
    });
  }
  function scarica(blob, nome) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (passo !== passi.length - 1) return;
    if (!valida(4, true)) { const er = $(".non-valido", passi[4]); if (er) er.focus(); return; }
    if (S.descrizione.trim().length < 10) { vaiAlPasso(3, -1); valida(3, true); return; }
    const stato = $("#stato-invio"), tasto = $("#invia");
    stato.classList.remove("errore");
    tasto.disabled = true; tasto.textContent = "Preparo la scheda…";
    try {
      const doc = await creaPdf();
      const blob = doc.output("blob");
      ultimoPdf = { blob, nome: nomeFile() };
      if ($("#trappola").value) { esito(false); return; }
      tasto.textContent = "Invio in corso…";
      const r = await invia(blob);
      if (r.demo) scarica(blob, ultimoPdf.nome);
      esito(r.demo);
    } catch (err) {
      console.error(err);
      stato.classList.add("errore");
      stato.innerHTML = `Non è stato possibile inviare la richiesta. Controlla la connessione e riprova, oppure <button type="button" data-scarica-errore>scarica il PDF</button> e invialo a <a href="mailto:${esc(C.contatti.email)}">${esc(C.contatti.email)}</a>.`;
    } finally {
      tasto.disabled = false; tasto.textContent = "Invia la richiesta";
    }
  });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-scarica-errore]") && ultimoPdf) scarica(ultimoPdf.blob, ultimoPdf.nome); });

  function esito(demo) {
    $("#esito-titolo").textContent = demo ? "Scheda pronta" : "Richiesta inviata";
    $("#esito-testo").innerHTML = demo
      ? `Il sito è in modalità dimostrativa: la scheda <strong>${esc(codice)}</strong> è stata creata e scaricata, ma nessuna email è partita. Per ricevere le richieste imposta <strong>emailRichieste</strong> nel file js/config.js.`
      : `Il Coralliere ha ricevuto la scheda <strong>${esc(codice)}</strong> in PDF e ti risponderà ${esc(C.tempoRisposta)} all'indirizzo <strong>${esc(S.email)}</strong>.`;
    form.hidden = true;
    const box = $("#esito");
    box.hidden = false;
    if (gsap && !riduci) gsap.fromTo(box.children, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.08, ease: "power3.out" });
    box.focus({ preventScroll: true });
    const pannello = box.closest(".misura-pannello");
    if (pannello) pannello.scrollTo({ top: 0, behavior: riduci ? "auto" : "smooth" });
  }
  $("#scarica-pdf").addEventListener("click", () => { if (ultimoPdf) scarica(ultimoPdf.blob, ultimoPdf.nome); });
  $("#nuova-richiesta").addEventListener("click", () => {
    S = iniziale(); codice = nuovoCodice(); ultimoPdf = null; precedenti = {};
    $("#consenso").checked = false; $("#carica-anteprima").hidden = true;
    $("#carica-testo").textContent = "Scegli una foto o trascinala qui"; inputImg.value = "";
    $("#ispirazione").hidden = true;
    disegnaStili(); azzeraPassi();
    $("#esito").hidden = true; form.hidden = false;
    aggiornaScheda(); aggiornaModello();
  });

  function precompila(g) {
    const a = g.arte || {};
    S.tipo = a.tipo || "anello";
    S.stile = S.tipo === "anello" ? (a.taglio || "cabochon") : (a.stile || "");
    S.pietra = a.pietra || "corallo";
    S.metallo = a.metallo || "oro-giallo";
    S.contorno = a.contorno ? [a.contorno] : (a.centro === "smeraldo" ? ["smeraldi"] : []);
    S.ispirazione = g.nome;
    if (!S.descrizione.trim()) S.descrizione = `Vorrei un gioiello ispirato a "${g.nome}". `;
    disegnaStili();
    $("#ispirazione-nome").textContent = g.nome;
    $("#ispirazione").hidden = false;
    if (!$("#esito").hidden) { $("#esito").hidden = true; form.hidden = false; }
    if (passo !== 0) azzeraPassi();
    aggiornaScheda();
  }
  $("#ispirazione-togli").addEventListener("click", () => {
    const tenuti = { nome: S.nome, email: S.email, telefono: S.telefono, citta: S.citta };
    S = Object.assign(iniziale(), tenuti);
    $("#ispirazione").hidden = true;
    disegnaStili(); aggiornaScheda(); aggiornaModello();
  });

  disegnaStili();
  aggiornaTasti();
  aggiornaScheda();

  return { spec, precompila, attiva: () => { aggiornaScheda(); } };
}
