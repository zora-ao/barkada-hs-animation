// The classroom Christmas party and everything in the exchange gift story, made from world_kit parts.
//   createChristmas()   decor for createPublicRoom(): parols, light strings, recycled-bottle tree, paper buntings. update(t)
//   createBuffet()      food table, front faces -z       createGift(size, i)  box with its own lid group
//   mugs(list)          the one mug design, instanced: list of [x, y, z, ry, scale, rx, rz]       mugHeap(n, R, H)  a pile of them
//   createMugStand()    Mikey's hallway store, front +z   createCabinet()  Ma'am's stock, front +z, setOpen(0..1)
//   createMess()        courier pouches and bubble wrap on the floor      createWrap()  a strip of bubble wrap between two points
import * as THREE from '../node_modules/three/build/three.module.js';
import { mergeGeometries } from '../node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, std, wood, metal, paint, glow, rbox, cyl, ball, ring, lathe, tube, parol, hash, makeTex } from './world_kit.js';
import { txt, sheet } from './group_world.js';
import { pouchTex, bubbleTex } from './christmas_props.js';
const C = ['#FF4A4A', '#FFD23A', '#4AD06A', '#4AB4FF', '#FF7AD0'], INK = '#17121C', TAU = Math.PI * 2;

// ================================================================= decor
export function createChristmas() {
  const root = new THREE.Group(), k = new Kit(), bulbs = [], wire = paint(0x1F5A34);
  const string = (a, b, sag, n) => { const p = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u]; k.add(wire, tube([0, .25, .5, .75, 1].map(p), .006, 28)); for (let i = 0; i < n; i++) { const q = p((i + .5) / n); bulbs.push([q[0], q[1] - .03, q[2]]); } };
  for (const z of [-3.9, -2.4, -.2, 1.7, 3.5]) { string([-3.25, 2.92, z], [0, 2.9, z + .2], .22, 15); string([0, 2.9, z + .2], [3.25, 2.92, z], .22, 15); }
  for (const s of [-1, 1]) string([s * 3.26, 2.72, -4.9], [s * 3.26, 2.72, 3.7], .18, 34);
  string([-3.1, 2.78, 3.78], [3.1, 2.78, 3.78], .3, 26); string([-2.2, 2.74, -5.08], [2.2, 2.74, -5.08], .05, 24);
  // bulbs in five colours, two blinking halves each
  const geo = new THREE.SphereGeometry(.026, 8, 6), o = new THREE.Object3D(), sets = [];
  for (let c = 0; c < 5; c++) for (let h = 0; h < 2; h++) { const list = bulbs.filter((_, i) => i % 5 === c && (Math.floor(i / 5) % 2) === h), m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: C[c], toneMapped: false, fog: false }), list.length); list.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; m.userData.flat = true; root.add(m); sets.push([m, new THREE.Color(C[c]), h]); }
  // parols: two big ones near the front, a row over the class, two on the back wall
  for (const [x, y, z, s, a, b] of [[-2.35, 2.2, -4.2, 1.5, '#FFC04A', '#FF5A3C'], [2.45, 2.2, -4.3, 1.5, '#7CE08A', '#FF5A7A'], [-1.6, 2.42, -1.2, 1.15, '#FF7AD0', '#FFE27A'], [1.6, 2.42, -1.2, 1.15, '#4AB4FF', '#FFF3B8'], [0, 2.4, 1.0, 1.3, '#FFC04A', '#4AD06A'], [-2.1, 2.1, 3.7, 1.7, '#FFC04A', '#FF5A3C'], [2.1, 2.1, 3.7, 1.7, '#FF6A6A', '#FFE27A']]) parol(k, x, y, z, s, [a, b]);
  // paper buntings in red, green and gold
  for (const [z, y0] of [[-1.5, 2.84], [.75, 2.84], [2.6, 2.84]]) for (let i = 0; i < 22; i++) { const u = i / 21, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.12, 0, 0, 0, -.26, .03, .12, 0, 0, -.12, 0, 0, .12, 0, 0, 0, -.26, .03], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); g.computeVertexNormals(); k.add(paint([0xD8302C, 0x2E8F4E, 0xF2B930][i % 3]), g, -3.2 + u * 6.4, y0 - Math.sin(u * Math.PI) * .2, z); }
  // the recycled tree: green softdrink bottles, bulbs and a star
  k.at(2.72, 0, -4.15, 0, () => {
    const gl = std(0x2F9A4C, { roughness: .28 }), bottle = lathe([[0, 0], [.045, 0], [.048, .12], [.04, .16], [.016, .2], [.016, .225], [0, .225]], 12);
    k.add(paint(0x8A5A2A), cyl(.06, .07, .3, 12), 0, .15, 0); k.add(gl, new THREE.ConeGeometry(.34, 1.5, 18), 0, 1.0, 0);
    for (let r = 0; r < 9; r++) { const y = .34 + r * .155, R = .45 * (1 - r / 10), n = Math.max(4, Math.round(16 * (1 - r / 10))); for (let i = 0; i < n; i++) { const a = i / n * TAU + r * .4; k.add(gl, bottle, Math.cos(a) * R * .72, y, Math.sin(a) * R * .72, Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9); if ((i + r) % 2) k.add(glow(C[(i + r * 2) % 5], 1), ball(.027, 8), Math.cos(a) * (R + .06), y + .02, Math.sin(a) * (R + .06)); } }
    k.add(glow('#FFD23A', 1.15), new THREE.OctahedronGeometry(.13, 0), 0, 1.84, 0, 0, .4, 0, [1, 1.15, .4]);
  });
  k.build(root);
  const L = [[-2.2, 2.1, -3.6, 0xFF9A5A], [2.2, 2.1, -3.6, 0xFF7A9A], [0, 2.3, .2, 0xFFC27A]].map(([x, y, z, c]) => { const l = new THREE.PointLight(c, 3.2, 5.5, 1.6); l.position.set(x, y, z); root.add(l); return l; });
  return { root, update(t) { const b = Math.floor(t * 2.2) % 2; sets.forEach(([m, c, h]) => m.material.color.copy(c).multiplyScalar(h === b ? 1.25 : .42)); L.forEach((l, i) => { l.intensity = 3.2 + Math.sin(t * 4.4 + i * 2) * .5; }); } };
}

