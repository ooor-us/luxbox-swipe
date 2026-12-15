// D's opening: lux.box's own opening (the client's UnboxModal, OpeningStage, scene, close reveal, VIP), run in a
// same-origin frame over D (d/open/opening.html; built by d/open/tools/build.mjs). It registers with D's one hook,
// window.__d.onOpen(fn) (d.js openBoxes), and runs:
//
//   DOpen.open({ box, qty, style, bands, sound, flashes })   -> true when the opening took over the press
//
// Demo only: the balance moves here, nothing is sent anywhere. Review controls: the "Test" pill (bottom left) forces the
// next opening's rarity (Grail by default); `?tier=grail|legendary|...|classic|any` sets it from the address.
(() => {
  const Q = new URLSearchParams(location.search);
  const TIERS = ['Grail', 'Legendary', 'Epic', 'Exceptional', 'Distinct', 'Classic'];
  // this prototype shows the Grail opening: every Open lands on a Grail (a Grail watch of the box's own top band).
  // The other tiers stay reachable: the Test pill, `?tier=<name>`, or `?tier=any` for the published odds.
  const QT = (Q.get('tier') || '').toLowerCase();
  let force = QT === 'any' ? null : TIERS.find((t) => t.toLowerCase() === QT) || 'Grail';
  let frame = null, ready = null, busy = false, live = false;
  const OPV = ['r1', 'r2'].includes(Q.get('opv')) ? Q.get('opv') : 'field';
  const field = OPV === 'field';
  const $ = (s) => document.querySelector(s);
  const money = (v) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });

  // the demo balance starts at what D's top bar says
  let balance = parseFloat(($('#bal') || {}).textContent?.replace(/[^0-9.]/g, '') || '0') || 0;
  function showBalance() {
    const t = money(balance); if ($('#bal')) $('#bal').textContent = t;
    const m = document.querySelector('#meMenu .mh .num'); if (m) m.textContent = 'Balance ' + t;
    // D's Open button judges "enough balance" against this same figure (d.js price())
    try { window.__d && window.__d.price && window.__d.price(); } catch {}
  }

  // a short notice over everything (the reveal included), in D's toast look
  let noteT = 0;
  function note(text) {
    let n = $('#dOpenNote');
    if (!n) { n = document.createElement('div'); n.id = 'dOpenNote'; n.setAttribute('role', 'status');
      n.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483600;max-width:min(92vw,520px);padding:12px 18px;border-radius:14px;' +
        'background:rgba(16,17,19,.94);border:1px solid rgba(255,255,255,.14);color:#f3efe6;font:500 13px/1.4 Figtree,system-ui,sans-serif;text-align:center;transition:opacity .25s;pointer-events:none';
      document.body.appendChild(n); }
    n.textContent = text; n.style.opacity = '1'; clearTimeout(noteT); noteT = setTimeout(() => { n.style.opacity = '0'; }, 3600);
  }

  // D's feed keeps arriving behind the opening, but not its sounds: on lux.box nothing on Home sounds over an opening
  let covered = false;
  function quietFeed() {
    const s = window.__d && window.__d.snd; if (!s || s.__dOpen) return; s.__dOpen = true;
    ['cheer', 'ching', 'boo'].forEach((k) => { const f = s[k]; if (typeof f === 'function') s[k] = function () { if (!covered) return f.apply(s, arguments); }; });
  }

  // kept pieces go on D's Vault card (the client: the vault gets the piece as the opening settles)
  const ROWS = 3;
  function toVault(items) {
    const list = $('#vlt'), total = document.querySelector('.card.vault .ch b');
    const kept = items.filter((it) => !it.sold); if (!list || !kept.length) return;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    // the run's pieces come newest first: prepended oldest first, the newest ends on top
    kept.slice().reverse().forEach((it) => { const row = document.createElement('div'); row.className = 'vrow';
      row.innerHTML = `<img src="${esc(it.image.replace(/^\.\.\//, 'd/'))}" alt=""><div class="t"><b>${esc(it.name)}</b><div class="a"><button class="ship" data-demo="Shipping happens on the live site.">Ship</button><button class="sell num" data-demo="Selling back happens on the live site.">Sell ✦ ${money(it.sell)}</button><span class="bx2">${esc(it.box)}</span></div></div>`;
      list.prepend(row); });
    // the card shows the newest few, as it did before (the value above counts them all)
    [...list.children].slice(ROWS).forEach((r) => r.remove());
    if (total) { const v = parseFloat(total.textContent.replace(/[^0-9.]/g, '')) || 0; total.textContent = money(Math.round(v + kept.reduce((s, it) => s + it.value, 0))); }
  }

  // the room behind (D's stage frame -> the room engine's frame): paused while the opening covers it, as the client
  // parks its own case engine while the opening is on screen (OpeningStage: parkEngine)
  function room(v) {
    try { const inner = $('#room').contentDocument; const w = inner.getElementById('room').contentWindow.__web; if (w && w.setVisible) w.setVisible(v); } catch {}
  }

  function load() {
    if (ready) return ready;
    frame = document.createElement('iframe');
    frame.id = 'dOpening'; frame.title = 'Opening'; frame.src = 'd/open/opening.html?v=cinema1&web=1';
    frame.setAttribute('allow', 'autoplay');
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483000;background:transparent;visibility:hidden;pointer-events:none;color-scheme:dark';
    document.body.appendChild(frame);
    ready = new Promise((res) => {
      const f = frame;
      const ok = () => { if (!f.isConnected) return; try { if (f.contentWindow.DOpening) return res(f.contentWindow.DOpening); } catch {} setTimeout(ok, 50); };
      f.addEventListener('load', ok);
    });
    return ready;
  }
  // warmed once D's page has settled, so the first Open needs no download of the opening's code
  // web-d-speed: not while the room is still loading. The opening's frame (its code, fonts and 3D scene) shares D's main
  // thread and connection, and 2.5 s after load is when the room goes live and prepares the other rooms. It now waits for
  // the room's "all rooms ready" (at most 20 s), then an idle moment; an Open before that loads it at once.
  // ?owarm=0: 2.5 s after load, as before
  const roomAll = () => { try { return !!$('#room').contentDocument.getElementById('room').contentWindow.__roomAll; } catch { return false; } };
  const warm = () => {
    if (field && Q.get('cold') !== '1') {
      (window.requestIdleCallback || (fn => setTimeout(fn, 80)))(load, {timeout: 950});
      return;
    }
    if (/[?&]owarm=0(&|$)/.test(location.search)) return setTimeout(load, 2500);
    const t0 = performance.now(), idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    const tick = () => { if (ready) return; if (roomAll() || performance.now() - t0 > 20000) idle(() => load(), { timeout: 1500 }); else setTimeout(tick, 250); };
    setTimeout(tick, 2500); };
  if (field || document.readyState === 'complete') warm(); else addEventListener('load', warm);

  let runNo = 0;
  function show(on, clicks = on) {
    covered = on && clicks;
    frame.style.visibility = on ? 'visible' : 'hidden';
    frame.style.pointerEvents = clicks ? 'auto' : 'none';
    // the scroll is locked without the page growing by the scrollbar's width (the room would be laid out again)
    const de = document.documentElement, lock = on && clicks;
    if (lock && de.style.overflow !== 'hidden') { const sw = innerWidth - de.clientWidth; de.style.overflow = 'hidden'; if (sw > 0) de.style.paddingRight = sw + 'px'; }
    else if (!lock) { de.style.overflow = ''; de.style.paddingRight = ''; }
    if (on && clicks) frame.focus();
  }

  let curtain;
  function frameCurtain(on) {
    if (curtain) { curtain.remove(); curtain = null; }
    if (!on) return;
    curtain = document.createElement('div');
    curtain.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147482999;background:radial-gradient(ellipse at 50% 46%,#d89a5155,#190e08 83%)';
    document.body.appendChild(curtain);
    curtain.animate([{opacity:0},{opacity:1}], {duration:260,fill:'both'});
  }
  window.DOpen = {
    open(o) {
      if (busy) return true;
      busy = true; quietFeed();
      if (o.box.p * o.qty > balance + 1e-9) { busy = false; note('Deposit opens the payment flow on the live site. Demo: nothing is charged.'); return true; }
      const opener = document.activeElement; let r2 = false;
      // pressed before the opening's code has arrived: its dark ground at once, as the client's loading screen
      const inRoom = OPV !== 'r1' && o.qty === 1;
      const isField = field && o.qty === 1;
      if (isField) {
        frameCurtain(true);
        room(false);
      }
      // (round 2 has no dark ground, but the page is covered all the same: no second press, no swipe to another box)
      const my = ++runNo;
      load(); if (!live) { frame.style.background = inRoom ? 'transparent' : '#0b0c0e'; show(true); }
      // the code never arrives (offline, a failed download): the page is given back, nothing was charged, and the
      // next Open tries the download again
      let gaveUp = false;
      const wait = live ? 0 : setTimeout(() => {
        if (live) return;
        if (isField) { frameCurtain(false); room(true); } gaveUp = true; busy = false; show(false); frame.remove(); frame = null; ready = null;
        note('The opening could not load. Nothing was charged. Try Open again.');
      }, 20000);
      load().then((op) => {
        clearTimeout(wait); if (gaveUp) return;
        live = true; frame.style.background = 'transparent';
        const started = op.start({
          box: { k: o.box.k, n: o.box.n, p: o.box.p }, qty: o.qty, style: o.style, bands: o.bands,
          opv: isField ? OPV : (field ? "r2" : OPV), watches: window.WATCHES || [], balance, sound: !!o.sound, flashes: o.flashes !== false, get force() { return force; }, note,
          img: (i) => '../w/' + i + '.webp',
          // "Skip the flashes" in the opening's own offer: D's Flashes switch is the setting
          setFlashes(on) { const s = $('#flash'); if (s && (s.getAttribute('aria-checked') === 'true') !== on) s.click(); },
          // the reveal closed: the watch is kept or sold, the balance is what the opening left
          done(r) {
            balance = r.balance; showBalance();
            // (round 2: no new opening until the room is back, or it would be taken half restored)
            const free = () => { try { if (r2 && op.closing) return setTimeout(free, 40); } catch {} if (runNo === my) busy = false; };
            free();
            show(true, false); if (!r2) room(true);
            // the hold / sale toast is the page's, as on lux.box: it stays over Home and blocks nothing
            // (round 2: the frame also stays while the room comes back out of the dark)
            const end = () => { if (runNo !== my) return; try { if (op.toast || op.closing) return setTimeout(end, op.closing ? 60 : 200); } catch {} show(false); };
            end();
            toVault(r.items.map((it) => ({ ...it, box: o.box.n + ' Box' })));
            if (r.exit === 'deposit') note('Deposit opens the payment flow on the live site. Demo: nothing is charged.');
            if (r.exit === 'vault') { const v = document.querySelector('.card.vault'); if (v) v.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
            try { if (opener && opener.focus) opener.focus({ preventScroll: true }); } catch {}
            if (typeof o.done === 'function') o.done(r);
          },
        });
        if (isField) { frameCurtain(false); if (!started) room(true); }
        if (!started) { busy = false; show(false); return; }
        // charged as the opening starts (the client's startRoll): D's top bar is under the modal, already showing it
        balance = Math.round((balance - o.box.p * o.qty) * 100) / 100; showBalance();
        // round 2 plays in the room, which keeps drawing until the light covers it
        r2 = !isField && !!op.r2;
        show(true); if (!r2) room(false);
      });
      return true;
    },
    /** The demo balance: D's top bar and its Open button read this one figure. */
    get balance() { return balance; },
    get busy() { return busy; },
    /** D's sound switch, while an opening is up. */
    sound(on) { if (ready) ready.then((op) => op.sound(on)); },
  };

  // D's one way in (d.js openBoxes): the press, with its own feedback, comes through window.__d.onOpen
  function wire() {
    const d = window.__d; if (!d || !d.onOpen) return false;
    d.onOpen((e) => {
      const f = $('#flash');
      window.DOpen.open({ box: d.box(), qty: e.qty, style: e.style, bands: d.bands(), sound: !!(d.snd && d.snd.on), flashes: !f || f.getAttribute('aria-checked') === 'true' });
    });
    return true;
  }
  if (!wire()) addEventListener('load', wire);

  // ---- review control: force the next opening's rarity ----------------------------------------------------------
  const pill = document.createElement('label');
  pill.className = 'dtest';
  pill.innerHTML = '<span>Test · next opening</span><select aria-label="Force the next opening\'s rarity"><option value="">Published odds</option>' +
    TIERS.map((t) => `<option${t === force ? ' selected' : ''}>${t}</option>`).join('') + '</select>';
  pill.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:60;display:flex;gap:8px;align-items:center;padding:6px 8px 6px 12px;border-radius:999px;' +
    'background:rgba(16,17,19,.82);border:1px solid rgba(255,255,255,.12);color:#b9bec9;font:500 12px/1 Figtree,system-ui,sans-serif;backdrop-filter:blur(8px)';
  pill.querySelector('select').style.cssText = 'background:#1d1f22;color:#f3efe6;border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:4px 8px;font:inherit';
  pill.querySelector('select').addEventListener('change', (e) => { force = e.target.value || null; });
  document.body.appendChild(pill);
})();
