// f-neon configuration: boxes.json rows + URL overrides (same fields and syntax as f-world's CONTRACT.md section 2).
//   ?start=<campaign id|key|index>   box at load        ?box=<id>&<field>=v   per-row override (name, price, colour, theme)
//   ?plugins=0                       no plug-ins (default: Motion's plug-in, for the swipe-to-open button B)
//   ?plugin=../f-x/y.js              extra plug-in      kit flags: ?dev=1 ?rm=1 ?full=1 ?tag=0
//   ?q=low|high                      quality: low = no mirror pass / 4 haze slices (auto on small GPUs)
import { THEMES } from './themes.js';

const Q = new URLSearchParams(location.search);
const FIELDS = ['theme', 'button', 'jump', 'effect', 'colour', 'price', 'name'];
// f-world's Mid camera and spacing A (the team's picks, 2026-11-10); ring step 45 degrees for eight boxes
export const VIEW = { cam: [9.05, 2.99, 0], tgt: [0.6, -0.42, 0], fov: 49.5 };
export const RING_R = +(new URLSearchParams(location.search).get('ringr') ?? 4.83);   // f-softneon-b polish 17 Nov: the shared spacing 8 (status/night-sun.md: R 4.83, centre to centre 3.70 m). Was 5.1. Eight boxes: 45 degree steps; 5.1 m keeps spacing A's gap between neighbours (3.9 m at 60 degrees)

export async function loadConfig(base) {
  const doc = await fetch(new URL(new URLSearchParams(location.search).get('rows') || 'boxes.json', base).href, { cache: 'no-cache' }).then((r) => r.json());
  const rows = doc.boxes.map((b) => ({ ...b }));
  const target = Q.get('box');
  for (const [k0, v] of Q.entries()) {
    const [k, who] = k0.split(/\.(.+)/);
    if (!FIELDS.includes(k)) continue;
    for (const r of rows) {
      const sel = who || target;
      if (sel && r.id !== sel && r.key !== sel) continue;
      r[k] = k === 'price' ? +v : k === 'colour' ? (v.startsWith('#') ? v : '#' + v) : v;
    }
  }
  for (const r of rows) r.themeDef = THEMES[r.theme] || THEMES[r.key] || THEMES.emerald;
  const startQ = Q.get('start') ?? Q.get('box');
  let start = 0;
  const ALIAS = { cherry: 'glass', citrine: 'quartz', ivory: 'pearl', rosewood: 'ruby', gilded: 'sapphire', obsidian: 'onyx' };   // f-softneon-b: the old keys still work
  if (startQ != null) { const sq = ALIAS[startQ] || startQ; const i = rows.findIndex((r) => r.id === sq || r.key === sq); start = i >= 0 ? i : (+startQ || 0) % rows.length; }
  return { rows, start, Q, season: Q.get('season') ?? doc.season ?? '', plugins: Q.get('plugins') !== '0' };
}

export const fmtPrice = (p) => '$' + Math.round(p).toLocaleString('en-US');
