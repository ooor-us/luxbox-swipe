/* 11 · Christmas (web home): the Burgundy leather pill in the tier family (see 11-xmas.css). */
{
  CTA.register({
    id: 'tier-xmas',
    name: 'Christmas',
    box: 'xmas',
    render: ({ tier }) => tier({
      under: '<i class="xm-grain"></i><i class="xm-candle"></i><i class="xm-stitch"></i>',
      over: '<i class="xm-iris"></i>',
    }),
  });
}
