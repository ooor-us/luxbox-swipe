// web-home round 21 (room chat): the live room's load state, for the page's UI (a quiet progress cue on the still).
//   window.LUXROOM.progress   0..1: the room's own loading (downloads, lighting, boxes, programs), 1 = live room on screen
//   window.LUXROOM.ready      a promise: the live room's first fitted, full-size frame is on screen (body.ready; the
//                             still starts its 0.4 s crossfade at that moment)
//   window.LUXROOM.warm       a promise: the neighbours and the swipe path are warm too (fully interactive, no stalls)
//   events on window: luxroom:progress { p }, luxroom:ready, luxroom:warm
(() => {
  let rdy, wrm; const L = window.LUXROOM = { progress: 0, isReady: false, isWarm: false, ready: new Promise((r) => (rdy = r)), warm: new Promise((r) => (wrm = r)) };
  const fire = (n, d) => dispatchEvent(new CustomEvent('luxroom:' + n, { detail: d }));
  const prog = (p) => { p = Math.min(1, p); if (p > L.progress) { L.progress = p; fire('progress', { p }); } };
  addEventListener('message', (e) => {
    const m = e.data; if (e.origin !== location.origin || !m || !m.luxroom) return;
    if (typeof m.p === 'number') prog(Math.min(m.p, 1) * 0.92);   // the last 8 %: the page fitting the room to the layout
    if (m.luxroom === 'warm' && !L.isWarm) { L.isWarm = true; fire('warm'); wrm(); }
  });
  const done = () => { if (L.isReady) return; L.isReady = true; prog(1); fire('ready'); rdy(); };
  const watch = () => { if (document.body.classList.contains('ready')) return done(); new MutationObserver((_, o) => { if (document.body.classList.contains('ready')) { o.disconnect(); done(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] }); };
  if (document.body) watch(); else addEventListener('DOMContentLoaded', watch);
})();
