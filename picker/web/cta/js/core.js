/* Lux.Box CTA lab: variant registry, shared parts and swipe behaviour.
   Plain scripts (no modules) so index.html also opens straight from disk. */
(function () {
  'use strict';

  const variants = [];
  const copy = { idle: 'Swipe to open for $50', done: 'Opening…' };
  let uid = 0;

  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  /* Figma "Icon / Back" (Star 2) arrow in its 20×20 box, metallic gradient. */
  function arrow() {
    const id = `cta-arrow-${++uid}`;
    return `<svg class="cta-arrow" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${id}" x1="8.2348" y1="25.7459" x2="22.6732" y2="21.2063" gradientUnits="userSpaceOnUse">
          <stop stop-color="#AAB8D2"/><stop offset=".3333" stop-color="#34363A"/>
          <stop offset=".6667" stop-color="#6C809D"/><stop offset="1" stop-color="#4D5258"/>
        </linearGradient>
      </defs>
      <path fill="url(#${id})" d="M8 2L8.1483 2.4921C9.2123 6.0242 11.9758 8.7877 15.5079 9.8517L16 10L15.5079 10.1483C11.9758 11.2123 9.2123 13.9758 8.1483 17.5079L8 18Z"/>
    </svg>`;
  }

  /* Standard swipe CTA: clipped body layers, optional unclipped layers on top,
     idle + done labels, knob. */
  function swipeButton({ body = '', over = '' } = {}) {
    return `
      <div class="cta-body">${body}</div>
      ${over}
      <span class="cta-label">${copy.idle}</span>
      <span class="cta-label cta-label--done" aria-hidden="true">${copy.done}</span>
      <span class="cta-knob" role="slider" tabindex="0" aria-label="${copy.idle}"
            aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">${arrow()}</span>`;
  }

  /* Per-mount context. Timers and listeners are torn down when the CTA remounts. */
  function createContext(root, getSpeed) {
    const timers = new Set();
    const cleanups = [];
    return {
      root,
      get speed() { return getSpeed(); },
      /* setTimeout that follows the slow-mo setting */
      wait(ms) {
        return new Promise((resolve) => {
          const t = setTimeout(() => { timers.delete(t); resolve(); }, ms / getSpeed());
          timers.add(t);
        });
      },
      listen(el, type, fn, opts) {
        el.addEventListener(type, fn, opts);
        cleanups.push(() => el.removeEventListener(type, fn, opts));
      },
      onCleanup(fn) { cleanups.push(fn); },
      destroy() {
        timers.forEach(clearTimeout);
        timers.clear();
        cleanups.splice(0).forEach((fn) => fn());
      },
    };
  }

  /* Drag to open. Progress lives in the --p custom property (0 → 1) on the CTA,
     so every layer can react to it; @property lets CSS spring it back. */
  function swipe(root, ctx) {
    const knob = root.querySelector('.cta-knob');
    if (!knob) return;
    const DONE_AT = 0.86;
    const HOLD_MS = 1800;
    let drag = null;

    const travel = () => root.clientWidth - 16 - knob.offsetWidth;
    const liveP = () => parseFloat(getComputedStyle(root).getPropertyValue('--p')) || 0;
    const setP = (p) => {
      root.style.setProperty('--p', p.toFixed(4));
      knob.setAttribute('aria-valuenow', String(Math.round(clamp(p, 0, 1) * 100)));
    };

    // Interaction ends the entrance; otherwise its animation would restart once
    // the nudge animation (same `animation` slot) is removed.
    const settle = () => root.classList.remove('is-entering', 'is-nudging');

    function complete() {
      settle();
      root.classList.add('is-done');
      setP(1);
      ctx.wait(HOLD_MS).then(() => {
        root.classList.remove('is-done');
        setP(0);
      });
    }

    ctx.listen(knob, 'pointerdown', (e) => {
      if (e.button !== 0 || root.classList.contains('is-done')) return;
      e.preventDefault();
      const p0 = clamp(liveP(), 0, 1);   // grab mid-spring without a jump
      settle();
      root.classList.add('is-dragging');
      setP(p0);
      knob.setPointerCapture(e.pointerId);
      drag = {
        id: e.pointerId,
        x0: e.clientX,
        p0,
        scale: root.getBoundingClientRect().width / root.offsetWidth || 1,
        lastX: e.clientX,
        lastT: e.timeStamp,
        v: 0,
      };
    });

    ctx.listen(knob, 'pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      setP(clamp(drag.p0 + (e.clientX - drag.x0) / drag.scale / travel(), 0, 1));
      const dt = e.timeStamp - drag.lastT;
      if (dt > 0) drag.v = (e.clientX - drag.lastX) / drag.scale / dt;   // px per ms
      drag.lastX = e.clientX;
      drag.lastT = e.timeStamp;
    });

    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const flick = drag.v > 0.6;
      drag = null;
      root.classList.remove('is-dragging');
      const p = parseFloat(root.style.getPropertyValue('--p')) || 0;
      if (p >= DONE_AT || (flick && p > 0.35)) complete();
      else setP(0);
    };
    ctx.listen(knob, 'pointerup', release);
    ctx.listen(knob, 'pointercancel', release);

    ctx.listen(knob, 'keydown', (e) => {
      if (!['Enter', ' ', 'ArrowRight', 'End'].includes(e.key)) return;
      e.preventDefault();
      if (!root.classList.contains('is-done')) complete();
    });

    // Tap on the track: a small nudge that hints the knob travels.
    ctx.listen(root, 'pointerdown', (e) => {
      if (e.target.closest('.cta-knob') || drag || root.classList.contains('is-done')) return;
      settle();
      void root.offsetWidth;
      root.classList.add('is-nudging');
    });
    ctx.listen(root, 'animationend', (e) => {
      if (e.animationName === 'cta-nudge') root.classList.remove('is-nudging');
    });
  }

  window.CTA = {
    variants,
    copy,
    register(v) { variants.push(v); },
    parts: { arrow, swipeButton },
    behaviors: { swipe },
    createContext,
  };
})();
