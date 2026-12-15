/*
  Visor: the page seen from inside a helmet, with Shary running the display. An original design.

  - The visor: dark helmet interior around a lens-shaped opening, a lit rim, a faint glass reflection.
  - Readouts curved around the edges: a section ladder on the left (where you are on the page),
    live telemetry on the right, a heading tape at the bottom.
  - Gaze: the mouse is your eyes. A sight follows it, brackets lock onto whatever you look at,
    and the display sways a little as you look around or scroll fast.
  - A scan sweeps the visor when each new section arrives. The rim turns amber while Shary listens.
  Decoration only: aria-hidden, no pointer events. Reduced motion: no sway and no sweep.
*/
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // The visor opening, in a 1000 x 600 box stretched to the window.
  const OPEN = 'M30 92 C120 16 300 6 500 6 C700 6 880 16 970 92 C993 200 996 380 976 468 C934 556 824 584 702 588 C622 590 562 562 500 562 C438 562 378 590 298 588 C176 584 66 556 24 468 C4 380 7 200 30 92 Z';
  // The side arcs: x = 70 - 124t + 124t^2, y = 4 + 392t (a quadratic curve in an 80 x 400 box).
  const arcX = (t) => 70 - 124 * t + 124 * t * t;
  const arcY = (t) => 4 + 392 * t;

  let ticks = '';
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, x = arcX(t), y = arcY(t), dx = -124 + 248 * t, dy = 392, l = Math.hypot(dx, dy);
    const nx = -dy / l, ny = dx / l, len = i % 5 ? 4 : 9;
    ticks += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + nx * len).toFixed(1)}" y2="${(y + ny * len).toFixed(1)}"${i % 5 ? '' : ' class="mj"'}/>`;
  }

  const vz = document.createElement('div');
  vz.className = 'vz';
  vz.setAttribute('aria-hidden', 'true');
  vz.innerHTML = `
    <svg class="vz-visor" viewBox="0 0 1000 600" preserveAspectRatio="none">
      <defs>
        <filter id="vzBlur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="10 16"/></filter>
        <radialGradient id="vzShade" cx="50%" cy="48%" r="72%"><stop offset="55%" stop-color="#010409" stop-opacity=".5"/><stop offset="100%" stop-color="#000" stop-opacity=".97"/></radialGradient>
      </defs>
      <path class="vz-shell" fill="url(#vzShade)" fill-rule="evenodd" filter="url(#vzBlur)" d="M-60 -60 H1060 V660 H-60 Z ${OPEN}"/>
      <path class="vz-rim" pathLength="1000" d="${OPEN}"/>
      <path class="vz-rim2" pathLength="1000" d="${OPEN}"/>
    </svg>
    <div class="vz-sheen"></div>
    <div class="vz-hud">
      <div class="vz-arc vz-left">
        <svg viewBox="0 0 80 400" preserveAspectRatio="none"><path class="vz-arcline" d="M70 4 Q8 200 70 396"/><g class="vz-ticks">${ticks}</g><path class="vz-mark" d="M-11 -6 L0 0 L-11 6 Z"/></svg>
        <ol class="vz-secs"></ol>
      </div>
      <div class="vz-arc vz-right">
        <svg viewBox="0 0 80 400" preserveAspectRatio="none"><g transform="translate(80 0) scale(-1 1)"><path class="vz-arcline" d="M70 4 Q8 200 70 396"/><g class="vz-ticks">${ticks}</g></g></svg>
        <ul class="vz-tele">
          <li data-at=".07"><i class="vz-dot"></i><b>SHARY</b></li>
          <li data-at=".19"><span data-v="clock">--:--:--</span></li>
          <li data-at=".31">tgt <b data-v="tgt">01</b></li>
          <li data-at=".43">dep <b data-v="depth">000%</b></li>
          <li data-at=".55" class="vz-gz">gaze <span class="vz-gbox"><i data-v="gaze"></i></span></li>
          <li data-at=".67">mic <b data-v="voice">off</b></li>
          <li data-at=".79" class="vz-sig"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></li>
          <li data-at=".91">seen <b data-v="seen">1/8</b></li>
        </ul>
      </div>
      <div class="vz-tape"><div class="vz-tape-in"></div><i class="vz-caret"></i></div>
    </div>
    <div class="vz-sweep"></div>`;
  document.body.appendChild(vz);

  // the holographic room behind the page (styled in holo.css): glow, dot matrix, radar rings, grid floor
  const hx = document.createElement('div');
  hx.className = 'hx';
  hx.setAttribute('aria-hidden', 'true');
  hx.dataset.tone = 'hero';
  hx.innerHTML = '<div class="hx-glow"></div><div class="hx-dots"></div><div class="hx-rings"></div><div class="hx-floor"><i></i></div>';
  document.body.insertBefore(hx, document.body.firstChild);
  const hxDots = hx.querySelector('.hx-dots');
  const hud = $('.vz-hud', vz), visor = $('.vz-visor', vz), sheen = $('.vz-sheen', vz);
  const V = {}; vz.querySelectorAll('[data-v]').forEach((el) => { V[el.dataset.v] = el; });

  // telemetry sits along the right arc
  vz.querySelectorAll('.vz-tele li').forEach((li) => {
    const t = Number(li.dataset.at), x = 80 - arcX(t);
    li.style.top = (arcY(t) / 4).toFixed(2) + '%';
    li.style.right = ((80 - x) / 80 * 100 + 14).toFixed(1) + '%';
  });

  /* ---------- sections: the ladder and the tape ---------- */
  let secs = [], cur = 0, prog = 0;
  const seen = new Set();
  const mark = $('.vz-mark', vz), tapeIn = $('.vz-tape-in', vz);
  const TAPE_GAP = 110;
  function buildSections() {
    secs = [...document.querySelectorAll('main > section[id]')].filter((s) => s.dataset.name);
    if (!secs.length) return;
    const n = secs.length;
    $('.vz-secs', vz).innerHTML = secs.map((s, i) => {
      const t = n > 1 ? i / (n - 1) : 0;
      return `<li style="top:${(arcY(t) / 4).toFixed(2)}%;left:${((arcX(t) + 12) / 80 * 100).toFixed(1)}%" title="${s.dataset.name}">${pad(i + 1)}</li>`;
    }).join('');
    tapeIn.innerHTML = secs.map((s, i) => `<span style="left:${i * TAPE_GAP}px"><b>${pad(i + 1)}</b>${s.dataset.name}</span>`).join('');
    tapeIn.style.width = ((n - 1) * TAPE_GAP + 2) + 'px';
    V.seen.textContent = `${seen.size || 1}/${n}`;
    measure();
  }
  function measure() {
    if (!secs.length) return;
    const probe = scrollY + innerHeight * 0.4, n = secs.length;
    let i = 0;
    for (let k = 0; k < n; k++) if (secs[k].offsetTop <= probe) i = k;
    const a = secs[i].offsetTop, b = i < n - 1 ? secs[i + 1].offsetTop : document.documentElement.scrollHeight;
    const f = clamp((probe - a) / Math.max(1, b - a), 0, 1);
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    prog = atEnd ? 1 : clamp((i + (i < n - 1 ? f : 0)) / Math.max(1, n - 1), 0, 1);
    mark.setAttribute('transform', `translate(${(arcX(prog) - 4).toFixed(1)} ${arcY(prog).toFixed(1)})`);
    tapeIn.style.transform = `translateX(${(-prog * (n - 1) * TAPE_GAP).toFixed(1)}px)`;
    const max = document.documentElement.scrollHeight - innerHeight;
    V.depth.textContent = pad(max > 0 ? Math.round(clamp(scrollY / max, 0, 1) * 100) : 0, 3) + '%';
    vz.classList.toggle('is-low', scrollY > innerHeight * 0.3);
    if (!reduce) hxDots.style.transform = `translate3d(0, ${(-(scrollY * 0.06) % 28).toFixed(1)}px, 0)`;
  }
  document.addEventListener('shn:section', (e) => {
    const { index, name, id } = e.detail;
    cur = index; seen.add(id);
    hx.dataset.tone = id;
    V.tgt.textContent = pad(index + 1);
    if (secs.length) V.seen.textContent = `${seen.size}/${secs.length}`;
    vz.querySelectorAll('.vz-secs li').forEach((li, i) => li.classList.toggle('is-on', i === cur));
    vz.querySelectorAll('.vz-tape-in span').forEach((sp, i) => sp.classList.toggle('is-on', i === cur));
    if (id !== 'hero' && !reduce && root.classList.contains('vz-on')) {
      vz.classList.remove('is-sweep'); void vz.offsetWidth; vz.classList.add('is-sweep');
    }
  });
  document.addEventListener('shn:ready', () => { buildSections(); setTimeout(buildSections, 1200); });
  document.addEventListener('shn:layout', measure);
  addEventListener('resize', () => { measure(); }, { passive: true });

  /* ---------- power on: after Shary's boot (or straight away if there's no boot) ---------- */
  function powerOn() { if (!root.classList.contains('vz-on')) { root.classList.add('vz-on'); measure(); } }
  new MutationObserver(() => { if (root.classList.contains('helm-on')) powerOn(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('shn:ready', () => setTimeout(() => { if (!root.classList.contains('helm-booting')) powerOn(); }, 2600));

  /* ---------- clock + voice state ---------- */
  const tick = () => { if (!document.hidden) V.clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }); };
  tick(); setInterval(tick, 1000);
  document.addEventListener('shary:voice', (e) => {
    const s = e.detail.state;
    V.voice.textContent = s === 'listening' || s === 'heard' ? 'live' : 'off';
    root.classList.toggle('vz-listening', s === 'listening' || s === 'heard');
  });

  /* ---------- gaze: the mouse is your eyes ---------- */
  const g = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, sx: 0, sy: 0, rot: 0, kick: 0, lastY: scrollY, lastT: performance.now(), sightX: innerWidth / 2, sightY: innerHeight / 2 };
  let sight = null, lock = null, locked = null, lockT = 0, dwellT = 0, raf = 0;
  const TRACK = '.x-card, .proof-tile, .skill-row, .contact-card, .edu-card, .lead-item, .method-card, .note-card, .agent-dot, .fit-card, #fit .glass-card';
  if (fine) {
    sight = document.createElement('div');
    sight.className = 'vz-sight';
    sight.setAttribute('aria-hidden', 'true');
    sight.innerHTML = `<svg viewBox="0 0 64 64"><circle class="s-ring" cx="32" cy="32" r="22"/><circle class="s-dash" cx="32" cy="32" r="28"/>
      <path class="s-tick" d="M32 2v8M32 54v8M2 32h8M54 32h8"/><circle class="s-core" cx="32" cy="32" r="3"/></svg>`;
    document.body.appendChild(sight);
    lock = document.createElement('div');
    lock.className = 'vz-lock';
    lock.setAttribute('aria-hidden', 'true');
    lock.innerHTML = '<i></i><i></i><i></i><i></i><span class="vl-label"></span><span class="vl-range"></span>';
    document.body.appendChild(lock);
    root.classList.add('vz-gaze');
  }
  function labelFor(el) {
    if (el.matches('.proof-tile')) {
      const v = el.querySelector('.pt-num'), k = el.querySelector('.claim');
      return [(v && v.innerText) || '', (k && k.innerText) || ''].filter(Boolean).join(' · ');
    }
    let t = el.dataset.card || el.getAttribute('data-reticle') || (el.querySelector('h3, h4, .contact-label') || {}).innerText || el.getAttribute('aria-label') || el.getAttribute('title') || '';
    if (/^(cv|email|linkedin|note)$/.test(t)) t = (el.querySelector('.contact-label') || {}).innerText || t;
    if (t === 'method') t = 'The method';
    return t.replace(/\s+/g, ' ').trim();
  }
  function setLock(el) {
    if (!lock || el === locked) return;
    locked = el; lockT = performance.now(); dwellT = 0;
    if (!el) { lock.classList.remove('is-on', 'is-held'); return; }
    let t = labelFor(el);
    if (t.length > 34) t = t.slice(0, 33) + '…';
    lock.querySelector('.vl-label').textContent = t || 'Target';
    lock.classList.remove('is-held');
    lock.classList.add('is-on');
    loop();
  }
  if (fine) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      g.x = e.clientX; g.y = e.clientY;
      g.nx = (e.clientX / innerWidth) * 2 - 1; g.ny = (e.clientY / innerHeight) * 2 - 1;
      root.classList.add('vz-looking');
      loop();
    }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const el = e.target.closest && e.target.closest(TRACK);
      setLock(el || null);
      sight.classList.toggle('is-hover', !!(e.target.closest && e.target.closest('a, button, input, textarea, select, [data-kw], .chip')));
    });
    document.documentElement.addEventListener('mouseleave', () => { setLock(null); root.classList.remove('vz-looking'); });
    addEventListener('pointerdown', () => { sight.classList.add('is-down'); if (locked) lock.classList.add('is-fire'); });
    addEventListener('pointerup', () => { sight.classList.remove('is-down'); setTimeout(() => lock && lock.classList.remove('is-fire'), 260); });
  }
  addEventListener('scroll', () => {
    const now = performance.now(), dt = Math.max(8, now - g.lastT);
    const v = (scrollY - g.lastY) / dt; // px per ms
    g.lastY = scrollY; g.lastT = now;
    g.kick = clamp(g.kick + v * 6, -18, 18);
    measure();
    loop();
  }, { passive: true });

  function loop() { if (!raf) raf = requestAnimationFrame(step); }
  function step() {
    raf = 0;
    let busy = false;
    // the sight follows the eyes, with a little lag
    if (sight) {
      g.sightX += (g.x - g.sightX) * 0.28; g.sightY += (g.y - g.sightY) * 0.28;
      sight.style.transform = `translate3d(${g.sightX.toFixed(1)}px, ${g.sightY.toFixed(1)}px, 0)`;
      if (Math.abs(g.x - g.sightX) + Math.abs(g.y - g.sightY) > 0.4) busy = true;
      V.gaze.style.transform = `translate(${(g.nx * 7).toFixed(1)}px, ${(g.ny * 7).toFixed(1)}px)`;
    }
    // the display sways as you look around, and lags behind a fast scroll
    if (!reduce) {
      const tx = -g.nx * 9, ty = -g.ny * 6 - g.kick, tr = g.nx * 0.45;
      g.sx += (tx - g.sx) * 0.07; g.sy += (ty - g.sy) * 0.07; g.rot += (tr - g.rot) * 0.07;
      g.kick *= 0.9;
      hud.style.transform = `translate3d(${g.sx.toFixed(2)}px, ${g.sy.toFixed(2)}px, 0) rotate(${g.rot.toFixed(3)}deg)`;
      visor.style.transform = `translate3d(${(g.sx * 0.35).toFixed(2)}px, ${(g.sy * 0.35).toFixed(2)}px, 0) scale(1.03)`;
      sheen.style.transform = `translate3d(${(-g.sx * 2.2).toFixed(1)}px, ${(-g.sy * 1.4).toFixed(1)}px, 0)`;
      if (Math.abs(tx - g.sx) + Math.abs(ty - g.sy) > 0.05 || Math.abs(g.kick) > 0.05) busy = true;
    }
    // brackets track the locked target; a long look holds the lock
    if (locked && lock) {
      const r = locked.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || !r.width || !locked.isConnected) setLock(null);
      else {
        const p = 8;
        lock.style.transform = `translate3d(${(r.left - p).toFixed(1)}px, ${(r.top - p).toFixed(1)}px, 0)`;
        lock.style.width = (r.width + p * 2).toFixed(1) + 'px';
        lock.style.height = (r.height + p * 2).toFixed(1) + 'px';
        lock.querySelector('.vl-range').textContent = `${pad(Math.round(r.width))}×${pad(Math.round(r.height))}`;
        if (!dwellT && performance.now() - lockT > 900) { dwellT = 1; lock.classList.add('is-held'); document.dispatchEvent(new CustomEvent('shary:dwell', { detail: { el: locked } })); }
        busy = busy || !dwellT;
      }
    }
    if (busy) loop();
  }
  if (!reduce) loop();
})();