// ================================================================= the food table: Filipino party edition
export function createBuffet() {
  const g = new THREE.Group(), k = new Kit(), steel = metal(0xD4D8E0, .3), cl = paint(0xC92A28, .95);
  k.add(cl, rbox(2.3, .04, .78, .01), 0, .8, 0); k.add(cl, rbox(2.3, .62, .02, .006), 0, .5, -.38);
  for (let i = 0; i < 15; i++) k.add(paint(i % 2 ? 0xFFF6E4 : 0x2E8F4E, .95), cyl(.09, .09, .02, 14), -1.08 + i * .154, .76, -.39, Math.PI / 2);
  for (const x of [-1.05, 1.05]) for (const z of [-.3, .32]) k.add(wood('#B98248', '#5A3013', 5), rbox(.06, .8, .06), x, .4, z);
  const trayAt = (x, z, w, d, fn) => k.at(x, .825, z, 0, () => { k.add(steel, rbox(w, .06, d, .02), 0, .02, 0); fn(); });
  // spaghetti with cheese and hotdog
  trayAt(-.2, -.05, .62, .46, () => {
    k.add(paint(0xE2531F, .5), ball(.26, 22), 0, .03, 0, 0, 0, 0, [1.08, .34, .78]);
    for (let i = 0; i < 54; i++) { const a = hash(i) * TAU, r = .24 * Math.sqrt(hash(i * 3)), y = .1 - r * r * .9; k.add(paint([0xF5B04E, 0xEB8A34, 0xC23A1A][i % 3], .5), ring(.04 + hash(i * 5) * .02, .006, 10, 4), Math.cos(a) * r * 1.1, y + .015, Math.sin(a) * r * .8, 1.2 + hash(i) * .7, hash(i * 7) * 3, 0); }
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .055 * Math.sqrt(i); k.add(paint(0xE8443C, .5), cyl(.022, .022, .02, 12), Math.cos(a) * r, .125 - r * r, Math.sin(a) * r * .8, .5, i, 0); }
    for (let i = 0; i < 30; i++) k.add(paint(0xFFE27A), rbox(.035, .005, .005, .001), (hash(i) - .5) * .3, .13 - hash(i) * .02, (hash(i * 3) - .5) * .22, 0, i, 0);
  });
  // lumpia pyramid
  trayAt(.46, -.08, .42, .36, () => { for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) k.add(paint(0xD68E36, .55), new THREE.CapsuleGeometry(.024, .17, 4, 8), (i - (5 - r) / 2) * .058, .07 + r * .044, (hash(r * 7 + i) - .5) * .05, Math.PI / 2, (hash(i + r * 3) - .5) * .3, 0); });
  // hotdog and marshmallow sticks in a cabbage, the classic
  k.at(-.86, .84, -.08, 0, () => {
    k.add(paint(0x9CCB6A), ball(.15, 20), 0, .1, 0); for (let i = 0; i < 7; i++) k.add(paint(0x7DB552), new THREE.SphereGeometry(.17, 12, 8, 0, 1.4, .9, 1.2), 0, .07, 0, 0, i * .9, 0);
    for (let i = 0; i < 17; i++) { const a = i * 2.4, r = .028 * Math.sqrt(i), q = r * 3.3; k.at(Math.cos(a) * r, .16, Math.sin(a) * r, 0, () => { k.add(wood('#E0B878', '#A87838', 3), cyl(.004, .004, .2, 5), 0, .08, 0); [0xE8443C, 0xFFF6F0, 0xF7A8C4, 0xE8443C].slice(i % 2, i % 2 + 3).forEach((c, n) => k.add(paint(c, .5), cyl(.02, .02, .034, 10), 0, .08 + n * .038, 0)); }, 1, Math.sin(a) * q * 2, -Math.cos(a) * q * 2); }
  });
  // the cake
  k.at(.92, .83, -.04, 0, () => {
    k.add(steel, cyl(.2, .2, .012, 28)); k.add(paint(0xFFF6EE, .6), cyl(.165, .165, .15, 30), 0, .08, 0);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; k.add(paint(0xD8302C, .5), ball(.02, 8), Math.cos(a) * .15, .165, Math.sin(a) * .15); k.add(paint(0x2E8F4E, .5), ball(.015, 8), Math.cos(a) * .168, .02, Math.sin(a) * .168); }
    for (let i = 0; i < 3; i++) { k.add(paint([0xFFD23A, 0x4AB4FF, 0xFF7AD0][i]), cyl(.006, .006, .08, 6), -.05 + i * .05, .2, 0); k.add(glow('#FFD27A', 1.3), ball(.011, 8), -.05 + i * .05, .25, 0); }
  });
  // orange juice jug, cups
  k.at(1.0, .83, .27, 2.6, () => { k.add(std(0xF6A02A, { roughness: .2 }), cyl(.1, .09, .26, 22), 0, .14, 0); k.add(paint(0xD8302C), cyl(.105, .105, .03, 22), 0, .285, 0); for (let i = 0; i < 4; i++) k.add(paint(0xFFFDF6), cyl(.04, .03, .035 * (6 - i), 14), .22 + i * .09, .0175 * (6 - i), 0); });
  k.build(g);
  const s = sheet(1.5, .3, makeTex(1500, 300, (c, w, h) => { c.fillStyle = '#FFD23A'; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = 14; c.strokeRect(9, 9, w - 18, h - 18); txt(c, 'ONE PLATE ONLY!', w / 2, 112, 118, '#C9231E', w - 80); txt(c, "Bawal mag-uwi  -  Ma'am", w / 2, 226, 66, INK, w - 80); })); s.rotation.y = Math.PI; s.position.set(0, .5, -.415); g.add(s);
  return { root: g };
}

