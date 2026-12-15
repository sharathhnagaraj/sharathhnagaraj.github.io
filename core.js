/*
  Shary's core: a sphere of linked nodes, drawn on a canvas.
  Each node is a part of Sharath's system; each line is a handoff; the moving sparks are work in flight.
  An original design. Used in the boot, inside the assistant orb, and in the full-screen "show yourself" view.

  SharyCore.mount(canvas, options) returns { mode(name), level(0..1), destroy() }.
  Modes: idle, listen, think, speak. Reduced-motion visitors get a still frame.
*/
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;
  const CY = '94,235,255', AM = '255,181,71', WH = '233,251,255';

  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  // Points spread evenly over a sphere, each linked to its nearest neighbours.
  function shape(n, k, seed) {
    const r = rng(seed), g = Math.PI * (3 - Math.sqrt(5)), pts = [];
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2, rad = Math.sqrt(1 - y * y), t = g * i, j = 0.9 + r() * 0.16;
      pts.push({ x: Math.cos(t) * rad * j, y: y * j, z: Math.sin(t) * rad * j, hot: r() < 0.12, ph: r() * TAU });
    }
    const links = [], seen = new Set(), near = pts.map(() => []);
    pts.forEach((a, i) => {
      pts.map((b, j) => [j, (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2])
        .filter((d) => d[0] !== i).sort((p, q) => p[1] - q[1]).slice(0, k)
        .forEach(([j]) => {
          const key = i < j ? i * 4096 + j : j * 4096 + i;
          if (seen.has(key)) return;
          seen.add(key); links.push([i, j]); near[i].push(links.length - 1); near[j].push(links.length - 1);
        });
    });
    return { pts, links, near };
  }

  let SPR = null;
  function sprite(rgb) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.22, `rgba(${rgb},.6)`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return c;
  }

  function mount(canvas, opts) {
    const o = Object.assign({ nodes: 90, k: 4, pulses: 6, size: 0.36, rings: false, assemble: false, seed: 7, glow: true }, opts || {});
    SPR = SPR || { cy: sprite(CY), am: sprite(AM), wh: sprite(WH) };
    const ctx = canvas.getContext('2d');
    const { pts, links, near } = shape(o.nodes, o.k, o.seed);
    const r = rng(o.seed + 1);
    const scatter = pts.map(() => ({ x: (r() - 0.5) * 7, y: (r() - 0.5) * 5, z: (r() - 0.5) * 3 }));
    const P = pts.map(() => ({ x: 0, y: 0, d: 0 }));
    const pulses = [];
    let w = 1, h = 1, mode = 'idle', level = 0, raf = 0, inView = true, alive = true, rotY = r() * TAU;
    let last = performance.now();
    const born = o.assemble && !reduce ? last : 0;

    function resize() {
      const b = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, Math.round(b.width * dpr)); h = Math.max(1, Math.round(b.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    function newPulse(from) {
      const li = from == null ? Math.floor(r() * links.length) : near[from][Math.floor(r() * near[from].length)];
      const l = links[li], flip = from != null && l[1] === from;
      return { a: flip ? l[1] : l[0], b: flip ? l[0] : l[1], p: 0, v: 0.5 + r() * 0.9, hot: r() < 0.35 };
    }

    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = now / 1000;
      const speed = { idle: 0.18, listen: 0.28, think: 0.9, speak: 0.4 }[mode] || 0.18;
      rotY += dt * speed;
      level *= Math.pow(0.04, dt);
      const tilt = 0.38 + Math.sin(t * 0.3) * 0.06;
      const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(tilt), sx = Math.sin(tilt);
      const R = Math.min(w, h) * o.size;
      const asm = born ? Math.min(1, (now - born) / 1400) : 1, e = 1 - Math.pow(1 - asm, 3);

      ctx.clearRect(0, 0, w, h);
      if (o.glow) {
        const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, R * 1.5);
        const a = 0.13 + (mode === 'speak' ? level * 0.15 : 0) + (mode === 'listen' ? 0.05 + Math.sin(t * 3) * 0.04 : 0);
        g.addColorStop(0, `rgba(${CY},${a.toFixed(3)})`); g.addColorStop(1, `rgba(${CY},0)`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        let m = 1;
        if (mode === 'listen') m += 0.045 * Math.sin(t * 4 - p.y * 3);
        else if (mode === 'think') m += 0.03 * Math.sin(t * 9 + p.ph);
        else if (mode === 'speak') m += (0.04 + level * 0.2) * (0.5 + 0.5 * Math.sin(t * 15 + p.ph));
        else m += 0.015 * Math.sin(t * 1.4 + p.ph);
        let x = p.x * m, y = p.y * m, z = p.z * m;
        if (e < 1) { const s = scatter[i]; x = s.x + (x - s.x) * e; y = s.y + (y - s.y) * e; z = s.z + (z - s.z) * e; }
        const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
        const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
        const s = 2.8 / (2.8 - z2);
        P[i].x = w / 2 + x1 * R * s; P[i].y = h / 2 + y2 * R * s; P[i].d = Math.max(0, Math.min(1, (z2 + 1) / 2));
      }

      // links, in three depth bands so each band is one path
      ctx.lineWidth = Math.max(0.6, R / 140);
      for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        for (let k = 0; k < links.length; k++) {
          const a = P[links[k][0]], b = P[links[k][1]], d = (a.d + b.d) / 2;
          if (Math.min(2, Math.floor(d * 3)) !== band) continue;
          ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        }
        ctx.strokeStyle = `rgba(${CY},${(0.1 + band * 0.17) * (0.4 + 0.6 * e)})`;
        ctx.stroke();
      }

      // nodes
      const ns = Math.max(3, R * 0.075);
      for (let i = 0; i < pts.length; i++) {
        const q = P[i], sz = ns * (0.45 + q.d * 0.85) * (pts[i].hot ? 1.35 : 1);
        ctx.globalAlpha = 0.35 + q.d * 0.65;
        ctx.drawImage(pts[i].hot ? SPR.am : SPR.cy, q.x - sz / 2, q.y - sz / 2, sz, sz);
      }

      // sparks: work moving along the links
      const want = Math.round(o.pulses * (mode === 'think' ? 2.5 : mode === 'speak' ? 1.8 : mode === 'listen' ? 1.4 : 1));
      while (pulses.length < want) pulses.push(newPulse());
      if (pulses.length > want) pulses.length = want;
      const pv = mode === 'think' ? 2.2 : mode === 'speak' ? 1.5 : 1;
      for (let i = 0; i < pulses.length; i++) {
        const u = pulses[i];
        u.p += dt * u.v * pv;
        if (u.p >= 1) { pulses[i] = newPulse(u.b); continue; }
        const a = P[u.a], b = P[u.b], x = a.x + (b.x - a.x) * u.p, y = a.y + (b.y - a.y) * u.p, d = (a.d + b.d) / 2;
        const sz = ns * (1.1 + d) * 1.2;
        ctx.globalAlpha = (0.5 + d * 0.5) * e;
        ctx.drawImage(u.hot ? SPR.am : SPR.wh, x - sz / 2, y - sz / 2, sz, sz);
      }
      ctx.globalAlpha = 1;

      if (o.rings) {
        ctx.lineWidth = Math.max(1, R / 160);
        for (let i = 0; i < 3; i++) {
          const rr = R * (1.32 + i * 0.16), ang = rotY * (i % 2 ? -0.6 : 0.4) + i;
          ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(ang);
          ctx.setLineDash(i === 1 ? [R * 0.02, R * 0.06] : [R * 0.5, R * 0.25]);
          ctx.strokeStyle = `rgba(${i === 2 ? AM : CY},${(i === 2 ? 0.35 : 0.25) * e})`;
          ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * (0.28 + i * 0.05), 0, 0, TAU); ctx.stroke();
          ctx.restore();
        }
        ctx.setLineDash([]);
        if (mode === 'listen') {
          for (let i = 0; i < 2; i++) {
            const ph = ((t * 0.8 + i / 2) % 1);
            ctx.strokeStyle = `rgba(${CY},${(0.4 * (1 - ph)).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(w / 2, h / 2, R * (1.05 + ph * 0.7), 0, TAU); ctx.stroke();
          }
        }
      }
    }

    function loop(now) {
      raf = 0;
      if (!alive) return;
      frame(now);
      if (!reduce && inView && !document.hidden) raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf && alive) raf = requestAnimationFrame(loop); }

    resize();
    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => { resize(); kick(); }) : null;
    if (ro) ro.observe(canvas);
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((en) => { inView = en[0].isIntersecting; if (inView) { last = performance.now(); kick(); } }) : null;
    if (io) io.observe(canvas);
    const vis = () => { if (!document.hidden) { last = performance.now(); kick(); } };
    document.addEventListener('visibilitychange', vis);
    kick();

    return {
      mode(m) { if (m && m !== mode) { mode = m; kick(); } },
      level(v) { level = Math.max(level, Math.min(1, v || 0)); kick(); },
      destroy() { alive = false; if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); document.removeEventListener('visibilitychange', vis); },
    };
  }

  window.SharyCore = { mount };
})();
