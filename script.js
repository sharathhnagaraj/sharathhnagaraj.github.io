(() => {
  'use strict';

  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const hasTHREE = typeof window.THREE !== 'undefined';
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  const A = window.SiteAnalytics || { init() {}, track() {}, identify() {}, watchSections() {}, watchScrollDepth() {}, ref: () => null };

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = () => window.innerWidth < 900;
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (d) => {
    const dt = new Date(d + 'T00:00:00');
    return isNaN(dt) ? esc(d) : dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  /* ---------------- icons ---------------- */
  const ICONS = {
    arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    download: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    external: '<path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>',
    spark: '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/><path d="M19 17l.7 2.1L22 20l-2.3.9L19 23l-.7-2.1L16 20l2.3-.9z"/>',
    dollar: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    trend: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    users: '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    chart: '<path d="M12 20V10M18 20V4M6 20v-4"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    phone: '<path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.13.84.36 1.65.7 2.42a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.77.34 1.58.57 2.42.7A2 2 0 0122 16.92z"/>',
    linkedin: '<path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
    bolt: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
    cap: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0V4z"/><path d="M17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>',
  };
  const icon = (n, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  /* =========================================================
     RENDER — every section comes from content.json
     ========================================================= */
  const NAV = [
    ['hero', 'Home'], ['method', 'Method'], ['experience', 'Experience'],
    ['projects', 'Work'], ['builds', 'Agents'], ['skills', 'Skills'], ['contact', 'Contact'],
  ];

  /* claim-type badges: every number says what kind of number it is */
  let KINDS = {};
  let DATA = null;
  const badge = (kind, small) => {
    const k = KINDS[kind];
    if (!k) return '';
    return `<button type="button" class="claim claim--${esc(kind)}${small ? ' claim--sm' : ''}" data-kind="${esc(kind)}" aria-label="${esc(k.label)}: ${esc(k.text)}" data-track="claim_opened" data-track-kind="${esc(kind)}"><span class="claim-dot" aria-hidden="true"></span>${esc(k.label)}</button>`;
  };

  const header = (label, title) => `
    <div class="section-header">
      <span class="section-label">${esc(label)}</span>
      <h2 class="section-title">${esc(title)}</h2>
      <div class="section-line"></div>
    </div>`;

  const tags = (list) => `<div class="tech-tags">${(list || []).map((t) => `<span class="tech-tag">${esc(t)}</span>`).join('')}</div>`;

  /* ---------------- keywords first, detail on demand ---------------- */
  // A keyword chip. If it holds a number, it carries that number's label (achieved, scale, projected, target).
  const kw = (k) => {
    const o = typeof k === 'string' ? { t: k } : (k || {});
    const kd = o.kind && KINDS[o.kind];
    return `<span class="kw${kd ? ' kw--' + esc(o.kind) : ''}">${esc(o.t)}${kd ? `<em>${esc(kd.label)}</em>` : ''}</span>`;
  };
  // Tool tags you can tap: Shary shows where each one was used.
  const askTags = (list) => `<div class="tech-tags">${(list || []).map((t) => `<button type="button" class="tech-tag" data-kw="${esc(t)}" data-reticle="Ask Shary">${esc(t)}</button>`).join('')}</div>`;
  const shortPeriod = (p) => {
    const y = String(p || '').match(/\d{4}/g) || [];
    if (!y.length) return esc(p);
    if (/present|now/i.test(p)) return `${y[0]} – now`;
    return y[1] && y[1] !== y[0] ? `${y[0]} – ${y[1].slice(2)}` : y[0];
  };
  const pad2 = (i) => String(i + 1).padStart(2, '0');
  // A drill-in card: the head is a button; the body opens on demand.
  const xHead = (id, inner, label) => `<h3 class="x-h"><button type="button" class="x-head" aria-expanded="false" aria-controls="${id}" data-reticle="${esc(label)}">${inner}<span class="x-plus" aria-hidden="true"></span></button></h3>`;
  const xBody = (id, inner) => `<div class="x-body" id="${id}"><div class="x-inner">${inner}</div></div>`;

  function welcomeName() {
    const p = new URLSearchParams(location.search);
    const hi = (p.get('hi') || '').replace(/[^A-Za-z0-9 &.-]/g, '').trim().slice(0, 30);
    return hi && A.ref() ? hi : '';
  }

  function renderHero(d) {
    const p = d.person;
    const hi = welcomeName();
    const proof = (d.impact || []).map((m, i) => `
      <div class="proof-tile" data-idx="${i}" data-card="${esc(m.title)}">
        <button type="button" class="pt-main" data-readout="${i}" aria-expanded="false" data-reticle="Detail">
          <span class="pt-num"><span class="stat-prefix">${esc(m.prefix)}</span><span class="stat-number" data-target="${Number(m.value) || 0}">${fmtNum(Number(m.value) || 0)}</span><span class="stat-suffix">${esc(m.suffix)}</span></span>
          <span class="pt-label">${esc(m.title)}</span>
        </button>
        ${badge(m.kind, true)}
      </div>`).join('');
    const now = (d.experience && d.experience[0]) || null;
    return `
    <section id="hero" class="section hero-section" data-scene="hero" data-name="Home">
      <div class="hero-content">
        ${hi ? `<div class="welcome-pill">${icon('spark', 14)}<span>Hi ${esc(hi)} team, thanks for opening my CV.</span></div>` : ''}
        <h1 class="hero-name" aria-label="${esc(p.name)}">
          <span class="name-line"><span class="char-wrap">${esc(p.firstLine)}</span></span>
          <span class="name-line"><span class="char-wrap">${esc(p.secondLine)}</span></span>
        </h1>
        <p class="hero-roles">${(p.roles || []).map((r) => `<span>${esc(r)}</span>`).join('')}</p>
        <p class="hero-tagline">${esc(p.headline || p.tagline)}</p>
        ${now ? `<p class="hero-now"><span class="now-pulse" aria-hidden="true"></span><span>Now: ${esc(now.role)}, ${esc(now.company)}</span></p>` : ''}
        <div class="hero-proof" id="impact" role="group" aria-label="Proof: every number is labelled. Tap one for the detail.">${proof}</div>
        <div class="hero-cta">
          <a href="#method" class="btn btn-primary" data-track="cta_clicked" data-track-label="see_method"><span>See the method</span>${icon('arrow')}</a>
          <button type="button" class="btn btn-outline" id="skimOpen" data-track="skim_opened">${icon('clock', 18)}<span>30-second version</span></button>
          <a href="cv.html" class="btn btn-ghost" data-track="cv_opened" data-track-from="hero">${icon('download', 18)}<span>CV</span></a>
        </div>
        <p class="hero-refresh">Kept current by Shary, my AI system of ${esc(String(d.meta.agentCount || '30+'))} agents · ${fmtDate(d.meta.updated)} · <button type="button" class="link-btn" data-xray-open data-track="xray_opened" data-track-from="hero">How it's built</button></p>
      </div>
      <p class="chaos-caption" aria-hidden="true"><span class="hint-dot"></span><span class="chaos-fine">Every process starts like this. Point at the mess.</span><span class="chaos-touch">Every process starts like this.</span></p>
      <div class="scroll-indicator"><div class="mouse"><div class="mouse-wheel"></div></div><span>Scroll to fix it</span></div>
    </section>`;
  }

  /* ---------------- the method: six steps in one panel, told by the particles ---------------- */
  function renderMethod(d) {
    const st = d.story, steps = (d.method && d.method.steps) || [];
    if (!st || !st.chapters.length) return '';
    const n = st.chapters.length;
    const tabs = st.chapters.map((c, i) => {
      const s = steps[c.step] || {};
      return `<button type="button" role="tab" class="mt-tab" id="mt-tab-${i}" aria-selected="${i === 0}" aria-controls="mt-panel-${i}" tabindex="${i ? -1 : 0}" data-go-step="${i}"><b>${pad2(i)}</b><span>${esc(s.key || s.title)}</span><i class="mt-prog" aria-hidden="true"></i></button>`;
    }).join('');
    const proofLine = (kind, where, text) => `<div class="mt-proof">${badge(kind, true)}<p>${esc(text)}</p><em>${esc(where)}</em></div>`;
    const panels = st.chapters.map((c, i) => {
      const s = steps[c.step] || {};
      const big = c.big ? `<div class="chapter-big"><span class="big-num" data-target="${Number(c.big.value) || 0}" data-decimals="${Number(c.big.decimals) || 0}" data-prefix="${esc(c.big.prefix || '')}" data-suffix="${esc(c.big.suffix || '')}">${esc(c.big.prefix || '')}${Number(c.big.value).toFixed(Number(c.big.decimals) || 0)}${esc(c.big.suffix || '')}</span><span class="big-label">${esc(c.big.label)}</span></div>` : '';
      const legend = c.legend ? `<ul class="chapter-legend">${c.legend.map((l) => `<li class="tone-${esc(l.tone)}"><span class="sw" aria-hidden="true"></span><span>${esc(l.label)}</span>${l.value ? `<b>${esc(l.value)}</b>` : ''}</li>`).join('')}</ul>` : '';
      const proof = c.proof ? proofLine(c.kind, c.where, c.proof) + (c.extra ? proofLine(c.extra.kind, c.extra.where, c.extra.text) : '') : '';
      const coda = i === n - 1 && d.method.quote ? `<blockquote class="chapter-quote">“${esc(d.method.quote)}”</blockquote>` : '';
      return `
          <div role="tabpanel" class="mt-panel${i ? '' : ' is-on'}" id="mt-panel-${i}" aria-labelledby="mt-tab-${i}" data-step="${i}" data-scene="${esc(c.scene)}"${i ? ' inert aria-hidden="true"' : ''}>
            <h3 class="chapter-title">${esc(s.title)}</h3>
            <p class="chapter-text">${esc(s.text)}</p>
            ${big}${legend}${proof}${coda}
            <p class="chapter-visual">${icon('spark', 14)}<span>${esc(c.visual)}</span></p>
          </div>`;
    }).join('');
    const beliefs = ((d.method && d.method.beliefs) || []).map((b) => `<span class="belief">${esc(b)}</span>`).join('');
    return `
    <section id="method" class="section method-section" data-scene="${esc(st.chapters[0].scene)}" data-name="Method">
      <div class="container">
        <div class="method-card chapter-card" data-card="method">
          <span class="section-label">${esc(st.label)}</span>
          <h2 class="mt-title">Mess to machine, in ${n} steps</h2>
          <div class="mt-tabs" role="tablist" aria-label="The method, step by step">${tabs}</div>
          <div class="mt-panels">${panels}
          </div>
          <div class="beliefs">${beliefs}</div>
        </div>
      </div>
    </section>`;
  }

  function renderSkim(d) {
    const p = d.person;
    return `
      <div class="skim-head"><h2>${esc(p.name)}</h2><button type="button" class="skim-close" data-skim-close aria-label="Close">×</button></div>
      <p class="skim-roles">${p.roles.map(esc).join(' · ')}</p>
      <p class="skim-tag">${esc(p.tagline)}</p>
      <h3>Proof</h3>
      <ul class="skim-proof">${d.impact.map((m) => `<li><b>${esc(m.prefix)}${fmtNum(m.value)}${esc(m.suffix)}</b> ${esc(m.title)} ${badge(m.kind, true)}${KINDS[m.kind] && KINDS[m.kind].label.toLowerCase() === String(m.note).toLowerCase() ? '' : `<span>${esc(m.note)}</span>`}</li>`).join('')}</ul>
      <h3>Experience</h3>
      <ul class="skim-list">${d.experience.map((x) => `<li><b>${esc(x.company)}</b><span>${esc(x.role)}</span><em>${esc(x.period)}</em></li>`).join('')}</ul>
      <h3>Education</h3>
      <ul class="skim-list">${d.education.map((e) => `<li><b>${esc(e.degree)}</b><span>${esc(e.school)}</span><em>${esc(e.period)}</em></li>`).join('')}</ul>
      <h3>Builds</h3>
      <ul class="skim-list">${d.builds.map((b) => `<li><b>${esc(b.name)}</b><span>${esc(b.kind)}</span><em>${esc(b.status)}</em></li>`).join('')}</ul>
      <div class="skim-cta">
        <a href="cv.html" class="btn btn-primary" data-track="cv_opened" data-track-from="skim">${icon('download', 18)}<span>Get my CV</span></a>
        <a href="mailto:${esc(p.email)}" class="btn btn-outline" data-track="contact_clicked" data-track-channel="email_skim">${icon('mail', 18)}<span>Email me</span></a>
      </div>`;
  }

  function renderExperience(d) {
    return `
    <section id="experience" class="section brief" data-scene="experience" data-name="Experience">
      <div class="container">
        ${header('Career', 'Where I have worked')}
        <div class="xp-list">
          ${d.experience.map((x, i) => `
          <article class="xp-row glass-card x-card" data-idx="${i}" data-card="${esc(x.company)}">
            ${xHead(`xp-${i}`, `<span class="xp-when">${shortPeriod(x.period)}</span><span class="x-main"><span class="x-title">${esc(x.company)}</span><span class="x-sub">${esc(x.role)}</span></span>`, 'Open: ' + x.company)}
            <div class="kws">${(x.keys || (x.tags || []).slice(0, 4)).map(kw).join('')}</div>
            ${xBody(`xp-${i}`, `<p class="x-sum">${esc(x.summary)} <span class="xp-loc">${icon('pin', 12)}${esc(x.location)}</span></p><ul class="achievements-list">${x.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>${askTags(x.tags)}`)}
          </article>`).join('')}
        </div>
        <p class="x-hint">Tap a role to open it. Tap a tool and Shary shows where it was used.</p>
      </div>
    </section>`;
  }

  function renderProjects(d) {
    return `
    <section id="projects" class="section brief" data-scene="projects" data-name="Work">
      <div class="container">
        ${header('Selected work', 'Problems I have solved')}
        <div class="projects-grid brief-grid">
          ${d.projects.map((p, i) => `
          <article class="project-card glass-card x-card" data-idx="${i}" data-card="${esc(p.title)}">
            ${xHead(`pj-${i}`, `<span class="xp-when">${pad2(i)}</span><span class="x-main"><span class="x-kicker">${esc(p.kicker)}</span><span class="x-title">${esc(p.title)}</span></span>`, 'Open: case study')}
            ${p.key ? `<p class="pj-key"><b>${esc(p.key.value)}</b><span>${esc(p.key.label)}</span>${p.key.kind ? badge(p.key.kind, true) : ''}</p>` : ''}
            ${xBody(`pj-${i}`, `<dl class="case">
              <div><dt>Problem</dt><dd>${esc(p.problem)}</dd></div>
              <div><dt>Approach</dt><dd>${esc(p.approach)}</dd></div>
              <div class="case-result"><dt>${icon('bolt', 14)} Result</dt><dd>${esc(p.result)}</dd></div>
            </dl>${askTags(p.tags)}`)}
          </article>`).join('')}
        </div>
      </div>
    </section>`;
  }

  function renderBuilds(d) {
    return `
    <section id="builds" class="section brief" data-scene="builds" data-name="Agents">
      <div class="container">
        ${header('Side builds', 'The agents behind this page')}
        <div id="agentsHost" class="agents-host"></div>
        <div class="builds-grid brief-grid">
          ${d.builds.map((b, i) => `
          <article class="build-card glass-card x-card" data-idx="${i}" data-card="${esc(b.name)}">
            ${xHead(`bd-${i}`, `<span class="x-main"><span class="build-status"><span class="status-dot"></span>${esc(b.status)}</span><span class="x-title">${esc(b.name)}</span><span class="x-sub">${esc(b.kind)}</span></span>`, 'Open: ' + b.name)}
            ${xBody(`bd-${i}`, `<p class="build-text">${esc(b.text)}</p>${askTags(b.tags)}`)}
          </article>`).join('')}
        </div>
      </div>
    </section>`;
  }

  function renderSkills(d) {
    return `
    <section id="skills" class="section brief" data-scene="skills" data-name="Skills">
      <div class="container">
        ${header('Toolkit', 'Skills & technologies')}
        <div class="skills-layout">
          <div class="skills-sphere-wrap" id="sphereWrap">
            <div class="skills-sphere" id="skillsSphere"></div>
            <p class="sphere-hint">Drag to spin</p>
          </div>
          <div class="skills-rows">
            ${d.skills.groups.map((g) => `
            <div class="skill-row" data-card="${esc(g.title)}">
              <h3 class="skill-cat-title">${icon(g.icon, 18)}${esc(g.title)}</h3>
              <div class="chips">${g.items.map((it) => `<button type="button" class="chip" data-kw="${esc(it)}" data-reticle="Ask Shary">${esc(it)}</button>`).join('')}</div>
            </div>`).join('')}
            <p class="x-hint">Tap any skill: Shary shows the evidence, or tells you it's missing.</p>
          </div>
        </div>
      </div>
    </section>`;
  }

  function renderEducation(d) {
    return `
    <section id="education" class="section brief" data-scene="education" data-name="Education">
      <div class="container">
        ${header('Education & leadership', 'Where I learned')}
        <div class="edu-brief">
          ${d.education.map((e, i) => `
          <div class="edu-card glass-card" data-card="${esc(e.school)}" data-idx="${i}">
            <span class="edu-icon">${icon('cap', 22)}</span>
            <div><h3>${esc(e.degree)}</h3><p class="edu-institution">${esc(e.school)} · ${shortPeriod(e.period)}</p><p class="edu-note">${esc(e.note)}</p></div>
          </div>`).join('')}
          ${d.leadership.map((l, i) => `
          <div class="lead-item glass-card" data-idx="${i}" data-card="${esc(l.title)}" title="${esc(l.text)}">
            <span class="lead-icon">${icon('trophy', 18)}</span>
            <div><h3>${esc(l.title)}</h3><p>${esc(l.key || l.text)}</p></div>
          </div>`).join('')}
        </div>
      </div>
    </section>`;
  }

  function renderContact(d) {
    const p = d.person;
    return `
    <section id="contact" class="section brief" data-scene="contact" data-name="Contact">
      <div class="container">
        ${header('Get in touch', "Let's connect")}
        <div class="contact-content">
          <p class="contact-tagline">${esc(d.contact.tagline)}</p>
          <div class="contact-cards">
            <a href="mailto:${esc(p.email)}" class="contact-card glass-card" data-track="contact_clicked" data-track-channel="email" data-card="email">
              ${icon('mail', 26)}<span class="contact-label">Email</span><span class="contact-value">${esc(p.email)}</span>
            </a>
            <a href="${esc(p.linkedin)}" target="_blank" rel="noopener noreferrer" class="contact-card glass-card" data-track="contact_clicked" data-track-channel="linkedin" data-card="linkedin">
              ${icon('linkedin', 26)}<span class="contact-label">LinkedIn</span><span class="contact-value">${esc(p.name)}</span>
            </a>
            <a href="cv.html" class="contact-card glass-card" data-track="cv_opened" data-track-from="contact" data-card="cv">
              ${icon('download', 26)}<span class="contact-label">CV</span><span class="contact-value">View &amp; download</span>
            </a>
            <button type="button" class="contact-card glass-card" id="noteToggle" aria-expanded="false" aria-controls="noteWrap" data-card="note">
              ${icon('send', 26)}<span class="contact-label">Note</span><span class="contact-value">Leave me a note</span>
            </button>
          </div>

          <div class="x-body note-wrap" id="noteWrap"><div class="x-inner">
          <form class="note-card glass-card" id="noteForm" novalidate>
            <div class="note-head">
              <h3>Leave a note</h3>
              <p>Hiring, collaborating or just curious? Tell me who you are and I'll get back to you.</p>
            </div>
            <div class="note-grid">
              <label><span>Name</span><input name="name" autocomplete="name" maxlength="80" required></label>
              <label><span>Work email</span><input name="email" type="email" autocomplete="email" maxlength="120" required></label>
              <label><span>Company</span><input name="company" autocomplete="organization" maxlength="80"></label>
              <label><span>What's it about?</span>
                <select name="intent"><option>Hiring</option><option>Collaboration</option><option>Just saying hi</option></select>
              </label>
              <label class="full"><span>Message</span><textarea name="message" rows="4" maxlength="1500"></textarea></label>
            </div>
            <div class="note-actions">
              <button type="submit" class="btn btn-primary">${icon('send', 18)}<span>Send note</span></button>
              <p class="note-status" role="status" aria-live="polite"></p>
            </div>
            <p class="note-privacy">I'll only use these details to reply to you.</p>
          </form>
          </div></div>

          <p class="contact-visit"><button type="button" class="link-btn" data-visit-open>See your visit to this page as a process map</button></p>
        </div>
      </div>
    </section>`;
  }

  function renderFooter(d) {
    return `
    <div class="container">
      <span class="footer-logo">SHN<span class="logo-dot"></span></span>
      <p>© ${new Date().getFullYear()} ${esc(d.person.name)} · Updated ${fmtDate(d.meta.updated)}</p>
      <p class="footer-privacy">Privacy-friendly analytics show me which parts are useful. No ads, no data selling. <button type="button" class="link-btn" data-xray-open data-track="xray_opened" data-track-from="footer">See exactly what is tracked</button></p>
    </div>`;
  }

  function render(d) {
    KINDS = d.claimKinds || {};
    document.title = d.meta.title || document.title;
    $('#navLinks').innerHTML = NAV.map(([id, label], i) =>
      `<a href="#${id}" class="nav-link${i ? '' : ' active'}" data-track="nav_clicked" data-track-target="${id}">${label}</a>`).join('');
    $('#app').innerHTML = [
      renderHero(d), renderMethod(d), renderExperience(d), renderProjects(d),
      renderBuilds(d), renderSkills(d), renderEducation(d), '<div id="fitHost"></div>', renderContact(d),
    ].join('');
    $('#railHost').innerHTML = '';
    $('#skimBody').innerHTML = renderSkim(d);
    $('#footer').innerHTML = renderFooter(d);
  }

  /* claim badges open a small definition card (KPI-card style) */
  function initClaims() {
    let tip = null;
    const close = () => {
      if (!tip) return;
      if (tip._btn && tip._btn.hasAttribute('aria-expanded')) tip._btn.setAttribute('aria-expanded', 'false');
      tip.remove(); tip = null;
    };
    const place = (b, w) => {
      const r = b.getBoundingClientRect();
      tip.style.width = w + 'px';
      tip.style.left = clamp(r.left + r.width / 2 - w / 2, 12, innerWidth - w - 12) + 'px';
      tip.style.top = (r.bottom + window.scrollY + 8) + 'px';
    };
    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('.claim, [data-readout]');
      if (!b) { if (tip && !e.target.closest('.claim-tip')) close(); return; }
      e.stopPropagation();
      const was = tip && tip._btn === b;
      close();
      if (was) return;
      // a proof number: what it is, where it comes from
      if (b.hasAttribute('data-readout')) {
        const m = DATA && DATA.impact && DATA.impact[Number(b.dataset.readout)];
        if (!m) return;
        const k = KINDS[m.kind] || { label: m.kind };
        tip = document.createElement('div');
        tip.className = `claim-tip readout-tip claim-tip--${m.kind}`;
        tip.setAttribute('role', 'tooltip');
        tip._btn = b;
        tip.innerHTML = `<b>${esc(m.prefix)}${fmtNum(Number(m.value) || 0)}${esc(m.suffix)} ${esc(m.title)}</b><span>${esc(m.text)}</span><em>${esc(k.label)}${String(m.note).toLowerCase() === String(k.label).toLowerCase() ? '' : ' · ' + esc(m.note)}</em>`;
        document.body.appendChild(tip);
        b.setAttribute('aria-expanded', 'true');
        place(b, Math.min(300, innerWidth - 24));
        A.track('proof_opened', { card: m.title });
        return;
      }
      const k = KINDS[b.dataset.kind];
      if (!k) return;
      tip = document.createElement('div');
      tip.className = `claim-tip claim-tip--${b.dataset.kind}`;
      tip.setAttribute('role', 'tooltip');
      tip._btn = b;
      tip.innerHTML = `<b>${esc(k.label)}</b><span>${esc(k.text)}</span><em>Every number on this page carries one of these labels.</em>`;
      document.body.appendChild(tip);
      place(b, Math.min(260, innerWidth - 24));
    }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    window.addEventListener('resize', close);
  }

  /* =========================================================
     DRILL-IN: the page shows keywords; every card opens for the detail
     ========================================================= */
  const layoutSoon = () => { clearTimeout(layoutSoon.t); layoutSoon.t = setTimeout(() => document.dispatchEvent(new CustomEvent('shn:layout')), 460); };
  function setCard(card, open) {
    const btn = card && $('.x-head', card);
    if (!btn) return false;
    const v = open == null ? btn.getAttribute('aria-expanded') !== 'true' : !!open;
    btn.setAttribute('aria-expanded', String(v));
    card.classList.toggle('is-open', v);
    return v;
  }
  function initDrill() {
    const toggle = $('#detailToggle');
    const setAll = (v) => {
      $$('.x-card').forEach((c) => setCard(c, v));
      if (toggle) toggle.setAttribute('aria-pressed', String(v));
      document.documentElement.classList.toggle('detail-on', v);
      layoutSoon();
    };
    document.addEventListener('click', (e) => {
      const t = e.target;
      if (!t.closest) return;
      const head = t.closest('.x-head');
      // a closed card opens from anywhere on it; an open one closes from its head
      const card = head ? head.closest('.x-card') : t.closest('.x-card:not(.is-open)');
      if (card && (head || !t.closest('a, button, input, textarea, select, .claim'))) {
        const v = setCard(card, head ? null : true);
        if (v) A.track('card_opened', { card: card.dataset.card, section: (card.closest('section') || {}).id });
        layoutSoon();
        return;
      }
      const nt = t.closest('#noteToggle');
      if (nt) {
        const w = $('#noteWrap'), v = nt.getAttribute('aria-expanded') !== 'true';
        nt.setAttribute('aria-expanded', String(v));
        w.classList.toggle('is-open', v);
        if (v) {
          A.track('note_opened');
          setTimeout(() => { const f = $('#noteForm input'); if (f) f.focus({ preventScroll: true }); w.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' }); }, 380);
        }
        layoutSoon();
        return;
      }
      if (t.closest('[data-visit-open]')) { const b = $('.visit-bar'); if (b) b.click(); }
    });
    if (toggle) toggle.addEventListener('click', () => { const v = toggle.getAttribute('aria-pressed') !== 'true'; setAll(v); A.track('detail_toggled', { on: v }); });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'd' && e.key !== 'D') return;
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]'))) return;
      if (toggle) toggle.click();
    });
    return setAll;
  }

  // Take the visitor to something and open whatever hides it (a card or a method step).
  let methodCtl = null;
  function reveal(sel, instant) {
    const el = typeof sel === 'string' ? document.querySelector(sel) : sel;
    if (!el) return false;
    const card = el.closest('.x-card');
    if (card) { setCard(card, true); layoutSoon(); }
    const step = el.closest('#method [data-step]');
    if (step && methodCtl) methodCtl.go(Number(step.dataset.step), 'reveal');
    const target = card || (step ? $('#method .method-card') : el);
    const top = target.getBoundingClientRect().top + window.scrollY - (isSmall() ? 90 : 110);
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion || instant ? 'auto' : 'smooth' });
    return true;
  }

  /* the method: six steps in one panel. Plays once on its own, then it's yours. */
  function initMethod(scene3d) {
    const sec = $('#method');
    if (!sec) return null;
    const tabs = $$('.mt-tab', sec), panels = $$('.mt-panel', sec), card = $('.method-card', sec);
    const n = tabs.length, DWELL = 5200;
    let cur = 0, active = false, inView = false, paused = false, auto = !reduceMotion, timer = 0;
    const tones = (scene) => {
      const c = scene3d && scene3d.colors(scene);
      if (c) c.forEach((v, i) => sec.style.setProperty('--tone-' + 'abc'[i], v));
    };
    function restart() {
      clearTimeout(timer);
      sec.classList.remove('is-playing');
      if (!auto || !inView || paused) return;
      void sec.offsetWidth;
      sec.classList.add('is-playing');
      timer = setTimeout(() => { if (cur >= n - 1) { auto = false; sec.classList.remove('is-playing', 'is-auto'); return; } go(cur + 1, 'auto'); }, DWELL);
    }
    function go(i, by) {
      i = clamp(i, 0, n - 1);
      const changed = i !== cur;
      cur = i;
      tabs.forEach((t, k) => { const on = k === i; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; t.classList.toggle('is-done', k < i); });
      panels.forEach((p, k) => {
        const on = k === i;
        p.classList.toggle('is-on', on);
        if (on) { p.removeAttribute('inert'); p.removeAttribute('aria-hidden'); } else { p.setAttribute('inert', ''); p.setAttribute('aria-hidden', 'true'); }
      });
      const scene = panels[i].dataset.scene;
      sec.dataset.scene = scene;
      tones(scene);
      if (active && scene3d) scene3d.setScene(scene);
      const big = $('.big-num', panels[i]);
      if (big && changed) countUp(big);
      if (by !== 'auto' && by !== 'init') {
        auto = false;
        sec.classList.remove('is-auto');
        if (changed) A.track('method_step', { step: i + 1, by });
      }
      restart();
      document.dispatchEvent(new CustomEvent('shn:step', { detail: { index: i, name: tabs[i].textContent.replace(/^\d+/, '').trim(), by } }));
    }
    tabs.forEach((t) => t.addEventListener('click', () => go(Number(t.dataset.goStep), 'click')));
    $('.mt-tabs', sec).addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      let to = null;
      if (k) to = clamp(cur + k, 0, n - 1);
      if (e.key === 'Home') to = 0;
      if (e.key === 'End') to = n - 1;
      if (to == null) return;
      e.preventDefault();
      go(to, 'key');
      tabs[to].focus();
    });
    if (auto) sec.classList.add('is-auto');
    card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { paused = true; restart(); } });
    card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { paused = false; restart(); } });
    new IntersectionObserver(([en]) => { inView = en.isIntersecting; restart(); }, { threshold: 0.45 }).observe(card);
    document.addEventListener('shn:section', (e) => { active = e.detail.id === 'method'; });
    go(0, 'init');
    return { go, current: () => cur };
  }

  /* 30-second version */
  function initSkim() {
    const dlg = $('#skim');
    if (!dlg || !dlg.showModal) return;
    document.addEventListener('click', (e) => {
      if (e.target.closest('#skimOpen')) { dlg.showModal(); return; }
      if (e.target.closest('[data-skim-close]') || e.target === dlg) dlg.close();
    });
  }

  /* ---------------- shared input state ---------------- */
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, active: false };
  window.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.nx = (e.clientX / innerWidth) * 2 - 1;
    mouse.ny = -((e.clientY / innerHeight) * 2 - 1);
    mouse.active = true;
  }, { passive: true });
  window.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') mouse.active = false; });
  document.documentElement.addEventListener('mouseleave', () => { mouse.active = false; });

  const scroll = { y: window.scrollY, vel: 0, smoothVel: 0, progress: 0 };

  /* ---------------- single animation loop ---------------- */
  const tickers = [];
  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min((now - lastT) / 1000, 0.05);
    lastT = now;
    const sy = window.scrollY;
    scroll.vel = dt > 0 ? (sy - scroll.y) / dt : 0;
    scroll.y = sy;
    scroll.smoothVel = lerp(scroll.smoothVel, scroll.vel, 0.12);
    const max = document.documentElement.scrollHeight - innerHeight;
    scroll.progress = max > 0 ? sy / max : 0;
    for (const fn of tickers) fn(dt, now / 1000);
    requestAnimationFrame(frame);
  }

  /* ---------------- text splitting ---------------- */
  function splitChars(el) {
    const text = el.textContent.trim();
    el.textContent = '';
    el.classList.add('split');
    const chars = [];
    text.split(' ').forEach((w, wi, arr) => {
      const word = document.createElement('span');
      word.className = 'word';
      word.setAttribute('aria-hidden', 'true');
      for (const c of w) {
        const s = document.createElement('span');
        s.className = 'char';
        s.textContent = c;
        word.appendChild(s);
        chars.push(s);
      }
      el.appendChild(word);
      if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return chars;
  }

  /* =========================================================
     3D SCENE — morphing particle object + stars + floating geometry
     ========================================================= */
  function createScene() {
    const canvas = $('#three-canvas');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (err) {
      canvas.remove();
      return null;
    }
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(DPR);
    renderer.setSize(innerWidth, innerHeight);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
    camera.position.set(0, 0, 9);

    const COUNT = isSmall() ? 5500 : 11000;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

    /* ----- shape generators (each returns COUNT xyz targets) ----- */
    function makeSphere(r) {
      const a = new Float32Array(COUNT * 3);
      for (let i = 0; i < COUNT; i++) {
        const y = 1 - (i / (COUNT - 1)) * 2;
        const rad = Math.sqrt(1 - y * y);
        const th = GOLDEN * i;
        const rr = i % 8 === 0 ? r * Math.cbrt(Math.random()) * 0.9 : r * (1 + gauss() * 0.02);
        a[i * 3] = Math.cos(th) * rad * rr;
        a[i * 3 + 1] = y * rr;
        a[i * 3 + 2] = Math.sin(th) * rad * rr;
      }
      return a;
    }

    function makeHelix() {
      const a = new Float32Array(COUNT * 3);
      const H = 6.6, R = 1.3, turns = 2.4, rungs = 30;
      for (let i = 0; i < COUNT; i++) {
        let x, y, z;
        const k = Math.random();
        if (k < 0.72) {
          const t = Math.random();
          const ang = t * turns * Math.PI * 2 + (k < 0.36 ? 0 : Math.PI);
          x = Math.cos(ang) * R + gauss() * 0.08;
          z = Math.sin(ang) * R + gauss() * 0.08;
          y = (t - 0.5) * H + gauss() * 0.08;
        } else {
          const t = (Math.floor(Math.random() * rungs) + 0.5) / rungs;
          const ang = t * turns * Math.PI * 2;
          const u = Math.random() * 2 - 1;
          x = Math.cos(ang) * R * u;
          z = Math.sin(ang) * R * u;
          y = (t - 0.5) * H + gauss() * 0.03;
        }
        a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z;
      }
      return a;
    }

    function makeKnot() {
      const a = new Float32Array(COUNT * 3);
      const p = 2, q = 3, R = 1.75, r = 0.75, tube = 0.3;
      for (let i = 0; i < COUNT; i++) {
        const t = Math.random() * Math.PI * 2;
        const cr = R + r * Math.cos(q * t);
        const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
        const rr = tube * (0.75 + Math.random() * 0.25);
        a[i * 3] = cr * Math.cos(p * t) + s * Math.cos(th) * rr;
        a[i * 3 + 1] = cr * Math.sin(p * t) + u * rr;
        a[i * 3 + 2] = r * Math.sin(q * t) * 1.3 + s * Math.sin(th) * rr;
      }
      return a;
    }

    function makeTorus() {
      const a = new Float32Array(COUNT * 3);
      const R = 2.1, r = 0.7;
      for (let i = 0; i < COUNT; i++) {
        const u = Math.random() * Math.PI * 2, v = Math.random() * Math.PI * 2;
        const rr = r * (1 + gauss() * 0.04);
        a[i * 3] = (R + rr * Math.cos(v)) * Math.cos(u);
        a[i * 3 + 1] = rr * Math.sin(v);
        a[i * 3 + 2] = (R + rr * Math.cos(v)) * Math.sin(u);
      }
      return a;
    }

    function makeLattice() {
      const a = new Float32Array(COUNT * 3);
      const n = 5, size = 3.6, step = size / (n - 1), h = size / 2;
      for (let i = 0; i < COUNT; i++) {
        const g1 = Math.floor(Math.random() * n) * step - h;
        const g2 = Math.floor(Math.random() * n) * step - h;
        let x, y, z;
        if (Math.random() < 0.2) {
          const g3 = Math.floor(Math.random() * n) * step - h;
          x = g1 + gauss() * 0.05; y = g2 + gauss() * 0.05; z = g3 + gauss() * 0.05;
        } else {
          const t = Math.random() * size - h, axis = Math.floor(Math.random() * 3);
          if (axis === 0) { x = t; y = g1; z = g2; } else if (axis === 1) { x = g1; y = t; z = g2; } else { x = g1; y = g2; z = t; }
        }
        a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z;
      }
      return a;
    }

    function makeWave() {
      const a = new Float32Array(COUNT * 3);
      const cols = Math.round(Math.sqrt(COUNT * 1.7));
      const rows = Math.ceil(COUNT / cols);
      for (let i = 0; i < COUNT; i++) {
        const c = i % cols, r = Math.floor(i / cols);
        a[i * 3] = (c / (cols - 1) - 0.5) * 11;
        a[i * 3 + 1] = 0;
        a[i * 3 + 2] = (r / (rows - 1) - 0.5) * 6.5;
      }
      return a;
    }

    function makeBars() {
      const a = new Float32Array(COUNT * 3);
      const g = 5, w = 0.5, gap = 0.92, base = -1.9;
      const bars = [];
      for (let i = 0; i < g; i++) {
        for (let j = 0; j < g; j++) {
          const h = 0.5 + ((i + j) / (2 * (g - 1))) * 3.2 + Math.sin(i * 1.7 + j * 2.3) * 0.35;
          bars.push({ x: (i - (g - 1) / 2) * gap - w / 2, z: (j - (g - 1) / 2) * gap - w / 2, h: Math.max(0.35, h) });
        }
      }
      const weights = bars.map((b) => 4 * w * b.h + w * w);
      const total = weights.reduce((s, v) => s + v, 0);
      for (let n = 0; n < COUNT; n++) {
        let pick = Math.random() * total, b = bars[bars.length - 1];
        for (let k = 0; k < bars.length; k++) { pick -= weights[k]; if (pick <= 0) { b = bars[k]; break; } }
        let x, y, z;
        if (Math.random() < 0.35) {
          const e = Math.floor(Math.random() * 8), t = Math.random();
          if (e < 4) { x = b.x + (e & 1) * w; z = b.z + ((e >> 1) & 1) * w; y = t * b.h; }
          else {
            y = b.h;
            const s = e - 4;
            if (s < 2) { x = b.x + t * w; z = b.z + s * w; } else { x = b.x + (s - 2) * w; z = b.z + t * w; }
          }
        } else {
          const side = Math.random() * (4 * b.h + w);
          if (side < 4 * b.h) {
            const f = Math.floor(side / b.h), t = Math.random();
            y = Math.random() * b.h;
            if (f === 0) { x = b.x + t * w; z = b.z; }
            else if (f === 1) { x = b.x + t * w; z = b.z + w; }
            else if (f === 2) { x = b.x; z = b.z + t * w; }
            else { x = b.x + w; z = b.z + t * w; }
          } else { x = b.x + Math.random() * w; z = b.z + Math.random() * w; y = b.h; }
        }
        a[n * 3] = x; a[n * 3 + 1] = y + base; a[n * 3 + 2] = z;
      }
      return a;
    }

    function makeGalaxy() {
      const a = new Float32Array(COUNT * 3);
      const branches = 4, radius = 4.3, spin = 1.15;
      const sgn = () => (Math.random() < 0.5 ? 1 : -1);
      for (let i = 0; i < COUNT; i++) {
        if (i % 12 === 0) {
          a[i * 3] = gauss() * 0.6; a[i * 3 + 1] = gauss() * 0.35; a[i * 3 + 2] = gauss() * 0.6;
          continue;
        }
        const r = Math.pow(Math.random(), 1.3) * radius + 0.2;
        const ang = ((i % branches) / branches) * Math.PI * 2 + r * spin;
        const spread = r * 0.25;
        a[i * 3] = Math.cos(ang) * r + Math.pow(Math.random(), 2.4) * sgn() * spread;
        a[i * 3 + 1] = Math.pow(Math.random(), 2.4) * sgn() * 0.35;
        a[i * 3 + 2] = Math.sin(ang) * r + Math.pow(Math.random(), 2.4) * sgn() * spread;
      }
      return a;
    }

    /* ----- shared per-particle randoms (so every shape is deterministic per particle) ----- */
    const R1 = new Float32Array(COUNT), R2 = new Float32Array(COUNT), R3 = new Float32Array(COUNT), R4 = new Float32Array(COUNT);
    const G1 = new Float32Array(COUNT), G2 = new Float32Array(COUNT), G3 = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      R1[i] = Math.random(); R2[i] = Math.random(); R3[i] = Math.random(); R4[i] = Math.random();
      G1[i] = gauss(); G2[i] = gauss(); G3[i] = gauss();
    }
    const TAU = Math.PI * 2;
    const smooth = (x) => x * x * (3 - 2 * x);
    const groups = {};   // shape -> Float32Array of colour groups (0 gradient, 1 highlight, 2 muted, 3 accent)

    /* chaos: clumps and strays, like cases piling up in a broken process */
    function makeChaos() {
      const a = new Float32Array(COUNT * 3);
      const centers = [];
      for (let c = 0; c < 9; c++) centers.push([rnd(-2.8, 2.8), rnd(-2, 2), rnd(-1.6, 1.6)]);
      for (let i = 0; i < COUNT; i++) {
        if (R1[i] < 0.55) {
          const c = centers[i % centers.length], sp = 0.25 + R4[i] * 0.4;
          a[i * 3] = c[0] + G1[i] * sp; a[i * 3 + 1] = c[1] + G2[i] * sp; a[i * 3 + 2] = c[2] + G3[i] * sp;
        } else {
          a[i * 3] = (R2[i] - 0.5) * 7.2; a[i * 3 + 1] = (R3[i] - 0.5) * 5.4; a[i * 3 + 2] = (R4[i] - 0.5) * 4.2;
        }
      }
      return a;
    }

    /* spaghetti diagram: tangled closed loops, cases wandering */
    const LOOPS = [];
    for (let k = 0; k < 7; k++) {
      const n = () => 1 + Math.floor(Math.random() * 3);
      LOOPS.push([n(), rnd(0, TAU), n(), rnd(0, TAU), n(), rnd(0, TAU), n(), rnd(0, TAU), n(), rnd(0, TAU), rnd(1.4, 2.1), rnd(1.1, 1.6)]);
    }
    function spaghettiAt(i, s, out) {
      const L = LOOPS[i % LOOPS.length], th = s * TAU;
      out[0] = L[10] * Math.sin(L[0] * th + L[1]) + 0.75 * Math.sin(L[2] * th + L[3]) + G1[i] * 0.045;
      out[1] = L[11] * Math.sin(L[4] * th + L[5]) + 0.55 * Math.cos(L[6] * th + L[7]) + G2[i] * 0.045;
      out[2] = 1.1 * Math.sin(L[8] * th + L[9]) + G3[i] * 0.045;
    }

    /* waffle: 1,000 cells, the first 327 lit (32.7% straight-through) */
    function makeWaffle() {
      const a = new Float32Array(COUNT * 3), g = new Float32Array(COUNT);
      const COLS = 40, ROWS = 25, P = 0.13, CELL = 0.08;
      for (let i = 0; i < COUNT; i++) {
        const c = i % 1000, col = Math.floor(c / ROWS), row = c % ROWS;
        a[i * 3] = (col - (COLS - 1) / 2) * P + (R2[i] - 0.5) * CELL;
        a[i * 3 + 1] = (row - (ROWS - 1) / 2) * P + (R3[i] - 0.5) * CELL;
        a[i * 3 + 2] = G1[i] * 0.02;
        g[i] = c < 327 ? 1 : 2;
      }
      groups.waffle = g;
      return a;
    }

    /* fishbone: bones sized by share of complaints (45% / 30% / rest) */
    function makeFishbone() {
      const a = new Float32Array(COUNT * 3), g = new Float32Array(COUNT);
      const segs = [];
      const bone = (xs, up, len, share, grp) => {
        const x1 = xs - len * 0.55, y1 = (up ? 1 : -1) * len * 0.85;
        segs.push({ x0: xs, y0: 0, x1, y1, w: share * 0.8, th: 0.025 + share * 0.11, g: grp });
        if (share > 0.2) [0.35, 0.6, 0.85].forEach((t) => {
          const bx = xs + (x1 - xs) * t, by = y1 * t;
          segs.push({ x0: bx, y0: by, x1: bx - 0.55, y1: by, w: share * 0.06, th: 0.02, g: grp });
        });
      };
      segs.push({ x0: -2.9, y0: 0, x1: 2.1, y1: 0, w: 0.12, th: 0.035, g: 0 });
      bone(1.3, true, 2.5, 0.45, 1);      // delivery delays 45%
      bone(0.6, false, 2.15, 0.30, 3);    // support issues 30%
      bone(-0.3, true, 1.35, 0.0625, 2);
      bone(-1.7, true, 1.15, 0.0625, 2);
      bone(-1.0, false, 1.25, 0.0625, 2);
      bone(-2.3, false, 1.0, 0.0625, 2);
      const head = 0.07;
      const total = segs.reduce((s2, sg) => s2 + sg.w, 0) + head;
      for (let i = 0; i < COUNT; i++) {
        let pick = R1[i] * total, x, y, z = G3[i] * 0.06, grp = 0;
        if (pick < head) {           // the head: the problem being fixed
          const u = R2[i], hw = (1 - u) * 0.75 * (R3[i] * 2 - 1);
          x = 2.1 + u * 0.95; y = hw; grp = 0;
        } else {
          pick -= head;
          let sg = segs[segs.length - 1];
          for (const s2 of segs) { pick -= s2.w; if (pick <= 0) { sg = s2; break; } }
          const t = R2[i];
          x = sg.x0 + (sg.x1 - sg.x0) * t + G1[i] * sg.th;
          y = sg.y0 + (sg.y1 - sg.y0) * t + G2[i] * sg.th;
          grp = sg.g;
        }
        a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z; g[i] = grp;
      }
      groups.fishbone = g;
      return a;
    }

    /* three options as three lanes: the status quo queues and wobbles */
    const LANE = [
      { y: 1.3, sp: 0.035, wob: 0.3, r: 0.2, g: 2 },
      { y: 0, sp: 0.075, wob: 0.1, r: 0.12, g: 3 },
      { y: -1.3, sp: 0.14, wob: 0, r: 0.07, g: 1 },
    ];
    function lanesAt(i, t, out) {
      const L = LANE[i % 3];
      let u = (R1[i] + t * L.sp * (0.85 + R2[i] * 0.3)) % 1;
      if (L.wob > 0.2) u = (u + 0.05 * Math.sin(u * TAU * 4)) % 1;   // queues bunch up
      const x = -3 + 6 * u;
      out[0] = x;
      out[1] = L.y + L.wob * Math.sin(x * 2.1 + t * 0.8 + R3[i]) + G1[i] * L.r;
      out[2] = G2[i] * L.r;
    }
    const groupLanes = () => { const g = new Float32Array(COUNT); for (let i = 0; i < COUNT; i++) g[i] = LANE[i % 3].g; groups.lanes = g; };

    /* decision tree: every case routed down its branch by a rule */
    const TX = [-3, -1.1, 0.8, 2.7];
    const TREE_Y = [[0], [1.4, -1.4], [2.1, 0.7, -0.7, -2.1], [2.45, 1.75, 1.05, 0.35, -0.35, -1.05, -1.75, -2.45]];
    function treeAt(i, t, out) {
      if (R4[i] < 0.12) {   // nodes
        const lv = Math.floor(R2[i] * 4), ys = TREE_Y[lv], y = ys[Math.floor(R3[i] * ys.length)];
        out[0] = TX[lv] + G1[i] * 0.07; out[1] = y + G2[i] * 0.07; out[2] = G3[i] * 0.07;
        return;
      }
      const leaf = Math.floor(R1[i] * 8);
      const u = (R2[i] + t * (0.08 + R3[i] * 0.05)) % 1;
      const seg = Math.min(Math.floor(u * 3), 2), lt = u * 3 - seg;
      const ya = TREE_Y[seg][leaf >> (3 - seg)], yb = TREE_Y[seg + 1][leaf >> (2 - seg)];
      out[0] = TX[seg] + (TX[seg + 1] - TX[seg]) * lt + G1[i] * 0.03;
      out[1] = ya + (yb - ya) * smooth(lt) + G2[i] * 0.03;
      out[2] = G3[i] * 0.03;
    }
    const groupTree = () => { const g = new Float32Array(COUNT); for (let i = 0; i < COUNT; i++) g[i] = R4[i] < 0.12 ? 0 : (Math.floor(R1[i] * 8) >= 6 ? 3 : 1); groups.tree = g; };

    /* automated pipeline: the clean path flows; exceptions peel off to people */
    const mainY = (x) => 0.5 + 0.15 * Math.sin(x * 0.9);
    function pipelineAt(i, t, out) {
      const r = R4[i];
      if (r < 0.05) {          // the people station: a ring of humans in the loop
        const a2 = R2[i] * TAU, rr = 0.38 + G1[i] * 0.04;
        out[0] = 2.45 + Math.cos(a2 + t * 0.3) * rr; out[1] = -1.4 + Math.sin(a2 + t * 0.3) * rr; out[2] = G2[i] * 0.05;
        return;
      }
      if (r < 0.07) {          // the rule gate
        out[0] = -0.8 + G1[i] * 0.03; out[1] = mainY(-0.8) + (R2[i] - 0.5) * 0.9; out[2] = G2[i] * 0.03;
        return;
      }
      const exc = R1[i] < 0.18;
      const u = (R2[i] + t * (exc ? 0.07 : 0.15) * (0.9 + R3[i] * 0.2)) % 1;
      if (!exc) {
        const x = -3.4 + 6.8 * u;
        out[0] = x; out[1] = mainY(x) + G1[i] * 0.07; out[2] = G2[i] * 0.07;
      } else {
        const x = -3.4 + 5.6 * u;
        const k = x < -0.8 ? 0 : x > 0.5 ? 1 : smooth((x + 0.8) / 1.3);
        out[0] = x; out[1] = mainY(x) * (1 - k) + -1.4 * k + G1[i] * 0.06; out[2] = G2[i] * 0.06;
      }
    }
    const groupPipeline = () => { const g = new Float32Array(COUNT); for (let i = 0; i < COUNT; i++) g[i] = R4[i] < 0.05 ? 3 : R4[i] < 0.07 ? 0 : (R1[i] < 0.18 ? 3 : 1); groups.pipeline = g; };

    /* agent rings: the real roster, one bright clump per agent (counts from kingdom.json) */
    function makeRings(counts) {
      const a = new Float32Array(COUNT * 3), g = new Float32Array(COUNT);
      const n = counts.length, radii = counts.map((_, k) => 0.5 + k * 0.4);
      const tot = radii.reduce((s2, r) => s2 + r, 0);
      for (let i = 0; i < COUNT; i++) {
        let pick = R1[i] * tot, k = n - 1;
        for (let j = 0; j < n; j++) { pick -= radii[j]; if (pick <= 0) { k = j; break; } }
        const r = radii[k];
        let ang = R2[i] * TAU, clump = R3[i] < 0.32;
        if (clump) ang = (Math.floor(R4[i] * counts[k]) / counts[k]) * TAU + k * 0.7;
        const rr = r + (clump ? G1[i] * 0.05 : G1[i] * 0.015);
        a[i * 3] = Math.cos(ang) * rr + (clump ? G3[i] * 0.04 : 0);
        a[i * 3 + 1] = G2[i] * (clump ? 0.05 : 0.015);
        a[i * 3 + 2] = Math.sin(ang) * rr;
        g[i] = clump ? 1 : 0;
      }
      groups.rings = g;
      return a;
    }

    const shapes = {
      sphere: makeSphere(2.3),
      helix: makeHelix(),
      knot: makeKnot(),
      torus: makeTorus(),
      lattice: makeLattice(),
      wave: makeWave(),
      bars: makeBars(),
      galaxy: makeGalaxy(),
      chaos: makeChaos(),
      waffle: makeWaffle(),
      fishbone: makeFishbone(),
      rings: makeRings([2, 3, 1, 7, 3, 9, 5, 5]),
    };
    groupLanes(); groupTree(); groupPipeline();
    const chaosBase = shapes.chaos;
    const zero = new Float32Array(COUNT * 3);
    shapes.spaghetti = zero; shapes.lanes = zero; shapes.tree = zero; shapes.pipeline = zero;

    /* moving shapes: target computed per frame */
    const DYN = {
      chaos(i, t, o) {
        const i3 = i * 3, w = 0.7 + R2[i] * 1.8, ph = R3[i] * TAU;
        o[0] = chaosBase[i3] + Math.sin(t * w + ph) * 0.22;
        o[1] = chaosBase[i3 + 1] + Math.sin(t * w * 1.3 + ph * 2) * 0.22;
        o[2] = chaosBase[i3 + 2] + Math.cos(t * w * 0.8 + ph) * 0.22;
      },
      spaghetti(i, t, o) { spaghettiAt(i, (R1[i] + t * (0.012 + R2[i] * 0.02)) % 1, o); },
      lanes: lanesAt,
      tree: treeAt,
      pipeline: pipelineAt,
    };
    function setRoster(counts) {
      if (!counts || !counts.length) return;
      shapes.rings = makeRings(counts);
      if (currentShape === 'rings') { target = shapes.rings; setGroups('rings'); }
    }

    /* ----- particle system ----- */
    const positions = new Float32Array(COUNT * 3);
    const aRandom = new Float32Array(COUNT);
    const aScale = new Float32Array(COUNT);
    const speeds = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), r = rnd(8, 22);
      positions[i * 3] = s * Math.cos(th) * r;
      positions[i * 3 + 1] = u * r;
      positions[i * 3 + 2] = s * Math.sin(th) * r - 6;
      aRandom[i] = Math.random();
      aScale[i] = 0.6 + Math.pow(Math.random(), 4) * 2.2;
      speeds[i] = rnd(0.018, 0.06);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aRandom', new THREE.BufferAttribute(aRandom, 1));
    geometry.setAttribute('aScale', new THREE.BufferAttribute(aScale, 1));
    const aGroupA = new Float32Array(COUNT), aGroupB = new Float32Array(COUNT);
    geometry.setAttribute('aGroupA', new THREE.BufferAttribute(aGroupA, 1));
    geometry.setAttribute('aGroupB', new THREE.BufferAttribute(aGroupB, 1));

    const uniforms = {
      uTime: { value: 0 },
      uSize: { value: 26 * DPR },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uAspect: { value: innerWidth / innerHeight },
      uMouseStrength: { value: 0 },
      uExplode: { value: 0 },
      uOpacity: { value: 1 },
      uRadial: { value: 0 },
      uOrder: { value: 0 },
      uGroupT: { value: 1 },
      uOrderColor: { value: new THREE.Color('#22D3EE') },
      uColorA: { value: new THREE.Color('#0EA5E9') },
      uColorB: { value: new THREE.Color('#22D3EE') },
      uColorC: { value: new THREE.Color('#FFB547') },
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        uniform float uTime;
        uniform float uSize;
        uniform vec2 uMouse;
        uniform float uAspect;
        uniform float uMouseStrength;
        uniform float uExplode;
        uniform float uRadial;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;
        uniform float uOrder;
        uniform float uGroupT;
        uniform vec3 uOrderColor;
        attribute float aRandom;
        attribute float aScale;
        attribute float aGroupA;
        attribute float aGroupB;
        varying vec3 vColor;
        varying float vAlpha;

        vec3 groupColor(float g, vec3 grad) {
          if (g < 0.5) return grad;
          if (g < 1.5) return uColorB * 1.15;
          if (g < 2.5) return uColorA * 0.7;
          return uColorC * 1.1;
        }
        float groupAlpha(float g) { return (g > 1.5 && g < 2.5) ? 0.5 : 1.0; }

        void main() {
          vec3 p = position;
          vec3 dir = normalize(p + vec3(0.0001));
          p += dir * sin(uTime * 1.4 + aRandom * 6.2831 + p.y * 1.3) * 0.05;
          p += dir * uExplode * (1.2 + aRandom * 4.5);

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vec4 clip = projectionMatrix * mv;
          vec2 ndc = clip.xy / clip.w;
          vec2 d = ndc - uMouse;
          d.x *= uAspect;
          float force = (1.0 - smoothstep(0.0, 0.42, length(d))) * uMouseStrength;
          // order: near the cursor, cases snap into a screen-aligned grid
          vec2 snapped = floor(mv.xy / 0.26 + 0.5) * 0.26;
          mv.xy = mix(mv.xy, snapped, clamp(force * 1.6, 0.0, 1.0) * uOrder);
          mv.xy += normalize(d + vec2(0.00001)) * force * 1.1 * (1.0 - uOrder);
          gl_Position = projectionMatrix * mv;

          float depth = -mv.z;
          gl_PointSize = uSize * aScale * (1.0 + force * 1.8 * (1.0 - uOrder * 0.6)) / depth;

          float t = mix(smoothstep(-2.6, 2.6, position.y), smoothstep(0.0, 4.6, length(position.xz)), uRadial);
          vec3 grad = mix(uColorA, uColorB, t);
          grad = mix(grad, uColorC, step(0.9, aRandom) * 0.9);
          vec3 col = mix(groupColor(aGroupA, grad), groupColor(aGroupB, grad), uGroupT);
          float ga = mix(groupAlpha(aGroupA), groupAlpha(aGroupB), uGroupT);
          col = mix(col, uOrderColor * 1.3, clamp(force * 1.8, 0.0, 1.0) * uOrder);
          col += vec3(force * 0.7 * (1.0 - uOrder));
          vColor = col;
          vAlpha = smoothstep(18.0, 5.0, depth) * (0.5 + 0.5 * aRandom) * ga;
        }
      `,
      fragmentShader: /* glsl */`
        uniform float uOpacity;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float a = pow(1.0 - d * 2.0, 1.8);
          gl_FragColor = vec4(vColor * (0.7 + a), a * vAlpha * uOpacity);
        }
      `,
    });

    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;

    const group = new THREE.Group();
    const spinner = new THREE.Group();
    spinner.add(points);
    group.add(spinner);
    scene.add(group);

    function glowTexture(inner, outer) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grd.addColorStop(0, inner);
      grd.addColorStop(0.35, outer);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    }
    const dotTex = glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.35)');

    /* ----- halo: wireframe core, glow, orbit rings ----- */
    const halo = new THREE.Group();
    group.add(halo);
    const add = THREE.AdditiveBlending;
    const coreMat = new THREE.LineBasicMaterial({ color: 0x818CF8, transparent: true, opacity: 0.5, blending: add, depthWrite: false });
    const core = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.05, 1)), coreMat);
    halo.add(core);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(165, 243, 252,0.9)', 'rgba(14, 165, 233,0.35)'), blending: add, transparent: true, depthWrite: false }));
    glow.scale.set(4.2, 4.2, 1);
    halo.add(glow);

    const ringParts = [];
    function makeRing(radius, color, opacity, rot) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: add, depthWrite: false });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.008, 6, 240), mat);
      ring.rotation.set(rot[0], rot[1], rot[2]);
      const satMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: add, depthWrite: false });
      const sat = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), satMat);
      sat.position.set(radius, 0, 0);
      const satGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color, blending: add, transparent: true, depthWrite: false }));
      satGlow.scale.set(0.6, 0.6, 1);
      sat.add(satGlow);
      ring.add(sat);
      halo.add(ring);
      ringParts.push({ mat, base: opacity }, { mat: satMat, base: 1 }, { mat: satGlow.material, base: 1 });
      return ring;
    }
    const ring1 = makeRing(3.1, 0x818CF8, 0.55, [1.25, 0.25, 0]);
    const ring2 = makeRing(3.55, 0x22D3EE, 0.4, [1.9, -0.45, 0.3]);
    const haloState = { v: 0 };

    /* ----- starfield ----- */
    const STARS = isSmall() ? 1200 : 2600;
    const sPos = new Float32Array(STARS * 3), sRand = new Float32Array(STARS);
    for (let i = 0; i < STARS; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), r = rnd(20, 60);
      sPos[i * 3] = s * Math.cos(th) * r;
      sPos[i * 3 + 1] = u * r;
      sPos[i * 3 + 2] = s * Math.sin(th) * r;
      sRand[i] = Math.random();
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    starGeo.setAttribute('aRandom', new THREE.BufferAttribute(sRand, 1));
    const starUniforms = { uTime: { value: 0 }, uSize: { value: 70 * DPR } };
    const stars = new THREE.Points(starGeo, new THREE.ShaderMaterial({
      uniforms: starUniforms,
      transparent: true,
      depthWrite: false,
      blending: add,
      vertexShader: `
        uniform float uTime; uniform float uSize; attribute float aRandom; varying float vA;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float tw = 0.55 + 0.45 * sin(uTime * (0.6 + aRandom * 2.0) + aRandom * 40.0);
          gl_PointSize = uSize * (0.3 + aRandom * 0.9) / -mv.z;
          vA = tw * (0.3 + aRandom * 0.7);
        }`,
      fragmentShader: `
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(0.78, 0.82, 1.0, pow(1.0 - d * 2.0, 2.0) * vA);
        }`,
    }));
    scene.add(stars);

    /* ----- floating wireframe geometry (parallax with scroll) ----- */
    const floaterGroup = new THREE.Group();
    scene.add(floaterGroup);
    floaterGroup.visible = false;   // v2: no decoration; every particle shape now carries data
    const polyGeos = [
      new THREE.IcosahedronGeometry(0.7, 0),
      new THREE.OctahedronGeometry(0.65, 0),
      new THREE.TetrahedronGeometry(0.75, 0),
      new THREE.DodecahedronGeometry(0.6, 0),
      new THREE.BoxGeometry(0.85, 0.85, 0.85),
      new THREE.IcosahedronGeometry(0.55, 1),
    ];
    const polyEdges = polyGeos.map((g) => new THREE.EdgesGeometry(g));
    const palette = [0x818CF8, 0x22D3EE, 0xA78BFA, 0xEC4899, 0x34D399];
    const floaters = [];
    for (let i = 0; i < 18; i++) {
      const color = palette[i % palette.length];
      const obj = new THREE.Group();
      obj.add(new THREE.LineSegments(polyEdges[i % polyEdges.length], new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55, blending: add, depthWrite: false })));
      obj.add(new THREE.Points(polyGeos[i % polyGeos.length], new THREE.PointsMaterial({ color, size: 0.16, map: dotTex, transparent: true, blending: add, depthWrite: false })));
      obj.userData = { rx: rnd(-0.5, 0.5), ry: rnd(-0.6, 0.6), side: i % 2 ? 1 : -1, xr: Math.random(), z: rnd(-6, -1.5), phase: Math.random() * 6.28, baseY: 0 };
      obj.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      floaterGroup.add(obj);
      floaters.push(obj);
    }

    let worldPerPx = 0.01;
    function layoutFloaters() {
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      worldPerPx = (halfH * 2) / innerHeight;
      const halfW = halfH * camera.aspect;
      const span = document.documentElement.scrollHeight * worldPerPx * 0.55 + 4;
      floaters.forEach((f, i) => {
        const d = f.userData;
        f.position.set(d.side * halfW * (0.62 + d.xr * 0.3), 2.5 - (i / (floaters.length - 1)) * span, d.z);
        d.baseY = f.position.y;
      });
    }
    layoutFloaters();

    /* ----- per-section scene settings ----- */
    const STORY = { x: 2.6, my: 1.55, ms: 0.56, mop: 0.95, op: 0.95, face: true, halo: 0, radial: 0, rotX: 0 };
    const SCENES = {
      hero:       { shape: 'chaos',   x: 2.4,  y: 0,    s: 1,    rotX: 0.1,  op: 1,    mop: 0.5, my: 0.3, radial: 0, halo: 0, spin: 0.12, order: 1, colors: ['#F59E0B', '#FB7185', '#38BDF8'] },
      spaghetti:  Object.assign({}, STORY, { shape: 'spaghetti', s: 0.85, face: false, rotX: 0.2, spin: 0.15, colors: ['#F59E0B', '#FB7185', '#22D3EE'] }),
      waffle:     Object.assign({}, STORY, { shape: 'waffle',   x: 2.7, s: 0.9, colors: ['#F59E0B', '#22D3EE', '#67E8F9'] }),
      fishbone:   Object.assign({}, STORY, { shape: 'fishbone', x: 2.5, s: 0.82, colors: ['#38BDF8', '#FB7185', '#FBBF24'] }),
      lanes:      Object.assign({}, STORY, { shape: 'lanes',    x: 2.6, s: 0.85, colors: ['#F59E0B', '#22D3EE', '#67E8F9'] }),
      tree:       Object.assign({}, STORY, { shape: 'tree',     x: 2.5, s: 0.82, colors: ['#0EA5E9', '#22D3EE', '#FB923C'] }),
      pipeline:   Object.assign({}, STORY, { shape: 'pipeline', x: 2.5, s: 0.85, colors: ['#0EA5E9', '#22D3EE', '#FB923C'] }),
      impact:     { shape: 'bars',    x: 0,    y: -0.2, s: 0.95, rotX: 0.35, op: 0.6,  radial: 0, halo: 0, spin: 0.7, colors: ['#10B981', '#22D3EE', '#FBBF24'] },
      experience: { shape: 'helix',   x: 4.5,  y: 0,    s: 0.9,  rotX: 0.1,  op: 0.5,  radial: 0, halo: 0, spin: 1,   colors: ['#22D3EE', '#22D3EE', '#FB923C'] },
      projects:   { shape: 'wave',    x: 0,    y: -1.4, s: 1,    rotX: 0.55, op: 0.6,  radial: 0, halo: 0, spin: 0.3, colors: ['#0EA5E9', '#FFB547', '#22D3EE'] },
      builds:     { shape: 'rings',   x: -2.9, y: 0.3,  s: 0.8,  rotX: 1.15, op: 0.32, radial: 0, halo: 0, spin: 0.2, colors: ['#0EA5E9', '#FBBF24', '#22D3EE'] },
      skills:     { shape: 'galaxy',  x: 0,    y: 0,    s: 1.1,  rotX: 0.9,  op: 0.7,  radial: 1, halo: 0, spin: 1,   colors: ['#FDE68A', '#0EA5E9', '#22D3EE'] },
      education:  { shape: 'torus',   x: -3.2, y: 0,    s: 0.9,  rotX: 1.1,  op: 0.7,  radial: 0, halo: 0, spin: 1,   colors: ['#22D3EE', '#0EA5E9', '#FBBF24'] },
      fit:        { shape: 'lattice', x: 3.3,  y: 0,    s: 0.9,  rotX: 0.45, op: 0.6,  radial: 0, halo: 0, spin: 0.6, colors: ['#67E8F9', '#22D3EE', '#FB923C'] },
      contact:    { shape: 'sphere',  x: 0,    y: 0.2,  s: 1.15, rotX: 0.15, op: 0.55, radial: 0, halo: 1, spin: 1,   colors: ['#0EA5E9', '#22D3EE', '#FFB547'] },
    };

    let currentId = null;
    let currentShape = null;
    let target = null;
    let baseRotX = 0.15;
    let spinMul = 1;
    let spinBurst = 0;
    let face = false;
    const flow = { settle: 1 };
    const prevT = new Float32Array(COUNT * 3);
    const tmp = new Float32Array(3);

    const xFactor = () => (isSmall() ? 0 : clamp((camera.aspect - 1) / 0.6, 0, 1));
    const opFactor = (cfg) => (isSmall() ? (cfg.mop != null ? cfg.mop / cfg.op : 0.4) : 1);
    const haloFactor = () => (isSmall() ? 0.45 : 1);

    function place(cfg, instant) {
      const x = cfg.x * xFactor();
      const y = cfg.y || 0;
      const yy = isSmall() && cfg.my != null ? cfg.my : y;
      const s = cfg.s * (isSmall() ? (cfg.ms || 0.8) : 1);
      if (!hasGSAP || instant) {
        group.position.set(x, yy, 0);
        group.scale.setScalar(s);
        return;
      }
      gsap.to(group.position, { x, y: yy, duration: 2, ease: 'power3.inOut', overwrite: true });
      gsap.to(group.scale, { x: s, y: s, z: s, duration: 2, ease: 'power3.inOut', overwrite: true });
    }

    function setGroups(shape) {
      aGroupA.set(aGroupB);
      const g = groups[shape];
      if (g) aGroupB.set(g); else aGroupB.fill(0);
      geometry.attributes.aGroupA.needsUpdate = true;
      geometry.attributes.aGroupB.needsUpdate = true;
      if (hasGSAP && !reduceMotion) gsap.fromTo(uniforms.uGroupT, { value: 0 }, { value: 1, duration: 1.4, ease: 'power2.inOut' });
      else uniforms.uGroupT.value = 1;
    }

    function setScene(id) {
      const cfg = SCENES[id];
      if (!cfg || currentId === id) return;
      const first = currentId === null;
      const prevShape = currentShape;
      currentId = id;
      currentShape = cfg.shape;
      target = shapes[cfg.shape];
      baseRotX = cfg.rotX;
      spinMul = cfg.spin || 0;
      face = !!cfg.face;
      place(cfg, first);
      if (prevShape !== cfg.shape) setGroups(cfg.shape);
      if (DYN[cfg.shape] && !reduceMotion) {
        if (hasGSAP) gsap.fromTo(flow, { settle: 0 }, { settle: 1, duration: 2.2, ease: 'power2.in', overwrite: true });
        else flow.settle = 1;
      } else flow.settle = 0;

      if (!hasGSAP) {
        uniforms.uOpacity.value = cfg.op * opFactor(cfg);
        uniforms.uRadial.value = cfg.radial;
        uniforms.uOrder.value = cfg.order || 0;
        haloState.v = cfg.halo * haloFactor();
        ['uColorA', 'uColorB', 'uColorC'].forEach((k, i) => uniforms[k].value.set(cfg.colors[i]));
        return;
      }
      gsap.to(uniforms.uOpacity, { value: cfg.op * opFactor(cfg), duration: 1.4, ease: 'power2.out' });
      gsap.to(uniforms.uRadial, { value: cfg.radial, duration: 1.6, ease: 'power2.inOut' });
      gsap.to(uniforms.uOrder, { value: reduceMotion ? 0 : (cfg.order || 0), duration: 1.2, ease: 'power2.inOut' });
      gsap.to(haloState, { v: cfg.halo * haloFactor(), duration: cfg.halo ? 2 : 0.8, delay: cfg.halo && !first ? 0.6 : 0, ease: 'power2.inOut' });
      if (cfg.halo && prevShape !== 'sphere') gsap.fromTo(halo.scale, { x: 0.4, y: 0.4, z: 0.4 }, { x: 1, y: 1, z: 1, duration: 2.2, ease: 'expo.out' });
      ['uColorA', 'uColorB', 'uColorC'].forEach((k, i) => {
        const c = new THREE.Color(cfg.colors[i]);
        gsap.to(uniforms[k].value, { r: c.r, g: c.g, b: c.b, duration: 1.6, ease: 'power2.inOut' });
      });
      if (!first && prevShape !== cfg.shape && !reduceMotion) {
        if (!face) spinBurst = 2.2;
        gsap.fromTo(uniforms.uExplode, { value: 0 }, { value: 0.35, duration: 0.45, ease: 'sine.out', yoyo: true, repeat: 1 });
      }
    }

    function explode() {
      spinBurst = 3;
      if (!hasGSAP) return;
      gsap.killTweensOf(uniforms.uExplode);
      gsap.timeline()
        .to(uniforms.uExplode, { value: 1.5, duration: 0.5, ease: 'power3.out' })
        .to(uniforms.uExplode, { value: 0, duration: 2.6, ease: 'elastic.out(1, 0.3)' });
    }

    const posAttr = geometry.attributes.position;
    tickers.push((dt, t) => {
      uniforms.uTime.value = t;
      starUniforms.uTime.value = t;
      // cursor (or, on touch screens, a slow scan line) brings order to the chaos
      let mx = mouse.nx, my = mouse.ny, ms = mouse.active ? 1 : 0;
      if (!finePointer && currentShape === 'chaos' && !reduceMotion) {
        mx = Math.sin(t * 0.45) * 0.62; my = 0.15 + Math.sin(t * 0.31) * 0.4; ms = 0.9;
      }
      uniforms.uMouse.value.x = lerp(uniforms.uMouse.value.x, mx, 0.2);
      uniforms.uMouse.value.y = lerp(uniforms.uMouse.value.y, my, 0.2);
      uniforms.uMouseStrength.value = lerp(uniforms.uMouseStrength.value, ms, 0.05);

      if (target) {
        const f = Math.min(dt * 60, 3);
        const dyn = DYN[currentShape];
        const wave = currentShape === 'wave';
        const tt = reduceMotion ? 0 : t;
        const settle = flow.settle;
        const snapOK = settle > 0.5;
        for (let i = 0, i3 = 0; i < COUNT; i++, i3 += 3) {
          let tx, ty, tz;
          if (dyn) {
            dyn(i, tt, tmp);
            tx = tmp[0]; ty = tmp[1]; tz = tmp[2];
            if (snapOK) {
              const dx = tx - prevT[i3], dy = ty - prevT[i3 + 1], dz = tz - prevT[i3 + 2];
              if (dx * dx + dy * dy + dz * dz > 0.8) { positions[i3] = tx; positions[i3 + 1] = ty; positions[i3 + 2] = tz; }
            }
            prevT[i3] = tx; prevT[i3 + 1] = ty; prevT[i3 + 2] = tz;
          } else {
            tx = target[i3]; tz = target[i3 + 2];
            ty = wave
              ? Math.sin(tx * 0.8 + tt * 1.1) * 0.55 + Math.cos(tz * 1.1 + tt * 0.8) * 0.45 + Math.sin((tx + tz) * 0.5 + tt * 0.6) * 0.3
              : target[i3 + 1];
          }
          const k = reduceMotion ? 1 : Math.min((speeds[i] + (0.24 - speeds[i]) * settle) * f, 1);
          positions[i3] += (tx - positions[i3]) * k;
          positions[i3 + 1] += (ty - positions[i3 + 1]) * k;
          positions[i3 + 2] += (tz - positions[i3 + 2]) * k;
        }
        posAttr.needsUpdate = true;
      }

      spinBurst = lerp(spinBurst, 0, 0.03);
      if (face) {
        // flat diagrams face the viewer: unwind to the nearest full turn
        const goal = Math.round(spinner.rotation.y / (Math.PI * 2)) * Math.PI * 2;
        spinner.rotation.y = lerp(spinner.rotation.y, goal, 0.05);
      } else {
        const velBoost = Math.min(Math.abs(scroll.smoothVel) * 0.0005, 1.5);
        spinner.rotation.y += dt * (0.14 * spinMul + spinBurst * 0.6 + velBoost);
      }
      const tilt = face ? 0.4 : 1;
      group.rotation.x = lerp(group.rotation.x, baseRotX - mouse.ny * 0.25 * tilt, 0.04);
      group.rotation.y = lerp(group.rotation.y, mouse.nx * 0.45 * tilt, 0.04);

      halo.visible = haloState.v > 0.01;
      if (halo.visible) {
        core.rotation.x -= dt * 0.25;
        core.rotation.y -= dt * 0.35;
        core.scale.setScalar(1 + Math.sin(t * 2.2) * 0.04);
        coreMat.opacity = 0.5 * haloState.v;
        glow.material.opacity = haloState.v * (0.55 + Math.sin(t * 2.2) * 0.15);
        ring1.rotation.z += dt * 0.35;
        ring2.rotation.z -= dt * 0.25;
        for (const p of ringParts) p.mat.opacity = p.base * haloState.v;
      }

      stars.rotation.y += dt * 0.01;
      stars.rotation.x = lerp(stars.rotation.x, scroll.progress * 1.6, 0.05);

      floaterGroup.position.y = lerp(floaterGroup.position.y, scroll.y * worldPerPx * 0.55, 0.12);
      for (const f of floaters) {
        f.rotation.x += f.userData.rx * dt;
        f.rotation.y += f.userData.ry * dt;
        f.position.y = f.userData.baseY + Math.sin(t * 0.8 + f.userData.phase) * 0.25;
      }

      // the mouse is the visitor's eyes: the view turns toward where they look
      camera.position.x = lerp(camera.position.x, mouse.nx * 0.9, 0.035);
      camera.position.y = lerp(camera.position.y, mouse.ny * 0.6, 0.035);
      camera.lookAt(mouse.nx * 0.25, mouse.ny * 0.18, 0);
      renderer.render(scene, camera);
    });

    function resize() {
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight);
      uniforms.uAspect.value = camera.aspect;
      layoutFloaters();
      if (currentId) place(SCENES[currentId], true);
    }
    window.addEventListener('resize', resize);

    return { setScene, explode, layout: layoutFloaters, setRoster, count: COUNT, colors: (id) => (SCENES[id] || {}).colors, scenes: SCENES, current: () => currentShape };
  }

  /* =========================================================
     COUNTERS
     ========================================================= */
  const fmtNum = (n) => Math.round(n).toLocaleString('en-US');
  function countUp(el) {
    const targetVal = parseFloat(el.dataset.target) || 0;
    const dec = parseInt(el.dataset.decimals || '0', 10);
    const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    const fmt = (v) => pre + (dec ? v.toFixed(dec) : fmtNum(v)) + suf;
    if (!hasGSAP || reduceMotion) { el.textContent = fmt(targetVal); return; }
    const o = { v: 0 };
    gsap.to(o, { v: targetVal, duration: 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v); } });
  }

  /* =========================================================
     TEXT + SCROLL ANIMATIONS
     ========================================================= */
  function initAnimations() {
    const nameChars = $$('.hero-name .char-wrap').flatMap((el) => splitChars(el));
    const titleChars = new Map();
    $$('.section-title').forEach((el) => titleChars.set(el, splitChars(el)));

    if (!hasGSAP) {
      return () => {
        $$('.stat-number').forEach(countUp);
        $$('.big-num').forEach(countUp);
        $('.hero-name').classList.add('ready');
      };
    }

    // The name and tagline are already in the HTML at first paint, so they never animate in.
    // Only what wasn't in the static shell fades up, fast: nothing a recruiter needs waits.
    const heroBits = ['.welcome-pill', '.hero-roles', '.hero-now', '.hero-proof', '.hero-cta', '.hero-refresh'].filter((s) => $(s));
    gsap.set(heroBits, { opacity: 0, y: 24 });
    gsap.set(['.scroll-indicator', '.chaos-caption', '.hud'], { opacity: 0 });

    const reveal = (targets, vars, trigger, start = 'top 85%') => {
      if (!$$(typeof targets === 'string' ? targets : '').length && typeof targets === 'string') return;
      gsap.from(targets, Object.assign({ duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: trigger || targets, start } }, vars));
    };

    $$('.section-header').forEach((h) => {
      const title = $('.section-title', h);
      gsap.timeline({ scrollTrigger: { trigger: h, start: 'top 82%' } })
        .from($('.section-label', h), { opacity: 0, y: 20, duration: 0.8, ease: 'power3.out' })
        .from(titleChars.get(title) || [], { opacity: 0, yPercent: 110, rotationX: -95, transformPerspective: 600, transformOrigin: '50% 100%', stagger: 0.03, duration: 1.2, ease: 'expo.out' }, '-=0.5')
        .from($('.section-line', h), { scaleX: 0, duration: 1.2, ease: 'expo.out' }, '-=0.9');
    });

    gsap.to('.hero-content', { y: -150, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });

    gsap.from('.method-card', { opacity: 0, y: isSmall() ? 50 : 0, x: isSmall() ? 0 : -60, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '#method', start: 'top 70%' } });

    // compact cards rise in, a beat apart within each row
    $$('.xp-list, .brief-grid, .skills-rows, .edu-brief, .contact-cards').forEach((grid) => {
      const items = $$(':scope > .glass-card, :scope > .skill-row', grid);
      if (!items.length) return;
      gsap.from(items, { opacity: 0, y: 46, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: grid, start: 'top 88%' } });
    });
    reveal('.skills-sphere-wrap', { opacity: 0, scale: 0.6, duration: 1.6 }, '.skills-sphere-wrap');
    reveal('.contact-tagline', { opacity: 0, y: 40 }, '.contact-content');

    return () => {
      $('.hero-name').classList.add('ready');
      void nameChars;
      gsap.timeline({ defaults: { ease: 'expo.out', duration: 0.9 } })
        .to(heroBits, { opacity: 1, y: 0, stagger: 0.08 }, 0.05)
        .add(() => $$('.hero-proof .stat-number').forEach(countUp), 0.15)
        .to(['.scroll-indicator', '.chaos-caption', '.hud'], { opacity: 1, stagger: 0.1 }, 0.6);
    };
  }

  /* =========================================================
     SECTION TRACKING (nav highlight, HUD, 3D shape)
     ========================================================= */
  function initSectionTracking(scene3d) {
    const sections = $$('section[data-scene]');
    const navLinks = $$('.nav-link');
    const hudNum = $('#hudNum'), hudName = $('#hudName');
    let active = null;

    function onChange(el) {
      if (el === active) return;
      active = el;
      const idx = sections.indexOf(el);
      const id = el.id;
      const navId = NAV.some(([n]) => n === id) ? id : (id === 'education' ? 'skills' : id === 'fit' ? 'contact' : id);
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + navId));
      document.dispatchEvent(new CustomEvent('shn:section', { detail: { id, name: el.dataset.name, index: idx } }));
      if (hudNum) hudNum.textContent = String(idx + 1).padStart(2, '0');
      if (hudName) {
        hudName.textContent = el.dataset.name;
        if (hasGSAP) gsap.fromTo(hudName, { yPercent: 80, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'expo.out' });
      }
      if (scene3d) scene3d.setScene(el.dataset.scene);
    }

    if (hasGSAP) {
      const triggers = sections.map((el) => ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => { if (self.isActive) onChange(el); },
      }));
      const current = sections.find((el, i) => triggers[i].isActive);
      onChange(current || sections[0]);
    } else {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) onChange(e.target); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      sections.forEach((s) => io.observe(s));
      onChange(sections[0]);
    }
  }

  /* =========================================================
     NAVIGATION
     ========================================================= */
  function initNav() {
    const navbar = $('.navbar');
    const toggle = $('#navToggle');
    const links = $('#navLinks');
    let open = false;
    let lastY = window.scrollY;

    const setMenu = (v) => {
      open = v;
      toggle.classList.toggle('active', v);
      links.classList.toggle('open', v);
      toggle.setAttribute('aria-expanded', String(v));
    };
    toggle.addEventListener('click', () => setMenu(!open));

    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      navbar.classList.toggle('scrolled', y > 40);
      if (!open) navbar.classList.toggle('nav-hidden', y > lastY && y > 400);
      lastY = y;
    }, { passive: true });

    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      const el = href.length > 1 && document.querySelector(href);
      if (!el) return;
      e.preventDefault();
      setMenu(false);
      const top = href === '#hero' ? 0 : el.getBoundingClientRect().top + window.scrollY - 10;
      window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
    }));

    const bar = $('.scroll-progress');
    tickers.push(() => { bar.style.transform = `scaleX(${scroll.progress.toFixed(4)})`; });

    const mq = $('.marquee-inner');
    let skew = 0;
    tickers.push(() => {
      const tgt = clamp(-scroll.smoothVel * 0.006, -14, 14);
      skew = lerp(skew, tgt, 0.12);
      if (mq) mq.style.transform = `skewX(${skew.toFixed(2)}deg)`;
    });
  }

  /* =========================================================
     CURSOR, CARD SPOTLIGHT + 3D TILT, MAGNETIC BUTTONS
     ========================================================= */
  function initCursor() {
    if (!finePointer) return;
    const dot = $('.cursor'), ring = $('.cursor-follower');
    document.body.classList.add('has-cursor');
    let rx = mouse.x, ry = mouse.y;
    window.addEventListener('pointermove', (e) => {
      dot.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    }, { passive: true });
    tickers.push(() => {
      rx = lerp(rx, mouse.x, 0.16);
      ry = lerp(ry, mouse.y, 0.16);
      ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
    });
    const HOVER = 'a, button, .glass-card, .sphere-tag, .tech-tag, .chip, input, select, textarea';
    document.addEventListener('pointerover', (e) => { if (e.target.closest(HOVER)) ring.classList.add('is-hover'); });
    document.addEventListener('pointerout', (e) => {
      const from = e.target.closest(HOVER);
      const to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest(HOVER) : null;
      if (from && !to) ring.classList.remove('is-hover');
    });
    window.addEventListener('pointerdown', () => ring.classList.add('is-down'));
    window.addEventListener('pointerup', () => ring.classList.remove('is-down'));
    document.documentElement.addEventListener('mouseleave', () => { dot.style.opacity = '0'; ring.style.opacity = '0'; });
    document.documentElement.addEventListener('mouseenter', () => { dot.style.opacity = ''; ring.style.opacity = ''; });
  }

  function initCards() {
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest && e.target.closest('.glass-card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });

    const explored = new Set();
    $$('[data-card]').forEach((card) => {
      card.addEventListener('pointerenter', () => {
        const name = card.dataset.card;
        if (explored.has(name)) return;
        explored.add(name);
        A.track('card_explored', { card: name, section: (card.closest('section') || {}).id });
      });
    });

    if (!finePointer || !hasGSAP) return;
    $$('.depth-card, .timeline-content, .contact-card, .skill-group, .now-card').forEach((card) => {
      const max = card.classList.contains('depth-card') ? 14 : 6;
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(card, { rotationY: px * max * 2, rotationX: -py * max * 2, transformPerspective: 1000, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
      });
      card.addEventListener('pointerleave', () => {
        gsap.to(card, { rotationY: 0, rotationX: 0, duration: 1.2, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' });
      });
    });
  }

  function initMagnetic() {
    if (!finePointer || !hasGSAP) return;
    $$('.btn, .nav-logo').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.35, y: (e.clientY - r.top - r.height / 2) * 0.45, duration: 0.5, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' }));
    });
  }

  /* =========================================================
     HERO NAME — turns toward the cursor with live 3D extrusion
     ========================================================= */
  function initHeroDepth() {
    const name = $('.hero-name');
    const l1 = $('.hero-name .name-line:first-child');
    const l2 = $('.hero-name .name-line:last-child');
    if (!name || !l1 || !l2 || reduceMotion) return;
    const shades = ['#cffafe', '#a5f3fc', '#67e8f9', '#38bdf8', '#0ea5e9', '#0284c7', '#0369a1', '#075985', '#0c4a6e', '#083344'];
    const st = { x: 0, y: 0 };
    let lastKey = '';
    tickers.push((dt, t) => {
      if (scroll.y > innerHeight) return;
      const tx = finePointer ? mouse.nx : Math.sin(t * 0.6) * 0.5;
      const ty = finePointer ? mouse.ny : Math.cos(t * 0.5) * 0.3;
      st.x = lerp(st.x, tx, 0.06);
      st.y = lerp(st.y, ty, 0.06);
      const key = st.x.toFixed(3) + '|' + st.y.toFixed(3);
      if (key === lastKey) return;
      lastKey = key;
      name.style.transform = `rotateY(${(st.x * 12).toFixed(2)}deg) rotateX(${(st.y * 9).toFixed(2)}deg)`;
      const dx = 0.55 - st.x * 0.75;
      const dy = 0.75 + st.y * 0.75;
      let s = '';
      for (let i = 1; i <= shades.length; i++) s += `${(dx * i).toFixed(2)}px ${(dy * i).toFixed(2)}px 0 ${shades[i - 1]},`;
      s += `${(dx * 18).toFixed(1)}px ${(dy * 22).toFixed(1)}px 40px rgba(14, 165, 233,.45)`;
      l1.style.textShadow = s;
      const ox = (dx * 1.4).toFixed(2), oy = (dy * 1.4).toFixed(2);
      l2.style.filter = `drop-shadow(${ox}px ${oy}px 0 #3b2f8f) drop-shadow(${ox}px ${oy}px 0 #2e2672) drop-shadow(${ox}px ${oy}px 0 #221c58)`;
    });
  }

  /* =========================================================
     SKILLS — draggable 3D tag sphere
     ========================================================= */
  function initSphere(words) {
    const wrap = $('#sphereWrap'), host = $('#skillsSphere');
    if (!wrap || !host || !words || !words.length) return;
    const n = words.length;
    const items = words.map((w, i) => {
      const el = document.createElement('span');
      el.className = 'sphere-tag';
      el.textContent = w;
      host.appendChild(el);
      const y = 1 - (i / Math.max(n - 1, 1)) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), th = GOLDEN * i;
      return { el, x: Math.cos(th) * r, y, z: Math.sin(th) * r };
    });

    let R = 200;
    const measure = () => { R = Math.min(215, wrap.clientWidth * 0.38); };
    measure();
    window.addEventListener('resize', measure);

    let visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(wrap);

    let vx = 0.0015, vy = 0.004, dragging = false, lx = 0, ly = 0, dragDist = 0, dragStart = 0;
    wrap.addEventListener('pointerdown', (e) => {
      dragging = true;
      lx = e.clientX; ly = e.clientY;
      dragDist = 0;
      dragStart = performance.now();
      wrap.setPointerCapture(e.pointerId);
    });
    wrap.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      vy = (e.clientX - lx) * 0.0012;
      vx = (e.clientY - ly) * 0.0012;
      dragDist += Math.hypot(e.clientX - lx, e.clientY - ly);
      lx = e.clientX; ly = e.clientY;
    });
    const end = () => {
      if (dragging && dragDist > 30) A.track('skill_sphere_spun', { seconds: Math.round((performance.now() - dragStart) / 100) / 10 });
      dragging = false;
    };
    wrap.addEventListener('pointerup', end);
    wrap.addEventListener('pointercancel', end);

    tickers.push((dt) => {
      if (!visible) return;
      const f = dt * 60;
      if (!dragging) { vx = lerp(vx, 0.0015, 0.02); vy = lerp(vy, 0.004, 0.02); }
      const a = vy * f, b = vx * f;
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      for (const it of items) {
        const x = it.x * ca + it.z * sa;
        let z = -it.x * sa + it.z * ca;
        const y = it.y * cb + z * sb;
        z = -it.y * sb + z * cb;
        const len = Math.hypot(x, y, z) || 1;
        it.x = x / len; it.y = y / len; it.z = z / len;
        const depth = (it.z + 1) / 2;
        it.el.style.transform = `translate(-50%, -50%) translate3d(${(it.x * R).toFixed(1)}px, ${(it.y * R).toFixed(1)}px, 0) scale(${(0.55 + depth * 0.65).toFixed(3)})`;
        it.el.style.opacity = (0.2 + depth * 0.8).toFixed(3);
        it.el.style.zIndex = String(Math.round(depth * 100));
      }
    });
  }

  /* =========================================================
     LEAVE-A-NOTE FORM
     ========================================================= */
  function initNoteForm(d) {
    const form = $('#noteForm');
    if (!form) return;
    const status = $('.note-status', form);
    let started = false;
    form.addEventListener('focusin', () => {
      if (started) return;
      started = true;
      A.track('note_started');
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = {};
      new FormData(form).forEach((val, key) => { v[key] = String(val).trim(); });
      if (!v.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email || '')) {
        status.textContent = 'Please add your name and a valid email.';
        status.className = 'note-status is-error';
        return;
      }
      A.identify(v.email, { name: v.name, company: v.company || '' });
      A.track('note_left', { name: v.name, email: v.email, company: v.company || '', intent: v.intent, message: (v.message || '').slice(0, 1000) });

      const endpoint = d.contact && d.contact.formEndpoint;
      if (endpoint) {
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(Object.assign({ _subject: `Portfolio note from ${v.name}` }, v)),
          });
          if (res.ok) {
            status.textContent = "Thanks! Your note is on its way. I'll reply soon.";
            status.className = 'note-status is-ok';
            form.reset();
            return;
          }
        } catch (err) { /* fall through to email */ }
      }
      const body = `${v.message || ''}\n\n${v.name}${v.company ? ', ' + v.company : ''}\n${v.email}`;
      location.href = `mailto:${d.person.email}?subject=${encodeURIComponent(`${v.intent}: note from ${v.name}`)}&body=${encodeURIComponent(body)}`;
      status.textContent = 'Thanks! Your email app should open with the note ready to send.';
      status.className = 'note-status is-ok';
    });
  }

  /* =========================================================
     BOOT: no loader. The HTML shell already shows the name and line;
     content.json fills in the rest as soon as it arrives.
     ========================================================= */
  async function boot() {
    if ('scrollRestoration' in history && !location.hash) history.scrollRestoration = 'manual';
    const t0 = performance.now();

    const scene3d = hasTHREE ? createScene() : null;
    if (!scene3d) { const c = $('#three-canvas'); if (c) c.style.display = 'none'; document.documentElement.classList.add('no-webgl'); }
    requestAnimationFrame(frame);

    let data;
    try {
      const r = await fetch('content.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error('content.json ' + r.status);
      data = await r.json();
    } catch (err) {
      $('#app').insertAdjacentHTML('beforeend', '<section class="section load-error"><div class="container"><h2>Content could not load.</h2><p>Open this site through its web address (or a local web server), not as a file.</p></div></section>');
      return;
    }

    render(data);
    document.documentElement.classList.add('is-rendered');
    DATA = data;
    window.SHN = { data, scene: scene3d, t0, A, esc, icon, badge, fmtDate, reveal };
    document.dispatchEvent(new CustomEvent('shn:rendered', { detail: window.SHN }));

    A.init(data.analytics);
    A.watchSections($$('section[data-scene]'));
    A.watchScrollDepth();

    const playIntro = initAnimations();
    initNav();
    initCursor();
    initCards();
    initMagnetic();
    initHeroDepth();
    initSphere(data.skills && data.skills.sphere);
    initNoteForm(data);
    initClaims();
    initSkim();
    initDrill();
    methodCtl = initMethod(scene3d);

    playIntro();
    if (hasGSAP) ScrollTrigger.refresh();
    if (scene3d) scene3d.layout();
    initSectionTracking(scene3d);
    if (location.hash) {
      // old links to the six chapters (#story-2) land on the same step in the one method panel
      const m = /^#story-(\d+)$/.exec(location.hash);
      const el = m ? $(`#method [data-step="${m[1]}"]`) : document.querySelector(location.hash);
      if (el) { if (m || el.closest('.x-card')) reveal(el, true); else el.scrollIntoView(); }
    }
    document.dispatchEvent(new CustomEvent('shn:ready', { detail: window.SHN }));
    let relayout = 0;
    document.addEventListener('shn:layout', () => {
      clearTimeout(relayout);
      relayout = setTimeout(() => { if (hasGSAP) ScrollTrigger.refresh(); if (scene3d) scene3d.layout(); }, 120);
    });

    window.addEventListener('click', (e) => {
      if (e.target.closest('a, button, input, select, textarea, label, dialog, .glass-card, .skills-sphere-wrap, .skill-row, .navbar, .chapter-card, .agents-host, .visit-bar, .xray-panel, .fit-card, .hero-proof')) return;
      if (scene3d) scene3d.explode();
      A.track('particles_scattered', { section: (e.target.closest('section') || {}).id || 'none' });
      const r = document.createElement('span');
      r.className = 'click-ripple';
      r.style.left = e.clientX + 'px';
      r.style.top = e.clientY + 'px';
      document.body.appendChild(r);
      setTimeout(() => r.remove(), 1000);
    });

    window.addEventListener('load', () => {
      if (hasGSAP) ScrollTrigger.refresh();
      if (scene3d) scene3d.layout();
    });
  }

  boot();
})();