// ================================================================= gift boxes
const PAPER = [['#D8302C', '#FFD23A'], ['#2E8F4E', '#FFF6E4'], ['#2E6FB4', '#FFD23A'], ['#E8A21E', '#D8302C'], ['#8E4A9E', '#FFE27A']];
const wrapTex = (i, lid) => makeTex(512, 512, (c, w, h) => {
  const [a, b] = PAPER[i % 5]; c.fillStyle = a; c.fillRect(0, 0, w, h);
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { const X = x * 84 + (y % 2) * 42, Y = y * 84 + 10; c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); if (i % 2) c.arc(X, Y, 13, 0, 7); else for (let q = 0; q < 10; q++) { const r = q % 2 ? 8 : 20, an = q * .6283 - 1.57; c.lineTo(X + Math.cos(an) * r, Y + Math.sin(an) * r); } c.fill(); }
  c.fillStyle = b; c.fillRect(w / 2 - 38, 0, 76, h); if (lid) c.fillRect(0, h / 2 - 38, w, 76); c.fillStyle = 'rgba(90,30,0,.22)'; c.fillRect(w / 2 + 24, 0, 14, h);
});
export function createGift(s, i = 0) { // s: width in metres, origin at the bottom centre. The lid is its own group; lid.position.y = home when closed
  const root = new THREE.Group(), lid = new THREE.Group(), h = s * .78, m = std(0xFFFFFF, { map: wrapTex(i), roughness: .55 }), ml = std(0xFFFFFF, { map: wrapTex(i, 1), roughness: .5 }), inner = std(0x9A6A3A, { side: THREE.DoubleSide });
  for (const [x, z, r] of [[0, -s / 2, 0], [0, s / 2, 0], [-s / 2, 0, 1], [s / 2, 0, 1]]) { const w = new THREE.Mesh(new THREE.BoxGeometry(s, h, s * .03), m); w.position.set(x * .985, h / 2, z * .985); if (r) w.rotation.y = Math.PI / 2; w.castShadow = w.receiveShadow = true; root.add(w); }
  const f = new THREE.Mesh(new THREE.BoxGeometry(s * .96, .01, s * .96), inner); f.position.y = h * .72; f.receiveShadow = true; root.add(f);
  const top = new THREE.Mesh(new THREE.BoxGeometry(s * 1.07, s * .16, s * 1.07), ml); top.castShadow = true; lid.add(top); const k = new Kit(), R = std(new THREE.Color(PAPER[i % 5][1]).getHex(), { roughness: .45 });
  for (const d of [-1, 1]) { k.add(R, new THREE.TorusGeometry(s * .13, s * .042, 10, 24), d * s * .13, s * .17, 0, 0, 0, d * .5, [1.15, .8, 1]); k.add(R, rbox(s * .08, s * .02, s * .3, s * .006), d * s * .12, s * .09, -s * .1, 0, d * .7, 0); } k.add(R, ball(s * .06, 14), 0, s * .13, 0); k.build(lid);
  const home = h + s * .06; lid.position.y = home; root.add(lid); return { root, lid, h, s, home };
}

