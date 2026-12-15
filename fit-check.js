/*
  Fit check: paste a job description or a problem statement, see which asks have evidence
  on this page and which are honest gaps. Runs entirely in the browser: the text is never
  sent anywhere (analytics get counts only).
  Shown only to visitors who came from a CV link (?ref=...) or with ?fit=1, so the public
  site never reads as job hunting.
*/
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);

  function get(obj, path) {
    return path.split('.').reduce((o, k) => (o == null ? o : o[/^\d+$/.test(k) ? Number(k) : k]), obj);
  }

  function evidenceText(d, path) {
    const v = get(d, path);
    if (v == null) return '';
    if (typeof v === 'string') return v;
    if (Array.isArray(v)) return 'Tools used: ' + v.join(', ');
    if (v.role && v.company) return `${v.role}, ${v.company}`;
    if (v.result && v.title) return `${v.title}: ${v.result}`;
    if (v.name && v.text) return `${v.name}: ${v.text}`;
    if (v.degree) return `${v.degree}, ${v.school}${v.note ? ' (' + v.note + ')' : ''}`;
    if (v.title && v.text) return `${v.title}: ${v.text}`;
    return '';
  }

  function anchorFor(d, path) {
    const [top, i] = path.split('.');
    const n = Number(i);
    switch (top) {
      case 'experience': return `#experience .xp-row[data-idx="${n}"]`;
      case 'projects': return `#projects .project-card[data-idx="${n}"]`;
      case 'builds': return `#builds .build-card[data-idx="${n}"]`;
      case 'education': return `#education .edu-card[data-idx="${n}"]`;
      case 'leadership': return `#education .lead-item[data-idx="${n}"]`;
      case 'impact': return `#impact [data-idx="${n}"]`;
      case 'method': {
        const chs = (d.story && d.story.chapters) || [];
        const step = Number(path.split('.')[2]);
        const ch = i === 'beliefs' ? chs.length - 1 : chs.findIndex((c) => c.step === step);
        return `#method [data-step="${Math.max(0, ch)}"]`;
      }
      default: return '#hero';
    }
  }

  const where = (sel) => {
    const el = document.querySelector(sel);
    const sec = el && el.closest('section');
    return sec ? sec.dataset.name || sec.id : '';
  };

  document.addEventListener('shn:rendered', async (ev) => {
    const SHN = ev.detail, d = SHN.data, esc = SHN.esc;
    const host = document.getElementById('fitHost');
    if (!host) return;
    const allowed = SHN.A.ref() || params.get('fit') === '1';
    if (!allowed) { host.remove(); return; }

    host.outerHTML = `
    <section id="fit" class="section fit-section" data-scene="fit" data-name="Fit check">
      <div class="container">
        <div class="section-header">
          <span class="section-label">Fit check</span>
          <h2 class="section-title">Does my record fit your problem?</h2>
          <div class="section-line"></div>
        </div>
        <div class="fit-card glass-card">
          <label class="fit-label" for="fitText">Paste a job description, or describe a problem you need solved.</label>
          <textarea id="fitText" rows="6" maxlength="12000" placeholder="e.g. We need someone to map our claims process, define KPIs and automate reporting…"></textarea>
          <div class="fit-actions">
            <button type="button" class="btn btn-primary" id="fitRun"><span>Check the fit</span></button>
            <button type="button" class="btn btn-outline" id="fitSample"><span>Try a sample</span></button>
            <p class="fit-privacy">Runs in your browser. Nothing you paste is sent anywhere.</p>
          </div>
          <div class="fit-out" id="fitOut" aria-live="polite"></div>
        </div>
      </div>
    </section>`;

    let T = null;
    const load = async () => {
      if (T) return T;
      const r = await fetch('fit.json', { cache: 'no-cache' });
      T = await r.json();
      T.skills.forEach((s) => { s.re = s.patterns.map((p) => new RegExp(p, 'i')); });
      return T;
    };

    const out = document.getElementById('fitOut');
    const ta = document.getElementById('fitText');

    async function run() {
      const text = ta.value.trim();
      if (text.length < 20) { out.innerHTML = '<p class="fit-empty">Paste a little more: a few lines of the role or the problem.</p>'; return; }
      const tax = await load();
      const hits = tax.skills.filter((s) => s.re.some((r) => r.test(text)));
      const has = hits.filter((s) => s.evidence.length);
      const gaps = hits.filter((s) => !s.evidence.length);
      SHN.A.track('fit_checked', { recognised: hits.length, evidenced: has.length, gaps: gaps.length });
      if (!hits.length) { out.innerHTML = '<p class="fit-empty">I didn\'t recognise any skills in that text. Try pasting the requirements part of the description.</p>'; return; }
      const segs = hits.map((s) => `<i class="${s.evidence.length ? 'ok' : 'gap'}"></i>`).join('');
      const evid = has.map((s) => {
        const p = s.evidence[0];
        const sel = anchorFor(d, p);
        let t = evidenceText(d, p);
        if (t.length > 170) t = t.slice(0, 167).replace(/\s+\S*$/, '') + '…';
        return `<li><div class="fit-row"><b>${esc(s.label)}</b><button type="button" class="link-btn" data-goto="${esc(sel)}">${esc(where(sel) || 'Show me')} ↗</button></div><p>${esc(t)}</p>${s.note ? `<p class="fit-note">${esc(s.note)}</p>` : ''}</li>`;
      }).join('');
      const gap = gaps.map((s) => `<li><b>${esc(s.label)}</b><span>Not in my record.</span></li>`).join('');
      out.innerHTML = `
        <div class="fit-sum">
          <p><b>${hits.length}</b> asks I recognise <span>·</span> <b class="ok">${has.length}</b> with evidence on this page <span>·</span> <b class="gap">${gaps.length}</b> ${gaps.length === 1 ? 'gap' : 'gaps'}</p>
          <div class="fit-bar" aria-hidden="true">${segs}</div>
        </div>
        <div class="fit-cols">
          <div><h3>With evidence</h3><ul class="fit-list">${evid}</ul></div>
          <div><h3>Honest gaps</h3>${gaps.length ? `<ul class="fit-gaps">${gap}</ul>` : '<p class="fit-empty">None that I recognise.</p>'}
            <p class="fit-foot">I only match terms I recognise, so this isn't a score. Anything I missed? <a href="#contact">Ask me</a>.</p></div>
        </div>`;
      document.dispatchEvent(new CustomEvent('shn:layout'));
    }

    document.getElementById('fitRun').addEventListener('click', run);
    document.getElementById('fitSample').addEventListener('click', async () => {
      const tax = await load();
      ta.value = tax.sample;
      run();
    });
    out.addEventListener('click', (e) => {
      const b = e.target.closest('[data-goto]');
      if (!b) return;
      const el = document.querySelector(b.dataset.goto);
      if (!el) return;
      // open the card or method step that holds the evidence, then go there
      if (!(SHN.reveal && SHN.reveal(el))) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 2400);
    });
  });
})();
