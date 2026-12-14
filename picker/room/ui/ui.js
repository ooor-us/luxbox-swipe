// f-sun · Sunlit Window home UI (CONTRACT.md). export default mount(api) -> { hide(mode), textRects() }.
// Same information and layout logic as the home today; restyled as a jewellery window in daylight.
// The open control follows the finger 1:1, commits past 60 % of the track (or a quick fling past 35 %), springs back
// otherwise. A tap anywhere never opens a box.
export default function mount(api) {
  const { root, data, icons } = api;
  const page = document.createElement('div'); page.className = 'su-page'; root.appendChild(page);
  const mask = (u) => `url('${u}')`;
  root.style.setProperty('--chev', mask(icons.chevron));
  // knob glyph: a chevron with a fainter one behind it (reads as 'slide this way', critic r1)
  root.style.setProperty('--chev2', mask('data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16"><path d="M14 2l6 6-6 6" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 2l6 6-6 6" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')));
  page.innerHTML = `
    <div class="su-shade-top"></div><div class="su-shade-bot"></div><div class="su-name-shade"></div>
    <div class="su-status" data-region="header"><span data-region="header" data-role="primary">9:41</span>
      <span><i style="--m:${mask(icons.cellular)}"></i><i style="--m:${mask(icons.wifi)}"></i><span class="su-batt"></span></span></div>
    <div class="su-head">
      <button class="su-ic su-glass" aria-label="Menu"><span style="--m:${mask(icons.menu)}"></span></button>
      <button class="su-ic su-glass" aria-label="Gifts"><span style="--m:${mask(icons.gift)}"></span></button>
      <button class="su-bal su-glass" aria-label="Balance, add funds"><span data-region="header" data-role="primary">${data.balance}</span><span class="su-plus"><span style="--m:${mask(icons.plus)}"></span></span></button>
      <button class="su-ava su-glass" aria-label="Profile"><img alt="" src="${data.avatar}"></button>
    </div>
    <p class="su-recent-t" data-region="recent" data-role="secondary">Recently acquired</p>
    <div class="su-recent">${data.recent.map((r) => `<div class="su-chip su-glass"><img alt="" src="${r.img}"><div><p class="a" data-region="recent" data-role="secondary">${r.t}</p><p class="b" data-region="recent" data-role="primary">${r.p}</p></div></div>`).join('')}</div>
    <div class="su-name"><h1 data-region="name" data-role="primary"><span class="tx"></span><span class="gl" aria-hidden="true"></span></h1></div>
    <p class="su-line" data-region="name" data-role="secondary"></p>
    <div class="su-cards">${data.cards.map((c) => `<div class="su-card su-glass"><img alt="" src="${c.img}"><div><p class="n" data-region="cards" data-role="secondary">${c.n}</p><p class="p" data-region="cards" data-role="primary">${c.p}</p></div></div>`).join('')}
      <button class="su-all su-glass" aria-label="View all watches"><span></span><b data-region="cards" data-role="primary" style="font-weight:500">View all</b></button></div>
    <button class="su-inside su-glass" data-region="values" data-role="primary">What’s inside</button>
    <div class="su-values">
      <div><p class="k" data-region="values" data-role="secondary">Min value</p><p class="v" data-region="values" data-role="primary">${data.min}</p></div>
      <div class="max"><p class="k" data-region="values" data-role="secondary">Max value</p><p class="v" data-region="values" data-role="primary">${data.max}</p></div>
      <div class="sty"><p class="k" data-region="values" data-role="secondary">Styling</p><p class="v" data-region="values" data-role="primary">${data.styling}</p></div>
    </div>
    <div class="su-swipe" role="slider" aria-label="Swipe to open" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
      <div class="su-beam"></div><div class="su-shine"></div>
      <p class="su-lbl" data-region="swipe" data-role="ctl">Swipe to open</p>
      <p class="su-price" data-region="swipe" data-role="ctl"></p>
      <p class="su-price2" aria-hidden="true"></p>
      <div class="su-knob"></div>
    </div>
    <div class="su-flash"></div>
    <div class="su-home"></div>`;
  const $ = (s) => page.querySelector(s);
  const nameEl = $('.su-name h1'), nameTx = $('.su-name .tx'), nameGl = $('.su-name .gl'), lineEl = $('.su-line'), priceEl = $('.su-price'), price2 = $('.su-price2');
  // everything interactive keeps its pointer events from the box carousel
  for (const e of page.querySelectorAll('button, .su-cards, .su-swipe')) e.addEventListener('pointerdown', (ev) => ev.stopPropagation());

  const scale = () => { const w = api.stage.clientWidth || 375, h = api.stage.clientHeight || 812, s = w / 375;
    page.style.transform = `scale(${s})`; page.style.height = (h / s) + 'px';
    // taller phones (390 x 844 is 812 x 1.04): the lower UI hugs the bottom edge, the header the top
    page.style.setProperty('--dy', ((h / s) - 812) + 'px'); };
  scale(); addEventListener('resize', scale);

  // ---- box change: name, theme line and price crossfade, then the gold glint runs over the new name ----------------
  let shown = -1, tmo = 0;
  // r3: a true crossfade, never an empty frame: a ghost copy of the old text fades out and up while the new text fades
  // in from below, both at once (200 ms)
  const ghost = (el) => { const g = el.cloneNode(true); g.classList.add('su-ghost'); g.removeAttribute('data-region'); g.querySelectorAll('[data-region]').forEach((x) => x.removeAttribute('data-region'));
    g.setAttribute('aria-hidden', 'true'); el.parentNode.insertBefore(g, el); requestAnimationFrame(() => g.classList.add('go')); setTimeout(() => g.remove(), 320); };
  const show = (b, animate) => {
    if (animate) { ghost(nameEl.parentNode === page ? nameEl : nameEl.parentNode); ghost(lineEl); ghost(priceEl); }
    nameTx.textContent = b.name + ' Box'; nameGl.textContent = b.name + ' Box'; lineEl.textContent = b.themeName; priceEl.textContent = b.priceText; price2.textContent = b.priceText;
    nameEl.classList.remove('glint');
    if (animate) { for (const e of [nameEl.parentNode, lineEl, priceEl]) { for (const a of e.getAnimations()) a.cancel();   // r6: Web Animations: the new text is hidden from the very frame it changes (a CSS delay let it flash first)
        e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: 140, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); }
      void nameEl.offsetWidth; nameEl.classList.add('glint'); }
  };
  addEventListener('sun:box', (e) => { const d = e.detail; if (d.index === shown) return; const first = shown < 0; shown = d.index; show(d, !first && !d.flip); });   // f-thanks-room: at a light/dark flip the text swaps on the same frame as the colours

  // ---- swipe to open ----------------------------------------------------------------------------------------------
  const sw = $('.su-swipe'), knob = $('.su-knob'), flash = $('.su-flash');
  let drag = null, p = 0, anim = 0, busy = false;
  const travel = () => sw.clientWidth - 64;   // knob 52 + 6 + 6
  const setP = (v) => { p = Math.max(0, Math.min(1, v)); knob.style.transform = `translateX(${p * travel()}px)`;
    root.style.setProperty('--sun-swipe', p.toFixed(4)); sw.setAttribute('aria-valuenow', String(Math.round(p * 100))); api.swipeProgress(p); };
  const tween = (to, ms, ease, done) => { cancelAnimationFrame(anim); const from = p, t0 = performance.now();
    const step = (now) => { const k = Math.min(1, (now - t0) / ms); setP(from + (to - from) * ease(k)); if (k < 1) anim = requestAnimationFrame(step); else if (done) done(); };
    anim = requestAnimationFrame(step); };
  const outBack = (k) => 1 - Math.pow(1 - k, 3);
  // spring back with a soft settle (critically damped feel; no bounce past zero)
  const back = () => tween(0, 360 + 260 * p, (k) => 1 - (1 - k) * (1 - k) * (1 + 2 * k * 0) , () => { sw.classList.remove('drag'); });
  const commit = () => { busy = true; sw.classList.add('done'); tween(1, 140, outBack, () => {
    flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on');
    api.requestOpen(); api.swipeProgress(0);
    setTimeout(() => { sw.classList.remove('done', 'drag'); tween(0, 520, (k) => 1 - Math.pow(1 - k, 3), () => { busy = false; }); }, 900); }); };
  sw.addEventListener('pointerdown', (e) => { if (busy) return; cancelAnimationFrame(anim); sw.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, p0: p, hist: [[e.timeStamp, p]] }; sw.classList.add('drag'); });
  sw.addEventListener('pointermove', (e) => { if (!drag) return; const r = sw.getBoundingClientRect(), sc = r.width / sw.clientWidth;
    setP(drag.p0 + (e.clientX - drag.x) / sc / travel()); drag.hist.push([e.timeStamp, p]); if (drag.hist.length > 6) drag.hist.shift(); });
  const end = (e) => { if (!drag) return; const h = drag.hist, a = h[0], b = h[h.length - 1], v = (b[1] - a[1]) / Math.max(1, b[0] - a[0]) * 1000; drag = null;
    if (p > 0.6 || (p > 0.35 && v > 2.2)) commit(); else back(); };
  sw.addEventListener('pointerup', end); sw.addEventListener('pointercancel', end);
  sw.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !busy) { e.preventDefault(); commit(); } });

  return {
    hide(mode) { page.style.visibility = mode === true ? 'hidden' : ''; page.classList.toggle('su-notext', mode === 'text'); },   // 'text': glyphs only, for contrast checks
    textRects() {
      const out = [];
      for (const e of page.querySelectorAll('[data-region]')) { if (!e.textContent.trim() || e.children.length > 1) continue; const rg = document.createRange(); rg.selectNodeContents(e); const r = rg.getBoundingClientRect(); if (!r.width) continue;   // the glyphs' own box, not the element's
        const cs = getComputedStyle(e); out.push({ text: e.textContent.trim(), role: e.dataset.role, region: e.dataset.region, x: r.x, y: r.y, w: r.width, h: r.height, color: cs.color, fontSize: parseFloat(cs.fontSize), fontWeight: cs.fontWeight }); }
      return out;
    },
  };
}
