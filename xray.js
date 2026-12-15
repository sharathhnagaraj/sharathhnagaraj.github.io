/*
  X-ray mode: "how is this built?"
  Outlines every block the way an auto-annotation model labels a road scene (vertex by
  vertex, then a class label), and opens a panel with the build loop, live page facts
  and the analytics events this visit has produced (names only).
  Toggle: the X-ray button, any [data-xray-open], or the X key.
*/
(() => {
  'use strict';
  const events = new Map();
  let sendingSeen = false;
  document.addEventListener('shn:track', (e) => {
    const n = e.detail && e.detail.event;
    if (!n) return;
    events.set(n, (events.get(n) || 0) + 1);
    if (e.detail.sent) sendingSeen = true;
    if (on) renderEvents();
  });

  let SHN = null, on = false, layer = null, panel = null, io = null, fps = 0;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  // what each block is, where its words come from, what renders it, what it reports
  const MAP = [
    ['#hero .hero-name', () => 'person.name', 'renderHero()', 'heading', 'none'],
    ['#hero .hero-stats', () => 'heroStats[0..2]', 'renderHero()', 'proof', 'claim_opened'],
    ['#hero .hero-cta', () => 'static', 'renderHero()', 'actions', 'cta_clicked · cv_opened · skim_opened'],
    ['.chapter .chapter-card', (i) => `story.chapters[${i}]`, 'renderStory()', 'method step', 'section_viewed'],
    ['#impact .impact-card', (i) => `impact[${i}]`, 'renderImpact()', 'proof', 'card_explored · claim_opened'],
    ['#experience .timeline-content', (i) => `experience[${i}]`, 'renderExperience()', 'role', 'card_explored'],
    ['#projects .project-card', (i) => `projects[${i}]`, 'renderProjects()', 'case study', 'card_explored'],
    ['#builds .build-card', (i) => `builds[${i}]`, 'renderBuilds()', 'build', 'card_explored'],
    ['#agentsHost .agents-map-wrap', () => 'kingdom.json', 'agents.js', 'live roster', 'agent_inspected'],
    ['#skills .skills-sphere-wrap', () => 'skills.sphere', 'initSphere()', 'toolkit', 'skill_sphere_spun'],
    ['#skills .skill-group', (i) => `skills.groups[${i}]`, 'renderSkills()', 'toolkit', 'card_explored'],
    ['#education .edu-card', (i) => `education[${i}]`, 'renderEducation()', 'degree', 'card_explored'],
    ['#education .lead-item', (i) => `leadership[${i}]`, 'renderEducation()', 'leadership', 'card_explored'],
    ['#fit .fit-card', () => 'fit.json', 'fit-check.js', 'fit check', 'fit_checked (counts only)'],
    ['#contact .contact-card', (i) => ['person.email', 'person.linkedin', 'cv'][i] || 'person', 'renderContact()', 'contact', 'contact_clicked'],
    ['#visitMapHost .visit-card', () => 'your browser only', 'visit-map.js', 'your visit', 'none'],
    ['#noteForm', () => 'static', 'initNoteForm()', 'form', 'note_started · note_left'],
  ];

  function docBox(el) {
    // layout position, ignoring transforms (cards that haven't animated in yet still annotate in place)
    let x = 0, y = 0, n = el;
    while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }

  function rng(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  // Polygon-RNN style outline: a handful of vertices hugging the box, slightly off-grid
  function polygon(w, h, seed) {
    const r = rng(seed), pad = 6, j = () => (r() - 0.5) * 5;
    const pts = [];
    const edge = (x0, y0, x1, y1, n) => { for (let k = 0; k < n; k++) { const t = k / n; pts.push([x0 + (x1 - x0) * t + j(), y0 + (y1 - y0) * t + j()]); } };
    const nx = Math.max(2, Math.min(5, Math.round(w / 160))), ny = Math.max(1, Math.min(4, Math.round(h / 140)));
    edge(-pad, -pad, w + pad, -pad, nx);
    edge(w + pad, -pad, w + pad, h + pad, ny);
    edge(w + pad, h + pad, -pad, h + pad, nx);
    edge(-pad, h + pad, -pad, -pad, ny);
    return pts;
  }

  function provenance(sectionId) {
    const m = SHN.data.meta || {};
    const p = (m.provenance && (m.provenance[sectionId] || m.provenance.default)) || null;
    const by = (p && p.by) || m.updatedBy || 'Shary';
    const at = (p && p.at) || m.updated;
    return `refreshed by ${by} · ${SHN.fmtDate(at)}${p && p.approvedBy ? ' · approved by ' + p.approvedBy : ''}`;
  }

  function build() {
    layer.innerHTML = '';
    let seed = 1;
    const esc = SHN.esc;
    for (const [sel, src, fn, cls, ev] of MAP) {
      $$(sel).forEach((el, i) => {
        const b = docBox(el);
        if (!b.w || !b.h) return;
        const pts = polygon(b.w, b.h, seed++);
        const sec = (el.closest('section') || {}).id || '';
        const ann = document.createElement('div');
        ann.className = 'xr-ann';
        ann.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;
        const path = pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
        const dots = pts.map((p, k) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" style="animation-delay:${k * 45}ms"/>`).join('');
        ann.innerHTML = `
          <svg class="xr-poly" width="${b.w + 24}" height="${b.h + 24}" viewBox="-12 -12 ${b.w + 24} ${b.h + 24}" aria-hidden="true">
            <polygon points="${path}" pathLength="1" style="animation-delay:${pts.length * 30}ms"/>${dots}
          </svg>
          <div class="xr-label"><span class="xr-cls">${esc(cls)}</span><b>${esc(src(i))}</b><span>${esc(fn)}</span><span class="xr-ev">events: ${esc(ev)}</span><span class="xr-prov">${esc(provenance(sec))}</span></div>`;
        layer.appendChild(ann);
        io.observe(ann);
      });
    }
    layer.style.height = document.documentElement.scrollHeight + 'px';
  }

  function measureFps() {
    let frames = 0, t0 = performance.now();
    const tick = (t) => {
      frames++;
      if (t - t0 >= 1000) { fps = Math.round((frames * 1000) / (t - t0)); frames = 0; t0 = t; if (on) renderFacts(); }
      if (on) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function kb(n) { return n >= 1024 * 1024 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB'; }

  function renderFacts() {
    const el = $('#xrFacts');
    if (!el) return;
    const res = performance.getEntriesByType('resource');
    const nav = performance.getEntriesByType('navigation')[0];
    let bytes = nav ? (nav.transferSize || nav.encodedBodySize || 0) : 0;
    for (const r of res) bytes += r.transferSize || r.encodedBodySize || 0;
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    const m = SHN.data.meta || {};
    const rows = [
      ['First paint', fcp ? Math.round(fcp.startTime) + ' ms' : 'n/a'],
      ['Page weight', bytes ? `${kb(bytes)} · ${res.length + 1} files` : `${res.length + 1} files`],
      ['Particles', SHN.scene ? SHN.scene.count.toLocaleString('en-US') + (SHN.scene.current() ? ` · shape: ${SHN.scene.current()}` : '') : 'off (no WebGL)'],
      ['Frame rate', fps ? fps + ' fps' : '…'],
      ['Content', `content.json · ${SHN.fmtDate(m.updated)} · by ${m.updatedBy || 'Shary'}`],
      ['Servers · API keys', '0 · 0'],
    ];
    el.innerHTML = rows.map(([k, v]) => `<div><dt>${SHN.esc(k)}</dt><dd>${SHN.esc(v)}</dd></div>`).join('');
  }

  function renderEvents() {
    const el = $('#xrEvents');
    if (!el) return;
    const st = SHN.A.status ? SHN.A.status() : { enabled: false };
    const list = [...events.entries()].sort((a, b) => b[1] - a[1]);
    el.innerHTML = `
      <p class="xr-send ${st.enabled ? 'is-on' : ''}"><span class="dot"></span>${st.enabled ? 'Sending to PostHog: page views, section time, scroll depth, clicks and an anonymous session replay with every input masked.' : (st.live ? 'Not sending: this device has opted out or analytics failed to load.' : 'Not sending: this is a local preview. On the live site these go to PostHog.')}</p>
      ${list.length ? `<ul class="xr-evlist">${list.map(([n, c]) => `<li><code>${SHN.esc(n)}</code><b>×${c}</b></li>`).join('')}</ul>` : '<p class="xr-muted">No events yet. Scroll a little.</p>'}
      <p class="xr-muted">Names only. What you type in the fit check never leaves your browser. A note you send carries what you wrote in it.</p>`;
    void sendingSeen;
  }

  async function renderHistory() {
    const el = $('#xrHistory');
    if (!el || el.dataset.done) return;
    el.dataset.done = '1';
    const key = 'shn_hist';
    try {
      let rows = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (!rows) {
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), 4000);
        const r = await fetch('https://api.github.com/repos/sharathhnagaraj/sharathhnagaraj.github.io/commits?per_page=5', { signal: ctl.signal, headers: { Accept: 'application/vnd.github+json' } });
        clearTimeout(t);
        if (!r.ok) throw new Error(r.status);
        rows = (await r.json()).map((c) => ({ d: (c.commit.author.date || '').slice(0, 10), m: (c.commit.message || '').split('\n')[0].slice(0, 90), a: c.commit.author.name }));
        try { sessionStorage.setItem(key, JSON.stringify(rows)); } catch (e) { /* private mode */ }
      }
      if (!rows.length) throw new Error('empty');
      el.innerHTML = `<ul class="xr-hist">${rows.map((c) => `<li><time>${SHN.esc(SHN.fmtDate(c.d))}</time><span>${SHN.esc(c.m)}</span></li>`).join('')}</ul><p class="xr-muted">Live from the public GitHub repository.</p>`;
    } catch (e) {
      el.innerHTML = '<p class="xr-muted">The last few commits to this site show here, read live from its public GitHub repository.</p>';
    }
  }

  function loopSvg() {
    const steps = ['Shary drafts', 'Critic checks', 'Sharath approves', 'git push', 'GitHub Pages', 'You', 'Analytics'];
    const R = 92, cx = 150, cy = 112;
    const pts = steps.map((_, i) => { const a = (i / steps.length) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; });
    const nodes = steps.map((s, i) => { const w = Math.round(s.length * 5.4 + 20); return `<g class="${s === 'You' ? 'is-you' : ''}" transform="translate(${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)})"><rect x="${-w / 2}" y="-11" width="${w}" height="22" rx="11"/><text text-anchor="middle" dy="4">${s}</text></g>`; }).join('');
    return `<svg class="xr-loop" viewBox="0 0 300 226" role="img" aria-label="The weekly loop: Shary drafts, the Critic checks, Sharath approves, git push, GitHub Pages, you, analytics, and back to Shary.">
      <circle cx="${cx}" cy="${cy}" r="${R}" class="xr-loop-ring"/>
      <circle r="4" class="xr-loop-dot"><animateMotion dur="9s" repeatCount="indefinite" path="M ${cx} ${cy - R} A ${R} ${R} 0 1 1 ${cx - 0.01} ${cy - R}"/></circle>
      ${nodes}
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="xr-loop-mid">every week</text>
      <text x="${cx}" y="${cy + 12}" text-anchor="middle" class="xr-loop-mid2">content.json</text>
    </svg>`;
  }

  function makePanel() {
    panel = document.createElement('aside');
    panel.className = 'xray-panel';
    panel.setAttribute('aria-label', 'How this page is built');
    panel.innerHTML = `
      <div class="xr-head"><h2>How this page is built</h2><button type="button" class="xr-close" aria-label="Close X-ray">×</button></div>
      <p class="xr-lede">Static files on GitHub Pages: no server, no API keys. Every word comes from <code>content.json</code>, which Shary, my agent system, refreshes and I approve.</p>
      <div class="xr-stack">${['HTML · CSS · JS', 'Three.js r128', 'GSAP', 'content.json', 'kingdom.json', 'fit.json', 'PostHog'].map((s) => `<span>${s}</span>`).join('')}</div>
      <h3>The weekly loop</h3>
      ${loopSvg()}
      <h3>This page, measured now</h3>
      <dl class="xr-facts" id="xrFacts"></dl>
      <h3>What your visit has reported</h3>
      <div id="xrEvents"></div>
      <h3>Recent changes</h3>
      <div id="xrHistory"><p class="xr-muted">Loading…</p></div>
      <p class="xr-foot">The outlines on the page are drawn the way my Polygon-RNN model labelled road scenes for self-driving data: vertex by vertex, then a label. Press <kbd>X</kbd> to close.</p>`;
    document.body.appendChild(panel);
    panel.querySelector('.xr-close').addEventListener('click', () => set(false));
  }

  function set(v) {
    if (!SHN || v === on) return;
    on = v;
    document.documentElement.classList.toggle('xray', on);
    const btn = $('#xrayToggle');
    if (btn) btn.setAttribute('aria-pressed', String(on));
    if (on) {
      if (!layer) {
        layer = document.createElement('div');
        layer.className = 'xray-layer';
        layer.setAttribute('aria-hidden', 'true');
        document.body.appendChild(layer);
        io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.classList.add('draw'); }), { rootMargin: '0px 0px -10% 0px' });
      }
      if (!panel) makePanel();
      build();
      renderFacts();
      renderEvents();
      renderHistory();
      measureFps();
      SHN.A.track('xray_on');
    } else if (layer) {
      layer.innerHTML = '';
    }
  }

  document.addEventListener('shn:ready', (e) => {
    SHN = e.detail;
    if (/[?&]xray=1/.test(location.search)) set(true);
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('#xrayToggle')) { set(!on); return; }
    if (e.target.closest('[data-xray-open]')) set(true);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'x' && e.key !== 'X') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    set(!on);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && on) set(false); });
  let rt = 0;
  const rebuild = () => { if (!on) return; clearTimeout(rt); rt = setTimeout(build, 150); };
  window.addEventListener('resize', rebuild);
  document.addEventListener('shn:layout', rebuild);
})();
