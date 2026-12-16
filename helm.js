/*
  Helm: the page as a heads-up display, with Shary (Sharath's AI system) as the assistant in front of you.

  - Boot: the faceplate closes, Shary's core assembles in a grid room, then docks into the orb. Once per browser
    session; any key, click, scroll or touch skips it. Reduced-motion visitors never see it. ?boot=1 forces it, ?boot=0 skips it.
  - Frame: scan lines, a reticle label that names what it's over, and target brackets on each section as it arrives.
    The visor, curved readouts and gaze tracking live in visor.js; Shary's core (the node sphere) in core.js.
  - Assistant: answers only from content.json and fit.json. No server, no API, no language model.
    What a visitor types never leaves the browser; analytics get the intent name only.
  - Voice out: off by default; the browser's own speech synthesis.
  - Voice in: ON HOLD (Sharath, 2026-12-15: under review; Shary reports on it Fri 18 Dec evening). Hidden for visitors;
    ?voice=1 turns it on for testing (remembered for the browser session). When on: the mic button (or V). Say "Shary, ..."
    then a question or a command ("go to projects", "scroll down", "open everything", "show yourself", "stop listening").
    The browser's speech service turns speech into text; this page keeps none of it, and analytics get the intent name only.
    The mic switches itself off after 90 quiet seconds.
  - "Show yourself": Shary's core, full screen, in a grid room.
*/
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const small = () => innerWidth < 768;
  const params = new URLSearchParams(location.search);
  const $ = (s, r = document) => r.querySelector(s);
  const store = {
    get: (k, s) => { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
    set: (k, v, s) => { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) { /* private mode */ } },
  };

  let SHN = null, D = null, FIT = null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const st = { voice: store.get('shn_voice') === '1', open: false, pinned: false, typing: 0, seen: new Set(), section: 'hero', booted: false };
  const track = (ev, props) => { if (SHN && SHN.A) SHN.A.track(ev, props); };

  /* ---------- small sound + voice (both behind the one Voice toggle) ---------- */
  let actx = null, voice = null;
  function blip(f = 880, ms = 40, vol = 0.025) {
    if (!st.voice || !actx) return;
    try {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(vol, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + ms / 1000);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + ms / 1000 + 0.02);
    } catch (e) { /* audio unavailable */ }
  }
  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    const vs = speechSynthesis.getVoices();
    const prefs = [/^Daniel/i, /Google UK English Male/i, /Arthur/i, /Oliver/i, /en-GB/i, /^en/i];
    for (const re of prefs) { const v = vs.find((x) => re.test(x.name) || re.test(x.lang)); if (v) return v; }
    return null;
  }
  if ('speechSynthesis' in window) speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', () => { voice = pickVoice(); });
  function speak(text) {
    if (!st.voice || !('speechSynthesis' in window) || !text) return;
    st.quietUntil = Date.now() + 60000;
    speechSynthesis.cancel();
    const said = text.replace(/~/g, 'about ').replace(/\$(\d[\d,.]*)\s*M\b/g, '$1 million dollars').replace(/(\d[\d,.]*)\s*M\+/g, '$1 million plus').replace(/ · /g, '. ').replace(/\bCV\b/g, 'C.V.');
    const u = new SpeechSynthesisUtterance(said);
    voice = voice || pickVoice();
    if (voice) u.voice = voice;
    u.lang = (voice && voice.lang) || 'en-GB'; u.rate = 1.04; u.pitch = 0.92;
    u.onstart = () => { if (dock) dock.classList.add('is-speaking'); coreMode(); };
    u.onboundary = () => { cores.forEach((c) => c.level(0.9)); };
    u.onend = u.onerror = () => { if (dock) dock.classList.remove('is-speaking'); st.quietUntil = Date.now() + 700; coreMode(); };
    speechSynthesis.speak(u);
  }

  /* ---------- boot ---------- */
  const forceBoot = params.get('boot') === '1';
  const wantBoot = forceBoot || (!reduce && params.get('boot') !== '0' && !store.get('shn_booted', true));
  const visitorName = () => {
    const hi = (params.get('hi') || '').replace(/[^A-Za-z0-9 &.-]/g, '').trim().slice(0, 30);
    return hi && SHN && SHN.A.ref() ? hi : '';
  };
  function ringsSvg(cls) {
    let ticks = '';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2, r1 = i % 5 ? 84 : 80, r2 = 88;
      ticks += `<line x1="${(100 + Math.cos(a) * r1).toFixed(1)}" y1="${(100 + Math.sin(a) * r1).toFixed(1)}" x2="${(100 + Math.cos(a) * r2).toFixed(1)}" y2="${(100 + Math.sin(a) * r2).toFixed(1)}"/>`;
    }
    return `<svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true">
      <g class="r-ticks">${ticks}</g>
      <circle class="r-dash" cx="100" cy="100" r="72"/>
      <circle class="r-arc" cx="100" cy="100" r="60"/>
      <circle class="r-arc2" cx="100" cy="100" r="48"/>
      <circle class="r-core" cx="100" cy="100" r="30"/>
    </svg>`;
  }
  let boot = null, bootCore = null;
  const cores = new Set();
  const mountCore = (canvas, o) => { if (!window.SharyCore || !canvas) return null; const c = SharyCore.mount(canvas, o); cores.add(c); return c; };
  function startBoot() {
    boot = document.createElement('div');
    boot.className = 'helm-boot';
    boot.setAttribute('aria-hidden', 'true');
    boot.innerHTML = `<div class="hb-room"><div class="hb-grid sky"></div><div class="hb-grid"></div></div>
      <div class="hb-core-wrap">${ringsSvg('hb-rings')}<canvas class="hb-core"></canvas></div>
      <div class="hb-core-label">SHARY</div>
      <ol class="hb-log"></ol><p class="hb-skip">Press any key to skip</p>
      <div class="hb-plate top"></div><div class="hb-plate bot"></div>`;
    document.body.appendChild(boot);
    document.documentElement.classList.add('helm-booting');
    const timers = [];
    // 1. the faceplate closes over the page
    requestAnimationFrame(() => requestAnimationFrame(() => boot && boot.classList.add('is-closing')));
    // 2. sealed: the grid room, and Shary's core assembling from scattered nodes
    timers.push(setTimeout(() => {
      if (!boot) return;
      boot.classList.add('is-sealed');
      blip(140, 120, 0.05);
      bootCore = mountCore($('.hb-core', boot), { nodes: 110, k: 4, pulses: 10, size: 0.36, assemble: true });
      if (bootCore) bootCore.mode('think');
    }, 460));
    const lines = [
      ['Visor', 'sealed'],
      ['Shary core', 'online'],
      ['Linking content.json', 'ok'],
      ['Agents on watch', '30+'],
      ['Every number labelled', 'ok'],
      ['Visitor', 'authorised'],
    ];
    const log = $('.hb-log', boot);
    lines.forEach(([k, v], i) => timers.push(setTimeout(() => {
      if (i === lines.length - 1 && visitorName()) v = visitorName() + ' team';
      log.insertAdjacentHTML('beforeend', `<li><span>${esc(k)}</span><i></i><b>${esc(v)}</b></li>`);
      blip(660 + i * 90, 30);
    }, 700 + i * 200)));
    timers.push(setTimeout(() => { if (bootCore) bootCore.mode('idle'); }, 1700));
    timers.push(setTimeout(() => finishBoot(false), 2500));
    const skip = (e) => { if (e.type === 'keydown' && (e.metaKey || e.ctrlKey)) return; finishBoot(true); };
    ['keydown', 'pointerdown', 'wheel', 'touchstart'].forEach((t) => addEventListener(t, skip, { once: true, passive: true }));
    boot._cleanup = () => { timers.forEach(clearTimeout); ['keydown', 'pointerdown', 'wheel', 'touchstart'].forEach((t) => removeEventListener(t, skip)); };
  }
  function finishBoot(skipped) {
    if (!boot || boot._done) return;
    boot._done = true;
    boot._cleanup();
    store.set('shn_booted', '1', true);
    track(skipped ? 'boot_skipped' : 'boot_done');
    // The core flies into the assistant orb: Shary docks in front of the visitor.
    const core = $('.hb-core-wrap', boot);
    const orb = dock && $('.hd-orb', dock);
    if (orb && core) {
      const a = core.getBoundingClientRect(), b = orb.getBoundingClientRect();
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      core.style.transform = `translate(${dx}px, ${dy}px) scale(${(b.width / a.width).toFixed(3)})`;
    }
    boot.classList.add('is-sealed', 'is-out');
    document.documentElement.classList.remove('helm-booting');
    setTimeout(() => {
      if (bootCore) { bootCore.destroy(); cores.delete(bootCore); bootCore = null; }
      if (boot) boot.remove();
      boot = null; booted();
    }, skipped ? 380 : 720);
  }

  /* ---------- frame ---------- */
  let frame = null, lock = null, reticle = null;
  function makeFrame() {
    frame = document.createElement('div');
    frame.className = 'helm-frame';
    frame.setAttribute('aria-hidden', 'true');
    frame.innerHTML = '<div class="hf-scan"></div>';
    document.body.appendChild(frame);
    lock = document.createElement('div');
    lock.className = 'helm-lock';
    lock.setAttribute('aria-hidden', 'true');
    lock.innerHTML = '<i></i><i></i><i></i><i></i><span class="hl-label"></span>';
    document.body.appendChild(lock);
    let raf = 0;
    addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!st.pinned && st.open && scrollY > innerHeight * 0.6 && document.activeElement !== input) setOpen(false, 'scroll');
      });
    }, { passive: true });
    if (fine) {
      reticle = document.createElement('div');
      reticle.className = 'helm-reticle';
      reticle.setAttribute('aria-hidden', 'true');
      document.body.appendChild(reticle);
      const HOVER = 'a, button, .chip, input, textarea, [data-kw]';
      let moved = false;
      addEventListener('pointermove', (e) => { moved = true; reticle.style.transform = `translate3d(${e.clientX + 38}px, ${e.clientY + 16}px, 0)`; }, { passive: true });
      document.addEventListener('pointerover', (e) => {
        const el = moved && e.target.closest && e.target.closest(HOVER);
        if (!el) { reticle.classList.remove('is-on'); return; }
        let t = el.getAttribute('data-reticle') || el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || el.value || '';
        t = t.replace(/\s+/g, ' ').trim();
        if (el.matches('input, textarea')) t = 'Input';
        reticle.textContent = (t.length > 26 ? t.slice(0, 25) + '…' : t) || 'Select';
        reticle.classList.add('is-on');
      });
    }
  }
  function lockOn(sec) {
    if (!lock || reduce) return;
    const h = sec.querySelector('.chapter-title, .section-title, h2, h1');
    if (!h) return;
    const r = h.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.width === 0) return;
    const pad = 12;
    Object.assign(lock.style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.width + pad * 2) + 'px', height: (r.height + pad * 2) + 'px' });
    const idx = [...document.querySelectorAll('main > section')].indexOf(sec) + 1;
    $('.hl-label', lock).textContent = `Target ${String(idx).padStart(2, '0')} · ${sec.dataset.name || sec.id}`;
    lock.classList.remove('is-on'); void lock.offsetWidth; lock.classList.add('is-on');
    blip(1180, 30, 0.018);
    clearTimeout(lock._t); lock._t = setTimeout(() => lock.classList.remove('is-on'), 1500);
  }

  /* ---------- assistant dock ---------- */
  let dock = null, log = null, chips = null, input = null, whisperEl = null, heardEl = null, orbCore = null, feedEl = null;
  const ICON_SPK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path class="w1" d="M15.5 8.5a5 5 0 010 7"/><path class="w2" d="M19 5a10 10 0 010 14"/></svg>';
  const ICON_MIC = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>';
  // Voice in is on hold: hidden unless ?voice=1 (then kept for the browser session). See the header.
  const VOICE_IN = (() => {
    const q = new URLSearchParams(location.search).get('voice');
    try { if (q === '1') sessionStorage.setItem('shn_voice_in', '1'); if (q === '0') sessionStorage.removeItem('shn_voice_in'); return sessionStorage.getItem('shn_voice_in') === '1'; } catch (e) { return q === '1'; }
  })();
  const SR = VOICE_IN ? (window.SpeechRecognition || window.webkitSpeechRecognition || null) : null;
  document.documentElement.classList.toggle('shary-voice', !!SR);
  function makeDock() {
    dock = document.createElement('section');
    dock.className = 'helm-dock';
    dock.setAttribute('aria-label', 'Shary, the assistant on this page');
    dock.innerHTML = `
      <div class="hd-panel" id="hdPanel">
        <header class="hd-head">
          <span class="hd-title"><b>SHARY</b><span>Sharath's AI system · answers from this page only</span></span>
          <button type="button" class="hd-btn hd-voice" aria-pressed="${st.voice}" title="Voice on or off">${ICON_SPK}<span class="sr-only">Voice</span></button>
          <button type="button" class="hd-btn hd-min" aria-label="Minimise the assistant">–</button>
        </header>
        <div class="hd-log" role="log" aria-live="polite"></div>
        <p class="hd-heard" aria-hidden="true"></p>
        <div class="hd-chips"></div>
        <form class="hd-form" autocomplete="off">
          <label class="sr-only" for="hdInput">Ask Shary about Sharath</label>
          <span class="hd-prompt" aria-hidden="true">›</span>
          <input id="hdInput" type="text" maxlength="4000" placeholder="Ask about his work, a skill, or a number">
          <kbd class="hd-kbd" aria-hidden="true">/</kbd>
          <button type="button" class="hd-mic" aria-pressed="false" aria-label="Talk to Shary by voice"${SR ? '' : ' hidden'}>${ICON_MIC}</button>
          <button type="submit" class="hd-send" aria-label="Ask">↵</button>
        </form>
      </div>
      <ol class="hd-feed" aria-hidden="true"></ol>
      <p class="hd-whisper" aria-hidden="true"></p>
      <div class="hd-row">
        <button type="button" class="hd-mic hd-mic-out" aria-pressed="false" aria-label="Talk to Shary by voice: say Shary, then your question" title="Voice: say “Shary, …” (V)"${SR ? '' : ' hidden'}>${ICON_MIC}</button>
        <button type="button" class="hd-orb has-core" aria-controls="hdPanel" aria-expanded="false" aria-label="Talk to Shary, the assistant">${ringsSvg('hd-rings')}<canvas class="hd-core" aria-hidden="true"></canvas></button>
      </div>`;
    document.body.appendChild(dock);
    log = $('.hd-log', dock); chips = $('.hd-chips', dock); input = $('#hdInput', dock); whisperEl = $('.hd-whisper', dock); heardEl = $('.hd-heard', dock); feedEl = $('.hd-feed', dock);
    orbCore = mountCore($('.hd-core', dock), { nodes: 44, k: 3, pulses: 3, size: 0.4, glow: false, seed: 11 });
    dock.querySelectorAll('.hd-mic').forEach((b) => b.addEventListener('click', () => { if (mic.on) micStop('button'); else micStart('button'); }));
    $('.hd-orb', dock).addEventListener('click', () => { setOpen(!st.open, 'orb'); if (st.open) { st.pinned = true; if (fine) input.focus({ preventScroll: true }); } });
    $('.hd-min', dock).addEventListener('click', () => setOpen(false, 'min'));
    $('.hd-voice', dock).addEventListener('click', () => setVoice(!st.voice));
    $('.hd-form', dock).addEventListener('submit', (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;
      input.value = '';
      ask(q, 'typed');
    });
    chips.addEventListener('click', (e) => { const b = e.target.closest('button[data-q]'); if (b) ask(b.dataset.q, 'chip', b.textContent); });
    log.addEventListener('click', (e) => { const b = e.target.closest('button[data-q]'); if (b) ask(b.dataset.q, 'chip', b.textContent); });
    dock.addEventListener('pointerenter', () => { st.pinned = true; });
    document.addEventListener('keydown', (e) => {
      const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); setOpen(true, 'key'); st.pinned = true; input.focus({ preventScroll: true }); }
      if ((e.key === 'v' || e.key === 'V') && !typing && !e.metaKey && !e.ctrlKey && !e.altKey && SR) { if (mic.on) micStop('key'); else micStart('key'); }
      if (e.key === 'Escape' && st.open && dock.contains(document.activeElement)) { setOpen(false, 'esc'); $('.hd-orb', dock).focus(); }
    });
  }
  function setOpen(v, why) {
    if (!dock || v === st.open) return;
    st.open = v;
    dock.classList.toggle('is-open', v);
    $('.hd-orb', dock).setAttribute('aria-expanded', String(v));
    if (v) { whisperEl.classList.remove('is-on'); track('assistant_opened', { via: why }); }
  }
  function setVoice(v, quiet) {
    st.voice = v;
    store.set('shn_voice', v ? '1' : '0');
    $('.hd-voice', dock).setAttribute('aria-pressed', String(v));
    track('assistant_voice', { on: v });
    if (v) {
      try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; }
      blip(990, 60);
      if (quiet) return;
      const last = log.querySelector('.hd-msg.ai:last-child');
      speak(last ? last.innerText : 'Voice on.');
    } else if ('speechSynthesis' in window) speechSynthesis.cancel();
  }
  function setChips(list) {
    chips.innerHTML = (list || []).map(([label, q]) => `<button type="button" class="chip hd-chip" data-q="${esc(q || label)}">${esc(label)}</button>`).join('');
  }
  function trimLog() { while (log.children.length > 8) log.firstElementChild.remove(); }
  function userSays(text) {
    log.insertAdjacentHTML('beforeend', `<p class="hd-msg me">${esc(text.length > 140 ? text.slice(0, 139) + '…' : text)}</p>`);
    trimLog();
  }
  function aiSays(html, next, spoken) {
    const el = document.createElement('div');
    el.className = 'hd-msg ai';
    log.appendChild(el); trimLog();
    const tmp = document.createElement('div'); tmp.innerHTML = html;
    const plain = tmp.innerText || tmp.textContent || '';
    speak(spoken || plain);
    clearInterval(st.typing);
    dock.classList.add('is-thinking'); coreMode();
    const done = () => { el.innerHTML = html; dock.classList.remove('is-thinking'); coreMode(); setChips(next); log.scrollTop = log.scrollHeight; };
    if (reduce || plain.length > 420) { done(); return; }
    let i = 0;
    st.typing = setInterval(() => {
      i += 3;
      el.textContent = plain.slice(0, i);
      log.scrollTop = log.scrollHeight;
      if (i >= plain.length) { clearInterval(st.typing); done(); }
    }, 16);
  }
  // Shary's corner never covers what you are reading: automatic bubbles and activity lines
  // only show where the page behind them is clear (replies to the visitor and the tour always show)
  const CONTENT = '.glass-card, p, li, h1, h2, h3, h4, a, button, input, textarea, img, .chip, .tech-tag, .proof-tile';
  // sample right up to the edges: a heading or card that clips only a corner still counts
  function covers(box, ys = [0.04, 0.5, 0.96]) {
    if (!box || !box.width || !box.height) return false;
    for (const fx of [0.03, 0.25, 0.5, 0.75, 0.97]) for (const fy of ys) {
      const hit = document.elementsFromPoint(box.left + box.width * fx, box.top + box.height * fy)
        .find((n) => n.closest && n.closest('main, footer'));
      if (hit && hit.closest(CONTENT)) return true;
    }
    return false;
  }
  function whisper(text, ms, action, auto) {
    if (!whisperEl || st.open || !text) return false;
    if (auto) {
      const prev = whisperEl.textContent;
      whisperEl.textContent = text;
      if (covers(whisperEl.getBoundingClientRect())) { whisperEl.textContent = prev; return false; }
      setTimeout(tuck, 1300); // cards may still be sliding in: look again once they settle
    }
    whisperEl._auto = !!auto;
    whisperEl.textContent = text;
    whisperEl.classList.remove('is-on', 'is-heard', 'is-action'); void whisperEl.offsetWidth; whisperEl.classList.add('is-on');
    whisperEl.onclick = null;
    if (action) {
      whisperEl.classList.add('is-action');
      whisperEl.onclick = () => { whisperEl.classList.remove('is-on', 'is-action'); whisperEl.onclick = null; action(); };
    }
    clearTimeout(whisperEl._t); whisperEl._t = setTimeout(() => { whisperEl.classList.remove('is-on', 'is-action'); whisperEl.onclick = null; }, ms || 4200);
    if (st.voice && !(window.speechSynthesis && speechSynthesis.speaking)) speak(text);
    return true;
  }

  /* ---------- Shary's core: every copy shows the same state ---------- */
  function coreMode() {
    const m = dock && dock.classList.contains('is-speaking') ? 'speak' : dock && dock.classList.contains('is-thinking') ? 'think' : mic.on ? 'listen' : 'idle';
    cores.forEach((c) => c.mode(m));
  }

  /* ---------- voice in: say "Shary, ..." ---------- */
  // Speech engines spell the name many ways; all of them wake Shary. The other assistant's name gets a polite correction.
  const WAKE = /\b(?:(?:hey|hi|hello|okay|ok|yo)[\s,]+)?(shary|shari|sharry|sharee|shaari|shaary|sharie|sherry|sheri|shery|cherie|cheri|shirley)\b[\s,.:;!?-]*/i;
  const WRONG = /\b(?:(?:hey|hi|hello|okay|ok)[\s,]+)?jarvis\b[\s,.:;!?-]*/i;
  const mic = { on: false, rec: null, openUntil: 0, idle: 0, restarts: 0, hinted: false, told: false };
  const speakingNow = () => !!(window.speechSynthesis && speechSynthesis.speaking) || Date.now() < (st.quietUntil || 0);
  function voiceState(state, text) {
    if (dock) dock.classList.toggle('is-listening', mic.on);
    document.dispatchEvent(new CustomEvent('shary:voice', { detail: { state, text: text || '' } }));
  }
  function micButtons(on) { if (dock) dock.querySelectorAll('.hd-mic').forEach((b) => b.setAttribute('aria-pressed', String(on))); }
  function heardShow(t) {
    if (heardEl) { heardEl.textContent = t; heardEl.classList.toggle('is-on', !!t); }
    if (!st.open && t && whisperEl) {
      whisperEl.textContent = `“${t}”`;
      whisperEl.classList.add('is-on', 'is-heard');
      clearTimeout(whisperEl._t); whisperEl._t = setTimeout(() => whisperEl.classList.remove('is-on', 'is-heard'), 2600);
    }
  }
  function armIdle() {
    clearTimeout(mic.idle);
    mic.idle = setTimeout(() => { if (!mic.on) return; micStop('idle'); whisper('Mic off after 90 quiet seconds. Press V or tap the mic to talk again.', 6000); }, 90000);
  }
  function micStart(via) {
    if (!SR || mic.on) return;
    let rec;
    try { rec = new SR(); } catch (e) { return; }
    mic.on = true; mic.rec = rec; mic.restarts = 0; mic.openUntil = Date.now() + 15000;
    rec.lang = /^en/i.test(navigator.language || '') ? navigator.language : 'en-US';
    rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      if (speakingNow()) return; // don't hear Shary's own voice
      let fin = '', mid = '';
      for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) fin += r[0].transcript; else mid += r[0].transcript; }
      if (mid) heard(mid, false);
      if (fin) heard(fin, true);
    };
    rec.onerror = (e) => {
      const tell = (t) => { setOpen(true, 'voice'); aiSays(t, NEXT.start()); };
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { micStop('blocked'); tell('The microphone is blocked for this page. Allow it in your browser, or type instead: press <kbd>/</kbd>.'); }
      else if (e.error === 'audio-capture') { micStop('no-mic'); tell('I can\'t find a microphone. Type instead: press <kbd>/</kbd>.'); }
      else if (e.error === 'network') { micStop('network'); tell('Your browser\'s speech service is unreachable right now. Type instead: press <kbd>/</kbd>.'); }
    };
    rec.onend = () => {
      if (!mic.on || mic.rec !== rec) return;
      if (mic.restarts++ < 40) { try { rec.start(); } catch (x) { micStop('ended'); } } else micStop('ended');
    };
    try { rec.start(); } catch (x) { mic.on = false; mic.rec = null; return; }
    if (!st.voice) setVoice(true, true);
    micButtons(true); armIdle(); voiceState('listening'); coreMode();
    track('voice_listen', { on: true, via });
    setOpen(true, 'voice');
    if (!mic.told) {
      mic.told = true;
      aiSays('Listening. Say <b>“Shary”</b>, then a question or a command: “go to projects”, “open everything”, “show yourself”, “stop listening”. Your browser\'s speech service turns speech into text; this page keeps none of it.', NEXT.voice, 'Listening. Say Shary, then your question.');
    } else aiSays('Listening.', NEXT.voice);
  }
  function micStop(why) {
    if (!mic.on) return;
    mic.on = false; clearTimeout(mic.idle);
    const rec = mic.rec; mic.rec = null;
    try { if (rec) rec.abort(); } catch (x) { /* already stopped */ }
    micButtons(false); heardShow(''); voiceState('off'); coreMode();
    track('voice_listen', { on: false, why });
  }
  function heard(raw, final) {
    const text = raw.trim();
    if (!text) return;
    armIdle();
    const w = text.match(WAKE) || text.match(WRONG);
    const wrong = !!w && !WAKE.test(text);
    if (!w && Date.now() > mic.openUntil) {
      if (final && !mic.hinted) { mic.hinted = true; whisper('Say “Shary” first, then your question.', 4000); }
      return;
    }
    const cmd = (w ? text.slice(w.index + w[0].length) : text).trim().replace(/[.!?]+$/, '');
    if (!final) { heardShow(cmd || text); voiceState('heard', cmd); return; }
    heardShow(''); voiceState('listening');
    mic.openUntil = Date.now() + 12000; // a follow-up within 12 seconds needs no name
    if (!cmd) { setOpen(true, 'voice'); blip(1100, 40); aiSays(wrong ? 'It\'s Shary. Yes?' : 'Yes?', NEXT.voice); return; }
    ask(cmd, 'voice', cmd, wrong ? 'It\'s Shary, but go on. ' : '');
  }

  /* ---------- "show yourself": Shary's core, full screen, in a grid room ---------- */
  let holo = null, holoCore = null, holoBack = null;
  function openHolo() {
    if (!holo) {
      holo = document.createElement('div');
      holo.className = 'helm-holo';
      holo.setAttribute('role', 'dialog');
      holo.setAttribute('aria-modal', 'true');
      holo.setAttribute('aria-label', 'Shary, shown as its core');
      holo.innerHTML = `<div class="hh-room" aria-hidden="true"><div class="hh-grid sky"></div><div class="hh-grid"></div></div>
        <div class="hh-stage" aria-hidden="true">${ringsSvg('hb-rings hh-rings')}<canvas class="hh-core"></canvas><ul class="hh-tags"></ul></div>
        <p class="hh-cap"><b>SHARY</b><span></span></p>
        <button type="button" class="hh-close">Close · Esc</button>`;
      document.body.appendChild(holo);
      $('.hh-close', holo).addEventListener('click', closeHolo);
      holo.addEventListener('click', (e) => { if (e.target === holo || (e.target.closest && e.target.closest('.hh-room'))) closeHolo(); });
      holo.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); closeHolo(); }
        if (e.key === 'Tab') { e.preventDefault(); $('.hh-close', holo).focus(); }
      });
    }
    const n = D.impact.length, secs = document.querySelectorAll('main > section[data-name]').length;
    const tags = [
      ['l', 'left:-6%;top:12%', 'Agents on watch', agentCount()],
      ['r', 'right:-6%;top:16%', 'Answers from', 'This page only'],
      ['l amber', 'left:-14%;top:47%', 'Runs in', 'Your browser'],
      SR ? ['r amber', 'right:-14%;top:51%', 'Voice', 'Say “Shary, …”'] : ['r amber', 'right:-14%;top:51%', 'Ask me', 'Press /'],
      ['l', 'left:-2%;top:80%', 'Numbers labelled', `${n} of ${n}`],
      ['r', 'right:-2%;top:83%', 'Sections mapped', String(secs)],
    ];
    $('.hh-tags', holo).innerHTML = tags.map(([c, pos, k, v]) => `<li class="${c}" style="${pos}">${esc(k)}<b>${esc(v)}</b></li>`).join('');
    const cap = `I'm the AI system Sharath built to run his own work: ${agentCount()} agents. Each node is a part of that system, each line a handoff, each spark work in flight.`;
    $('.hh-cap span', holo).textContent = cap;
    holoBack = document.activeElement;
    holo.classList.add('is-on');
    document.documentElement.classList.add('holo-open');
    if (!holoCore) holoCore = mountCore($('.hh-core', holo), { nodes: 150, k: 4, pulses: 14, size: 0.3, rings: true, assemble: true, seed: 3 });
    coreMode();
    setTimeout(() => $('.hh-close', holo).focus({ preventScroll: true }), 60);
    track('holo_opened');
  }
  function closeHolo() {
    if (!holo || !holo.classList.contains('is-on')) return;
    holo.classList.remove('is-on');
    document.documentElement.classList.remove('holo-open');
    setTimeout(() => { if (holoCore && !holo.classList.contains('is-on')) { holoCore.destroy(); cores.delete(holoCore); holoCore = null; } }, 500);
    if (holoBack && holoBack.focus) holoBack.focus({ preventScroll: true });
  }

  /* ---------- knowledge: everything comes from content.json / fit.json ---------- */
  const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[/^\d+$/.test(k) ? Number(k) : k]), o);
  const num = (m) => `${m.prefix || ''}${Number(m.value).toLocaleString('en-US')}${m.suffix || ''}`;
  const kindOf = (k) => (D.claimKinds && D.claimKinds[k]) || { label: k, text: '' };
  const go = (sel) => { const el = document.querySelector(sel); if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); };
  // When Shary takes you somewhere, it doesn't also narrate that section.
  const goSoon = (sel) => { const el = document.querySelector(sel), sec = el && el.closest('section'); if (sec) { st.seen.add(sec.id); feed(`Moving to ${sec.dataset.name || sec.id}`, 'ok', 4000); } setTimeout(() => { if (SHN && SHN.reveal && SHN.reveal(sel)) return; go(sel); }, 350); };
  const hasFit = () => !!document.getElementById('fit');
  const NEXT = {
    start: () => hasFit()
      ? [['Give me the tour', 'tour'], ['30-second version', 'quick version'], ['Check my job description', 'fit check'], ['His best work', 'best work'], ['Get his CV', 'cv']]
      : [['Give me the tour', 'tour'], ['What does he do?', 'about'], ['His best work', 'best work'], ['How was this built?', 'how was this built'], ['Get his CV', 'cv']],
    afterAbout: [['His best work', 'best work'], ['How does he work?', 'method'], ['Does he know SQL?', 'does he know SQL']],
    afterImpact: [['Show the case studies', 'projects'], ['How does he work?', 'method'], ['Get his CV', 'cv']],
    afterBuilt: [['Show yourself', 'show yourself'], ['X-ray this page', 'xray'], ['Meet the agents', 'agents'], ['His best work', 'best work']],
    voice: [['Go to projects', 'go to projects'], ['Open everything', 'open everything'], ['Show yourself', 'show yourself'], ['Stop listening', 'stop listening']],
    help: [['His best work', 'best work'], ['Does he know Power BI?', 'does he know power bi'], ['How does he work?', 'method'], ['Contact', 'contact']],
  };

  async function loadFit() {
    if (FIT) return FIT;
    try { const r = await fetch('fit.json', { cache: 'no-cache' }); FIT = await r.json(); } catch (e) { FIT = { skills: [] }; }
    FIT.skills.forEach((s) => { s._re = s.patterns.map((p) => { try { return new RegExp(p, 'i'); } catch (e) { return null; } }).filter(Boolean); });
    return FIT;
  }
  function evidenceText(path) {
    const v = get(D, path);
    if (v == null) return '';
    if (typeof v === 'string') return v;
    if (Array.isArray(v)) return 'Tools used: ' + v.join(', ');
    if (v.role && v.company) return `${v.role}, ${v.company}`;
    if (v.result && v.title) return `${v.title}: ${v.result}`;
    if (v.name && v.text) return `${v.name}: ${v.text}`;
    if (v.degree) return `${v.degree}, ${v.school}`;
    if (v.title && v.text) return `${v.title}: ${v.text}`;
    return '';
  }
  function anchorFor(path) {
    const [top, i] = path.split('.');
    const n = Number(i);
    const map = { experience: `#experience .xp-row[data-idx="${n}"]`, projects: `#projects .project-card[data-idx="${n}"]`, builds: `#builds .build-card[data-idx="${n}"]`, education: `#education .edu-card[data-idx="${n}"]`, leadership: `#education .lead-item[data-idx="${n}"]`, impact: `#impact [data-idx="${n}"]`, skills: '#skills' };
    if (top === 'method') {
      const step = Number(path.split('.')[2]);
      const ch = i === 'beliefs' ? (D.story.chapters.length - 1) : ((D.story && D.story.chapters) || []).findIndex((c) => c.step === step);
      return `#method [data-step="${Math.max(0, ch)}"]`;
    }
    return map[top] || '#hero';
  }
  function skillHits(text) {
    if (!FIT) return [];
    return FIT.skills.filter((s) => s._re.some((re) => re.test(text)));
  }
  const clip = (t, n = 170) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t);

  const INTENTS = [
    { id: 'private', re: /\b(phone|mobile|number to call|whats ?app|salary|ctc|pay|compensation|age|how old|address|notice period|availab\w*|relocat\w*|visa|married|religion|job ?hunt\w*)\b|\bopen to\b|\blooking for (a )?(new )?(job|role|opportunit)|\bnew (job|role|opportunit)|\bswitch(ing)? (jobs?|roles?|compan)/i,
      run: () => ({ say: `That's one for Sharath directly. Email <a href="mailto:${esc(D.person.email)}">${esc(D.person.email)}</a>.`, next: [['Contact', 'contact'], ['Get his CV', 'cv']] }) },
    { id: 'tour-stop', re: /^(stop|pause|stop the tour|end the tour|enough|that'?s enough)[\s.!]*$/i,
      run: () => { if (!tour.on) return null; tourStop('asked'); return { say: 'Tour paused. You\'re driving.', next: NEXT.start(), quiet: true }; } },
    { id: 'tour', re: /\b(tour|walk me through|show me around|guide me|auto-?pilot|take me through it|show me what you can do)\b/i,
      run: () => { setTimeout(() => tourStart('asked'), 250); return { say: 'Starting the tour. Any key, click or scroll hands control back to you.', next: NEXT.start(), quiet: true }; } },
    { id: 'resume', re: /^(continue|resume|keep going|go on|carry on|next)( the tour)?[\s.!]*$/i,
      run: () => { if (tour.on || tour.i === 0) return null; setTimeout(() => tourStart('resume', true), 250); return { say: 'Picking the tour back up.', next: NEXT.start(), quiet: true }; } },
    { id: 'listen-off', re: /^(?:please )?(?:stop listening|stop|mic off|go to sleep|sleep|that'?s all|goodbye|bye|turn off the mic(?:rophone)?)[\s.!]*$/i,
      run: () => { micStop('asked'); return { say: 'Mic off. Press V or tap the mic when you want me again.', next: NEXT.start(), quiet: true }; } },
    { id: 'listen-on', re: /\b(start listening|listen to me|mic on|turn on the mic(rophone)?|voice (mode|control|commands?)|hands[- ]free)\b/i,
      run: () => {
        if (!SR) return { say: 'Voice control isn\'t available here. Type instead: press <kbd>/</kbd>.', next: NEXT.start() };
        setTimeout(() => micStart('asked'), 50);
        return { say: 'Turning the mic on.', next: NEXT.voice };
      } },
    { id: 'core', re: /\b(show (me )?yourself|show me (you|your core)|your (core|face|form)|what do you look like|hologram|holo ?view|grid room)\b/i,
      run: () => { openHolo(); return { say: 'This is me. Each node is a part of Sharath\'s system, each line a handoff, each spark work in flight. Press Esc to close.', next: NEXT.afterBuilt }; } },
    { id: 'scroll', re: /^(?:scroll |go |move |page )?(down|up)(?: a bit| more| please)?$|^(next|previous|back)(?: section| page)?$/i,
      run: (q) => {
        const up = /\b(up|previous|back)\b/i.test(q);
        window.scrollBy({ top: (up ? -1 : 1) * innerHeight * 0.8, behavior: reduce ? 'auto' : 'smooth' });
        return { say: up ? 'Up.' : 'Down.', next: NEXT.start(), quiet: true };
      } },
    { id: 'top', re: /^(?:go |take me |scroll |jump )?(?:back )?(?:to )?(?:the )?(top|start|beginning|home)(?: page)?$/i,
      run: () => { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return { say: 'Back to the top.', next: NEXT.start(), quiet: true }; } },
    { id: 'step', re: /\b(next|previous|first|last) step\b|^step ([1-6]|one|two|three|four|five|six)$/i,
      run: (q) => {
        const tabs = [...document.querySelectorAll('#method .mt-tab')];
        if (!tabs.length) return null;
        const now = Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'));
        const words = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
        const m = q.match(/step ([1-6]|one|two|three|four|five|six)$/i);
        let n = m ? (Number(m[1]) || words[m[1].toLowerCase()]) - 1 : /next/i.test(q) ? now + 1 : /previous/i.test(q) ? now - 1 : /first/i.test(q) ? 0 : tabs.length - 1;
        n = Math.max(0, Math.min(tabs.length - 1, n));
        goSoon(`#method [data-step="${n}"]`);
        const s = D.method.steps[n] || {};
        return { say: `Step ${n + 1}: ${esc(s.key || s.title || '')}.`, next: NEXT.afterImpact, quiet: true };
      } },
    { id: 'fold', re: /\b(close|fold|collapse|hide) (all|everything|the cards|every card)\b|\bkeywords only\b/i,
      run: () => { const b = $('#detailToggle'); if (b && b.getAttribute('aria-pressed') === 'true') b.click(); return { say: 'Folded back to keywords.', next: NEXT.start(), quiet: true }; } },
    { id: 'hide', re: /^(close|hide|minimi[sz]e|dismiss)(?: (yourself|the panel|the chat|chat|it))?[\s.!]*$/i,
      run: () => { closeHolo(); setTimeout(() => setOpen(false, 'asked'), 900); return { say: 'Out of your way. Tap me any time.', next: NEXT.start() }; } },
    { id: 'goto', re: /\b(?:go|take me|jump|navigate|scroll|bring me)\b(?: (?:back|down|up))?(?: to)?(?: the| his)? (work|case studies|projects|skills|toolkit|agents|education|method|experience|contact)\b/i,
      run: (q) => {
        const w = q.match(/(work|case studies|projects|skills|toolkit|agents|education|method|experience|contact)\b/i)[1].toLowerCase();
        const id = { work: 'projects', 'case studies': 'projects', projects: 'projects', skills: 'skills', toolkit: 'skills', agents: 'builds', education: 'education', method: 'method', experience: 'experience', contact: 'contact' }[w];
        const sec = document.getElementById(id);
        if (!sec) return null;
        goSoon('#' + id);
        return { say: `${esc(sec.dataset.name || w)}.`, next: NEXT.start(), quiet: true };
      } },
    { id: 'suit', re: /\b(jarvis|iron ?man|tony stark|suit ?up)\b/i,
      run: () => { document.documentElement.classList.add('helm-max'); setTimeout(() => document.documentElement.classList.remove('helm-max'), 6000); return { say: 'Wrong assistant, but I\'ll take the compliment. Display at full power.', next: NEXT.start() }; } },
    { id: 'greet', re: /^(hi|hello|hey|hiya|yo|good (morning|afternoon|evening)|namaste)\b[\s!.]*$/i,
      run: () => ({ say: 'Hello. Ask me anything about Sharath\'s work. If it isn\'t on this page, I\'ll tell you so.', next: NEXT.start() }) },
    { id: 'thanks', re: /^(thanks|thank you|thx|cheers|great|nice|cool|awesome)[\s!.]*$/i, run: () => ({ say: 'Anytime.', next: NEXT.start() }) },
    { id: 'voice', re: /\b(voice|speak|talk to me|mute|unmute|sound)\b/i,
      run: (q) => { const off = /\b(off|mute|stop|quiet)\b/i.test(q); setVoice(!off); return { say: off ? 'Voice off.' : 'Voice on.', next: NEXT.start() }; } },
    { id: 'help', re: /\b(help|what can you do|commands|options|menu)\b|^\?$/i,
      run: () => ({ say: `Ask me about his roles, his numbers, any skill or tool, how he works, or how this page was built. I can also give you a one-minute tour, open his CV, X-ray the page, or take you anywhere on it. Press <kbd>/</kbd> to type${SR ? ', or tap the mic (or press <kbd>V</kbd>) and say “Shary, …”' : ''}.`, next: NEXT.help }) },
    { id: 'whoami', re: /\b(who|what) are you\b|\byour name\b|\bare you (an? )?(ai|bot|real|human)\b/i,
      run: () => ({ say: `I'm Shary, the AI system Sharath built to run his own work: ${esc(agentCount())} agents. Here I answer only from this page's content, inside your browser. Nothing you type is sent anywhere.`, next: NEXT.afterBuilt }) },
    { id: 'cv', re: /\b(cv|resume|résumé|download)\b/i,
      run: () => { window.open('cv.html', '_blank', 'noopener'); track('cv_opened', { from: 'assistant' }); return { say: 'Opening his one-page CV in a new tab. If nothing opened, <a href="cv.html" target="_blank" rel="noopener">here it is</a>.', next: [['Contact', 'contact'], ['His best work', 'best work']] }; } },
    { id: 'contact', re: /\b(contact|email|e-mail|mail|reach|linkedin|get in touch|message him|hire)\b/i,
      run: () => { goSoon('#contact'); return { say: `Email <a href="mailto:${esc(D.person.email)}">${esc(D.person.email)}</a> or <a href="${esc(D.person.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>. Taking you to Contact.`, next: [['Get his CV', 'cv'], ['30-second version', 'quick version']] }; } },
    { id: 'detail', re: /\b(full detail|open (all|everything)|expand (all|everything)|show (me )?everything|more detail)\b/i,
      run: () => { const b = $('#detailToggle'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); return { say: 'Every card is open. Press D to fold them back to keywords.', next: NEXT.start() }; } },
    { id: 'xray', re: /\b(x-?ray|under the hood|source|how (is|was) (this|the) (page|site) (built|made))\b/i,
      run: () => { if (!document.documentElement.classList.contains('xray')) { const b = $('#xrayToggle'); if (b) b.click(); } return { say: 'X-ray on. Every block now shows where its words come from and what it tracks. Press X to turn it off.', next: NEXT.afterBuilt }; } },
    { id: 'quick', re: /\b(30|thirty)[ -]?(second|sec)|quick version|tl;? ?dr|summary|short version|in brief|skim\b/i,
      run: () => { const b = $('#skimOpen'); if (b) b.click(); return { say: 'Here\'s the 30-second version.', next: NEXT.start() }; } },
    { id: 'fit', re: /\b(fit check|job description|\bjd\b|match (me|my|our)|fit for|right fit|check my|role fit)\b|^fit$/i,
      run: () => {
        if (hasFit()) { goSoon('#fit'); setTimeout(() => { const t = $('#fit textarea'); if (t) t.focus({ preventScroll: true }); }, 900); return { say: 'Paste the job description into the fit check. It stays in your browser. Or paste it here and I\'ll run it for you.', next: NEXT.start() }; }
        return { say: 'Paste a job description here and I\'ll tell you which asks have evidence on this page and which don\'t.', next: [['Does he know SQL?', 'does he know SQL'], ['His best work', 'best work']] };
      } },
    // Case studies come before the broad intents: "case study results" is about a case, not the Numbers list.
    { id: 'project-n', re: /\b(projects?|case(?:[- ]stud(?:y|ies))?|stud(?:y|ies))\b/i,
      run: (q) => {
        const n = pickProject(q), p = D.projects[n];
        if (!p) return null;
        goSoon(`#projects [data-idx="${n}"]`);
        const k = p.kicker ? `<span class="hd-ev">${esc(p.kicker)}</span><br>` : '';
        const more = D.projects.length > 1 ? [['Another case study', 'projects']] : [];
        return { say: `<b>${esc(p.title)}</b><br>${k}<b>Problem.</b> ${esc(p.problem)}<br><b>Approach.</b> ${esc(p.approach || '')}<br><b>Result.</b> ${esc(p.result)}`, next: more.concat([['Get his CV', 'cv']]) };
      } },
    { id: 'projects', re: /\b(projects?|case[- ]stud(?:y|ies)|portfolio)\b/i, run: () => projectList() },
    { id: 'agents', re: /\b(agents?|shary|kingdom|ai system|multi-?agent|this (site|page)|how (is|was) (this|it) built|built this|who (built|made|runs))\b/i,
      run: () => { goSoon('#builds'); return { say: `${esc(builtLine())} This page itself is plain files on GitHub Pages: no server, no API keys.`, next: NEXT.afterBuilt }; } },
    { id: 'method', re: /\b(how does he work|method|approach|process|framework|how he (works|thinks|solves))\b/i,
      run: () => { goSoon('#method [data-step="0"]'); const s = D.method.steps.map((x) => x.key || x.title); return { say: `Six steps, every time: ${s.map(esc).join(' → ')}. Tap any step on the page.`, next: NEXT.afterImpact }; } },
    { id: 'impact', re: /\b(best work|impact|results?|numbers|achievements?|proof|accomplish|metrics|wins|outcomes?)\b/i,
      run: () => {
        goSoon('#impact');
        const li = D.impact.map((m) => `<li><b>${esc(num(m))}</b> ${esc(m.title)} <span class="hd-kind k-${esc(m.kind)}">${esc(kindOf(m.kind).label)}</span></li>`).join('');
        return { say: `Every number is labelled for what it is:<ul class="hd-list">${li}</ul>Projected means an opportunity found, not money already in hand.`, next: NEXT.afterImpact };
      } },
    { id: 'experience', re: /\b(experience|career|jobs?|roles?|worked|work history|employers?|companies|exxon|aditya|birla|abhi)\b/i,
      run: () => {
        goSoon('#experience');
        const li = D.experience.map((x) => `<li><b>${esc(x.role)}</b>, ${esc(x.company)} <span>${esc(x.period)}</span></li>`).join('');
        return { say: `${D.experience.length} roles, newest first:<ul class="hd-list">${li}</ul>`, next: [['Case studies', 'projects'], ['His best work', 'best work']] };
      } },
    { id: 'projects', re: /\b(portfolio pieces|examples?)\b/i, run: () => projectList() },
    { id: 'education', re: /\b(education|degree|mba|pgdm|college|university|studied|qualification|gim|rvce)\b|\b(where|what) did he study\b/i,
      run: () => { goSoon('#education'); const li = D.education.map((e) => `<li><b>${esc(e.degree)}</b>, ${esc(e.school)} <span>${esc(e.period)}</span></li>`).join(''); return { say: `<ul class="hd-list">${li}</ul>`, next: NEXT.afterAbout }; } },
    { id: 'location', re: /\b(where (is he|does he live|based)|location|city|based in)\b/i,
      run: () => ({ say: `Based in ${esc(D.person.location)}.`, next: NEXT.start() }) },
  ];
  function projectList() {
    goSoon('#projects');
    return { say: `${D.projects.length} case studies, each with the problem, the approach and the result. Pick one:`, next: D.projects.map((p, i) => [p.title, 'project ' + (i + 1)]) };
  }
  // Which case study a question means: by number ("project 2", "case study 3"), by order ("the first one"), or by a word from its title or kicker.
  const ORD = { first: 0, one: 0, second: 1, two: 1, third: 2, three: 2, fourth: 3, four: 3, fifth: 4, five: 4, sixth: 5, six: 5 };
  const STOP = new Set(['about', 'there', 'their', 'which', 'study', 'studies', 'project', 'projects', 'case', 'cases', 'tell', 'show', 'open', 'more', 'what', 'with', 'from', 'that', 'this', 'into', 'hidden', 'process', 'result', 'results', 'approach', 'problem', 'work']);
  function pickProject(q) {
    const t = q.toLowerCase(), N = D.projects.length;
    let m = t.match(/\b(?:project|case(?:[- ]study)?|study|number|no\.?|#)\s*#?([1-9])\b/) || t.match(/^#?([1-9])$/);
    if (m) return Number(m[1]) - 1 < N ? Number(m[1]) - 1 : -1;
    m = t.match(/\b(first|second|third|fourth|fifth|sixth|one|two|three|four|five|six|last|latest)\b(?: (?:one|case|project|study))?/);
    if (m && /\b(case|project|stud)/.test(t)) return /last|latest/.test(m[1]) ? N - 1 : (ORD[m[1]] < N ? ORD[m[1]] : -1);
    const words = (t.match(/[a-z][a-z-]{3,}/g) || []).filter((w) => !STOP.has(w));
    let best = -1, top = 0;
    D.projects.forEach((p, i) => {
      const pw = `${p.title} ${p.kicker || ''}`.toLowerCase().match(/[a-z][a-z-]{3,}/g) || [];
      const score = words.filter((w) => pw.some((x) => x === w || (w.length >= 5 && (x.startsWith(w) || w.startsWith(x))))).length;
      if (score > top) { top = score; best = i; }
    });
    return best;
  }
  const SKILLS_GENERAL = /\b(skills?|tool ?kit|tools|tech ?stack|stack|technolog(y|ies)|what can he do)\b/i;
  const ABOUT = /\b(who is|about|introduce|tell me|what does he do|background|bio|sharath)\b|^about$/i;

  // The builds copy is in Sharath's first person; Shary retells it in its own voice.
  function builtLine() {
    const t = (D.builds[0] && D.builds[0].text) || '';
    const m = /^A team of (\S+) AI agents I designed and run every day(.*?)(?: It also keeps this site fresh\.)?$/.exec(t);
    if (m) return `I'm one of ${m[1]} AI agents Sharath designed and runs every day${m[2]} We also keep this page fresh.`;
    return `In his words: “${t}”`;
  }
  function agentCount() {
    const t = (D.builds[0] && D.builds[0].text) || '';
    const m = t.match(/(\d+\+?)\s*AI agents/i);
    return m ? m[1] : '30+';
  }

  function about() {
    const now = D.experience[0], before = D.experience.find((x, i) => i > 0 && !/intern/i.test(x.role));
    let s = `<b>${esc(D.person.name)}</b>: ${esc(D.person.roles.join(' · '))}. Now ${esc(now.role)} at ${esc(now.company)}.`;
    if (before) s += ` Before that, ${esc(before.role)} at ${esc(before.company)} (${esc(before.period)}).`;
    s += ` He also builds AI agents. I'm one of them.`;
    return { say: s, next: NEXT.afterAbout };
  }

  async function answer(q) {
    let text = q.trim();
    const named = text.replace(/^(?:(?:hey|hi|hello|ok|okay)[\s,]+)?shary\b[\s,.:;!?-]*/i, '');
    if (named && named !== text) text = named;
    // A pasted job description: run the fit check (or a short version of it here).
    if (text.length > 180) {
      await loadFit();
      if (hasFit()) {
        const t = $('#fit textarea'), b = [...document.querySelectorAll('#fit button')].find((x) => /check/i.test(x.textContent));
        if (t && b) { t.value = text; t.dispatchEvent(new Event('input', { bubbles: true })); b.click(); goSoon('#fit'); return { id: 'jd', say: 'Running the fit check on that. Results are on the page, and the text never leaves your browser.', next: NEXT.start() }; }
      }
      const hits = skillHits(text), has = hits.filter((s) => s.evidence.length), gaps = hits.filter((s) => !s.evidence.length);
      if (!hits.length) return { id: 'jd', say: 'I don\'t recognise any asks in that text, so I can\'t match it honestly.', next: NEXT.start() };
      return { id: 'jd', say: `I recognise ${hits.length} asks in that. ${has.length} have evidence on this page: ${has.slice(0, 8).map((s) => esc(s.label)).join(', ')}.${gaps.length ? ` Not in his record: ${gaps.map((s) => esc(s.label)).join(', ')}.` : ''}`, next: NEXT.afterImpact };
    }
    for (const it of INTENTS) {
      if (!it.re.test(text)) continue;
      // A specific tool beats a broad match ("does he know SQL" is a skill question, not "experience").
      if (['experience', 'projects', 'project-n', 'impact', 'method'].includes(it.id)) {
        await loadFit();
        if (skillHits(text).length && /\b(know|use|used|skill|experience (with|in)|worked (with|on)|familiar|proficient|can he|does he|has he)\b/i.test(text)) break;
      }
      const r = it.run(text);
      if (r) return Object.assign({ id: it.id }, r);
    }
    await loadFit();
    const hits = skillHits(text);
    if (hits.length) {
      const lines = hits.slice(0, 3).map((s) => {
        if (!s.evidence.length) return `<li><b>${esc(s.label)}</b>: not in his record.${s.note ? ' ' + esc(s.note) : ''}</li>`;
        return `<li><b>${esc(s.label)}</b>: yes. <span class="hd-ev">“${esc(clip(evidenceText(s.evidence[0])))}”</span>${s.note ? ' ' + esc(s.note) : ''}</li>`;
      }).join('');
      const first = hits.find((s) => s.evidence.length);
      if (first) goSoon(anchorFor(first.evidence[0]));
      return { id: 'skill', say: `<ul class="hd-list">${lines}</ul>`, next: [['Another skill', 'skills'], ['His best work', 'best work'], ['Get his CV', 'cv']] };
    }
    if (SKILLS_GENERAL.test(text)) {
      goSoon('#skills');
      const li = D.skills.groups.map((g) => `<li><b>${esc(g.title)}</b>: ${esc(g.items.slice(0, 5).join(', '))}</li>`).join('');
      return { id: 'skills', say: `<ul class="hd-list">${li}</ul>Ask about any tool and I'll show the evidence, or tell you it's missing.`, next: [['Does he know Python?', 'does he know python'], ['Power BI?', 'does he know power bi'], ['Six Sigma?', 'six sigma']] };
    }
    if (ABOUT.test(text)) return Object.assign({ id: 'about' }, about());
    return { id: 'unknown', say: 'That isn\'t in his record, and I won\'t guess. Try one of these:', next: NEXT.help };
  }

  // A tapped keyword: the evidence if fit.json has it, else where the page uses it, else an honest "listed only".
  async function keyword(k) {
    await loadFit();
    const hit = skillHits(k).find((s) => s.evidence.length);
    if (hit) {
      goSoon(anchorFor(hit.evidence[0]));
      return { id: 'keyword', say: `<b>${esc(k)}</b>: yes. <span class="hd-ev">“${esc(clip(evidenceText(hit.evidence[0])))}”</span>`, next: NEXT.afterImpact };
    }
    const lk = k.toLowerCase(), has = (v) => [].concat(v || []).some((t) => String(t).toLowerCase().includes(lk));
    const places = [];
    D.experience.forEach((x, i) => { if (has(x.tags) || has(x.highlights)) places.push({ sel: anchorFor('experience.' + i), where: `${x.role}, ${x.company}` }); });
    D.projects.forEach((p, i) => { if (has(p.tags) || has([p.approach, p.result])) places.push({ sel: anchorFor('projects.' + i), where: p.title }); });
    D.builds.forEach((b, i) => { if (has(b.tags) || has(b.text)) places.push({ sel: anchorFor('builds.' + i), where: b.name }); });
    if (places.length) {
      goSoon(places[0].sel);
      return { id: 'keyword', say: `<b>${esc(k)}</b> shows up in:<ul class="hd-list">${places.slice(0, 3).map((x) => `<li>${esc(x.where)}</li>`).join('')}</ul>`, next: NEXT.afterImpact };
    }
    return { id: 'keyword', say: `<b>${esc(k)}</b> is in his toolkit, but this page has no worked example of it. Ask him directly, or try another skill.`, next: [['Contact', 'contact'], ['His best work', 'best work']] };
  }

  async function ask(q, via, label, prefix) {
    st.pinned = true;
    const t0 = performance.now();
    const fq = feed(`Query · “${clip(label || q, 34)}”`);
    const r = await answer(q);
    const ms = Math.max(1, Math.round(performance.now() - t0));
    const src = 'content.json' + (FIT && /^(skill|keyword|jd|skills)$/.test(r.id) ? ' + fit.json' : '');
    fq.done(r.id);
    track('assistant_asked', { intent: r.id, via });
    const tmp = document.createElement('div'); tmp.innerHTML = (prefix || '') + r.say;
    const plain = (tmp.textContent || '').replace(/\s+/g, ' ').trim();
    if (r.quiet && !st.open) { whisper(plain, 3600); return; }
    setOpen(true, via);
    userSays(label || q);
    aiSays(`<span class="hd-trace">◉ ${esc(src)} · ${esc(r.id)} · ${ms} ms</span>${prefix || ''}${r.say}`, r.next, plain);
  }

  /* ---------- Shary at work: it shows what it's doing, points things out, and drives if you let it ---------- */
  function tuck() {
    if (feedEl) {
      // lines type themselves out leftwards, so judge the space a full line will take, not the letters so far
      // and judge each line on its own, with a little air above and below it
      const b = feedEl.getBoundingClientRect(), w = Math.max(b.width, Math.min(300, b.right - 20));
      const rows = [...feedEl.children].filter((li) => !li.classList.contains('is-out'));
      feedEl.classList.toggle('is-tucked', !tour.on && rows.some((li) => {
        const r = li.getBoundingClientRect();
        return covers({ left: b.right - w, top: r.top, width: w, height: r.height }, [-0.15, 0.5, 1.15]);
      }));
    }
    if (whisperEl && whisperEl._auto && whisperEl.classList.contains('is-on') && covers(whisperEl.getBoundingClientRect())) {
      whisperEl.classList.add('is-hush'); whisperEl.classList.remove('is-on', 'is-action'); whisperEl.onclick = null;
      setTimeout(() => whisperEl.classList.remove('is-hush'), 60);
    }
  }
  let tuckRaf = 0;
  // cards fade and slide in without scrolling, so keep looking while something of Shary's is showing
  setInterval(() => { if ((feedEl && feedEl.children.length) || (whisperEl && whisperEl._auto && whisperEl.classList.contains('is-on'))) tuck(); }, 100);
  addEventListener('scroll', () => { if (!tuckRaf) tuckRaf = requestAnimationFrame(() => { tuckRaf = 0; tuck(); }); }, { passive: true });
  function feed(text, status, ms) {
    if (!feedEl || !text || !st.booted) return { done() {} };
    const li = document.createElement('li');
    li.innerHTML = '<i class="f-dot"></i><span class="f-t"></span><b class="f-s"></b>';
    feedEl.appendChild(li);
    tuck();
    while (feedEl.children.length > 4) feedEl.removeChild(feedEl.firstElementChild);
    const tEl = li.querySelector('.f-t'), sEl = li.querySelector('.f-s');
    if (reduce) tEl.textContent = text;
    else { let i = 0; const iv = setInterval(() => { i += 2; tEl.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(iv); tuck(); } }, 12); }
    const done = (v) => { sEl.textContent = v == null ? 'ok' : String(v); li.classList.add('is-done'); tuck(); };
    if (status !== undefined) setTimeout(() => done(status), 260 + text.length * 6);
    setTimeout(() => { li.classList.add('is-out'); setTimeout(() => { if (li.parentNode) li.parentNode.removeChild(li); }, 500); }, ms || 6500);
    cores.forEach((c) => c.mode('think'));
    clearTimeout(feed._t); feed._t = setTimeout(coreMode, 900);
    return { done };
  }

  let callEl = null, callFor = null, callRaf = 0, callT = 0;
  function callout(el, text, ms) {
    if (!el || !text) return;
    if (!callEl) {
      callEl = document.createElement('div');
      callEl.className = 'sh-call';
      callEl.setAttribute('aria-hidden', 'true');
      callEl.innerHTML = '<i></i><i></i><i></i><i></i><span class="sc-tag"></span>';
      document.body.appendChild(callEl);
    }
    if (callFor && callFor !== el) callFor.classList.remove('sh-called');
    callFor = el;
    el.classList.add('sh-called');
    $('.sc-tag', callEl).textContent = text;
    callEl.classList.remove('is-on'); void callEl.offsetWidth; callEl.classList.add('is-on');
    const follow = () => {
      callRaf = 0;
      if (!callFor) return;
      const r = callFor.getBoundingClientRect(), p = 10;
      callEl.style.transform = `translate3d(${(r.left - p).toFixed(1)}px, ${(r.top - p).toFixed(1)}px, 0)`;
      callEl.style.width = (r.width + p * 2).toFixed(1) + 'px';
      callEl.style.height = (r.height + p * 2).toFixed(1) + 'px';
      callRaf = requestAnimationFrame(follow);
    };
    cancelAnimationFrame(callRaf); follow();
    clearTimeout(callT);
    callT = setTimeout(() => { callEl.classList.remove('is-on'); if (callFor) callFor.classList.remove('sh-called'); callFor = null; cancelAnimationFrame(callRaf); callRaf = 0; }, ms || 4800);
  }

  const achievedKeys = (x) => (x.keys || []).filter((k) => k.kind === 'achieved').map((k) => k.t);
  function bestRole() {
    let bi = 0, best = -1;
    D.experience.forEach((x, i) => { const c = achievedKeys(x).length; if (c > best) { best = c; bi = i; } });
    return bi;
  }
  function facts(id) {
    const n = (a) => (a || []).length;
    switch (id) {
      case 'hero': return `${n(D.impact)} numbers · ${n(D.impact)} labelled`;
      case 'method': return `${n(D.method.steps)} steps`;
      case 'experience': return `${n(D.experience)} roles · ${D.experience.reduce((a, x) => a + n(x.keys), 0)} keywords`;
      case 'projects': return `${n(D.projects)} case studies`;
      case 'builds': return `${agentCount()} agents · live map`;
      case 'skills': return `${n(D.skills.groups)} groups · ${D.skills.groups.reduce((a, g) => a + n(g.items), 0)} tools`;
      case 'education': return `${n(D.education)} degrees · ${n(D.leadership)} leadership`;
      case 'fit': return 'runs in your browser';
      case 'contact': return `${document.querySelectorAll('#contact .contact-card').length} ways to reach him`;
      default: return 'ok';
    }
  }
  function assistFor(id) {
    if (id === 'experience') {
      const bi = bestRole(), ks = achievedKeys(D.experience[bi]).slice(0, 2);
      if (ks.length) return { sel: `#experience .xp-row[data-idx="${bi}"]`, text: `Biggest results: ${ks.join(' · ')}` };
    }
    if (id === 'projects') {
      const i = D.projects.findIndex((p) => p.key && p.key.kind === 'achieved');
      if (i >= 0) return { sel: `#projects .project-card[data-idx="${i}"]`, text: `Delivered: ${D.projects[i].key.value} ${D.projects[i].key.label}` };
    }
    if (id === 'builds') return { sel: '#builds .build-card[data-idx="0"]', text: `${agentCount()} agents, running daily` };
    if (id === 'skills') return { sel: '#skills .skill-row', text: 'Tap any tool: I\'ll show the evidence' };
    if (id === 'contact') return { sel: '#contact .contact-card', text: 'Fastest: email' };
    return null;
  }
  const scanned = new Set();
  function scan(id) {
    if (!D || !st.booted || scanned.has(id)) return;
    scanned.add(id);
    const sec = document.getElementById(id);
    feed(`Scanning ${(sec && sec.dataset.name) || id}`, facts(id));
    if (tour.on) return;
    const a = assistFor(id);
    if (!a) return;
    setTimeout(() => {
      const el = document.querySelector(a.sel);
      if (!el || tour.on) return;
      const r = el.getBoundingClientRect();
      if (r.top > innerHeight * 0.85 || r.bottom < 60) return;
      callout(el, a.text);
    }, 1100);
  }

  // A long look at something gets a one-line readout: what it is, and what tapping it does.
  const dwelt = new WeakSet();
  let lastDwell = 0;
  function dwellLine(el) {
    const i = Number(el.dataset.idx);
    if (el.matches('.proof-tile')) {
      const m = D.impact[i]; if (!m) return null;
      const k = kindOf(m.kind);
      return { short: num(m), say: `${num(m)} ${m.title.toLowerCase()}. ${k.label}: ${k.text}` };
    }
    if (el.classList.contains('is-open')) return null;
    if (el.matches('.xp-row')) {
      const x = D.experience[i]; if (!x) return null;
      const n = achievedKeys(x).length;
      return { short: x.company, say: `${x.role}, ${x.company}. ${n ? `${n} achieved ${n > 1 ? 'results' : 'result'}. ` : ''}Tap for the full story.` };
    }
    if (el.matches('.project-card')) { const p = D.projects[i]; return p ? { short: p.title, say: `${p.title}: problem, approach and result inside. Tap to open.` } : null; }
    if (el.matches('.build-card')) { const b = D.builds[i]; return b ? { short: b.name, say: `${b.name}. Tap to open.` } : null; }
    if (el.matches('.skill-row')) return { short: el.dataset.card, say: `${el.dataset.card}: tap any tool and I'll show where he used it.` };
    return null;
  }
  document.addEventListener('shary:dwell', (e) => {
    const el = e.detail && e.detail.el;
    if (!D || !el || tour.on || dwelt.has(el)) return;
    dwelt.add(el);
    const t = dwellLine(el);
    if (!t) return;
    feed(`Reading · ${t.short}`, 'ok', 4500);
    if (st.open || Date.now() - lastDwell < 6000) return;
    if (el.classList.contains('is-open')) return;
    if (whisper(t.say, 5200, null, true)) lastDwell = Date.now();
  });

  // a click is the visitor taking over: Shary's passing bubble and activity lines step out of the way
  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || tour.on || !whisperEl || (e.target.closest && e.target.closest('.helm-dock'))) return;
    if (!whisperEl.classList.contains('is-action')) whisperEl.classList.remove('is-on');
    if (feedEl) [...feedEl.children].forEach((li) => li.classList.add('is-out'));
  }, { passive: true });

  /* the tour: Shary drives the page for a minute, using its own features */
  const tour = { on: false, i: 0, timer: 0, undo: [], later: [], ever: false };
  const TOUR_STOP = ['wheel', 'keydown', 'pointerdown', 'touchstart'];
  function tourSteps() {
    const steps = [];
    const kinds = {};
    D.impact.forEach((m) => { kinds[m.kind] = (kinds[m.kind] || 0) + 1; });
    const kindList = Object.keys(kinds).map((k) => `${kinds[k]} ${kindOf(k).label.toLowerCase()}`).join(', ');
    const pi = D.impact.findIndex((m) => m.kind === 'projected');
    steps.push({ sel: '#hero .hero-proof', name: 'Numbers', tag: 'Every number labelled', act: pi >= 0 ? `#hero [data-readout="${pi}"]` : null,
      say: `${D.impact.length} numbers, each labelled: ${kindList}.${pi >= 0 ? ' Projected means an opportunity found, not money already in hand.' : ''}`, ms: 7500 });
    const mk = D.method.steps.map((x) => x.key || x.title);
    steps.push({ sel: '#method [data-step="0"]', call: '#method .method-card', name: 'Method', tag: `${mk.length} steps`, play: true,
      say: `How he works, every time: ${mk.join(', ')}.`, ms: 7600 });
    const x0 = D.experience[0];
    steps.push({ sel: '#experience .xp-row[data-idx="0"]', name: 'Experience', tag: 'Now', say: `Now: ${x0.role}, ${x0.company}.`, ms: 5500 });
    const bi = bestRole(), xb = D.experience[bi], ach = achievedKeys(xb);
    if (bi !== 0 && ach.length) steps.push({ sel: `#experience .xp-row[data-idx="${bi}"]`, name: 'Experience', tag: 'Biggest results', say: `Before that, ${xb.role} at ${xb.company}: ${ach.join(', ')}.`, ms: 7500 });
    const pj = Math.max(0, D.projects.findIndex((p) => p.key && p.key.kind === 'achieved')), p = D.projects[pj];
    if (p) {
      const k = p.key;
      steps.push({ sel: `#projects .project-card[data-idx="${pj}"]`, name: 'Work', tag: k && k.kind ? kindOf(k.kind).label : 'Case study',
        say: `Case study: ${p.title}.${k ? ` ${k.value} ${k.label}${k.kind ? ` (${kindOf(k.kind).label.toLowerCase()})` : ''}.` : ''}`, ms: 7500 });
    }
    steps.push({ sel: '#builds .build-card[data-idx="0"]', name: 'Agents', tag: 'That\'s me', say: clip(builtLine(), 200), ms: 8000 });
    if ($('#xrayToggle')) steps.push({ sel: '#builds', name: 'X-ray', tag: 'X-ray', xray: true, say: 'And the page itself: X-ray shows where every word comes from and what it tracks. On for a moment.', ms: 6500 });
    const ev = FIT ? FIT.skills.filter((x) => x.evidence.length).slice(0, 5).map((x) => x.label) : D.skills.groups[0].items.slice(0, 5);
    steps.push({ sel: '#skills .skill-row', name: 'Skills', tag: 'Tap any tool', say: `Tools with worked evidence: ${ev.join(', ')}. Tap any one and I'll show where.`, ms: 7500 });
    if (hasFit()) steps.push({ sel: '#fit', name: 'Fit check', tag: 'Paste a job description', say: 'Paste a job description here and I\'ll match it against his record, inside your browser.', ms: 6500 });
    steps.push({ sel: '#contact .contact-card', name: 'Contact', tag: 'Fastest: email', say: 'That\'s the tour. Email or LinkedIn to reach him; his CV is right here.', ms: 6500 });
    return steps;
  }
  function tourUndo(all) {
    tour.later.forEach(clearTimeout); tour.later = [];
    tour.undo = tour.undo.filter((u) => { if (all || u.kind === 'xray') { try { u.fn(); } catch (x) { /* gone */ } return false; } return true; });
  }
  function tourInterrupt() { if (tour.on) tourStop('user'); }
  function tourStart(via, resume) {
    if (tour.on || !D) return;
    tour.on = true; tour.ever = true;
    if (!resume) tour.i = 0;
    tour.undo = []; tour.later = [];
    setOpen(false, 'tour');
    document.documentElement.classList.add('shary-tour');
    track('tour_started', { via, at: tour.i });
    feed('Autopilot', 'engaged');
    TOUR_STOP.forEach((t) => addEventListener(t, tourInterrupt, { passive: true, capture: true }));
    tour.timer = setTimeout(tourNext, 350);
  }
  function tourStop(why) {
    if (!tour.on) return;
    tour.on = false;
    clearTimeout(tour.timer);
    tourUndo(why === 'done');
    TOUR_STOP.forEach((t) => removeEventListener(t, tourInterrupt, { capture: true }));
    document.documentElement.classList.remove('shary-tour');
    track('tour_stopped', { why, at: tour.i });
    if (why === 'done') { tour.i = 0; feed('Tour', 'complete'); return; }
    feed('Autopilot', 'paused');
    whisper(`Tour paused: you're driving. Tap here${SR ? ' or say “Shary, continue”' : ''} to pick it up.`, 6000, () => tourStart('whisper', true));
  }
  function tourNext() {
    if (!tour.on) return;
    tourUndo(true);
    const steps = tourSteps();
    if (tour.i >= steps.length) { tourStop('done'); return; }
    const sp = steps[tour.i++];
    const el = document.querySelector(sp.sel);
    if (!el) { tourNext(); return; }
    const card = el.closest('.x-card'), wasOpen = !!(card && card.classList.contains('is-open'));
    if (!(SHN && SHN.reveal && SHN.reveal(sp.sel))) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    if (card && !wasOpen) tour.undo.push({ kind: 'card', fn: () => { if (card.classList.contains('is-open')) { const h = card.querySelector('.x-head'); if (h) h.click(); } } });
    feed(`Tour ${tour.i}/${steps.length} · ${sp.name}`, 'ok', 5000);
    track('tour_step', { n: tour.i, name: sp.name });
    tour.timer = setTimeout(() => {
      if (!tour.on) return;
      callout(document.querySelector(sp.call || sp.sel) || el, sp.tag, sp.ms - 600);
      if (sp.act) {
        const b = document.querySelector(sp.act);
        if (b && b.getAttribute('aria-expanded') !== 'true') {
          b.click();
          feed('Opening readout', 'ok', 4000);
          tour.undo.push({ kind: 'readout', fn: () => { if (b.getAttribute('aria-expanded') === 'true') b.click(); } });
        }
      }
      if (sp.play) {
        for (let n = 1; n < D.method.steps.length; n++) {
          tour.later.push(setTimeout(() => { if (tour.on && SHN && SHN.reveal) SHN.reveal(`#method [data-step="${n}"]`, true); }, n * 1150));
        }
      }
      if (sp.xray) {
        const b = $('#xrayToggle');
        if (b && !document.documentElement.classList.contains('xray')) {
          b.click();
          feed('X-ray', 'on', 5000);
          tour.undo.push({ kind: 'xray', fn: () => { if (document.documentElement.classList.contains('xray')) b.click(); } });
        }
      }
      whisper(sp.say, sp.ms);
      tourWait(sp.ms);
    }, 800);
  }
  function tourWait(ms) {
    const t0 = Date.now();
    const check = () => {
      if (!tour.on) return;
      const talking = window.speechSynthesis && speechSynthesis.speaking;
      if ((Date.now() - t0 >= ms && !talking) || Date.now() - t0 > ms + 9000) tourNext();
      else tour.timer = setTimeout(check, 300);
    };
    tour.timer = setTimeout(check, Math.min(ms, 3000));
  }

  // after the greeting: a short burst of real work, then a nudge if the visitor sits still
  function bootFeed() {
    const secs = document.querySelectorAll('main > section[data-name]').length, cards = document.querySelectorAll('.x-card').length, n = D.impact.length;
    const lines = [['Indexing content.json', `${secs} sections · ${cards} cards`], ['Checking number labels', `${n}/${n}`], ['Loading fit.json', null]].concat(SR ? [['Microphone', 'ready · press V']] : []);
    lines.forEach(([t, v], i) => setTimeout(() => {
      if (v === null) { const f = feed(t); loadFit().then((F) => f.done(`${((F && F.skills) || []).length} skills`)); } else feed(t, v);
    }, 1200 + i * 650));
    setTimeout(() => scan(st.section || 'hero'), 1200 + lines.length * 650);
  }
  let lastAct = Date.now(), nudges = 0, lastNudge = 0, lastIdleFeed = 0;
  ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach((t) => addEventListener(t, () => { lastAct = Date.now(); }, { passive: true }));
  setInterval(() => {
    if (!st.booted || tour.on || st.open || document.hidden || (holo && holo.classList.contains('is-on'))) return;
    const idle = Date.now() - lastAct, now = Date.now();
    if (idle > 15000 && nudges < 2 && now - lastNudge > 45000) {
      const shown = !tour.ever
        ? whisper(`Sit back: tap here and I'll walk you through it in a minute${SR ? ', or say “Shary, tour”' : ''}.`, 8000, () => tourStart('nudge'), true)
        : whisper('Tap here and I\'ll open every card for you.', 7000, () => { const b = $('#detailToggle'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); feed('Opening every card', 'ok'); }, true);
      if (shown) { lastNudge = now; nudges++; }
    } else if (idle > 9000 && now - lastIdleFeed > 30000) {
      lastIdleFeed = now;
      feed('Standing by', mic.on ? 'listening' : 'ready', 5000);
    }
  }, 2000);

  /* ---------- section narration ---------- */
  function narrate(id, name) {
    if (st.seen.has(id)) return;
    st.seen.add(id);
    const lines = {
      method: 'Six steps, mess to machine. Tap any step.',
      experience: `${D.experience.length} roles. Tap one to open it.`,
      projects: 'Tap a case for the problem, approach and result.',
      builds: 'This is where I live. Tap any agent.',
      skills: 'Tap any skill and I\'ll show the evidence.',
      education: 'Two degrees: business and computer science.',
      fit: 'Paste a job description. It never leaves your browser.',
      contact: 'Email or LinkedIn. His CV is here too.',
    };
    let t = lines[id];
    if (id === 'education' && D.education.length !== 2) t = '';
    if (t) whisper(t, undefined, null, true);
  }

  /* ---------- wiring ---------- */
  function greet() {
    const v = visitorName();
    const h = new Date().getHours();
    const part = h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const back = store.get('shn_greeted');
    let s;
    if (v) s = `${part}, ${esc(v)} team. I'm Shary, Sharath's AI. 30-second version, or a check against your job description?`;
    else if (back) s = `Welcome back. Ask me anything${small() ? '' : ' (press <kbd>/</kbd>)'}.`;
    else s = `${part}. I'm Shary, Sharath's AI. Ask me anything, or tap any keyword on the page.`;
    store.set('shn_greeted', '1');
    // The panel stays shut: the page leads with keywords, and Shary waits to be asked.
    setChips(NEXT.start());
    log.insertAdjacentHTML('beforeend', `<div class="hd-msg ai">${s}</div>`);
    const hello = () => whisper(v ? `${v} team: I'm Shary. Tap here for a one-minute tour.` : small() ? 'I\'m Shary. Tap for a one-minute tour.' : `I'm Shary. Tap here and I'll show you around${SR ? ', or say “Shary, tour”' : ''}.`, small() ? 6500 : 9000, () => tourStart('greeting'), true);
    // the greeting follows the same rule as every automatic bubble: only on a clear patch of page.
    // If its corner is on content (phones, mostly), it tries again at the next few sections; phones also skip the top.
    let tries = 0, greeted = false;
    const greet = () => (greeted = greeted || hello());
    const retry = (e) => {
      if (tour.ever || ++tries > 6) { document.removeEventListener('shn:section', retry); return; }
      if (small() && e && e.detail && e.detail.id === 'hero') return;
      setTimeout(() => { if (!tour.ever && !greeted && greet()) document.removeEventListener('shn:section', retry); }, 900);
    };
    if ((small() && (st.section || 'hero') === 'hero') || !greet()) document.addEventListener('shn:section', retry);
    bootFeed();
  }
  function booted() { st.bootDone = true; maybeStart(); }
  function maybeStart() {
    if (st.booted || !st.bootDone || !D) return;
    st.booted = true;
    document.documentElement.classList.add('helm-on');
    setTimeout(greet, 250);
  }

  // Build the frame and dock as soon as this script runs, so the boot can dock into the orb.
  makeFrame();
  makeDock();
  if (wantBoot) startBoot();

  document.addEventListener('shn:rendered', (e) => { SHN = e.detail; D = SHN.data; });
  // every tool and skill chip on the page is a question for Shary
  document.addEventListener('click', async (e) => {
    const b = e.target.closest && e.target.closest('[data-kw]');
    if (!b || !D) return;
    const k = b.dataset.kw;
    st.pinned = true;
    setOpen(true, 'keyword');
    userSays(`${k}?`);
    const r = await keyword(k);
    track('assistant_asked', { intent: r.id, via: 'keyword' });
    aiSays(r.say, r.next);
  });
  document.addEventListener('shn:ready', () => {
    if (!D) return;
    if (!wantBoot) st.bootDone = true;
    maybeStart();
    if ('requestIdleCallback' in window) requestIdleCallback(() => loadFit()); else setTimeout(loadFit, 2000);
  });
  document.addEventListener('shn:section', (e) => {
    const { id, name } = e.detail;
    st.section = id;
    const sec = document.getElementById(id);
    if (sec && id !== 'hero') { lockOn(sec); if (D && !tour.on) narrate(id, name); }
    if (D) scan(id);
  });
})();
