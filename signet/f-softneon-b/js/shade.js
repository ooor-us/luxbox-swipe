// f-neon copy of f-world/js/shade.js; strength per box from themes.js (cheap boxes strongest, top boxes almost none).
// Text shade (master, 2026-11-10: "keep text readable without darkening the scene"). Soft dark glows drawn in the
// UI layer directly behind the text groups only (the Recently acquired row, the box name, the values row), so the
// room keeps its full light. Each theme sets how strong each glow is (js/themes.js SHADE); the strength follows the
// finger with the same smooth weight as p1's light mix. Off in ?parity=p1 and for any theme without a SHADE entry,
// so p1 itself is unchanged.
const REGIONS = {
  // design units (375 x 812 pt): centre x, centre y, half width, half height of the glow
  recent: { x: 187.5, y: 160, rx: 187.5, ry: 76, band: true },   // a full-width band: the row runs off both screen edges
  name: { x: 187.5, y: 466, rx: 260, ry: 92, soft: true },   // 2026-11-11: wide and light, no visible edge (the old glow read as a smudge)
  values: { x: 187.5, y: 662, rx: 260, ry: 80, soft: true },
};
const smooth = (t) => t * t * (3 - 2 * t);
const mod = (x, n) => ((x % n) + n) % n;

export function createShade({ stage, rows, shadeFor, enabled }) {
  const S = rows.map((r) => (enabled ? shadeFor(r) : null) || {});
  if (!S.some((s) => Object.keys(s).length)) return { update() {} };
  const els = {};
  for (const [k, g] of Object.entries(REGIONS)) {
    const d = document.createElement('div');
    Object.assign(d.style, { position: 'absolute', left: (g.x - g.rx) + 'px', top: (g.y - g.ry) + 'px', width: (2 * g.rx) + 'px', height: (2 * g.ry) + 'px',
      pointerEvents: 'none', opacity: '0',
      background: g.band ? 'linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.6) 30%, rgba(0,0,0,0.6) 60%, rgba(0,0,0,0.22) 82%, rgba(0,0,0,0))'
        : g.soft ? 'radial-gradient(closest-side, rgba(0,0,0,0.42), rgba(0,0,0,0.30) 30%, rgba(0,0,0,0.14) 62%, rgba(0,0,0,0.04) 85%, rgba(0,0,0,0) 100%)'
        : 'radial-gradient(closest-side, rgba(0,0,0,0.62), rgba(0,0,0,0.44) 55%, rgba(0,0,0,0) 100%)' });
    d.className = 'a fw-shade'; d.dataset.region = k;
    stage.ui.el.insertBefore(d, stage.ui.el.firstChild);   // under every text
    els[k] = d;
  }
  const last = {};
  return {
    update(position) {
      const n = rows.length, p = mod(position, n), i = Math.floor(p), j = (i + 1) % n, w = smooth(p - i);
      for (const k of Object.keys(els)) {
        const v = (S[i][k] || 0) * (1 - w) + (S[j][k] || 0) * w;
        const q = Math.round(v * 200) / 200;
        if (last[k] !== q) { last[k] = q; els[k].style.opacity = String(q); }
      }
    },
  };
}
