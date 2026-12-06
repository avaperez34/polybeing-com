/* Lightweight low-poly network background. Pauses when hidden; static if reduced motion. */
(function () {
  var canvas = document.getElementById("bg-net");
  if (!canvas || !canvas.getContext) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ctx = canvas.getContext("2d");
  var nodes = [];
  var running = false;
  var raf = 0;
  var w = 0, h = 0, dpr = 1;
  var COLORS = [
    [46, 196, 214],
    [255, 107, 107],
    [245, 165, 36],
    [91, 110, 225]
  ];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    w = canvas.clientWidth || window.innerWidth;
    h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!nodes.length) seed();
  }

  function seed() {
    var count = Math.max(22, Math.min(56, Math.round((w * h) / 28000)));
    nodes = [];
    for (var i = 0; i < count; i++) {
      var c = COLORS[i % COLORS.length];
      nodes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        r: 1.2 + Math.random() * 1.6,
        c: c
      });
    }
  }

  function step() {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    var i, j, a, b, dx, dy, d, max = 170;
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      a.x += a.vx;
      a.y += a.vy;
      if (a.x < -20) a.x = w + 20;
      if (a.x > w + 20) a.x = -20;
      if (a.y < -20) a.y = h + 20;
      if (a.y > h + 20) a.y = -20;
    }
    // triangles / edges
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      var near = [];
      for (j = i + 1; j < nodes.length; j++) {
        b = nodes[j];
        dx = a.x - b.x;
        dy = a.y - b.y;
        d = dx * dx + dy * dy;
        if (d < max * max) near.push({ b: b, d: d, j: j });
      }
      near.sort(function (p, q) { return p.d - q.d; });
      var n = Math.min(3, near.length);
      for (j = 0; j < n; j++) {
        b = near[j].b;
        var t = 1 - Math.sqrt(near[j].d) / max;
        ctx.strokeStyle = "rgba(" + a.c[0] + "," + a.c[1] + "," + a.c[2] + "," + (0.09 * t) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      if (near.length >= 2 && near[0].d < (max * 0.7) * (max * 0.7) && near[1].d < (max * 0.85) * (max * 0.85)) {
        var c2 = near[0].b, c3 = near[1].b;
        ctx.fillStyle = "rgba(" + a.c[0] + "," + a.c[1] + "," + a.c[2] + ",0.028)";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(c2.x, c2.y);
        ctx.lineTo(c3.x, c3.y);
        ctx.closePath();
        ctx.fill();
      }
    }
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      ctx.fillStyle = "rgba(" + a.c[0] + "," + a.c[1] + "," + a.c[2] + ",0.55)";
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = requestAnimationFrame(step);
  }

  function drawStatic() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    resize();
    // freeze velocities
    for (var i = 0; i < nodes.length; i++) { nodes[i].vx = 0; nodes[i].vy = 0; }
    running = true;
    step();
    running = false;
    if (raf) cancelAnimationFrame(raf);
  }

  function start() {
    if (reduce) { drawStatic(); return; }
    if (document.hidden) return;
    if (running) return;
    running = true;
    raf = requestAnimationFrame(step);
  }
  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
  }

  resize();
  if (reduce) drawStatic();
  else start();

  window.addEventListener("resize", function () {
    resize();
    if (reduce) drawStatic();
  });
  document.addEventListener("visibilitychange", function () {
    if (reduce) return;
    if (document.hidden) stop();
    else start();
  });
})();
