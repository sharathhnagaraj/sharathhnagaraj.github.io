/*
  Visitor analytics (PostHog). Off until content.json has analytics.posthogKey.
  Add ?debug=1 to the URL to log every event to the console.
  Per-CV links: ?ref=<company> marks the whole visit with that source.
*/
(() => {
  'use strict';

  const REF_KEY = 'shn_ref';
  const params = new URLSearchParams(location.search);
  const debug = params.has('debug');
  const state = { enabled: false, ready: false, queue: [], ref: null, landing: location.pathname };

  function cleanRef(v) {
    return (v || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 48);
  }

  function readRef() {
    const fresh = cleanRef(params.get('ref') || params.get('utm_source'));
    try {
      if (fresh) localStorage.setItem(REF_KEY, fresh);
      return fresh || localStorage.getItem(REF_KEY) || null;
    } catch (e) {
      return fresh || null;
    }
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function track(event, props) {
    const payload = Object.assign({ page: location.pathname }, props || {});
    if (debug) console.info('[track]', event, payload);
    // Let the page show visitors exactly which events their visit produces (names only, never values).
    try { document.dispatchEvent(new CustomEvent('shn:track', { detail: { event, sent: state.enabled } })); } catch (e) { /* old browsers */ }
    if (!state.enabled) return;
    if (state.ready) window.posthog.capture(event, payload);
    else state.queue.push([event, payload]);
  }

  function identify(email, traits) {
    if (debug) console.info('[identify]', email, traits);
    if (!state.enabled || !email) return;
    const run = () => window.posthog.identify(email.toLowerCase(), traits || {});
    if (state.ready) run(); else state.queue.push(['__identify', run]);
  }

  /* ?me=1 once per device stops counting the owner's own visits; ?me=0 undoes it */
  function isOwner() {
    try {
      if (params.get('me') === '1') localStorage.setItem('shn_me', '1');
      if (params.get('me') === '0') localStorage.removeItem('shn_me');
      return localStorage.getItem('shn_me') === '1';
    } catch (e) { return false; }
  }

  state.ref = readRef();

  async function init(cfg) {
    const live = /\.github\.io$/.test(location.hostname) || params.has('track');
    if (!cfg || !cfg.posthogKey || !live || isOwner()) {
      if (debug) console.info('[analytics] not sending: ' + (!cfg || !cfg.posthogKey ? 'no PostHog key' : !live ? 'local preview (add ?track=1 to test)' : 'owner device (?me=0 to undo)'));
      return;
    }
    state.enabled = true;
    const host = cfg.posthogHost || 'https://us.i.posthog.com';
    try {
      await loadScript(host.replace('.i.posthog.com', '-assets.i.posthog.com') + '/static/array.js');
      window.posthog.init(cfg.posthogKey, {
        api_host: host,
        person_profiles: 'identified_only',
        capture_pageview: true,
        capture_pageleave: true,
        autocapture: true,
        enable_heatmaps: true,
        respect_dnt: true,
        session_recording: { maskAllInputs: true },
      });
      window.posthog.register({ cv_ref: state.ref || 'direct' });
      state.ready = true;
      for (const [e, p] of state.queue.splice(0)) {
        if (e === '__identify') p(); else window.posthog.capture(e, p);
      }
    } catch (err) {
      state.enabled = false;
      if (debug) console.warn('[analytics] PostHog failed to load', err);
    }
  }

  /* Clicks on anything with data-track="event_name" and data-track-* properties */
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('[data-track]');
    if (!el) return;
    const props = {};
    for (const [k, v] of Object.entries(el.dataset)) {
      if (k.startsWith('track') && k !== 'track') props[k.slice(5).toLowerCase()] = v;
    }
    track(el.dataset.track, props);
  }, true);

  /* Which sections hold attention, and for how long */
  function watchSections(sections) {
    const start = new Map();
    const totals = new Map();
    const flush = (id) => {
      const t = start.get(id);
      if (t == null) return;
      start.delete(id);
      const secs = (performance.now() - t) / 1000;
      if (secs < 1) return;
      totals.set(id, (totals.get(id) || 0) + secs);
      track('section_viewed', { section: id, seconds: Math.round(secs) });
    };
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        const id = en.target.id;
        if (en.isIntersecting) { if (!start.has(id)) start.set(id, performance.now()); }
        else flush(id);
      }
    }, { threshold: 0.35 });
    sections.forEach((s) => io.observe(s));
    const flushAll = () => [...start.keys()].forEach(flush);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAll(); });
    window.addEventListener('pagehide', flushAll);
  }

  /* Scroll depth milestones */
  function watchScrollDepth() {
    const marks = [25, 50, 75, 100];
    const hit = new Set();
    window.addEventListener('scroll', () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const pct = max > 0 ? (window.scrollY / max) * 100 : 100;
      for (const m of marks) {
        if (pct >= m - 1 && !hit.has(m)) { hit.add(m); track('scroll_depth', { percent: m }); }
      }
    }, { passive: true });
  }

  const status = () => ({ enabled: state.enabled, ready: state.ready, ref: state.ref, live: /\.github\.io$/.test(location.hostname) });
  window.SiteAnalytics = { init, track, identify, watchSections, watchScrollDepth, status, ref: () => state.ref };
})();
