const response = await fetch(new URL('./opening.bin',import.meta.url));
if (!response.ok) throw Error('Opening host unavailable');
const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
const client = await new Response(stream).text();

// The pinned client already has an animated, reduced-motion-aware image path
// for the 36px VIP badge. Use it during the field result so a fresh WebGL
// context and two shader programs never block the watch handoff. Leave the
// reward scene and all other client logic alone. Fail open on a client update.
const badge = 'p=Wg(),h=W(S=>S.user?.id),g=Er(S=>h?S.seen[h]?.cashbackBadge';
const source = client.includes(badge) && client.indexOf(badge) === client.lastIndexOf(badge)
  ? client.replace(badge, badge.replace('Wg()', '(!window.fieldInput&&Wg())'))
  : client;
const src = URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
try { await import(src); } finally { URL.revokeObjectURL(src); }
