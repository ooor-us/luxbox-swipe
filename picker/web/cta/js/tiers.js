/* Shared markup for the box-tier CTAs (variants 4–8). They keep variant 3's construction (a pill
   with an inner edge glow and a liquid-glass rim), but each box brings its own material instead of
   variant 3's colour forms: pearl orient, lacquer, light through glass in sapphire blue,
   emerald jardin, veined onyx.
   CTA.parts.tier({ under, over }) returns a full swipe button:
   - under: the material layers, painted inside the clipped body
   - over:  unclipped layers above the body (Sapphire's and Onyx's animated rims) */
(function () {
  'use strict';

  function tier({ under = '', over = '' } = {}) {
    return window.CTA.parts.swipeButton({
      body: `${under}<i class="tr-glow"></i><i class="tr-glass"></i><i class="tr-lift"></i>`,
      over,
    });
  }

  window.CTA.parts.tier = tier;
})();
