/*
  Your visit, as a process map.
  Every section is a process step. The page records, in this browser only, which steps
  the visitor went through, how long each took, where they went back (rework) and what
  they skipped, then draws it the way a process analyst would: cycle time, bottleneck,
  rework loops. Nothing here is sent anywhere.
*/
(() => {
  'use strict';
  const SHORT = {
    hero: 'Home', method: 'Method', 'story-0': 'See', 'story-1': 'Measure', 'story-2': 'Cause', 'story-3': 'Options', 'story-4': 'Rules', 'story-5': 'Automate',
    impact: 'Proof', experience: 'Experience', projects: 'Work', builds: 'Agents', skills: 'Skills', education: 'Education', fit: 'Fit', contact: 'Contact',
  };
  const QUIP = {
    hero: 'You read the top closely. Thank you: that is where most visits end.',
    'story-1': 'Baselines are where I slow down too.',
    'story-2': 'Root causes deserve the time. Most fixes fail because they skip this.',
    'story-5': 'The automated path, where the hours come back.',
    impact: 'You checked the numbers. Every one is labelled, so that is time well spent.',
    experience: 'The career detail held you longest.',
    projects: 'The case studies held you longest. That is where the proof is densest.',
    builds: 'The agents held you longest. Fair: they surprise most people.',
    fit: 'You spent the most time on the fit check. Ask me about the gaps.',
    contact: 'You lingered at the end. The note form is right there.',
  };
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let steps = [], names = {}, idx = {};
  const dwell = new Map();
  const seq = [];               // [{id, t}]
  let cur = null, since = 0, total = 0, visibleSince = performance.now();
  let bar = null, dlg = null, inlineHost = null, tick = 0;

  const fmt = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const now = () => performance.now();

  function accrue() {
    const t = now();
    if (document.visibilityState === 'visible') {
      if (cur) dwell.set(cur, (dwell.get(cur) || 0) + (t - since));
      total += t - visibleSince;
    }
    since = t; visibleSince = t;
  }

  function stats() {
    accrue();
    const visited = steps.filter((s) => (dwell.get(s) || 0) > 800);
    let rework = 0;
    for (let i = 1; i < seq.length; i++) if (idx[seq[i].id] < idx[seq[i - 1].id]) rework++;
    let bn = null, bv = 0;
    for (const s of steps) { const v = dwell.get(s) || 0; if (v > bv) { bv = v; bn = s; } }
    const lastIdx = Math.max(0, ...seq.map((x) => idx[x.id] || 0));
    const skipped = steps.filter((s, i) => i <= lastIdx && (dwell.get(s) || 0) <= 800);
    return { visited, rework, bn, bv, skipped, total, reached: lastIdx };
  }

  function verdict(st) {
    if (!st.bn || st.total < 4000) return 'Keep scrolling: your map draws itself as you go.';
    const parts = [`Bottleneck: ${names[st.bn]} (${fmt(st.bv)}). ${QUIP[st.bn] || 'That is where the evidence held you.'}`];
    if (st.rework) parts.push(`You went back ${st.rework} time${st.rework > 1 ? 's' : ''}. In a process that is rework; on a portfolio I will call it interest.`);
    if (st.skipped.length) parts.push(`${st.skipped.length} step${st.skipped.length > 1 ? 's' : ''} skipped. A real process would route ${st.skipped.length > 1 ? 'them' : 'it'} as exceptions.`);
    return parts.join(' ');
  }

  // phones: the same process, drawn top to bottom, with a dwell bar per step
  function svgVertical(st, w) {
    const N = steps.length, W = Math.max(260, w), row = 24, top = 14, H = top * 2 + row * (N - 1);
    const x = 34, max = Math.max(1, st.bv), barX = 132, barW = W - barX - 44;
    const Y = (i) => top + i * row;
    let edges = `<line class="vm-base" x1="${x}" y1="${Y(0)}" x2="${x}" y2="${Y(N - 1)}"/>`;
    const done = new Set();
    for (let i = 1; i < seq.length; i++) {
      const a = idx[seq[i - 1].id], b = idx[seq[i].id];
      if (a == null || b == null || a === b || done.has(a + '>' + b)) continue;
      done.add(a + '>' + b);
      if (b === a + 1) { edges += `<line class="vm-edge" x1="${x}" y1="${Y(a)}" x2="${x}" y2="${Y(b)}"/>`; continue; }
      const back = b < a, bulge = Math.min(30, 10 + Math.abs(b - a) * 3) * (back ? 1 : 0.7);
      edges += `<path class="vm-edge ${back ? 'is-back' : 'is-skip'}" d="M ${x} ${Y(a)} Q ${x - bulge} ${(Y(a) + Y(b)) / 2} ${x} ${Y(b)}"/>`;
    }
    const nodes = steps.map((s, i) => {
      const v = dwell.get(s) || 0, seen = v > 800;
      const r = seen ? 3.5 + 5.5 * Math.sqrt(v / max) : 3;
      const cls = `vm-node${seen ? ' is-seen' : ''}${s === st.bn && seen ? ' is-bn' : ''}${s === cur ? ' is-cur' : ''}`;
      const bw = seen ? Math.max(2, barW * (v / max)) : 0;
      return `<g class="${cls}"><circle cx="${x}" cy="${Y(i)}" r="${r.toFixed(1)}"/><text class="vm-lab" x="${x + 16}" y="${Y(i) + 4}">${SHORT[s] || s}</text>${seen ? `<rect class="vm-bar" x="${barX}" y="${Y(i) - 3}" width="${bw.toFixed(1)}" height="6" rx="3"/><text class="vm-time" x="${barX + bw + 6}" y="${Y(i) + 3.5}">${fmt(v)}</text>` : ''}</g>`;
    }).join('');
    return `<svg class="vm-svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Your visit as a process map">${edges}${nodes}</svg>`;
  }

  function svg(st, w) {
    if (w < 520) return svgVertical(st, w);
    const N = steps.length, W = Math.max(320, w), H = 236, padX = 26;
    const gap = (W - padX * 2) / Math.max(1, N - 1);
    const y = 96, max = Math.max(1, st.bv);
    const X = (i) => padX + i * gap;
    // the process itself: a thin baseline through every step
    let edges = `<line class="vm-base" x1="${X(0)}" y1="${y}" x2="${X(N - 1)}" y2="${y}"/>`;
    const done = new Set();
    for (let i = 1; i < seq.length; i++) {
      const a = idx[seq[i - 1].id], b = idx[seq[i].id];
      if (a == null || b == null || a === b) continue;
      const key = a + '>' + b;
      if (done.has(key)) continue;
      done.add(key);
      const x1 = X(a), x2 = X(b);
      if (b === a + 1) { edges += `<line class="vm-edge" x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/>`; continue; }
      const back = b < a;
      const h = back ? Math.min(46, 16 + Math.abs(b - a) * 6) : Math.min(64, 18 + Math.abs(b - a) * 8);
      edges += `<path class="vm-edge ${back ? 'is-back' : 'is-skip'}" d="M ${x1} ${y} Q ${(x1 + x2) / 2} ${back ? y + h : y - h} ${x2} ${y}"/>`;
    }
    const nodes = steps.map((s, i) => {
      const v = dwell.get(s) || 0;
      const seen = v > 800;
      const r = seen ? 5 + 12 * Math.sqrt(v / max) : 3.5;
      const cls = `vm-node${seen ? ' is-seen' : ''}${s === st.bn && seen ? ' is-bn' : ''}${s === cur ? ' is-cur' : ''}`;
      const ly = y + 64;
      const lab = `<text class="vm-lab" x="${X(i)}" y="${ly}" transform="rotate(-38 ${X(i)} ${ly})" text-anchor="end">${SHORT[s] || s}</text>`;
      const tm = seen && gap > 34 ? `<text class="vm-time" x="${X(i)}" y="${y - r - 7}" text-anchor="middle">${fmt(v)}</text>` : '';
      return `<g class="${cls}"><circle cx="${X(i)}" cy="${y}" r="${r.toFixed(1)}"/>${tm}${lab}</g>`;
    }).join('');
    return `<svg class="vm-svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Your visit as a process map">${edges}${nodes}</svg>`;
  }

  function card(st, w) {
    return `
      <div class="visit-card">
        <div class="vm-head"><span class="vm-kicker">Your visit, as a process</span><span class="vm-live"><span class="dot"></span>live</span></div>
        ${svg(st, w)}
        <dl class="vm-metrics">
          <div><dt>Cycle time</dt><dd>${fmt(st.total)}</dd></div>
          <div><dt>Steps</dt><dd>${st.visited.length}/${steps.length}</dd></div>
          <div><dt>Rework loops</dt><dd>${st.rework}</dd></div>
          <div><dt>Skipped</dt><dd>${st.skipped.length}</dd></div>
          <div class="is-bn"><dt>Bottleneck</dt><dd>${st.bn && st.bv > 800 ? `${names[st.bn]}` : 'n/a'}</dd></div>
        </dl>
        <p class="vm-verdict">${verdict(st)}</p>
        <p class="vm-privacy">Computed in your browser and never sent. Separately, privacy-friendly analytics tell me which sections people read and for how long.</p>
      </div>`;
  }

  function renderBar() {
    if (!bar) return;
    const st = stats();
    const dots = steps.map((s) => `<i class="${(dwell.get(s) || 0) > 800 ? 'on' : ''}${s === cur ? ' cur' : ''}${s === st.bn && st.bv > 800 ? ' bn' : ''}"></i>`).join('');
    bar.querySelector('.vb-dots').innerHTML = dots;
    bar.querySelector('.vb-time').textContent = fmt(st.total);
    bar.querySelector('.vb-steps').textContent = `${st.visited.length}/${steps.length}`;
    if (dlg && dlg.open) dlg.querySelector('.vm-body').innerHTML = card(st, Math.min(760, innerWidth - 84));
    if (inlineHost && inlineHost._visible) inlineHost.innerHTML = card(st, Math.max(260, (inlineHost.clientWidth || 700) - 48));
    // the pill steps aside while the full map is on screen
    bar.classList.toggle('is-shy', !!(inlineHost && inlineHost._visible));
  }

  function onSection(e) {
    const id = e.detail.id;
    if (!(id in idx) || id === cur) return;
    accrue();
    cur = id;
    seq.push({ id, t: now() });
    // floating (desktop): off again at the top, where it would sit on the hero buttons. Docked in the nav (phones): stays on.
    if (bar) { if (id !== 'hero') bar.classList.add('is-on'); else if (!bar.closest('.nav-tools')) bar.classList.remove('is-on'); }
    renderBar();
  }

  document.addEventListener('shn:ready', (e) => {
    const SHN = e.detail;
    steps = Array.from(document.querySelectorAll('section[data-scene]')).map((s) => s.id).filter((id) => id in SHORT);
    steps.forEach((s, i) => { idx[s] = i; names[s] = (document.getElementById(s) || {}).dataset ? document.getElementById(s).dataset.name : s; });
    names.hero = 'Home';

    bar = document.createElement('button');
    bar.type = 'button';
    bar.className = 'visit-bar';
    bar.setAttribute('aria-label', 'Your visit as a process map: open');
    bar.dataset.track = 'visit_map_opened';
    bar.innerHTML = `<span class="vb-label">Your visit</span><span class="vb-dots" aria-hidden="true"></span><span class="vb-time">0:00</span><span class="vb-steps">0/${steps.length}</span>`;
    // desktop: a floating pill, bottom left. phones: docked in the nav bar, so it never covers text
    const tools = document.querySelector('.nav-tools');
    const mq = window.matchMedia('(max-width: 900px)');
    const dock = () => { if (mq.matches && tools) tools.insertBefore(bar, tools.firstChild); else document.body.appendChild(bar); };
    dock();
    if (mq.addEventListener) mq.addEventListener('change', dock); else if (mq.addListener) mq.addListener(dock);

    dlg = document.createElement('dialog');
    dlg.className = 'visit-dialog';
    dlg.setAttribute('aria-label', 'Your visit as a process map');
    dlg.innerHTML = '<button type="button" class="skim-close vm-close" aria-label="Close">×</button><div class="vm-body"></div>';
    document.body.appendChild(dlg);
    bar.addEventListener('click', () => { if (dlg.showModal) { dlg.showModal(); renderBar(); } });
    dlg.addEventListener('click', (ev) => { if (ev.target === dlg || ev.target.closest('.vm-close')) dlg.close(); });

    inlineHost = document.getElementById('visitMapHost');
    if (inlineHost) {
      new IntersectionObserver(([en]) => { inlineHost._visible = en.isIntersecting; if (en.isIntersecting) renderBar(); }).observe(inlineHost);
      inlineHost._visible = false;
      inlineHost.innerHTML = card(stats(), Math.max(260, (inlineHost.clientWidth || 700) - 48));
    }

    document.addEventListener('visibilitychange', accrue);
    tick = setInterval(renderBar, reduce ? 3000 : 1000);
    void tick; void SHN;
    if (cur == null && steps.length) onSection({ detail: { id: steps[0] } });
  });
  document.addEventListener('shn:section', onSection);
})();
