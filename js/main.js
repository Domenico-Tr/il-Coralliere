/* ==========================================================================
   Il Coralliere — interazioni del sito
   ========================================================================== */
(function () {
  "use strict";

  const D = window.CORALLIERE_DATA;
  const C = window.CORALLIERE_CONFIG;
  const Arte = window.CoralArt;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const riduci = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const puntatoreFine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const gsap = window.gsap;
  const haGsap = !!gsap;
  if (haGsap) {
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
    if (window.Flip) gsap.registerPlugin(window.Flip);
  }

  const nomeCategoria = (id) => (D.categorie.find((c) => c.id === id) || {}).nome || "";
  const nomeMateriale = (id) => (D.materiali.find((m) => m.id === id) || {}).nome || id;
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const NOMI_METALLO = { "oro-giallo": "oro giallo", "oro-rosa": "oro rosa", "oro-bianco": "oro bianco", "argento": "argento" };
  function descriviMateriali(g) {
    const parti = g.materiali.filter((m) => m !== "oro" && m !== "argento").map((m) => nomeMateriale(m).toLowerCase());
    const met = NOMI_METALLO[g.arte && g.arte.metallo] || (g.materiali.indexOf("argento") >= 0 ? "argento" : "oro");
    parti.push(met);
    const t = parti.join(", ");
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  function arteGioiello(g, indiceFoto) {
    const foto = Array.isArray(g.foto) ? g.foto : (g.foto ? [g.foto] : []);
    if (foto.length) {
      const src = foto[Math.min(indiceFoto || 0, foto.length - 1)];
      return `<img src="${esc(src)}" alt="${esc(g.nome)}" loading="lazy" decoding="async">`;
    }
    return Arte.render(g.arte, { seme: g.id, titolo: g.nome });
  }

  /* ---------------------------------------------------------------------
     Scorrimento morbido (Lenis) collegato a ScrollTrigger
     --------------------------------------------------------------------- */
  let lenis = null;
  if (!riduci && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    if (haGsap && window.ScrollTrigger) {
      lenis.on("scroll", window.ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  function vaiA(destinazione, opzioni) {
    const el = typeof destinazione === "string" ? $(destinazione) : destinazione;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, Object.assign({ offset: 0, duration: 1.4 }, opzioni || {}));
    else el.scrollIntoView({ behavior: riduci ? "auto" : "smooth", block: "start" });
  }
  function bloccaScorrimento(si) {
    if (lenis) { si ? lenis.stop() : lenis.start(); }
    document.documentElement.style.overflow = si ? "hidden" : "";
  }

  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href");
    if (id === "#informativa" || id.length < 2) return;
    const el = $(id);
    if (!el) return;
    e.preventDefault();
    chiudiMenu();
    vaiA(el);
    if (id === "#inizio") history.replaceState(null, "", location.pathname);
  });

  /* ---------------------------------------------------------------------
     Apertura: preloader, logotipo, fondale
     --------------------------------------------------------------------- */
  function dividiLogotipo() {
    const riga = $(".logotipo-riga");
    if (!riga) return [];
    const testo = riga.textContent;
    riga.innerHTML = testo.split("").map((ch) =>
      ch === " " ? '<span class="maschera"><span class="lettera">&nbsp;</span></span>'
        : `<span class="maschera"><span class="lettera">${esc(ch)}</span></span>`).join("");
    return $$(".lettera", riga);
  }

  function aperturaSito() {
    const lettere = dividiLogotipo();
    const pre = $(".preloader");
    const fine = () => {
      document.body.classList.remove("in-caricamento");
      if (window.Fondale) window.Fondale.avvia();
    };
    if (!haGsap || riduci) {
      if (pre) pre.remove();
      fine();
      return;
    }
    const numero = $(".preloader-numero");
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    const conto = { v: 0 };
    tl.to(".preloader-ramo path", { strokeDashoffset: 0, duration: 1.3, stagger: 0.08, ease: "power2.inOut" }, 0)
      .to(".preloader-nome", { opacity: 1, duration: 0.8 }, 0.35)
      .to(conto, { v: 100, duration: 1.5, ease: "power1.inOut", onUpdate: () => { numero.textContent = Math.round(conto.v); } }, 0)
      .to(pre, { clipPath: "inset(0 0 100% 0)", duration: 1, ease: "power4.inOut" }, 1.75)
      .add(fine, 1.9)
      .from(lettere, { yPercent: 115, rotate: 6, duration: 1.2, stagger: 0.045, ease: "power4.out" }, 2.05)
      .from([".apertura-luogo", ".apertura-sotto", ".apertura-testo .azioni", ".suggerimento-torcia"], { opacity: 0, y: 24, duration: 1, stagger: 0.12 }, 2.6)
      .fromTo(".testata", { opacity: 0, y: -24 }, { opacity: 1, y: 0, duration: 1, immediateRender: true, clearProps: "transform,opacity" }, 2.4)
      .add(() => pre.remove());
  }

  /* ---------------------------------------------------------------------
     Testata e menu
     --------------------------------------------------------------------- */
  const testata = $("#testata");
  let ultimaY = 0;
  function suScroll(y) {
    testata.classList.toggle("scorrendo", y > 40);
    const giu = y > ultimaY && y > window.innerHeight * 0.8;
    if (!document.body.classList.contains("menu-aperto")) testata.classList.toggle("nascosta", giu);
    ultimaY = y;
  }
  if (lenis) lenis.on("scroll", (l) => suScroll(l.scroll));
  else window.addEventListener("scroll", () => suScroll(window.scrollY), { passive: true });

  const tastoMenu = $(".tasto-menu");
  const menu = $("#menu-mobile");
  function chiudiMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    tastoMenu.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-aperto");
    bloccaScorrimento(false);
  }
  tastoMenu.addEventListener("click", () => {
    const apri = menu.hidden;
    if (!apri) return chiudiMenu();
    menu.hidden = false;
    tastoMenu.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-aperto");
    bloccaScorrimento(true);
    if (haGsap && !riduci) gsap.from($$("a", menu), { yPercent: 60, opacity: 0, duration: 0.7, stagger: 0.06, ease: "power3.out" });
  });

  // voce di menu attiva
  if (haGsap && window.ScrollTrigger) {
    ["collezioni", "storia", "su-misura", "contatti"].forEach((id) => {
      window.ScrollTrigger.create({
        trigger: "#" + id, start: "top 50%", end: "bottom 50%",
        onToggle: (st) => { const a = $(`.navigazione a[href="#${id}"]`); if (a) a.classList.toggle("attiva", st.isActive); }
      });
    });
  }

  /* Bottoni "magnetici" */
  if (puntatoreFine && !riduci) {
    $$(".apertura .bottone, .contatti .bottone").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty("--x", ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + "px");
        b.style.setProperty("--y", ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px");
      });
      b.addEventListener("pointerleave", () => { b.style.setProperty("--x", "0px"); b.style.setProperty("--y", "0px"); });
    });
  }

  /* ---------------------------------------------------------------------
     Manifesto: le parole si accendono scorrendo
     --------------------------------------------------------------------- */
  (function manifesto() {
    const p = $(".manifesto-testo");
    if (!p || riduci || !haGsap) return;
    p.innerHTML = p.textContent.trim().split(/\s+/).map((w) => `<span class="parola">${esc(w)}</span>`).join(" ");
    const parole = $$(".parola", p);
    window.ScrollTrigger.create({
      trigger: p, start: "top 78%", end: "bottom 42%", scrub: true,
      onUpdate: (st) => {
        const n = st.progress * parole.length;
        parole.forEach((w, i) => { w.style.opacity = Math.max(0.16, Math.min(1, n - i + 0.6)).toFixed(2); });
      }
    });
  })();

  /* Titoli di sezione che salgono dalla maschera */
  if (haGsap && !riduci) {
    $$(".titolo-sezione").forEach((t) => {
      t.innerHTML = `<span class="maschera-titolo" style="display:block;overflow:hidden;padding-bottom:.12em;margin-bottom:-.12em"><span style="display:block">${t.innerHTML}</span></span>`;
      gsap.from(t.firstElementChild.firstElementChild, { yPercent: 105, duration: 1.2, ease: "power4.out", scrollTrigger: { trigger: t, start: "top 88%" } });
    });
  }

  /* ---------------------------------------------------------------------
     Collezioni
     --------------------------------------------------------------------- */
  const stato = { categoria: "tutti", materiale: null };
  const griglia = $("#griglia");
  const contCategorie = $("#categorie");
  const contMateriali = $("#filtro-materiali");
  let schede = [];

  function corrisponde(g, cat, mat) {
    return (cat === "tutti" || g.categoria === cat) && (!mat || g.materiali.indexOf(mat) >= 0);
  }

  function disegnaCategorie() {
    const voci = [{ id: "tutti", nome: "Tutti" }].concat(D.categorie);
    contCategorie.innerHTML = voci.map((c) =>
      `<button class="categoria" role="tab" type="button" id="tab-${c.id}" data-categoria="${c.id}" aria-controls="griglia" aria-selected="${c.id === stato.categoria}" tabindex="${c.id === stato.categoria ? 0 : -1}">${esc(c.nome)}<sup data-conta></sup></button>`
    ).join("") + '<span class="categorie-indicatore" aria-hidden="true"></span>';
    aggiornaConteggi();
  }

  function aggiornaConteggi() {
    $$(".categoria", contCategorie).forEach((b) => {
      const n = D.gioielli.filter((g) => corrisponde(g, b.dataset.categoria, stato.materiale)).length;
      $("[data-conta]", b).textContent = n;
    });
  }

  function muoviIndicatore() {
    const attivo = $('.categoria[aria-selected="true"]', contCategorie);
    const ind = $(".categorie-indicatore", contCategorie);
    if (!attivo || !ind) return;
    ind.style.width = attivo.offsetWidth + "px";
    ind.style.transform = `translate(${attivo.offsetLeft}px, ${attivo.offsetTop + attivo.offsetHeight + 2}px)`;
  }

  function disegnaMateriali() {
    contMateriali.innerHTML = D.materiali.map((m) =>
      `<button class="materiale" type="button" data-materiale="${m.id}" aria-pressed="false">${Arte.campione(m.id)}<span>${esc(m.nome)}</span></button>`
    ).join("");
  }

  function disegnaGriglia() {
    griglia.innerHTML = D.gioielli.map((g) => `
      <article class="gioiello" data-id="${g.id}">
        <button class="gioiello-tasto" type="button" aria-label="Apri ${esc(g.nome)}, ${esc(nomeCategoria(g.categoria).toLowerCase())}">
          <span class="gioiello-arte">${g.pezzoUnico ? '<span class="gioiello-unico">Pezzo unico</span>' : ""}${arteGioiello(g)}</span>
          <span class="gioiello-testo"><span class="gioiello-nome">${esc(g.nome)}</span><span class="gioiello-cat">${esc(nomeCategoria(g.categoria))}</span></span>
          <span class="gioiello-materiali">${esc(descriviMateriali(g))}</span>
        </button>
      </article>`).join("");
    schede = $$(".gioiello", griglia);
    schede.forEach((s) => {
      const t = $(".gioiello-tasto", s);
      t.addEventListener("click", (e) => apriVisore(s.dataset.id, e));
      if (puntatoreFine && !riduci) {
        const arte = $(".gioiello-arte", s);
        t.addEventListener("pointermove", (e) => {
          const r = arte.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          arte.style.setProperty("--ry", ((x - 0.5) * 9).toFixed(2) + "deg");
          arte.style.setProperty("--rx", ((0.5 - y) * 9).toFixed(2) + "deg");
          arte.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
          arte.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        });
        t.addEventListener("pointerleave", () => {
          arte.style.setProperty("--rx", "0deg");
          arte.style.setProperty("--ry", "0deg");
        });
      }
    });
  }

  function visibili() {
    return D.gioielli.filter((g) => corrisponde(g, stato.categoria, stato.materiale));
  }

  function sfalsa() {
    const treColonne = window.innerWidth > 1100;
    let i = 0;
    schede.forEach((s) => {
      if (s.hidden) { s.classList.remove("sfalsato"); return; }
      s.classList.toggle("sfalsato", treColonne && i % 3 === 1);
      i++;
    });
  }

  function applicaFiltri(animato) {
    const ids = visibili().map((g) => g.id);
    const usaFlip = animato && haGsap && window.Flip && !riduci;
    const statoFlip = usaFlip ? window.Flip.getState(schede) : null;
    schede.forEach((s) => { s.hidden = ids.indexOf(s.dataset.id) < 0; });
    sfalsa();
    $("#griglia-vuota").hidden = ids.length > 0;
    if (usaFlip) {
      window.Flip.from(statoFlip, {
        duration: 0.75, ease: "power3.inOut", stagger: 0.025, absolute: true, nested: true,
        onEnter: (el) => gsap.fromTo(el, { opacity: 0, scale: 0.9, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: 0.7, delay: 0.15, stagger: 0.04, ease: "power3.out" }),
        onLeave: (el) => gsap.to(el, { opacity: 0, scale: 0.92, duration: 0.35, ease: "power2.in" }),
        onComplete: () => window.ScrollTrigger && window.ScrollTrigger.refresh()
      });
      window.dispatchEvent(new Event("filtri-applicati"));
    } else if (window.ScrollTrigger) {
      window.ScrollTrigger.refresh();
    }
  }

  function scegliCategoria(id, focus) {
    stato.categoria = id;
    $$(".categoria", contCategorie).forEach((b) => {
      const sel = b.dataset.categoria === id;
      b.setAttribute("aria-selected", sel);
      b.tabIndex = sel ? 0 : -1;
      if (sel && focus) b.focus();
    });
    muoviIndicatore();
    applicaFiltri(true);
  }

  contCategorie.addEventListener("click", (e) => {
    const b = e.target.closest(".categoria");
    if (b) scegliCategoria(b.dataset.categoria);
  });
  contCategorie.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
    const tab = $$(".categoria", contCategorie);
    let i = tab.findIndex((b) => b.dataset.categoria === stato.categoria);
    if (e.key === "ArrowRight") i = (i + 1) % tab.length;
    if (e.key === "ArrowLeft") i = (i - 1 + tab.length) % tab.length;
    if (e.key === "Home") i = 0;
    if (e.key === "End") i = tab.length - 1;
    e.preventDefault();
    scegliCategoria(tab[i].dataset.categoria, true);
  });
  contMateriali.addEventListener("click", (e) => {
    const b = e.target.closest(".materiale");
    if (!b) return;
    const id = b.dataset.materiale;
    stato.materiale = stato.materiale === id ? null : id;
    $$(".materiale", contMateriali).forEach((x) => x.setAttribute("aria-pressed", x.dataset.materiale === stato.materiale));
    aggiornaConteggi();
    muoviIndicatore();
    applicaFiltri(true);
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest('[data-azione="azzera-materiale"]')) return;
    stato.materiale = null;
    $$(".materiale", contMateriali).forEach((x) => x.setAttribute("aria-pressed", "false"));
    aggiornaConteggi();
    applicaFiltri(true);
  });

  disegnaCategorie();
  disegnaMateriali();
  disegnaGriglia();
  applicaFiltri(false);
  requestAnimationFrame(muoviIndicatore);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(muoviIndicatore);
  window.addEventListener("resize", () => { muoviIndicatore(); sfalsa(); });

  // la vetrina si apre: ogni teca si svela dal basso
  function svela(lotto, ritardo) {
    lotto = lotto.filter((el) => !el.dataset.svelato);
    if (!lotto.length) return;
    lotto.forEach((el) => { el.dataset.svelato = "1"; });
    gsap.to(lotto.map((el) => $(".gioiello-arte", el)), { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, delay: ritardo || 0, ease: "power4.inOut", stagger: 0.12, clearProps: "clipPath" });
    gsap.to(lotto.map((el) => $(".gioiello-arte > svg, .gioiello-arte > img", el)), { scale: 1, duration: 1.8, delay: ritardo || 0, ease: "power3.out", stagger: 0.12, clearProps: "transform" });
    gsap.to(lotto.map((el) => $$(".gioiello-testo, .gioiello-materiali", el)).flat(), { opacity: 1, y: 0, duration: 0.9, delay: (ritardo || 0) + 0.5, stagger: 0.06, ease: "power3.out", clearProps: "transform,opacity" });
  }
  if (haGsap && !riduci && window.ScrollTrigger) {
    gsap.set(".gioiello-arte", { clipPath: "inset(100% 0% 0% 0%)" });
    gsap.set(".gioiello-arte > svg, .gioiello-arte > img", { scale: 1.25 });
    gsap.set(".gioiello-testo, .gioiello-materiali", { opacity: 0, y: 14 });
    window.ScrollTrigger.batch(".gioiello", { start: "top 88%", once: true, onEnter: (lotto) => svela(lotto) });
  }
  window.addEventListener("filtri-applicati", () => {
    if (!haGsap || riduci) return;
    const r = griglia.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) svela(schede.filter((s) => !s.hidden), 0.2);
  });

  /* ---------------------------------------------------------------------
     Visore: sfoglia i gioielli
     --------------------------------------------------------------------- */
  const visore = $("#visore");
  const v = {
    lista: [], indice: 0, foto: 0, aperto: false, origine: null,
    arte: $("#visore-arte"), conta: $("#visore-conta"), cat: $("#visore-categoria"), nome: $("#visore-nome"),
    descr: $("#visore-descrizione"), dett: $("#visore-dettagli"), prezzo: $("#visore-prezzo"),
    mini: $("#visore-miniature"), punti: $("#visore-foto-punti"), mail: $("#visore-info-mail")
  };

  function disegnaMiniature() {
    v.mini.innerHTML = v.lista.map((g, i) =>
      `<button class="visore-miniatura" type="button" data-i="${i}" aria-label="${esc(g.nome)}">${arteGioiello(g)}</button>`).join("");
  }

  function mostra(i, verso) {
    const n = v.lista.length;
    v.indice = (i + n) % n;
    const g = v.lista[v.indice];
    const foto = Array.isArray(g.foto) ? g.foto : (g.foto ? [g.foto] : []);
    if (verso === undefined) v.foto = 0;
    const nuovo = document.createElement("div");
    nuovo.style.cssText = "width:100%;height:100%";
    nuovo.innerHTML = arteGioiello(g, v.foto);
    const vecchio = v.arte.firstElementChild;
    if (vecchio && haGsap && !riduci && verso) {
      gsap.to(vecchio, { xPercent: -verso * 12, opacity: 0, duration: 0.45, ease: "power2.in", onComplete: () => vecchio.remove() });
      nuovo.style.position = "absolute";
      nuovo.style.inset = "0";
      v.arte.style.position = "relative";
      v.arte.appendChild(nuovo);
      gsap.fromTo(nuovo, { xPercent: verso * 14, opacity: 0, scale: 1.04 }, { xPercent: 0, opacity: 1, scale: 1, duration: 0.8, delay: 0.15, ease: "power3.out" });
      gsap.fromTo([v.cat, v.nome, v.descr, v.dett, v.prezzo], { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, delay: 0.1, ease: "power3.out" });
    } else {
      v.arte.innerHTML = "";
      v.arte.appendChild(nuovo);
    }
    v.conta.textContent = `${v.indice + 1} di ${n}`;
    v.cat.textContent = nomeCategoria(g.categoria) + (g.pezzoUnico ? ", pezzo unico" : "");
    v.nome.textContent = g.nome;
    v.descr.textContent = g.descrizione;
    v.dett.innerHTML = (g.dettagli || []).map((d) => `<li>${esc(d)}</li>`).join("");
    v.prezzo.textContent = g.prezzo ? g.prezzo : "Prezzo su richiesta";
    v.mail.href = `mailto:${C.contatti.email}?subject=${encodeURIComponent("Informazioni su " + g.nome)}&body=${encodeURIComponent("Buongiorno, vorrei avere informazioni sul gioiello \"" + g.nome + "\" (" + nomeCategoria(g.categoria) + ").\n\n")}`;
    v.punti.innerHTML = foto.length > 1 ? foto.map((_, k) => `<button type="button" data-foto="${k}" aria-label="Foto ${k + 1}" aria-current="${k === v.foto}"></button>`).join("") : "";
    $$(".visore-miniatura", v.mini).forEach((b, k) => {
      b.setAttribute("aria-current", k === v.indice);
      if (k === v.indice) b.scrollIntoView({ block: "nearest", inline: "center", behavior: riduci ? "auto" : "smooth" });
    });
  }

  function apriVisore(id, evento) {
    v.lista = visibili();
    const i = v.lista.findIndex((g) => g.id === id);
    v.origine = document.activeElement;
    disegnaMiniature();
    visore.hidden = false;
    v.aperto = true;
    bloccaScorrimento(true);
    mostra(i < 0 ? 0 : i);
    const x = evento && evento.clientX ? evento.clientX : window.innerWidth / 2;
    const y = evento && evento.clientY ? evento.clientY : window.innerHeight / 2;
    v.punto = [x, y];
    if (haGsap && !riduci) {
      const R = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      gsap.fromTo(visore, { clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R + 20}px at ${x}px ${y}px)`, duration: 0.9, ease: "power3.inOut", clearProps: "clipPath" });
      gsap.from(v.arte, { scale: 0.86, opacity: 0, duration: 1.1, delay: 0.25, ease: "power3.out" });
      gsap.from([v.cat, v.nome, v.descr, v.dett, v.prezzo, ".visore-info .azioni"], { opacity: 0, y: 26, duration: 0.8, stagger: 0.06, delay: 0.4, ease: "power3.out" });
      gsap.from(".visore-miniatura", { opacity: 0, y: 20, duration: 0.6, stagger: 0.03, delay: 0.5, ease: "power3.out", clearProps: "opacity,transform" });
    }
    $("#visore-chiudi").focus({ preventScroll: true });
  }

  function chiudiVisore(poi) {
    if (!v.aperto) return;
    v.aperto = false;
    const fine = () => {
      visore.hidden = true;
      bloccaScorrimento(false);
      if (typeof poi === "function") poi();
      else if (v.origine) v.origine.focus({ preventScroll: true });
    };
    if (haGsap && !riduci) {
      const [x, y] = v.punto || [window.innerWidth / 2, window.innerHeight / 2];
      const R = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      gsap.fromTo(visore, { clipPath: `circle(${R + 20}px at ${x}px ${y}px)` }, { clipPath: `circle(0px at ${x}px ${y}px)`, duration: 0.7, ease: "power3.inOut", onComplete: () => { gsap.set(visore, { clearProps: "clipPath" }); fine(); } });
    } else fine();
  }

  $("#visore-chiudi").addEventListener("click", () => chiudiVisore());
  $("#visore-prec").addEventListener("click", () => mostra(v.indice - 1, -1));
  $("#visore-succ").addEventListener("click", () => mostra(v.indice + 1, 1));
  v.mini.addEventListener("click", (e) => {
    const b = e.target.closest(".visore-miniatura");
    if (b) { const k = +b.dataset.i; if (k !== v.indice) mostra(k, k > v.indice ? 1 : -1); }
  });
  v.punti.addEventListener("click", (e) => {
    const b = e.target.closest("[data-foto]");
    if (!b) return;
    v.foto = +b.dataset.foto;
    mostra(v.indice, 0);
  });
  $("#visore-personalizza").addEventListener("click", () => {
    const g = v.lista[v.indice];
    chiudiVisore(() => {
      if (window.SuMisura) window.SuMisura.precompila(g);
      vaiA("#su-misura");
    });
  });
  document.addEventListener("keydown", (e) => {
    if (!v.aperto) return;
    if (e.key === "Escape") chiudiVisore();
    else if (e.key === "ArrowRight") mostra(v.indice + 1, 1);
    else if (e.key === "ArrowLeft") mostra(v.indice - 1, -1);
    else if (e.key === "Tab") {
      const f = $$('button, a[href], [tabindex]:not([tabindex="-1"])', visore).filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const primo = f[0], ultimo = f[f.length - 1];
      if (e.shiftKey && document.activeElement === primo) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primo.focus(); }
    }
  });
  // scorrimento con il dito
  (function swipe() {
    const scena = $(".visore-scena");
    let x0 = null, y0 = null;
    scena.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; });
    scena.addEventListener("pointerup", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) mostra(v.indice + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      x0 = null;
    });
  })();

  /* ---------------------------------------------------------------------
     Storia: chi è, come lavora, le tappe
     --------------------------------------------------------------------- */
  (function storia() {
    const S = D.storia;
    $("#chi-titolo").textContent = S.titolo;
    $("#chi-paragrafi").innerHTML = S.paragrafi.map((p) => `<p>${esc(p)}</p>`).join("");
    $("#chi-citazione").textContent = S.citazione;
    $("#chi-firma").textContent = S.firma;
    $("#chi-ritratto").innerHTML = S.foto
      ? `<img src="${esc(S.foto)}" alt="Il Coralliere al lavoro nel suo laboratorio" loading="lazy">`
      : Arte.render({ tipo: "banco" }, { titolo: "Dal ramo di corallo grezzo al gioiello finito" });

    const romani = ["I", "II", "III", "IV", "V", "VI", "VII"];
    $("#processo-traccia").innerHTML = D.processo.map((f, i) => `
      <li class="fase">
        <div class="fase-arte">${f.foto ? `<img src="${esc(f.foto)}" alt="" loading="lazy">` : Arte.render({ tipo: "fase", n: i + 1 })}</div>
        <div class="fase-testo-blocco">
          <span class="fase-numero" aria-hidden="true">${romani[i] || i + 1}</span>
          <h4 class="fase-titolo"><span class="visivamente-nascosto">Fase ${i + 1}: </span>${esc(f.titolo)}</h4>
          <p class="fase-testo">${esc(f.testo)}</p>
        </div>
      </li>`).join("");

    $("#cronologia-lista").innerHTML = D.cronologia.map((c) => `
      <li>
        <span class="cronologia-anno">${esc(c.anno)}</span>
        <div><h4 class="cronologia-titolo">${esc(c.titolo)}</h4><p class="cronologia-testo">${esc(c.testo)}</p></div>
      </li>`).join("");
  })();

  // scorrimento orizzontale delle fasi (solo schermi larghi)
  if (haGsap && window.ScrollTrigger && !riduci) {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 761px)", () => {
      document.documentElement.classList.add("con-pin");
      const traccia = $("#processo-traccia");
      const distanza = () => Math.max(0, traccia.scrollWidth - window.innerWidth);
      const tw = gsap.to(traccia, {
        x: () => -distanza(), ease: "none",
        scrollTrigger: {
          trigger: "#processo", start: "top top", end: () => "+=" + distanza(),
          pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1
        }
      });
      gsap.to(".processo-avanzamento span", {
        scaleX: 1, ease: "none",
        scrollTrigger: { trigger: "#processo", start: "top top", end: () => "+=" + distanza(), scrub: true, invalidateOnRefresh: true }
      });
      $$(".fase", traccia).forEach((f) => {
        gsap.from($(".fase-numero", f), {
          xPercent: 40, opacity: 0, ease: "none",
          scrollTrigger: { trigger: f, containerAnimation: tw, start: "left 95%", end: "left 45%", scrub: true }
        });
      });
      return () => { document.documentElement.classList.remove("con-pin"); gsap.set(traccia, { clearProps: "transform" }); };
    });
  }

  // il ramo della cronologia cresce mentre scorri
  (function ramoCronologia() {
    const svg = $("#cronologia-ramo");
    const lista = $("#cronologia-lista");
    let trigger = null;
    function costruisci() {
      const h = lista.offsetHeight;
      const w = svg.getBoundingClientRect().width || 80;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      const xc = w * 0.32;
      let d = `M${xc} 0`;
      let y = 0;
      const voci = $$("li", lista);
      const rami = [];
      voci.forEach((li, i) => {
        const yi = li.offsetTop + 44;
        const meta = (y + yi) / 2;
        d += ` C${xc + (i % 2 ? -10 : 10)} ${meta} ${xc + (i % 2 ? 8 : -8)} ${meta} ${xc} ${yi}`;
        y = yi;
        const lato = 1;
        const xf = i % 2 ? w * 0.72 : w * 0.94;
        rami.push(`M${xc} ${yi} C${xc + lato * w * 0.16} ${yi - 4} ${(xc + xf) / 2} ${yi - 10} ${xf} ${yi - 30}`);
        const xm = xc + lato * w * 0.28;
        rami.push(`M${xm} ${yi - 7} C${xm + lato * 4} ${yi - 18} ${xm + lato * 2} ${yi - 28} ${xm + lato * 10} ${yi - 40}`);
      });
      d += ` C${xc + 6} ${(y + h) / 2} ${xc - 6} ${(y + h) / 2} ${xc} ${h - 10}`;
      svg.innerHTML = `<path class="tronco" d="${d}" stroke-width="3"/>` + rami.map((r) => `<path class="ramo" d="${r}" stroke-width="2"/>`).join("") +
        voci.map((li) => `<circle cx="${xc}" cy="${li.offsetTop + 44}" r="5" fill="#E2442F"/>`).join("");
      const tronco = $(".tronco", svg);
      const L = tronco.getTotalLength();
      tronco.style.strokeDasharray = L;
      tronco.style.strokeDashoffset = riduci ? 0 : L;
      $$(".ramo", svg).forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = riduci ? 0 : l; });
      if (!haGsap || riduci || !window.ScrollTrigger) return;
      if (trigger) trigger.kill();
      const rami2 = $$(".ramo", svg), punti = $$("circle", svg);
      gsap.set(punti, { scale: 0, transformOrigin: "center", transformBox: "fill-box" });
      trigger = window.ScrollTrigger.create({
        trigger: lista, start: "top 75%", end: "bottom 60%", scrub: 0.6,
        onUpdate: (st) => {
          tronco.style.strokeDashoffset = L * (1 - st.progress);
          voci.forEach((li, i) => {
            const soglia = (li.offsetTop + 44) / lista.offsetHeight;
            const f = Math.max(0, Math.min(1, (st.progress - soglia) * 8 + 0.4));
            [rami2[i * 2], rami2[i * 2 + 1]].forEach((p) => { if (p) p.style.strokeDashoffset = p.getTotalLength() * (1 - f); });
            gsap.set(punti[i], { scale: f > 0 ? 1 : 0 });
            li.style.opacity = (0.35 + 0.65 * Math.min(1, f * 1.4)).toFixed(2);
          });
        }
      });
    }
    costruisci();
    let t;
    window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(costruisci, 200); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(costruisci);
  })();

  /* ---------------------------------------------------------------------
     Contatti e piede
     --------------------------------------------------------------------- */
  (function contatti() {
    const c = C.contatti;
    const em = $("#contatto-email");
    em.textContent = c.email;
    em.href = "mailto:" + c.email;
    const tel = $("#contatto-telefono");
    tel.textContent = c.telefono;
    tel.href = "tel:" + c.telefono.replace(/[^\d+]/g, "");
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

  /* Informativa privacy */
  const informativa = $("#informativa");
  let origineInformativa = null;
  document.addEventListener("click", (e) => {
    if (e.target.closest('[data-azione="informativa"]')) {
      e.preventDefault();
      origineInformativa = document.activeElement;
      informativa.hidden = false;
      bloccaScorrimento(true);
      $("#informativa-chiudi").focus();
    }
  });
  function chiudiInformativa() {
    informativa.hidden = true;
    bloccaScorrimento(false);
    if (origineInformativa) origineInformativa.focus();
  }
  $("#informativa-chiudi").addEventListener("click", chiudiInformativa);
  informativa.addEventListener("click", (e) => { if (e.target === informativa) chiudiInformativa(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !informativa.hidden) chiudiInformativa(); });

  /* Esposizione per gli altri moduli */
  window.Coralliere = { lenis, vaiA, esc, nomeCategoria, nomeMateriale, refresh: () => window.ScrollTrigger && window.ScrollTrigger.refresh() };

  aperturaSito();
  window.addEventListener("load", () => window.ScrollTrigger && window.ScrollTrigger.refresh());
})();
