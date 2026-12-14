// Box loader for f-neon (copy of f-world/js/boxes.js). THE one place boxes load: when the Box chat's padded-lid GLBs
// land, set `glb` in boxes.json (or replace assets/boxes/<key>.glb). Same studio look as shared/box/box.js loadBox() (per-part env map of its Cycles light group,
// calibrated part gains), but reads f-neon's GLBs: assets/boxes/<row.key>.glb, or row.glb when a row names one
// (the final boxes from f-box arrive that way, see CONTRACT.md).
// TEMPORARY: the current assets/boxes/*.glb are today's leather box exported in the approved colours
// (tools/export_box_tmp.py) until box-refresh/swipe/f-box/BOX-HANDOFF.md exists.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PART_GAIN, baseName } from '../../shared/box/box.js';

const models = new Map();
const gains = { ...PART_GAIN.all };
function partOf(o) { let p = o; while (p) { if (p.userData && p.userData.lb_env) return p; p = p.parent; } return null; }

export async function loadRowBox(row, envs, base) {
  const href = new URL(row.glb || `assets/boxes/${row.key}.glb`, base).href;
  if (!models.has(href)) models.set(href, new GLTFLoader().loadAsync(href));
  const root = (await models.get(href)).scene.clone(true);
  root.name = 'LuxBox_' + row.id;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const node = partOf(o), grp = (node && node.userData.lb_env) || 'base', name = node ? node.name : o.name;
    let g = 1;
    for (const [k, v] of Object.entries(gains)) if (name === k || baseName(name) === k || (k.endsWith('_') && name.startsWith(k))) g = v;
    const m = o.material.clone();
    if (m.name === 'Full grain') m.color.fromArray(row.linearLeather);
    m.envMap = envs[grp]; m.envMapIntensity = g;
    o.material = m; o.userData.lb_env = grp; o.userData.part = baseName(name);
  });
  // named nodes for plug-ins: the lid (with everything that opens with it) and the clasp parts
  const find = (re) => { const a = []; root.traverse((o) => { if (re.test(o.name)) a.push(o); }); return a; };
  const nodes = {
    lid: find(/^Lid$/)[0] || null,
    lidParts: find(/^(Lid|Lid_Pad|LOCK_lid|LOCK_cover|Logo_lid|MASTER_Logo_lid)/),
    base: find(/^Box$/)[0] || null,
    clasp: find(/^LOCK_/),
  };
  return { object: root, nodes, source: row.glb ? 'final:' + row.glb : 'temporary:' + row.key };
}
