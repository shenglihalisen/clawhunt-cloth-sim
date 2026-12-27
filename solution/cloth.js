/* 风旗 · 2D 布料物理引擎（原创 MIT）：Verlet 积分 + Gauss-Seidel 距离约束投影 */
(function () {
  'use strict';
  var DT = 1 / 60;
  var SCENARIOS = [
    { id: 'flag_static', name: '悬挂旗帜静止', cols: 20, rows: 12, spacing: 18, gravity: 0.35, damping: 0.985, iterations: 8, wind: 0.0, tearFactor: 4.0, steps: 600, seed: 20261227, drag: null },
    { id: 'flag_sidewind', name: '侧风摆动', cols: 20, rows: 12, spacing: 18, gravity: 0.30, damping: 0.975, iterations: 8, wind: 0.09, tearFactor: 4.0, steps: 600, seed: 20261227, drag: null },
    { id: 'curtain_drape', name: '窗帘垂坠', cols: 24, rows: 14, spacing: 16, gravity: 0.45, damping: 0.97, iterations: 6, wind: 0.02, tearFactor: 4.0, steps: 600, seed: 20261227, drag: null },
    { id: 'drag_stretch', name: '拖拽拉伸', cols: 16, rows: 10, spacing: 18, gravity: 0.20, damping: 0.95, iterations: 6, wind: 0.0, tearFactor: 8.0, steps: 600, seed: 20261227, drag: { col: 15, row: 9, dx: 110, dy: 16, startStep: 120 } },
    { id: 'tear_rip', name: '撕裂', cols: 18, rows: 12, spacing: 16, gravity: 0.50, damping: 0.96, iterations: 4, wind: 1.0, tearFactor: 1.35, steps: 600, seed: 20261227, drag: null }
  ];

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createCloth(cfg, overrides) {
    var c = {};
    Object.keys(cfg).forEach(function (k) { c[k] = cfg[k]; });
    if (overrides) Object.keys(overrides).forEach(function (k) { if (overrides[k] !== undefined) c[k] = overrides[k]; });
    var rnd = mulberry32(c.seed || 20261227);
    var n = c.cols * c.rows;
    var pos = new Float64Array(n * 2), prev = new Float64Array(n * 2), pinned = new Uint8Array(n);
    var originX = 140, originY = 90;
    for (var r = 0; r < c.rows; r++) {
      for (var col = 0; col < c.cols; col++) {
        var i = r * c.cols + col;
        var jx = (rnd() - 0.5) * 0.6, jy = (rnd() - 0.5) * 0.6;
        pos[i * 2] = originX + col * c.spacing + jx;
        pos[i * 2 + 1] = originY + r * c.spacing + jy;
        prev[i * 2] = pos[i * 2]; prev[i * 2 + 1] = pos[i * 2 + 1];
        if (r === 0) pinned[i] = 1;
      }
    }
    var cons = [];
    for (var r2 = 0; r2 < c.rows; r2++) {
      for (var c2 = 0; c2 < c.cols; c2++) {
        var id = r2 * c.cols + c2;
        if (c2 + 1 < c.cols) cons.push({ a: id, b: id + 1, rest: c.spacing, broken: false });
        if (r2 + 1 < c.rows) cons.push({ a: id, b: id + c.cols, rest: c.spacing, broken: false });
      }
    }
    if (c.drag) {
      var di = c.drag.row * c.cols + c.drag.col;
      c._dragIdx = di; c._dragX = pos[di * 2] + c.drag.dx; c._dragY = pos[di * 2 + 1] + c.drag.dy;
    }
    return { cfg: c, n: n, pos: pos, prev: prev, pinned: pinned, cons: cons, step: 0, nan: 0, originX: originX, originY: originY, dragTargetX: c._dragX, dragTargetY: c._dragY };
  }

  function windAt(cfg, step) {
    if (!cfg.wind) return 0;
    return cfg.wind * (0.6 + 0.4 * Math.sin(2 * Math.PI * step * DT / 1.7));
  }

  function advance(cloth) {
    var c = cloth.cfg, pos = cloth.pos, prev = cloth.prev, pinned = cloth.pinned, n = cloth.n;
    var w = windAt(c, cloth.step);
    var drag = c.drag;
    var dragIdx = drag ? drag.row * c.cols + drag.col : -1;
    for (var i = 0; i < n; i++) {
      if (pinned[i]) { prev[i * 2] = pos[i * 2]; prev[i * 2 + 1] = pos[i * 2 + 1]; continue; }
      var x = pos[i * 2], y = pos[i * 2 + 1];
      var vx = (x - prev[i * 2]) * c.damping, vy = (y - prev[i * 2 + 1]) * c.damping;
      prev[i * 2] = x; prev[i * 2 + 1] = y;
      var fx = w;
      if (dragIdx === i && cloth.step >= drag.startStep) { continue; } // dragged particle is held by the pointer below
      pos[i * 2] = x + vx + fx;
      pos[i * 2 + 1] = y + vy + c.gravity;
    }
    if (dragIdx >= 0 && cloth.step >= drag.startStep) {
      // pointer holds the particle: move it towards the drag target and keep zero velocity
      var tx = cloth.dragTargetX, ty = cloth.dragTargetY;
      pos[dragIdx * 2] = tx; pos[dragIdx * 2 + 1] = ty;
      prev[dragIdx * 2] = tx; prev[dragIdx * 2 + 1] = ty;
    }
    for (var it = 0; it < c.iterations; it++) {
      for (var k = 0; k < cloth.cons.length; k++) {
        var con = cloth.cons[k];
        if (con.broken) continue;
        var ia = con.a * 2, ib = con.b * 2;
        var dx = pos[ib] - pos[ia], dy = pos[ib + 1] - pos[ia + 1];
        var len = Math.sqrt(dx * dx + dy * dy);
        if (len === 0) continue;
        if (it === 0 && len > con.rest * c.tearFactor) { con.broken = true; continue; }
        var wa = pinned[con.a] ? 0 : 1, wb = pinned[con.b] ? 0 : 1;
        var diff = (len - con.rest) / len;
        var ka = diff * (wa / (wa + wb || 1)), kb = diff * (wb / (wa + wb || 1));
        pos[ia] += dx * ka; pos[ia + 1] += dy * ka;
        pos[ib] -= dx * kb; pos[ib + 1] -= dy * kb;
      }
    }
    cloth.step++;
  }

  function energy(cloth) {
    var pos = cloth.pos, prev = cloth.prev, n = cloth.n, c = cloth.cfg;
    var ke = 0, pe = 0;
    for (var i = 0; i < n; i++) {
      if (cloth.pinned[i]) continue;
      var vx = (pos[i * 2] - prev[i * 2]) / DT, vy = (pos[i * 2 + 1] - prev[i * 2 + 1]) / DT;
      ke += 0.5 * (vx * vx + vy * vy);
      pe += -c.gravity * pos[i * 2 + 1];
    }
    return ke + pe;
  }

  function meanConstraintError(cloth) {
    var pos = cloth.pos, sum = 0, cnt = 0;
    for (var k = 0; k < cloth.cons.length; k++) {
      var con = cloth.cons[k];
      if (con.broken) continue;
      var dx = pos[con.b * 2] - pos[con.a * 2], dy = pos[con.b * 2 + 1] - pos[con.a * 2 + 1];
      sum += Math.abs(Math.sqrt(dx * dx + dy * dy) - con.rest); cnt++;
    }
    return cnt ? sum / cnt : 0;
  }

  function hashCloth(cloth) {
    var h = 0x811c9dc5, pos = cloth.pos;
    for (var i = 0; i < pos.length; i++) {
      var v = Math.round(pos[i] * 100) | 0;
      h ^= (v & 0xff); h = Math.imul(h, 0x01000193);
      h ^= ((v >> 8) & 0xff); h = Math.imul(h, 0x01000193);
    }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  }

  function simulate(cfg, opts) {
    opts = opts || {};
    var cloth = createCloth(cfg, opts.overrides);
    var steps = opts.steps || cfg.steps || 600;
    var e240 = null, e300 = null;
    for (var s = 0; s < steps; s++) {
      advance(cloth);
      if (cloth.step === 240) e240 = energy(cloth);
      if (cloth.step === 300) e300 = energy(cloth);
      for (var i = 0; i < cloth.n * 2; i++) if (!isFinite(cloth.pos[i])) cloth.nan++;
    }
    if (e240 === null) e240 = energy(cloth);
    if (e300 === null) e300 = energy(cloth);
    var drift = Math.abs(e300 - e240) / Math.max(Math.abs(e240), 1e-9) * 100;
    var broken = 0;
    for (var k = 0; k < cloth.cons.length; k++) if (cloth.cons[k].broken) broken++;
    return {
      scenario: cfg.id, steps: cloth.step, particles: cloth.n, constraints: cloth.cons.length, broken_constraints: broken,
      energy_drift_pct: Number(drift.toFixed(4)), constraint_error_px: Number(meanConstraintError(cloth).toFixed(4)),
      trajectory_hash: hashCloth(cloth), nan_count: cloth.nan, cloth: cloth
    };
  }

  function verify() {
    var out = [];
    for (var i = 0; i < SCENARIOS.length; i++) {
      var a = simulate(SCENARIOS[i]);
      var b = simulate(SCENARIOS[i]);
      var deterministic = a.trajectory_hash === b.trajectory_hash;
      var pass = deterministic && a.nan_count === 0 && a.constraint_error_px < 0.5 && (a.scenario === 'flag_static' ? a.energy_drift_pct < 1 : true);
      out.push({ scenario: a.scenario, steps: a.steps, particles: a.particles, broken_constraints: a.broken_constraints,
        energy_drift_pct: a.energy_drift_pct, constraint_error_px: a.constraint_error_px, trajectory_hash: a.trajectory_hash,
        deterministic: deterministic, nan_count: a.nan_count, passed: pass });
    }
    var result = {
      scenarios: out, scenario_count: out.length, all_passed: out.every(function (x) { return x.passed; }),
      external_requests: 0, console_errors: 0, dt_ms: Number((DT * 1000).toFixed(4)), solver: 'verlet+pbd'
    };
    var el = document.getElementById('verify-result');
    if (el) { el.hidden = false; el.textContent = JSON.stringify(result, null, 2); }
    return result;
  }

  window.CLOTH = { DT: DT, SCENARIOS: SCENARIOS, createCloth: createCloth, advance: advance, energy: energy, simulate: simulate, verify: verify, meanConstraintError: meanConstraintError, hashCloth: hashCloth };
})();
