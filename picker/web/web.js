// lux.box desktop home, design A "The Room". Round 3: Glass, Quartz and Pearl, each in its own room, with the app's real
// hand-over between them. Demo data only: nothing calls the client API.
// The room is the approved f-xmas-room engine (copied to room/, three rows) in a same-origin frame; this page places
// the box with window.__web (room/js/main.js), drives the travel between boxes and draws the web UI on top.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const Q = new URLSearchParams(location.search);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- demo data (the live site's values come from the client's API and box configuration) --------------------
  const W = ['seiko', 'chrono', 'nautilus', 'pink', 'swatch', 'lacoste'];
  const HITS = [['$81', '1.62×'], ['$14', '2.70×'], ['$12', '2.30×'], ['$96', '1.92×'], ['$31', '6.12×'], ['$10', '2.01×'], ['$280', '1.40×'], ['$212', '2.12×'], ['$139', '1.39×'], ['$97', '1.94×'], ['$79', '1.58×'], ['$2,900', '7.25×'], ['$520', '1.30×']];
  // the three boxes on this page (the room's rows, in order). Values are demo figures scaled from the Quartz Box's.
  const Q5 = {
    safe: { min: 1.40, max: 550, sub: 'Safe style: more small wins, a lower top prize.', odds: [['Top', 300, 550, '0.6%'], ['High', 60, 299, '3.4%'], ['Mid', 8, 59, '21%'], ['Base', 1.40, 7.99, '75%']] },
    normal: { min: 0.90, max: 1200, sub: 'Normal style: the balanced spread.', odds: [['Top', 400, 1200, '0.3%'], ['High', 60, 399, '2.6%'], ['Mid', 6, 59, '17%'], ['Base', 0.90, 5.99, '80%']] },
    high: { min: 0.40, max: 2900, sub: 'High style: fewer wins, a much higher top prize.', odds: [['Top', 900, 2900, '0.1%'], ['High', 80, 899, '1.2%'], ['Mid', 5, 79, '12%'], ['Base', 0.40, 4.99, '87%']] },
  };
  const money = (v) => '$' + (v < 10 ? v.toFixed(2) : Math.round(v).toLocaleString('en-US'));
  const nice = (v) => v < 10 ? Math.round(v * 100) / 100 : v < 100 ? Math.round(v) : v < 1000 ? Math.round(v / 5) * 5 : Math.round(v / 50) * 50;
  const stylesFor = (f) => Object.fromEntries(Object.entries(Q5).map(([k, S]) => [k, { min: money(nice(S.min * f)), max: money(nice(S.max * f)), sub: S.sub,
    odds: S.odds.map(([t, a, b, c]) => [t, money(nice(a * f)) + ' – ' + money(nice(b * f)), c]) }]));
  // ---- the nine boxes (the room's rows, in ring order: Onyx -> Christmas -> Glass). Values are demo figures scaled from
  // the Quartz Box's. Page values per room from the app's Figma home UI (native-spike HomeUITheme.swift, Dev 197):
  //   veil = the top shade ellipse (colour, opacity), bot = the bottom one, b1..b4 / bl = the swipe button's 4-stop
  //   gradient and stop positions, bb = its 0.5 pt border, bi = its inset 4 pt tint (none: transparent), bg = its flat
  //   ground (the app's stand-in for the blurred room), bl8 = the light image's opacity, acc = the button's light stop
  //   (the selected chip and the knob's hover ring), glass = the room's dark surface for panels and chips.
  //   Christmas has no Figma frame: its shades are derived on the Onyx recipe in the room's evergreen, and its button is
  //   the Burgundy leather one (xmas-button btn=1), drawn static like the rest of the set.
  const hx = (h, a) => { const n = parseInt(h, 16); return a == null ? [n >> 16, (n >> 8) & 255, n & 255] : [n >> 16, (n >> 8) & 255, n & 255, a]; };
  const even = (c, a) => ({ b1: hx(c[0], a), b2: hx(c[1], a), b3: hx(c[2], a), b4: hx(c[3], a), bl: [0, 33, 67, 100] });
  const W85 = [255, 255, 255, 0.85], PB = [228, 238, 250, 0.85];
  const ROOMT = {
    glass: { veil: hx('17140E'), veilA: [0.6], bot: hx('2F3F3A'), botA: [0.75], b1: [255, 255, 255, 0.6], b2: hx('BCCBDA', 0.6), b3: [255, 255, 255, 0.6], b4: hx('E6EEF6', 0.6), bl: [10, 34, 67, 106], bb: PB, bi: hx('97A5B4', 1), bg: hx('727A7A'), bl8: [0.30], acc: hx('BCCBDA'), glass: [40, 46, 52], ink: 'pearl' },
    quartz: { veil: hx('311212'), veilA: [0.8], bot: hx('111111'), botA: [0.72], ...even(['F7C9D6', '9A3A5A', 'E48AA6', '7E2C48'], 0.6), bb: W85, bi: hx('BF4066', 1), bg: hx('3E3032'), bl8: [0.20], acc: hx('F7C9D6'), glass: [62, 30, 34] },
    pearl: { veil: hx('17140E'), veilA: [0.6], bot: hx('2F3F3A'), botA: [0.75], b1: [255, 255, 255, 0.6], b2: hx('A7C5E8', 0.6), b3: [255, 255, 255, 0.6], b4: hx('FAE3FF', 0.6), bl: [10, 34, 67, 106], bb: PB, bi: hx('8FA3BA', 1), bg: hx('7D8585'), bl8: [0.30], acc: hx('A7C5E8'), glass: [44, 46, 44], ink: 'pearl' },
    ruby: { veil: hx('31060D'), veilA: [0.8], bot: hx('111111'), botA: [0.6], ...even(['FFB4B0', 'A3222F', 'EA6A6E', '741521'], 0.6), bb: W85, bi: hx('C8323F', 1), bg: hx('2E1512'), bl8: [0.20], acc: hx('FFB4B0'), glass: [52, 14, 20] },
    sapphire: { veil: hx('0D2D61'), veilA: [0.8], bot: hx('111111'), botA: [0.6], ...even(['71DBFF', '3442B0', '48A7E7', '141B6D'], 0.6), bb: W85, bi: hx('143849', 1), bg: hx('192841'), bl8: [0.30], acc: hx('71DBFF'), glass: [18, 34, 70] },
    emerald: { veil: hx('1F372D'), veilA: [0.8], bot: hx('070517'), botA: [0.6], ...even(['A8E6B8', '2F7A4C', '86D9A0', '286642'], 0.55), bb: W85, bi: hx('3FBF6E', 1), bg: hx('284545'), bl8: [0.20], acc: hx('A8E6B8'), glass: [22, 48, 40] },
    amethyst: { veil: hx('594B7B'), veilA: [0.6], bot: hx('070517'), botA: [0.5], ...even(['D9C4FF', '6A45B0', 'B592EE', '48287E'], 0.6), bb: W85, bi: hx('7B4FC4', 1), bg: hx('705359'), bl8: [0.30], acc: hx('D9C4FF'), glass: [56, 40, 74] },
    onyx: { veil: hx('040201'), veilA: [0.8], bot: hx('111111'), botA: [0.6], b1: hx('92A0C2', 0.35), b2: hx('0C0C0D', 0.7), b3: hx('92A0C2', 0.28), b4: [0, 0, 0, 0.7], bl: [22, 31, 62, 97], bb: W85, bi: [0, 0, 0, 0], bg: hx('302419'), bl8: [0.30], acc: hx('92A0C2'), glass: [22, 20, 18] },
    xmas: { veil: hx('0A1A10'), veilA: [+(Q.get('xva') || 0.28)], spot: [+(Q.get('xsp') || 0.06)] /* r18 combined: the top-left spot (0.82) dimmed and cooled the left candle row at 3440 */, bot: hx('111111'), botA: [+(Q.get('xba') || 0.34)], shk: [+(Q.get('xsk') || 0.45)], edk: [+(Q.get('xek') || 0.35)], edb: [0], sha: [+(Q.get('xsh') || 0.4)],   // r18 (Christmas chat): lighter veils and shading here; at 0.8 / 0.6 / full they buried the room and its locked window frost (contrast re-checked, tools/contrast.mjs)
      b1: hx('7A1424', 1), b2: hx('5A0E1A', 1), b3: hx('6E1220', 1), b4: hx('3E0812', 1), bl: [0, 40, 70, 100], bb: hx('D6AA64', 0.9), bi: hx('2A040A', 1), bg: hx('3E0812'), bl8: [0.18], acc: hx('D6B678'), glass: [16, 34, 24], leather: true, blur: [0] },   // r18 (Christmas chat): no edge blur here, it blurred the locked window frost (the room has its own lens blur)
  };
  const NAMES = {
    glass: [['Casio G-Shock GA-2100', 1], ['Timex Marlin Hand-Wound', 0.933], ['Swatch Big Bold Chrono', 0.883], ['Seiko 5 Sports SRPD', 0.85], ['Citizen Eco-Drive Chandler', 0.833], ['Casio Edifice EQB', 0.817], ['Timex Q Reissue 38mm', 0.8], ['Swatch Sistem51', 0.7, 'High']],
    quartz: [['Tissot Classic Dream Yellow Gold', 1], ['Seiko SRPL53 Prospex Mechanical', 0.945], ['Tissot Classic Dream 40mm Blue', 0.936], ['Tissot PRX 40mm', 0.918], ['Seiko SRPE37 Prospex Sea 44mm', 0.909], ['Bulova Octava Crystal Watch', 0.902], ['Hamilton Khaki Field Quartz 38mm', 0.9], ['Citizen Tsuyosa 40mm', 0.764, 'High']],
    pearl: [['Omega Seamaster Aqua Terra', 1], ['TAG Heuer Carrera 39mm', 0.945], ['Longines Spirit Zulu Time', 0.936], ['Tudor Black Bay 58', 0.918], ['Breitling Navitimer 38', 0.909], ['Oris Aquis Date Calibre 400', 0.902], ['Grand Seiko SBGA413', 0.9], ['Cartier Tank Must', 0.764, 'High']],
    ruby: [['Rolex Oyster Perpetual 41', 1], ['Omega Speedmaster Moonwatch', 0.945], ['Cartier Santos Medium', 0.936], ['IWC Portugieser Chronograph', 0.918], ['Grand Seiko SLGH005', 0.909], ['Breitling Chronomat B01 42', 0.902], ['Tudor Pelagos 39', 0.9], ['Zenith Chronomaster Sport', 0.764, 'High']],
    sapphire: [['Rolex Submariner Date', 1], ['Rolex GMT-Master II', 0.945], ['Jaeger-LeCoultre Reverso Tribute', 0.936], ['Omega Constellation 18k', 0.918], ['IWC Big Pilot 43', 0.909], ['Panerai Luminor Due', 0.902], ['Rolex Explorer II', 0.9], ['Cartier Ballon Bleu 42', 0.764, 'High']],
    emerald: [['Rolex Daytona Steel', 1], ['Audemars Piguet Code 11.59', 0.945], ['Patek Philippe Calatrava', 0.936], ['Vacheron Constantin Overseas', 0.918], ['Rolex Day-Date 40', 0.909], ['Breguet Classique 7137', 0.902], ['Blancpain Fifty Fathoms', 0.9], ['Omega Speedmaster 18k', 0.764, 'High']],
    amethyst: [['Patek Philippe Nautilus', 1], ['Audemars Piguet Royal Oak 41mm', 0.945], ['Patek Philippe Aquanaut', 0.936], ['Richard Mille RM 67-02', 0.918], ['Rolex Daytona Platinum', 0.909], ['F.P. Journe Chronomètre Bleu', 0.902], ['Vacheron Overseas Perpetual', 0.9], ['AP Royal Oak Offshore', 0.764, 'High']],
    onyx: [['Richard Mille RM 35-02', 1], ['Patek Philippe Nautilus 5980R', 0.945], ['AP Royal Oak Perpetual Calendar', 0.936], ['Patek Philippe 5270 Chronograph', 0.918], ['Richard Mille RM 11-03', 0.909], ['A. Lange & Söhne Datograph', 0.902], ['Vacheron Overseas Tourbillon', 0.9], ['Rolex Daytona Rainbow', 0.764, 'High']],
    xmas: [['Rolex Datejust 41', 1], ['Cartier Tank Louis', 0.945], ['Omega Seamaster 300 Gold', 0.936], ['Tudor Black Bay 58 18k', 0.918], ['IWC Portofino Automatic', 0.909], ['Jaeger-LeCoultre Master Ultra Thin', 0.902], ['Breitling Premier B01', 0.9], ['Hublot Big Bang Unico', 0.764, 'High']],
  };
  const BOXDATA = [
    ['glass', 'Glass', 1, '#DCDFE2', 'Glass Light', 0.2], ['quartz', 'Quartz', 5, '#D8A7AE', 'Rose Quartz', 1], ['pearl', 'Pearl', 50, '#ECE2CC', 'Mother of Pearl', 10],
    ['ruby', 'Ruby', 100, '#8C1427', 'Ruby Marble', 20], ['sapphire', 'Sapphire', 200, '#1C2F6E', 'Sapphire Light', 40], ['emerald', 'Emerald', 400, '#14503D', 'Riviera', 80],
    ['amethyst', 'Amethyst', 1000, '#4C2A66', 'Desert Dawn', 200], ['onyx', 'Onyx', 2500, '#161618', 'Black Onyx', 500], ['xmas', 'Christmas', null, '#6A1220', 'Evergreen', 30],
  ].map(([key, name, price, colour, line, f]) => {
    const top = nice(Q5.safe.max * f), R = ROOMT[key];
    return { key, name, price, colour, line, f, seasonal: price == null, styles: stylesFor(f), priceS: price == null ? 'Seasonal' : '$' + price.toLocaleString('en-US'),
      inside: NAMES[key].map(([n, k, tier]) => [n, money(nice(top * k)), tier || 'Top', tier ? '0.4%' : '0.1%']),
      tok: { ink: [255, 255, 255], gold: [255, 247, 188], em: [255, 247, 188], shade: [0, 0, 0], depth: R.veil, bg1: R.veil.map((v) => v * 0.6 + 40), bg2: R.veil, bg3: R.bot,
        blur: R.blur || [12], shk: R.shk || [1], edk: R.edk || [1], edb: R.edb || [1], sha: R.sha || [1], spot: R.spot || [0.82], veil: R.veil, veilA: R.veilA, bot: R.bot, botA: R.botA, glass: R.glass, acc: R.acc,
        b1: R.b1, b2: R.b2, b3: R.b3, b4: R.b4, bl: R.bl, bb: R.bb, bi: R.bi, bg: R.bg, bl8: R.bl8 },
      ink: R.ink || 'white', leather: !!R.leather };
  });
  const startKey = Q.get('box') || Q.get('start') || 'quartz';
  let cur = Math.max(0, BOXDATA.findIndex((b) => b.key === startKey)); const startI = cur;
  let STYLES = BOXDATA[cur].styles;
  let web = null;
  const TIERC = { Top: '#B88A4E', High: '#C76E7A', Mid: '#9C8AA8', Base: '#B9AFA6' };
  const WHEN = ['2 min ago', '14 min ago', '1 h ago', '2 h ago', '3 h ago', '5 h ago', 'today', 'yesterday'];
  const pullsOf = (B) => [6, 4, 3, 7, 5, 2, 1, 0].map((j, i) => { const [n, p] = B.inside[j], v = +p.replace(/[$,]/g, ''); return [n, p, Math.round(v / (B.price || B.f * 5)) + '×', WHEN[i]]; });
  const P = {
    boxes: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8', show: 'M4 20V9l8-5 8 5v11M9 20v-6h6v6', vault: 'M4 5h16v14H4zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M12 9v.5M12 14.5v.5',
    gift: 'M4 9h16v4H4zM5 13h14v7H5zM12 9v11M12 9c-2-4-6-4-6-1s4 1 6 1c2 0 6 2 6-1s-4-3-6 1', vip: 'M6 4h12l3 5-9 11L3 9zM3 9h18M9 4l3 5 3-5',
    help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6M12 17h.01', fair: 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6zM9 12l2 2 4-4',
    book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14', mute: 'M4 10h4l5-4v12l-5-4H4zM17 10l4 4M21 10l-4 4', sound: 'M4 10h4l5-4v12l-5-4H4zM16 9c1.5 1.5 1.5 4.5 0 6M18.5 7c3 3 3 7 0 10',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`;

  // ---- static fills ------------------------------------------------------------------------------------------------
  const chip = ([p, m], i) => `<div class="chip glass"><img src="img/watch-${W[i % 6]}.png" alt=""><div><b class="num">${p}</b><i class="num">${m}</i></div></div>`;
  $('#hits').innerHTML = HITS.map(chip).join('') + HITS.map(chip).join('').replace(/<div class="chip/g, '<div aria-hidden="true" class="chip');
  // perf (round 5): the live hits step one chip every 3.4 s with a 0.7 s slide (a new hit arriving), and the green dot
  // beats once each step. A continuous scroll and pulse kept the browser recompositing the page, blurred panels
  // included, on every frame (~30 % GPU on an idle page).
  { const track = $('#hits'), live = $('.live'); let i = 0, n = HITS.length;
    const step = () => { if (document.hidden || document.body.classList.contains('offhero') || document.body.classList.contains('r19pulls')) return;   // round 19: r18.js brings the pulls in one at a time
      const first = track.children[i]; if (!first) return; const dx = first.offsetWidth + 8;
      i++; track.style.transition = RM ? 'none' : 'transform .7s cubic-bezier(.3,.7,.2,1)'; track.style.transform = `translateX(${-track._x - dx}px)`; track._x += dx;
      if (live) { live.classList.remove('beat'); void live.offsetWidth; live.classList.add('beat'); }
      if (i >= n) setTimeout(() => { track.style.transition = 'none'; track.style.transform = 'translateX(0)'; track._x = 0; i = 0; }, 800); };
    track._x = 0; setInterval(step, 3400); }
  $$('.rail [data-i]').forEach((a) => a.insertAdjacentHTML('afterbegin', svg(a.dataset.i)));
  $('#row').innerHTML = BOXDATA.map((B, i) => `<button class="bx glass" role="option" aria-selected="${i === cur}" data-k="${i}"><span class="sw" style="background:${B.colour}"></span>${B.name} <span class="p num">${B.seasonal ? '' : B.priceS}</span></button>`).join('');
  $('#pop-boxes').innerHTML = BOXDATA.map((B, i) => `<button class="opt" role="option" aria-selected="${i === cur}" data-k="${i}"><span class="sw" style="--c:${B.colour};background:${B.colour}"></span>${B.name} Box<span class="p num">${B.priceS}</span></button>`).join('');

  // ---- toast ---------------------------------------------------------------------------------------------------------
  let tt = 0;
  const toast = (msg) => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); };
  document.addEventListener('click', (e) => {
    const s = e.target.closest('[data-soon]'); if (s) { e.preventDefault(); toast('Not part of this design round. The home screen is.'); }
    const d = e.target.closest('[data-demo]'); if (d) { e.preventDefault(); toast(d.dataset.demo + ' Demo only.'); closePops(); }
  });
  // round 21: a box chosen before the live room is ready (picker, keys, arrows) is queued and played once it is (r18.js)
  const held = () => !!(window.__r21 && !window.__r21.live); let pend = null;
  // r23 (speed): before the room is live a move is not only queued: the page steps through the stills (the name and the
  // still cross-fade to the box chosen) and the room, hidden under the still, goes there at once, so it is in place when it
  // shows (it shows that room's own still until the room is prepared). ?r.r23=0: queued only, as round 21-22.
  const queue = (k) => { pend = k; if (R23P) preStill(k); };
  const other = (k) => { if (held()) { queue(+k); return; } if (web) web.go(+k); };
  $('#row').addEventListener('click', (e) => { const b = e.target.closest('.bx'); if (b) other(b.dataset.k); });
  $('#pop-boxes').addEventListener('click', (e) => { const b = e.target.closest('.opt'); if (b) { closePops(); other(b.dataset.k); } });

  // ---- popovers ------------------------------------------------------------------------------------------------------
  let openPop = null;
  function closePops() { if (openPop) { openPop.pop.hidden = true; openPop.btn.setAttribute('aria-expanded', 'false'); openPop = null; } }
  $$('[data-pop]').forEach((btn) => btn.addEventListener('click', (e) => {
    e.stopPropagation(); const pop = $('#' + btn.dataset.pop), was = openPop && openPop.pop === pop; closePops(); if (was) return;
    pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); openPop = { pop, btn };
    const r = btn.getBoundingClientRect(), pw = pop.offsetWidth;
    pop.style.top = Math.round(r.bottom + 10) + 'px';
    pop.style.left = Math.round(Math.max(12, Math.min(innerWidth - pw - 12, r.right - pw))) + 'px';
    const f = pop.querySelector('button, a'); if (f) f.focus({ preventScroll: true });
  }));
  document.addEventListener('click', (e) => { if (openPop && !openPop.pop.contains(e.target)) closePops(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (openPop) { const b = openPop.btn; closePops(); b.focus(); } closeModal(); } });
  addEventListener('resize', closePops); addEventListener('scroll', closePops, { passive: true });

  // ---- box style, values, odds -------------------------------------------------------------------------------------
  let style = 'safe';
  function setStyle(s, anim = true) {
    style = s; { const g = $('#gradeT'); if (g) g.textContent = s; } const seg = $('#style'), bs = $$('button', seg);
    bs.forEach((b, i) => { const on = b.dataset.s === s; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on) seg.style.setProperty('--i', i); });
    for (const [id, v] of [['#vmin', STYLES[s].min], ['#vmax', STYLES[s].max]]) { const el = $(id); if (el.textContent === v) continue;
      if (!anim) { el.textContent = v; continue; } el.classList.add('swap'); setTimeout(() => { el.textContent = v; el.classList.remove('swap'); }, RM ? 0 : 160); }
  }
  $('#style').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setStyle(b.dataset.s); });
  $('#style').addEventListener('keydown', (e) => { const ks = Object.keys(STYLES), i = ks.indexOf(style);
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (d) { e.preventDefault(); const s = ks[(i + d + 3) % 3]; setStyle(s); $(`#style [data-s="${s}"]`).focus(); } });
  let lastFocus = null;
  function openOdds() {
    const S = STYLES[style]; $('#oddsSub').textContent = S.sub;
    $('#oddsB').innerHTML = S.odds.map(([t, v, c]) => `<tr><td><span class="t" style="--c:${TIERC[t]}"><i></i>${t}</span></td><td class="num">${v}</td><td class="r num">${c}</td></tr>`).join('');
    lastFocus = document.activeElement; $('#odds').hidden = false; $('#odds .x').focus();
  }
  function closeModal() { if ($('#odds').hidden) return; $('#odds').hidden = true; if (lastFocus) lastFocus.focus(); }
  $$('[data-modal="odds"]').forEach((b) => b.addEventListener('click', openOdds));
  $$('#odds [data-close]').forEach((b) => b.addEventListener('click', closeModal));

  // ---- notice -------------------------------------------------------------------------------------------------------
  $('#noticeX').addEventListener('click', () => { $('#notice').classList.add('gone'); setTimeout(() => { $('#notice').hidden = true; }, 300); });

  // ---- sound (the prototype stays silent; the switch is the client's) -------------------------------------------
  $('#snd').addEventListener('click', (e) => { const b = e.currentTarget, on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on); b.lastChild.textContent = on ? 'Sound on' : 'Sound off'; b.querySelector('svg').outerHTML = svg(on ? 'sound' : 'mute'); });

  // ---- tabs and cards -----------------------------------------------------------------------------------------------
  let tab = 'inside', cardsDirty = false, belowNear = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { belowNear = e.isIntersecting; if (belowNear && cardsDirty) { cardsDirty = false; cards(tab); } }, { rootMargin: '300px 0px' }).observe(document.getElementById('below'));
  function cards(t) {
    const B = BOXDATA[cur]; tab = t;
    const list = t === 'inside' ? B.inside.map(([n, p, tier, ch], i) => `<article class="card" style="--n:${i}"><div class="ph"><span class="tier">${tier}</span><span class="ch num">${ch}</span></div><img src="img/watch-${W[(i + 2) % 6]}.png" alt=""><p class="n">${n}</p><p class="p num">${p}</p></article>`)
      : pullsOf(B).map(([n, p, x, when], i) => `<article class="card" style="--n:${i}"><div class="ph"><span class="tier">${B.name} Box</span><span class="ch">${when}</span></div><img src="img/watch-${W[(i + 4) % 6]}.png" alt=""><p class="n">${n}</p><p class="p num">${p}<small>${x}</small></p></article>`);
    $('#cards').innerHTML = list.join('');
    $('#tabsub').textContent = t === 'inside' ? `The top of the ${B.name} Box, by value. Every watch is authenticated before it ships.` : `The best recent pulls from the ${B.name} Box, shown as value and return on the ${B.priceS} box.`;
  }
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => { $$('.tabs button').forEach((x) => x.setAttribute('aria-selected', x === b)); cards(b.dataset.t); }));
  cards('inside');
  // round 18 (the cards swapped 1-2 s after the room): every box's list is built from BOXDATA, so the cards change at the
  // midpoint with the name, in one short dip (to 55 % in 90 ms, back in 200 ms; the row never empties); the watch pictures are decoded up front
  for (const w of new Set(W)) { const im = new Image(); im.src = `img/watch-${w}.png`; if (im.decode) im.decode().catch(() => {}); }
  const R18 = !!window.LAYOUT || Q.get('r18') === '1', R19 = document.body.classList.contains('r19');
  const R21 = R18 && Q.get('r21') !== '0';
  const R23P = R21 && Q.get('r.r23') !== '0' && Q.get('r.r22') !== '0' && !!window.STILLS;   // r23: moves before live step through the stills (queue)   // r21 (room chat): the first load (web/load21.js); ?r21=0 the old
  let cardsAnim = 0;
  function cardsSwap(k) {
    const els = [$('#cards'), $('#tabsub')], my = ++cardsAnim;
    if (RM || !els[0].animate) { cards(tab); return; }
    const out = els.map((el) => el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0.55 }], { duration: 90, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }));
    out[0].finished.then(() => { if (my !== cardsAnim || cur !== k) return; cards(tab); $$('#cards .card').forEach((c) => { c.style.animation = 'none'; });   // no staggered entrance on a swap: the row returns as one
      els.forEach((el, i) => { out[i].cancel(); el.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 200, easing: 'cubic-bezier(0, 0, 0.2, 1)' }); }); }).catch(() => {});
  }

  // ---- the swipe button: the website's own set (web/cta, luxbox-proto 1:1), one variant per box -------------------
  // Behaviour is the set's own (js/core.js): the knob follows the pointer 1:1, opens past 86 % or on a flick, springs
  // back otherwise, Enter opens; on the web a plain click on the knob opens too. Opening is a demo here. The label is two
  // lines as on lux.box: "Open · $2,500" over "Guaranteed 101% buyback" (boxes $50 and up; the line is left out below).
  const CTAV = { glass: 'tier-glass', quartz: 'tier-quartz', pearl: 'tier-pearl', ruby: 'tier-ruby', sapphire: 'tier-sapphire', emerald: 'tier-emerald', amethyst: 'vblur', onyx: 'tier-onyx', xmas: 'tier-xmas' };
  // perf (round 5): all nine buttons are built once at load, stacked in the slot, and the box's own is shown by opacity
  // (building one on arrival rasterised its masked gradients and blend layers afresh: a 150-260 ms frame). The shaders of
  // the hidden ones pause (gl-layer.js reads data-on).
  const slot = $('#cta'), CTAS = {};
  let ctaEl = slot;
  function ctaLabel(B) { const l2 = B.seasonal ? 'Here for the holidays' : B.price >= 50 ? 'Guaranteed 101% buyback' : '';
    return `<span class="l1">Open<span class="dt"> · </span><span class="num">${B.priceS}</span></span>${l2 ? `<span class="l2">${l2}</span>` : ''}`; }
  function ctaTravel() { for (const el of Object.values(CTAS)) { const k = el.querySelector('.cta-knob'); if (k) el.style.setProperty('--travel', (el.clientWidth - 16 - k.offsetWidth) + 'px'); } }
  function buildCta(B) {
    const C = window.CTA; if (!C) return null; const v = C.variants.find((x) => x.id === CTAV[B.key]); if (!v) return null;
    const el = document.createElement('div'); el.className = 'cta'; el.dataset.v = v.id; el.dataset.key = B.key; el.dataset.tint = 'amethyst'; el.dataset.on = '0';
    el.setAttribute('aria-hidden', 'true'); el.innerHTML = v.render(C.parts); slot.appendChild(el);
    el.querySelector('.cta-label').innerHTML = ctaLabel(B);
    const knob = el.querySelector('.cta-knob'); knob.tabIndex = -1;
    knob.setAttribute('aria-label', `Open the ${B.name} Box${B.seasonal ? '' : ' for ' + B.priceS}. Drag the knob to the end, click it, or press Enter.`);
    const ctx = C.createContext(el, () => 1);
    ctx.listen(el, 'animationend', (e) => { if (e.animationName === 'cta-enter') el.classList.remove('is-entering'); });
    C.behaviors.swipe(el, ctx);
    if (v.mount) v.mount(el, ctx);
    let x0 = null; ctx.listen(knob, 'pointerdown', (e) => { x0 = e.clientX; });
    ctx.listen(knob, 'pointerup', (e) => { if (x0 != null && Math.abs(e.clientX - x0) < 4 && !el.classList.contains('is-done')) knob.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); x0 = null; });
    const mo = new MutationObserver(() => { if (el.classList.contains('is-done') && !mo.fired) { mo.fired = true; setTimeout(() => toast(`Demo: the ${B.name} Box would open here. Nothing was charged.`), RM ? 0 : 380); }
      if (!el.classList.contains('is-done')) mo.fired = false; });
    mo.observe(el, { attributes: true, attributeFilter: ['class'] });
    return el;
  }
  function mountCta(B, first) {
    if (!Object.keys(CTAS).length) { for (const X of BOXDATA) { const el = buildCta(X); if (el) CTAS[X.key] = el; } ctaTravel(); }
    for (const [key, el] of Object.entries(CTAS)) { const on = key === B.key; if ((el.dataset.on === '1') === on) continue;
      el.dataset.on = on ? '1' : '0'; el.setAttribute('aria-hidden', String(!on)); el.querySelector('.cta-knob').tabIndex = on ? 0 : -1; }
    for (const el of Object.values(CTAS)) { el.style.opacity = ''; el.style.pointerEvents = ''; }   // round 6: the travel's blend hands over to the rest state
    ctaEl = CTAS[B.key] || slot;
  }
  // round 6 (the team: "the button changes a couple of seconds after the swipe"): the button follows the travel itself.
  // The two boxes the position lies between show their own buttons, crossfaded by where the position is (over the
  // middle half of the way), so material and label change as the box moves. Only opacity changes (compositor).
  let mixP = null;
  function ctaMix(p) {
    if (!Object.keys(CTAS).length || p === mixP || Q.has('nomix')) return; mixP = p;
    const i0 = Math.floor(p), f = p - i0, a = RM ? (f < 0.5 ? 0 : 1) : (() => { const x = Math.min(1, Math.max(0, (f - 0.25) / 0.5)); return x * x * (3 - 2 * x); })();
    const k0 = BOXDATA[clampI(i0)].key, k1 = BOXDATA[clampI(i0 + 1)].key;
    const gone = [], fresh = [];   // r18 combined: a jump hands the button over with the room's cross-fade (0.45 s), not ~1 s later
    for (const [key, el] of Object.entries(CTAS)) {
      const op = key === k0 ? 1 - a : key === k1 ? (k1 === k0 ? 1 : a) : -1;
      if (op < 0) { if (el.style.opacity !== '' || el.dataset.on === '1') { if (el.dataset.on === '1' && el.style.opacity === '') gone.push(el); el.style.opacity = ''; el.style.pointerEvents = ''; el.dataset.on = '0'; } continue; }
      if (el.dataset.on !== '1') { el.dataset.on = '1'; fresh.push(el); }
      el.style.opacity = Math.max(0.002, op).toFixed(3); el.style.pointerEvents = op > 0.5 ? '' : 'none';
    }
    if (gone.length && !RM) { const o = { duration: 450, easing: 'cubic-bezier(0.45,0,0.55,1)' };
      gone.forEach((el) => el.animate([{ opacity: 1, offset: 0 }], o)); fresh.forEach((el) => el.animate([{ opacity: 0, offset: 0 }], o)); }   // to each one's own level (implicit end)
  }
  addEventListener('resize', ctaTravel);

  // ---- the room ------------------------------------------------------------------------------------------------------
  const hero = $('#hero'), frame = $('#room'), hit = $('#hit'), label = $('#label');
  // round 4: the nine boxes on a ring, 40 degrees apart (ring 4.4 m: the neighbours peek as in round 3); overrides pass through
  // camera (round 3 pick, critic 7.8 / 10 vs 6.4 for the app's own 22 degrees on a wide screen): 14 degrees down, a long
  // lens fitted per layout, so the floor is a short band with the reflection and the wall a soft backdrop
  const RQ = new URLSearchParams('full=1&web=1&tag=0&cover=0&view=mid&cam=9.44,1.78,0&ringr=6.0&wall=7.8&onyxcam=0');   // round 8: the back wall 1 m further back (the second neighbours, turned, touched it); boxes fade by their distance to it (look.js)   // round 6: wider apart (ring 5.2 -> 6.0 m), the back wall moved back to keep the second neighbours clear of it   // the page frames every box itself: no per-box camera move (Onyx's push-in)
  RQ.set('start', BOXDATA[cur].key);
  // round 11 (critic): in the layout versions the back pair of boxes fades out (angle fade 58-78 degrees), so the ring reads as the box and its two neighbours
  if (window.LAYOUT) { const ph = innerWidth <= 760; RQ.set('fade0', ph ? '24' : '58'); RQ.set('fade1', ph ? '38' : '78'); }   // phones: only the box at rest; the neighbours come in with the swipe
  for (const k of ['cam', 'tgt', 'ringr', 'wall', 'sidewalls', 'reflsoft', 'mirror', 'mfade', 'mirh', 'mirhh', 'mirk', 'yaw', 'yawk1', 'yawk2', 'wallfade', 'wallf', 'fade0', 'fade1', 'pxb', 'autohop', 'plugins', 'xmcheck', 'xmgrid', 'propclear', 'propm', 'glintclip', 'glintsz', 'glintb', 'glinty', 'sweeps', 'onyxedge', 'glide', 'gow']) if (Q.has(k)) RQ.set(k, Q.get(k));
  for (const [k, v] of Q) if (k.startsWith('r.')) RQ.set(k.slice(2), v);   // tools: any room setting as ?r.<name>=
  if (window.LAYOUT && LAYOUT.roomQ) for (const [k, v] of Object.entries(LAYOUT.roomQ)) if (!RQ.has(k)) RQ.set(k, v);   // round 16: a layout's own room settings (B4's columns)
  // round 18: the room fixes are for the layout versions; the default page (round 10) keeps its room as it was (?r18=1 tries them there)
  if (!R18) for (const [k, v] of [['glintclip', '0'], ['sweeps', '1'], ['onyxedge', '0'], ['glide', '1'], ['xfade', '0'], ['lazywait', '600'], ['r19', '0']]) if (!RQ.has(k)) RQ.set(k, v);   // round 19: the sharpness pass (MSAA, native DPR, shadow) on the layout versions only
  if (R18 && !R21) RQ.set('r21', '0');   // r21: the room's own first-load path off with the page's
  const ROOM = Q.get('room') || 'room/?' + RQ.toString();
  // the frame is centred on the stage (between rail and panel) and wide enough to cover the hero, so the camera looks
  // at the box straight on (no sideways pan: the box faces the lens as on the app's home)
  let fx0 = 0;
  function centreFrame(cx) { const w = hero.clientWidth; let fw = Math.ceil(2 * Math.max(cx, w - cx));
    const sw = LAY && LAY.stage ? LAY.stage() : 0; if (sw && sw < fw) fw = sw;   // round 12: the layout versions' stage on a wide screen
    fx0 = Math.round(cx - fw / 2); Object.assign(frame.style, { left: fx0 + 'px', width: fw + 'px' }); if (LAY && LAY.staged) LAY.staged(fx0, fw); }
  const phone = () => innerWidth <= 760;
  // ---- first screen fit: the box, its name and the box row always fit, with the box as large as the space allows ----
  // band(): the free space for the box (below the headline, above the name and the row, between rail and panel).
  // The live room is fitted to it by measuring the box on screen (a few frames, lens + parallel pan); the poster (a
  // still of the same room, web/poster.js) is scaled and placed to the same box before the room has loaded.
  const BH = +(Q.get('bh') || 0.52), BW = +(Q.get('bw') || 0.62), LGAP = 24;
  document.body.classList.add('lay-' + (Q.get('lay') || 's'));
  if (Q.has('perfx')) document.body.classList.add('perfx' + Q.get('perfx'));   // tools: idle-cost experiments
  const cssv = (k) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(k));
  const LAY = window.LAYOUT || null;   // round 11/14: ?layout=a|a3|b|b2|c (web/layouts.js) places the box itself
  function band() {
    if (LAY) return LAY.band();
    const hr = hero.getBoundingClientRect(), w = hero.clientWidth, lh = label.offsetHeight;
    if (phone()) { const s = $('.stage-space').getBoundingClientRect();
      return { x: w / 2, top: s.top - hr.top + 6, bottom: s.bottom - hr.top - lh - 4, maxW: w * 0.64 }; }
    const l = $('#rail').getBoundingClientRect().right - hr.left, r = $('#panel').getBoundingClientRect().left - hr.left;   // real edges (the UI is zoomed at 2560)
    const pb = $('#promise h1').getBoundingClientRect().bottom - hr.top, rt = $('#row').getBoundingClientRect().top - hr.top;
    return { x: (l + r) / 2, l, r, top: pb + 28, bottom: rt - 18 - lh - LGAP, maxW: (r - l) * BW, maxH: hero.clientHeight * BH };
  }
  const want = (b, aspect) => { const h = Math.max(120, Math.min(b.bottom - b.top, b.maxW / aspect, b.maxH || 1e9)); return { h, cx: b.x, cy: b.bottom - h / 2 }; };
  // r21 (room chat): the room's still (tools/stills.mjs, web/still.js) covers the room's own frame from the first moment, at
  // the camera height (oy) nearest the one the fit will use, scaled and moved so its box lands on the fitted box. A frame
  // mask (phones) is drawn on the still's inner layer over the page's own colour, so the crossfade stays linear (web/r21.css).
  // On phones the frame gets its height here, before the room's first frame (it was 100 % until the fit: a wrong-size draw).
  const ST = R21 && window.STILLS; if (ST) document.body.classList.add('s21');
  function placeStill(b) {
    const key = BOXDATA[cur].key, S = ST[key], pw = $('.pwrap'); let img = $('#poster'); if (!S || !img || !pw) return false;
    const vs = Object.entries(S.v).filter(([, v]) => !!v.phone === phone()); if (!vs.length) return false;
    const fl = frame.offsetLeft, ft = frame.offsetTop, fw = frame.offsetWidth, fh = frame.offsetHeight;
    // the box's on-screen shape changes with the camera height (more lid from higher up), so the variant and its fit go together
    let vt, V, t; for (let i = 0, cand = vs[0]; i < 3; i++) { const bx = cand[1].box; t = want(b, (bx[2] - bx[0]) / (bx[3] - bx[1])); const oy = (t.cy - ft - fh / 2) / t.h;
      const c = vs.reduce((a, q) => (Math.abs(q[1].oy - oy) < Math.abs(a[1].oy - oy) ? q : a)); [vt, V] = cand = c; if (c === vs[0] && i) break; }
    { const bx = V.box; t = want(b, (bx[2] - bx[0]) / (bx[3] - bx[1])); }
    const [x0, y0, x1, y1] = V.box, k = t.h / (y1 - y0), src = `web/still-${key}-${vt}`;
    // r23: another box chosen on the still before live: the new still fades in over the old one (0.3 s), never a gap
    if (R23P && img.dataset.s21 && img.dataset.s21 !== src && held() && pw.classList.contains('s21on')) img = swap23(img, src);
    if (img.dataset.s21 !== src && !document.body.classList.contains('ready')) {
      // r21 critic: no blurred placeholder (its camera height differed: two pops before the still); the still and its
      // backing show only once the picture is decoded, then fade in (r18.css .35 s)
      img.dataset.s21 = src; pw.classList.remove('s21ok', 's21on'); img.onerror = () => { if (!img.src.endsWith('.jpg')) img.src = src + '.jpg'; };
      // decoded -> drawn at 1 % for two frames (its tiles rastered before the fade, no low-res blur) -> shown (r18.css fade)
      img.onload = () => { const ok = () => { if (img.dataset.s21 !== src) return; pw.classList.add('s21ok'); frames(3).then(() => { if (img.dataset.s21 === src) pw.classList.add('s21on'); }); };
        (img.decode ? img.decode() : Promise.resolve()).then(ok, ok); };
      img.style.backgroundImage = ''; img.src = src + '.avif'; }
    const ps = (n, v) => pw.style.setProperty(n, v);
    ps('--s21l', fl + 'px'); ps('--s21t', ft + 'px'); ps('--s21w', fw + 'px'); ps('--s21h', fh + 'px'); ps('--s21bg', `linear-gradient(${V.top}, ${V.bot})`);
    let inn = pw.querySelector('.s21in'); if (!inn) { inn = document.createElement('div'); inn.className = 's21in'; pw.appendChild(inn); inn.appendChild(img); }
    const fc = getComputedStyle(frame), m = fc.maskImage || fc.webkitMaskImage || 'none'; inn.style.maskImage = inn.style.webkitMaskImage = m;
    if (m !== 'none') { let e = hero, c = 'rgba(0, 0, 0, 0)'; while (e && /rgba\(.*, 0\)|transparent/.test(c = getComputedStyle(e).backgroundColor)) e = e.parentElement; ps('--s21bg', e ? c : '#000'); }
    Object.assign(img.style, { width: V.w * k + 'px', height: V.h * k + 'px', left: t.cx - fl - k * (x0 + x1) / 2 + 'px', top: t.cy - ft - k * (y0 + y1) / 2 + 'px' });
    // before the room shows, the name moves to its place at once (r18.css would glide it .5 s, which stalls into a jump
    // while the room starts on the same thread)
    if (!document.body.classList.contains('ready')) { label.style.transition = 'none'; putLabel(t.cx, t.cy + t.h / 2); label.getBoundingClientRect(); label.style.transition = ''; }
    else putLabel(t.cx, t.cy + t.h / 2); return true;
  }
  // r23: the next still in a layer of its own over the current one, shown once decoded, the old one removed after the fade
  function swap23(old, src) {
    const inn = old.closest('.s21in') || old.parentNode, wrap = document.createElement('div'), img = document.createElement('img');
    wrap.className = 's23w'; wrap.style.cssText = 'position:absolute;inset:0;opacity:0;transition:opacity .3s ease-out;pointer-events:none';
    img.className = old.className; img.alt = ''; img.decoding = 'async'; img.dataset.s21 = src; old.removeAttribute('id'); img.id = 'poster';
    wrap.appendChild(img); inn.appendChild(wrap);
    img.onerror = () => { if (!img.src.endsWith('.jpg')) img.src = src + '.jpg'; };
    img.onload = () => { const on = () => { if (img.id !== 'poster') { wrap.remove(); return; } requestAnimationFrame(() => { wrap.style.opacity = '1';
      setTimeout(() => { if (img.id === 'poster') for (const e of [...inn.children]) if (e !== wrap && e !== img && (e.classList.contains('s23w') || e.tagName === 'IMG')) e.remove(); }, 360); }); };
      (img.decode ? img.decode() : Promise.resolve()).then(on, on); };
    img.src = src + '.avif'; return img;
  }
  function placePoster() {
    if (!phone()) centreFrame(band().x);
    else if (R21) { fx0 = 0; Object.assign(frame.style, { left: '0px', width: '100%' }); if (LAY && LAY.staged) LAY.staged(0, hero.clientWidth); }
    // r21: the phone frame's size before the first draw (placing the still places the name, which moves the band: twice)
    const PH21 = phone() && R21 && LAY;
    for (let i = 0; i < (PH21 ? 2 : 1); i++) {
      if (PH21) { const b = band(); frame.style.height = Math.round(b.top + b.bottom) + 'px'; }
      if (!ST || !placeStill(band())) break; if (i === (PH21 ? 1 : 0)) return; }
    const P = (window.POSTERS || {})[BOXDATA[cur].key], img = $('#poster'); if (!P || !img) return;
    if (!(img.getAttribute('src') || '').endsWith(P.src)) { img.style.backgroundImage = ''; img.src = P.src; }
    const [x0, y0, x1, y1] = P.box, t = want(band(), (x1 - x0) / (y1 - y0)), k = t.h / (y1 - y0);
    if (P.lqip && !img.style.backgroundImage) img.style.backgroundImage = `url(${P.lqip})`;
    Object.assign(img.style, { width: P.w * k + 'px', height: P.h * k + 'px', left: t.cx - k * (x0 + x1) / 2 + 'px', top: t.cy - k * (y0 + y1) / 2 + 'px' });
    putLabel(t.cx, t.cy + t.h / 2);
  }
  function putLabel(cx, y1) { label.style.left = cx + 'px'; label.style.top = y1 + (LAY ? LAY.gap() : phone() ? 2 : LGAP) + 'px'; if (LAY) LAY.after(); if (!label.classList.contains('placed')) { label.getBoundingClientRect(); requestAnimationFrame(() => label.classList.add('placed')); } hero.style.setProperty('--fx', cx + 'px'); }
  const frames = (n) => new Promise((r) => { const f = () => (--n <= 0 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
  let fitting = 0, fov = 32;
  async function layout() {
    placePoster();
    if (!web) return; const my = ++fitting, b = band();
    // round 6: the box is measured at rest (the idle hop on arrival lifted it mid-fit: the name sat 30 px into the box)
    if (web.holdMotion) { web.holdMotion(true); clearTimeout(layout.hold); layout.hold = setTimeout(() => web && web.holdMotion && web.holdMotion(false), 1500); }
    if (!phone()) centreFrame(b.x); else { fx0 = 0; Object.assign(frame.style, { left: '0px', width: '100%' }); if (LAY && LAY.staged) LAY.staged(0, hero.clientWidth); if (LAY) frame.style.height = Math.round(b.top + b.bottom) + 'px'; }   // round 11: on phones the frame is centred on the box too (a long pan showed the floor's near edge)
    let ax = b.x - fx0, ay = (b.top + b.bottom) / 2;
    for (let it = 0; it < 7 && my === fitting; it++) {
      web.setFrame({ x: ax, y: ay, fov }); await frames(3); if (my !== fitting) return;
      const r = web.boxRect(); if (!r || !isFinite(r.x0)) continue;
      const h = r.y1 - r.y0, t = want(b, (r.x1 - r.x0) / h), k = t.h / h;
      if (Math.abs(k - 1) > 0.004) fov = Math.max(18, Math.min(66, 2 * Math.atan(Math.tan(fov * Math.PI / 360) / k) * 180 / Math.PI));
      const dx = t.cx - fx0 - (r.x0 + r.x1) / 2, dy = t.cy - (r.y0 + r.y1) / 2; ax += dx; ay += dy;
      if (R21 && Math.abs(k - 1) <= 0.004 && Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) break;   // r21: fitted to 1/20 px (was always 7 rounds of 3 frames: ~2.5 s on a cold load)
    }
    web.setFrame({ x: ax, y: ay, fov }); await frames(3);
    const r0 = web.boxRect(); if (!r0) return; const pad = 18, r = { ...r0, x0: r0.x0 + fx0, x1: r0.x1 + fx0 };
    Object.assign(hit.style, { left: r.x0 - pad + 'px', top: r.y0 - pad + 'px', width: r.x1 - r.x0 + 2 * pad + 'px', height: r.y1 - r.y0 + 2 * pad + 'px' });
    putLabel((r.x0 + r.x1) / 2, r.y1);
    hero.style.setProperty('--fy', (r.y0 + r.y1) / 2 + 'px');
    heroRect = r; placeNav();
  }
  addEventListener('resize', () => { placePoster(); clearTimeout(layout.t); layout.t = setTimeout(layout, 80); });
  if (document.fonts) document.fonts.ready.then(() => { placePoster(); if (web) layout(); });
  placePoster();
  // r21: until the page is ready, any change in the UI's size (fonts, prices, the picker arriving) places the still and the
  // room's frame again, so the room never starts or draws at a size the fit will then change
  if (R21 && window.ResizeObserver) { const ro = new ResizeObserver(() => { if (document.body.classList.contains('ready')) ro.disconnect(); else placePoster(); });
    for (const el of hero.children) if (el !== frame && !el.classList.contains('pwrap')) ro.observe(el); }
  frame.src = ROOM;   // after the frame is centred, so the room starts at its final size
  // round 6: the room reloads itself if its WebGL context is lost or the Christmas room comes out black; attach again
  let loads = 0;
  frame.addEventListener('load', () => { ++loads; if (!web) return; try { if (frame.contentWindow.__web === web) return; } catch {} web = null; const again = setInterval(() => {
    let w; try { w = frame.contentWindow && frame.contentWindow.__web; } catch { return; }
    if (!w || !w.ready()) return; clearInterval(again); web = w; layout(); }, 150); });
  const wait = setInterval(() => {
    let w; try { w = frame.contentWindow && frame.contentWindow.__web; } catch { return; }
    if (!w || !w.ready()) return;
    clearInterval(wait); web = w;
    if (R23P && pend != null && pend !== startI) { web.go(pend, { jump: true }); pend = null; }   // r23: chosen on the still before the room was up
    layout().then(() => frames(4)).then(() => { document.body.classList.add('ready');
      if (!RM && !window.__r21) { const n = $('#name'); n.classList.add('glint'); n.addEventListener('animationend', () => n.classList.remove('glint'), { once: true }); } });
  }, 120);

  // ---- browsing between boxes ---------------------------------------------------------------------------------------
  // The neighbours peek at the stage edges (the app's carousel on a wide screen). Ways to move: the arrows at the stage
  // edges (they name the box they lead to), a click on a peeking neighbour, the box row and the All boxes list, the
  // left/right keys, a sideways trackpad swipe, and a drag on the empty stage (1:1, then a spring, as in the app).
  // The room plays the app's own hand-over (light, floor, wall) as the position passes between two boxes; the page's
  // name, panel, prices and tint change once, at the midpoint, with a short timed fade (as the app's UI does).
  const prevB = $('#prev'), nextB = $('#next'), peeks = [$('#peekL'), $('#peekR')], swipeEl = $('#swipe');
  let heroRect = null, PPP = 600;
  const NB = BOXDATA.length, clampI = (i) => ((i % NB) + NB) % NB;   // round 4: a ring, as in the app (Onyx -> Christmas -> Glass)
  function placeNav() {
    if (!web) return;
    const rs = web.boxRects().map((q) => ({ ...q, x0: q.x0 + fx0, x1: q.x1 + fx0 })), h = rs.find((q) => q.hero) || heroRect;
    const b = band(), L = phone() && !LAY ? 0 : b.l, R = phone() && !LAY ? hero.clientWidth : b.r;
    const cy = (heroRect.y0 + heroRect.y1) / 2;
    for (const [el, d] of [[peeks[0], -1], [peeks[1], 1]]) {
      const k = clampI(cur + d), q = rs.find((x) => x.k === k);
      if (!q) { el.hidden = true; continue; }
      if (h) PPP = Math.abs((q.x0 + q.x1) / 2 - (h.x0 + h.x1) / 2) || PPP;
      const x0 = Math.max(L + 6, q.x0), x1 = Math.min(R - 6, q.x1);
      el.hidden = x1 - x0 < 24; el.dataset.k = k; el.setAttribute('aria-label', `${BOXDATA[k].name} Box, ${BOXDATA[k].priceS}`);
      Object.assign(el.style, { left: x0 + 'px', width: x1 - x0 + 'px', top: q.y0 + 'px', height: q.y1 - q.y0 + 'px' });
    }
    for (const [el, d] of [[prevB, -1], [nextB, 1]]) {
      const k = clampI(cur + d); el.hidden = false;
      el.querySelector('.tip b').textContent = BOXDATA[k].name; el.querySelector('.tip span').textContent = BOXDATA[k].priceS;
      el.setAttribute('aria-label', `${d < 0 ? 'Previous' : 'Next'} box: ${BOXDATA[k].name}, ${BOXDATA[k].priceS}`);
      const nw = el.offsetWidth || 52, m = phone() ? 10 : 18; el.style.top = cy - nw / 2 + 'px'; el.style.left = (d < 0 ? L + m : R - nw - m) + 'px';
      // round 11: the arrows sit just outside the two neighbours (with the carousel, not at the screen edge)
      // round 11 (critic 2): the arrows flank the name, at the box's edges (clear of the neighbours at every width)
      if (LAY) { const nm = $('#name').getBoundingClientRect(), hr = hero.getBoundingClientRect(), half = Math.max((heroRect.x1 - heroRect.x0) / 2, nm.width / 2 + 24), cx = (heroRect.x0 + heroRect.x1) / 2;
        let x = d < 0 ? cx - half - nw - 6 : cx + half + 6;
        { const q = rs.find((z) => z.k === clampI(cur + d)); if (q) x = d < 0 ? (q.x1 + heroRect.x0) / 2 - nw / 2 : (heroRect.x1 + q.x0) / 2 - nw / 2; }   // c: in the gap between the box and its neighbour
        x = Math.max(8, Math.min(hero.clientWidth - nw - 8, x));
        el.style.top = (phone() ? (nm.top + nm.bottom) / 2 - hr.top : cy) - nw / 2 + 'px'; el.style.left = x + 'px'; }
    }
    if (LAY) Object.assign(swipeEl.style, { left: '0px', width: '100%', top: b.top - 40 + 'px', height: b.bottom - b.top + 80 + 'px', bottom: '' });
    else if (!phone()) Object.assign(swipeEl.style, { left: L + 'px', width: R - L + 'px', top: '84px', bottom: '96px', height: '' });
    else { const sp = $('.stage-space').getBoundingClientRect(), hr = hero.getBoundingClientRect();
      Object.assign(swipeEl.style, { left: '0px', width: '100%', top: sp.top - hr.top + 'px', height: sp.height + 'px', bottom: '' }); }
  }
  const go = (k) => { if (held()) { queue(clampI(k)); return; } if (web) web.go(clampI(k)); };
  // r23: a move before live (keys, wheel, a swipe on the still, the picker): the page shows that box's still and name now
  function preStill(k) { if (k === cur) { if (web) pend = null; return; } setBox(k); placePoster(); if (web) { web.go(k, { jump: true }); pend = null; } }
  // a sideways swipe on the still (finger or mouse) before live: one box per swipe
  if (R23P) { let sx = null, sy = 0;
    hero.addEventListener('pointerdown', (e) => { sx = held() ? e.clientX : null; sy = e.clientY; }, true);
    hero.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (held() && Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) go(aim() + (dx < 0 ? 1 : -1)); }, true); }
  const aim = () => (pend != null ? pend : web && web.target ? web.target() : cur);   // round 6: a second press during a glide goes one further
  prevB.addEventListener('click', () => go(aim() - 1)); nextB.addEventListener('click', () => go(aim() + 1));
  peeks.forEach((el) => {
    swipeOn(el, { onTap: (e) => tapAt(e, () => go(+el.dataset.k)) });   // a click goes there; a drag on it travels like anywhere on the stage
    el.addEventListener('click', (e) => { if (e.detail === 0) go(+el.dataset.k); });
    el.addEventListener('pointerenter', () => (el === peeks[0] ? prevB : nextB).classList.add('lit'));
    el.addEventListener('pointerleave', () => { prevB.classList.remove('lit'); nextB.classList.remove('lit'); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (openPop || !$('#odds').hidden || e.target.closest('#style, #open, input, textarea, select, [role="slider"]')) return;
    e.preventDefault(); go(aim() + (e.key === 'ArrowLeft' ? -1 : 1));
  });
  // a sideways trackpad swipe: 1:1 while the fingers move, then the spring settles on the next box (or back)
  { let g = null, tm = 0, tail = 0, tailDir = 0, tailAbs = 0;
    const finish = () => { if (!g) return; const d = g.d, g0 = g.start; tailDir = Math.sign(d); tailAbs = g.last; tail = performance.now() + 220; g = null;
      web.release(0, Math.abs(d) > 0.12 ? g0 + Math.sign(d) : null); };   // r19: one box per swipe
    let pw23 = 0;
    hero.addEventListener('wheel', (e) => {
      if (R23P && held() && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2) { e.preventDefault(); const now = performance.now();   // r23: before live, one box per sideways gesture
        if (now - pw23 > 220 && Math.abs(e.deltaX) > 3) go(aim() + Math.sign(e.deltaX)); pw23 = now; return; }
      if (!web || held() || Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2 && !g) return;
      // r19 (Mac trackpads): the momentum events that follow a released swipe (same way, fading) belong to it: absorbed,
      // so a swipe ends on one box instead of starting a second small drag that interrupts the spring
      const now = performance.now(), ax = Math.abs(e.deltaX);
      if (!g && now < tail && Math.sign(e.deltaX) === tailDir && ax <= tailAbs + 1) { e.preventDefault(); tail = now + 160; tailAbs = ax; return; }   // only while it keeps fading
      tail = 0;   // a growing delta (or the other way) is a new swipe
      e.preventDefault();
      // r19: a new swipe while this one is still open (the deltas had faded and rise again): this one ends here, one box each
      if (g && g.peak > 4 && g.low < g.peak * 0.3 && ax > g.low * 2 + 1.5) { clearTimeout(tm); finish(); tail = 0; }
      if (!g) g = { start: Math.round(web.target ? web.target() : web.pos()), d: 0, last: 0, peak: 0, low: 0 };   // mid-spring: from the box it is going to
      const dd = (e.deltaMode === 1 ? 16 : 1) * e.deltaX / PPP; g.last = ax; if (ax >= g.peak) { g.peak = ax; g.low = ax; } else g.low = Math.min(g.low, ax);
      if (Math.abs(g.d + dd) <= 1.05) { g.d += dd; web.drag(dd); } else web.drag(0);   // r19: still held (the room's safety release waits)
      clearTimeout(tm); tm = setTimeout(finish, 140);
    }, { passive: false });
  }
  // r22 (Lazar, 8 Dec: visitors come to open boxes): the vertical wheel over the boxes spins the ring, down = next. Only on
  // the stage band (the boxes and arrows), never over the header, the picker, "In this box" or the controls: there, and
  // once the page is scrolled down, the page scrolls as before. The ring wraps (Christmas -> Glass), as the arrows do. A mouse notch (a fixed delta, 100 on Windows) is one box each,
  // at most 3 per burst; a trackpad gesture is one box, its momentum tail absorbed (it ends at a 160 ms pause or a
  // rise after fading: a new gesture). Reduced motion: the same steps with its own glide. ?wheel=0: off.
  if (Q.get('wheel') !== '0') { let lastT = 0, lastAbs = 0, peak = 0, low = 0, base = 0; const WDBG = Q.get('wdbg') === '1';
    const OFF = '.top, .l-strip, .l-tabs, .pk, .sheet, .panel, #cta, .seg, .l-vals, #odds, .hits, a, button:not(#prev, #next, #hit, .peek)';
    const onRing = (e) => { if (e.target.closest && e.target.closest(OFF)) return false; let r = swipeEl.getBoundingClientRect();
      if (!r.height) { const t = $('.top'), l = label.getBoundingClientRect(); r = { top: t ? t.getBoundingClientRect().bottom : 0, bottom: l.top, left: 0, right: innerWidth }; }   // before the room is live: the band above the name (the still's boxes)
      return e.clientY >= r.top && e.clientY <= r.bottom && e.clientX >= r.left && e.clientX <= r.right; };
    hero.addEventListener('wheel', (e) => {
      const ay = Math.abs(e.deltaY); if (ay <= Math.abs(e.deltaX) * 1.2 || e.ctrlKey || openPop) return;   // sideways: the swipe above; pinch-zoom: the browser's
      if (!onRing(e) || (document.scrollingElement || document.documentElement).scrollTop > 2) return;   // scrolled down: the wheel brings the page back first
      const now = performance.now(), gap = now - lastT, dir = Math.sign(e.deltaY); lastT = now;
      const fresh = gap > 160, notch = (e.deltaMode === 1 || ay >= 50 && ay === lastAbs && gap > 8), rise = !fresh && peak > 4 && low < peak * 0.3 && ay > low * 2 + 1.5;
      if (WDBG) (window.__wl = window.__wl || []).push({ t: +now.toFixed(1), ts: +e.timeStamp.toFixed(1), ay: +ay.toFixed(2), fresh, rise, notch, peak: +peak.toFixed(2), low: +low.toFixed(2) });
      lastAbs = ay; if (fresh || rise) { peak = ay; low = ay; base = aim(); } else if (ay >= peak) { peak = ay; low = ay; } else low = Math.min(low, ay);
      if (fresh || rise || notch) {
        e.preventDefault(); const to = aim() + dir, d = clampI(to - base);
        if (Math.min(d, NB - d) <= 3) go(to); return;   // a burst of notches goes at most 3 boxes (either way round)
      }
      e.preventDefault();   // the rest of a gesture (its momentum tail) is absorbed
    }, { passive: false });
  }
  // r19: a tap goes to the box drawn under the pointer (a ray against the 3D boxes as they are now, mid-glide too); the
  // box being travelled to taps it (its own feedback, it never opens). No box there: the element's own action.
  function tapAt(e, fallback) {
    const fr = frame.getBoundingClientRect(), k = web && web.pick && e ? web.pick(e.clientX - fr.left, e.clientY - fr.top) : -1;
    if (k < 0) { if (fallback) fallback(); return; }
    if (k === clampI(aim())) { if (web) web.tap(); } else go(k);
  }
  // a drag on the empty stage (and on a phone, anywhere on the room) travels 1:1
  // web-d-speed: a mouse drag that starts inside a text selection left on this page (an earlier drag over a label selects
  // it) becomes the browser's own drag-and-drop: the pointer is cancelled after the first move and the ring stays put,
  // every swipe, until a click clears it (seen at Christmas in the speed runs). The selection is cleared on the press and
  // the page has no drag-and-drop of its own. ?r.r24=0: as before
  const DRAG24 = Q.get('r.r24') !== '0';
  if (DRAG24) document.addEventListener('dragstart', (e) => e.preventDefault(), true);
  function swipeOn(el, { onTap } = {}) {
    let down = false, x0 = 0, y0 = 0, lx = 0, lt = 0, v = 0, start = 0, mode = null, id = 0;
    el.addEventListener('pointerdown', (e) => { if (!web || e.button > 0) return; if (DRAG24) { const sel = getSelection(); if (sel && !sel.isCollapsed) sel.removeAllRanges(); } down = true; mode = null; x0 = lx = e.clientX; y0 = e.clientY; lt = performance.now(); v = 0; start = web.pos(); id = e.pointerId; if (web.hold) web.hold(true); try { el.setPointerCapture(id); } catch {} });   // captured at once: the drag keeps working when it leaves the element
    el.addEventListener('pointermove', (e) => {
      if (!down) return; const dx = e.clientX - x0, dy = e.clientY - y0;
      // r19: under 8 px it is a tap (a trackpad tap-to-click moves 1-2 px), whatever else happens
      if (!mode) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { mode = 'swipe'; try { el.setPointerCapture(id); } catch {} el.classList.add('dragging'); } else if (Math.abs(dy) > 10) { down = false; if (web.hold) web.hold(false); return; } else return; }
      const now = performance.now(), ddx = e.clientX - lx; v = 0.7 * v + 0.3 * (-ddx / PPP) / Math.max(0.008, (now - lt) / 1000); lx = e.clientX; lt = now;
      web.drag(-ddx / PPP);
    });
    const end = (e) => { if (!down) return; down = false; el.classList.remove('dragging'); if (web.hold) web.hold(false);
      if (mode !== 'swipe') { if (e && e.type === 'pointerup' && onTap) onTap(e); return; }
      // round 6: the client site's release rule (shared/ringDrag.ts): a flick over 0.35 px/ms past 0.04 of a box goes one
      // box that way; otherwise it stays below 0.28 of a box and goes max(1, round(turned)) boxes past it
      const d = web.pos() - start, g = Math.round(start), flick = Math.abs(v) * PPP / 1000 > 0.35 && Math.abs(d) > 0.04 && Math.sign(v) === Math.sign(d);
      const n = flick ? g + Math.sign(d) : Math.abs(d) <= 0.28 ? g : g + Math.sign(d) * Math.max(1, Math.round(Math.abs(d)));
      web.release(v, n); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);   // r19: a lost capture ends the drag
  }
  swipeOn(swipeEl, { onTap: (e) => tapAt(e, null) });   // r19: a tap on a box drawn under the empty stage goes there

  // ---- the hero box (round 5, the team: "the swipe should be made with a swipe"): the box never rotates. A sideways drag
  // on it travels between boxes 1:1, like the app's carousel, then springs to the next one; a click taps it (the room's
  // own feedback; it never opens). No hover motion (round 3).
  swipeOn(hit, { onTap: (e) => tapAt(e, () => { if (web) web.tap(); }) });
  hit.addEventListener('click', (e) => { if (e.detail === 0 && web) web.tap(); });   // keyboard Enter/Space
  // ---- the page follows the hero box --------------------------------------------------------------------------------
  const TOKV = ['ink', 'gold', 'em', 'glass', 'veil', 'shade', 'depth', 'bg1', 'bg2', 'bg3', 'acc', 'blur', 'shk', 'edk', 'edb', 'sha', 'veilA', 'bot', 'botA', 'b1', 'b2', 'b3', 'b4', 'bl', 'bb', 'bi', 'bg', 'bl8'];
  let tokNow = { ...BOXDATA[cur].tok }, tokAnim = 0;
  function putTok(t) { const st = document.documentElement.style;
    for (const k of TOKV) { const v = t[k];
      if (v.length === 3) st.setProperty('--' + k + '-rgb', v.map((x) => Math.round(x)).join(','));
      else if (v.length === 4 && k !== 'bl') st.setProperty('--' + k, `rgba(${v.slice(0, 3).map((x) => Math.round(x)).join(',')},${v[3].toFixed(3)})`);
      else if (k === 'bl') v.forEach((x, i) => st.setProperty('--bl' + (i + 1), x.toFixed(1) + '%'));
      else st.setProperty('--' + k, v[0].toFixed(3)); }
    st.setProperty('--depth-blur', t.blur[0].toFixed(1) + 'px'); }
  function fadeTok(to) {   // a short timed fade, never a position blend (no half-way grey text on half-way glass)
    const from = { ...tokNow }, t0 = performance.now(), D = RM ? 1 : 420, my = ++tokAnim;
    const f = (now) => { if (my !== tokAnim) return; const x = Math.min(1, (now - t0) / D), e = x * x * (3 - 2 * x);
      for (const k of TOKV) tokNow[k] = from[k].map((v, i) => v + (to[k][i] - v) * e); putTok(tokNow); if (x < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  function swapText(el, txt, dir, xf) {
    if (el.textContent === txt) return;
    if (RM) { el.textContent = txt; return; }
    if (xf && el.offsetParent) {   // r18 combined: a jump cross-fades with the room (the old text held over the new, 0.45 s), never a blank
      const g = el.cloneNode(true); g.removeAttribute('id'); g.setAttribute('aria-hidden', 'true'); g.classList.remove('out', 'in', 'glint');
      Object.assign(g.style, { position: 'absolute', left: el.offsetLeft + 'px', top: el.offsetTop + 'px', width: el.offsetWidth + 'px', margin: '0', pointerEvents: 'none', transition: 'none', animation: 'none', opacity: '1', transform: 'none' });   // no CSS entrance on the copy (it began at 0)
      el.parentNode.insertBefore(g, el);   // beside the name: the label's styles apply to the copy too
      el.classList.remove('out', 'in'); el.textContent = txt; const E = 'cubic-bezier(0.45,0,0.55,1)';
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: xf, easing: E }); g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: xf, easing: E }).onfinish = () => g.remove(); return; }
    el.style.setProperty('--dx', -6 * dir + 'px'); el.classList.add('out');
    setTimeout(() => { el.textContent = txt; el.style.setProperty('--dx', 6 * dir + 'px'); el.classList.remove('out'); el.classList.add('in');
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('in'))); }, 150);
  }
  // Mid-travel the page changes in three steps so no frame carries it all (one 140 ms frame before): the name and tint
  // now, the panel on the next frame, and what nobody sees move (selection, title, address, labels) once the box rests.
  let restWork = null;
  // perf (round 5): the room shading (two big blurred ellipses and the top-left veil) is painted once per box into one of
  // two stacked layers, and the two crossfade by opacity (compositor only). Tweening the colours as CSS variables
  // repainted those full-screen layers every frame of the fade (a ~100 ms frame mid-switch). The small elements take the
  // new tokens at once.
  let shadeFront = 0;
  const rgbaS = (c, a) => `rgba(${c.map(Math.round).join(',')},${(+a).toFixed(3)})`;
  function shadeOf(t) { const v = t.veil, va = t.veilA[0], b = t.bot, ba = t.botA[0];
    return [`radial-gradient(70% 62% at 30% 0%, ${rgbaS(v, va)} 0%, ${rgbaS(v, va * 0.55)} 45%, ${rgbaS(v, 0)} 100%)`,
      `radial-gradient(34% 34% at 14% 16%, ${rgbaS(v, t.spot ? t.spot[0] : 0.82)} 0%, ${rgbaS(v, (t.spot ? t.spot[0] : 0.82) * 0.73)} 50%, ${rgbaS(v, 0)} 100%)`,
      `radial-gradient(80% 52% at 45% 100%, ${rgbaS(b, ba)} 0%, ${rgbaS(b, ba * 0.62)} 55%, ${rgbaS(b, 0)} 100%)`]
      .concat(phone() && !LAY ? [`linear-gradient(180deg, ${rgbaS(v, 0.92)} 0%, ${rgbaS(v, 0.8)} 52%, ${rgbaS(v, 0)} 76%)`] : []).join(','); }   // phones: the headline sits on the room's top
  function putShade(t, instant) { const a = $('#shadeA'), b = $('#shadeB'); if (!a) return;
    const back = shadeFront ? a : b, front = shadeFront ? b : a;
    back.style.background = shadeOf(t); back.style.transition = instant || RM ? 'none' : ''; front.style.transition = instant || RM ? 'none' : '';
    back.style.opacity = '1'; front.style.opacity = '0'; shadeFront = 1 - shadeFront; }
  function setBox(k, first) {
    const dir = Math.sign(k - cur) || 1, jmp = !first && Math.min(Math.abs(k - cur), NB - Math.abs(k - cur)) >= 2; cur = k; const B = BOXDATA[k]; STYLES = B.styles;   // r18 combined: jmp = a jump (the room cross-fades)
    hero.dataset.box = B.key;   // round 18: the room's dark edge fade takes its colour here, at the midpoint (layouts.js)
    // round 19 (the arrow label named the old neighbour 1-2 s after a move): every place that names a box follows the
    // committed move (the tick below), and from the same moment: the box row and the picker read #row's data-named, the
    // Open label the face named on the slot (layouts.js), and the arrow labels cross-fade to the new neighbours in 0.2 s
    if (R19) { $('#row').dataset.named = k; slot.dataset.named = B.key; if (!first) tipsTo(k); }
    if (!first && R18) { if (belowNear) { cardsDirty = false; cardsSwap(k); } else cardsDirty = true; }
    putTok(B.tok); putShade(B.tok, first);
    const T = first ? (el, t) => { el.textContent = t; } : (el, t) => swapText(el, t, dir, LAY && R18 ? (jmp ? 450 : 280) : 0);   // r18 combined: the layout versions cross-fade the name (a jump with the room, 0.45 s; a step 0.28 s), never a blank
    if (!Q.has('noname')) T($('#name'), B.name + ' Box');
    if (document.body.dataset.ink !== B.ink) document.body.dataset.ink = B.ink;
    const panel = () => {
      if (cur !== k) return;
      const T = (el, t) => { if (el.textContent !== t) el.textContent = t; };   // instant: an animated swap inside the blurred panel re-layered it (a 130 ms frame)
      T($('#pnameB'), B.name + ' Box'); T($('#pprice'), B.priceS);
      const pp = $('#pprice'); if (pp.classList.contains('seasonal') !== B.seasonal) pp.classList.toggle('seasonal', B.seasonal);
      $('#pname').style.setProperty('--nfs', B.name.length > 7 ? '32px' : '');
      $('#pname .sw').style.setProperty('--c', B.colour);
      const bb = B.price >= 50;
      T($('#noticeB'), B.seasonal ? 'A seasonal box.' : bb ? '101% buyback on this box.' : 'No 101% buyback on this box.');
      T($('#noticeS'), B.seasonal ? 'Here for the holidays only.' : bb ? 'Sell back at 101%.' : 'Applies to boxes $50 and up.');
      const nt = $('#notice'); if (nt.classList.contains('good') !== bb) nt.classList.toggle('good', bb);
      setStyle(style, !first);
      if (!first && !$('#odds').hidden) openOdds();
      // round 6 (critic): the box row's ring follows the panel mid-travel (paint only: the selected chip also shows its
      // price, which widened it and re-laid the whole row, a 50-60 ms frame; that part waits for the rest)
      if (!Q.has('skipb')) $$('#row .bx').forEach((x) => { const on = +x.dataset.k === cur ? '1' : '0'; if (x.dataset.cur !== on) x.dataset.cur = on; });
    };
    const atRest = () => {
      if (cur !== k) return;
      $('#panel').setAttribute('aria-label', `Open the ${B.name} Box`);
      if (!Q.has('skipa')) mountCta(B, first);
      hit.setAttribute('aria-label', `${B.name} Box. Drag sideways for the other boxes. A tap never opens the box.`);
      hero.setAttribute('aria-label', B.name + ' Box'); document.title = 'LuxBox · ' + B.name + ' Box'; $('#oddsT').textContent = B.name + ' Box odds';
      $$('#row .bx').forEach((x) => { x.setAttribute('aria-selected', +x.dataset.k === cur); x.dataset.cur = +x.dataset.k === cur ? '1' : '0'; });
      $$('#pop-boxes .opt').forEach((x) => x.setAttribute('aria-selected', +x.dataset.k === cur));
      if (!Q.has('skipc')) try { const u = new URL(location.href); u.searchParams.set('box', B.key); u.searchParams.delete('start'); history.replaceState(null, '', u); } catch {}
      if (!first) { $('#live').textContent = `${B.name} Box, ${B.priceS}`; if (!R18) { cardsDirty = true; if (belowNear) setTimeout(() => { if (cur === k) { cardsDirty = false; cards(tab); } }, 700); } }   // round 18: in the layout versions the cards change at the midpoint (setBox)
    };
    if (first) { panel(); atRest(); return; }
    if (!Q.has('nopanel')) requestAnimationFrame(() => requestAnimationFrame(panel));
    restWork = Q.has('norest') ? null : atRest;
  }
  function tipsTo(k) { for (const [el, d] of [[prevB, -1], [nextB, 1]]) { const j = clampI(k + d);
    const put = (e, t) => { if (e.offsetParent && getComputedStyle(e.parentNode).opacity !== '0') swapText(e, t, d, 200); else e.textContent = t; };   // hidden (travelling): at once
    put(el.querySelector('.tip b'), BOXDATA[j].name); put(el.querySelector('.tip span'), BOXDATA[j].priceS);
    el.setAttribute('aria-label', `${d < 0 ? 'Previous' : 'Next'} box: ${BOXDATA[j].name}, ${BOXDATA[j].priceS}`); } }
  setBox(cur, true);
  // the travel: read the room's position every frame; the hero changes at the midpoint
  { let was = false;
    const tick = () => {
      if (web) { const p = web.pos(), mv = web.moving(), k = clampI(Math.round(R19 && mv && web.target ? web.target() : p));   // round 19: names follow the committed target (a drag: where it is)
        if (mv || mixP !== null) { ctaMix(p); if (!mv && Math.abs(p - Math.round(p)) < 1e-4) mixP = null; }
        if (k !== cur && !Q.has('noswap')) { const t0 = performance.now(); setBox(k); (window.__perf = window.__perf || []).push(['setBox', performance.now() - t0]); }
        if (!mv && was === mv && restWork) { const w = restWork; restWork = null; setTimeout(w, 60); }
        if (mv !== was) { const t0 = performance.now(); was = mv; if (!Q.has('notravel')) hero.classList.toggle('travel', mv); if (!mv) { placeNav(); if (restWork) { const w = restWork; restWork = null; setTimeout(w, 60); } } (window.__perf = window.__perf || []).push(['travel' + mv, performance.now() - t0]); } }
      requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  // ---- perf: the hero off screen (scrolled to the cards) pauses the room, the button's shader and the ticker
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { const v = e.intersectionRatio > 0.04;
    window.CTA_PAUSED = !v; document.body.classList.toggle('offhero', !v); if (web && web.setVisible) web.setVisible(v); }, { threshold: [0, 0.04, 0.2] }).observe(hero);
  window.__page = { layout, go, get web() { return web; }, get cur() { return cur; }, get pend() { return pend; },
    flush() { if (pend == null || !web) return; const k = pend; pend = null; if (k !== cur) web.go(k); } };
})();
