// World kit: the parts every detailed game-world set is made of. Rounded geometry, grained materials, batching, trees, grass, parols.
// Everything is deterministic (hash from realistic_env.js), so re-renders are identical.
import * as THREE from '../node_modules/three/build/three.module.js';
import { RoundedBoxGeometry } from '../node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from '../node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash, fbm2D, makeTex, makeNormalTex } from './realistic_env.js';
export { hash, fbm2D, makeTex, makeNormalTex };

// ---------------------------------------------------------------- materials (one unit of uv = one metre)
const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, metalness: 0, ...o });
const grainN = () => once('grainN', () => makeNormalTex(256, 256, (x, y) => fbm2D(x * .02, y * .24, 3) * .8 + (hash(Math.floor(y / 3)) * .25), 2.2, 1.6, 1.6));
const roughN = () => once('roughN', () => makeNormalTex(256, 256, (x, y) => fbm2D(x * .09, y * .09, 4), 1.8, 2, 2));
const clothN = () => once('clothN', () => makeNormalTex(128, 128, (x, y) => .5 + .5 * Math.sin(x * 1.57) * Math.sin(y * 1.57), 1.4, 14, 14));
export const wood = (base, dark, seed = 1, o = {}) => once('wood' + base + dark + seed, () => std(0xFFFFFF, {
  roughness: .68, normalMap: grainN(), normalScale: new THREE.Vector2(.55, .55), map: makeTex(512, 512, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) { const y = hash(seed + i * 7) * h; c.globalAlpha = .06 + hash(seed + i) * .22; c.strokeStyle = i % 4 ? dark : '#FFE3B0'; c.lineWidth = .8 + hash(seed + i * 3) * 3.2; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + 12 * (hash(i + seed) - .5), w * .6, y + 18 * (hash(i * 2 + seed) - .5), w, y); c.stroke(); }
    for (let i = 0; i < 5; i++) { const a = hash(seed + i * 31) * w, b = hash(seed + i * 17) * h; for (let k = 5; k > 0; k--) { c.globalAlpha = .22; c.strokeStyle = dark; c.lineWidth = 2; c.beginPath(); c.ellipse(a, b, k * 6, k * 2.6, 0, 0, 7); c.stroke(); } } // knots
    for (let i = 0; i < 26; i++) { c.globalAlpha = .3; c.strokeStyle = i % 2 ? '#FFEBC8' : dark; c.lineWidth = 1; const a = hash(seed + i * 5) * w, b = hash(seed + i * 9) * h; c.beginPath(); c.moveTo(a, b); c.lineTo(a + (hash(i) - .5) * 90, b + (hash(i * 3) - .5) * 30); c.stroke(); } // scratches
    c.globalAlpha = 1; }), ...o }));
export const metal = (color, rough = .48) => once('metal' + color + rough, () => std(color, { metalness: .65, roughness: rough }));
export const paint = (color, rough = .74) => once('paint' + color + rough, () => std(color, { roughness: rough, normalMap: roughN(), normalScale: new THREE.Vector2(.22, .22) }));
export const cloth = (color) => once('cloth' + color, () => std(color, { roughness: .96, normalMap: clothN(), normalScale: new THREE.Vector2(.5, .5) }));
export const stone = (color) => once('stone' + color, () => std(color, { roughness: .92, normalMap: roughN(), normalScale: new THREE.Vector2(.9, .9) }));
export const glow = (color, k = 1) => once('glow' + color + k, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), fog: false }));

// ---------------------------------------------------------------- geometry with real-world uv; wood grain always runs along the longest side
function worldUV(g, dims) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), ax = ['getX', 'getY', 'getZ'], off = hash(dims[0] * 91 + dims[1] * 37 + dims[2] * 53) * 3;
  for (let i = 0; i < p.count; i++) { const nn = [0, 1, 2].map((k) => Math.abs(n[ax[k]](i))), d = nn.indexOf(Math.max(...nn)), r = [0, 1, 2].filter((k) => k !== d).sort((a, b) => dims[b] - dims[a]); uv[i * 2] = p[ax[r[0]]](i) + off; uv[i * 2 + 1] = p[ax[r[1]]](i) + off * 1.7; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export const rbox = (w, h, d, r = .012) => worldUV(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * .48, h * .48, d * .48)), [w, h, d]);
export const cyl = (r0, r1, h, seg = 18) => new THREE.CylinderGeometry(r0, r1, h, seg);
export const ball = (r, seg = 16) => new THREE.SphereGeometry(r, seg, Math.round(seg * .7));
export const ring = (r, t, seg = 26, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 8, seg, arc);
export const lathe = (pts, seg = 22) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg);
export const tube = (pts, r, seg = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 7);

