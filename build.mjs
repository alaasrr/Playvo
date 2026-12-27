// Turns the logo outlines into the small ready-made 3D file public/brand/letters.bin.
// Only needed if the logo itself ever changes:  npm install --no-save three linkedom  then  node scripts/letters/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { DOMParser } from "linkedom";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { mergeVertices, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
globalThis.DOMParser = DOMParser;

const pieces = JSON.parse(readFileSync(new URL("./logo-pieces.json", import.meta.url)));
const S = 10 / 3310, CX = 1690, CY = 1010;
const PARTS = ["P", "l", "a", "y", "v", "o", "star", "arcs"];
const partOf = (id) => (id.startsWith("o-") ? "o" : id.startsWith("arc") ? "arcs" : id);
const raw = pieces.map((p) => {
  const path = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${p.d}"/></svg>`).paths[0];
  const thin = p.id.startsWith("arc"), face = p.id === "o-face", white = p.id.startsWith("o-white");
  const [depth, thick, size] = thin ? [40, 18, 9] : face ? [6, 26, 12] : white ? [4, 14, 6] : p.id === "star" ? [50, 50, 30] : [120, 70, 34];
  const shapes = path.toShapes().map((s) => { // drop points closer than 12 units: invisible at any screen size
    const thinOut = (pts) => { const o = [pts[0]]; for (const q of pts) if (q.distanceTo(o.at(-1)) > 12) o.push(q); if (o.length > 3 && o[0].distanceTo(o.at(-1)) < 5) o.pop(); return o; };
    const e = s.extractPoints(4), n = new THREE.Shape(thinOut(e.shape)); n.holes = e.holes.map((h) => new THREE.Path(thinOut(h))); return n;
  });
  let g = new THREE.ExtrudeGeometry(shapes, { depth, bevelThickness: thick, bevelSize: size, bevelOffset: -size, bevelSegments: thin || white || face ? 2 : 3, curveSegments: 1 });
  g.translate(0, 0, face ? 185 : white ? 178 : 60 - depth / 2); g.scale(S, -S, S); g.deleteAttribute("uv");
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i += 3) for (let k = 0; k < 3; k++) { const v = a.getComponent(i, k); a.setComponent(i, k, a.getComponent(i + 1, k)); a.setComponent(i + 1, k, v); }
  g.deleteAttribute("normal"); g = toCreasedNormals(g, 0.9); g.computeBoundingBox();
  // Front and back are perfectly flat, and the rounded edge flows into them: clean highlights without patches.
  const P = g.attributes.position, N = g.attributes.normal, { min, max } = g.boundingBox;
  for (let i = 0; i < P.count; i++) { const z = P.getZ(i); if (z > max.z - 1e-4) N.setXYZ(i, 0, 0, 1); else if (z < min.z + 1e-4) N.setXYZ(i, 0, 0, -1); }
  g = mergeVertices(g, 1e-4);
  return { id: p.id, color: p.color, g, box: g.boundingBox };
});
const head = [], bufs = []; let off = 0;
const add = (b) => { const at = off; bufs.push(b); off += b.length; const pad = (4 - (off % 4)) % 4; if (pad) { bufs.push(Buffer.alloc(pad)); off += pad; } return at; };
for (const part of PARTS) {
  const mine = raw.filter((r) => partOf(r.id) === part), box = new THREE.Box3(); mine.forEach((r) => box.union(r.box));
  const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  head.push({ part, home: [c.x - CX * S, c.y + CY * S], size: [size.x, size.y], meshes: mine.map((r) => {
    const m = r.box.getCenter(new THREE.Vector3()), eye = r.id.startsWith("o-white") && r.box.max.x - r.box.min.x < 0.5;
    r.g.translate(eye ? -m.x : -c.x, eye ? -m.y : -c.y, 0);
    const p = r.g.attributes.position, n = r.g.attributes.normal, v = Buffer.alloc(p.count * 12);
    for (let i = 0; i < p.count; i++) for (let k = 0; k < 3; k++) { v.writeInt16LE(Math.round(p.getComponent(i, k) * 6000), i * 12 + k * 2); v.writeInt8(Math.round(n.getComponent(i, k) * 127), i * 12 + 8 + k); }
    return { color: r.color, eye, at: eye ? [m.x - c.x, m.y - c.y] : [0, 0], v: add(v), count: p.count, i: add(Buffer.from(new Uint16Array(r.g.index.array).buffer)), n: r.g.index.count };
  }) });
}
const json = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - ((json.length + 4) % 4)) % 4, 32), len = Buffer.alloc(4); len.writeUInt32LE(json.length + pad.length);
const out = Buffer.concat([len, json, pad, ...bufs]);
writeFileSync(new URL("../../public/brand/letters.bin", import.meta.url), out);
console.log(out.length, "bytes", head.reduce((s, h) => s + h.meshes.reduce((t, m) => t + m.n / 3, 0), 0), "triangles");
