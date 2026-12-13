/* PolyBeing — event-horizon hero. Canvas 2D, no dependencies. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  root.classList.add("js");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* header + reveal */
  var header = doc.querySelector(".site-header");
  function onHeader() { if (header) header.classList.toggle("scrolled", window.scrollY > 24); }
  addEventListener("scroll", onHeader, { passive: true }); onHeader();
  var rv = doc.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add("in"); }); }

  var cv = doc.getElementById("bh"), stars = doc.getElementById("stars");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d"), sctx = stars.getContext("2d");
  var hero = doc.querySelector(".hero"), copy = doc.querySelector(".hero-copy"),
      fade = doc.querySelector(".hero-fade"), cue = doc.querySelector(".cue");
  var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, Rh = 60, Rmax = 600, small = false;
  var N = 0, P = [], pal = [], prog = 0, running = false, last = 0, visible = true;
  var TILT = 0.30, ROLL = -0.14;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function mix(a, b, t) { return a + (b - a) * t; }
  var stops = [[255, 244, 220], [255, 190, 110], [255, 120, 60], [212, 90, 235], [90, 120, 255], [70, 200, 255]];
  function color(t) {
    var s = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1), i = s | 0, f = s - i, a = stops[i], b = stops[i + 1];
    return [mix(a[0], b[0], f) | 0, mix(a[1], b[1], f) | 0, mix(a[2], b[2], f) | 0];
  }
  function buildPalette() { pal = []; for (var i = 0; i < 48; i++) { var c = color(i / 47); pal.push("rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"); } }

  function seed(p, initial) {
    var u = Math.pow(Math.random(), initial ? 2.6 : 0.5);
    var r0 = Rh * 1.25;
    p.r = initial ? r0 * Math.pow(Rmax / r0, u) : Rmax * rnd(0.45, 1);
    p.a = Math.random() * 6.2832;
    p.s = rnd(0.7, 1.9);
    p.j = rnd(0.9, 1.1);
  }
  function resize() {
    small = innerWidth < 860;
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    var b = cv.getBoundingClientRect();
    W = Math.max(1, b.width); H = Math.max(1, b.height);
    cv.width = stars.width = Math.round(W * dpr);
    cv.height = stars.height = Math.round(H * dpr);
    cx = W / 2; cy = H * (small ? 0.33 : 0.375);
    Rh = small ? Math.min(W * 0.17, H * 0.1) : Math.min(W * 0.085, H * 0.125);
    Rmax = Math.max(W, H * 1.2) * 0.62;
    N = small ? 800 : 2100;
    buildPalette();
    P = []; for (var i = 0; i < N; i++) { var p = {}; seed(p, true); P.push(p); }
    drawStars();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  }
  function drawStars() {
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0); sctx.clearRect(0, 0, W, H);
    var n = small ? 140 : 320;
    for (var i = 0; i < n; i++) {
      var x = Math.random() * W, y = Math.random() * H, s = Math.random();
      sctx.globalAlpha = 0.15 + Math.random() * 0.6;
      sctx.fillStyle = s > 0.93 ? "#ffd9b0" : s > 0.86 ? "#b9d4ff" : "#ffffff";
      var z = s > 0.97 ? 1.8 : s > 0.7 ? 1.2 : 0.8;
      sctx.fillRect(x, y, z, z);
    }
    sctx.globalAlpha = 1;
  }

  function frame(dt, z) {
    // fade previous frame (transparent-canvas trails)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0," + (reduce ? 0.12 : 0.22) + ")";
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * cx * (1 - z), dpr * cy * (1 - z));
    ctx.translate(cx, cy); ctx.rotate(ROLL);

    var front = [], i, p, w, ca, sa, x, y, t, b, al, sz, rr;
    function band(half) {
      ctx.save(); ctx.beginPath();
      ctx.rect(-Rmax * 2, -Rmax * 2, Rmax * 4, Rmax * 4);
      ctx.clip(); ctx.scale(1, TILT);
      var R2 = Rh * 4.6, gg = ctx.createRadialGradient(0, 0, 0, 0, 0, R2);
      gg.addColorStop(0, "rgba(0,0,0,0)"); gg.addColorStop(Rh * 1.1 / R2, "rgba(255,200,130,0.34)"); gg.addColorStop(Math.min(0.99, Rh * 1.1 / R2 + 0.1), "rgba(255,130,60,0.22)");
      gg.addColorStop(0.45, "rgba(190,80,240,0.09)"); gg.addColorStop(1, "rgba(80,100,255,0)");
      ctx.fillStyle = gg; ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(0, 0, R2, 0, 6.2832); ctx.fill(); ctx.restore();
    }
    band(-1);
    var span = Rmax - Rh;
    for (i = 0; i < N; i++) {
      p = P[i];
      w = 0.9 * Math.pow(p.r / Rh, -1.5) * p.j;
      p.a += w * dt;
      p.r -= dt * Rh * 0.075 * p.s * Math.pow(p.r / Rh, -0.5) * (0.6 + 0.4 * (p.r / Rmax));
      if (p.r < Rh * 1.1) { seed(p, false); }
      ca = Math.cos(p.a); sa = Math.sin(p.a);
      t = Math.pow((p.r - Rh) / span, 0.45);
      b = 0.62 - 0.38 * ca;                       // doppler: left side beams brighter
      al = Math.min(1, (0.3 + 0.9 * (1 - t)) * (b + 0.2) * 1.2);
      sz = 1 + (1 - t) * 2.1 * (small ? 1.2 : 1);
      ctx.fillStyle = pal[Math.min(47, (t * 47) | 0)];
      x = p.r * ca; y = p.r * sa * TILT;
      if (sa >= 0) { front.push(p); }
      else {
        ctx.globalAlpha = al * 0.9; ctx.fillRect(x, y, sz, sz);
        // lensed image of the far side arcs over the horizon
        if (p.r < Rh * 3.4) {
          rr = Rh * (1.04 + 0.5 * (p.r - Rh) / (Rh * 2.4));
          ctx.globalAlpha = al * 0.75; ctx.fillRect(p.r > 0 ? rr * ca : 0, rr * sa * 0.98, sz * 0.9, sz * 0.9);
        }
      }
    }
    // event horizon
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    var g = ctx.createRadialGradient(0, 0, Rh * 0.96, 0, 0, Rh * 1.9);
    g.addColorStop(0, "rgba(255,180,100,0.55)"); g.addColorStop(0.18, "rgba(255,120,60,0.22)");
    g.addColorStop(0.5, "rgba(190,90,255,0.08)"); g.addColorStop(1, "rgba(120,80,255,0)");
    ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, Rh * 1.9, 0, 6.2832); ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(0, 0, Rh, 0, 6.2832); ctx.fill();
    ctx.lineWidth = Math.max(1.2, Rh * 0.028); ctx.strokeStyle = "rgba(255,226,180,0.95)";
    ctx.shadowColor = "rgba(255,150,70,0.9)"; ctx.shadowBlur = Rh * 0.35;
    ctx.beginPath(); ctx.arc(0, 0, Rh * 1.005, 0, 6.2832); ctx.stroke(); ctx.shadowBlur = 0;
    // near side of the disk passes in front of the hole
    ctx.globalCompositeOperation = "lighter";
    for (i = 0; i < front.length; i++) {
      p = front[i];
      ca = Math.cos(p.a); sa = Math.sin(p.a);
      t = Math.pow((p.r - Rh) / span, 0.45);
      b = 0.62 - 0.38 * ca;
      al = Math.min(1, (0.3 + 0.9 * (1 - t)) * (b + 0.2) * 1.25);
      sz = 1 + (1 - t) * 2.2 * (small ? 1.2 : 1);
      ctx.fillStyle = pal[Math.min(47, (t * 47) | 0)]; ctx.globalAlpha = al;
      ctx.fillRect(p.r * ca, p.r * sa * TILT, sz, sz);
      if (p.r < Rh * 2.2) { // faint lensed underside
        rr = Rh * (1.08 + 0.22 * (p.r - Rh) / Rh);
        ctx.globalAlpha = al * 0.35; ctx.fillRect(rr * ca, rr * sa * 0.9, sz * 0.8, sz * 0.8);
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }

  function scrollProgress() {
    if (reduce || !hero) return 0;
    var r = hero.getBoundingClientRect(), total = r.height - innerHeight;
    return total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
  }
  function applyScroll() {
    prog = scrollProgress();
    if (copy) { copy.style.opacity = Math.max(0, 1 - prog * 2.4); copy.style.transform = "translateY(" + (-prog * 50) + "px)"; }
    if (cue) cue.style.opacity = Math.max(0, 1 - prog * 6);
    if (fade) fade.style.opacity = Math.max(0, (prog - 0.55) / 0.45);
  }
  function loop(ts) {
    if (!running) return;
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    var z = 1 + Math.pow(prog, 1.6) * 2.6;
    frame(dt, z);
    requestAnimationFrame(loop);
  }
  function start() { if (running || reduce || !visible || doc.hidden) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
  function stop() { running = false; }

  resize(); applyScroll();
  if (reduce) { for (var k = 0; k < 160; k++) frame(0.05, 1); }
  else {
    for (var k2 = 0; k2 < 40; k2++) frame(0.05, 1); // warm start: trails already drawn
    start();
    addEventListener("scroll", applyScroll, { passive: true });
    doc.addEventListener("visibilitychange", function () { doc.hidden ? stop() : start(); });
    if ("IntersectionObserver" in window && hero) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? start() : stop(); }).observe(hero);
    }
  }
  var rt; addEventListener("resize", function () {
    clearTimeout(rt); rt = setTimeout(function () { resize(); applyScroll(); if (reduce) for (var k = 0; k < 160; k++) frame(0.05, 1); }, 150);
  });
})();
