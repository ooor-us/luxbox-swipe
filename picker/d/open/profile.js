// Optional local hand-session readout. Press P after a result to inspect it.
(() => {
  if (new URLSearchParams(location.search).get('profile') !== '1') return;
  const results = [];
  let panel, running = false;
  function show() {
    if (panel) { panel.remove(); panel = null; return; }
    panel = document.createElement('pre');
    panel.style.cssText = 'position:fixed;inset:10px auto auto 10px;max-width:95vw;max-height:70vh;overflow:auto;background:#181614;color:#ffe4ae;z-index:2147483647;font:13px/1.6 monospace;padding:16px;border:1px solid #806c50;border-radius:12px';
    panel.textContent = ['Local timings in ms    ·    Click here to close',
      'size   version   motion   field   selection   result   p50   p95   max   >33   >50',
      ...results.map(row => row.join('   '))].join('\n');
    panel.onclick = show;
    document.body.append(panel);
  }
  function key(e) {
    if (e.key.toLowerCase() === 'p' && !e.ctrlKey && !e.metaKey && !e.repeat) show();
  }
  addEventListener('keydown', key);
  document.getElementById('open').addEventListener('click', () => {
    if (running || DOpen.busy) return;
    if (panel) show();
    const start = performance.now(), gaps = [];
    let last = start, motion, field, choice;
    running = true;
    const mode = new URLSearchParams(location.search).get('opv') || 'field';
    function sample(now) {
      const f = document.getElementById('dOpening')?.contentWindow;
      if (!DOpen.busy || now - start > 240000) { running = false; return; }
      if (f) f.addEventListener('keydown', key);
      if (now > last) { gaps.push(now - last); last = now; }
      const m = f?.fieldMarks;
      const elapsed = t => Math.round(t + f.performance.timeOrigin - performance.timeOrigin - start);
      if (m && elapsed(m.start) >= 0) {
        if (m.first && now >= start + elapsed(m.first)) motion ??= Math.round(now - start);
        if (m.field) field = elapsed(m.field);
        if (m.chosen) choice = elapsed(m.chosen);
      } else if (f?.__r2?.t > 0) motion ??= Math.round(now - start);
      if (!f?.document.body?.innerText.includes('HOLDING')) return requestAnimationFrame(sample);
      gaps.sort((a,b) => a-b);
      const percentile = p => Math.round(gaps[Math.ceil(p*gaps.length)-1]);
      results.push([innerWidth+'×'+innerHeight, mode, motion ?? '-', field ?? '-', choice ?? '-',
        Math.round(now-start), percentile(.5), percentile(.95), percentile(1),
        gaps.filter(d=>d>33).length, gaps.filter(d=>d>50).length]);
      running = false;
    }
    requestAnimationFrame(sample);
  }, true);
})();
