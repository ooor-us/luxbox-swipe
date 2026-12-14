// Plug-in host. See ../f-world/CONTRACT.md (f-neon keeps the same contract) for the full contract; keep the two in step.
//
// A plug-in is an ES module in a sibling folder that exports mount(ctx), update(state) and destroy().
// World imports each module once, calls mount(ctx) once, update(state) every frame after the scene is posed and
// before it is drawn, and destroy() on page hide/unload. A missing module is skipped silently, a throwing one is
// switched off with a console warning, so the page always runs without plug-ins.

// f-neon: Motion's plug-in only (the swipe-to-open button, row field `button`); Top boxes' effects are not part of Neon Rain
export const DEFAULT_PLUGINS = ['../f-motion/plugin.js'];

export async function loadPlugins({ enabled, Q, base }) {
  if (!enabled) return [];
  const urls = [...DEFAULT_PLUGINS, ...Q.getAll('plugin')];
  const out = [];
  for (const u of urls) {
    const href = new URL(u, base).href;
    try {
      const head = await fetch(href, { method: 'HEAD', cache: 'no-cache' });
      if (!head.ok) continue;
      const mod = await import(href);
      if (typeof mod.mount !== 'function') { console.warn('[f-neon] plug-in has no mount():', u); continue; }
      out.push({ url: u, mod, alive: true });
    } catch (e) { console.warn('[f-neon] plug-in failed to load:', u, e); }
  }
  return out;
}

export function createHost(plugins) {
  const call = (p, fn, arg) => {
    if (!p.alive || typeof p.mod[fn] !== 'function') return;
    try { p.mod[fn](arg); } catch (e) { p.alive = false; console.warn(`[f-neon] plug-in ${p.url} ${fn}() threw; switched off`, e); }
  };
  return {
    list: plugins.map((p) => p.url),
    mount(ctx) { plugins.forEach((p) => call(p, 'mount', ctx)); },
    update(state) { plugins.forEach((p) => call(p, 'update', state)); },
    destroy() { plugins.forEach((p) => { call(p, 'destroy'); p.alive = false; }); },
  };
}
