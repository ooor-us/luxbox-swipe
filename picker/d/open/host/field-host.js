// Keep the opening host compact for static Pages delivery.
const response = await fetch(new URL('./opening.bin',import.meta.url));
if (!response.ok) throw Error('Opening host unavailable');
const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
const src = URL.createObjectURL(new Blob([await new Response(stream).arrayBuffer()],{type:'text/javascript'}));
try { await import(src); } finally { URL.revokeObjectURL(src); }
