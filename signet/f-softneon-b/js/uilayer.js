// f-softneon-b UI layer bridge (ui/CONTRACT.md). The scene never depends on the UI: this module only publishes state.
//  - events on window: 'lux:box' (hero box changed), 'lux:progress' (swipe position, every frame it changes),
//    'lux:open' (swipe-to-open committed; nothing opens in the prototype)
//  - CSS variables on <html>, interpolated with the finger: --lux-sun, --lux-accent, --lux-leather, --lux-glow, --lux-t,
//    --lux-tier, and data-lux-box="<key>" for the box in front
//  - loads Soft Neon's own UI (ui/ui.css + ui/ui.js), or with ?ui=alt the UI chat's /f-ui2/softneon-b/alt.css + alt.js when they
//    exist (falls back to Soft Neon's own UI if alt.css is missing)
const hexRgb = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const mixRgb = (a, b, t) => a.map((x, k) => Math.round(x + (b[k] - x) * t));
const css = (c) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createLuxBridge({ rows, look, neon, stage }) {
  const n = rows.length, root = document.documentElement;
  const P = rows.map((r) => {
    const th = r.themeDef;
    return { sun: hexRgb(th.win.cols[0]), glow: hexRgb(th.win.glow || th.win.cols[0]), accent: hexRgb((th.signs && th.signs[0] && th.signs[0].col) || th.win.cols[2]),
      leather: hexRgb(r.colour), tier: th.tier };
  });
  const info = (k) => ({ index: k, id: rows[k].id, key: rows[k].key, name: rows[k].name + ' Box', price: rows[k].price, theme: rows[k].themeDef.name, tier: rows[k].themeDef.tier });
  let hero = -1, lastPos = NaN, lastMoving = null;
  const detail = { position: 0, i: 0, j: 1, t: 0, arrive: 0, moving: false };
  return {
    rows, info,
    frame(f) {
      const pos = f.position;
      if (pos === lastPos && !!f.moving === lastMoving) return; lastPos = pos; lastMoving = !!f.moving;
      const p = ((pos % n) + n) % n, i = Math.floor(p), t = p - i, j = (i + 1) % n, w = smooth(0.3, 1.0, t);
      const A = P[i], B = P[j];
      root.style.setProperty('--lux-sun', css(mixRgb(A.sun, B.sun, w)));
      root.style.setProperty('--lux-glow', css(mixRgb(A.glow, B.glow, w)));
      root.style.setProperty('--lux-accent', css(mixRgb(A.accent, B.accent, w)));
      root.style.setProperty('--lux-leather', css(mixRgb(A.leather, B.leather, w)));
      root.style.setProperty('--lux-t', t.toFixed(4));
      const k = look && look.S ? (look.S.side ? (look.S.i + 1) % n : look.S.i) : (Math.round(p)) % n;   // round 4: the same switch as the name and the button's price
      if (k !== hero) {
        hero = k; root.dataset.luxBox = rows[k].key; root.style.setProperty('--lux-tier', String(P[k].tier));
        root.style.setProperty('--lux-pin', css(P[k].accent));   // the hero's own pin: switches with the name, never a mix
        window.dispatchEvent(new CustomEvent('lux:box', { detail: info(k) }));
      }
      detail.position = pos; detail.i = i; detail.j = j; detail.t = t; detail.arrive = neon && neon.S ? neon.S.arrive ?? 0 : 0; detail.moving = !!f.moving;
      window.dispatchEvent(new CustomEvent('lux:progress', { detail }));
    },
    open(id) { const k = rows.findIndex((r) => r.id === id); window.dispatchEvent(new CustomEvent('lux:open', { detail: k >= 0 ? info(k) : { id } })); },
  };
}

const exists = (u) => fetch(u, { method: 'HEAD', cache: 'no-cache' }).then((r) => r.ok).catch(() => false);
function addCss(href, tag) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.dataset.luxUi = tag; document.head.appendChild(l); return new Promise((r) => { l.onload = l.onerror = r; }); }

export async function loadUILayer({ Q, base, rows, lux, stage }) {
  const api = { rows, info: lux.info, uiRoot: stage.ui.el, version: 'softneon-b', setPosition: (p) => stage.motion.jump(p) };
  window.__lux = api;
  let tag = 'own', cssUrl = base + 'ui/ui.css', jsUrl = base + 'ui/ui.js';
  if (Q.get('ui') === 'alt') {
    const altCss = new URL('/f-ui2/softneon-b/alt.css', location.href).href, altJs = new URL('/f-ui2/softneon-b/alt.js', location.href).href;
    if (await exists(altCss)) { tag = 'alt'; cssUrl = altCss; jsUrl = (await exists(altJs)) ? altJs : null; }
    else console.info('[f-softneon-b] ?ui=alt: /f-ui2/softneon-b/alt.css not found, using the Soft Neon UI');
  }
  if (Q.get('ui') === 'kit') return;   // the bare kit UI, for comparison
  document.documentElement.dataset.luxUi = tag;
  await addCss(cssUrl, tag);
  if (jsUrl) { try { const m = await import(jsUrl); if (m && typeof m.mount === 'function') await m.mount(api); } catch (e) { console.warn('[f-softneon-b] UI layer failed', e); } }
}
