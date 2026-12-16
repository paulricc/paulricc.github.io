/* The same points rearrange through four shapes: raw data, patterns, model, product. No libraries. */
(function () {
  'use strict';
  var canvas = document.getElementById('pipeline-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var buttons = [].slice.call(document.querySelectorAll('.pipeline button'));
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var N = 1500, HOLD = 3800, MORPH = 1600;
  var LAYERS = [4, 7, 7, 3], nodes = [], edges = [];

  var seed = 7;
  function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function gauss() { return Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand()); }

  LAYERS.forEach(function (n, l) {
    for (var i = 0; i < n; i++) nodes.push({ l: l, p: [(l - 1.5) * 0.56, (i - (n - 1) / 2) * 0.27, (rand() - 0.5) * 0.25] });
  });
  nodes.forEach(function (a) {
    nodes.forEach(function (b) { if (b.l === a.l + 1) edges.push([a.p, b.p]); });
  });

  var shapes = [[], [], [], []];
  var centres = [[-0.55, -0.4, 0.1], [0.55, -0.3, -0.2], [0.05, 0.5, 0.25], [-0.1, -0.05, -0.55]];
  for (var i = 0; i < N; i++) {
    shapes[0].push([(rand() - 0.5) * 1.9, (rand() - 0.5) * 1.9, (rand() - 0.5) * 1.9]);
    var c = centres[i % 4];
    shapes[1].push([c[0] + gauss() * 0.11, c[1] + gauss() * 0.11, c[2] + gauss() * 0.11]);
    if (i % 5 < 2) {                       /* on the neurons */
      var n = nodes[i % nodes.length].p;
      shapes[2].push([n[0] + gauss() * 0.022, n[1] + gauss() * 0.022, n[2] + gauss() * 0.022]);
    } else {                               /* along the connections */
      var e = edges[i % edges.length], t = rand();
      shapes[2].push([e[0][0] + (e[1][0] - e[0][0]) * t, e[0][1] + (e[1][1] - e[0][1]) * t, e[0][2] + (e[1][2] - e[0][2]) * t]);
    }
    var y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), th = i * 2.399963;   /* even sphere */
    shapes[3].push([Math.cos(th) * r * 0.85, y * 0.85, Math.sin(th) * r * 0.85]);
  }

  var pos = shapes[0].map(function (p) { return p.slice(); }), from = shapes[0];
  var stage = 0, since = 0, mouse = null, visible = true, running = false, last = 0, angle = 0;

  function go(next) {
    from = pos.map(function (p) { return p.slice(); });
    stage = next; since = 0;
    buttons.forEach(function (b, k) { b.setAttribute('aria-pressed', k === stage ? 'true' : 'false'); });
    if (still) { pos = shapes[stage]; draw(); }
  }

  function draw() {
    var dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = getComputedStyle(canvas).color;
    /* the network faces the viewer and only sways; the other shapes turn */
    var a = stage === 2 ? Math.sin(angle) * 0.35 : angle, cos = Math.cos(a), sin = Math.sin(a);
    var scale = Math.min(w, h) * 0.46;
    function project(p) {
      var x = p[0] * cos + p[2] * sin, z = p[2] * cos - p[0] * sin, k = 2.8 / (2.8 - z);
      return [w / 2 + x * k * scale, h / 2 + p[1] * k * scale, z, k];
    }
    if (stage === 2) {                     /* connections fade in once the points have arrived */
      ctx.globalAlpha = 0.18 * (still ? 1 : Math.max(0, Math.min(1, (since - MORPH) / 700)));
      ctx.strokeStyle = ctx.fillStyle;
      ctx.beginPath();
      edges.forEach(function (e) {
        var a = project(e[0]), b = project(e[1]);
        ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      });
      ctx.stroke();
    }
    for (var i = 0; i < N; i++) {
      var q = project(pos[i]), sx = q[0], sy = q[1], z = q[2], k = q[3];
      if (mouse) {
        var dx = sx - mouse[0], dy = sy - mouse[1], d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d < 70) { sx += dx / d * (70 - d) * 0.6; sy += dy / d * (70 - d) * 0.6; }
      }
      ctx.globalAlpha = Math.max(0.15, Math.min(1, 0.6 + z * 0.45));
      var size = 2.1 * k;
      ctx.fillRect(sx - size / 2, sy - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (!visible || document.hidden) { running = false; return; }
    var dt = Math.min(50, now - last || 16); last = now;
    since += dt; angle += dt * 0.00025;
    if (since > HOLD + MORPH) go((stage + 1) % 4);
    for (var i = 0; i < N; i++) {
      /* each point leaves slightly later than the one before, so shapes flow into each other */
      var t = Math.max(0, Math.min(1, (since - (i % 97) / 97 * 500) / (MORPH - 500)));
      var u = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      for (var j = 0; j < 3; j++) pos[i][j] = from[i][j] + (shapes[stage][i][j] - from[i][j]) * u;
    }
    draw();
    requestAnimationFrame(tick);
  }

  function start() {
    if (still || running) return;
    running = true; last = 0; requestAnimationFrame(tick);
  }

  buttons.forEach(function (b, k) { b.addEventListener('click', function () { go(k); start(); }); });
  canvas.addEventListener('pointermove', function (e) {
    var r = canvas.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top];
  });
  canvas.addEventListener('pointerleave', function () { mouse = null; });
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); }).observe(canvas);
  document.addEventListener('visibilitychange', start);
  window.addEventListener('resize', function () { if (still) draw(); });

  if (still) go(2); else { go(0); start(); }
}());
