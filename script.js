/* ==========================================================
   DAYASA · «El pulso de su planta» — JS vanilla, sin librerías
   Cada módulo va aislado con safe(): si uno falla, el resto sigue.
   ========================================================== */
"use strict";

// Único lugar donde vive el número de WhatsApp (formato 52 + 10 dígitos).
const WHATSAPP_NUMBER = "529212031819";

(() => {
  const root = document.documentElement;
  root.classList.add("js", "js-ok");

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hoverFine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const smooth = (t) => t * t * (3 - 2 * t);
  const safe = (fn, name) => { try { fn(); } catch (e) { console.warn("[dayasa]", name || "", e); } };
  const waLink = (t) => WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t)}` : "#contacto";

  // Bucle central de scroll (un solo rAF)
  const scrollFns = [];
  let ticking = false;
  const runScroll = () => { ticking = false; scrollFns.forEach((f) => safe(f, "scroll")); };
  const requestScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(runScroll); } };
  addEventListener("scroll", requestScroll, { passive: true });
  addEventListener("resize", requestScroll);

  /* ---------- WhatsApp: enlaces y visibilidad ---------- */
  safe(() => {
    $$("[data-wa]").forEach((a) => {
      if (WHATSAPP_NUMBER) { a.href = waLink(a.dataset.wa); a.target = "_blank"; a.rel = "noopener"; }
      else a.setAttribute("href", "#contacto");
    });
    if (!WHATSAPP_NUMBER) $$(".wa-only").forEach((e) => e.classList.add("wa-none"));
  }, "wa");

  /* ---------- Cargador (prueba de arranque) ---------- */
  safe(() => {
    const L = $("#loader");
    if (!L) { root.classList.add("ready"); return; }
    const num = $("#ldNum");
    const t0 = performance.now();
    let loaded = document.readyState === "complete";
    let done = false;
    addEventListener("load", () => { loaded = true; });
    const finish = () => {
      if (done) return;
      done = true;
      L.classList.add("is-done");
      root.classList.add("ready");
      setTimeout(() => L.classList.add("is-gone"), 620);
    };
    const tick = (now) => {
      const e = now - t0;
      const p = clamp(e / 1500);
      if (num) num.textContent = String(Math.round(p * 100)).padStart(3, "0");
      L.style.setProperty("--p", p.toFixed(3));
      if (e >= 1500 && (loaded || e >= 1900)) finish();
      else if (!done) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(finish, 1900);
  }, "loader");
  setTimeout(() => root.classList.add("ready"), 2200);

  /* ---------- Encabezado, progreso, menú, puntos ---------- */
  let menuOpen = false;
  safe(() => {
    const hdr = $("#hdr"), bar = $("#bar");
    const themed = $$("[data-theme]").filter((e) => e !== hdr);
    scrollFns.push(() => {
      const y = scrollY;
      hdr.classList.toggle("is-stuck", y > 10);
      const max = root.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;
      let th = "dark";
      for (const s of themed) {
        const r = s.getBoundingClientRect();
        if (r.top <= 32 && r.bottom > 32) { th = s.dataset.theme; break; }
      }
      hdr.dataset.theme = menuOpen ? "dark" : th;
    });
    const burger = $("#burger"), menu = $("#menu");
    const setMenu = (open) => {
      menuOpen = open;
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      menu.classList.toggle("is-open", open);
      menu.setAttribute("aria-hidden", String(!open));
      document.body.classList.toggle("menu-open", open);
      requestScroll();
    };
    burger.addEventListener("click", () => setMenu(!menuOpen));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && menuOpen) setMenu(false); });
    addEventListener("resize", () => { if (innerWidth >= 1000 && menuOpen) setMenu(false); });

    const dots = $$("#dots a");
    const targets = dots.map((a) => $(a.getAttribute("href")));
    scrollFns.push(() => {
      let idx = 0;
      targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= innerHeight * 0.45) idx = i; });
      dots.forEach((d, i) => d.classList.toggle("is-on", i === idx));
    });
  }, "header");

  /* ---------- Revelado a prueba de fallos ---------- */
  const revealSel = ".rv,.rv-l,.rv-r,.rv-s,.rv-c,.tile,.manif__ring";
  const pending = new Set();
  const reveal = (el) => {
    if (!pending.has(el)) return;
    pending.delete(el);
    el.classList.add("is-in");
    el.dispatchEvent(new CustomEvent("in"));
    if (io) io.unobserve(el);
  };
  let io = null;
  safe(() => {
    $$(revealSel).forEach((e) => pending.add(e));
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) reveal(en.target); });
      }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
      pending.forEach((e) => io.observe(e));
    }
  }, "reveal");
  const sweep = () => {
    const h = innerHeight;
    pending.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < h * 0.96) reveal(el);
    });
  };
  scrollFns.push(sweep);
  addEventListener("load", () => { setTimeout(sweep, 2000); setTimeout(sweep, 4500); });
  setTimeout(sweep, 2600);

  /* ---------- Ondas trifásicas con partículas ---------- */
  function Waves(cv, o = {}) {
    const ctx = cv.getContext("2d");
    const N = o.n ?? 90, amp = o.amp ?? 0.12, baseY = o.y ?? 0.58;
    const cols = ["#F2CB5A", "#4F8CFF", "#FF5B14"];
    let w = 0, h = 0, dpr = 1, t = 0, dt = 0, run = false, last = 0, px = -1, py = 0, parts = [];
    function size() {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = r.width; h = r.height;
      cv.width = Math.max(1, Math.round(w * dpr));
      cv.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = w < 700 ? Math.round(N * 0.4) : N;
      parts = Array.from({ length: n }, (_, i) => ({ k: i % 3, x: Math.random() * w, s: 18 + Math.random() * 40, o: (Math.random() - 0.5) * 46, r: 1 + Math.random() * 1.6 }));
    }
    const yAt = (x, k) => {
      const cy = h * baseY;
      let y = cy + Math.sin((x / w) * Math.PI * 3.2 - t * 0.9 + (k * Math.PI * 2) / 3) * h * amp;
      if (px >= 0) { const d = (x - px) / (w * 0.22); y += (py - cy) * 0.22 * Math.exp(-d * d); }
      return y;
    };
    function frame() {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        for (let x = 0; x <= w + 8; x += 8) { const y = yAt(x, k); x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.strokeStyle = cols[k]; ctx.globalAlpha = 0.55; ctx.lineWidth = 2;
        ctx.shadowColor = cols[k]; ctx.shadowBlur = 12; ctx.stroke();
      }
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      for (const p of parts) {
        p.x += p.s * dt; if (p.x > w + 10) p.x = -10;
        p.cy = yAt(p.x, p.k) + p.o;
      }
      for (let i = 0; i < parts.length; i++) {
        const a = parts[i];
        for (let j = i + 1; j < parts.length; j++) {
          const b = parts[j], dx = a.x - b.x, dy = a.cy - b.cy, d2 = dx * dx + dy * dy;
          if (d2 < 12100) {
            ctx.strokeStyle = `rgba(233,238,251,${0.2 * (1 - Math.sqrt(d2) / 110)})`;
            ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.cy); ctx.lineTo(b.x, b.cy); ctx.stroke();
          }
        }
      }
      for (const p of parts) { ctx.fillStyle = cols[p.k]; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(p.x, p.cy, p.r, 0, 6.283); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    function loop(now) {
      if (!run) return;
      dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      frame(); requestAnimationFrame(loop);
    }
    const api = {
      start() { if (run || reduced) return; run = true; last = performance.now(); requestAnimationFrame(loop); },
      stop() { run = false; },
      pointer(x, y) { px = x; py = y; },
      init() {
        size();
        if (reduced) { dt = 0; frame(); }
        if ("ResizeObserver" in window) new ResizeObserver(() => { size(); if (reduced) frame(); }).observe(cv);
        else addEventListener("resize", () => { size(); if (reduced) frame(); });
      },
    };
    return api;
  }
  const waves = [];
  function watchWaves(cv, W) {
    if (!cv) return;
    W.init(); waves.push(W);
    let vis = false;
    const upd = () => (vis && !document.hidden ? W.start() : W.stop());
    if ("IntersectionObserver" in window) new IntersectionObserver((e) => { vis = e[0].isIntersecting; upd(); }).observe(cv);
    else { vis = true; upd(); }
    document.addEventListener("visibilitychange", upd);
  }

  /* ---------- Hero ---------- */
  safe(() => {
    const hero = $("#inicio"), cv = $("#cvHero");
    if (cv) {
      const W = Waves(cv, { n: 90, amp: 0.12, y: 0.58 });
      watchWaves(cv, W);
      hero.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); W.pointer(e.clientX - r.left, e.clientY - r.top); });
      hero.addEventListener("pointerleave", () => W.pointer(-1, 0));
    }
    // marcas del anillo
    const g = $("#ringMarks");
    if (g) {
      const ns = "http://www.w3.org/2000/svg";
      for (let i = 0; i < 120; i++) {
        const long = i % 5 === 0, a = (i * 3 * Math.PI) / 180, r1 = 96, r2 = long ? 88 : 92;
        const l = document.createElementNS(ns, "line");
        l.setAttribute("x1", (Math.cos(a) * r1).toFixed(2)); l.setAttribute("y1", (Math.sin(a) * r1).toFixed(2));
        l.setAttribute("x2", (Math.cos(a) * r2).toFixed(2)); l.setAttribute("y2", (Math.sin(a) * r2).toFixed(2));
        if (long) l.setAttribute("stroke-width", "1.4");
        g.appendChild(l);
      }
    }
    // inclinación 3D con el puntero
    const tilt = $("#lensTilt"), grid = $(".hero__grid");
    if (tilt && hoverFine && !reduced) {
      hero.addEventListener("pointermove", (e) => {
        const r = $("#lens").getBoundingClientRect();
        const nx = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2), -1, 1);
        const ny = clamp((e.clientY - (r.top + r.height / 2)) / (innerHeight / 2), -1, 1);
        tilt.style.transform = `rotateX(${(-ny * 7).toFixed(2)}deg) rotateY(${(nx * 7).toFixed(2)}deg)`;
      });
      hero.addEventListener("pointerleave", () => { tilt.style.transform = ""; });
    }
    if (grid && !reduced) scrollFns.push(() => { if (scrollY < innerHeight * 1.2) grid.style.transform = `translate3d(0,${(scrollY * 0.15).toFixed(1)}px,0)`; });
    // simulación de diagnóstico
    const items = $$("#sim li");
    if (items.length) {
      if (reduced) items.forEach((li) => li.classList.add("ok"));
      else {
        let si = 0;
        const step = () => {
          items.forEach((li, i) => { li.classList.toggle("on", i === si); li.classList.toggle("ok", i < si); });
          si = (si + 1) % (items.length + 1);
        };
        step(); setInterval(() => { if (!document.hidden) step(); }, 1500);
      }
    }
  }, "hero");

  /* ---------- Cinta de pruebas ---------- */
  safe(() => {
    const sec = $("#cinta"), rowA = $(".marquee__row--a", sec), trackA = $(".marquee__track", rowA), set = $(".marquee__set", trackA);
    const clone = set.cloneNode(true); clone.setAttribute("aria-hidden", "true"); trackA.appendChild(clone);
    const rowB = document.createElement("div");
    rowB.className = "marquee__row marquee__row--b"; rowB.setAttribute("aria-hidden", "true");
    const trackB = document.createElement("div"); trackB.className = "marquee__track";
    const items = Array.from(set.children).reverse();
    for (let c = 0; c < 2; c++) {
      const ul = document.createElement("ul"); ul.className = "marquee__set";
      items.forEach((li) => ul.appendChild(li.cloneNode(true)));
      trackB.appendChild(ul);
    }
    rowB.appendChild(trackB); sec.appendChild(rowB);
    if (reduced) return;
    let lastY = scrollY, speed = 1;
    scrollFns.push(() => { const dy = Math.abs(scrollY - lastY); lastY = scrollY; speed = Math.max(speed, 1 + Math.min(dy / 12, 5)); });
    const anim = () => {
      speed += (1 - speed) * 0.08;
      if (speed < 1.01) speed = 1;
      [trackA, trackB].forEach((tr) => { const a = tr.getAnimations ? tr.getAnimations()[0] : null; if (a) a.playbackRate = speed; });
      requestAnimationFrame(anim);
    };
    requestAnimationFrame(anim);
  }, "marquee");

  /* ---------- Manifiesto: relleno por scroll + ciclo ---------- */
  safe(() => {
    const mt = $("#mText");
    const words = mt.textContent.trim().split(/\s+/);
    mt.textContent = "";
    const spans = words.map((wd) => { const s = document.createElement("span"); s.textContent = wd; mt.appendChild(s); mt.appendChild(document.createTextNode(" ")); return s; });
    const n = spans.length;
    const paint = () => {
      const r = mt.getBoundingClientRect();
      const p = reduced ? 1 : clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.3));
      spans.forEach((s, i) => { s.style.opacity = (0.15 + 0.85 * clamp((p * (n + 6) - i) / 6)).toFixed(3); });
    };
    scrollFns.push(paint); paint();
    const lis = $$("#cycle li"), arcs = $$(".arc");
    let a = 0;
    const cycle = () => { lis.forEach((l, i) => l.classList.toggle("is-act", i === a)); arcs.forEach((c, i) => c.classList.toggle("is-act", i === a)); a = (a + 1) % 3; };
    cycle(); if (!reduced) setInterval(() => { if (!document.hidden) cycle(); }, 3000);
  }, "manifiesto");

  /* ---------- Servicios: riel horizontal anclado ---------- */
  safe(() => {
    const sec = $("#servicios"), pin = $("#svcPin"), track = $("#svcTrack");
    const cards = $$(".svc-card", track), num = $("#svcNum"), bar = $("#svcBar");
    let pinned = false, dist = 0;
    const setup = () => {
      pinned = innerWidth >= 900 && !reduced;
      sec.classList.toggle("is-pinned", pinned);
      if (pinned) {
        track.style.transform = "";
        dist = Math.max(0, track.scrollWidth - innerWidth);
        sec.style.height = `${innerHeight + dist}px`;
      } else { sec.style.height = ""; track.style.transform = ""; dist = 0; }
    };
    const update = () => {
      let p = 0;
      if (pinned) {
        const r = sec.getBoundingClientRect();
        p = clamp(-r.top / Math.max(1, r.height - innerHeight));
        track.style.transform = `translate3d(${(-p * dist).toFixed(1)}px,0,0)`;
      } else {
        const max = pin.scrollWidth - pin.clientWidth;
        p = max > 0 ? clamp(pin.scrollLeft / max) : 0;
      }
      const mid = innerWidth / 2;
      let best = 0, bd = 1e9;
      cards.forEach((c, i) => {
        const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid);
        if (d < bd) { bd = d; best = i; }
        c.classList.toggle("is-active", d < innerWidth * 0.34);
      });
      num.textContent = String(best + 1).padStart(2, "0");
      bar.style.transform = `scaleX(${(1 / cards.length + p * (1 - 1 / cards.length)).toFixed(3)})`;
    };
    setup(); update();
    scrollFns.push(update);
    pin.addEventListener("scroll", requestScroll, { passive: true });
    addEventListener("resize", () => { setup(); update(); });
    addEventListener("load", () => { setup(); update(); });
    $$("img", track).forEach((im) => im.addEventListener("load", () => { setup(); update(); }));
    // video de las tarjetas: solo se reproduce cuando está a la vista
    if (!reduced && "IntersectionObserver" in window) {
      const vio = new IntersectionObserver((es) => es.forEach((en) => {
        if (en.isIntersecting) en.target.play().catch(() => {}); else en.target.pause();
      }), { threshold: 0.25 });
      $$("video", track).forEach((v) => vio.observe(v));
    }
  }, "servicios");

  /* ---------- Zoom «Cada bobina cuenta» ---------- */
  safe(() => {
    const z = $("#taller");
    if (reduced) { z.classList.add("is-text"); return; }
    const upd = () => {
      const r = z.getBoundingClientRect();
      const raw = clamp(-r.top / Math.max(1, r.height - innerHeight));
      z.style.setProperty("--p", smooth(clamp(raw / 0.5)).toFixed(4));
      z.classList.toggle("is-text", raw > 0.55);
    };
    scrollFns.push(upd); upd();
  }, "zoom");

  /* ---------- Laboratorio: osciloscopio ---------- */
  safe(() => {
    const cv = $("#cvLab"), tabs = $$("#tabs [role=tab]"), sec = $("#laboratorio");
    const title = $("#labTitle"), desc = $("#labDesc"), cta = $("#labCta");
    const ctx = cv.getContext("2d");
    let w = 0, h = 0, dpr = 1, cur = 0, t0 = performance.now(), lastInt = -1e9, vis = false, raf = 0;
    const GOLD = "#F2CB5A", VOLT = "#4F8CFF", HOT = "#FF5B14";
    function size() {
      const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function grid() {
      ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.fillStyle = "#050a1c"; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#ffffff12"; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 1; i < 10; i++) { const x = (w / 10) * i; ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let i = 1; i < 8; i++) { const y = (h / 8) * i; ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
      ctx.strokeStyle = "#ffffff28"; ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
    }
    function trace(fn, color, u, lw = 2.5) {
      const xm = Math.min(1, u), end = w * xm;
      ctx.beginPath();
      for (let px = 0; px <= end; px += 2) { const y = h / 2 - fn(px / w) * h * 0.38; px === 0 ? ctx.moveTo(px, y) : ctx.lineTo(px, y); }
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.stroke();
      const hy = h / 2 - fn(xm) * h * 0.38;
      ctx.shadowBlur = 20; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(end, hy, 3.5, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
    }
    const S = Math.sin, E = Math.exp, PI = Math.PI;
    const TESTS = [
      (t, u) => trace((x) => -0.85 + 1.7 * (1 - E(-4 * x)), VOLT, u),
      (t, u) => trace((x) => -0.6 + Math.floor(x * 6) / 6 * 1.3 + 0.012 * S(x * 220), GOLD, u),
      (t, u) => trace((x) => { const f = (x * 4) % 1; return S(f * 42) * E(-f * 5) * 0.9; }, VOLT, u),
      (t, u) => { trace((x) => S(x * 18 - t * 4) * 0.8, GOLD, u); trace((x) => S(x * 18 - t * 4) * 0.35, VOLT, u); },
      (t, u) => {
        ctx.fillStyle = "#050a1c"; ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 5; i++) {
          const cx = w * (0.5 + 0.3 * S(t * 0.5 + i * 1.7)), cy = h * (0.5 + 0.28 * S(t * 0.4 + i * 2.3 + 1)), r = Math.min(w, h) * (0.24 + 0.05 * S(t * 1.3 + i));
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
          g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(0.25, "rgba(242,203,90,.75)"); g.addColorStop(0.6, "rgba(255,91,20,.4)"); g.addColorStop(1, "rgba(255,91,20,0)");
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        }
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = "#ffffff55"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(w / 2 - 14, h / 2); ctx.lineTo(w / 2 + 14, h / 2); ctx.moveTo(w / 2, h / 2 - 14); ctx.lineTo(w / 2, h / 2 + 14); ctx.stroke();
      },
      (t, u) => {
        trace((x) => (x < 0.62 ? -0.8 + x * 2.2 : -0.8), GOLD, u);
        if (u > 0.66) { ctx.fillStyle = HOT; ctx.font = `500 ${Math.max(12, w / 36)}px "IBM Plex Mono",monospace`; ctx.shadowColor = HOT; ctx.shadowBlur = 14; ctx.fillText("DISPARO", w * 0.66, h * 0.3); ctx.shadowBlur = 0; }
      },
      (t, u) => { trace((x) => ((x * 14) % 1 < 0.5 + 0.3 * S(x * 6 + t) ? 0.7 : -0.7), VOLT, u, 2); trace((x) => S(x * 6 + t) * 0.5, GOLD, u, 1.5); },
      (t, u) => trace((x) => {
        const bounce = 0.12 * S((x - 0.25) * 220) * E(-(x - 0.25) * 40), bounce2 = 0.12 * S((x - 0.7) * 220) * E(-(x - 0.7) * 40);
        if (x < 0.25) return -0.7; if (x < 0.28) return -0.7 + ((x - 0.25) / 0.03) * 1.4; if (x < 0.7) return 0.7 + bounce; if (x < 0.73) return 0.7 - ((x - 0.7) / 0.03) * 1.4; return -0.7 + bounce2;
      }, GOLD, u),
      (t, u) => {
        const cx = w / 2, cy = h / 2; ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const f = (t * 0.35 + i / 6) % 1; ctx.strokeStyle = i % 2 ? VOLT : GOLD; ctx.globalAlpha = (1 - f) * clamp(u * 3);
          ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 12; ctx.beginPath(); ctx.ellipse(cx, cy, f * w * 0.46, f * h * 0.46, 0, 0, 6.283); ctx.stroke();
        }
        ctx.globalAlpha = 1; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
      },
      (t, u) => { [GOLD, VOLT, HOT].forEach((c, i) => trace((x) => S(x * 14 - t * 3 + (i * 2 * PI) / 3) * 0.7, c, u, 2.2)); },
      (t, u) => trace((x) => { const a = x * 16 - t * 3, k = x > 0.55 && x < 0.62 ? 0.5 : 1; return (S(a) + 0.25 * S(3 * a) + 0.15 * S(5 * a)) * 0.62 * k; }, VOLT, u),
      (t, u) => {
        trace((x) => S(x * 16 - t * 3) * 0.7, GOLD, u); trace((x) => S(x * 16 - t * 3 - 0.9) * 0.7, VOLT, u);
        ctx.fillStyle = "#fff"; ctx.font = `500 ${Math.max(12, w / 34)}px "IBM Plex Mono",monospace`; ctx.fillText("φ ≈ 51°", w * 0.04, h * 0.1);
      },
      (t, u) => trace((x) => (x < 0.72 ? -0.8 + x * 1.5 + 0.015 * S(x * 400) : x < 0.74 ? 0.9 : -0.8 + 0.05 * S(x * 300)), HOT, u),
    ];
    function select(i, byUser) {
      cur = (i + tabs.length) % tabs.length; t0 = performance.now();
      if (byUser) lastInt = performance.now();
      tabs.forEach((b, k) => { b.setAttribute("aria-selected", String(k === cur)); b.tabIndex = k === cur ? 0 : -1; b.style.removeProperty("--pp"); });
      const b = tabs[cur], name = $("span:last-child", b).textContent;
      title.textContent = name; desc.textContent = b.dataset.d;
      if (WHATSAPP_NUMBER) cta.href = waLink(`Hola, quiero la prueba de ${name.toLowerCase()} en mi equipo.`);
      if (byUser) { const list = b.parentElement; if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: b.offsetLeft - 20, behavior: "smooth" }); }
      if (reduced || !vis) draw(0);
    }
    function draw(now) {
      const ts = (now - t0) / 1000, u = reduced ? 1 : clamp(ts / 2.8);
      grid(); TESTS[cur](reduced ? 0 : ts, u);
    }
    function loop(now) {
      if (!vis) { raf = 0; return; }
      const ts = (now - t0) / 1000;
      if (!reduced && now - lastInt > 8000 && ts >= 4) select(cur + 1, false);
      const b = tabs[cur]; if (b && now - lastInt > 8000) b.style.setProperty("--pp", `${clamp(ts / 4) * 360}deg`);
      draw(now); raf = requestAnimationFrame(loop);
    }
    tabs.forEach((b, i) => {
      b.addEventListener("click", () => select(i, true));
      b.addEventListener("keydown", (e) => {
        const k = e.key; let n = null;
        if (k === "ArrowDown" || k === "ArrowRight") n = i + 1; else if (k === "ArrowUp" || k === "ArrowLeft") n = i - 1;
        if (n !== null) { e.preventDefault(); select(n, true); tabs[cur].focus(); }
      });
    });
    size(); select(0, false);
    if ("ResizeObserver" in window) new ResizeObserver(() => { size(); if (!vis || reduced) draw(performance.now()); }).observe(cv);
    const upd = () => { const v = vis && !document.hidden; if (v && !raf && !reduced) { t0 = performance.now(); raf = requestAnimationFrame(loop); } };
    if ("IntersectionObserver" in window) new IntersectionObserver((e) => { vis = e[0].isIntersecting; if (vis) { draw(performance.now()); upd(); } }).observe(sec);
    else { vis = true; upd(); }
    document.addEventListener("visibilitychange", upd);
    draw(performance.now());
  }, "laboratorio");

  /* ---------- Contadores ---------- */
  safe(() => {
    $$(".stat").forEach((st) => {
      const b = $("[data-count]", st); if (!b) return;
      const target = +b.dataset.count;
      const run = () => {
        if (reduced) { b.textContent = target; return; }
        const t0 = performance.now();
        const f = (now) => { const p = clamp((now - t0) / 1600); b.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); };
        requestAnimationFrame(f);
      };
      st.addEventListener("in", run, { once: true });
    });
  }, "contadores");

  /* ---------- Tarjetas con inclinación 3D ---------- */
  safe(() => {
    if (!hoverFine || reduced) return;
    $$(".tilt").forEach((c) => {
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.transform = `rotateX(${((0.5 - y) * 12).toFixed(2)}deg) rotateY(${((x - 0.5) * 12).toFixed(2)}deg)`;
        c.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`); c.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      });
      c.addEventListener("pointerleave", () => { c.style.transform = ""; });
    });
  }, "tilt");

  /* ---------- Galería: parallax y lightbox ---------- */
  safe(() => {
    const tiles = $$("#tiles .tile");
    if (!reduced) scrollFns.push(() => {
      const h = innerHeight;
      tiles.forEach((t) => {
        const r = t.getBoundingClientRect();
        if (r.bottom < -50 || r.top > h + 50) return;
        const p = clamp((r.top + r.height / 2 - h / 2) / h, -1, 1);
        t.style.setProperty("--py", `${(-p * 20).toFixed(1)}px`);
      });
    });
    const lb = $("#lb"), img = $("#lbImg"), cap = $("#lbCap");
    const data = tiles.map((t) => { const im = $("img", t); return { src: im.getAttribute("src"), alt: im.alt, cap: $("figcaption", t).textContent }; });
    let idx = 0;
    const show = (i) => { idx = (i + data.length) % data.length; img.src = data[idx].src; img.alt = data[idx].alt; cap.textContent = data[idx].cap; };
    const open = (i) => { show(i); if (lb.showModal) { if (!lb.open) lb.showModal(); } else lb.setAttribute("open", ""); };
    const close = () => { if (lb.close) lb.close(); else lb.removeAttribute("open"); };
    tiles.forEach((t, i) => $(".tile__btn", t).addEventListener("click", () => open(i)));
    lb.addEventListener("click", (e) => {
      const a = e.target.dataset && e.target.dataset.lb;
      if (a === "close" || e.target === lb) close(); else if (a === "prev") show(idx - 1); else if (a === "next") show(idx + 1);
    });
    lb.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") show(idx - 1); if (e.key === "ArrowRight") show(idx + 1); });
    let sx = null;
    lb.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); sx = null; });
  }, "galeria");

  /* ---------- Proceso: pulso que se dibuja ---------- */
  safe(() => {
    const proc = $("#proc"), svg = $("#procSvg"), path = $("#procPath"), base = $("#procBase"), dot = $("#procDot");
    const steps = $$(".step", proc);
    let L = 0, H = 0;
    const build = () => {
      const pr = proc.getBoundingClientRect(); H = Math.round(pr.height);
      svg.setAttribute("viewBox", `0 0 40 ${H}`);
      let d = "M20 0";
      steps.forEach((s) => {
        const r = s.getBoundingClientRect(), y = Math.round(r.top - pr.top + r.height / 2);
        d += `V${y - 26}L28 ${y - 14}L11 ${y + 10}L20 ${y + 26}`;
      });
      d += `V${H}`;
      path.setAttribute("d", d); base.setAttribute("d", d);
      L = path.getTotalLength();
      path.style.strokeDasharray = L;
    };
    const upd = () => {
      if (!L) return;
      const pr = proc.getBoundingClientRect();
      const p = reduced ? 1 : clamp((innerHeight * 0.62 - pr.top) / Math.max(1, pr.height));
      path.style.strokeDashoffset = (L * (1 - p)).toFixed(1);
      const pt = path.getPointAtLength(L * p);
      dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y); dot.setAttribute("opacity", p > 0.002 && p < 0.999 ? 1 : 0);
      steps.forEach((s) => {
        if (s.classList.contains("is-in")) return;
        const r = s.getBoundingClientRect();
        if (pt.y >= r.top - pr.top + r.height / 2 - 60 || p >= 0.999) s.classList.add("is-in");
      });
    };
    build(); upd();
    proc.classList.add("is-live");
    scrollFns.push(upd);
    const rebuild = () => { build(); upd(); };
    addEventListener("resize", rebuild); addEventListener("load", rebuild);
    setTimeout(() => { if (!steps.some((s) => s.classList.contains("is-in")) && proc.getBoundingClientRect().top > innerHeight) return; upd(); }, 2000);
  }, "proceso");

  /* ---------- Autodiagnóstico: medidor ---------- */
  safe(() => {
    const checks = $$("#signals input"), needle = $("#needle"), lbl = $("#gaugeLbl"), btn = $("#diagBtn"), sec = $("#senales");
    const ticks = $("#gTicks"), ns = "http://www.w3.org/2000/svg";
    for (let i = 0; i <= 12; i++) {
      const a = (-90 + (i / 12) * 180) * Math.PI / 180, r1 = 86, r2 = i % 2 ? 90 : 94;
      const l = document.createElementNS(ns, "line");
      l.setAttribute("x1", (120 + Math.sin(a) * r1).toFixed(1)); l.setAttribute("y1", (125 - Math.cos(a) * r1).toFixed(1));
      l.setAttribute("x2", (120 + Math.sin(a) * r2).toFixed(1)); l.setAttribute("y2", (125 - Math.cos(a) * r2).toFixed(1));
      ticks.appendChild(l);
    }
    const msgs = ["Sin señales marcadas", "Vale la pena una revisión", "Vale la pena una revisión", "Conviene diagnosticar pronto", "Conviene diagnosticar pronto", "Agende un diagnóstico ya", "Agende un diagnóstico ya"];
    let target = -90, ang = -90, vel = 0, vis = false, raf = 0;
    const update = () => {
      const sel = checks.filter((c) => c.checked).map((c) => c.value), n = sel.length;
      target = -90 + (n / 6) * 180; lbl.textContent = msgs[n];
      const txt = n ? `Hola, quiero ayuda para priorizar la revisión de mi equipo. Señales que he notado:\n- ${sel.join("\n- ")}` : "Hola, quiero ayuda para priorizar la revisión de mi equipo.";
      btn.dataset.wa = txt; if (WHATSAPP_NUMBER) btn.href = waLink(txt);
      if (reduced) { ang = target; needle.setAttribute("transform", `rotate(${ang} 120 125)`); }
      else start();
    };
    const loop = (now) => {
      vel += (target - ang) * 0.09; vel *= 0.82; ang += vel;
      const tr = Math.sin(now / 27) * 0.5 + Math.sin(now / 71) * 0.7;
      needle.setAttribute("transform", `rotate(${(ang + tr).toFixed(2)} 120 125)`);
      raf = vis && !document.hidden ? requestAnimationFrame(loop) : 0;
    };
    const start = () => { if (!raf && vis) raf = requestAnimationFrame(loop); };
    if ("IntersectionObserver" in window) new IntersectionObserver((e) => { vis = e[0].isIntersecting; if (vis && !reduced) start(); }).observe(sec); else vis = true;
    document.addEventListener("visibilitychange", () => { if (!reduced) start(); });
    checks.forEach((c) => c.addEventListener("change", update));
    update();
  }, "diagnostico");

  /* ---------- Contacto: ondas + formulario ---------- */
  safe(() => {
    const cv = $("#cvContact");
    if (cv) watchWaves(cv, Waves(cv, { n: 50, amp: 0.2, y: 0.55 }));
    const form = $("#form"), nombre = $("#fNombre"), err = $("#eNombre");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const nm = nombre.value.trim();
      nombre.parentElement.classList.toggle("has-err", !nm);
      err.textContent = nm ? "" : "Díganos su nombre para poder atenderle.";
      if (!nm) { nombre.focus(); return; }
      if (!WHATSAPP_NUMBER) return;
      const g = (id) => $(id).value.trim();
      const emp = g("#fEmpresa"), tel = g("#fTel"), msg = g("#fMsg");
      const lines = [`Hola, soy ${nm}${emp ? ` de ${emp}` : ""}. Quiero mi cotización.`, `Equipo: ${g("#fEquipo")}`, `Nivel de tensión: ${g("#fTension")}`];
      if (tel) lines.push(`Teléfono: ${tel}`);
      if (msg) lines.push(`Lo que está pasando: ${msg}`);
      window.open(waLink(lines.join("\n")), "_blank", "noopener");
    });
    nombre.addEventListener("input", () => { if (nombre.value.trim()) { nombre.parentElement.classList.remove("has-err"); err.textContent = ""; } });
  }, "contacto");

  /* ---------- Botón flotante de WhatsApp ---------- */
  safe(() => {
    const bubble = $("#wafBubble"); if (!bubble || !WHATSAPP_NUMBER) return;
    let hideT, lastY = scrollY;
    const flash = () => { bubble.classList.add("show"); clearTimeout(hideT); hideT = setTimeout(() => bubble.classList.remove("show"), 6000); };
    setTimeout(flash, 5000);
    scrollFns.push(() => {
      const y = scrollY;
      if (y > lastY + 6) bubble.classList.remove("show");
      else if (y < lastY - 40 && y > 600) flash();
      lastY = y;
    });
  }, "waf");

  // primer pase
  requestScroll();
  addEventListener("load", requestScroll);
})();
