/* 9 · Quartz: a static button, after the client's reference (pastel rose light through glass). */
{
  CTA.register({
    id: 'tier-quartz',
    name: 'Quartz',
    tag: 'Static',
    box: 'quartz',
    tintable: false,
    entrance: false,
    desc: 'Rose quartz: pastel light through glass, completely still',
    notes: [
      'Material after the client’s reference: pastel rose light through glass, milky clouds of light, small iridescent lens glints with rainbow edges (assets/quartz-light.svg).',
      'No animation at all, no entrance. Only the knob moves when dragged.',
      'Same liquid-glass rim as the other boxes, still.',
    ],
    render: ({ tier }) => tier({ under: '<div class="qz-light"></div>' }),
  });
}
