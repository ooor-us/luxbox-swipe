// lux.box web home, prototype D "The Stage" (10 Dec). Demo data only: nothing here calls the client API.
// The stage is the live room engine (web-home round 23 with its fixes, layout B3) in a same-origin frame. Its own UI
// is hidden; this page chooses boxes through its row, reads which box is on screen from its hero, places D's controls
// under the box's name, and asks the room for its hop when Open is pressed.
// URL hooks for tests: ?box=<key>  ?feed=0 (no live arrivals)  ?grail=1 (a Grail arrives first)  ?snd=1 (sounds on)
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const Q = new URLSearchParams(location.search);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- data -------------------------------------------------------------------------------------------------------
  // The nine boxes in the room's ring order. Prices: box_display_names.json. Max value: the client's default for the
  // price (catalogPolicy.js recommendedMaximumPrizeMultiplier: 20x at $100 up to 35x, by log price); min value: the
  // lowest band's floor, 0.25x. Odds: defaultPackTierProbabilitiesPpm(price, style), Grail first. mood: the room's own
  // light (wall and floor), used to tint the band colours. one: the max pull's "1 in N" (demo; maxPull.probabilityPpm).
  // lux.box today (GET /api/boxes?view=summary, read 10 Dec): per box and style, the band odds (Grail first), the band
  // floors in dollars (Grail first) and the Grail ceiling. Christmas is an OOOR seasonal room with no live box: its bands
  // are Sapphire's scaled to its $250 price.
  const LIVE = {"glass":{"safe":[[0.1,34.67,40.23,0.1,0.1,24.8],[1.8,1.2,1,0.8,0.5,0.25],110],"normal":[[3.0,16.0,31.0,25.0,14.0,11.0],[1.8,1.2,1,0.8,0.5,0.25],110],"high":[[15.0,3.75,6.25,9.38,11.25,54.38],[1.8,1.2,1,0.8,0.5,0.25],110]},"quartz":{"safe":[[0.1,31.5,43.4,0.1,0.1,24.8],[9,6,5,4,2.5,1.25],550],"normal":[[3.0,16.0,31.0,25.0,14.0,11.0],[9,6,5,4,2.5,1.25],550],"high":[[15.0,3.75,6.25,9.38,11.25,54.38],[9,6,5,4,2.5,1.25],550]},"pearl":{"safe":[[0.1,21.98,52.92,0.1,0.1,24.8],[90,60,50,40,25,15],5500],"normal":[[3.0,16.0,31.0,25.0,14.0,11.0],[90,60,50,40,25,15],5500],"high":[[15.0,3.75,6.25,9.38,11.25,54.38],[90,60,50,40,25,15],5500]},"ruby":{"safe":[[0.1,21.4,53.5,0.1,0.1,24.8],[180,120,100,80,50,35],11000],"normal":[[3.0,16.0,31.0,25.0,14.0,11.0],[180,120,100,80,50,35],11000],"high":[[15.0,3.75,6.25,9.38,11.25,54.38],[180,120,100,80,50,35],11000]},"sapphire":{"safe":[[0.1,24.65,50.25,0.1,0.1,24.8],[360,240,200,160,100,70],22000],"normal":[[3.0,16.0,31.0,25.0,14.0,11.0],[360,240,200,160,100,70],22000],"high":[[15.0,3.75,6.25,9.38,11.25,54.38],[360,240,200,160,100,70],22000]},"emerald":{"safe":[[0.58,22.65,51.77,0.1,0.1,24.8],[720,480,400,320,200,150],44000],"normal":[[3.0,16.0,31.0,25.0,14.0,11.0],[720,480,400,320,200,150],44000],"high":[[15.0,3.75,6.25,9.38,11.25,54.38],[720,480,400,320,200,150],44000]},"amethyst":{"safe":[[0.1,24.0,50.9,0.1,0.1,24.8],[1800,1200,1000,800,500,400],110000],"normal":[[3.0,16.0,31.0,25.0,14.0,11.0],[1800,1200,1000,800,500,400],110000],"high":[[15.0,3.75,6.25,9.38,11.25,54.38],[1800,1200,1000,800,500,400],110000]},"onyx":{"safe":[[0.1,23.17,51.73,0.1,0.1,24.8],[4500,3000,2500,2000,1250,1000],500000],"normal":[[3.0,16.0,31.0,25.0,14.0,11.0],[4500,3000,2500,2000,1250,1000],500000],"high":[[15.0,3.75,6.25,9.38,11.25,54.38],[4500,3000,2500,2000,1250,1000],500000]}};
  LIVE.xmas = Object.fromEntries(Object.entries(LIVE.sapphire).map(([s, [o, f, g]]) => [s, [o, f.map((x) => x * 1.25), g * 1.25]]));
  const BOXES = [
    { k: 'glass', n: 'Glass', p: 1, mx: 6, gem: 'radial-gradient(circle at 35% 30%, #fff, #C9D2D8 45%, #7F8B94)', mood: '#C7CED2', one: 25000 },
    { k: 'quartz', n: 'Quartz', p: 5, mx: 11, gem: 'radial-gradient(circle at 35% 30%, #FBE3E7, #D99AA6 50%, #8E4B59)', mood: '#E2AEB4', one: 30000 },
    { k: 'pearl', n: 'Pearl', p: 50, mx: 18, gem: 'radial-gradient(circle at 35% 30%, #fff, #EAD9C9 50%, #A79580)', mood: '#E5D3BA', one: 40000 },
    { k: 'ruby', n: 'Ruby', p: 100, mx: 20, gem: 'radial-gradient(circle at 35% 30%, #F49AA4, #B0223A 50%, #4E0814)', mood: '#D98680', one: 50000 },
    { k: 'sapphire', n: 'Sapphire', p: 200, mx: 22, gem: 'radial-gradient(circle at 35% 30%, #A9C4FF, #2C49A8 50%, #0F1A48)', mood: '#93A9D6', one: 60000 },
    { k: 'emerald', n: 'Emerald', p: 400, mx: 24, gem: 'radial-gradient(circle at 35% 30%, #A6E8C4, #1E7A55 50%, #0A3324)', mood: '#93C3A2', one: 80000 },
    { k: 'amethyst', n: 'Amethyst', p: 1000, mx: 30, gem: 'radial-gradient(circle at 35% 30%, #DCC6FA, #6C40A0 50%, #2A1442)', mood: '#B9A0D2', one: 100000 },
    { k: 'onyx', n: 'Onyx', p: 2500, mx: 33, gem: 'radial-gradient(circle at 35% 30%, #6A6560, #1A1816 55%, #050404)', mood: '#D9A86A', one: 120000 },
    { k: 'xmas', n: 'Christmas', p: 250, mx: 23, gem: 'radial-gradient(circle at 35% 30%, #E58A92, #7A1526 50%, #2E050C)', mood: '#D7B47A', one: 60000, limited: true },
  ];
  // max value = the box's top watch (its max pull), at most the client's default for the price; the demo sample has no
  // watch under $6, so Glass keeps the default
  const SW = { glass: '#BCC3C8', quartz: '#D49BA6', pearl: '#E4D5C2', ruby: '#9A2836', sapphire: '#2D4888', emerald: '#1E684C', amethyst: '#5D3D82', onyx: '#24211E', xmas: '#7A1526' };
  // max value: the live max pull's market value per box (BoxDetails.tsx "Max value"; the same for every style);
  // Christmas: Sapphire's x 1.25. A watch is named only for Onyx (the Showroom's RM65-01 Rose Gold), with no picture
  const MAXV = { glass: 110, quartz: 550, pearl: 5355, ruby: 11000, sapphire: 22000, emerald: 42909, amethyst: 103730, onyx: 360000, xmas: 27500 };
  const MAXW = { onyx: ['Richard Mille', 'RM65-01 Rose Gold'] };
  BOXES.forEach((b) => { b.sw = SW[b.k]; b.hi = MAXV[b.k]; });
  const BI = Object.fromEntries(BOXES.map((b, i) => [b.k, i]));
  const WATCHES = (window.WATCHES || []).slice().sort((a, b) => b.v - a.v);
  // payout bands (CatalogPresentation.gradeLabel; band multiples from the client's catalogPolicy.js; Normal odds for a
  // $100 and a $2,500 box from defaultPackTierProbabilitiesPpm)
  const BANDS = [['t-grail', 'Grail', 1.8, '--b-grail'], ['t-legend', 'Legendary', 1.35, '--b-legend'], ['t-epic', 'Epic', 1.1, '--b-epic'], ['t-exc', 'Exceptional', 1, '--b-exc'], ['t-dist', 'Distinct', 0.35, '--b-dist'], ['t-classic', 'Classic', 0.25, '--b-classic']];
  // Box Style: the three styles customers see (catalogPolicy.js PACK_STYLE_PRESENTATION; 50/50 is solved but hidden from
  // customers, catalog_disclosure.go hiddenPackStyles). The band ranges stay; the odds change per style.
  const STYLES = { safe: ['Safe', "75% of pulls land at or above the case price. Odds are disclosed by payout band."], normal: ['Normal', "50% of pulls land at or above the case price. Odds are disclosed by payout band."], high: ['High', "25% of pulls land at or above the case price. Odds are disclosed by payout band."] };
  const SI = { safe: 0, normal: 1, high: 2 };
  const bandsFor = (b, s = sty) => { const [o, f] = LIVE[b.k][s];
    return BANDS.map(([c, l, , v], i) => ({ c, l, v, lo: f[i], hi: i === 0 ? LIVE[b.k][s][2] : f[i - 1] - 0.01, o: o[i] })); };
  const bandOf = (b, x) => { const B = bandsFor(b); return B.find((t) => x >= t.lo) || B[5]; };
  const money = (v, k) => '$' + (v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : k && v >= 1e5 ? Math.round(v / 1e3) + 'K' : v < 10 && v % 1 ? v.toFixed(2) : Math.round(v).toLocaleString('en-US'));
  const kfmt = (v) => '$' + (v >= 1e6 ? (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : v >= 1e3 ? (v / 1e3).toFixed(v >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'K' : v < 10 && v % 1 ? v.toFixed(2) : Math.round(v));
  // as the client: multiples to two decimals (winMultiplier.ts), band odds to one decimal
  const xfmt = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '×';
  const pct = (x) => { const r = Math.round(x * 10) / 10; return x > 0 && r === 0 ? '<0.1%' : String(r) + '%'; };   // PayoutBands.tsx: one decimal
  // round 4 (start speed): D's watch pictures wait until the room is live (they took bandwidth and decode time from the
  // room's first seconds); until then each <img> holds a 1 px stand-in and its address in data-src, then fades in
  const PH = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  let imgOpen = false; const wsrc = (w) => `d/w/${w.i}.webp`;
  const wimg = (w) => (imgOpen ? wsrc(w) : `${PH}" data-src="${wsrc(w)}`);
  function openImgs() { if (imgOpen) return; imgOpen = true; document.body.classList.add('imgs');
    $$('img[data-src]').forEach((i) => { i.src = i.dataset.src; delete i.dataset.src; }); next(); if (NAVTOP) loadCta(); }
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- icons (sidebar) ----------------------------------------------------------------------------------------------
  const IC = {
    box: '<path d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16z"/><path d="M3.5 8 12 12.5 20.5 8M12 12.5v8"/>',
    watch: '<circle cx="12" cy="12" r="5.5"/><path d="M9 6.5 9.6 3h4.8l.6 3.5M9 17.5l.6 3.5h4.8l.6-3.5M12 9.5V12l1.6 1"/>',
    vault: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    gift: '<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M2.5 9h19M12 9v11.5M12 9C10 4.5 6 5 7.5 7.5 8.5 9 12 9 12 9zM12 9c2-4.5 6-4 4.5-1.5C15.5 9 12 9 12 9z"/>',
    gem: '<path d="M6 4h12l3.5 5L12 20.5 2.5 9z"/><path d="M2.5 9h19M9 4l3 5 3-5M8.5 9 12 20.5 15.5 9"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="m6 6 3.5 3.5M18 6l-3.5 3.5M6 18l3.5-3.5M18 18l-3.5-3.5"/>',
    shield: '<path d="M12 3.5 5 6v5.5c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    book: '<path d="M4 5.5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1z"/><path d="M12 6.5v13"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5m0-5-5 5"/>',
    sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
  $$('[data-i]').forEach((a) => { if (IC[a.dataset.i]) { if (a.classList.contains('tog')) a.querySelector('span').insertAdjacentHTML('afterbegin', svg(a.dataset.i)); else a.insertAdjacentHTML('afterbegin', svg(a.dataset.i)); } });
  $('#flash span').innerHTML = svg('spark') + '<span>Flashes</span>';

  // ---- toast and demo notices ---------------------------------------------------------------------------------------
  let tt = 0;
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3000); };
  document.addEventListener('click', (e) => { const d = e.target.closest('[data-demo]'); if (d) { e.preventDefault(); toast(d.dataset.demo + ' Demo: nothing is charged.'); closeMenus(); } });

  // ---- state ---------------------------------------------------------------------------------------------------------
  const NAVTOP = document.documentElement.classList.contains('navtop');
  let cur = BI[Q.get('box')] ?? BI.onyx, sty = 'normal', qty = 1, band = 0, all = false;
  const B = () => BOXES[cur];

  // ---- the room (round 23 engine, B3 layout) in a frame --------------------------------------------------------------
  const frame = $('#room'), stage = $('#stage');
  const HIDE = `.top,.l-strip,.l-tabs,.sheet,#below,.l-hint,.l-keys,#toast,#prev,#next,.nav,.loadbar,.l-mar{display:none!important}
    #label,#panel,.r21cue,.r21-cue{visibility:hidden!important}
    html,body{overflow:hidden!important;scrollbar-width:none}body::-webkit-scrollbar{display:none}`;
  let inner = null, innerWin = null; const BOXK = +(Q.get('boxk') || 0.8);
  if (!frame.getAttribute('src')) frame.src = `stage.html?layout=B3&r18=1&box=${B().k}`;   // normally set from the head (d.html)
  // the frame's own style goes in as early as its document exists, so its header never shows
  const early = setInterval(() => { let d; try { d = frame.contentDocument; } catch { return; }
    if (!d || !d.head || d.location.href === 'about:blank') return;
    if (!d.getElementById('d-hide')) { const s = d.createElement('style'); s.id = 'd-hide'; s.textContent = HIDE; d.head.appendChild(s); }
    if (d.readyState !== 'loading') { clearInterval(early); hook(d); } }, 25);
  const NAME2I = Object.fromEntries(BOXES.map((b, i) => [b.n.toLowerCase(), i]));
  // nav=top: the free space on the stage, in the room frame's own pixels (the frame is scaled by --rz)
  function navBand(b) { const st = $('#stage').getBoundingClientRect(), rz = parseFloat(getComputedStyle(st && $('#stage')).getPropertyValue('--rz')) || 1;
    const top = $('#boxrow').getBoundingClientRect().bottom - st.top + (innerHeight <= 840 ? 34 : 22) + (PK === 'a' || PK === 'c' ? 16 : 0), bot = $('#ctl').getBoundingClientRect().top - st.top + 10;
    const l = $('.col.l').getBoundingClientRect().right - st.left, r = $('.col.r').getBoundingClientRect().left - st.left;
    return { ...b, x: (st.width / 2) / rz, top: top / rz, bottom: bot / rz, maxW: Math.min((r - l) * 0.26, 400) / rz, maxH: Math.min(bot - top, st.height * 0.44) / rz }; }
  function hook(d) {
    inner = d; innerWin = frame.contentWindow;
    const hero = d.getElementById('hero'); if (!hero) return;
    // the room page sets data-box the moment its ring commits to a box (a swipe: at release); its aria-label only once the
    // ring is at rest, which after a swipe's glide is ~2 s later, so the name, Open and the rest followed late (?dsync=0: as before)
    const KEY2I = Object.fromEntries(BOXES.map((b, i) => [b.k, i])), DSYNC = Q.get('dsync') !== '0';
    const read = () => { const kb = DSYNC ? KEY2I[hero.dataset.box] : null; const w = (hero.getAttribute('aria-label') || '').split(' ')[0].toLowerCase(); const i = kb != null ? kb : NAME2I[w]; if (i == null) return;
      // a box chosen on this page wins over the room's name until the room arrives there (it passes others on the way)
      if (want != null) { if (i === want) want = null; else if (performance.now() - wantT < 3000) return; else want = null; }
      if (i !== cur) setBox(i, false, ringDir(i)); };
    new MutationObserver(read).observe(hero, { attributes: true, attributeFilter: ['aria-label', 'data-box'] });
    // D's box is smaller than B3's (the cards stand beside it): the room's band, scaled about its foot, so the name and
    // the controls keep their place under the box
    const L = innerWin.LAYOUT; if (L && L.band && !L._d) { const orig = L.band; L._d = 1; L.band = () => { const b = orig(); if (NAVTOP && innerWidth > 1100) return navBand(b); const k = innerWidth <= 1100 ? 1 : BOXK; const dy = innerWidth <= 1100 ? 0 : Math.round(innerHeight * 0.045); return { ...b, top: b.top + dy, bottom: b.bottom + dy, maxW: b.maxW * k, maxH: (b.maxH || 1e9) * k }; };
      try { innerWin.__page && innerWin.__page.layout(); } catch {} }
    // A cold load may show the shelf before the stage frame has attached its buttons.
    // Forward only the last choice and allow the usual commit observer to reconcile it.
    if (want != null) { wantT = performance.now(); roomGo(want); }
    read(); placeCtl(); setTimeout(placeCtl, 600); setTimeout(placeCtl, 2000);
    // the pictures and the live feed start once the room is live (its page marks itself ready)
    const rd = () => d.body && d.body.classList.contains('ready');
    if (rd()) openImgs(); else if (d.body) new MutationObserver((m, o) => { if (rd()) { o.disconnect(); setTimeout(openImgs, 150); } }).observe(d.body, { attributes: true, attributeFilter: ['class'] });
    // the room listens to keys inside its frame; the page's own arrows go through goBox
  }
  const roomGo = (i) => { if (!inner) return false; const b = inner.querySelector(`#row .bx[data-k="${i}"]`); if (b) { b.click(); return true; } return false; };
  const hop = () => { try { const r = inner && inner.getElementById('room'); const w = r && r.contentWindow.__web; if (w && w.hop) w.hop(); } catch {} };
  // D's controls sit where the room's own name stands (its label, kept in place but hidden)
  function placeCtl() {
    if (!inner || innerWidth <= 1100) return; const l = inner.getElementById('label'); if (!l) return;
    const r = l.getBoundingClientRect(); if (!r.height) return; const z = parseFloat(getComputedStyle(stage).getPropertyValue('--rz')) || 1;
    const y = Math.round(r.top * z - 4), c = $('#ctl'); if (Math.abs((parseFloat(c.style.top) || 0) - y) > 1) c.style.top = y + 'px';
  }
  addEventListener('resize', () => setTimeout(placeCtl, 60));

  // ---- box row (half width: gem and price; the chosen one opens out with its name) ----------------------------------
  const row = $('#boxrow');
  // nav=top, 11 Dec (the team, Santiago: "boring circles"): three pickers to compare, ?picker=a|b|c (dots stays the default)
  //   a  a shelf of the real boxes (d/w/box-<k>.webp, cut from the room), name and price under each; the chosen one lifts
  //   b  names and prices in one row (the Figma bar); the chosen one becomes a pill in its box's own material (web/cta)
  //   c  a price ladder: a thin rail, a tick per box in price order, Christmas apart; the chosen one lifts above it
  // Every item keeps its size whatever is chosen (the chosen one only changes look and transform), so nothing moves.
  const PK = NAVTOP ? (document.documentElement.dataset.pk || 'dots') : 'dots';
  const bimg = (b) => `<img class="bi" src="d/w/box-${b.k}.webp" alt="" decoding="async" fetchpriority="low">`;
  const star = '<svg class="star" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 .6 6 4 9.4 5 6 6 5 9.4 4 6 .6 5 4 4z"/></svg>';
  const lbl = (b) => `${b.n} Box, ${b.limited ? 'Limited release, ' : ''}${money(b.p)}`;
  document.documentElement.dataset.pk = PK;
  // A2 front, A3 raised lid, A4 fine outline. Keep the Glacier override local to the picker.
  function miniBox(b, i) {
    const [, mid, dark] = b.gem.match(/#[\da-f]+/gi);
    const [body, edge, sw] = b.k === 'glass' ? ['#6A8CAA', '#2E4C67', '#7F9FBA'] : [mid, dark, b.sw];
    const angled = PK === 'a3', line = PK === 'a4';
    const pearl = b.k === 'pearl';
    const paint = pearl ? 'url(#case-pearl)' : body;
    return `<button class="bx mini" role="option" data-i="${i}" aria-selected="false" aria-label="${lbl(b)}"
      style="--sw:${sw};--leather:${body};--rim:${edge};--light:${b.k === 'glass' ? sw : b.mood}">
      <svg class="case" viewBox="0 0 32 26" aria-hidden="true" fill="${paint}" stroke-linejoin="round">
        ${pearl ? '<defs><linearGradient id="case-pearl" x2="1" y2=".5"><stop stop-color="#cfb696"/><stop offset=".48" stop-color="#fff5e5"/><stop offset="1" stop-color="#dbc5aa"/></linearGradient></defs>' : ''}
        ${angled ? '<path d="M1 7 6 1H30L26 7Z" fill="var(--lid)"/><path d="M26 7 30 1 31 18 26 25Z" fill="var(--rim)"/><path d="M26 14 30.5 8" stroke="#0006"/>' : ''}
        <g transform="${angled ? 'translate(0 6) scale(.86 .76)' : 'translate(1 1)'}">
          <rect width="30" height="24" rx="3" fill-opacity="${line ? '.32' : '1'}" stroke="var(--key)" stroke-width="${line ? 1.8 : 1}"/>
          <path d="M1 9V3Q1 1 3 1H27Q29 1 29 3V9Z" fill="var(--lid)" opacity="${line ? '.25' : '.65'}"/>
          <path d="M0 9.5H30" stroke="${line ? 'var(--key)' : 'var(--rim)'}" stroke-width="1.5"/>
          <path d="M0 5V3Q0 0 3 0H5M25 0H27Q30 0 30 3V5M0 19V21Q0 24 3 24H5M25 24H27Q30 24 30 21V19" stroke="#edcb88" stroke-width="2" fill="none"/>
          <rect x="12" y="7" width="6" height="7" rx="1.5" fill="#ffdc90" stroke="#916730"/>
          <path d="M15 10v2" stroke="#634524" stroke-width="1.5"/>
        </g>
      </svg>${b.limited ? star : ''}
      <span class="case-label" aria-hidden="true">${b.n} <span class="num">${money(b.p)}</span></span>
    </button>`;
  }
  if (['a2', 'a3', 'a4'].includes(PK)) row.innerHTML = BOXES.map(miniBox).join('');
  else if (PK === 'a') row.innerHTML = BOXES.map((b, i) => `<button class="bx" role="option" data-i="${i}" aria-selected="false" aria-label="${lbl(b)}" style="--c:${b.gem};--sw:${b.sw}"><span class="bw"><span class="halo" aria-hidden="true"></span>${bimg(b)}${b.limited ? star : ''}</span><span class="nm2" data-t="${b.n}">${b.n}</span><span class="pr2 num">${money(b.p)}</span></button>`).join('');
  else if (PK === 'b') row.innerHTML = BOXES.map((b, i) => `<button class="bx" role="option" data-i="${i}" aria-selected="false" aria-label="${lbl(b)}" style="--c:${b.gem};--sw:${b.sw}"><span class="mt" aria-hidden="true"></span>${bimg(b)}<span class="tx2"><span class="nm2" data-t="${b.n}">${b.n}</span><span class="pr2 num" data-t="${money(b.p)}">${money(b.p)}</span></span>${b.limited ? star : ''}</button>`).join('');
  else if (PK === 'c') row.innerHTML = '<span class="rail" aria-hidden="true"></span>' + BOXES.map((b, i) => `<button class="bx${b.limited ? ' apart' : ''}" role="option" data-i="${i}" data-p="${money(b.p)}" aria-selected="false" aria-label="${lbl(b)}" style="--c:${b.gem};--sw:${b.sw}"><span class="lift" aria-hidden="true"><b>${b.n}</b> <span class="num">${money(b.p)}</span></span><span class="tk" aria-hidden="true">${b.limited ? star : ''}</span><span class="nm2">${b.n}</span></button>`).join('');
  else
  row.innerHTML = BOXES.map((b, i) => `<button class="bx" role="option" data-i="${i}" aria-selected="false" aria-label="${b.n} Box, ${b.limited ? 'Limited release, ' : ''}${money(b.p)}" style="--c:${b.gem}"><span class="gw"><span class="gem" style="--sw:${b.sw}"></span>${b.limited ? '<svg class="star" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 .6 6 4 9.4 5 6 6 5 9.4 4 6 .6 5 4 4z"/></svg>' : ''}</span><span class="nm2">${b.n}</span><span class="pr2 num">${money(b.p)}</span>${b.limited ? '<span class="lim" aria-hidden="true"></span>' : ''}<span class="tip" aria-hidden="true">${b.n} · ${money(b.p)}${b.limited ? ' · Limited release' : ''}</span></button>`).join('');
  row.addEventListener('click', (e) => { const b = e.target.closest('.bx'); if (b) goBox(+b.dataset.i); });
  let want = null, wantT = 0;
  function goBox(i, dir) { i = (i + BOXES.length) % BOXES.length; if (i === cur) return; const d = dir || ringDir(i); want = i; wantT = performance.now(); setBox(i, true, d); roomGo(i); }
  $('#prev').addEventListener('click', () => goBox(cur - 1, -1));
  $('#next').addEventListener('click', () => goBox(cur + 1, 1));
  document.addEventListener('keydown', (e) => { if (e.target.closest('input, textarea, select, [role="menu"], .modal')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); goBox(cur - 1, -1); } if (e.key === 'ArrowRight') { e.preventDefault(); goBox(cur + 1, 1); } });

  // ---- the box on screen --------------------------------------------------------------------------------------------
  let first = true, nameT = 0;
  // the shorter way round the ring of nine: Glass to Christmas is one step back, not eight forward
  function ringDir(i) { const n = BOXES.length, d = ((i - cur + 1.5 * n) % n) - n / 2; return d >= 0 ? 1 : -1; }
  let lastDir = 1;
  function setBox(i, fromPage, dir = 1) { lastDir = dir;
    const changed = i !== cur || first; cur = i; const b = B();
    document.body.dataset.box = b.k; document.documentElement.style.setProperty('--mood', b.mood);
    $$('.bx', row).forEach((x) => x.setAttribute('aria-selected', String(+x.dataset.i === i)));
    // the name slides out the way the room moves, the new one in
    const h = $('#name'), sp = h.querySelector('span');
    if (first || RM) sp.textContent = b.n + ' Box';
    else if (changed) { clearTimeout(nameT); h.style.setProperty('--dir', dir); sp.className = 'out'; nameT = setTimeout(() => { sp.textContent = b.n + ' Box'; sp.className = 'in'; }, 150); }
    $('#live').textContent = b.n + ' Box, ' + money(b.p);
    $('#feedBox').textContent = b.n; $('#oddsT').textContent = 'Choose Your Box Style';
    fillStats(); fillMaxPull(); fillOdds(); fillInside(); price(!first); if (NAVTOP) showMat();
    if (changed && !first) feedSwitch();
    first = false;
  }
  function fillStats() { const b = B(), S = bandsFor(b); { const off = !!b.limited || b.p < 50, bb = $('#bb'); bb.classList.toggle('off', off); bb.setAttribute('aria-hidden', String(off)); } $('#vmin').textContent = money(S[5].lo); $('#vmax').textContent = money(b.hi); $('#styT').textContent = STYLES[sty][0]; $('#oddsStyle').textContent = STYLES[sty][0]; }
  // round 4 (the team): only the box's max value, as the client's box page ("Max value", BoxDetails.tsx). lux.box names no
  // watch for a box (its public data drops the top pull); Onyx's $360,000 is the Showroom's RM65-01 Rose Gold, named
  // without a picture (our set has only the Titanium one, and a near look-alike is never shown in its place)
  function fillMaxPull() { const b = B(), m = MAXW[b.k];
    $('#maxp').innerHTML = `<div class="wi"><span class="gem" style="--sw:${b.sw}"></span></div><div class="tx"><span class="cap">Max value</span><div class="v num">${money(b.hi)}</div><p class="mn">${m ? `<span>${esc(m[0])}</span> ${esc(m[1])}` : `${esc(b.n)} Box`}</p></div>`; }
  function fillOdds() { const b = B(), S = bandsFor(b);
    const ob = $('#obar'); if (ob.children.length !== S.length) ob.innerHTML = S.map((t) => `<i style="background:var(${t.v})"></i>`).join(''); S.forEach((t, k) => { ob.children[k].style.width = Math.max(t.o, 1.5) + '%'; });
    $('#olist').innerHTML = S.map((t) => `<span><i style="background:var(${t.v})"></i>${t.l}<b class="num">${pct(t.o)}</b></span>`).join('');
    $('#oddsB').innerHTML = S.map((t) => `<tr><td><i style="background:var(${t.v})"></i>${t.l}</td><td class="num">${money(t.lo)} – ${money(t.hi)}</td><td class="r num">${pct(t.o)} odds</td></tr>`).join('');
    $('#oddsSub').textContent = `${STYLES[sty][0]}: ${STYLES[sty][1]}`; }

  // ---- Box Style -------------------------------------------------------------------------------------------------------
  const styPop = $('#styPop'), styBtn = $('#styBtn');
  styPop.innerHTML = Object.entries(STYLES).map(([k, [n, d]]) => `<button role="option" data-s="${k}" aria-selected="${k === sty}"><b>${n}</b><span>${d}</span></button>`).join('');
  styBtn.addEventListener('click', (e) => { e.stopPropagation(); const o = styPop.hidden; closeMenus(); styPop.hidden = !o; styBtn.setAttribute('aria-expanded', String(o)); if (o) styPop.querySelector('[aria-selected="true"]').focus(); });
  styPop.addEventListener('click', (e) => { const x = e.target.closest('[data-s]'); if (!x) return; sty = x.dataset.s; $$('[data-s]', styPop).forEach((y) => y.setAttribute('aria-selected', String(y === x))); closeMenus(); styBtn.focus(); fillStats(); fillMaxPull(); fillOdds(); fillInside(); });

  // ---- quantity and Open ----------------------------------------------------------------------------------------------
  const QS = [1, 2, 3, 5, 10];
  $('#qty').innerHTML = '<span class="thumb" aria-hidden="true"></span>' + QS.map((n) => `<button role="radio" aria-checked="${n === 1}" data-n="${n}">×${n}</button>`).join('');
  const thumb = () => { const x = $('#qty [aria-checked="true"]'), t = $('#qty .thumb'); if (!x || !x.offsetWidth) return; t.style.width = x.offsetWidth + 'px'; t.style.transform = `translateX(${x.offsetLeft - 4}px)`; t.style.left = '4px'; };
  addEventListener('load', thumb); document.fonts && document.fonts.ready.then(thumb); setTimeout(thumb, 50);
  $('#qty').addEventListener('click', (e) => { const x = e.target.closest('[data-n]'); if (!x) return; qty = +x.dataset.n; $$('#qty button').forEach((y) => y.setAttribute('aria-checked', String(y === x))); thumb(); price(true); });
  $('#qty').addEventListener('keydown', (e) => { if (!/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault(); e.stopPropagation(); const i = QS.indexOf(qty) + (e.key === 'ArrowRight' ? 1 : -1); const n = QS[Math.max(0, Math.min(QS.length - 1, i))]; const x = $(`#qty [data-n="${n}"]`); x.click(); x.focus(); });
  function price(anim) { const b = B(), p = $('#oP'), tot = money(b.p * qty);
    $('#oW').textContent = qty > 1 ? `Open ${qty}` : 'Open'; 
    if (p.textContent !== tot) { p.textContent = tot; if (anim && !RM) { p.classList.remove('roll'); void p.offsetWidth; p.classList.add('roll'); const o = $('#open'); o.classList.remove('pulse'); void o.offsetWidth; o.classList.add('pulse'); } }
    // more than the balance: the button says how much to deposit (Deposit itself is a demo here)
    const short = b.p * qty - (window.DOpen ? window.DOpen.balance : BAL); $('#open').classList.toggle('short', short > 0);  $('#open').setAttribute('aria-label', `Open ${qty > 1 ? qty + ' ' : ''}${b.n} Box${qty > 1 ? 'es' : ''}, ${tot}`); }
  // Open: one function. The opening animations (a separate chat) hook in through window.__d.onOpen(fn): fn({ box, qty,
  // style, price }) runs instead of the demo toast; the press feedback here (squash, sparks, room hop) stays.
  let openHook = null;
  function openBoxes() { const o = $('#open'); o.classList.remove('go'); void o.offsetWidth; o.classList.add('go'); if (snd.on) snd.press();
    if (o.classList.contains('short')) { toast(`Deposit opens the payment flow on the live site. Demo: nothing is charged.`); return; }
    hop(); if (!RM) for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, r = 30 + Math.random() * 30, sp = document.createElement('i'); sp.className = 'burst'; sp.style.setProperty('--x0', (Math.cos(a) * 214).toFixed(0) + 'px'); sp.style.setProperty('--y0', (Math.sin(a) * 34).toFixed(0) + 'px'); sp.style.setProperty('--dx', (Math.cos(a) * (214 + r)).toFixed(0) + 'px'); sp.style.setProperty('--dy', (Math.sin(a) * (34 + r)).toFixed(0) + 'px'); $('#obw').appendChild(sp); setTimeout(() => sp.remove(), 800); }
    if (openHook) { openHook({ box: B().k, qty, style: sty, price: B().p * qty }); return; }
    toast(`Opening ${qty > 1 ? qty + ' ' + B().n + ' boxes' : 'the ' + B().n + ' Box'} happens in the real flow. Demo: nothing is charged.`); }
  $('#open').addEventListener('click', openBoxes);

  // ---- nav=top: the website's button container (web/cta, the proto's box tiers) in the selected box's material ------
  // The pill, its material, rim and light come from the kit; its knob and swipe labels are not used (this button is a
  // click, the label is D's "Open · $X"). One per box, shown with the box; the kit's shaders run only for the shown one
  // (gl-layer: data-on, DPR 1.5, 30 fps). The ×1-×10 picker wears the same material, still (no shader).
  const CTAV = { glass: 'tier-glass', quartz: 'tier-quartz', pearl: 'tier-pearl', ruby: 'tier-ruby', sapphire: 'tier-sapphire', emerald: 'tier-emerald', amethyst: 'vblur', onyx: 'tier-onyx', xmas: 'tier-xmas' };
  const MATS = {}, QMATS = {}; let ctaLoading = false;
  function loadCta() { if (ctaLoading) return; ctaLoading = true; const P = 'web/cta/';
    const css = ['css/cta.css', 'css/tiers.css', 'variants/3-variable-blur.css', 'variants/4-pearl.css', 'variants/5-ruby.css', 'variants/6-sapphire.css', 'variants/7-emerald.css', 'variants/8-onyx.css', 'variants/9-quartz.css', 'variants/10-glass.css', 'variants/11-xmas.css'];
    const js = ['js/core.js', 'js/tiers.js', 'js/gl-layer.js', 'variants/3-variable-blur.js', 'variants/4-pearl.js', 'variants/5-ruby.js', 'variants/6-sapphire.js', 'variants/7-emerald.js', 'variants/8-onyx.js', 'variants/9-quartz.js', 'variants/10-glass.js', 'variants/11-xmas.js'];
    css.forEach((f) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = P + f; document.head.appendChild(l); });
    const one = (i) => { if (i >= js.length) { mountMats(); return; } const e = document.createElement('script'); e.src = P + js[i]; e.onload = () => one(i + 1); e.onerror = () => one(i + 1); document.head.appendChild(e); };
    one(0); }
  function matEl(k, live) { const C = window.CTA, v = C && C.variants.find((x) => x.id === CTAV[k]); if (!v) return null;
    const el = document.createElement('span'); el.className = 'cta'; el.dataset.v = v.id; el.dataset.key = k; el.dataset.tint = 'amethyst'; el.dataset.on = '0';
    el.innerHTML = v.render(C.parts); el.querySelectorAll('.cta-knob, .cta-label').forEach((x) => x.remove());
    if (live && v.mount) v.mount(el, C.createContext(el, () => 1)); return el; }
  function mountMats() { for (const b of BOXES) { const a = matEl(b.k, true), q = matEl(b.k, false); if (a) { $('#mat').appendChild(a); MATS[b.k] = a; } if (q) { $('#qmat').appendChild(q); QMATS[b.k] = q; } }
    if (PK === 'b') for (const b of BOXES) { const m = matEl(b.k, false), x = $(`.bx[data-i="${BI[b.k]}"] .mt`, row); if (m && x) { m.classList.add('on'); x.appendChild(m); } }
    requestAnimationFrame(() => { document.documentElement.classList.add('mats'); showMat(); }); }
  function showMat() { const k = B().k; document.documentElement.dataset.box = k; document.documentElement.style.setProperty('--sw', B().sw);
    for (const M of [MATS, QMATS]) for (const [key, el] of Object.entries(M)) { const on = key === k; el.dataset.on = on ? '1' : '0'; el.classList.toggle('on', on); } }

  // ---- menus, odds sheet ---------------------------------------------------------------------------------------------
  const meBtn = $('#meBtn'), meMenu = $('#meMenu');
  // nav=top: the sidebar is gone; its Flashes switch moves into the profile menu (sound stays on the feed's speaker)
  if (NAVTOP) { $('#mflash').appendChild($('#flash')); $('#flash').setAttribute('role', 'menuitemcheckbox'); }
  { const q = new URLSearchParams(location.search); q.set('nav','side'); const base = q.toString(); q.set('nav', 'top');
    $('#cmpSide').href = '?' + base; $('#cmpTop').href = '?' + q.toString(); $(NAVTOP ? '#cmpTop' : '#cmpSide').setAttribute('aria-current', 'page');
    if (NAVTOP) { const c = $('.navcmp'), qq = new URLSearchParams(location.search); let h = '<span class="sep">Picker</span>';
      for (const [v, t] of [['dots', 'Dots'], ['a', 'A'], ['a2', 'A2'], ['a3', 'A3'], ['a4', 'A4'], ['b', 'B'], ['c', 'C']]) { qq.set('picker', v); h += `<a href="?${qq}"${v === PK ? ' aria-current="page"' : ''}>${t}</a>`; } c.insertAdjacentHTML('beforeend', h); } }
  function closeMenus() { meMenu.hidden = true; meBtn.setAttribute('aria-expanded', 'false'); styPop.hidden = true; styBtn.setAttribute('aria-expanded', 'false'); }
  meBtn.addEventListener('click', (e) => { e.stopPropagation(); const o = meMenu.hidden; closeMenus(); meMenu.hidden = !o; meBtn.setAttribute('aria-expanded', String(o)); if (o && e.detail === 0) meMenu.querySelector('a').focus(); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.menu, .pop, #meBtn, #styBtn')) closeMenus(); });
  let lastF = null;
  document.addEventListener('click', (e) => { const m = e.target.closest('[data-modal]'); if (m) { lastF = m; $('#odds').hidden = false; $('#odds .x').focus(); } if (e.target.closest('[data-close]')) closeModal(); });
  const closeModal = () => { if ($('#odds').hidden) return; $('#odds').hidden = true; if (lastF) lastF.focus(); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); const was = !meMenu.hidden ? meBtn : !styPop.hidden ? styBtn : null; closeMenus(); if (was) was.focus(); } });

  // ---- what's inside: band chips, one row, View all, brand search ----------------------------------------------------
  function inBand(b, t, q) { return WATCHES.filter((w) => w.v >= t.lo && w.v <= t.hi && (!q || w.b.toLowerCase().includes(q))); }
  // round 4 (the team): fewer, bigger cards, the watch fills most of each; brand, name and market value tight under it
  const tile = (w, t) => `<div class="wc ${t.c}"><div class="ph"><img src="${wimg(w)}" alt="" loading="lazy"><span class="bt"><i></i>${t.l}</span></div><p class="br">${esc(w.b)}</p><p class="wn">${esc(w.n)}</p><p class="wv num"><small>Market value</small> ${money(w.v)}</p></div>`;
  function fillInside() {
    const b = B(), S = bandsFor(b), q = ($('#q').value || '').trim().toLowerCase();
    $('#bands').innerHTML = S.map((t, i) => `<button role="tab" aria-selected="${i === band}" data-b="${i}" style="--t:var(${t.v})"><i class="d" style="background:var(${t.v})"></i>${t.l}<span class="num">${money(t.lo)}–${money(t.hi)} · ${pct(t.o)}</span></button>`).join('');
    const g = $('#cgrid');
    if (all) { g.classList.add('all');
      g.innerHTML = S.map((t) => { const ws = inBand(b, t, q); return ws.length ? `<div class="bh" style="--t:var(${t.v})"><i></i>${t.l} <span class="num">${money(t.lo)} – ${money(t.hi)} · ${pct(t.o)} odds</span></div>` + ws.map((w) => tile(w, t)).join('') : ''; }).join('') || `<p class="empty">No ${esc(q)} watches in this box.</p>`;
      return; }
    g.classList.remove('all');
    const t = S[band], ws = inBand(b, t, q);
    // the band chips above already give the band's range and odds, and the Max value card the top pull: watches only
    if (!ws.length) { g.innerHTML = `<p class="empty">${q ? `No ${esc(q)} in the ${B().n} Box on ${STYLES[sty][0]}.` : 'No watches from this band in the demo sample.'}</p>`; return; }
    g.innerHTML = ws.slice(0, 8).map((w) => tile(w, t)).join('');
  }
  $('#bands').addEventListener('click', (e) => { const x = e.target.closest('[data-b]'); if (!x) return; band = +x.dataset.b; if (all) { all = false; $('#viewall').setAttribute('aria-expanded', 'false'); $('#viewall span').textContent = 'View all'; } fillInside(); });
  $('#viewall').addEventListener('click', () => { all = !all; $('#viewall').setAttribute('aria-expanded', String(all)); $('#viewall span').textContent = all ? 'Show less' : 'View all'; fillInside(); if (!all) $('.inside').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); });
  let qT = 0; $('#q').addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(fillInside, 120); });

  // ---- vault, standings, unboxed today -------------------------------------------------------------------------------
  const pick = (lo, hi, k) => WATCHES.filter((w) => w.v >= lo && w.v <= hi)[k] || WATCHES[WATCHES.length - 1];
  $('#vlt').innerHTML = [[pick(1800, 2600, 1), 'Ruby Box'], [pick(380, 520, 2), 'Pearl Box']].map(([w, bx]) => `<div class="vrow"><img src="${wimg(w)}" alt=""><div class="t"><b>${esc(w.n)}</b><div class="a"><button class="ship" data-demo="Shipping happens on the live site.">Ship</button><button class="sell num" data-demo="Selling back happens on the live site.">Sell ✦ ${money(w.v * 0.9)}</button><span class="bx2">${bx}</span></div></div></div>`).join('');
  $('#slist').innerHTML = [[1, 412300, 'Onyx Box'], [2, 388950, 'Amethyst Box'], [3, 301120, 'Emerald Box']].map(([r, v, bx]) => `<li><span class="r">${r}</span><span class="n">A collector <span class="bx3">· Reward: ${bx.replace(" Box", "")}</span></span><span class="v num">${money(v)}</span></li>`).join('') + `<li class="you"><span class="r"></span><span class="n">You · #48 · Not eligible</span><span class="v num">$12,610</span></li>`;
  $('#ustk').innerHTML = [4, 9, 17, 23].map((k) => `<span><img src="${wimg(WATCHES[k])}" alt=""></span>`).join('');
  const BAL = 8450; let unb = 3107; const bumpUnb = () => { unb += 1 + Math.floor(rnd() * 3); $('#unbN').textContent = unb.toLocaleString('en-US'); };

  // ---- sound: opt-in, made by script (WebAudio), off by default ------------------------------------------------------
  // ching: two quick bell strikes (inharmonic partials, fast attack, ringing decay); cheer: the ching plus a short crowd
  // swell (band-passed noise with a clapping flutter); boo: a soft low "oo" that sinks (two detuned saws through a
  // vowel filter). All quiet; the master level follows the sidebar's Sound slider.
  const snd = { on: false, ctx: null, master: null, vol: 0.6,
    init() { if (this.ctx) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C(); this.master = this.ctx.createGain(); this.master.gain.value = this.vol * 0.5;
      const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; this.master.connect(comp).connect(this.ctx.destination); },
    noise(d) { const c = this.ctx, n = Math.ceil(c.sampleRate * d), buf = c.createBuffer(1, n, c.sampleRate), a = buf.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = buf; return s; },
    bell(t, f, g, d) { const c = this.ctx; for (const [m, a] of [[1, 1], [2.76, 0.42], [5.4, 0.2], [8.93, 0.08]]) { if (f * m > 12000) continue; const o = c.createOscillator(), v = c.createGain(); o.type = 'sine'; o.frequency.value = f * m;
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g * a, t + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, t + d / Math.sqrt(m)); o.connect(v).connect(this.master); o.start(t); o.stop(t + d + 0.05); } },
    ching(big, at = 0.35) { if (!this.ok()) return; const t = this.ctx.currentTime + at; this.bell(t, 1568, 0.16, 1.1); this.bell(t + 0.085, 2093, 0.13, 1.3); if (big) { this.bell(t + 0.17, 2637, 0.11, 1.5); this.bell(t + 0.26, 3136, 0.08, 1.7); } },
    cheer() { if (!this.ok()) return; this.ching(true, 0.3); const c = this.ctx, t = c.currentTime + 0.32, nb = this.noise(1).buffer;
      // applause: ~200 short claps (8-15 ms slices from random points of a 1 s noise buffer) on one bus that swells in
      // 250 ms, holds to 0.9 s and dies away over 700 ms, kept under the bell; a soft low-passed crowd bed beneath
      const bus = c.createGain(), hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 600;
      bus.gain.setValueAtTime(0.0001, t); bus.gain.exponentialRampToValueAtTime(1.5, t + 0.25); bus.gain.setValueAtTime(1.5, t + 1.1); bus.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
      hp.connect(bus).connect(this.master);
      for (let k = 0; k < 300; k++) { const at = t + Math.random() * 1.8, len = 0.008 + Math.random() * 0.007, s = c.createBufferSource(), bp = c.createBiquadFilter(), v = c.createGain();
        s.buffer = nb; bp.type = 'bandpass'; bp.frequency.value = 900 + Math.random() * 1800; bp.Q.value = 1.2;
        v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(0.25 + Math.random() * 0.15, at + 0.001); v.gain.exponentialRampToValueAtTime(0.0001, at + len);
        s.connect(bp).connect(v).connect(hp); s.start(at, Math.random() * 0.95, len + 0.005); }
      const bed = this.noise(2), lp = c.createBiquadFilter(), bv = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 2500;
      bv.gain.setValueAtTime(0.0001, t); bv.gain.exponentialRampToValueAtTime(0.2, t + 0.3); bv.gain.setValueAtTime(0.2, t + 1.1); bv.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
      bed.connect(lp).connect(bv).connect(this.master); bed.start(t); bed.stop(t + 1.95); },
    grail() { if (!this.ok()) return; const c = this.ctx, t = c.currentTime + 0.25;
      // a low warm swell (two detuned triangles through a low-pass), a five-note rising bell figure on top, then the crowd
      const lp = c.createBiquadFilter(), sv = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900;
      sv.gain.setValueAtTime(0.0001, t); sv.gain.exponentialRampToValueAtTime(0.14, t + 0.35); sv.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      for (const f of [196, 196.9, 293.7]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(lp); o.start(t); o.stop(t + 1.7); }
      lp.connect(sv).connect(this.master);
      [1047, 1319, 1568, 2093, 2637].forEach((f, k) => this.bell(t + 0.1 + k * 0.075, f, 0.12 - k * 0.012, 1.4 + k * 0.15));
      this.bell(t + 0.55, 3136, 0.07, 2.2); this.bell(t + 0.62, 4186, 0.05, 2.0);
      setTimeout(() => this.cheer(), 450); },
    boo() { if (!this.ok()) return; const c = this.ctx, t = c.currentTime + 0.02, f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), v = c.createGain();
      f1.type = 'lowpass'; f1.frequency.value = 1400; f2.type = 'bandpass'; f2.frequency.value = 480; f2.Q.value = 1.8;
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.16, t + 0.12); v.gain.setValueAtTime(0.16, t + 0.45); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      for (const d of [0, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(140 + d, t); o.frequency.exponentialRampToValueAtTime(110 + d, t + 0.9); o.connect(f1); o.start(t); o.stop(t + 1); }
      f1.connect(f2).connect(v).connect(this.master); },
    press() { if (!this.ok()) return; const c = this.ctx, t = c.currentTime + 0.005;
      // a short high tick (2 ms of noise over 2 kHz) and a quick 900 to 520 Hz sine: audible on laptop speakers, under the bell
      const n = this.noise(0.01), hp = c.createBiquadFilter(), nv = c.createGain(); hp.type = 'highpass'; hp.frequency.value = 2000;
      nv.gain.setValueAtTime(0.8, t); nv.gain.exponentialRampToValueAtTime(0.0001, t + 0.004); n.connect(hp).connect(nv).connect(this.master); n.start(t); n.stop(t + 0.01);
      const o = c.createOscillator(), v = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.06);
      v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(0.9, t + 0.002); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); o.connect(v).connect(this.master); o.start(t); o.stop(t + 0.1); },
    ok() { return this.on && this.ctx && this.vol > 0 && !document.hidden; },
    set(on) { this.on = on; if (on) { this.init(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); if (this.vol === 0) this.vol = 0.6; }
      const b = $('#snd'); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Win sounds on' : 'Win sounds off'); b.title = on ? 'Win sounds (on)' : 'Win sounds (off)';
      const v = $('#vol'), m = $('#sndSide'); v.value = on ? Math.round(this.vol * 100) : 0; m.setAttribute('aria-pressed', String(!on)); m.setAttribute('aria-label', on ? 'Sound on' : 'Sound muted');
      m.querySelector('svg').outerHTML = svg(on ? 'sound' : 'mute'); if (this.master) this.master.gain.value = this.vol * 0.5; },
  };
  $('#snd').addEventListener('click', () => { snd.set(!snd.on); if (snd.on) snd.ching(false); });
  $('#sndSide').addEventListener('click', () => snd.set(!snd.on));
  $('#vol').addEventListener('input', (e) => { const v = +e.target.value / 100; snd.vol = v; if (v > 0 && !snd.on) snd.set(true); else if (v === 0 && snd.on) snd.set(false); else if (snd.master) snd.master.gain.value = v * 0.5; });
  if (Q.get('snd') === '1') snd.set(true);
  // Flashes (the live site's switch "Watches flash past before yours"): the opening's build-up. This page opens nothing,
  // so it only keeps the setting; the feed's effects follow reduced motion alone.
  const flash = $('#flash'); document.body.classList.toggle('fx', !RM);
  flash.addEventListener('click', () => { const on = flash.getAttribute('aria-checked') !== 'true'; flash.setAttribute('aria-checked', String(on)); toast(on ? 'Flashes on: watches flash past before yours is revealed.' : 'Flashes off: your watch is revealed straight away.'); });

  // ---- the live feed (GET /api/boxes/{id}/recent-wins: anonymous; watch, value, multiple, time) ----------------------
  // Demo arrivals every 2.6-5.4 s, drawn from the box's band odds with Grail and Legendary shown more often than their
  // real odds so the effects can be seen. Each card: the watch, its band, the value, the multiple of the box price.
  const sndT = { c: 0, g: 0, b: 0 }; const list = $('#flist'), maxF = () => (NAVTOP && matchMedia('(max-height: 840px) and (min-width: 1101px)').matches ? 3 : 4); let since = 0, feedT = 0, n0 = 0;
  let lastG = Date.now(), lastL = Date.now(); const recent = [];
  function draw(b, forceBand) {
    // the live feed lists wins only (value above the price); the team asked to see a big loss now and then, so a Classic
    // pull comes in about one time in ten, and at least every 35 s
    const S = bandsFor(b), wt = S.map((t, i) => (i === 0 ? 3 * t.o : i < 3 ? t.o : i === 5 ? 0.1 * (S[0].o + S[1].o + S[2].o) : 0));
    if (forceBand == null && Date.now() - lastG < 60000) wt[0] = 0;
    let i = forceBand; if (i == null) { let r = rnd() * wt.reduce((a, x) => a + x, 0); i = 0; while (r > wt[i] && i < 5) r -= wt[i++]; }
    const t = S[i], lo = Math.max(t.lo, 0.01, i === 2 ? b.p * 1.01 : 0), hi = i === 0 ? Math.min(t.hi, b.p * 40) : t.hi;
    const v0 = Math.exp(Math.log(lo) + rnd() * (Math.log(hi) - Math.log(lo)));
    const pool = WATCHES.filter((x) => !recent.includes(x.i)), w = (pool.length ? pool : WATCHES).reduce((a, x) => (Math.abs(Math.log(x.v / v0)) < Math.abs(Math.log(a.v / v0)) ? x : a));
    recent.push(w.i); if (recent.length > 6) recent.shift();
    const v = b.p >= 50 && w.v >= t.lo && w.v <= t.hi ? w.v : Math.round(v0 * 100) / 100;   // cheap boxes: the value is the band's, the picture a stand-in
    return { b, w, v, x: v / b.p, t, i, at: Date.now() };
  }
  const ago = (at) => { const s = Math.max(0, Math.round((Date.now() - at) / 1000)); return s < 4 ? 'Just now' : s < 60 ? s + 's ago' : Math.round(s / 60) + 'm ago'; };
  function card(f, fresh) {
    const li = document.createElement('li'), loss = f.x < 0.6;
    li.className = `fi ${f.t.c}${loss ? ' loss' : f.x >= 1.2 ? ' up' : ''}${fresh ? ' enter' : ''}`; li.dataset.at = f.at;
    let sp = ''; if (f.i === 0) for (let k = 0; k < 8; k++) { const top = k % 2 === 0, r = 12 + rnd() * 8; sp += `<i class="sp" aria-hidden="true" style="--x:${(8 + k * 11 + rnd() * 6).toFixed(0)}%;--y:${top ? 0 : 100}%;--dx:${((rnd() - 0.5) * 80).toFixed(0)}px;--dy:${((top ? -1 : 1) * r).toFixed(0)}px;--d:${(rnd() * 0.12).toFixed(2)}s"></i>`; }
    li.innerHTML = `<span class="ring" aria-hidden="true"></span><div class="in"><span class="sw" aria-hidden="true"></span>${sp}<div class="wi"><img src="${wimg(f.w)}" alt=""></div><div class="tx"><p><span class="band">${f.t.l}</span><span class="br2">${esc(f.w.b)}</span></p><b>${esc(f.w.n)}</b></div><div class="v"><b class="num">${money(f.v)}</b><span class="vm"><span class="tm">${ago(f.at)}</span><i class="num">${xfmt(f.x)}</i></span></div></div>`;
    li.setAttribute('aria-label', `${f.t.l}: ${f.w.b} ${f.w.n}, ${money(f.v)}, ${xfmt(f.x)} the box price`);
    if (fresh) setTimeout(() => li.classList.remove('enter'), RM ? 0 : f.i === 0 ? 1700 : f.i === 1 ? 1650 : loss ? 1600 : 450);
    return li;
  }
  // nav=top: a Legendary's or Grail's value counts up to its figure (ease-out), from about a third of it
  function countUp(li, v, ms) { const el = li && li.querySelector('.v b'); if (!el || RM) return; const t0 = performance.now(), v0 = v * 0.35;
    const step = (now) => { const x = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - x, 3); el.textContent = money(x >= 1 ? v : Math.round(v0 + (v - v0) * e)); if (x < 1) requestAnimationFrame(step); };
    el.textContent = money(Math.round(v0)); setTimeout(() => requestAnimationFrame(step), 300); }
  function push(f) { const im = new Image(); im.src = wsrc(f.w); (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => push2(f)); }
  function push2(f) {
    if (faded || f.b !== B()) return;   // a win of the box just left, or one landing while the list changes over: not for this list
    // The list moves as one column: the new card starts right above the top one and every card, the leaving ones too, slides
    // by the same curve, each from where it is on screen now. Cards that start apart and end apart on one curve never cross,
    // also when wins follow quickly. In the list's own px (offsetTop + the slide's translate), so the panel's zoom and the
    // cards' own scale (Legendary, Grail) stay out of it.
    const ty = (c) => parseFloat((getComputedStyle(c).translate.split(' ')[1]) || 0) || 0;
    [...list.children].forEach((c) => { if (!c.offsetHeight) c.remove(); });   // hidden ones (a window made shorter)
    const olds = [...list.children], y0 = olds.map((c) => c.offsetTop + ty(c)), li = card(f, true);
    olds.forEach((c) => { if (c._slide) c._slide.cancel(); });
    list.prepend(li);
    const live = [...list.children].filter((c) => !c.classList.contains('leave'));
    live.slice(maxF()).forEach((c) => { c.classList.add('leave'); setTimeout(() => c.remove(), RM ? 0 : 330); });
    if (!RM) { const gap = parseFloat(getComputedStyle(list).rowGap) || 6, from = [(olds.length ? y0[0] : li.offsetTop) - li.offsetHeight - gap, ...y0];
      [li, ...olds].forEach((c, k) => { c._slide = c.animate([{ translate: `0 ${from[k] - c.offsetTop}px` }, { translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); }); }
    bumpUnb();
    if (NAVTOP && (f.i === 0 || f.i === 1)) countUp(list.firstElementChild, f.v, f.i === 0 ? 1100 : 750);
    if (NAVTOP && f.i === 0) { const fd = $('.feed'); fd.classList.remove('gsweep'); void fd.offsetWidth; fd.classList.add('gsweep'); setTimeout(() => fd.classList.remove('gsweep'), 1800); }
    if (f.i === 0) { const fd = $('.feed'); fd.classList.remove('grail-now'); void fd.offsetWidth; fd.classList.add('grail-now'); if (Date.now() - sndT.c > 20000) { sndT.c = Date.now(); if (NAVTOP) snd.grail(); else snd.cheer(); } }
    else if (f.i === 1 && Date.now() - sndT.g > 4000) { sndT.g = Date.now(); snd.ching(false, 0.42); }
    else if (f.x < 0.6 && Date.now() - sndT.b > 6000) { sndT.b = Date.now(); snd.boo(); }
  }
  function seedFeed() { list.innerHTML = ''; const b = B(); seed = 11 + cur * 97; const now = Date.now();
    lastG = now; [9, 26, 48, 75].forEach((s, k) => { const f = draw(b, k === 1 ? 0 : k === 3 ? 1 : null); f.at = now - s * 1000; if (k < maxF()) list.appendChild(card(f, false)); }); }
  function next() { clearTimeout(feedT); if (Q.get('feed') === '0' || !imgOpen) return;   // live arrivals start with the room
    feedT = setTimeout(() => { if (!document.hidden) { since++; const f = draw(B(), Date.now() - lastG > 75000 ? 0 : Date.now() - lastL > 35000 ? 5 : (Q.get('grail') === '1' && n0++ === 0) ? 0 : null); if (f.i === 0) lastG = Date.now(); if (f.i === 5) lastL = Date.now(); push(f); } next(); }, (n0 === 0 && Q.get('grail') === '1') ? 1200 : 2600 + rnd() * 2800); }
  let swT = 0, faded = false;
  function feedSwitch() { const d = lastDir;
    if (RM) { seedFeed(); next(); return; }
    if (!faded) { faded = true; [...list.children].forEach((c) => c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-8 * d}px)` }], { duration: 140, easing: 'ease-in', fill: 'forwards' })); }
    clearTimeout(swT); swT = setTimeout(() => { faded = false; seedFeed(); [...list.children].forEach((c, k) => c.animate([{ opacity: 0, transform: `translateX(${10 * lastDir}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, delay: k * 30, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' })); }, 180); next(); }
  setInterval(() => $$('.fi', list).forEach((li) => { const t = li.querySelector('.tm'), s = ago(+li.dataset.at); if (t.textContent !== s) t.textContent = s;
    if (li.classList.contains('t-grail') && !li.classList.contains('enter') && Date.now() - li.dataset.at > 20000) li.classList.add('rest'); }), 1000);
  window.__d = { price, box: () => B(), bands: () => bandsFor(B()), push: (i) => push(draw(B(), i)), go: goBox, snd, openImgs, open: openBoxes, onOpen: (fn) => { openHook = fn; }, state: () => ({ cur, sty, qty, band, all }) };

  // ---- start ----------------------------------------------------------------------------------------------------------
  setBox(cur, false); seedFeed(); next(); setTimeout(openImgs, 9000);   // fallback: never more than 9 s without pictures
  // scroll: the room frame keeps drawing only while the stage is on screen (the B3 page pauses itself when hidden)
  new IntersectionObserver(([e]) => { frame.style.visibility = e.isIntersecting ? '' : 'hidden'; }, { threshold: 0 }).observe(stage);
})();