// Collects parts, then merges everything that shares a material into one mesh.
export class Kit {
  constructor() { this.bins = new Map(); this.stack = [new THREE.Matrix4()]; }
  at(x, y, z, ry = 0, fn, s = 1, rx = 0, rz = 0) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)); this.stack.push(this.stack.at(-1).clone().multiply(m)); fn(this); this.stack.pop(); return this; }
  add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sc = [1, 1, 1]) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.clearGroups();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...sc))); g.applyMatrix4(this.stack.at(-1));
    if (!this.bins.has(mat)) this.bins.set(mat, []); this.bins.get(mat).push(g); return this;
  }
  build(parent, o = {}) { const g = new THREE.Group(); for (const [mat, list] of this.bins) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = o.cast !== false && !mat.isMeshBasicMaterial && !mat.transparent; m.receiveShadow = !mat.isMeshBasicMaterial; g.add(m); } parent.add(g); return g; }
}

// ---------------------------------------------------------------- school furniture
export function armchair(k, W, D, seed) { // the classic wooden armchair; same size as classroom_set's
  const j = (n) => (hash(seed * 13 + n) - .5);
  for (const x of [-.19, .19]) { k.add(D, rbox(.04, .42, .04), x, .21, -.18); k.add(D, rbox(.04, .88, .04), x, .44, .18, -.04); k.add(D, rbox(.026, .03, .34), x, .14, 0); k.add(D, rbox(.03, .05, .34), x, .375, 0); }
  for (let i = 0; i < 4; i++) k.add(W, rbox(.45, .022, .098, .008), 0, .425 + j(i) * .004, -.155 + i * .104, 0, j(i + 4) * .012); // seat slats
  for (const y of [.62, .72, .82]) k.add(W, rbox(.41, .068, .02, .008), 0, y, .192 + (y - .62) * .04, -.04, 0, j(y * 10) * .02);
  k.add(D, rbox(.36, .03, .026), 0, .14, -.18); k.add(D, rbox(.36, .05, .026), 0, .37, -.185); k.add(W, rbox(.38, .014, .3, .005), 0, .24, 0); // book shelf under the seat
  k.add(D, rbox(.04, .3, .04), .235, .56, -.16); k.add(D, rbox(.03, .04, .42), .22, .68, -.02);
  k.add(W, rbox(.215, .026, .5, .012), .25, .708, -.14, 0, j(9) * .04);
  for (const z of [-.33, .05]) k.add(metal(0x8E8A84), cyl(.006, .006, .004, 8), .25, .7225, z); // screws
}
export function backpack(k, M, M2, x, y, z, ry, s = 1) {
  k.at(x, y, z, ry, () => {
    k.add(M, rbox(.27, .34, .15, .06), 0, .175, 0); k.add(M2, rbox(.2, .15, .06, .028), 0, .115, -.085); k.add(M2, rbox(.215, .05, .065, .02), 0, .205, -.083);
    k.add(metal(0xC9C4B8), rbox(.15, .006, .004, .002), 0, .176, -.1175); k.add(metal(0xC9C4B8), rbox(.016, .03, .006, .003), .07, .16, -.12);
    k.add(M2, ring(.035, .009, 16, Math.PI), 0, .335, .02); for (const a of [-.07, .07]) k.add(M2, tube([[a, .31, .07], [a * 1.3, .24, .125], [a * 1.3, .12, .12], [a * 1.1, .05, .075]], .013, 14));
    k.add(M, rbox(.03, .12, .08, .014), -.145, .1, 0); k.add(once('bottle', () => std(0x7FC4E8, { roughness: .3, transparent: false })), cyl(.024, .026, .16, 12), -.165, .13, 0); k.add(paint(0x2B4C8C), cyl(.02, .02, .03, 12), -.165, .225, 0);
  }, s);
}
export function book(k, color, x, y, z, ry = 0, w = .15, h = .028, d = .2) { k.at(x, y, z, ry, () => { const c = paint(color); k.add(c, rbox(w, .005, d, .002), 0, h / 2 - .0025, 0); k.add(c, rbox(w, .005, d, .002), 0, -h / 2 + .0025, 0); k.add(c, rbox(.006, h, d, .002), -w / 2 + .003, 0, 0); k.add(paint(0xF1E7CC, .95), rbox(w - .012, h - .01, d - .014, .001), .002, 0, 0); }); }
export function pottedPlant(k, x, z, s = 1, seed = 1, pot = 0xB0563A) {
  k.at(x, 0, z, hash(seed) * 6, () => { k.add(stone(pot), lathe([[0, 0], [.11, 0], [.15, .2], [.17, .2], [.17, .24], [.14, .24], [.13, .2], [0, .2]])); k.add(stone(0x3B2A20), cyl(.135, .135, .01), 0, .205, 0);
    const leaf = once('leafgeo', () => { const g = new THREE.PlaneGeometry(.09, .46, 2, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + .23) / .46, w = Math.sin(Math.min(1, v * 1.06 + .05) * Math.PI) ** .7; p.setXYZ(i, p.getX(i) * w, v * .46 * (1 - v * .2), -v * v * .24 + Math.abs(p.getX(i)) * .5); } g.computeVertexNormals(); return g; });
    const gm = [0x3F8A46, 0x5BA052, 0x2F6E40].map((c) => once('leaf' + c, () => std(c, { side: THREE.DoubleSide, roughness: .7 }))); for (let i = 0; i < 17; i++) k.add(gm[i % 3], leaf, Math.sin(i * 2.4) * .03, .2, Math.cos(i * 2.4) * .03, -.12 - hash(seed + i) * .62, i * 2.4, 0, [1, .8 + hash(seed + i * 3) * .65, 1]); }, s);
}
// Parol: the Filipino Christmas star lantern. Returns where it hangs, so a light can sit inside it.
export function parol(k, x, y, z, s = 1, colors = ['#FFC04A', '#FF7A3C']) {
  k.at(x, y, z, 0, () => { const star = (r, d, w) => { const sh = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r * .45 : r; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: w, bevelThickness: w, bevelSegments: 2 }); };
    k.add(glow(colors[0], 1.25), star(.17, .05, .02), 0, 0, -.025); k.add(glow(colors[1], 1.1), star(.09, .1, .012), 0, 0, -.05); k.add(metal(0xB98A3C), ring(.205, .007, 40)); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2; k.add(glow(i % 2 ? '#FF5A4E' : '#8BE07A', 1.1), ball(.016, 8), Math.cos(a) * .205, Math.sin(a) * .205, 0); }
    for (const d of [-1, 1]) for (let i = 0; i < 4; i++) k.add(glow(['#FFE7A8', '#FF8A6B'][i % 2], .9), rbox(.012, .13, .004, .002), d * .1 + (i - 1.5) * .014, -.24, 0, 0, 0, (i - 1.5) * .07); k.add(paint(0x3A2A20), cyl(.003, .003, .5, 5), 0, .42, 0); }, s);
}

