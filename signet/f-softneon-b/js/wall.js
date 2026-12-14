// f-softneon-b: the concrete wall close behind the table (polish round 17 Nov, Santiago: "a real, tactile wall standing
// close behind the table, filling the top of the screen behind the box"). Board-formed concrete from
// tools/make_concrete.py (RGB albedo, A = height): tie-holes, pores, stains. A lit MeshStandardMaterial, so the
// window's slatted light (the spot's gobo) falls across it and moves with the swipe, the boxes cast soft shadows on it,
// and the neon signs mounted on it light it. Per box, the wall takes a little of the room's tint (themes.js wall).
import * as THREE from 'three';

export async function createWall({ scene, rows, room, base, Q }) {
  const X = +(Q.get('wallx') ?? -5.95);           // ring back edge is at x -5.4
  const W = 18, H = 5.2;
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = base + 'assets/tex/concrete-wall.webp'; });
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, cv.width, cv.height), px = d.data;
  // colour: RGB opaque; height: alpha copied into a grey map
  const hc = document.createElement('canvas'); hc.width = cv.width; hc.height = cv.height; const hg = hc.getContext('2d');
  const hd = hg.createImageData(cv.width, cv.height);
  for (let k = 0; k < px.length; k += 4) { const a = px[k + 3]; hd.data[k] = hd.data[k + 1] = hd.data[k + 2] = a; hd.data[k + 3] = 255; px[k + 3] = 255; }
  hg.putImageData(hd, 0, 0); g.putImageData(d, 0, 0);
  const rep = new THREE.Vector2(W / 8.4, H / 4.2);   // r1: tie-holes ~0.7 m apart (was a pegboard grid)
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(rep); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const mat = new THREE.MeshStandardMaterial({ map: mk(cv, true), bumpMap: mk(hc, false), bumpScale: +(Q.get('wallbump') ?? 4.0), roughness: 0.92, metalness: 0, color: new THREE.Color(1, 1, 1) });
  const geo = new THREE.PlaneGeometry(W, H); geo.rotateY(Math.PI / 2);   // faces +X, toward the camera
  const mesh = new THREE.Mesh(geo, mat); mesh.position.set(X, room.fy + H / 2, 0); mesh.receiveShadow = true; mesh.layers.enable(1); mesh.name = 'concrete-wall';
  scene.add(mesh);
  // r1: a soft contact shadow where the wall meets the wet floor (the junction read as a backdrop card)
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(0.9, W).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, 0.55 * pow(1.0 - vUv.x, 2.2)); }' }));
  ao.position.set(X + 0.45, room.fy + 0.004, 0); ao.renderOrder = 1; scene.add(ao);
  // per-box tint: neutral concrete warmed or cooled a touch by the room colour (never painted)
  const K = +(Q.get('wallk') ?? 1);
  const T = rows.map((r) => { const w = r.themeDef.wallB || r.themeDef.wall || [0.4, 0.4, 0.42]; const m = (w[0] + w[1] + w[2]) / 3 || 1;
    return new THREE.Vector3(...w.map((c) => (0.78 + 0.22 * c / m) * K * (r.themeDef.wallK ?? 1))); });
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const v = new THREE.Vector3();
  return {
    mesh, X,
    update(pos) {
      const n = rows.length, p = ((pos % n) + n) % n, i = Math.floor(p), t = p - i, j = (i + 1) % n, w = smooth(0.12, 0.88, t);
      v.copy(T[i]).lerp(T[j], w); mat.color.setRGB(v.x, v.y, v.z);
    },
  };
}
