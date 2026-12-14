/* ==========================================================================
   Il Coralliere — il fondale animato dell'apertura
   Colonie di corallo rosso che crescono, polipi bianchi che si aprono,
   neve marina, raggi di luce e una torcia da sub che segue il cursore.
   ========================================================================== */
(function () {
  "use strict";

  const canvas = document.getElementById("fondale");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const riduci = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const generatore = window.CoralArt ? window.CoralArt.generatore : (s) => () => Math.random();

  const ABISSO = [11, 43, 60];
  const TONI = {
    ombra: [74, 11, 8], scuro: [163, 35, 26], base: [222, 67, 48], chiaro: [255, 125, 96], luce: [255, 198, 178]
  };

  let W = 0, H = 0, DPR = 1;
  let colonie = [], particelle = [], raggi = [], sprite = null;
  let avviato = false, inizio = 0, visibile = true, ultimoMovimento = -1e9, frame = 0;
  const torcia = { x: 0.7, y: 0.5, tx: 0.7, ty: 0.5 };

  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  const rgb = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a == null ? 1 : a})`;
  const versoAbisso = (c, f) => [lerp(c[0], ABISSO[0], f), lerp(c[1], ABISSO[1], f), lerp(c[2], ABISSO[2], f)];

  /* ---------- Generazione di una colonia ---------- */
  function generaColonia(seme, bx, by, altezza, spessore, livelli, profondita, tronchi) {
    const rnd = generatore(seme);
    const segs = [];
    const polipi = [];
    const L = altezza / 3.1;
    function cresci(x0, y0, a0, lung, w, liv, t0) {
      const n = 3 + Math.floor(rnd() * 3);
      let x = x0, y = y0, a = a0, t = t0;
      for (let i = 0; i < n; i++) {
        a += (rnd() - 0.5) * 0.5 + (-Math.PI / 2 - a) * 0.08;
        const l = lung / n;
        const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l;
        const w2 = w * (1 - 0.2 / n * (i + 1));
        segs.push({ x1: x, y1: y, x2: nx, y2: ny, w: (w + w2) / 2, t: t, l: l });
        if (profondita < 0.6 && rnd() < 0.28) {
          polipi.push({ x: lerp(x, nx, rnd()), y: lerp(y, ny, rnd()), t: t + l * 0.5, s: 1.4 + rnd() * 1.6, ph: rnd() * 6.28, apertura: 0 });
        }
        t += l; x = nx; y = ny;
      }
      const wf = w * 0.76;
      if (liv <= 0 || wf < 1.1) {
        if (profondita < 0.6) polipi.push({ x: x, y: y, t: t, s: 2 + rnd() * 1.6, ph: rnd() * 6.28, apertura: 0 });
        return;
      }
      const figli = rnd() < 0.34 ? 3 : 2;
      for (let f = 0; f < figli; f++) {
        const lato = figli === 2 ? (f ? 1 : -1) : f - 1;
        cresci(x, y, a + lato * (0.3 + rnd() * 0.45), lung * (0.62 + rnd() * 0.2), wf * (lato === 0 ? 0.95 : 0.8), liv - 1, t);
      }
    }
    for (let k = 0; k < tronchi; k++) {
      const off = (k - (tronchi - 1) / 2);
      cresci(bx + off * spessore * 0.8, by, -Math.PI / 2 + off * 0.42 + (rnd() - 0.5) * 0.2, L * (k === Math.floor(tronchi / 2) ? 1 : 0.8), spessore * (k === Math.floor(tronchi / 2) ? 1 : 0.8), livelli, 0);
    }
    let maxT = 0, minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    segs.forEach((s) => {
      maxT = Math.max(maxT, s.t + s.l);
      minX = Math.min(minX, s.x1 - s.w, s.x2 - s.w); maxX = Math.max(maxX, s.x1 + s.w, s.x2 + s.w);
      minY = Math.min(minY, s.y1 - s.w, s.y2 - s.w); maxY = Math.max(maxY, s.y1 + s.w, s.y2 + s.w);
    });
    const c = {
      bx, by, segs, polipi, maxT, profondita, cache: null,
      box: { x: minX - 8, y: minY - 8, w: maxX - minX + 16, h: maxY - minY + 16 },
      ritardo: profondita * 0.9, durata: 2.6 + (1 - profondita) * 1.2,
      fase: rnd() * 6.28, oscillazione: 0.012 + (1 - profondita) * 0.01
    };
    const f = profondita * 0.72;
    c.colori = {
      ombra: versoAbisso(TONI.ombra, f), scuro: versoAbisso(TONI.scuro, f), base: versoAbisso(TONI.base, f),
      chiaro: versoAbisso(TONI.chiaro, f), luce: versoAbisso(TONI.luce, f)
    };
    return c;
  }

  function disegnaSegmenti(g, c, crescita) {
    const lim = crescita * c.maxT;
    const strati = [
      [c.colori.ombra, 1.06, 0.06, 1],
      [c.colori.scuro, 0.95, 0, 1],
      [c.colori.base, 0.66, -0.13, 1],
      [c.colori.chiaro, 0.3, -0.24, 0.85],
      [c.colori.luce, 0.1, -0.28, 0.5]
    ];
    g.lineCap = "round";
    for (let s = 0; s < strati.length; s++) {
      const st = strati[s];
      if (c.profondita > 0.6 && s > 2) break;
      g.strokeStyle = rgb(st[0], st[3]);
      for (let i = 0; i < c.segs.length; i++) {
        const q = c.segs[i];
        if (q.t > lim) continue;
        const f = Math.min(1, (lim - q.t) / q.l);
        const o = q.w * st[2];
        g.lineWidth = Math.max(0.5, q.w * st[1]);
        g.beginPath();
        g.moveTo(q.x1 + o, q.y1 + o);
        g.lineTo(lerp(q.x1, q.x2, f) + o, lerp(q.y1, q.y2, f) + o);
        g.stroke();
      }
    }
  }

  function creaCache(c) {
    const off = document.createElement("canvas");
    off.width = Math.ceil(c.box.w * DPR);
    off.height = Math.ceil(c.box.h * DPR);
    const g = off.getContext("2d");
    g.scale(DPR, DPR);
    g.translate(-c.box.x, -c.box.y);
    if (c.profondita > 0.6 && "filter" in g) g.filter = "blur(1.6px)";
    disegnaSegmenti(g, c, 1);
    c.cache = off;
  }

  /* ---------- Neve marina e raggi ---------- */
  function creaSprite() {
    const s = document.createElement("canvas");
    s.width = s.height = 64;
    const g = s.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(232,244,248,1)");
    gr.addColorStop(0.25, "rgba(232,244,248,.55)");
    gr.addColorStop(1, "rgba(232,244,248,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return s;
  }

  function costruisci() {
    const rnd = generatore(20261214);
    const mobile = W < 760;
    colonie = [];
    // lontane
    const lontane = mobile ? 3 : 6;
    for (let i = 0; i < lontane; i++) {
      const x = W * (0.05 + i / lontane * 0.95 + rnd() * 0.06);
      colonie.push(generaColonia(100 + i, x, H + 6, H * (0.16 + rnd() * 0.12), Math.max(3, H * 0.008), 4, 0.88, 2));
    }
    // medie
    if (!mobile) {
      colonie.push(generaColonia(201, W * 0.06, H + 8, H * 0.34, H * 0.016, 4, 0.5, 2));
      colonie.push(generaColonia(202, W * 0.95, H + 8, H * 0.46, H * 0.02, 5, 0.42, 2));
      colonie.push(generaColonia(203, W * 0.5, H + 8, H * 0.2, H * 0.011, 4, 0.55, 1));
    } else {
      colonie.push(generaColonia(202, W * 0.05, H + 8, H * 0.24, H * 0.014, 4, 0.48, 2));
    }
    // la colonia principale
    colonie.push(mobile
      ? generaColonia(301, W * 0.7, H + 10, H * 0.44, H * 0.022, 5, 0, 3)
      : generaColonia(301, W * 0.8, H + 12, H * 0.74, H * 0.03, 5, 0, 3));
    colonie.sort((a, b) => b.profondita - a.profondita);
    if (avviato && performance.now() - inizio > 6000) colonie.forEach(creaCache);

    particelle = [];
    const np = mobile ? 70 : 150;
    for (let i = 0; i < np; i++) {
      particelle.push({ x: rnd() * W, y: rnd() * H, z: 0.15 + rnd() * 0.85, ph: rnd() * 6.28, v: 0.08 + rnd() * 0.22 });
    }
    raggi = [];
    for (let i = 0; i < 6; i++) {
      raggi.push({ x: 0.08 + i * 0.17 + rnd() * 0.06, w: 0.05 + rnd() * 0.09, ph: rnd() * 6.28, v: 0.15 + rnd() * 0.25 });
    }
  }

  function ridimensiona() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.75);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    costruisci();
    if (riduci) disegna(performance.now());
  }

  /* ---------- Disegno ---------- */
  function sfondo() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1C5A74");
    g.addColorStop(0.38, "#103B51");
    g.addColorStop(1, "#061A26");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function disegnaRaggi(t) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    raggi.forEach((r) => {
      const a = 0.05 + 0.04 * Math.sin(t * r.v + r.ph);
      const x = (r.x + Math.sin(t * 0.07 + r.ph) * 0.02) * W;
      const w = r.w * W;
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.8);
      g.addColorStop(0, `rgba(170,220,236,${a})`);
      g.addColorStop(1, "rgba(170,220,236,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.3, -10);
      ctx.lineTo(x + w * 0.3, -10);
      ctx.lineTo(x + w * 1.1 + H * 0.22, H * 0.85);
      ctx.lineTo(x - w * 0.6 + H * 0.22, H * 0.85);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  function disegnaParticelle(t, primoPiano) {
    const px = (torcia.x - 0.5), py = (torcia.y - 0.5);
    for (let i = 0; i < particelle.length; i++) {
      const p = particelle[i];
      if ((p.z > 0.8) !== primoPiano) continue;
      if (!riduci) {
        p.y += p.v * p.z * 0.6;
        p.x += Math.sin(t * 0.4 + p.ph) * 0.08 * p.z;
        if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
      }
      const x = p.x - px * 40 * p.z, y = p.y - py * 24 * p.z;
      const s = (primoPiano ? 14 : 3.2) * p.z;
      ctx.globalAlpha = primoPiano ? 0.12 : 0.12 + 0.4 * p.z;
      ctx.drawImage(sprite, x - s, y - s, s * 2, s * 2);
    }
    ctx.globalAlpha = 1;
  }

  function disegnaPolipi(c, tempo, crescita) {
    if (!c.polipi.length) return;
    const lim = crescita * c.maxT;
    const tx = torcia.x * W, ty = torcia.y * H;
    ctx.lineCap = "round";
    for (let i = 0; i < c.polipi.length; i++) {
      const p = c.polipi[i];
      if (p.t > lim) continue;
      // i polipi si ritirano quando la torcia passa vicino
      const d = Math.hypot(p.x - tx, p.y - ty);
      const obiettivo = d < 70 ? 0.15 : 1;
      p.apertura = lerp(p.apertura, obiettivo, d < 70 ? 0.2 : 0.03);
      const r = p.s * p.apertura * (0.88 + 0.12 * Math.sin(tempo * 1.4 + p.ph));
      if (r < 0.3) continue;
      ctx.strokeStyle = "rgba(255,247,240,.85)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4 + p.ph;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + Math.cos(a) * r * 1.8, p.y + Math.sin(a) * r * 1.8);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(255,240,232,.9)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.6, r * 0.35), 0, 6.283);
      ctx.fill();
    }
  }

  function disegnaColonia(c, tempo, sec) {
    const crescita = avviato ? easeOut((sec - c.ritardo) / c.durata) : 0;
    if (crescita <= 0) return;
    const ang = riduci ? 0 : Math.sin(tempo * 0.5 + c.fase) * c.oscillazione;
    ctx.save();
    ctx.translate(c.bx, c.by);
    ctx.rotate(ang);
    ctx.translate(-c.bx, -c.by);
    if (crescita >= 1) {
      if (!c.cache) creaCache(c);
      ctx.drawImage(c.cache, c.box.x, c.box.y, c.box.w, c.box.h);
    } else {
      disegnaSegmenti(ctx, c, crescita);
    }
    disegnaPolipi(c, tempo, crescita);
    ctx.restore();
  }

  function disegnaTorcia() {
    const x = torcia.x * W, y = torcia.y * H;
    const R = Math.max(W, H) * 0.62;
    const buio = ctx.createRadialGradient(x, y, 0, x, y, R);
    buio.addColorStop(0, "rgba(3,16,24,0)");
    buio.addColorStop(0.22, "rgba(3,16,24,0)");
    buio.addColorStop(0.6, "rgba(3,16,24,.42)");
    buio.addColorStop(1, "rgba(3,16,24,.7)");
    ctx.fillStyle = buio;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const luce = ctx.createRadialGradient(x, y, 0, x, y, R * 0.32);
    luce.addColorStop(0, "rgba(255,196,170,.13)");
    luce.addColorStop(1, "rgba(255,196,170,0)");
    ctx.fillStyle = luce;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function disegna(ora) {
    const sec = avviato ? (ora - inizio) / 1000 : 0;
    const tempo = ora / 1000;
    // la torcia vaga da sola se il cursore è fermo
    if (ora - ultimoMovimento > 2600 || riduci) {
      torcia.tx = 0.72 + 0.12 * Math.sin(tempo * 0.27);
      torcia.ty = 0.55 + 0.14 * Math.sin(tempo * 0.19 + 1.3);
    }
    torcia.x = lerp(torcia.x, torcia.tx, riduci ? 1 : 0.06);
    torcia.y = lerp(torcia.y, torcia.ty, riduci ? 1 : 0.06);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    sfondo();
    disegnaRaggi(tempo);
    disegnaParticelle(tempo, false);
    const effSec = riduci ? 99 : sec;
    for (let i = 0; i < colonie.length; i++) disegnaColonia(colonie[i], tempo, effSec);
    disegnaParticelle(tempo, true);
    disegnaTorcia();
  }

  function ciclo(ora) {
    if (visibile && !document.hidden) disegna(ora);
    frame = requestAnimationFrame(ciclo);
  }

  /* ---------- Eventi ---------- */
  function muovi(e) {
    const r = canvas.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    torcia.tx = (p.clientX - r.left) / r.width;
    torcia.ty = (p.clientY - r.top) / r.height;
    ultimoMovimento = performance.now();
  }

  sprite = creaSprite();
  ridimensiona();
  let timer;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(ridimensiona, 160);
  });
  const hero = canvas.closest("section") || canvas;
  hero.addEventListener("pointermove", muovi, { passive: true });
  hero.addEventListener("touchmove", muovi, { passive: true });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((v) => { visibile = v[0].isIntersecting; }, { threshold: 0 }).observe(canvas);
  }

  window.Fondale = {
    avvia() {
      if (avviato) return;
      avviato = true;
      inizio = performance.now();
      if (riduci) { colonie.forEach(creaCache); disegna(performance.now()); }
    }
  };

  if (riduci) {
    disegna(performance.now());
  } else {
    frame = requestAnimationFrame(ciclo);
  }
})();
