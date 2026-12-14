// f-softneon-b: Soft Neon (night round, 2026-11-17). The cyberpunk night of Neon Rain, calmer: one window onto a rainy
// city lets soft neon light into our room; the boxes slide through it (Window Light's filmstrip: the light travels 1:1
// with the finger and one box's window turns into the next). Fewer, dimmer neon sources than Neon Rain: one sign per
// box at a soft dose, rain on the glass, a wet floor that carries the reflections. The room stays readable (cool slate
// walls, not black) and every box gets a clean warm key so it never sinks into the dark. The UI stays neutral.
// The price ladder is carried by the scene, never by odds or prize cues:
//   tier 0 (Cherry, Citrine): playful colour, wide soft panes, a flatter front light
//   tier 1 (Ivory, Rosewood, Gilded): two colours, finer slats, polished stone, a little rain
//   tier 2 (Emerald, Amethyst, Obsidian): precise light, real materials (water, sand, black marble), rain, long reflections
// Every number below is interpolated between neighbouring boxes by js/neon.js as the finger moves.
import { TINTS as KIT } from '../../shared/js/stops.js';

const hex = (h) => { const v = parseInt(h.slice(1), 16); return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]; };
const lin = (h) => hex(h).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));

// UI tint: light ink on neutral ink glass, the same for every box (one polarity, no per-frame restyling)
const tint = () => ({ ...KIT.riviera,
  glassShade: '#101218', glassShadeOpacity: 0.5, card: '#101218', cardOpacity: 0.42, recentGlassShade: '#101218', recentGlassShadeOpacity: 0.3,
  viewAllA: '#262A34', viewAllB: '#262A34', viewAllInk: '#FFFFFF', plusA: '#D4B27A', plusB: '#D4B27A',
  nameShadow: '#05060A', nameShadowOpacity: 0.45, nameShadowBlur: 22, figure: '#F4F1EA', swipe: 'riviera',
  bgLum: { header: 0.08, recent: 0.1, name: 0.12, cards: 0.1, values: 0.08, swipe: 0.06 } });

// scenes (real materials on and around the table): floor file in assets/tex (RGB albedo, A = height), tile in metres,
// water 0..1 (clear water standing in the hollows), tint = the albedo's gain under the night light, amb = soft fill
export const SCENES = {
  // f-softneon-b: wet board-formed concrete (tools/make_concrete.py) under the five lower boxes
  concrete: { key: 'concrete', floor: 'mat-concrete-floor.webp', tile: 3.0, water: 0.0, tint: [0.5, 0.5, 0.53], amb: 0.26, polish: 1 },
  onyx: { key: 'onyx', floor: 'mat-concrete-floor.webp', tile: 3.2, water: 0.0, tint: [0.145, 0.24, 0.22], amb: 0.17, polish: 1 },
  riviera: { key: 'riviera', floor: 'mat-riviera-floor-3.webp', tile: 2.6, water: 1.0, waterCol: [0.05, 0.24, 0.22], tint: [0.26, 0.36, 0.33], amb: 0.2 },
  desert: { key: 'desert', floor: 'mat-desert-floor-2.webp', tile: 5.2, water: 0.0, tint: [0.44, 0.37, 0.6], amb: 0.36 },
  // the four lower boxes (night round, 2026-11-17): playful materials, generated scans (ledger: night-dusk)
  terrazzo: { key: 'terrazzo', floor: 'mat-terrazzo-floor.webp', tile: 2.2, water: 0.0, tint: [0.46, 0.38, 0.46], amb: 0.26, polish: 1 },
  zellige: { key: 'zellige', floor: 'mat-zellige-floor.webp', tile: 1.6, water: 0.0, tint: [0.38, 0.44, 0.44], amb: 0.24, polish: 1 },
  parquet: { key: 'parquet', floor: 'mat-parquet-floor.webp', tile: 2.4, water: 0.0, tint: [0.52, 0.48, 0.52], amb: 0.2, polish: 1 },
  travertine: { key: 'travertine', floor: 'mat-travertine-floor.webp', tile: 2.8, water: 0.0, tint: [0.44, 0.34, 0.38], amb: 0.24, polish: 1 },
  marble: { key: 'marble', floor: 'mat-marble-floor.webp', tile: 2.6, water: 0.0, tint: [0.95, 0.85, 0.75], amb: 0.22, polish: 1, veins: 1 },
};
export const SCENE_OF = { glass: 'concrete', quartz: 'concrete', pearl: 'concrete', ruby: 'concrete', sapphire: 'concrete', emerald: 'onyx', amethyst: 'desert', onyx: 'marble' };

