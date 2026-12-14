/* 5 · Ruby (renamed from Quartz): red lacquer after the reference shot. */
{
  CTA.register({
    id: 'tier-ruby',
    name: 'Ruby',
    tag: 'Lacquer',
    box: 'ruby',
    tintable: false,
    desc: 'Red lacquer with a hot gloss and satin folds (ref shot); gloss and folds slide',
    notes: [
      'Texture after the reference: deep wine body, a bright gloss pool and streak on the left, satin folds on the right, a thin rose edge brighter on top.',
      'Two motions, like Sapphire and Emerald: the gloss travels about 40px and brightens (5s) while the folds slide the other way (6.5s), like light on a turning lacquer box.',
      'Opaque like lacquer, so no backdrop blur, and none of variant 3’s colour forms: the lacquer is the whole texture.',
      'The rim shimmers: wine, red and rose flow round the edge (8s) while pale rose highlights travel the other way (5.2s), so the bright spots keep moving; screened, so it stays in the lacquer’s tone.',
    ],
    render: ({ tier }) => tier({
      under: '<div class="rb-left"></div><div class="rb-right"></div>',
      over: '<i class="tr-shim" aria-hidden="true"></i>',
    }),
  });
}