// ---------------------------------------------------------------- nature
const leafTex = () => once('leafTex', () => makeTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const a = hash(i) * 6.28, r = hash(i * 3) * 92; c.save(); c.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); c.rotate(hash(i * 7) * 6.28); const v = .55 + hash(i * 5) * .45; c.fillStyle = `rgb(${v * 110},${v * 165},${v * 62})`; c.beginPath(); c.ellipse(0, 0, 27, 11, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(20,50,20,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-24, 0); c.lineTo(24, 0); c.stroke(); c.restore(); } }));
export function tree(parent, x, z, s = 1, seed = 1, tint = 0xFFFFFF) {
  const k = new Kit(), bark = wood('#6A4A33', '#2E1C12', 7), top = [0, 3.1 * s, 0]; const pts = [[0, -.1, 0], [.1 * s, 1 * s, .05], [-.05 * s, 2.1 * s, 0], top];
  k.at(x, 0, z, hash(seed) * 6, () => { k.add(bark, tube(pts, .2 * s)); for (let i = 0; i < 5; i++) { const a = i * 1.26 + seed, r = .55 * s; k.add(bark, tube([[0, .35 * s, 0], [Math.cos(a) * r * .5, .08, Math.sin(a) * r * .5], [Math.cos(a) * r, -.08, Math.sin(a) * r]], .075 * s, 8)); k.add(bark, tube([top, [Math.cos(a) * 1.0 * s, 3.7 * s, Math.sin(a) * 1.0 * s], [Math.cos(a) * 1.9 * s, 4.3 * s, Math.sin(a) * 1.9 * s]], .07 * s, 8)); } }); k.build(parent);
  const n = 330, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.15, 1.15), std(tint, { map: leafTex(), alphaTest: .45, side: THREE.DoubleSide, roughness: .85 }), n), o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < n; i++) { const b = i % 6, ba = b * 1.26 + seed, c = b === 5 ? [0, 4.9 * s, 0] : [Math.cos(ba) * 1.7 * s, (4.1 + hash(seed + b) * .5) * s, Math.sin(ba) * 1.7 * s], a = hash(seed + i) * 6.28, e = Math.acos(hash(seed + i * 3) * 1.7 - .7), r = (.95 + hash(i) * .35) * s; o.position.set(x + c[0] + Math.sin(e) * Math.cos(a) * r, c[1] + Math.cos(e) * r * .75, z + c[2] + Math.sin(e) * Math.sin(a) * r); o.rotation.set(hash(i * 5) * 3, hash(i * 7) * 6, hash(i * 9) * 3); o.scale.setScalar(s * (.7 + hash(i * 2) * .5)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.setScalar(.55 + .45 * (o.position.y / (5.8 * s)))); }
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
export function grass(parent, n, place, color = 0x5F8F3E, h = .3) { // place(i) returns [x, y, z, scale] or null
  const g = new THREE.BufferGeometry(), v = [], nn = []; for (let b = 0; b < 5; b++) { const a = b * 1.256, c = Math.cos(a), s = Math.sin(a), l = .06 + (b % 3) * .03; v.push(c * .02 - s * .014, 0, s * .02 + c * .014, c * .02 + s * .014, 0, s * .02 - c * .014, c * (.02 + l), h * (.7 + (b % 3) * .22), s * (.02 + l)); for (let q = 0; q < 3; q++) nn.push(0, 1, 0); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(v.length / 3 * 2).fill(0), 2));
  const m = new THREE.InstancedMesh(g, std(0xFFFFFF, { side: THREE.DoubleSide, roughness: .95 }), n), o = new THREE.Object3D(), col = new THREE.Color(); let c = 0;
  for (let i = 0; i < n; i++) { const p = place(i); if (!p) continue; o.position.set(p[0], p[1], p[2]); o.rotation.y = hash(i * 3) * 6.28; o.scale.setScalar(p[3] || 1); o.updateMatrix(); m.setMatrixAt(c, o.matrix); m.setColorAt(c++, col.set(color).multiplyScalar(.7 + hash(i * 7) * .55)); } m.count = c; m.receiveShadow = true; parent.add(m); return m;
}
export function palm(parent, x, z, h = 4.6, bend = .9, dir = 0, seed = 1) {
  const k = new Kit(), bx = Math.cos(dir) * bend, bz = Math.sin(dir) * bend, trunk = wood('#8A6A4A', '#3E2818', 9), pts = [0, .25, .5, .75, 1].map((u) => [bx * u * u, h * u, bz * u * u]), curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  k.at(x, 0, z, 0, () => { k.add(trunk, tube(pts, .1, 20)); for (let i = 0; i < 22; i++) { const p = curve.getPoint(i / 22); k.add(trunk, ring(.1, .014, 14), p.x, p.y, p.z, Math.PI / 2); }
    const front = once('frond', () => { const v = [], n = []; for (let i = 0; i < 26; i++) { const u = i / 26, px = u * 2.1, py = .5 * Math.sin(u * 2.5) - u * u * .95, l = .52 * Math.sin(Math.min(1, u * .86 + .16) * Math.PI); for (const s of [-1, 1]) { v.push(px, py, 0, px + .085, py - .01, 0, px + .16 + l * .35, py - l * .42, s * l); n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(v.length / 3 * 2).fill(.5), 2)); return g; });
    const gm = [0x4E8A3A, 0x6BA046, 0x3A7436].map((c) => once('frond' + c, () => std(c, { side: THREE.DoubleSide, roughness: .75 }))); for (let i = 0; i < 15; i++) k.add(gm[i % 3], front, bx, h, bz, 0, i * 2.4 + seed, .34 - (i % 3) * .34, [.9 + hash(i) * .3, 1, 1]); for (let i = 0; i < 5; i++) k.add(stone(0x6E8B3A), ball(.11, 12), bx + Math.cos(i * 1.3) * .15, h - .16, bz + Math.sin(i * 1.3) * .15); });
  return k.build(parent);
}
export const skyDome = (parent, draw, r = 60, x = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), new THREE.MeshBasicMaterial({ map: makeTex(4096, 2048, (c) => { c.scale(2, 2); draw(c, 2048, 1024); }), side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false })); m.position.x = x; m.renderOrder = -10; parent.add(m); return m; };
// soft painted cloud bank: shaded puffs first, then lit puffs on top. light/dark are 'r,g,b'; fading to the same colour avoids dark rings.
export function cloud(c, x, y, s, seed, light, dark) {
  for (const [col, dy, k, al] of [[dark, 0, 1, .34], [light, -13, .74, .3]]) for (let i = 0; i < 40; i++) { const u = hash(seed + i) * 2 - 1, a = u * 170 * s, r = (20 + hash(seed + i * 5) * 34) * s * (1 - Math.abs(u) * .55) * k, b = (dy - hash(seed + i * 3) * 34 * (1 - u * u)) * s, g = c.createRadialGradient(x + a, y + b, 0, x + a, y + b, r); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(.6, `rgba(${col},${al * .6})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x + a - r, y + b - r, r * 2, r * 2); }
}