// win: the city's neon through the window for this box (js/neon.js): kind panes | slats | water | fan | frame | curtain,
// n panes/slats/rays, cols = [colour 1, colour 2, accent], alt = panes alternate the two colours, gain, flat (an even
// wash under the pattern), glow = the colour the wet floor and the wall glow take. rain = drops on the glass.
// signs: the one neon sign per box (js/signs.js). wall / floor.tint: how much light the plaster and stone give back.
export const THEMES = {
  // tier 0: playful, two soft colours, a flat front light so the leather reads true
  // f-softneon-b (client line-up 2026-11-17): each room follows its gem; the concrete stays, the gem comes through
  // the light, the neon hue and the floor. Theme keys stay the old internal ones (boxes.json `theme`).
  cherry: { ring: '#CFEFFF', ringK: 1.3, wallLight: { kind: 'refract', cols: ['#F2FAFF', '#CDE8FF'], k: 0.6 }, tier: 0, name: 'Glass Light', sun: { el: 30, az: 320, tgt: [-2.3, -0.45, -0.8] },
    win: { kind: 'slats', n: 9, alt: 0, cols: ['#E6F6FF', '#BFE4FF', '#FFFFFF'], gain: 0.9, flat: 0.35, glow: '#D6ECFF' },   // glass blocks: clear, cool, crisp panes
    spot: 13, boxSpot: 0.45, keyBox: 1.6, keyCol: '#F6FAFF', rim: ['#D6F0FF', '#9FD8FF'], rimK: 0.7, wash: '#48505E', washK: 1.1, wall: [0.31, 0.33, 0.37],
    floor: { wet: 0.75, rough: 0.28, tint: [0.36, 0.38, 0.42] }, haze: 0.0, rain: 0.3,
    signs: [{ kind: 'fold', reveal: 'centre', col: '#BFEAFF', pos: [0,0.42], size: 3.78, x: -5.9, rest: 0.58 }],
    bulbs: 0.75, shade: { recent: 0.5, name: 0.5, values: 0.35 }, ui: tint() },
  citrine: { ringK: 1.4, ring: '#FF9EC0', wallLight: { kind: 'shards', cols: ['#FFB8CC', '#FFE0E8'], k: 0.45 }, tier: 0, name: 'Rose Quartz', sun: { el: 32, az: 322, tgt: [-2.3, -0.45, -0.8] },
    win: { kind: 'slats', n: 4, alt: 0, cols: ['#FFC4D4', '#FFE0E8', '#FFFFFF'], gain: 0.9, flat: 0.45, glow: '#FFB8CC' },   // soft pink translucency
    spot: 12, boxSpot: 0.3, keyBox: 1.7, keyCol: '#FFF2F4', rim: ['#FFC4D4', '#FFE6C8'], rimK: 0.55, wash: '#5A4650', washK: 1.1, wall: [0.36, 0.3, 0.32],
    floor: { wet: 0.6, rough: 0.36, tint: [0.4, 0.33, 0.35] }, haze: 0.0, rain: 0.25,
    signs: [{ kind: 'bend', reveal: 'centre', col: '#FFA6C4', pos: [0,0.42], size: 3.78, x: -5.9, rest: 0.58 }],   // Quartz's moment: the crystal flickers on
    bulbs: 0.75, shade: { recent: 0.5, name: 0.55, values: 0.35 }, ui: tint() },
  // tier 1: two colours, finer light, a little rain on the glass
  ivory: { ring: '#D8CCFF', ringK: 1.3, wallLight: { kind: 'sheen', cols: ['#F0E4FF', '#D4F2EA'], k: 0.5 }, tier: 1, name: 'Pearl Light', 
    sun: { el: 34, az: 316, tgt: [-2.4, -0.45, -0.9] },
    win: { kind: 'curtain', n: 5, alt: 0, cols: ['#F2E8FF', '#CFEDEF', '#FFF4E8'], gain: 1.05, flat: 0.15, glow: '#E6E0F4', live: 1 },   // Pearl's moment: an iridescent sheer curtain (lilac to sea-glass)
    spot: 16, boxSpot: 0.5, keyBox: 1.4, keyCol: '#FFF6EC', rim: ['#E0D4FF', '#C8F0EC'], rimK: 0.7, wash: '#5E5C6C', washK: 1.6, wall: [0.33, 0.32, 0.36],
    floor: { wet: 0.7, rough: 0.3, tint: [0.58, 0.56, 0.6] }, haze: 0.0, rain: 0.35,
    signs: [{ kind: 'sweep', reveal: 'centre', col: '#E4D8FF', pos: [0,0.42], size: 3.78, x: -5.9, rest: 0.58 }],
    bulbs: 0.75, shade: { recent: 0.42, name: 0.6, values: 0.25 }, ui: tint() },
  rosewood: { wordmark: '#EDD39E', ringK: 1.5, ring: '#FF3A50', wallLight: { kind: 'slats', cols: ['#FF6070', '#FF9A98'], k: 0.34 }, tier: 1, name: 'Ruby Light', sun: { el: 28, az: 312, tgt: [-2.5, -0.45, -0.9] },
    win: { kind: 'slats', n: 7, alt: 0, cols: ['#FF4A5E', '#FF9090', '#FFD0C8'], gain: 1.0, flat: 0.12, glow: '#FF5868', live: 1 },   // rich red gem light through the slats
    spot: 12, boxSpot: 0.12, keyBox: 1.5, keyCol: '#FFF1EA', rim: ['#FF6A70', '#FFD0B0'], rimK: 0.8, wash: '#4A3A3E', washK: 0.75, wall: [0.36, 0.26, 0.28],
    floor: { wet: 0.8, rough: 0.26, tint: [0.36, 0.24, 0.25] }, haze: 1.0, rain: 0.35,
    signs: [{ kind: 'foldR', reveal: 'centre', col: '#FF4E62', pos: [0,0.42], size: 3.78, x: -5.9, rest: 0.58 }],
    bulbs: 0.75, shade: { recent: 0.42, name: 0.55, values: 0.25 }, ui: tint() },
  gilded: { wordmark: '#EDD39E', ringK: 1.5, ring: '#4A7BFF', wallLight: { kind: 'star', cols: ['#8AACFF', '#C8DAFF'], k: 0.42 }, tier: 1, name: 'Sapphire Light', sun: { el: 30, az: 318, tgt: [-2.3, -0.45, -0.8] },
    win: { kind: 'slats', n: 5, alt: 0, cols: ['#5A88FF', '#A8C4FF', '#E8F0FF'], gain: 0.95, flat: 0.12, glow: '#6E92FF', live: 0.8 },   // cool sapphire gem light
    spot: 16, boxSpot: 0.35, keyBox: 1.4, keyCol: '#F0F4FF', rim: ['#9FC0FF', '#FFE2A6'], rimK: 1.0, wash: '#3C4866', washK: 1.2, wall: [0.28, 0.3, 0.38],
    floor: { wet: 0.8, rough: 0.24, tint: [0.3, 0.32, 0.4] }, haze: 0.0, rain: 0.35,
    signs: [{ kind: 'bendR', reveal: 'centre', col: '#6F9BFF', pos: [0,0.42], size: 3.78, x: -5.9, rest: 0.58 }],
    bulbs: 0.55, shade: { recent: 0.42, name: 0.55, values: 0.25 }, ui: tint() },
  // tier 2: precise light, real materials, rain on the glass, long reflections
  emerald: { wordmark: '#EDD39E', ringK: 0.62, ring: '#68C9A6', wallLight: { kind: 'web', cols: ['#57CAA0','#88DDC2'], k: 0 }, tier: 2, name: 'Emerald',
    causBox: 0, wallGlow: '#356C58',
    sun: { el: 34, az: 324, tgt: [-2.0,-0.45,-0.6] },
    win: { kind: 'slats', n: 1, alt: 0, cols: ['#5CBE9B','#76C5AC','#87D4BC'], gain: 0.46, flat: 0.95, glow: '#63CAA2', live: 0 },
    spot: 8, boxSpot: 0.1, keyBox: 1.65, keyCol: '#FFF7E9', rim: ['#A2D8C1','#91D6B6'], rimK: 0.46, wash: '#264A3B', washK: 0.79, wall: [0.126,0.24,0.19],
    floor: { wet: 0.3, rough: 0.48, tint: [0.16,0.23,0.19] }, haze: 0, rain: 0,
    signs: [{ kind: 'arc', reveal: 'centre', col: '#60FFB4', pos: [0,0.42], size: 3.78, x: -5.9, rest: 0.47 }], bulbs: 0, shade: { recent: 0.42, name: 0.57, values: 0.2 }, ui: tint() },
  amethyst: { wordmark: '#EDD39E', ring: '#A77BFF', wallLight: { kind: 'fan', cols: ['#A27AFF', '#C9AEFF'], k: 0.3 }, tier: 2, name: 'Amethyst Dunes', sun: { el: 26, az: 310, tgt: [-2.5, -0.45, -0.9] },
    win: { kind: 'fan', n: 9, alt: 0, cols: ['#B58CFF', '#D9C4FF', '#FFC861'], gain: 0.7, flat: 0.0, glow: '#B58CFF', live: 1 },
    spot: 20, boxSpot: 0.28, keyBox: 1.2, keyCol: '#FFF0E4', rim: ['#EBDDFF', '#B58CFF'], rimK: 0.8, wash: '#44385A', washK: 1.02, wall: [0.279, 0.248, 0.388],
    floor: { wet: 0.3, rough: 0.55, tint: [0.3, 0.27, 0.34] }, haze: 0.0, rain: 0.5,
    signs: [{ kind: 'sweepR', reveal: 'centre', col: '#C9A2FF', pos: [0,0.42], size: 3.78, x: -5.9, rest: 0.58 }], bulbs: 0.55, shade: { recent: 0.42, name: 0.6, values: 0.2 }, ui: tint() },
  obsidian: { wordmark: '#EDD39E', ring: '#FFA830', wallLight: { kind: 'blades', cols: ['#FFC870', '#FFE2A8'], k: 0.6 }, tier: 2, name: 'Onyx Noir', wallGlow: '#7C86A0',
    sun: { el: 22, az: 304, tgt: [-2.7, -0.45, -1.0] },
    win: { kind: 'frame', n: 8, alt: 0, cols: ['#FFD58A', '#FFB347', '#FFC14D'], gain: 1.15, flat: 0.0, glow: '#E8A84C', live: 1 },
    spot: 22, boxSpot: 0.1, keyBox: 1.0, keyCol: '#E8ECF8', rim: ['#FFC14D', '#C9D6E8'], rimK: 1.6, wash: '#3A3A42', washK: 1.2, wall: [0.202, 0.202, 0.232],
    floor: { wet: 0.9, rough: 0.1, tint: [0.4, 0.37, 0.36] }, haze: 0.0, rain: 0.5,
    signs: [{ kind: 'archline', reveal: 'centre', col: '#FFC870', pos: [0,0.42], size: 3.78, x: -5.9, rest: 0.58 }], /* motion r3: a small gold window-frame sign, the dimmest of the set */ bulbs: 0.55, shade: { recent: 0.42, name: 0.7, values: 0.2 }, ui: tint() },
};

export { hex, lin };
