// Tap reactions. the team (2026-11-11): no jump, too gamified for the premium feel; the box stays on the table and
// reacts like a heavy, expensive object, with the golden seam light he liked in e. One no-jump version (m; n Settle was dropped 2026-11-11),
// then a and e kept for comparison. The earlier options b-d, f-k are in git history (l restored 2026-11-18) (fa80202 .. 6b634d3).
// Jumps (a, e) are motion numbers for the engine in plugin.js, heights in box units; the no-jump versions use `shake`.
//
// kind: what leads it. light: where its light comes from.
// prize: how close it comes to the opening's rarity language (OPENING-SHARDS-PROMPT-BRIEF.md: light at the seam,
// growing gold, latch flash, bursts, a build-up), in plain words.

export const JUMPS = {
  m: {
    name: 'Shudder', kind: 'no jump: a slow, heavy shudder', light: 'the seam, briefly: the golden glow from e by the clasp, the same on every tap',
    plain: 'The box stays on the table. It sinks a little under the tap, then rocks in two slow, heavy beats, as if something weighty shifted inside, and settles smoothly. The lid lifts a hairline and the warm golden seam glow from e shows by the clasp for a moment.',
    prize: 'Medium. The golden seam light is the opening vocabulary, so it is brief, centred on the clasp, the same on every tap and never grows; the lid only lifts a hairline and the box never leaves the table.',
    // the team 2026-11-11: "tone it up, and make it a bit more peaceful": fewer, slower, heavier beats, a smooth settle
    // (motion m1) keyed: a 2 pt sink over 70 ms, a 90 ms dwell, then two heavy rocking beats on the bottom edge
    // (peaks at 0.27 s and 0.55 s, the second ~40 %), easing to rest by 0.82 s with no third reversal
    // the team 2026-11-11 (after the two-beat version): quicker again, more beats, clearly larger movement than either
    // earlier m; a smooth settle. A 1.8 pt sink that keeps settling, then a shudder carried by the twist at ~4.8 Hz,
    // four visible beats decaying to rest by ~1 s.
    shake: { mode: 'shudder', dur: 0.85, delay: 0.07, press: 1, sink: 0.018, lean: 0.006, pressIn: 0.05, pressHold: 0.02, pressOut: 0.09, pressCreep: 0.05,
             yaw: 0.075, slide: 0.003, hz: 4.8, len: 1.0, ramp0: 0.82, stopAt: 0.42, stopLen: 0.30,
             clasp: 0, claspHz: 9, claspLen: 0.25, tremble: 0.0006, trembleHz: 14, crack: 0.003, glowAt: 0.07, glowIn: 0.09, glowHold: 0.0, glowOut: 0.26 },
    fx: { seamFlash: { i: 1.6, spill: 0 } },
  },
  // 2026-11-18 (the team, brief night/sent/20261118-tap.md): two more no-jump reactions, clearly different from m and
  // from each other. The base never leaves the table, there is no seam light, and every tap is the same (a quick
  // streak builds the amplitude a little, at most +20 %). Heavier and richer on the top boxes (price ladder in plugin.js).
  p: {
    name: 'Rattle', kind: 'no jump: a heavy, locked box rattles', light: 'none of its own: a faint dust breath off the table and a small glint on the clasp',
    plain: 'The box stays on the table. It sinks under the tap, then rattles side to side on its bottom edges in three quick, shrinking knocks, like a heavy locked case being tried. The clasp tugs up and catches, the lid strains a hairline and drops back with a tiny clack, and a faint breath of dust puffs off the table at the first knock.',
    prize: 'Low. No light from the seam and nothing gold grows; the lid never shows a gap you can see into, and the clasp catches shut each time (locked, not opening).',
    // haptic: one rigid tap on the touch, then three light ticks on the knocks (falling), a soft one as the lid drops back
    haptic: 'one rigid tap on the touch, then three light ticks on the knocks, getting softer, and one soft tap as the lid drops back',
    // critics r1: invisible at phone size (under 1 px) and kinked at the knock joins -> one smooth decaying wave (three
    // visible knocks, roll the dominant axis), about 2.5x the movement, a bigger clasp tug and a slightly firmer strain
    // r2: three heavy knocks, not one (len 0.95: 1, -0.6, 0.35), slower than m's 4.8 Hz shudder (3.6 Hz), the clasp a little calmer (it flared)
    react: { mode: 'rattle', dur: 0.85, reAt: 0.30, press: 0.025, lean: 0.005, hz: 3.6, at: 0.05, len: 1.2, stopAt: 0.62, stopLen: 0.14,
             roll: 0.075, slide: 0.03, yaw: 0.012, clasp: 0.08,   // r3: a smaller tug (tilting the plate to the light flared the whole face)
             claspAt: 0.08, catchAt: 0.24, lid: 0.0045, lidAt: 0.12, dropAt: 0.26, clack: 0.0012 },   // r3: catch and drop on the rock-back trough
    fx: { dust: { at: 0.06, amp: 0.35, minPrice: 50 } },   // r3: no glint (read as a latch flash), dust fainter   // r2: no dust on Glass/Quartz, dimmer and duller (glitter on Amethyst); glint halved again   // r1: glint tamed (read as a latch flash on Amethyst), dust bigger
  },
  q: {
    name: 'Press pulse', kind: 'no jump: the box presses into the table and the room answers', light: "the room's own light: a soft ring of it runs out across the floor from the box",
    plain: "The box stays on the table. It presses down under the tap like something heavy on a soft surface, springs back with a small recoil and a tiny wobble, and as it bottoms out a soft ring of the room's own light runs out across the floor and fades.",
    prize: "Low. The light is the room's, not gold and not from the seam; the lid stays shut, and the ring is the same on every tap.",
    haptic: 'one firm, heavy tap on the press, then one soft tap on the recoil',
    // critics r1: a toy-like stretch-pop and no weight -> eased-in press with a sink, a short hold at the bottom, a
    // well-damped release (overshoot < 0.5 %), a visible tilt wobble; the under-light on the leather is gone
    react: { mode: 'press', dur: 0.8, reAt: 0.30, squash: 0.045, sink: 0.014, pressIn: 0.11, hold: 0.045, recoilHz: 6.4, recoilDamp: 40, rock: 0.009, rockHz: 3.4, rockLen: 0.5 },
    fx: { pulse: { at: 0.09, i: 4.6, pool: 0.9, r1: 3.1, len: 0.75, w0: 0.3, w1: 0.55, edge: 0.45, under: 0, front: 1 } },   // the team (20 Nov): the band runs evenly all the way round, in front too   // r3: softer edge, nothing in front of the box   // r2: a defined leading edge (soft behind it), more contrast   // r1: a broad soft band, not a line; mostly off the floor in front (box name)
  },
  a: {
    name: 'Big spring', kind: 'movement', light: "none of its own (the room's usual tap brightening)",
    plain: 'A visible crouch, an arc that slows over the top, a clear twist to one side (the other side on the next tap), a firm landing and a small bounce (none on taps 4 and 5). The lid lags a hair on the way up and the clasp swings on landing.',
    prize: 'None. No light, no gold, nothing grows except the height.',
    h1: 0.19, h5: 0.27, antic: 1, squash: 0.10, stretch: 0.06, landSquash: 0.11,
    twist: 0.22, roll: 0.035, pitch: 0.03, lid: 0.0056, clasp: 0.30, fx: {},
  },
  e: {
    name: 'Seam glow', kind: 'effect (light)', light: "the lid seam: today's native glow, bigger, growing 30 % per tap",
    plain: "Today's app jump, made bigger: the lid opens a hairline on the way up and warm gold light escapes from the seam, a little more on every tap (up to 2.2 times the first by the fifth), with a faint gold spill on the floor beside the box.",
    prize: 'HIGH. Gold light at the seam that grows with each tap is exactly the opening\'s rarity signal (latch flash, then seam light, then burst). Tapping here can read as improving the prize.',
    h1: 0.18, h5: 0.27, antic: 1, squash: 0.06, stretch: 0.05, landSquash: 0.07,
    twist: 0.0, roll: 0.025, pitch: 0.02, lid: 0.0, clasp: 0.26, seamCrack: [0.008, 0.02],
    fx: { seam: { i: 1.0, grow: 0.30 }, under: 0.9, pool: { i: 0.35, r0: 1.4, r1: 1.9, gold: true } },
  },
  // 2026-11-18 (the team): l brought back from round 3 (6b634d38) next to a and e, numbers unchanged.
  l: {
    name: 'Shine with the motion', kind: 'effect (light)', light: 'inside the box: the same shine, brighter as the box rises and the lid lifts, easing back as it lands',
    plain: 'The calm jump with the same inner shine, tied to the movement: it grows as the box rises and the lid eases open, is brightest at the top of the arc, and eases back as the box comes down, gone before it lands.',
    prize: 'Medium. As k; its peak is a little brighter but brief, at the top of the arc, and it is the same on every tap (it follows the arc, not the tap count).',
    h1: 0.145, h5: 0.145, flat: true, antic: 1.0, squash: 0.045, stretch: 0.03, landSquash: 0.05, hang: 0.22, gravity: 8.5,
    twist: 0.0, roll: 0.0, pitch: 0.012, lid: 0.0, clasp: 0.08,
    fx: { innerShine: { i: 0.95, crack: 0.008, fall: 0.065, mode: 'motion' } },
  },
  // 2026-11-20 (the team): e's jump and growing seam light with g's sweep and clasp glint, for the most expensive boxes.
  // One moment, not two effects: the sweep crosses the leather on the rise (and the clasp glints as it passes), then
  // the gold escapes from the seam at the top. The lid cracks less than e's (it must not read as opening).
  s: {
    retired: true, short: "e's jump with a light sweep on the rise, then the seam glow (didn't work for the team, 23 Nov)",
    name: 'Seam glow + sweep', kind: 'effect (reflection + light)', light: "a soft light sweeps across the leather as the box rises, then e's gold seam light escapes at the top, a little more on every tap",
    plain: "The app's jump with two lights that read as one: as the box rises a soft light sweeps across its face and glints on the clasp as it passes, then at the top warm gold light escapes from the seam (a little more on every tap) and fades as it lands. For the most expensive boxes.",
    prize: "HIGH, as e: the gold at the seam that grows with each tap is the opening's rarity signal. The sweep is a passing reflection and adds no prize meaning.",
    h1: 0.18, h5: 0.27, antic: 1, squash: 0.06, stretch: 0.05, landSquash: 0.07,
    twist: 0.0, roll: 0.025, pitch: 0.02, lid: 0.0, clasp: 0.26, seamCrack: [0.006, 0.014],
    fx: { seam: { i: 0.9, grow: 0.2, land: 0.3, per: { onyx: 0.75 } }, under: 0.75, pool: { i: 0.3, r0: 1.4, r1: 1.9, gold: true },
          sweep: { i: 0.8, at: 0.25, len: 0.30, off: 0.7, dist: 1.6, per: { onyx: { i: 0.45, off: 1.25, dist: 2.2 } } }, glint: 0.65 },
    // critic r1: Onyx's sweep was a white disc (dimmer, further out, warmer) and its tap-5 seam flared with the clasp
    // (seam x0.75 on Onyx, growth 0.25 -> 0.2); the seam no longer peaks after landing (land 0.6 -> 0.3); glint 0.5 -> 0.65
  },
  // 2026-11-20 (the team via master): every earlier reaction back in the picker for a review, under "retired".
  // Numbers exactly as they were (b-h from 002b0966^, n from 350cb7f3^); c renamed so it can't be confused with p.
  b: {
    retired: true, short: "jumps and turns a full circle in the air, lands square",
    name: 'Twirl', kind: 'movement', light: 'none of its own; the room light slides over the leather as it turns',
    plain: 'The box jumps and turns a full circle in the air, landing square to you. Left on one tap, right on the next. Height still climbs over five taps; the turn stays one circle.',
    prize: 'None.',
    h1: 0.19, h5: 0.25, antic: 1, squash: 0.06, stretch: 0.05, landSquash: 0.07,
    spin: Math.PI * 2, roll: 0.05, pitch: 0.0, lid: 0.0031, clasp: 0.22, fx: {},
  },
  c: {
    retired: true, short: "a low hop; the clasp flicks open and snaps shut, the lid chatters",
    name: 'Hop rattle', kind: 'lid and clasp', light: 'none',
    plain: 'A low hop. The clasp flicks open as it leaves the floor and snaps shut on landing, then the lid chatters three times and the box shivers, as if something heavy moved inside.',
    prize: 'Low. The lid chatters but shows no light and never opens past a hairline; nothing grows with taps except the hop. The motion critic warns that "something moved inside" can hint at the contents.',
    h1: 0.12, h5: 0.22, antic: 0.8, squash: 0.05, stretch: 0.03, landSquash: 0.06,
    roll: 0.0, pitch: 0.0, lid: 0.0, clasp: 0.0,
    rattle: { clasp: 0.5, chatter: 0.008, chatterHz: 9, chatterLen: 0.55, shiver: 0.022, shiverHz: 12, shiverLen: 0.45 },
    fx: {},
  },
  d: {
    retired: true, short: "lands with a soft pool of the room's light around the box",
    name: 'Room light', kind: 'effect (light)', light: "the landing: a pool of the theme's own light around the box, and a short light on its lower face",
    plain: "Lands with a soft burst of the theme's own light: a warm pool spreads around the sides of the box (kept off the floor in front, where the box name sits) and lifts the lower front of the leather; the clasp catches a soft glint at the top of the arc. The same light on every tap; only the height climbs. No glow at the lid seam.",
    prize: 'Low. The light comes from the floor, is the same on every tap and has the theme colour, not gold. No seam light, no build-up.',
    h1: 0.18, h5: 0.27, antic: 1, squash: 0.06, stretch: 0.05, landSquash: 0.08,
    twist: 0.06, roll: 0.02, pitch: 0.02, lid: 0.0045, clasp: 0.30,
    fx: { pool: { i: 0.5, r0: 0.9, r1: 1.3, fade: 0.35 }, under: 1.4, glint: 0.8 },
  },
  f: {
    retired: true, short: "a big jump that throws a low ring of dust on landing",
    name: 'Dust ring', kind: 'effect (air)', light: "none of its own; the motes catch the theme's sun",
    plain: "A big jump that lands hard enough to throw a low ring of fine, dull dust out along the floor; it settles in about half a second. A small puff at takeoff. Higher jumps throw more.",
    prize: 'None. Dust is physical and theme-coloured, not gold.',
    h1: 0.19, h5: 0.27, antic: 1, squash: 0.07, stretch: 0.06, landSquash: 0.10,
    twist: 0.05, roll: 0.03, pitch: 0.03, lid: 0.0045, clasp: 0.30,
    fx: { dust: { n: 1.0, puff: true } },
  },
  g: {
    retired: true, short: "a soft light sweeps across the box while it is in the air",
    name: 'Light sweep', kind: 'effect (reflection)', light: 'a passing reflection: a light sweeps across the box while it is in the air',
    plain: 'As the box rises, a soft light sweeps across its face, so a highlight travels over the leather and a soft glint touches the clasp as it passes, like turning a jewel box under a lamp. The sweep changes side on each tap.',
    prize: 'Low. A reflection that passes, the same on every tap, not coming from inside the box.',
    h1: 0.18, h5: 0.27, antic: 1, squash: 0.06, stretch: 0.05, landSquash: 0.07,
    twist: 0.10, roll: 0.02, pitch: 0.025, lid: 0.0038, clasp: 0.26,
    fx: { sweep: { i: 1.0 }, glint: 0.8 },
  },
  h: {
    retired: true, short: "deep crouch, heavy landing, a thin ring of light on the floor",
    name: 'Stomp', kind: 'movement and effect', light: 'the landing: a short ring of light in the theme colour on the floor around the box',
    plain: 'Movement and effect together: a deep crouch, a full-height jump with a quarter-turn wiggle, then a heavy landing that sends a thin ring of light in the theme colour a short way out over the floor, kicks up dust and snaps the clasp.',
    prize: 'Low to medium. The ring is a burst on the floor, so keep it pale and theme-coloured; it is the same on every tap and never comes from the seam.',
    h1: 0.2, h5: 0.26, antic: 1.4, squash: 0.11, stretch: 0.07, landSquash: 0.12,
    twist: 0.22, roll: 0.04, pitch: 0.045, lid: 0.0063, clasp: 0.40,
    fx: { ring: { i: 0.4, r1: 2.2, len: 0.30 }, dust: { n: 0.7 } },
  },
};
// 2026-11-23 (the team): idle on the most expensive boxes = Seam glow's motion exactly (e's numbers, spread below so
// they can't drift) plus one calm extra. Played by the auto hop on boxes at or above ?topmin (default 1000: Amethyst,
// Onyx), always at tap level 1, so nothing builds across hops. No latch flash, no rarity colours; light has a source.
const E = JUMPS.e;
const IDLE = { idle: true, fxTail: 1.2 };
JUMPS.t = { ...E, ...IDLE, name: 'Rising motes', short: 'seam glow, and a few gold motes rise from the seam and drift up',
  kind: 'idle extra (light)', light: "the seam's own light catching a few fine motes that float up out of the gap and fade",
  plain: "Seam glow's hop exactly. As the gold shows at the seam, a few fine motes drift up out of the gap, catch the light and fade as they rise, still floating a moment after the box has landed.",
  fx: { ...E.fx, motes: { from: 'seam', at: 0.55, n: 0.125, gap: 0.3, span: 0.6, i: 1.1, rise: 0.33, vary: 0.67, drift: 0.1, wob: 0.09, life: 1.1, stag: 0.25, size: 0.11, core: 1, col: [0.98, 0.86, 0.6] } } };
