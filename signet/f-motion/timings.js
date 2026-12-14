// Motion family: the shared timings and curves for the tap jump (milestone 1) and the swipe-to-open button
// (milestone 2). One place, so the two moments keep related lengths and character. Seconds and metres.
//
// Character: weighty but quick. A short anticipation, a true ballistic arc (one gravity for every height, so taller
// jumps are simply longer, never floatier), a firm landing squash and one small rebound. Effects take their timing
// from the landing beat, so light, dust and the clasp land together with the box.

export const FAMILY = {
  beat: 0.10,          // the family's base unit: anticipation, landing squash, button press-in
  antic: 0.16,         // crouch before takeoff, eased in (critic: 100 ms was invisible); stomp uses 1.4x
  gravity: 11.0,       // m/s^2, slightly heavier than real: snappier arcs at phone size
  land: 0.10,          // landing squash
  rebound: 0.06,       // rebound hop on taps 1-3 as a fraction of the jump height; none on taps 4-5 (critic: 12 % read as a toy)
  hang: 0.28,          // time warp that slows the top of the arc (about 70 ms of hang), same total air time
  settle: 0.26,        // damped settle after the rebound
  fxFade: 0.60,        // light and floor effects fade over this after the landing (button release uses it too)
  glint: 0.28,         // clasp glint length (button idle glint uses it too)
  unitBox: 1.5,        // one "box unit" in metres = the box's height (native heights are in box units)
  levels: 5,           // taps that keep climbing (native)
  chainWindow: 1.4,    // s after a landing in which the next tap counts as the next level
  auto: { arrive: 0.45, every: 5.0, quiet: 5.0, scale: 0.55 },   // native auto hop: on arrival, every 5 s, quiet 5 s after a swipe
  // swipe-to-open button (task 7), same family as the Shudder tap: press-in one beat, a firm spring back with a small
  // overshoot, a single soft bloom on commit; idle passes only every few seconds
  button: { spring: 170, damp: 15.6, commitAt: 0.88, idleCheap: 3.2, idleTop: 4.5 },
};

// Curves
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const easeOutCubic = (x) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOutSine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));
export const bell = (x) => Math.sin(Math.PI * clamp01(x));                 // 0 -> 1 -> 0
export const decay = (t, len) => (t < 0 ? 0 : Math.exp(-4.6 * t / len));     // 1 -> ~0.01 over len
export const flash = (t, rise, len) => (t < 0 ? 0 : t < rise ? smooth(t / rise) : decay(t - rise, len));
export const damped = (t, freq, len) => (t < 0 ? 0 : Math.exp(-4.6 * t / len) * Math.sin(2 * Math.PI * freq * t));

// Jump height for a level (1..5) between the first-tap and fifth-tap heights, in metres.
export const heightAt = (h1, h5, level) => FAMILY.unitBox * (h1 + (h5 - h1) * (Math.min(level, FAMILY.levels) - 1) / (FAMILY.levels - 1));
export const airTime = (h) => 2 * Math.sqrt(2 * h / FAMILY.gravity);
