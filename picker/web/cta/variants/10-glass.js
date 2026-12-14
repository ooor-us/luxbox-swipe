/* 10 · Glass: a static glass button. */
{
  CTA.register({
    id: 'tier-glass',
    name: 'Glass',
    tag: 'Static',
    box: 'glass',
    tintable: false,
    entrance: false,
    desc: 'Smoked glass, completely still',
    notes: [
      'Material: a pane of lightly smoked glass. What is behind it shows through, blurred; a specular highlight along the top, light refracted along the bottom edge and at both ends.',
      'No animation at all, no entrance. Only the knob moves when dragged.',
      'The liquid-glass rim of the other boxes, a little brighter.',
    ],
    render: ({ tier }) => tier({ under: '<i class="gs-refract"></i><i class="gs-spec"></i>' }),
  });
}
