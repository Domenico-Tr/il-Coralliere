/* ==========================================================================
   Il Coralliere — illustrazioni dei gioielli generate in SVG
   Ogni gioiello del catalogo che non ha ancora una foto viene disegnato qui,
   a partire dalla sua "ricetta" (tipo, stile, pietra, metallo).
   Quando caricherai le foto vere basta compilare il campo `foto` in data.js.
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- Palette dei materiali ---------- */
  const METALLI = {
    "oro-giallo": ["#5C4116", "#B4863A", "#F6DE9E", "#C8983F", "#FFF4D2", "#7E5A22"],
    "oro-rosa":   ["#5E3125", "#B46F59", "#F8D0BE", "#C7826B", "#FFE9DF", "#844A3A"],
    "oro-bianco": ["#545B64", "#A6AEB8", "#F3F5F8", "#B5BDC6", "#FFFFFF", "#757D87"],
    "argento":    ["#4C4F55", "#989DA4", "#ECEEF0", "#A9AEB5", "#FFFFFF", "#6C7077"]
  };

  const PIETRE = {
    "corallo":      { luce: "#FFC9BA", chiaro: "#FF7B5E", base: "#E2442F", scuro: "#A6231A", ombra: "#560E0A" },
    "corallo-rosa": { luce: "#FFF6F1", chiaro: "#FCD9CB", base: "#F0AE98", scuro: "#C57A66", ombra: "#74402F" },
    "zaffiro":      { luce: "#C4DAFF", chiaro: "#5089F5", base: "#1D47B8", scuro: "#0D226C", ombra: "#040C33" },
    "smeraldo":     { luce: "#CFF8E0", chiaro: "#3DCB8B", base: "#12875A", scuro: "#085236", ombra: "#022014" },
    "diamante":     { luce: "#FFFFFF", chiaro: "#EEF4FA", base: "#C8D5E2", scuro: "#8A9DB1", ombra: "#45556A" }
  };

  /* ---------- Utilità ---------- */
  let contatore = 0;
  const r1 = (n) => Math.round(n * 10) / 10;

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function generatore(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbHex(c) {
    return "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  }
  function mescola(a, b, t) {
    const A = hexRgb(a), B = hexRgb(b);
    return rgbHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
  }
  function tono(p, v) {
    const s = [p.ombra, p.scuro, p.base, p.chiaro, p.luce];
    const x = Math.max(0, Math.min(1, v)) * 4;
    const i = Math.min(3, Math.floor(x));
    return mescola(s[i], s[i + 1], x - i);
  }

  /* ---------- Definizioni (gradienti, filtri) ---------- */
  function definizioni(u, metallo) {
    const m = METALLI[metallo] || METALLI["oro-giallo"];
    const stopsMetallo = [0, 0.22, 0.42, 0.6, 0.78, 1]
      .map((o, i) => `<stop offset="${o}" stop-color="${m[i]}"/>`).join("");
    let s = "<defs>";
    s += `<linearGradient id="${u}m" x1="0" y1="0" x2="1" y2="1">${stopsMetallo}</linearGradient>`;
    s += `<linearGradient id="${u}mv" x1="0" y1="0" x2="0" y2="1">${stopsMetallo}</linearGradient>`;
    s += `<linearGradient id="${u}ms" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m[5]}"/><stop offset=".5" stop-color="${m[0]}"/><stop offset="1" stop-color="${m[1]}"/></linearGradient>`;
    Object.keys(PIETRE).forEach((k) => {
      const p = PIETRE[k];
      s += `<radialGradient id="${u}p-${k}" cx=".38" cy=".32" r=".78" fx=".34" fy=".26">` +
        `<stop offset="0" stop-color="${p.luce}"/><stop offset=".2" stop-color="${p.chiaro}"/>` +
        `<stop offset=".55" stop-color="${p.base}"/><stop offset=".86" stop-color="${p.scuro}"/>` +
        `<stop offset="1" stop-color="${p.ombra}"/></radialGradient>`;
      s += `<linearGradient id="${u}pt-${k}" x1="0" y1="0" x2="1" y2="0">` +
        `<stop offset="0" stop-color="${p.scuro}"/><stop offset=".3" stop-color="${p.chiaro}"/>` +
        `<stop offset=".55" stop-color="${p.base}"/><stop offset="1" stop-color="${p.ombra}"/></linearGradient>`;
    });
    s += `<radialGradient id="${u}v" cx=".5" cy=".36" r=".9"><stop offset="0" stop-color="#1F5873"/>` +
      `<stop offset=".45" stop-color="#123F55"/><stop offset="1" stop-color="#071C28"/></radialGradient>`;
    s += `<radialGradient id="${u}l" cx=".5" cy=".34" r=".5"><stop offset="0" stop-color="#9FD3E6" stop-opacity=".16"/><stop offset="1" stop-color="#9FD3E6" stop-opacity="0"/></radialGradient>`;
    s += `<radialGradient id="${u}o"><stop offset="0" stop-color="#000" stop-opacity=".55"/>` +
      `<stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`;
    s += `<filter id="${u}b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>`;
    s += `<filter id="${u}t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/>` +
      `<feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0"/></filter>`;
    s += "</defs>";
    return s;
  }

  /* ---------- Elementi base ---------- */
  function velluto(u) {
    return `<rect width="400" height="500" fill="url(#${u}v)"/>` +
      `<rect width="400" height="500" filter="url(#${u}t)" opacity=".9"/>` +
      `<rect width="400" height="500" fill="url(#${u}l)"/>`;
  }

  function ombra(u, cx, cy, rx, ry, op) {
    return `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="url(#${u}o)" opacity="${op == null ? 1 : op}"/>`;
  }

  function scintilla(x, y, s, ritardo) {
    const d = `M0 ${-s}L${r1(s * 0.16)} ${r1(-s * 0.16)}L${s} 0L${r1(s * 0.16)} ${r1(s * 0.16)}L0 ${s}L${r1(-s * 0.16)} ${r1(s * 0.16)}L${-s} 0L${r1(-s * 0.16)} ${r1(-s * 0.16)}Z`;
    return `<g transform="translate(${r1(x)} ${r1(y)})"><path class="scintilla" style="animation-delay:${ritardo || 0}s" d="${d}" fill="#fff"/></g>`;
  }

  function cabochon(u, cx, cy, rx, ry, k) {
    const p = PIETRE[k] || PIETRE.corallo;
    return `<g>` +
      `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="url(#${u}p-${k})"/>` +
      `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="none" stroke="${p.ombra}" stroke-opacity=".45" stroke-width="1.2"/>` +
      `<ellipse cx="${r1(cx - rx * 0.3)}" cy="${r1(cy - ry * 0.45)}" rx="${r1(rx * 0.36)}" ry="${r1(ry * 0.15)}" fill="#fff" opacity=".6" transform="rotate(-16 ${r1(cx - rx * 0.3)} ${r1(cy - ry * 0.45)})"/>` +
      `<ellipse cx="${r1(cx + rx * 0.34)}" cy="${r1(cy + ry * 0.5)}" rx="${r1(rx * 0.2)}" ry="${r1(ry * 0.08)}" fill="${p.luce}" opacity=".3" transform="rotate(-16 ${r1(cx + rx * 0.34)} ${r1(cy + ry * 0.5)})"/>` +
      `</g>`;
  }

  function boule(u, cx, cy, r, k, scurisci) {
    let s = `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="url(#${u}p-${k})"/>` +
      `<ellipse cx="${r1(cx - r * 0.32)}" cy="${r1(cy - r * 0.38)}" rx="${r1(r * 0.3)}" ry="${r1(r * 0.17)}" fill="#fff" opacity=".55" transform="rotate(-28 ${r1(cx - r * 0.32)} ${r1(cy - r * 0.38)})"/>`;
    if (scurisci) s += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r + 0.2)}" fill="#04131C" opacity="${r1(scurisci * 100) / 100}"/>`;
    return s;
  }

  function castone(u, cx, cy, rx, ry, spessore) {
    const w = spessore || 5;
    return `<ellipse cx="${r1(cx)}" cy="${r1(cy + 1.5)}" rx="${r1(rx + w)}" ry="${r1(ry + w)}" fill="url(#${u}m)"/>` +
      `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx + 1)}" ry="${r1(ry + 1)}" fill="#2A1C0C" opacity=".55"/>`;
  }

  /* Pietra sfaccettata (taglio ovale / tondo) */
  function gemma(u, cx, cy, rx, ry, k, rnd, luccica) {
    const p = PIETRE[k] || PIETRE.zaffiro;
    const pt = (ang, sc) => [cx + Math.cos(ang) * rx * sc, cy + Math.sin(ang) * ry * sc];
    const T = [], M = [], G = [];
    for (let i = 0; i < 8; i++) {
      T.push(pt(i * Math.PI / 4 + Math.PI / 8, 0.52));
      M.push(pt(i * Math.PI / 4, 0.8));
    }
    for (let i = 0; i < 16; i++) G.push(pt(i * Math.PI / 8, 1));
    const luceAng = Math.atan2(-1, -0.8);
    const colore = (poly, bias) => {
      let x = 0, y = 0;
      poly.forEach((q) => { x += q[0]; y += q[1]; });
      x /= poly.length; y /= poly.length;
      const a = Math.atan2(y - cy, x - cx);
      const b = 0.5 + 0.5 * Math.cos(a - luceAng);
      return tono(p, 0.15 + b * 0.55 + (rnd() - 0.5) * 0.45 + bias);
    };
    const poly = (pts, fill) =>
      `<path d="M${pts.map((q) => r1(q[0]) + " " + r1(q[1])).join("L")}Z" fill="${fill}"/>`;
    let s = `<g stroke="${p.luce}" stroke-opacity=".28" stroke-width=".6" stroke-linejoin="round">`;
    for (let k2 = 0; k2 < 8; k2++) {
      const gA = G[(2 * k2 - 1 + 16) % 16], gB = G[2 * k2], gC = G[2 * k2 + 1];
      s += poly([M[k2], gA, gB], colore([M[k2], gA, gB], -0.05));
      s += poly([M[k2], gB, gC], colore([M[k2], gB, gC], 0.02));
    }
    for (let k2 = 0; k2 < 8; k2++) {
      const q = [M[k2], T[k2], M[(k2 + 1) % 8], G[2 * k2 + 1]];
      s += poly(q, colore(q, -0.08));
    }
    for (let k2 = 0; k2 < 8; k2++) {
      const q = [T[(k2 + 7) % 8], T[k2], M[k2]];
      s += poly(q, colore(q, 0.1));
    }
    s += poly(T, tono(p, 0.55 + rnd() * 0.12));
    s += `</g>`;
    s += `<path d="M${r1(T[4][0])} ${r1(T[4][1])}L${r1(T[5][0])} ${r1(T[5][1])}L${r1(T[6][0])} ${r1(T[6][1])}" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" fill="none"/>`;
    s += `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="none" stroke="${p.ombra}" stroke-opacity=".5" stroke-width="1"/>`;
    if (luccica !== false) s += scintilla(cx - rx * 0.32, cy - ry * 0.38, Math.max(6, rx * 0.34), rnd() * 2);
    return s;
  }

  /* Taglio smeraldo (a gradini) */
  function taglioSmeraldo(u, cx, cy, w, h, k, rnd) {
    const p = PIETRE[k] || PIETRE.smeraldo;
    const otta = (sc) => {
      const W = w * sc / 2, H = h * sc / 2, c = Math.min(w, h) * 0.17 * sc;
      return [[cx - W + c, cy - H], [cx + W - c, cy - H], [cx + W, cy - H + c], [cx + W, cy + H - c],
        [cx + W - c, cy + H], [cx - W + c, cy + H], [cx - W, cy + H - c], [cx - W, cy - H + c]];
    };
    const anelli = [otta(1), otta(0.8), otta(0.62), otta(0.46)];
    const lati = [-0.55, 0.15, 0.4, 0.25, -0.1, -0.35, -0.45, 0.05];
    let s = `<g stroke="${p.luce}" stroke-opacity=".25" stroke-width=".6" stroke-linejoin="round">`;
    for (let a = 0; a < 3; a++) {
      const A = anelli[a], B = anelli[a + 1];
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        const q = [A[i], A[j], B[j], B[i]];
        const v = 0.5 - lati[i] * 0.55 + (a % 2 ? 0.12 : -0.08) + (rnd() - 0.5) * 0.12;
        s += `<path d="M${q.map((z) => r1(z[0]) + " " + r1(z[1])).join("L")}Z" fill="${tono(p, v)}"/>`;
      }
    }
    const t = anelli[3];
    s += `<path d="M${t.map((z) => r1(z[0]) + " " + r1(z[1])).join("L")}Z" fill="${tono(p, 0.58)}"/>`;
    s += `<path d="M${r1(t[0][0])} ${r1(t[0][1] + 4)}L${r1(t[1][0])} ${r1(t[1][1] + 4)}" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>`;
    s += `</g>`;
    s += scintilla(cx - w * 0.22, cy - h * 0.2, Math.max(6, w * 0.16), rnd() * 2);
    return s;
  }

  /* Ramo di corallo: genera segmenti ramificati */
  function generaRamo(rnd, x, y, ang, lung, spess, livelli, verso) {
    const segs = [];
    const punte = [];
    const cresci = (x0, y0, a0, L, w, liv, t0) => {
      const n = 3 + Math.floor(rnd() * 3);
      let cx = x0, cy = y0, a = a0, t = t0;
      for (let i = 0; i < n; i++) {
        a += (rnd() - 0.5) * 0.42 + (verso - a) * 0.06;
        const l = L / n;
        const nx = cx + Math.cos(a) * l, ny = cy + Math.sin(a) * l;
        const w2 = w * (1 - 0.22 / n * (i + 1));
        segs.push({ x1: cx, y1: cy, x2: nx, y2: ny, w: (w + w2) / 2, t: t });
        t += l;
        cx = nx; cy = ny;
      }
      const wFine = w * 0.78;
      if (liv <= 0 || wFine < 1.6) { punte.push({ x: cx, y: cy, w: wFine, t: t }); return; }
      const figli = rnd() < 0.3 ? 3 : 2;
      for (let f = 0; f < figli; f++) {
        const lato = figli === 2 ? (f === 0 ? -1 : 1) : f - 1;
        const da = lato * (0.32 + rnd() * 0.42);
        cresci(cx, cy, a + da, L * (0.64 + rnd() * 0.2), wFine * (lato === 0 ? 0.95 : 0.78), liv - 1, t);
      }
    };
    cresci(x, y, ang, lung, spess, livelli, 0);
    return { segs, punte };
  }

  function disegnaRamo(ramo, k, luccica, rnd) {
    const p = PIETRE[k] || PIETRE.corallo;
    const strato = (col, fw, dx, op) =>
      `<g stroke="${col}" stroke-linecap="round" opacity="${op}">` +
      ramo.segs.map((s) => {
        const o = s.w * dx;
        return `<line x1="${r1(s.x1 + o)}" y1="${r1(s.y1 + o)}" x2="${r1(s.x2 + o)}" y2="${r1(s.y2 + o)}" stroke-width="${r1(Math.max(0.6, s.w * fw))}"/>`;
      }).join("") + `</g>`;
    let s = strato(p.ombra, 1.04, 0.06, 0.9);
    s += strato(p.scuro, 0.94, 0, 1);
    s += strato(p.base, 0.66, -0.12, 1);
    s += strato(p.chiaro, 0.3, -0.22, 0.85);
    s += strato(p.luce, 0.1, -0.27, 0.55);
    s += ramo.punte.map((q) => `<circle cx="${r1(q.x)}" cy="${r1(q.y)}" r="${r1(q.w * 0.55)}" fill="${p.base}"/>`).join("");
    if (luccica && rnd) {
      ramo.punte.slice(0, 3).forEach((q, i) => { s += scintilla(q.x - 2, q.y - 2, 5, i * 0.7); });
    }
    return s;
  }

  /* Distribuisce perle lungo una curva campionata */
  function campionaCubica(p0, c1, c2, p3, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, mt = 1 - t;
      out.push([
        mt * mt * mt * p0[0] + 3 * mt * mt * t * c1[0] + 3 * mt * t * t * c2[0] + t * t * t * p3[0],
        mt * mt * mt * p0[1] + 3 * mt * mt * t * c1[1] + 3 * mt * t * t * c2[1] + t * t * t * p3[1]
      ]);
    }
    return out;
  }

  function filoDiPerle(punti, rMin, rMax) {
    // punti: polilinea fitta; restituisce centri e raggi delle boule
    const lungh = [0];
    for (let i = 1; i < punti.length; i++) {
      lungh.push(lungh[i - 1] + Math.hypot(punti[i][0] - punti[i - 1][0], punti[i][1] - punti[i - 1][1]));
    }
    const tot = lungh[lungh.length - 1];
    const raggio = (d) => rMin + (rMax - rMin) * Math.sin(Math.PI * (d / tot));
    const perle = [];
    let d = rMin * 1.2;
    let j = 0;
    while (d < tot - rMin) {
      while (j < lungh.length - 1 && lungh[j + 1] < d) j++;
      const f = (d - lungh[j]) / Math.max(0.001, lungh[j + 1] - lungh[j]);
      const x = punti[j][0] + (punti[j + 1][0] - punti[j][0]) * f;
      const y = punti[j][1] + (punti[j + 1][1] - punti[j][1]) * f;
      const r = raggio(d);
      perle.push({ x, y, r });
      const rSucc = raggio(Math.min(tot, d + r * 2));
      d += r + rSucc + 0.6;
    }
    return perle;
  }

  function catena(u, d, spessore) {
    const w = spessore || 2.6;
    return `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="${w + 1.5}" transform="translate(2 4)" filter="url(#${u}b)"/>` +
      `<path d="${d}" fill="none" stroke="url(#${u}ms)" stroke-width="${w + 0.8}" stroke-linecap="round"/>` +
      `<path d="${d}" fill="none" stroke="url(#${u}m)" stroke-width="${w}" stroke-dasharray="4.5 2.2" stroke-linecap="round"/>`;
  }

  function anellino(u, cx, cy, r, w) {
    return `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="none" stroke="url(#${u}m)" stroke-width="${w || 3}"/>`;
  }

  function contorno(u, cx, cy, rx, ry, tipo, rnd, n) {
    const k = tipo === "corallo" ? "corallo" : tipo === "zaffiri" ? "zaffiro" : tipo === "smeraldi" ? "smeraldo" : "diamante";
    const quanti = n || 18;
    let s = `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx + 3)}" ry="${r1(ry + 3)}" fill="none" stroke="url(#${u}m)" stroke-width="13"/>`;
    for (let i = 0; i < quanti; i++) {
      const a = i / quanti * Math.PI * 2;
      const x = cx + Math.cos(a) * (rx + 3), y = cy + Math.sin(a) * (ry + 3);
      if (k === "corallo") s += boule(u, x, y, 4.6, k);
      else s += gemma(u, x, y, 4.6, 4.6, k, rnd, false);
    }
    s += scintilla(cx + rx * 0.7, cy - ry * 0.95, 5, rnd() * 2);
    return s;
  }

  /* Pietra principale secondo taglio */
  function pietraPrincipale(u, spec, cx, cy, sc, rnd) {
    const k = spec.pietra || "corallo";
    const taglio = spec.taglio || (k.indexOf("corallo") === 0 ? "cabochon" : k === "smeraldo" ? "smeraldo" : "ovale");
    let s = "";
    if (taglio === "smeraldo") {
      const w = 64 * sc, h = 50 * sc;
      s += `<rect x="${r1(cx - w / 2 - 5)}" y="${r1(cy - h / 2 - 5)}" width="${r1(w + 10)}" height="${r1(h + 10)}" rx="${r1(9 * sc)}" fill="url(#${u}m)"/>`;
      s += taglioSmeraldo(u, cx, cy, w, h, k, rnd);
    } else if (taglio === "cabochon") {
      const rx = 42 * sc, ry = 32 * sc;
      s += castone(u, cx, cy, rx, ry, 5);
      s += cabochon(u, cx, cy, rx, ry, k);
      s += scintilla(cx - rx * 0.3, cy - ry * 0.48, 7, rnd() * 2);
    } else {
      const rx = (taglio === "tondo" ? 34 : 40) * sc, ry = (taglio === "tondo" ? 34 : 30) * sc;
      s += castone(u, cx, cy, rx, ry, 4);
      s += gemma(u, cx, cy, rx, ry, k, rnd, true);
    }
    return s;
  }

  /* ---------- Composizioni per tipo ---------- */
  function anello(u, spec, rnd) {
    const cx = 200, cy = 318;
    let s = ombra(u, 200, 424, 120, 14, 0.9);
    // fascia
    s += `<path fill-rule="evenodd" fill="url(#${u}m)" d="M${cx - 98} ${cy}a98 102 0 1 0 196 0a98 102 0 1 0 -196 0Z M${cx - 80} ${cy - 8}a80 82 0 1 1 160 0a80 82 0 1 1 -160 0Z"/>`;
    s += `<clipPath id="${u}c"><ellipse cx="${cx}" cy="${cy - 8}" rx="80" ry="82"/></clipPath>`;
    s += `<path clip-path="url(#${u}c)" fill-rule="evenodd" fill="url(#${u}ms)" opacity=".9" d="M${cx - 80} ${cy - 8}a80 82 0 1 0 160 0a80 82 0 1 0 -160 0Z M${cx - 78} ${cy - 22}a78 78 0 1 1 156 0a78 78 0 1 1 -156 0Z"/>`;
    s += `<path d="M${cx - 92} ${cy + 20}A96 100 0 0 0 ${cx + 30} ${cy + 98}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round"/>`;
    // spalle e cestello
    s += `<path d="M${cx - 62} ${cy - 76}C${cx - 52} ${cy - 104} ${cx - 34} ${cy - 112} ${cx - 22} ${cy - 112}L${cx + 22} ${cy - 112}C${cx + 34} ${cy - 112} ${cx + 52} ${cy - 104} ${cx + 62} ${cy - 76}L${cx + 52} ${cy - 70}C${cx + 40} ${cy - 92} ${cx + 30} ${cy - 96} ${cx} ${cy - 96}C${cx - 30} ${cy - 96} ${cx - 40} ${cy - 92} ${cx - 52} ${cy - 70}Z" fill="url(#${u}m)"/>`;
    const sy = cy - 138;
    if (spec.contorno) {
      const big = spec.taglio === "smeraldo" ? [38, 30] : spec.taglio === "cabochon" || !spec.taglio ? [44, 34] : [42, 32];
      s += contorno(u, 200, sy, big[0] + 5, big[1] + 5, spec.contorno, rnd, 20);
    }
    s += pietraPrincipale(u, spec, 200, sy, 1, rnd);
    // griffe
    if (spec.taglio && spec.taglio !== "cabochon") {
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((q) => {
        const gx = 200 + q[0] * 30, gy = sy + q[1] * 23;
        s += `<circle cx="${gx}" cy="${gy}" r="4" fill="url(#${u}m)"/>`;
      });
    }
    s += scintilla(cx + 70, cy + 50, 6, 1.2);
    return s;
  }

  function collana(u, spec, rnd) {
    const k = spec.pietra || "corallo";
    let s = "";
    const stile = spec.stile || "boule";
    if (stile === "pendente") {
      const d = "M200 64C92 60 96 288 200 330C304 288 308 60 200 64";
      s += catena(u, d, 2.4);
      s += `<circle cx="200" cy="64" r="6" fill="url(#${u}m)"/>`;
      s += anellino(u, 200, 340, 9, 3.2);
      const sc = 1.05;
      s += `<g transform="translate(0 ${spec.contorno ? 58 : 46})">`;
      if (spec.contorno) s += contorno(u, 200, 340, 44 * sc, 34 * sc, spec.contorno, rnd, 20);
      s += pietraPrincipale(u, spec, 200, 340, sc, rnd);
      s += `</g>`;
      s += ombra(u, 200, 468, 70, 8, 0.6);
      return s;
    }
    const fili = stile === "fili" ? [0.74, 0.87, 1] : [1];
    fili.forEach((sc, i) => {
      const top = [200, 58];
      const L = campionaCubica(top, [200 - 170 * sc, 52], [200 - 168 * sc, 60 + 360 * sc], [200, 60 + 368 * sc], 120);
      const R = campionaCubica([200, 60 + 368 * sc], [200 + 168 * sc, 60 + 360 * sc], [200 + 170 * sc, 52], top, 120);
      const pts = L.concat(R.slice(1));
      const rMax = stile === "fili" ? 9 + i * 1.2 : 15;
      const rMin = stile === "fili" ? 5 : 6;
      const perle = filoDiPerle(pts, rMin, rMax);
      s += `<g opacity="${i === fili.length - 1 ? 1 : 0.92}">`;
      s += perle.map((q) => `<ellipse cx="${r1(q.x + 3)}" cy="${r1(q.y + 6)}" rx="${r1(q.r)}" ry="${r1(q.r * 0.7)}" fill="#000" opacity=".28"/>`).join("");
      s += perle.map((q) => boule(u, q.x, q.y, q.r, k)).join("");
      s += `</g>`;
    });
    // chiusura
    s += `<ellipse cx="200" cy="58" rx="16" ry="11" fill="url(#${u}m)"/>`;
    s += `<ellipse cx="200" cy="58" rx="9" ry="5.5" fill="none" stroke="#3A2A12" stroke-opacity=".5" stroke-width="1.2"/>`;
    s += scintilla(194, 52, 6, 0.4);
    s += scintilla(150, 380, 6, 1.6);
    return s;
  }

  function orecchino(u, spec, x, y0, rnd, specchio) {
    const k = spec.pietra || "corallo";
    const stile = spec.stile || "goccia";
    let s = `<g transform="${specchio ? `translate(${2 * x} 0) scale(-1 1)` : ""}">`;
    s += `<path d="M${x} ${y0}C${x - 2} ${y0 - 44} ${x + 34} ${y0 - 48} ${x + 30} ${y0 - 12}" fill="none" stroke="url(#${u}m)" stroke-width="3.4" stroke-linecap="round"/>`;
    s += `<circle cx="${x + 30}" cy="${y0 - 11}" r="2.6" fill="url(#${u}m)"/>`;
    s += `</g>`;
    // elemento superiore
    s += `<circle cx="${x}" cy="${y0 + 12}" r="11" fill="url(#${u}m)"/>`;
    if (k.indexOf("corallo") === 0) s += boule(u, x, y0 + 12, 8, k);
    else s += gemma(u, x, y0 + 12, 8, 8, k === "zaffiro" ? "diamante" : k, rnd, false);
    s += anellino(u, x, y0 + 28, 4.5, 2.4);
    if (stile === "goccia") {
      const top = y0 + 32, h = 118, w = 58;
      const d = `M${x} ${top}C${x + w * 0.12} ${top + h * 0.18} ${x + w * 0.56} ${top + h * 0.42} ${x + w * 0.5} ${top + h * 0.7}` +
        `C${x + w * 0.45} ${top + h * 1.02} ${x - w * 0.45} ${top + h * 1.02} ${x - w * 0.5} ${top + h * 0.7}` +
        `C${x - w * 0.56} ${top + h * 0.42} ${x - w * 0.12} ${top + h * 0.18} ${x} ${top}Z`;
      s += `<path d="${d}" fill="#000" opacity=".3" transform="translate(4 10)" filter="url(#${u}b)"/>`;
      s += `<path d="${d}" fill="url(#${u}p-${k})"/>`;
      s += `<ellipse cx="${x - 10}" cy="${top + h * 0.5}" rx="7" ry="18" fill="#fff" opacity=".45" transform="rotate(14 ${x - 10} ${top + h * 0.5})"/>`;
      s += `<path d="M${x - 9} ${top + 2}Q${x} ${top + 16} ${x + 9} ${top + 2}L${x + 5} ${top - 4}L${x - 5} ${top - 4}Z" fill="url(#${u}m)"/>`;
      s += scintilla(x - 12, top + h * 0.42, 6, rnd() * 2);
    } else if (stile === "rametto") {
      const ramo = generaRamo(rnd, x, y0 + 34, Math.PI / 2, 46, 7, 2, Math.PI / 2);
      s += `<g transform="translate(3 8)" opacity=".35" filter="url(#${u}b)">` + ramo.segs.map((q) => `<line x1="${r1(q.x1)}" y1="${r1(q.y1)}" x2="${r1(q.x2)}" y2="${r1(q.y2)}" stroke="#000" stroke-width="${r1(q.w)}" stroke-linecap="round"/>`).join("") + `</g>`;
      s += disegnaRamo(ramo, k, true, rnd);
      s += `<rect x="${x - 7}" y="${y0 + 28}" width="14" height="10" rx="3" fill="url(#${u}m)"/>`;
    } else {
      const cy = y0 + 84;
      s += `<path d="M${x} ${y0 + 33}L${x} ${cy - 34}" stroke="url(#${u}m)" stroke-width="2.4"/>`;
      s += castone(u, x, cy, 26, 36, 4);
      s += gemma(u, x, cy, 26, 36, k, rnd, true);
      s += `<g transform="translate(0 ${cy + 52 - (y0 + 12)})">`;
      s += `<circle cx="${x}" cy="${y0 + 12}" r="8" fill="url(#${u}m)"/>`;
      s += gemma(u, x, y0 + 12, 6, 6, "diamante", rnd, false);
      s += `</g>`;
    }
    return s;
  }

  function orecchini(u, spec, rnd) {
    let s = ombra(u, 200, 440, 150, 10, 0.55);
    s += `<g transform="rotate(-4 132 220)">` + orecchino(u, spec, 132, 110, rnd, false) + `</g>`;
    s += `<g transform="rotate(5 268 240)">` + orecchino(u, spec, 268, 130, rnd, false) + `</g>`;
    return s;
  }

  function bracciale(u, spec, rnd) {
    const k = spec.pietra || "corallo";
    const cx = 200, cy = 262, rx = 138, ry = 78;
    let s = ombra(u, 200, cy + ry + 34, rx + 20, 22, 0.75);
    if ((spec.stile || "boule") === "rigido") {
      s += `<ellipse cx="${cx}" cy="${cy + 14}" rx="${rx}" ry="${ry}" fill="none" stroke="url(#${u}ms)" stroke-width="24"/>`;
      s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="url(#${u}m)" stroke-width="22"/>`;
      s += `<ellipse cx="${cx}" cy="${cy - 2}" rx="${rx + 6}" ry="${ry + 6}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5" stroke-dasharray="120 420"/>`;
      [-50, -25, 0, 25, 50].forEach((g, i) => {
        const a = (90 + g) * Math.PI / 180;
        const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
        const r = i === 2 ? 12 : 9.5;
        s += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r + 3}" ry="${r1(r * 0.8 + 3)}" fill="url(#${u}m)"/>`;
        if (k.indexOf("corallo") === 0) s += cabochon(u, x, y, r, r * 0.8, k);
        else s += gemma(u, x, y, r, r * 0.8, k, rnd, i === 2);
      });
      return s;
    }
    const n = 34;
    const perle = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      const prof = Math.sin(a);
      perle.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, r: 12.5 + prof * 2.2, p: prof, a });
    }
    perle.sort((a, b) => a.p - b.p);
    perle.forEach((q) => {
      if (Math.abs(q.a) < 0.1) return;
      s += boule(u, q.x, q.y, q.r, k, q.p < 0 ? -q.p * 0.35 : 0);
    });
    s += `<rect x="${cx + rx - 14}" y="${cy - 11}" width="28" height="22" rx="8" fill="url(#${u}m)"/>`;
    s += `<path d="M${cx + rx - 6} ${cy - 10}V${cy + 10}M${cx + rx + 6} ${cy - 10}V${cy + 10}" stroke="#3A2A12" stroke-opacity=".45" stroke-width="1.2"/>`;
    s += scintilla(cx - 40, cy + ry - 8, 7, 0.6);
    return s;
  }

  function ciondolo(u, spec, rnd) {
    const k = spec.pietra || "corallo";
    const stile = spec.stile || "ramo";
    let s = catena(u, "M200 52C96 50 104 220 200 252C296 220 304 50 200 52", 2.2);
    s += anellino(u, 200, 258, 8, 3);
    if (stile === "cornetto") {
      const P0 = [200, 272], C = [242, 350], P2 = [176, 438];
      const sx = [], dx = [];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40, mt = 1 - t;
        const x = mt * mt * P0[0] + 2 * mt * t * C[0] + t * t * P2[0];
        const y = mt * mt * P0[1] + 2 * mt * t * C[1] + t * t * P2[1];
        const tx = 2 * mt * (C[0] - P0[0]) + 2 * t * (P2[0] - C[0]);
        const ty = 2 * mt * (C[1] - P0[1]) + 2 * t * (P2[1] - C[1]);
        const l = Math.hypot(tx, ty);
        const w = 21 * Math.pow(1 - t, 0.85) + 0.8;
        sx.push([x - ty / l * w, y + tx / l * w]);
        dx.push([x + ty / l * w, y - tx / l * w]);
      }
      const pts = sx.concat(dx.reverse());
      const d = "M" + pts.map((q) => r1(q[0]) + " " + r1(q[1])).join("L") + "Z";
      s += `<path d="${d}" fill="#000" opacity=".3" transform="translate(5 8)" filter="url(#${u}b)"/>`;
      s += `<path d="${d}" fill="url(#${u}pt-${k})"/>`;
      s += `<path d="M206 286Q232 346 192 410" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>`;
      s += `<rect x="176" y="262" width="48" height="20" rx="7" fill="url(#${u}m)"/>`;
      s += `<path d="M180 272H220" stroke="#3A2A12" stroke-opacity=".4" stroke-width="1"/>`;
      s += scintilla(214, 318, 7, 0.3);
    } else if (stile === "stella") {
      const cx = 200, cy = 338;
      let pts = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const r = i % 2 ? 26 : 62;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      const d = "M" + pts.map((q) => r1(q[0]) + " " + r1(q[1])).join("L") + "Z";
      s += `<path d="${d}" fill="#000" opacity=".3" transform="translate(5 9)" filter="url(#${u}b)"/>`;
      s += `<path d="${d}" fill="url(#${u}m)" stroke="url(#${u}m)" stroke-width="10" stroke-linejoin="round"/>`;
      s += `<path d="${d}" fill="url(#${u}p-${k})" stroke="${PIETRE[k].ombra}" stroke-opacity=".4" stroke-width="1" stroke-linejoin="round"/>`;
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * 2 * Math.PI / 5;
        s += `<line x1="${cx}" y1="${cy}" x2="${r1(cx + Math.cos(a) * 46)}" y2="${r1(cy + Math.sin(a) * 46)}" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>`;
      }
      s += castone(u, cx, cy, 9, 9, 3);
      s += gemma(u, cx, cy, 9, 9, "diamante", rnd, true);
    } else if (stile === "pietra") {
      s += `<g transform="translate(0 76)">`;
      if (spec.contorno) s += contorno(u, 200, 270, 44, 34, spec.contorno, rnd, 20);
      s += pietraPrincipale(u, spec, 200, 270, 1, rnd);
      s += `</g>`;
    } else {
      const ramo = generaRamo(rnd, 200, 280, Math.PI / 2, 62, 14, 3, Math.PI / 2);
      s += `<g transform="translate(4 10)" opacity=".32" filter="url(#${u}b)">` + ramo.segs.map((q) => `<line x1="${r1(q.x1)}" y1="${r1(q.y1)}" x2="${r1(q.x2)}" y2="${r1(q.y2)}" stroke="#000" stroke-width="${r1(q.w)}" stroke-linecap="round"/>`).join("") + `</g>`;
      s += disegnaRamo(ramo, k, true, rnd);
      s += `<path d="M186 266H214L218 288Q200 296 182 288Z" fill="url(#${u}m)"/>`;
    }
    return s;
  }

  function spilla(u, spec, rnd) {
    const k = spec.pietra || "corallo";
    let s = "";
    if ((spec.stile || "ramo") === "fiore") {
      const cx = 200, cy = 236;
      // stelo e foglie
      s += `<path d="M${cx} ${cy + 40}C${cx + 6} ${cy + 110} ${cx - 20} ${cy + 160} ${cx - 50} ${cy + 196}" fill="none" stroke="url(#${u}m)" stroke-width="6" stroke-linecap="round"/>`;
      s += `<path d="M${cx - 8} ${cy + 120}C${cx - 70} ${cy + 96} ${cx - 92} ${cy + 130} ${cx - 104} ${cy + 150}C${cx - 66} ${cy + 160} ${cx - 30} ${cy + 150} ${cx - 8} ${cy + 120}Z" fill="url(#${u}m)"/>`;
      s += `<path d="M${cx - 8} ${cy + 120}Q${cx - 56} ${cy + 128} ${cx - 98} ${cy + 148}" stroke="#3A2A12" stroke-opacity=".35" fill="none"/>`;
      s += `<path d="M${cx + 2} ${cy + 86}C${cx + 50} ${cy + 64} ${cx + 82} ${cy + 86} ${cx + 96} ${cy + 104}C${cx + 58} ${cy + 116} ${cx + 26} ${cy + 108} ${cx + 2} ${cy + 86}Z" fill="url(#${u}m)"/>`;
      s += `<g transform="translate(5 10)" opacity=".32" filter="url(#${u}b)"><circle cx="${cx}" cy="${cy}" r="88" fill="#000"/></g>`;
      for (let i = 0; i < 6; i++) {
        const a = i * 60 - 90;
        s += `<g transform="rotate(${a + 90} ${cx} ${cy})">` +
          `<ellipse cx="${cx}" cy="${cy - 50}" rx="27" ry="42" fill="url(#${u}m)"/>` +
          `<ellipse cx="${cx}" cy="${cy - 50}" rx="23" ry="38" fill="url(#${u}p-${k})"/>` +
          `<ellipse cx="${cx - 7}" cy="${cy - 64}" rx="6" ry="14" fill="#fff" opacity=".4"/>` +
          `</g>`;
      }
      s += castone(u, cx, cy, 24, 24, 5);
      const centro = spec.centro || "smeraldo";
      s += gemma(u, cx, cy, 24, 24, centro, rnd, true);
      return s;
    }
    const ramo = generaRamo(rnd, 124, 404, -Math.PI / 2 + 0.5, 96, 19, 4, -Math.PI / 2 + 0.35);
    s += `<g transform="translate(6 12)" opacity=".3" filter="url(#${u}b)">` + ramo.segs.map((q) => `<line x1="${r1(q.x1)}" y1="${r1(q.y1)}" x2="${r1(q.x2)}" y2="${r1(q.y2)}" stroke="#000" stroke-width="${r1(q.w)}" stroke-linecap="round"/>`).join("") + `</g>`;
    s += disegnaRamo(ramo, k, false, rnd);
    // base in oro con foglie
    s += `<path d="M98 402C112 384 132 384 146 404C132 424 112 424 98 402Z" fill="url(#${u}m)"/>`;
    s += `<path d="M120 408C86 426 64 444 52 468C84 466 108 448 120 408Z" fill="url(#${u}m)"/>`;
    s += `<path d="M126 410C150 436 176 446 204 448C190 424 162 410 126 410Z" fill="url(#${u}m)"/>`;
    ramo.punte.filter((q, i) => i % 3 === 0).slice(0, 6).forEach((q) => {
      s += `<circle cx="${r1(q.x)}" cy="${r1(q.y)}" r="7" fill="url(#${u}m)"/>`;
      s += gemma(u, q.x, q.y, 5.2, 5.2, spec.punte || "diamante", rnd, false);
    });
    s += scintilla(150, 200, 7, 0.4);
    return s;
  }

  /* ---------- Illustrazioni per le fasi di lavorazione ---------- */
  function fase(u, n, rnd) {
    let s = "";
    if (n === 1) {
      const ramo = generaRamo(generatore(77), 200, 440, -Math.PI / 2, 104, 24, 4, -Math.PI / 2);
      s += ombra(u, 200, 450, 120, 14, 0.8);
      s += `<g opacity=".9">${disegnaRamo(ramo, "corallo", false)}</g>`;
      s += `<rect x="160" y="430" width="80" height="24" rx="4" fill="#C9B9A6" opacity=".25"/>`;
    } else if (n === 2) {
      s += `<g fill="none" stroke="#E8CF9A" stroke-width="1.4" stroke-linecap="round" opacity=".9">`;
      s += `<ellipse cx="200" cy="318" rx="98" ry="102" stroke-dasharray="6 5"/>`;
      s += `<ellipse cx="200" cy="310" rx="80" ry="82"/>`;
      s += `<ellipse cx="200" cy="180" rx="44" ry="34"/>`;
      s += `<ellipse cx="200" cy="180" rx="50" ry="40" stroke-dasharray="3 4"/>`;
      s += `<path d="M138 242C148 214 166 206 178 206M262 242C252 214 234 206 222 206"/>`;
      s += `<path d="M90 180H140M260 180H310M200 100V140M200 220V236" stroke-opacity=".5"/>`;
      s += `<path d="M86 174L90 180L86 186M314 174L310 180L314 186" stroke-opacity=".5"/>`;
      s += `</g>`;
      s += `<text x="318" y="170" fill="#E8CF9A" font-family="Jost, sans-serif" font-size="11" opacity=".8">14 mm</text>`;
      s += `<text x="70" y="456" fill="#E8CF9A" font-family="Bodoni Moda, serif" font-style="italic" font-size="18" opacity=".8">studio n. 3</text>`;
    } else if (n === 3) {
      s += ombra(u, 200, 410, 140, 14, 0.8);
      s += cabochon(u, 200, 250, 70, 54, "corallo");
      s += scintilla(176, 222, 10, 0.2);
      s += boule(u, 92, 380, 18, "corallo");
      s += boule(u, 140, 392, 13, "corallo");
      s += boule(u, 300, 386, 16, "corallo");
      s += `<g opacity=".7">${disegnaRamo(generaRamo(generatore(9), 250, 404, -2.6, 40, 8, 1, -2.8), "corallo", false)}</g>`;
    } else if (n === 4) {
      const spec = { pietra: "corallo", taglio: "cabochon", contorno: "zaffiri" };
      s += anello(u, spec, rnd);
      s += `<g fill="none" stroke="#E8CF9A" stroke-width="1" opacity=".55"><circle cx="200" cy="180" r="86" stroke-dasharray="2 6"/></g>`;
    } else {
      s += `<circle cx="200" cy="230" r="170" fill="#FFB6A0" opacity=".06"/>`;
      s += anello(u, { pietra: "corallo", taglio: "cabochon", contorno: "diamanti" }, rnd);
      s += scintilla(120, 120, 12, 0.1) + scintilla(296, 140, 9, 0.9) + scintilla(250, 90, 7, 1.5);
    }
    return s;
  }

  /* Segnaposto per il ritratto: dal ramo grezzo al gioiello finito */
  function banco(u, rnd) {
    let s = `<ellipse cx="200" cy="250" rx="220" ry="160" fill="#FFB6A0" opacity=".05"/>`;
    const ramo = generaRamo(generatore(31), 130, 452, -Math.PI / 2 - 0.12, 108, 22, 4, -Math.PI / 2 - 0.1);
    s += ombra(u, 140, 456, 110, 12, 0.7);
    s += `<g transform="translate(6 10)" opacity=".3" filter="url(#${u}b)">` + ramo.segs.map((q) => `<line x1="${r1(q.x1)}" y1="${r1(q.y1)}" x2="${r1(q.x2)}" y2="${r1(q.y2)}" stroke="#000" stroke-width="${r1(q.w)}" stroke-linecap="round"/>`).join("") + `</g>`;
    s += disegnaRamo(ramo, "corallo", false);
    s += ombra(u, 300, 446, 70, 9, 0.7);
    s += `<g transform="translate(212 276) scale(.46)">${anello(u, { pietra: "corallo", taglio: "cabochon", metallo: "oro-giallo" }, rnd)}</g>`;
    s += boule(u, 254, 452, 9, "corallo") + boule(u, 276, 458, 7, "corallo") + boule(u, 352, 452, 8, "corallo");
    s += scintilla(296, 360, 9, 0.5);
    return s;
  }

  /* ---------- API pubblica ---------- */
  function render(spec, opzioni) {
    const o = opzioni || {};
    const u = "g" + (++contatore).toString(36) + "_";
    const rnd = generatore(hash(JSON.stringify(spec) + (o.seme || "")));
    let corpo = "";
    switch (spec.tipo) {
      case "anello": corpo = anello(u, spec, rnd); break;
      case "collana": corpo = collana(u, spec, rnd); break;
      case "orecchini": corpo = orecchini(u, spec, rnd); break;
      case "bracciale": corpo = bracciale(u, spec, rnd); break;
      case "ciondolo": corpo = ciondolo(u, spec, rnd); break;
      case "spilla": corpo = spilla(u, spec, rnd); break;
      case "fase": corpo = fase(u, spec.n, rnd); break;
      case "banco": corpo = banco(u, rnd); break;
      default: corpo = anello(u, spec, rnd);
    }
    const sfondo = o.sfondo === false ? "" : velluto(u);
    const titolo = o.titolo ? `<title>${o.titolo}</title>` : "";
    const ruolo = o.titolo ? `role="img" aria-label="${o.titolo}"` : `aria-hidden="true"`;
    return `<svg class="arte-svg" viewBox="${o.viewBox || "0 0 400 500"}" xmlns="http://www.w3.org/2000/svg" ${ruolo} preserveAspectRatio="xMidYMid slice">${titolo}${definizioni(u, spec.metallo || "oro-giallo")}${sfondo}${corpo}</svg>`;
  }

  /* Campione circolare di un materiale (per filtri e configuratore) */
  function campione(materiale) {
    const u = "c" + (++contatore).toString(36) + "_";
    const rnd = generatore(hash(materiale));
    const metallo = METALLI[materiale] ? materiale : (materiale === "oro" ? "oro-giallo" : "oro-giallo");
    let corpo;
    if (METALLI[materiale] || materiale === "oro" || materiale === "argento") {
      const m = materiale === "oro" ? "oro-giallo" : materiale;
      return `<svg viewBox="0 0 40 40" aria-hidden="true">${definizioni(u, m)}<circle cx="20" cy="20" r="17" fill="url(#${u}m)"/><circle cx="20" cy="20" r="17" fill="none" stroke="#000" stroke-opacity=".15"/></svg>`;
    }
    const k = materiale === "corallo-rosso" ? "corallo" : materiale;
    if (k.indexOf("corallo") === 0) {
      corpo = cabochon(u, 20, 20, 17, 17, k);
    } else {
      corpo = gemma(u, 20, 20, 17, 17, k, rnd, false);
    }
    return `<svg viewBox="0 0 40 40" aria-hidden="true">${definizioni(u, metallo)}${corpo}</svg>`;
  }

  window.CoralArt = { render, campione, PIETRE, METALLI, generatore, hash };
})();