// ================================================================= the mug
const mugGeo = () => {
  const b = lathe([[0, .004], [.036, .004], [.04, 0], [.042, .01], [.042, .098], [.039, .1], [.037, .096], [.037, .012], [0, .012]], 26), u = b.attributes.uv, p = b.attributes.position;
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)), y = p.getY(i); if (r < .0405) u.setXY(i, .01, .97); else u.setXY(i, u.getX(i), .02 + y * 4.8); } // outside: printed half of the texture, inside: red
  const h = new THREE.TorusGeometry(.03, .0075, 8, 18).toNonIndexed(); h.translate(.056, .05, 0); const hu = h.attributes.uv; for (let i = 0; i < hu.count; i++) hu.setXY(i, .005, .3); return mergeGeometries([b.toNonIndexed(), h]);
};
const mugMat = () => std(0xFFFFFF, { roughness: .32, map: makeTex(1024, 512, (c, w, h) => {
  c.fillStyle = '#FFFDF6'; c.fillRect(0, 0, w, h); c.fillStyle = '#D8302C'; c.fillRect(0, 0, w, h * .1); c.fillRect(0, h * .9, w, h * .1);
  for (let i = 0; i < 4; i++) { const x = w * (.125 + i * .25); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#D8302C'; c.font = '900 118px "Arial Black",Arial'; c.fillText('#1', x, h * .69, 200); c.fillStyle = INK; c.font = '900 36px "Arial Black",Arial'; c.fillText('FRIEND', x, h * .84, 180); } }) });
let mg, mm;
export function mugs(list) {
  mg = mg || mugGeo(); mm = mm || mugMat(); const m = new THREE.InstancedMesh(mg, mm, list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, ry = 0, s = 1, rx = 0, rz = 0], i) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}
export const createMug = (s = 1) => mugs([[0, 0, 0, 0, s]]);
// dome of radius R and height H, hollow in the middle (hole) so somebody can stand in it
export const mugHeap = (n, R, H, hole = 0, s = 1.5) => mugs([...Array(n)].map((_, i) => { const a = i * 2.39996, r = hole + (R - hole) * Math.sqrt((i + .5) / n), y = H * Math.cos(Math.min(1, r / R) * 1.45); return [Math.cos(a) * r, Math.max(.03, y - .04 + (hash(i) - .5) * .06), Math.sin(a) * r * .8, hash(i * 3) * TAU, s * (.95 + hash(i * 7) * .12), (hash(i * 5) - .5) * 2.6, (hash(i * 11) - .5) * 2.6]; }));

// ================================================================= Mikey's hallway business
const pouches = () => ['orange', 'navy', 'gray'].map((c) => std(0xFFFFFF, { map: pouchTex(c, 0, 1), alphaTest: .4, side: THREE.DoubleSide, roughness: .4 }));
export function createMugStand() {
  const g = new THREE.Group(), k = new Kit(), W = wood('#B98248', '#5A3013', 5), red = paint(0xD8302C), wh = paint(0xFFF6E4), gr = paint(0x2E8F4E);
  k.add(W, rbox(1.5, .05, .62, .012), 0, .82, 0); for (const x of [-.7, .7]) for (const z of [-.26, .26]) k.add(W, rbox(.06, .82, .06), x, .41, z); for (let i = 0; i < 10; i++) k.add(i % 2 ? wh : gr, rbox(.148, .62, .02, .004), -.666 + i * .148, .5, .3);
  for (const x of [-.72, .72]) k.add(W, rbox(.05, 1.35, .05), x, 1.48, -.24); for (let i = 0; i < 12; i++) { k.add(i % 2 ? wh : red, rbox(.142, .02, .86, .006), -.781 + i * .142, 2.13, .02, .26); k.add(i % 2 ? wh : red, cyl(.071, .071, .02, 18), -.781 + i * .142, 2.0, .44, Math.PI / 2); } k.build(g);
  const l = []; for (const c of [-.46, .46]) for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) for (let d = 0; d < 2 - (r > 1); d++) l.push([c + (i - (2 - r) / 2) * .16, .845 + r * .155, -.02 + d * .16, 2.4 + hash(i + r) * .3, 1.55]); g.add(mugs(l));
  const s = sheet(1.36, .36, makeTex(1360, 360, (c, w, h) => { c.fillStyle = '#FFD23A'; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = 14; c.strokeRect(10, 10, w - 20, h - 20); txt(c, "MIKEY'S GIFT SHOP", w / 2, 112, 118, '#C9231E', w - 90); txt(c, 'MUG ₱99  ·  FREE RIBBON', w / 2, 252, 84, INK, w - 90); })); s.position.set(0, .55, .322); g.add(s);
  const pm = pouches(); for (let i = 0; i < 13; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, .5), pm[i % 3]), r = Math.floor(i / 5); m.position.set((i % 2 ? 1 : -1) * (.92 + hash(i) * .12), .1 + r * .13 + hash(i * 3) * .05, .1 + (i % 5) * .1 - .2); m.rotation.set(-1.0 + hash(i * 5) * .3, (hash(i * 7) - .5) * .6, (hash(i) - .5) * 1.2); m.castShadow = true; g.add(m); }
  return { root: g };
}
// ================================================================= Ma'am's cabinet: the whole supply chain
export function createCabinet() { // 1.5 wide, 2.2 high, .5 deep, front at z = +.25
  const g = new THREE.Group(), k = new Kit(), G = paint(0x3F6B5A, .5), D = paint(0x24443A, .7), ys = [.08, .5, .92, 1.34, 1.76], l = [];
  k.add(D, rbox(1.5, 2.2, .04, .006), 0, 1.1, -.23); for (const x of [-.73, .73]) k.add(G, rbox(.04, 2.2, .5, .006), x, 1.1, 0); for (const y of [.03, 2.18]) k.add(G, rbox(1.5, .05, .5, .006), 0, y, 0); for (const y of ys.slice(1)) k.add(G, rbox(1.42, .03, .46, .004), 0, y - .03, 0); k.add(D, rbox(1.46, .12, .46, .01), 0, 2.27, 0); k.build(g);
  ys.forEach((y, r) => { for (let i = 0; i < 9; i++) for (let d = 0; d < 2; d++) for (let q = 0; q < 2; q++) if (!(q && hash(r * 31 + i * 7 + d) < .12)) l.push([-.62 + i * .155 + (hash(i + r * 9) - .5) * .012, y - .01 + q * .147, .08 + d * -.15, 2.4 + (hash(i * 3 + r) - .5) * .5, 1.45]); }); g.add(mugs(l));
  [2021, 2022, 2023, 2024, 2025].forEach((yr, i) => { const s = sheet(.3, .085, makeTex(300, 85, (c, w, h) => { c.fillStyle = '#FFF3B8'; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8); txt(c, 'XMAS ' + yr, w / 2, h / 2 + 2, 42, INK, w - 24); })); s.position.set(0, ys[i] - .025, .262); g.add(s); });
  const doors = [-1, 1].map((s) => { const p = new THREE.Group(), q = new Kit(); q.add(G, rbox(.735, 2.12, .03, .006), -s * .3675, 1.1, 0); q.add(D, rbox(.56, 1.8, .012, .004), -s * .3675, 1.1, .018); q.add(metal(0xD9C27A, .3), rbox(.03, .2, .03, .008), -s * .67, 1.1, .04); q.build(p); p.position.set(s * .735, 0, .27); g.add(p); return p; });
  const lamp = new THREE.PointLight(0xFFD27A, 0, 4.5, 1.4); lamp.position.set(0, 1.5, .9); g.add(lamp);
  return { root: g, setOpen(u) { doors.forEach((d, i) => { d.rotation.y = (i ? 1 : -1) * u * 2.0; }); lamp.intensity = u * 5; } };
}
// ================================================================= wrapping rubbish
const bubbleMat = (rx, ry) => { const m = bubbleTex(); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(rx, ry); return std(0xFFFFFF, { map: m, transparent: true, opacity: .92, side: THREE.DoubleSide, roughness: .18, depthWrite: false }); };
export function createMess() {
  const g = new THREE.Group(), pm = pouches(), bm = bubbleMat(3, 2);
  for (let i = 0; i < 46; i++) { const b = i % 3 === 2, geo = new THREE.PlaneGeometry(b ? .62 : .36, b ? .42 : .44, 8, 8), p = geo.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, Math.sin(p.getX(j) * 13 + i) * .025 + Math.cos(p.getY(j) * 11 + i * 2) * .028 + .03); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, b ? bm : pm[i % 2 ? 0 : i % 4 ? 1 : 2]); m.position.set((hash(i) - .5) * 5.2, .035 + hash(i * 9) * .02, -4.0 + hash(i * 3) * 4.6); m.rotation.set(-Math.PI / 2, 0, hash(i * 5) * TAU); m.castShadow = !b; m.receiveShadow = true; g.add(m); }
  return { root: g };
}
export function createWrap() { // set(a, b, sag, t): a strip of bubble wrap hanging between two points
  const N = 30, geo = new THREE.PlaneGeometry(1, .34, N, 1), m = new THREE.Mesh(geo, bubbleMat(7, 1.6)); m.frustumCulled = false; m.renderOrder = 4;
  return { root: m, set(a, b, sag, t = 0, w = .34) { const p = geo.attributes.position; for (let i = 0; i <= N; i++) { const u = i / N, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag + Math.sin(u * 9 - t * 8) * .02, z = a[2] + (b[2] - a[2]) * u + Math.sin(u * 7 + t * 5) * .03; p.setXYZ(i, x, y + w / 2, z); p.setXYZ(i + N + 1, x, y - w / 2, z + .03); } p.needsUpdate = true; geo.computeVertexNormals(); } };
}
