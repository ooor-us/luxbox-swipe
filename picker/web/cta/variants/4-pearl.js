/* 4 · Pearl: the entry box, static. */
{
  CTA.register({
    id: 'tier-pearl',
    name: 'Pearl',
    tag: 'Static',
    box: 'pearl',
    tintable: false,
    entrance: false,
    desc: 'Pearl orient: soft pastel gradients, completely still',
    notes: [
      'Material: a pearl’s orient. Soft pastel gradients (blush, peach, mint, ice, lilac) melt into each other across dove-grey glass, with no lines, and a milky luster along the top.',
      'No animation at all: the orient is a still play of colour, no entrance. Only the knob moves when dragged.',
      'Same liquid-glass rim as variant 3, frozen at one angle.',
    ],
    render: ({ tier }) => tier({
      under: '<div class="pl-nacre"></div><div class="pl-luster"></div>',
    }),
  });
}