// u was first a glow on the wall behind the box; on Onyx's and Amethyst's bright walls added light did not read at all
// (stills, 23 Nov), so u is the team's other idea: light catching along the gold corners.
JUMPS.u = { ...E, ...IDLE, name: 'Gold corners', short: 'seam glow, and the light catches each gold corner in turn',
  kind: 'idle extra (reflection)', light: "the room's light catching the brass corners one after another as the box turns in the air, like a jewel caught under a lamp",
  plain: "Seam glow's hop exactly. Near the top of the hop the light catches the gold corners one after another, top left, top right, then the lower two, each a small soft glint that fades; no streaks, never on the clasp.",
  fx: { ...E.fx, corners: { at: 0.3, step: 0.12, i: 0.8, rise: 0.15, len: 0.3, size: 0.26, col: [1.0, 0.85, 0.54] } } };
JUMPS.v = { ...E, ...IDLE, name: 'Room breath', short: 'seam glow, and the room answers the landing: Amethyst sand, Onyx embers',
  kind: 'idle extra (room-specific)', light: "the landing stirs the room: a low puff of fine sand in Amethyst's desert, a few embers lifting off Onyx's floor",
  plain: "Seam glow's hop exactly. The landing stirs the room a little: in Amethyst's desert a low puff of fine sand slides off the table; in Onyx's room a few embers lift off the floor around the box and die out as they rise.",
  fx: { ...E.fx, room: {
    // sand colours are linear (ShaderMaterial output is not converted): [0.36, 0.17, 0.15] shows as a darker sunlit sand (critic r4: 3-4 px, more grains, kicked up, visible to ~1.1 s)
    amethyst: { sand: { at: 0.0, i: 1.4, len: 1.25, size: 0.75, alpha: 2.2, up: 0.5, col: [0.36, 0.17, 0.15] } },
    onyx: { motes: { from: 'floor', sides: true, at: 0.02, n: 0.7, i: 1.6, rise: 0.7, drift: 0.0, wob: 0.06, life: 2.0, stag: 0.45, size: 0.06, spread: 0.9, col: [1.0, 0.55, 0.2] } },
    default: { sand: { at: 0.0, i: 0.9, len: 1.0, size: 0.5, alpha: 1.6, up: 0.4, col: [0.33, 0.27, 0.22] } } } } };
export const ORDER = Object.keys(JUMPS);
