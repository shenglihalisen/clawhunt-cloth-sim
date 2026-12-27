/* 风旗 · 交互与渲染（原创 MIT） */
(function () {
  'use strict';
  var C = window.CLOTH;
  var $ = function (id) { return document.getElementById(id); };
  var view = { scenario: C.SCENARIOS[0], cloth: null, running: true, dragging: -1, overrides: {} };
  var canvas = $('stage'), ctx = canvas.getContext('2d');

  function readOverrides() {
    return {
      gravity: Number($('rng-gravity').value), damping: Number($('rng-damping').value),
      iterations: Number($('rng-iter').value), wind: Number($('rng-wind').value), tearFactor: Number($('rng-tear').value)
    };
  }
  function syncInputs() {
    var c = view.cloth.cfg;
    $('rng-gravity').value = c.gravity; $('rng-damping').value = c.damping; $('rng-iter').value = c.iterations;
    $('rng-wind').value = c.wind; $('rng-tear').value = c.tearFactor;
    $('val-gravity').textContent = Number(c.gravity).toFixed(2); $('val-damping').textContent = Number(c.damping).toFixed(3);
    $('val-iter').textContent = c.iterations; $('val-wind').textContent = Number(c.wind).toFixed(2); $('val-tear').textContent = Number(c.tearFactor).toFixed(2);
  }
  function reset() {
    view.overrides = {};
    view.cloth = C.createCloth(view.scenario);
    view.dragging = -1; view.running = true;
    syncInputs(); updateHud();
  }
  function applyOverrides() {
    view.overrides = readOverrides();
    var c = view.cloth.cfg;
    Object.keys(view.overrides).forEach(function (k) { c[k] = view.overrides[k]; });
    syncInputs();
  }
  function updateHud() {
    var cl = view.cloth;
    $('hud-scenario').textContent = view.scenario.name;
    $('hud-step').textContent = String(cl.step);
    $('hud-particles').textContent = String(cl.n);
    var broken = 0; for (var k = 0; k < cl.cons.length; k++) if (cl.cons[k].broken) broken++;
    $('hud-broken').textContent = String(broken);
    $('hud-error').textContent = C.meanConstraintError(cl).toFixed(3) + ' px';
  }
  function draw() {
    var W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0d1730'); g.addColorStop(1, '#1b2b4d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var cl = view.cloth, pos = cl.pos;
    ctx.lineWidth = 1.4;
    for (var k = 0; k < cl.cons.length; k++) {
      var con = cl.cons[k];
      ctx.strokeStyle = con.broken ? 'rgba(255,90,90,0.25)' : (con.rest > 0 ? 'rgba(142,240,216,0.75)' : '#fff');
      ctx.beginPath(); ctx.moveTo(pos[con.a * 2], pos[con.a * 2 + 1]); ctx.lineTo(pos[con.b * 2], pos[con.b * 2 + 1]); ctx.stroke();
    }
    for (var i = 0; i < cl.n; i++) {
      ctx.fillStyle = cl.pinned[i] ? '#ffd166' : (i === view.dragging ? '#ff6b8b' : '#e9eeff');
      ctx.beginPath(); ctx.arc(pos[i * 2], pos[i * 2 + 1], cl.pinned[i] ? 4 : 2.6, 0, Math.PI * 2); ctx.fill();
    }
    // wind arrow
    var w = view.cloth.cfg.wind;
    if (w) {
      ctx.strokeStyle = '#8ef0d8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, 30); ctx.lineTo(20 + 30 + w * 120, 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20 + 30 + w * 120, 30); ctx.lineTo(20 + 22 + w * 120, 25); ctx.lineTo(20 + 22 + w * 120, 35); ctx.closePath(); ctx.fillStyle = '#8ef0d8'; ctx.fill();
    }
  }
  function frame() {
    if (view.running) {
      C.advance(view.cloth);
      if (view.cloth.step % 5 === 0) updateHud();
    }
    draw();
    window.requestAnimationFrame(frame);
  }
  function nearest(x, y) {
    var pos = view.cloth.pos, best = -1, bd = 26 * 26;
    for (var i = 0; i < view.cloth.n; i++) {
      var dx = pos[i * 2] - x, dy = pos[i * 2 + 1] - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  canvas.addEventListener('pointerdown', function (e) {
    var r = canvas.getBoundingClientRect();
    var x = (e.clientX - r.left) * canvas.width / r.width, y = (e.clientY - r.top) * canvas.height / r.height;
    view.dragging = nearest(x, y);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (view.dragging < 0) return;
    var r = canvas.getBoundingClientRect();
    var x = (e.clientX - r.left) * canvas.width / r.width, y = (e.clientY - r.top) * canvas.height / r.height;
    var pos = view.cloth.pos, i = view.dragging;
    if (view.cloth.pinned[i]) return;
    pos[i * 2] = x; pos[i * 2 + 1] = y; view.cloth.prev[i * 2] = x; view.cloth.prev[i * 2 + 1] = y;
  });
  canvas.addEventListener('pointerup', function () { view.dragging = -1; });

  // scenario buttons
  var sb = $('scenario-buttons');
  C.SCENARIOS.forEach(function (sc, i) {
    var b = document.createElement('button'); b.textContent = sc.name; b.dataset.i = String(i);
    b.onclick = function () { view.scenario = sc; reset(); syncScenarioButtons(); };
    sb.appendChild(b);
  });
  function syncScenarioButtons() {
    Array.prototype.forEach.call(sb.children, function (b, i) { b.className = C.SCENARIOS[i] === view.scenario ? 'active' : ''; });
  }
  ['rng-gravity', 'rng-damping', 'rng-iter', 'rng-wind', 'rng-tear'].forEach(function (id) { $(id).addEventListener('input', applyOverrides); });
  $('btn-pause').onclick = function () { view.running = !view.running; $('btn-pause').textContent = view.running ? '暂停' : '继续'; };
  $('btn-step').onclick = function () { view.running = false; $('btn-pause').textContent = '继续'; C.advance(view.cloth); updateHud(); draw(); };
  $('btn-reset').onclick = function () { reset(); syncScenarioButtons(); };

  reset(); syncScenarioButtons();
  var params = new URLSearchParams(location.search);
  if (params.get('verify') === '1') { C.verify(); updateHud(); }
  frame();
})();
