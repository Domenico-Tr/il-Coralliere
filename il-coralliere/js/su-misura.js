/* ==========================================================================
   Il Coralliere — configuratore "Su misura"
   Raccoglie la richiesta in 5 passaggi, mostra un'anteprima dal vivo,
   genera una scheda PDF (jsPDF) e la invia al laboratorio con FormSubmit.
   ========================================================================== */
(function () {
  "use strict";

  const C = window.CORALLIERE_CONFIG;
  const Arte = window.CoralArt;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const riduci = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gsap = window.gsap;
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const form = $("#configuratore");
  if (!form) return;

  /* ---------- Opzioni ---------- */
  const TIPI = [
    { id: "anello", nome: "Anello", stili: [["cabochon", "Cabochon liscio"], ["ovale", "Ovale sfaccettato"], ["tondo", "Tondo sfaccettato"], ["smeraldo", "Rettangolare a gradini"]] },
    { id: "collana", nome: "Collana", stili: [["boule", "Filo di boule"], ["fili", "Più fili"], ["pendente", "Catena con pendente"]] },
    { id: "orecchini", nome: "Orecchini", stili: [["goccia", "A goccia"], ["pietra", "Pietra pendente"], ["rametto", "Rametti naturali"]] },
    { id: "bracciale", nome: "Bracciale", stili: [["boule", "Filo di boule"], ["rigido", "Rigido con pietre"]] },
    { id: "ciondolo", nome: "Ciondolo", stili: [["cornetto", "Cornetto"], ["ramo", "Ramo naturale"], ["stella", "Stella"], ["pietra", "Pietra singola"]] },
    { id: "spilla", nome: "Spilla", stili: [["ramo", "Ramo di corallo"], ["fiore", "Fiore"]] }
  ];
  const PIETRE = [
    ["corallo", "Corallo rosso", "corallo-rosso"],
    ["corallo-rosa", "Corallo pelle d'angelo", "corallo-rosa"],
    ["zaffiro", "Zaffiro blu", "zaffiro"],
    ["smeraldo", "Smeraldo", "smeraldo"]
  ];
  const CONTORNI = [["diamanti", "Piccoli diamanti"], ["corallo", "Boule di corallo"], ["zaffiri", "Zaffiri"], ["smeraldi", "Smeraldi"]];
  const METALLI = [["oro-giallo", "Oro giallo", "18 kt"], ["oro-rosa", "Oro rosa", "18 kt"], ["oro-bianco", "Oro bianco", "18 kt"], ["argento", "Argento", "925"]];
  const CONTATTI = ["Email", "Telefono", "WhatsApp"];

  const nomeDi = (lista, id) => { const x = lista.find((v) => v[0] === id); return x ? x[1] : ""; };
  const tipoDi = (id) => TIPI.find((t) => t.id === id) || TIPI[0];

  /* ---------- Stato ---------- */
  function statoIniziale() {
    return {
      tipo: "anello", stile: "cabochon", pietra: "corallo", contorno: [], metallo: "oro-giallo",
      budget: "", occasione: "", misura: "", data: "", descrizione: "", immagine: null,
      nome: "", email: "", telefono: "", citta: "", contatto: "Email", ispirazione: ""
    };
  }
  let S = statoIniziale();
  let passo = 0, passoMassimo = 0, codice = nuovoCodice(), ultimoPdf = null;

  function nuovoCodice() {
    const a = new Date().getFullYear();
    const r = Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[O0]/g, "7");
    return `CR-${a}-${r}`;
  }

  /* ---------- Costruzione dei controlli ---------- */
  function tessera(nome, valore, etichetta, icona, sotto, tipo) {
    const id = `${nome}-${valore}`;
    return `<div class="tessera"><input type="${tipo || "radio"}" name="${nome}" id="${id}" value="${valore}">` +
      `<label for="${id}">${icona}<span>${esc(etichetta)}</span>${sotto ? `<small>${esc(sotto)}</small>` : ""}</label></div>`;
  }
  function pillola(nome, valore, etichetta, tipo) {
    const id = `${nome}-${valore}`.replace(/\s+/g, "-").toLowerCase();
    return `<div class="pillola"><input type="${tipo || "radio"}" name="${nome}" id="${id}" value="${esc(valore)}"><label for="${id}">${esc(etichetta)}</label></div>`;
  }

  function costruisci() {
    $("#scelta-tipo").innerHTML = TIPI.map((t) => {
      const st = t.id === "anello" ? { taglio: "cabochon" } : { stile: t.stili[0][0] };
      const icona = `<span class="tessera-icona">${Arte.render(Object.assign({ tipo: t.id, pietra: "corallo", metallo: "oro-giallo" }, st), { sfondo: false, seme: "icona" })}</span>`;
      return tessera("tipo", t.id, t.nome, icona);
    }).join("");
    $("#scelta-pietra").innerHTML = PIETRE.map((p) => tessera("pietra", p[0], p[1], `<span class="tessera-campione">${Arte.campione(p[2])}</span>`)).join("");
    $("#scelta-contorno").innerHTML = CONTORNI.map((c) => pillola("contorno", c[0], c[1], "checkbox")).join("");
    $("#scelta-metallo").innerHTML = METALLI.map((m) => tessera("metallo", m[0], m[1], `<span class="tessera-campione">${Arte.campione(m[0])}</span>`, m[2])).join("");
    $("#scelta-contatto").innerHTML = CONTATTI.map((c) => pillola("contatto", c, c)).join("");
    disegnaStili();
  }

  function disegnaStili() {
    const t = tipoDi(S.tipo);
    if (!t.stili.some((s) => s[0] === S.stile)) S.stile = t.stili[0][0];
    $("#campo-stile").innerHTML = `<p class="campo-etichetta">Forma</p><div class="pillole">${t.stili.map((s) => pillola("stile", s[0], s[1])).join("")}</div>`;
    sincronizzaControlli();
  }

  function sincronizzaControlli() {
    const spunta = (nome, val) => $$(`input[name="${nome}"]`, form).forEach((i) => { i.checked = Array.isArray(val) ? val.indexOf(i.value) >= 0 : i.value === val; });
    spunta("tipo", S.tipo);
    spunta("stile", S.stile);
    spunta("pietra", S.pietra);
    spunta("contorno", S.contorno);
    spunta("metallo", S.metallo);
    spunta("contatto", S.contatto);
    $("#budget").value = S.budget;
    $("#occasione").value = S.occasione;
    $("#misura").value = S.misura;
    $("#data-consegna").value = S.data;
    $("#descrizione").value = S.descrizione;
    $("#conta-caratteri").textContent = S.descrizione.length;
    $("#nome").value = S.nome;
    $("#email").value = S.email;
    $("#telefono").value = S.telefono;
    $("#citta").value = S.citta;
  }

  /* ---------- Anteprima dal vivo ---------- */
  function specArte() {
    const spec = { tipo: S.tipo, pietra: S.pietra, metallo: S.metallo };
    const corallo = S.pietra.indexOf("corallo") === 0;
    const cont = S.contorno[0] || null;
    if (S.tipo === "anello") {
      spec.taglio = corallo ? "cabochon" : (S.stile === "cabochon" ? "cabochon" : S.stile);
      if (cont) spec.contorno = cont;
    } else {
      spec.stile = S.stile;
      spec.taglio = corallo ? "cabochon" : "ovale";
      if (cont && (S.stile === "pendente" || S.stile === "pietra")) spec.contorno = cont;
      if (S.tipo === "spilla" && S.stile === "fiore") spec.centro = cont === "zaffiri" ? "zaffiro" : cont === "diamanti" ? "diamante" : cont === "corallo" ? "corallo" : "smeraldo";
      if (S.tipo === "spilla" && S.stile === "ramo" && cont) spec.punte = cont === "zaffiri" ? "zaffiro" : cont === "smeraldi" ? "smeraldo" : "diamante";
    }
    return spec;
  }

  function descrizioneGioiello() {
    const t = tipoDi(S.tipo);
    return `${t.nome}, ${nomeDi(t.stili, S.stile).toLowerCase()}`;
  }
  function descrizioneMetallo() {
    const m = METALLI.find((x) => x[0] === S.metallo);
    return m ? `${m[1]} ${m[2]}` : "";
  }
  function descrizioneContorno() {
    return S.contorno.length ? S.contorno.map((c) => nomeDi(CONTORNI, c)).join(", ") : "Nessuna";
  }
  function dataLeggibile(v) {
    if (!v) return "";
    const d = new Date(v + "T12:00:00");
    return isNaN(d) ? v : d.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
  }

  function voci() {
    return [
      ["Gioiello", descrizioneGioiello()],
      ["Pietra", nomeDi(PIETRE, S.pietra)],
      ["Contorno", descrizioneContorno()],
      ["Metallo", descrizioneMetallo()],
      ["Budget", S.budget || "Da definire"],
      ["Occasione", S.occasione || "—"],
      ["Misura", S.misura || "—"],
      ["Entro il", dataLeggibile(S.data) || "—"],
      ["Richiesta di", S.nome || "—"]
    ];
  }

  let ultimaSpec = "", vociPrecedenti = {};
  function aggiornaScheda() {
    $("#scheda-codice").textContent = codice;
    const spec = specArte();
    const chiave = JSON.stringify(spec);
    const box = $("#scheda-arte");
    if (chiave !== ultimaSpec) {
      ultimaSpec = chiave;
      const nuovo = document.createElement("div");
      nuovo.style.cssText = "width:100%;height:100%";
      nuovo.innerHTML = Arte.render(spec, { seme: "scheda", titolo: "Anteprima: " + descrizioneGioiello(), viewBox: "0 40 400 410" });
      const vecchio = box.firstElementChild;
      if (vecchio && gsap && !riduci) {
        box.style.position = "relative";
        nuovo.style.position = "absolute";
        nuovo.style.inset = "0";
        box.appendChild(nuovo);
        gsap.fromTo(nuovo, { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 0.6, ease: "power3.out" });
        gsap.to(vecchio, { opacity: 0, duration: 0.4, onComplete: () => { vecchio.remove(); nuovo.style.position = ""; } });
      } else {
        box.innerHTML = "";
        box.appendChild(nuovo);
      }
    }
    const dl = $("#scheda-voci");
    const v = voci();
    if (!dl.children.length) dl.innerHTML = v.map((x) => `<div class="scheda-voce"><dt>${esc(x[0])}</dt><dd data-voce="${esc(x[0])}"></dd></div>`).join("");
    v.forEach((x) => {
      const dd = $(`dd[data-voce="${x[0]}"]`, dl);
      if (!dd || dd.textContent === x[1]) return;
      dd.textContent = x[1];
      if (vociPrecedenti[x[0]] !== undefined && !riduci) {
        dd.classList.remove("cambiato");
        void dd.offsetWidth;
        dd.classList.add("cambiato");
      }
      vociPrecedenti[x[0]] = x[1];
    });
  }

  /* ---------- Passaggi ---------- */
  const passi = $$(".passo", form);
  const tastiPassi = $$("#passi button");

  function validaPasso(n, mostraErrori) {
    let ok = true;
    const errore = (id, campo, msg) => {
      const e = $("#errore-" + id);
      if (e && mostraErrori) e.textContent = msg || "";
      if (campo && mostraErrori) campo.classList.toggle("non-valido", !!msg);
      if (msg) ok = false;
    };
    if (n === 3) {
      const d = S.descrizione.trim();
      errore("descrizione", $("#descrizione"), d.length < 10 ? "Scrivi almeno qualche parola sull'idea (minimo 10 caratteri)." : "");
    }
    if (n === 4) {
      errore("nome", $("#nome"), S.nome.trim().length < 2 ? "Inserisci nome e cognome." : "");
      errore("email", $("#email"), /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(S.email.trim()) ? "" : "Inserisci un indirizzo email valido, ad esempio nome@esempio.it.");
      errore("consenso", null, $("#consenso").checked ? "" : "Per inviare la richiesta serve il consenso al trattamento dei dati.");
    }
    return ok;
  }

  function vaiAlPasso(n, verso) {
    if (n === passo) return;
    const vecchio = passi[passo];
    passo = n;
    passoMassimo = Math.max(passoMassimo, n);
    const nuovo = passi[n];
    vecchio.classList.remove("attivo");
    nuovo.classList.add("attivo");
    if (gsap && !riduci) {
      gsap.fromTo(nuovo, { opacity: 0, x: (verso || 1) * 36 }, { opacity: 1, x: 0, duration: 0.55, ease: "power3.out", clearProps: "transform,opacity" });
    }
    tastiPassi.forEach((b, i) => {
      b.classList.toggle("fatto", i < n || (i <= passoMassimo && i !== n));
      if (i === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.disabled = i > passoMassimo;
    });
    $("#indietro").hidden = n === 0;
    $("#avanti").hidden = n === passi.length - 1;
    $("#invia").hidden = n !== passi.length - 1;
    $("#stato-invio").textContent = "";
    const titolo = $(".passo-titolo", nuovo);
    const r = form.getBoundingClientRect();
    if (r.top < 0 && window.Coralliere) window.Coralliere.vaiA(form, { offset: -100, duration: 0.8 });
    if (titolo) { titolo.setAttribute("tabindex", "-1"); titolo.focus({ preventScroll: true }); }
    if (window.Coralliere) window.Coralliere.refresh();
  }

  function reimpostaPassi() {
    passo = 0; passoMassimo = 0;
    passi.forEach((p, i) => p.classList.toggle("attivo", i === 0));
    tastiPassi.forEach((b, i) => {
      b.disabled = i > 0;
      b.classList.remove("fatto");
      if (i === 0) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    $("#indietro").hidden = true;
    $("#avanti").hidden = false;
    $("#invia").hidden = true;
    $("#stato-invio").textContent = "";
  }

  $("#avanti").addEventListener("click", () => {
    if (!validaPasso(passo, true)) { const e = $(".non-valido", passi[passo]); if (e) e.focus(); return; }
    vaiAlPasso(passo + 1, 1);
  });
  $("#indietro").addEventListener("click", () => vaiAlPasso(passo - 1, -1));
  tastiPassi.forEach((b, i) => b.addEventListener("click", () => {
    if (i > passoMassimo) return;
    if (i > passo && !validaPasso(passo, true)) return;
    vaiAlPasso(i, i > passo ? 1 : -1);
  }));
  tastiPassi.forEach((b, i) => { b.disabled = i > 0; });

  /* ---------- Ascolto delle scelte ---------- */
  form.addEventListener("change", (e) => {
    const t = e.target;
    if (t.name === "tipo") { S.tipo = t.value; disegnaStili(); }
    else if (t.name === "stile") S.stile = t.value;
    else if (t.name === "pietra") S.pietra = t.value;
    else if (t.name === "metallo") S.metallo = t.value;
    else if (t.name === "contatto") S.contatto = t.value;
    else if (t.name === "contorno") S.contorno = $$('input[name="contorno"]:checked', form).map((i) => i.value);
    else if (t.id === "budget") S.budget = t.value;
    else if (t.id === "occasione") S.occasione = t.value;
    else if (t.id === "data-consegna") S.data = t.value;
    else if (t.id === "consenso" && t.checked) $("#errore-consenso").textContent = "";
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

  // data minima: oggi
  $("#data-consegna").min = new Date().toISOString().slice(0, 10);

  /* ---------- Immagine di ispirazione ---------- */
  const inputImg = $("#immagine");
  const carica = $("#carica");
  function leggiImmagine(file) {
    if (!file || !/^image\//.test(file.type)) return;
    if (file.size > 15 * 1024 * 1024) { $("#carica-testo").textContent = "L'immagine supera i 15 MB: scegline una più leggera."; return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 1000;
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const g = c.getContext("2d");
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      S.immagine = { dati: c.toDataURL("image/jpeg", 0.82), w: c.width, h: c.height, nome: file.name };
      URL.revokeObjectURL(url);
      const ant = $("#carica-anteprima");
      ant.src = S.immagine.dati;
      ant.hidden = false;
      $("#carica-testo").textContent = file.name + " (clicca per cambiarla)";
    };
    img.src = url;
  }
  inputImg.addEventListener("change", () => leggiImmagine(inputImg.files[0]));
  ["dragenter", "dragover"].forEach((ev) => carica.addEventListener(ev, (e) => { e.preventDefault(); carica.classList.add("trascina"); }));
  ["dragleave", "drop"].forEach((ev) => carica.addEventListener(ev, () => carica.classList.remove("trascina")));
  carica.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer.files[0]) leggiImmagine(e.dataTransfer.files[0]); });

  /* ---------- PDF ---------- */
  function caricaJsPDF() {
    if (window.jspdf) return Promise.resolve(window.jspdf);
    return new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = "assets/vendor/jspdf.umd.min.js";
      s.onload = () => ok(window.jspdf);
      s.onerror = () => ko(new Error("jsPDF non caricato"));
      document.head.appendChild(s);
    });
  }

  function svgInJpeg(svg, w, h) {
    return new Promise((ok, ko) => {
      const img = new Image();
      const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        c.getContext("2d").drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        ok(c.toDataURL("image/jpeg", 0.9));
      };
      img.onerror = () => { URL.revokeObjectURL(url); ko(new Error("Anteprima non convertita")); };
      img.src = url;
    });
  }

  async function creaPdf() {
    const { jsPDF } = await caricaJsPDF();
    const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
    const W = 210, M = 18;
    const blu = [11, 43, 60], corallo = [226, 68, 47], tenue = [74, 99, 113], oro = [232, 207, 154];
    const oggi = new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
    doc.setProperties({ title: `Richiesta su misura ${codice}`, author: S.nome || "Cliente", subject: "Il Coralliere - richiesta di gioiello su misura" });

    // intestazione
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

    // anteprima del gioiello
    let y = 56;
    try {
      const jpg = await svgInJpeg(Arte.render(specArte(), { seme: "scheda" }), 640, 800);
      doc.addImage(jpg, "JPEG", M, y, 70, 87.5);
    } catch (e) { /* l'anteprima è facoltativa */ }
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(...tenue);
    doc.text("Anteprima indicativa generata dal configuratore", M, y + 92);

    // dati del gioiello
    const x2 = 98, larg2 = W - M - x2;
    doc.setFont("times", "italic"); doc.setFontSize(17); doc.setTextColor(...blu);
    doc.text("Il gioiello", x2, y + 5);
    let yy = y + 14;
    const righe = [
      ["Tipo e forma", descrizioneGioiello()],
      ["Pietra protagonista", nomeDi(PIETRE, S.pietra)],
      ["Pietre di contorno", descrizioneContorno()],
      ["Metallo", descrizioneMetallo()],
      ["Budget indicativo", S.budget || "Da definire insieme"],
      ["Occasione", S.occasione || "Non indicata"],
      ["Misura", S.misura || "Non indicata"],
      ["Da consegnare entro", dataLeggibile(S.data) || "Nessuna scadenza"]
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
    const nuovaPaginaSeServe = (spazio) => {
      if (y + spazio > 278) { doc.addPage(); y = 22; }
    };

    // l'idea
    doc.setFont("times", "italic"); doc.setFontSize(17); doc.setTextColor(...blu);
    nuovaPaginaSeServe(20);
    doc.text("L'idea del cliente", M, y);
    y += 8;
    doc.setFont("helvetica", "normal"); doc.setFontSize(10.5); doc.setTextColor(40, 56, 66);
    const testo = doc.splitTextToSize(S.descrizione.trim(), W - 2 * M);
    testo.forEach((riga) => { nuovaPaginaSeServe(6); doc.text(riga, M, y); y += 5.2; });
    y += 4;

    // immagine di ispirazione
    if (S.immagine) {
      const maxW = 80, maxH = 70;
      const k = Math.min(maxW / S.immagine.w, maxH / S.immagine.h);
      const iw = S.immagine.w * k, ih = S.immagine.h * k;
      nuovaPaginaSeServe(ih + 14);
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.8); doc.setTextColor(...tenue);
      doc.text("Immagine di ispirazione allegata dal cliente", M, y);
      doc.addImage(S.immagine.dati, "JPEG", M, y + 3, iw, ih);
      y += ih + 12;
    }

    // recapiti
    nuovaPaginaSeServe(48);
    doc.setFillColor(251, 243, 238); doc.rect(M, y - 2, W - 2 * M, 40, "F");
    doc.setFont("times", "italic"); doc.setFontSize(15); doc.setTextColor(...blu);
    doc.text("Recapiti del cliente", M + 6, y + 7);
    const rec = [["Nome", S.nome], ["Email", S.email], ["Telefono", S.telefono || "Non indicato"], ["Città", S.citta || "Non indicata"], ["Preferisce", S.contatto]];
    rec.forEach((r, i) => {
      const cx = M + 6 + (i % 2) * 86, cy = y + 16 + Math.floor(i / 2) * 9;
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.8); doc.setTextColor(...tenue);
      doc.text(r[0], cx, cy);
      doc.setFontSize(10.2); doc.setTextColor(...blu);
      doc.text(doc.splitTextToSize(String(r[1]), 76)[0], cx + 20, cy);
    });

    // piè di pagina su ogni pagina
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

  function nomeFile() {
    const n = (S.nome || "cliente").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
    return `il-coralliere-${codice}-${n}.pdf`;
  }

  /* ---------- Invio con FormSubmit ---------- */
  function campiEmail() {
    return {
      "_subject": `Nuova richiesta su misura ${codice} - ${S.nome}`,
      "_template": "table",
      "_captcha": "false",
      "_replyto": S.email,
      "Codice richiesta": codice,
      "Ispirato a": S.ispirazione || "-",
      "Gioiello": descrizioneGioiello(),
      "Pietra": nomeDi(PIETRE, S.pietra),
      "Pietre di contorno": descrizioneContorno(),
      "Metallo": descrizioneMetallo(),
      "Budget": S.budget || "Da definire",
      "Occasione": S.occasione || "-",
      "Misura": S.misura || "-",
      "Entro il": dataLeggibile(S.data) || "-",
      "Descrizione": S.descrizione.trim(),
      "Nome": S.nome,
      "email": S.email,
      "Telefono": S.telefono || "-",
      "Citta": S.citta || "-",
      "Contatto preferito": S.contatto
    };
  }

  function inviaRichiesta(pdfBlob) {
    const destinatario = (C.aliasFormSubmit || C.emailRichieste || "").trim();
    if (!destinatario) return Promise.resolve({ demo: true });
    const azione = "https://formsubmit.co/" + destinatario;
    const file = new File([pdfBlob], nomeFile(), { type: "application/pdf" });
    const campi = campiEmail();

    // Metodo principale: modulo multipart inviato in un iframe nascosto
    let dtOk = false;
    const f = document.createElement("form");
    f.action = azione;
    f.method = "POST";
    f.enctype = "multipart/form-data";
    f.target = "invio-richiesta";
    f.hidden = true;
    Object.keys(campi).forEach((k) => {
      const i = document.createElement("input");
      i.type = "hidden"; i.name = k; i.value = campi[k];
      f.appendChild(i);
    });
    const fi = document.createElement("input");
    fi.type = "file"; fi.name = "attachment";
    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      fi.files = dt.files;
      dtOk = fi.files && fi.files.length === 1;
    } catch (e) { dtOk = false; }
    f.appendChild(fi);

    if (!dtOk) {
      // Ripiego per browser senza DataTransfer: invio AJAX
      const fd = new FormData();
      Object.keys(campi).forEach((k) => fd.append(k, campi[k]));
      fd.append("attachment", file);
      return fetch("https://formsubmit.co/ajax/" + destinatario, { method: "POST", body: fd, headers: { Accept: "application/json" } })
        .then((r) => { if (!r.ok) throw new Error("Invio non riuscito"); return { demo: false }; });
    }

    document.body.appendChild(f);
    const iframe = document.querySelector('iframe[name="invio-richiesta"]');
    return new Promise((ok, ko) => {
      let finito = false;
      const t = setTimeout(() => { if (!finito) { finito = true; f.remove(); ko(new Error("Tempo scaduto")); } }, 30000);
      iframe.addEventListener("load", function caricato() {
        iframe.removeEventListener("load", caricato);
        if (finito) return;
        finito = true; clearTimeout(t); f.remove();
        ok({ demo: false });
      });
      f.submit();
    });
  }

  function scarica(blob, nome) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  /* ---------- Invio ---------- */
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (passo !== passi.length - 1) return;
    if (!validaPasso(4, true)) { const er = $(".non-valido", passi[4]); if (er) er.focus(); return; }
    if (S.descrizione.trim().length < 10) { vaiAlPasso(3, -1); validaPasso(3, true); return; }
    const stato = $("#stato-invio");
    const bottone = $("#invia");
    stato.classList.remove("errore");
    bottone.disabled = true;
    bottone.textContent = "Preparo la scheda…";
    try {
      const doc = await creaPdf();
      const blob = doc.output("blob");
      ultimoPdf = { blob, nome: nomeFile() };
      if ($("#trappola").value) { mostraEsito(false); return; }
      bottone.textContent = "Invio in corso…";
      const r = await inviaRichiesta(blob);
      if (r.demo) scarica(blob, ultimoPdf.nome);
      mostraEsito(r.demo);
    } catch (err) {
      console.error(err);
      stato.classList.add("errore");
      stato.innerHTML = `Non è stato possibile inviare la richiesta. Controlla la connessione e riprova, oppure <button type="button" class="collegamento-testo" data-scarica-errore>scarica il PDF</button> e invialo a <a href="mailto:${esc(C.contatti.email)}">${esc(C.contatti.email)}</a>.`;
    } finally {
      bottone.disabled = false;
      bottone.textContent = "Invia la richiesta";
    }
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-scarica-errore]") && ultimoPdf) scarica(ultimoPdf.blob, ultimoPdf.nome);
  });

  function mostraEsito(demo) {
    const esito = $("#esito");
    $("#esito-titolo").textContent = demo ? "Scheda pronta" : "Richiesta inviata";
    $("#esito-testo").innerHTML = demo
      ? `Il sito è in modalità dimostrativa: la scheda <strong>${esc(codice)}</strong> è stata creata e scaricata, ma nessuna email è partita. Per ricevere le richieste imposta <strong>emailRichieste</strong> nel file js/config.js.`
      : `Il Coralliere ha ricevuto la scheda <strong>${esc(codice)}</strong> in PDF e ti risponderà ${esc(C.tempoRisposta)} all'indirizzo <strong>${esc(S.email)}</strong>.`;
    form.hidden = true;
    esito.hidden = false;
    if (gsap && !riduci) gsap.from(esito.children, { opacity: 0, y: 24, duration: 0.8, stagger: 0.08, ease: "power3.out" });
    esito.focus({ preventScroll: true });
    if (window.Coralliere) { window.Coralliere.vaiA("#su-misura", { offset: -20, duration: 0.9 }); window.Coralliere.refresh(); }
  }

  $("#scarica-pdf").addEventListener("click", () => { if (ultimoPdf) scarica(ultimoPdf.blob, ultimoPdf.nome); });
  $("#nuova-richiesta").addEventListener("click", () => {
    S = statoIniziale();
    codice = nuovoCodice();
    ultimoPdf = null;
    $("#consenso").checked = false;
    $("#carica-anteprima").hidden = true;
    $("#carica-testo").textContent = "Scegli una foto o trascinala qui";
    inputImg.value = "";
    $("#ispirazione").hidden = true;
    disegnaStili();
    reimpostaPassi();
    $("#esito").hidden = true;
    form.hidden = false;
    vociPrecedenti = {};
    aggiornaScheda();
    if (window.Coralliere) window.Coralliere.refresh();
  });

  /* ---------- Precompilazione dal visore ---------- */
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
    if (passo !== 0) vaiAlPasso(0, -1);
    aggiornaScheda();
  }
  $("#ispirazione-togli").addEventListener("click", () => {
    const tenuti = { nome: S.nome, email: S.email, telefono: S.telefono, citta: S.citta };
    S = Object.assign(statoIniziale(), tenuti);
    $("#ispirazione").hidden = true;
    disegnaStili();
    aggiornaScheda();
  });

  window.SuMisura = { precompila };

  costruisci();
  aggiornaScheda();
})();
