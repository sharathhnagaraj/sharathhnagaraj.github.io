/*
  Agents roster: the public snapshot of Shary's Kingdom (kingdom.json), drawn as rings.
  kingdom.json is produced by tools/export_kingdom.py: whitelist only (name, title, ring,
  public role, built/planned). No notes, needs, missions or health states ever reach the site.
*/
(() => {
  'use strict';
  const RING_COLORS = ['#FBBF24', '#67E8F9', '#FB7185', '#22D3EE', '#94A3B8', '#38BDF8', '#34D399', '#FB923C'];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('shn:rendered', async (ev) => {
    const SHN = ev.detail, esc = SHN.esc;
    const host = document.getElementById('agentsHost');
    if (!host) return;
    let K;
    try {
      const r = await fetch('kingdom.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      K = await r.json();
    } catch (e) { host.remove(); return; }

    const rings = K.rings || [];
    if (SHN.scene && SHN.scene.setRoster) SHN.scene.setRoster(rings.map((r) => Math.max(1, r.agents.length)));
    const all = [];
    const ringHtml = rings.map((ring, k) => {
      const color = RING_COLORS[k % RING_COLORS.length];
      const r = 0.16 + k * 0.118;   // diameter as a fraction of the map
      const n = ring.agents.length;
      const dots = ring.agents.map((a, j) => {
        const ang = (j / n) * Math.PI * 2 + k * 0.6 - Math.PI / 2;
        const x = 50 + Math.cos(ang) * 50, y = 50 + Math.sin(ang) * 50;
        all.push(a);
        const cls = `agent-dot is-${esc(a.state)}${a.id === 'shary' ? ' is-chief' : ''}`;
        return `<button type="button" class="${cls}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;--c:${color}" data-agent="${esc(a.id)}" aria-label="${esc(a.name)}, ${esc(a.title)}. ${esc(a.role)}"></button>`;
      }).join('');
      const size = (r * 100).toFixed(2);
      return `<div class="agent-ring" style="width:${size}%;height:${size}%;--c:${color};--dur:${(90 + k * 25)}s;--dir:${k % 2 ? 'reverse' : 'normal'}" data-ring="${esc(ring.id)}">${dots}</div>`;
    }).join('');
    const d = K.dragon;
    if (d) all.push(d);

    // keyword legend: ring name and count; what the ring does is on hover
    const legend = rings.map((ring, k) => `<li style="--c:${RING_COLORS[k % RING_COLORS.length]}" title="${esc(ring.kind)}"><span class="sw" aria-hidden="true"></span><b>${esc(ring.label)}</b><span class="sr-only">${esc(ring.kind)}</span><em>${ring.agents.length}</em></li>`).join('');
    const exported = K.exported ? SHN.fmtDate(K.exported.slice(0, 10)) : '';

    host.innerHTML = `
      <div class="agents-layout">
        <div class="agents-map-wrap">
          <div class="agents-map${reduce ? ' is-still' : ''}" role="group" aria-label="Shary's agents, in rings">
            ${ringHtml}
            ${d ? `<div class="agent-orbit"><button type="button" class="agent-dot is-dragon" data-agent="${esc(d.id)}" aria-label="${esc(d.name)}, ${esc(d.title)}. ${esc(d.role)}"><span aria-hidden="true">◆</span></button></div>` : ''}
          </div>
          <p class="agents-hint">Point at, tap or tab to any dot.</p>
        </div>
        <div class="agents-side">
          <p class="agents-count"><b>${K.counts.built}</b> agents built <span>·</span> <b>${K.counts.planned}</b> planned <span>·</span> <b>${K.counts.rings}</b> rings</p>
          <div class="agent-card" aria-live="polite" id="agentCard"></div>
          <ul class="agents-legend">${legend}</ul>
          <p class="agents-src">From Shary's live map, public fields only · ${esc(exported)}. <button type="button" class="link-btn" data-xray-open data-track="xray_opened" data-track-from="agents">See what they did to this page</button></p>
        </div>
      </div>`;

    document.dispatchEvent(new CustomEvent('shn:layout'));
    const card = host.querySelector('#agentCard');
    const byId = Object.fromEntries(all.map((a) => [a.id, a]));
    const ringOf = Object.fromEntries(rings.map((r) => [r.id, r]));
    let pinned = null;
    const show = (id) => {
      const a = byId[id];
      if (!a) return;
      const ring = ringOf[a.ring];
      const where = a.ring === 'sky' ? 'Watches every ring' : `${ring ? ring.label : ''} · ${ring ? ring.kind : ''}`;
      const state = a.state === 'planned' ? 'Planned' : a.state === 'human' ? 'Human' : 'Built';
      card.innerHTML = `<span class="agent-state is-${esc(a.state)}">${state}</span><h4>${esc(a.name)}</h4><p class="agent-title">${esc(a.title)} <span>· ${esc(where)}</span></p><p class="agent-role">${esc(a.role)}</p>`;
      host.querySelectorAll('.agent-dot').forEach((b) => b.classList.toggle('is-on', b.dataset.agent === id));
    };
    show('shary');
    const seen = new Set();
    host.addEventListener('pointerover', (e) => { const b = e.target.closest('.agent-dot'); if (b && !pinned) show(b.dataset.agent); });
    host.addEventListener('focusin', (e) => { const b = e.target.closest('.agent-dot'); if (b) show(b.dataset.agent); });
    host.addEventListener('click', (e) => {
      const b = e.target.closest('.agent-dot');
      if (!b) return;
      pinned = pinned === b.dataset.agent ? null : b.dataset.agent;
      show(b.dataset.agent);
      if (!seen.has(b.dataset.agent)) { seen.add(b.dataset.agent); SHN.A.track('agent_inspected', { agent: b.dataset.agent }); }
    });
    host.addEventListener('pointerleave', () => { if (!pinned) show('shary'); });
  });
})();
