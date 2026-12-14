/* 3 · Variable blur (ref 3: the blue icon), now with a liquid-glass edge.
   Near-crisp colour forms, an even lighter purple glow along the inside edge,
   and a rim that imitates liquid glass. */
{
  const forms = () => `
    <div class="v3-form f1"><i class="sharp"></i><i class="soft"></i></div>
    <div class="v3-form f2"><i class="sharp"></i><i class="soft"></i></div>
    <div class="v3-form f3"><i class="soft"></i></div>`;

  CTA.register({
    id: 'vblur',
    name: 'Variable blur',
    tag: 'Ref 3',
    box: 'amethyst',
    desc: 'Blurred colour forms, even purple edge glow, liquid-glass rim',
    notes: [
      'Big arc lightly blurred (1.5–5px), the smaller orchid shape heavily blurred (6–12px). Each is a crisper and a softer copy crossfaded, so one stretch of the edge stays a bit sharper.',
      'An even, lighter purple glow runs all the way round the inside edge.',
      'Liquid-glass rim: two specular arcs sway around the edge, a bevel catches light top-left, and a 5px refraction band shows the forms magnified as if seen through thick glass.',
      'Forms drift faster than before, on 5–8s loops.',
    ],
    render: ({ swipeButton }) => swipeButton({
      body: `
        <div class="v3-forms fx-fade">${forms()}</div>
        <div class="v3-lens" aria-hidden="true"><div class="v3-forms fx-fade">${forms()}</div></div>
        <i class="v3-glow"></i>
        <i class="v3-glass"></i>`,
    }),
  });
}
