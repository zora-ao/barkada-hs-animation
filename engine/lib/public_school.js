// A Philippine public high school, modelled on real ones: cream walls, yellow posts and beams, green jalousie windows and doors,
// bare cement floor, one long green board, armchairs with black steel frames, caged ceiling fans.
//   const room = createPublicRoom();      same API as createSchoolRoom: root, update(t), setMood(0..1, at), parts
//   const hall = createPublicHallway();   open-air corridor at x = 1200: root, update(t, doorAngle)
//   steelChair(kit, seed), greenDoor()    parts for other scenes
import * as THREE from '../node_modules/three/build/three.module.js';
import { createClassroom, ROOM } from './classroom_set.js';
import { Kit, std, wood, metal, paint, cloth, glow, rbox, cyl, ball, ring, lathe, tube, backpack, book, pottedPlant, skyDome, cloud, hash, fbm2D, makeTex, makeNormalTex } from './world_kit.js';
import { txt, sheet } from './group_world.js';

export const SCHOOL = { cream: '#F3CD86', yellow: 0xE3A93C, green: 0x2F8F4E, greenDark: 0x1F6B3A, white: 0xEFE8D6 };
const G = () => paint(SCHOOL.green, .6), GD = () => paint(SCHOOL.greenDark, .7), Y = () => paint(SCHOOL.yellow, .85), BLACK = () => paint(0x23222A, .5);
const OAK = [() => wood('#C9965C', '#7A4A22', 5), () => wood('#B8834A', '#6A3C1A', 14), () => wood('#D3A56C', '#85542A', 27)];
const BAGS = [[0x2E5F9E, 0x1E3F70], [0xB8433A, 0x7A2620], [0x3C3846, 0x24212C], [0x2E7F62, 0x1C5240], [0x8E4A86, 0x5C2C58], [0xC98A2E, 0x8A5A18]];
const BOOKS = [0x2E6FB4, 0xC8443A, 0x2E8F6A, 0xD9A02E, 0x6A4A8E, 0xB86A3A, 0x3A8E9E];

// bare cement: trowel marks, stains, hairline cracks, joints every few metres
const cement = (w, h, seed, rx = 1, ry = 1) => makeTex(w, h, (c) => {
  c.fillStyle = '#8F897C'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 170; i++) { const r = 40 + hash(seed + i) * 190, a = hash(seed + i * 3) * w, b = hash(seed + i * 5) * h, g = c.createRadialGradient(a, b, 0, a, b, r), k = i % 3 ? '70,62,54' : '222,214,196'; g.addColorStop(0, `rgba(${k},${.05 + hash(i) * .13})`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(a - r, b - r, r * 2, r * 2); }
  for (let i = 0; i < 260; i++) { c.strokeStyle = i % 2 ? 'rgba(240,234,220,.09)' : 'rgba(60,52,46,.08)'; c.lineWidth = 2 + hash(i) * 7; const a = hash(seed + i * 7) * w, b = hash(seed + i * 11) * h; c.beginPath(); c.arc(a, b, 50 + hash(i * 3) * 130, hash(i) * 6, hash(i) * 6 + 1.1); c.stroke(); }
  for (let i = 0; i < 9; i++) { let a = hash(seed + i * 13) * w, b = hash(seed + i * 17) * h, d = hash(i * 5) * 6.28; c.strokeStyle = 'rgba(48,40,38,.5)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(a, b); for (let n = 0; n < 9; n++) { d += (hash(seed + i * 9 + n) - .5) * 1.3; a += Math.cos(d) * 42; b += Math.sin(d) * 42; c.lineTo(a, b); } c.stroke(); }
  c.fillStyle = 'rgba(52,46,42,.55)'; for (const u of [.333, .666]) c.fillRect(w * u, 0, 4, h); for (const u of [.25, .5, .75]) c.fillRect(0, h * u, w, 4);
}, rx, ry);
const cementN = (rx, ry) => makeNormalTex(512, 512, (x, y) => fbm2D(x * .02, y * .02, 4) * .7 + fbm2D(x * .2, y * .2, 2) * .12, 1.5, rx, ry);
// painted wall: rain stains under the ceiling, scuffs at shoulder height, a few paint chips
const wallTex = (seed, base = SCHOOL.cream) => makeTex(2048, 1024, (c, w, h) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(120,70,20,.2)'); g.addColorStop(.3, 'rgba(120,70,20,0)'); g.addColorStop(1, 'rgba(90,60,40,.16)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? `rgba(120,76,34,${hash(seed + i) * .06})` : `rgba(255,252,236,${hash(seed + i) * .14})`; c.beginPath(); c.ellipse(hash(seed + i * 3) * w, hash(seed + i * 7) * h, 40 + hash(i) * 150, 20 + hash(i * 2) * 70, 0, 0, 7); c.fill(); }
  for (let i = 0; i < 12; i++) { const a = hash(seed + i * 13) * w, s = c.createLinearGradient(0, 0, 0, h * .36); s.addColorStop(0, 'rgba(110,74,40,.2)'); s.addColorStop(1, 'rgba(110,74,40,0)'); c.fillStyle = s; c.fillRect(a, 0, 6 + hash(i) * 22, h * .36); }
  for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(84,62,52,${.1 + hash(i) * .16})`; c.lineWidth = 2 + hash(i) * 3; const a = hash(seed + i * 5) * w, b = h * (.7 + hash(seed + i * 11) * .2); c.beginPath(); c.moveTo(a, b); c.lineTo(a + (hash(i * 7) - .5) * 90, b + (hash(i * 9) - .5) * 24); c.stroke(); }
  for (let i = 0; i < 7; i++) { const a = hash(seed + i * 23) * w, b = h * (.74 + hash(seed + i * 29) * .16), q = 10 + hash(i * 3) * 20; c.fillStyle = '#C9BFA9'; c.beginPath(); for (let n = 0; n <= 12; n++) { const t = n / 12 * 6.283, r = q * (.6 + hash(seed + i * 20 + n % 12) * .7); c[n ? 'lineTo' : 'moveTo'](a + Math.cos(t) * r * 1.6, b + Math.sin(t) * r); } c.fill(); }
});
const wallN = () => makeNormalTex(512, 256, (x, y) => fbm2D(x * .03, y * .03, 4) * .8 + fbm2D(x * .25, y * .25, 2) * .2, 1.7, 2, 1);

// ---------------------------------------------------------------- parts
export function steelChair(k, seed = 1) { // same size as the old wooden armchair, so seated poses still fit
  const j = (n) => hash(seed * 13 + n) - .5, W = OAK[seed % 3](), D = BLACK();
  for (const x of [-.19, .19]) { k.add(D, rbox(.026, .42, .026, .004), x, .21, -.18); k.add(D, rbox(.026, .88, .026, .004), x, .44, .18, -.05); k.add(D, rbox(.02, .02, .36, .004), x, .1, 0); k.add(D, rbox(.022, .03, .36, .004), x, .395, 0); }
  for (const z of [-.18, .18]) k.add(D, rbox(.38, .02, .02, .004), 0, .1, z);
  for (let i = 0; i < 5; i++) k.add(D, cyl(.005, .005, .36, 6), -.14 + i * .07, .24, 0, Math.PI / 2); for (const z of [-.17, .17]) k.add(D, cyl(.006, .006, .38, 6), 0, .24, z, 0, 0, Math.PI / 2); // wire book rack
  k.add(W, rbox(.43, .024, .205, .008), 0, .425, -.104, 0, j(1) * .01); k.add(W, rbox(.43, .024, .205, .008), 0, .425, .108, 0, j(2) * .01);
  k.add(W, rbox(.43, .2, .02, .008), 0, .775, .2, -.05); for (const x of [-.19, .19]) for (const y of [.71, .84]) k.add(metal(0xC9C4B8), ball(.007, 8), x, y, .186);
  k.add(D, rbox(.024, .3, .024, .004), .235, .56, -.16); k.add(D, rbox(.022, .024, .42, .004), .22, .69, -.02); k.add(W, rbox(.23, .022, .33, .03), .255, .708, -.2, 0, j(9) * .05); k.add(W, rbox(.1, .022, .26, .03), .215, .708, .06, 0, .12);
}
export function greenDoor() { // hinge at x = 0, leaf towards +x
  const g = new THREE.Group(), k = new Kit(); k.add(G(), rbox(.94, 2.1, .045, .008), .47, 1.05, 0);
  for (const s of [-1, 1]) for (const y of [.42, 1.05, 1.68]) for (const x of [.26, .68]) { k.add(GD(), rbox(.34, .52, .012, .006), x, y, s * .024); k.add(G(), rbox(.25, .43, .014, .006), x, y, s * .03); }
  for (const s of [-1, 1]) { k.add(metal(0xB9BEC6, .35), ball(.032, 14), .87, 1.02, s * .065); k.add(metal(0xB9BEC6, .35), cyl(.012, .012, .05, 10), .87, 1.02, s * .04, Math.PI / 2); } k.build(g); return g;
}
// closed jalousie window lying against a wall at x, facing dir (+1 / -1); light from outside glows between the glass blades
function jalousie(k, x, z, w, y0, y1, dir, bays = 2) {
  k.add(glow('#CFE3DC', .86), rbox(.02, y1 - y0, w, .002), x, (y0 + y1) / 2, z); const n = Math.round((y1 - y0) / .13), gl = paint(0x9DBFB8, .25);
  for (let i = 0; i < n; i++) k.add(gl, rbox(.012, .105, w, .003), x + dir * .03, y0 + (i + .5) * (y1 - y0) / n, z, 0, 0, dir * .42);
  for (const y of [y0, y1]) k.add(G(), rbox(.1, .07, w + .12, .01), x + dir * .03, y, z); for (let i = 0; i <= bays; i++) k.add(G(), rbox(.1, y1 - y0, .055, .01), x + dir * .03, (y0 + y1) / 2, z - w / 2 + i * w / bays);
}
function tubeLamp(k, x, y, z, along = 'z') { const d = along === 'z'; k.add(paint(0xE9E6DC, .5), rbox(d ? .2 : 1.3, .045, d ? 1.3 : .2, .01), x, y, z); for (const q of [-.05, .05]) k.add(glow('#FFFDF2', 1.1), cyl(.014, .014, 1.18, 10), x + (d ? q : 0), y - .035, z + (d ? 0 : q), d ? Math.PI / 2 : 0, 0, d ? 0 : Math.PI / 2); }

// ================================================================= the classroom
export function createPublicRoom() {
  const room = createClassroom({ cinematic: true }), root = room.root, { X, FRONT, BACK, H } = ROOM, depth = BACK - FRONT, midZ = (BACK + FRONT) / 2, k = new Kit();
  const is = (o, w, h) => o.geometry && o.geometry.parameters && o.geometry.parameters.width === w && o.geometry.parameters.height === h;
  // out: plain furniture, curtains and rods, party flags (they belong to the fiesta), old posters and lamps
  [...root.children].filter((o) => o.userData.replace || is(o, .34, 1.7) || is(o, .03, .03) || is(o, .32, .008) || is(o, .8, .56) || is(o, .14, .05) || is(o, .05, .04) || (o.geometry && o.geometry.type === 'BufferGeometry' && !o.isPoints)).forEach((o) => root.remove(o));
  const hex = { e3d2a6: 0xF3CD86, '5e9c84': 0xF3CD86, '6b4326': SCHOOL.green, '3c6f5d': SCHOOL.greenDark }, seen = new Set();
  root.traverse((o) => { const m = o.material; if (m && m.color && !seen.has(m)) { seen.add(m); const h = hex[m.color.getHexString()]; if (h) m.color.set(h); } });
  room.parts.floor.material = std(0xFFFFFF, { map: cement(2048, 2048, 3), normalMap: cementN(1, 1), normalScale: new THREE.Vector2(.4, .4), roughness: .5 });
  const nm = wallN(); room.parts.walls.forEach((m, i) => { m.material = std(0xFFFFFF, { map: wallTex(i * 40 + 3), normalMap: nm, normalScale: new THREE.Vector2(.35, .35), roughness: .92 }); });
  const ply = makeTex(1024, 1024, (c, w, h) => { c.fillStyle = '#E9E2D0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(150,110,60,${hash(i) * .1})`; c.beginPath(); c.ellipse(hash(i * 3) * w, hash(i * 5) * h, 30 + hash(i) * 80, 20 + hash(i * 2) * 60, 0, 0, 7); c.fill(); } c.fillStyle = 'rgba(96,80,60,.6)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 256, 0, 5, h); c.fillRect(0, i * 256, w, 5); } }, 1.5, 2);
  room.parts.ceil.material = std(0xFFFFFF, { map: ply, roughness: .95 });

  // concrete frame painted yellow: posts, beams across the ceiling and a band around the top of the walls; green skirting
  for (const z of [-.55, 2.35]) k.add(Y(), rbox(X * 2, .3, .26, .015), 0, H - .15, z); for (const x of [-X + .09, X - .09]) k.add(Y(), rbox(.22, H, .22, .015), x, H / 2, BACK - .06);
  for (const z of [-2.85, -.55, 2.35]) k.add(Y(), rbox(.2, H, .28, .015), -X + .06, H / 2, z); k.add(Y(), rbox(.1, .26, depth, .01), -X + .03, H - .13, midZ); k.add(Y(), rbox(X * 2, .26, .06, .01), 0, H - .13, BACK - .02); k.add(Y(), rbox(X * 2, .5, .04, .01), 0, H - .25, FRONT - .006);
  for (const x of [-X + .09, X - .09]) k.add(Y(), rbox(.2, H, .12, .015), x, H / 2, FRONT + .03); for (const z of [-2.15, .35, 2.75]) k.add(Y(), rbox(.1, H, .3, .015), X - .02, H / 2, z);
  k.add(GD(), rbox(X * 2, .14, .03, .006), 0, .07, FRONT + .015); k.add(GD(), rbox(X * 2, .14, .03, .006), 0, .07, BACK - .015); for (const x of [-X + .015, X - .015]) k.add(GD(), rbox(.03, .14, depth, .006), x, .07, midZ);
  // steel grilles outside the windows (they also draw bars of shadow on the floor), and the corridor windows
  for (const z of [-3.4, -.9, 1.6]) { for (let i = 0; i < 9; i++) k.add(GD(), cyl(.011, .011, 1.5, 6), X + .17, 1.8, z - .76 + i * .19); for (const y of [1.3, 1.8, 2.3]) k.add(GD(), rbox(.016, .016, 1.6, .003), X + .17, y, z); }
  jalousie(k, -X + .01, -1.72, 1.5, 1.2, 2.45, 1, 2); jalousie(k, -X + .01, .9, 2.1, 1.2, 2.45, 1, 3);

  // armchairs with bags and books: every seat belongs to somebody
  ROOM.ROWS.forEach((z, r) => ROOM.COLS.forEach((x, c) => { const n = r * 5 + c, b = BAGS[(n * 5 + 2) % 6]; k.at(x, 0, z, (hash(n) - .5) * .14, () => steelChair(k, n));
    if (hash(n * 7) < .55) backpack(k, cloth(b[0]), cloth(b[1]), x - .37, 0, z + .06, (hash(n) - .5) * 1.2, .92);
    if (hash(n * 11) < .6) { book(k, BOOKS[(n * 3) % 7], x + .25, .737, z - .18, hash(n * 3) * .7 - .35); if (n % 3 === 0) book(k, BOOKS[(n + 4) % 7], x + .245, .765, z - .17, hash(n) * .9 - .5, .13, .022, .18); }
    if (hash(n * 5) < .45) book(k, BOOKS[(n + 1) % 7], x, .262, z, .2, .2, .03, .15); }));
  for (let i = 0; i < 8; i++) k.add(paint(0xEDE6D4, .95), new THREE.IcosahedronGeometry(.032 + hash(i) * .018, 1), (hash(i * 3) - .5) * 5.8, .03, -3.2 + hash(i * 5) * 6.4, i, i * 2, 0, [1, .8, 1.1]);

  // teacher's table: orange varnish, closed front, red chair behind it
  k.at(-1.95, 0, -4.15, -.2, () => { const T = wood('#B4552A', '#5E200E', 41), T2 = wood('#8E3A1C', '#43140A', 44); k.add(T, rbox(1.35, .045, .66, .012), 0, .76, 0); for (const x of [-.62, .62]) k.add(T2, rbox(.04, .74, .58, .008), x, .37, 0); k.add(T, rbox(1.22, .5, .022, .006), 0, .49, .24); k.add(T2, rbox(1.22, .04, .03, .006), 0, .22, .245);
    for (let i = 0; i < 5; i++) book(k, BOOKS[i], -.42, .805 + i * .034, -.06, (hash(i) - .5) * .4, .24, .032, .31); for (let i = 0; i < 9; i++) k.add(paint(0xF3EDDC, .95), rbox(.21, .003, .29, .001), .02, .788 + i * .0034, .04, 0, (hash(i * 3) - .5) * .2);
    k.add(paint(0xE6E0D2), lathe([[0, 0], [.04, 0], [.045, .1], [.038, .1], [.034, .012], [0, .012]]), .2, .785, .16); k.add(paint(0xE6E0D2), ring(.026, .007, 14), .255, .835, .16);
    k.add(paint(0x2E6FB4), lathe([[0, 0], [.035, 0], [.035, .11], [.03, .11], [.03, .01], [0, .01]]), .46, .785, .1); for (let i = 0; i < 5; i++) k.add(paint([0xD8382F, 0x2E6FB4, 0x23222A, 0xF2B930, 0x2F8F4E][i]), cyl(.004, .004, .17, 6), .46 + (hash(i) - .5) * .03, .88, .1 + (hash(i * 3) - .5) * .03, (hash(i * 5) - .5) * .4, 0, (hash(i * 7) - .5) * .4);
    const R = paint(0xB5261E, .5); k.at(.05, 0, -.62, 0, () => { for (const x of [-.2, .2]) for (const z of [-.19, .19]) k.add(R, rbox(.035, .44, .035, .006), x, .22, z); k.add(R, rbox(.46, .03, .44, .012), 0, .45, 0); for (const x of [-.2, .2]) k.add(R, rbox(.035, .5, .035, .006), x, .68, -.2); for (const y of [.62, .76, .9]) k.add(R, rbox(.42, .08, .02, .006), 0, y, -.2); }); });
  for (let i = 0; i < 5; i++) k.add(paint([0xF4EFE4, 0xF2D98A, 0xE9A79E][i % 3], .95), cyl(.009, .009, .07, 8), -1.5 + i * .11, .962, FRONT + .11 + hash(i) * .04, 0, hash(i), Math.PI / 2); k.add(cloth(0x3A4A7A), rbox(.16, .035, .05, .01), .9, .965, FRONT + .12);

  // back of the room: mini library, trash bins, water container, two plants in paint cans
  k.at(1.05, 0, BACK - .24, Math.PI, () => { const C = OAK[1](); for (const x of [-.6, .6]) k.add(C, rbox(.03, 1.04, .34, .006), x, .52, 0); for (const y of [.03, .37, .7, 1.04]) k.add(C, rbox(1.22, .028, .36, .006), 0, y, 0);
    for (let i = 0; i < 48; i++) { const h = .2 + hash(i) * .08, w = .03 + hash(i * 3) * .03; book(k, BOOKS[i % 7], -.54 + Math.floor(i / 3) * .07, [.05, .39, .72][i % 3] + h / 2, .02, 0, w, h, .22); }
    k.add(std(0x8FC7E6, { roughness: .25 }), lathe([[0, 0], [.13, 0], [.14, .05], [.135, .28], [.05, .34], [.05, .38], [0, .38]]), .36, 1.055, 0); k.add(paint(0xD8382F), cyl(.03, .03, .03, 12), .36, 1.45, 0); });
  [0x2F8F4E, 0x2E6FB4, 0xE0B02E].forEach((c, i) => k.at(-2.3 + i * .36, 0, BACK - .26, 0, () => { k.add(paint(c), lathe([[0, 0], [.11, 0], [.145, .36], [.155, .36], [.155, .39], [.13, .39], [.1, .02], [0, .02]])); k.add(paint(0xF3EDDC), rbox(.13, .08, .006, .003), 0, .22, -.135); }));
  for (const [x, z, s, q] of [[-2.95, 3.4, 1.3, 4], [2.95, -4.75, 1.4, 12]]) pottedPlant(k, x, z, s, q, 0xD9D2C0);

  // caged "orbit" ceiling fans: the cage hangs tilted, the blades spin inside it
  room.parts.fans.forEach((f, i) => {
    while (f.children.length) f.remove(f.children[0]); const holder = new THREE.Group(), c = new Kit(), m = metal(0x7C8288, .5), z = [-1.75, 1.15][i];
    for (const [r, y] of [[.07, -.15], [.15, -.14], [.23, -.1], [.29, -.03], [.3, .02], [.2, .09]]) c.add(m, ring(r, .0045, 36), 0, y, 0, Math.PI / 2);
    for (let n = 0; n < 20; n++) { const a = n / 20 * 6.283, p = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r]; c.add(m, tube([p(.05, -.155), p(.15, -.14), p(.25, -.085), p(.3, 0), p(.24, .07), p(.1, .11)], .0028, 12)); }
    c.add(m, lathe([[0, .02], [.07, .03], [.08, .13], [.03, .17], [0, .17]]), 0, 0, 0); c.add(metal(0x4A4E54, .5), cyl(.05, .05, .02, 18), 0, -.16, 0); c.build(holder);
    const q = new Kit(); for (let n = 0; n < 3; n++) q.at(0, -.03, 0, n * 2.094, () => q.add(paint(0x8A9AA4, .5), rbox(.22, .008, .13, .004), .14, 0, 0, .35)); q.build(f);
    f.position.set(0, 0, 0); holder.add(f); holder.position.set(0, H - .42, z); holder.rotation.set(.38, 0, .12); root.add(holder); k.add(m, cyl(.013, .013, .28, 8), 0, H - .14, z); k.add(m, cyl(.06, .06, .05, 16), 0, H - .02, z);
  });
  for (const x of [-1.75, 1.75]) for (const z of [-3.2, .9, 3.2]) tubeLamp(k, x, H - .05, z, 'x');
  k.build(root);
  const poster = sheet(.8, .56, makeTex(480, 336, (c, w, h) => { c.fillStyle = '#B3261E'; c.fillRect(0, 0, w, h); c.strokeStyle = '#FFF'; c.lineWidth = 10; c.strokeRect(16, 16, w - 32, h - 32); txt(c, 'SILENCE', w / 2, h * .4, 62, '#FFF', w - 60); txt(c, "Ma'am is watching", w / 2, h * .68, 34, '#FFF3B8', w - 60); })); poster.rotation.y = Math.PI / 2; poster.position.set(-X + .03, 1.9, 3.1); root.add(poster);

  // clear tropical daylight instead of golden hour
  root.traverse((o) => { if (o.isDirectionalLight && o.castShadow) o.color.set(0xFFE3B4); if (o.isHemisphereLight) { o.color.set(0xFFF6E8); o.groundColor.set(0xC09A6A); } if (o.isPointLight) o.color.set(0xFFF0D8); });
  return room;
}

// ================================================================= the corridor: classrooms on the left, open air on the right
export function createPublicHallway() {
  const root = new THREE.Group(), k = new Kit(); root.position.x = 1200; const L = 24, Z0 = 4, midZ = Z0 - L / 2, END = Z0 - L, X = 1.45, H = 3.0, STEP = 2.6, posts = [...Array(9)].map((_, i) => 2.7 - i * STEP);
  skyDome(root, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h * .52); g.addColorStop(0, '#4F9ADB'); g.addColorStop(.7, '#CFE9F5'); g.addColorStop(1, '#FFF1CF'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) cloud(c, hash(i * 3) * w, h * (.26 + hash(i * 7) * .16), .24 + hash(i) * .4, i * 50 + 9, '255,255,250', '190,210,226');
    for (let i = 0; i < 420; i++) { const v = hash(i * 9); c.fillStyle = ['#2F6B36', '#4C8F3E', '#23552C', '#76AD4A'][i % 4]; c.beginPath(); c.arc(hash(i * 3) * w, h * (.46 + v * .1), 12 + hash(i * 7) * 30, 0, 7); c.fill(); } c.fillStyle = '#B9A06C'; c.fillRect(0, h * .57, w, h * .45); });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(X * 2 + .5, L), std(0xFFFFFF, { roughness: .36, map: cement(1024, 2048, 31, 1, 3), normalMap: cementN(1, 5), normalScale: new THREE.Vector2(.35, .35) })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, midZ); floor.receiveShadow = true; root.add(floor);
  const wt = wallTex(77); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(.3, .32); const wall = std(0xFFFFFF, { map: wt, roughness: .9 });
  // left wall, with a real opening for the first door (z -1.48 to -.52); green band along the floor
  const seg = (a, b, y0 = 0) => { const z = (a + b) / 2, d = Math.abs(b - a); k.add(wall, rbox(.14, H - y0, d, .004), -X - .07, (H + y0) / 2, z); if (!y0) k.add(G(), rbox(.03, .24, d, .004), -X + .008, .12, z); }; seg(Z0, -.52); seg(-1.48, END); seg(-.52, -1.48, 2.14);
  const frameAt = (z) => { for (const d of [-.52, .52]) k.add(GD(), rbox(.2, 2.2, .08, .01), -X - .04, 1.1, z + d); k.add(GD(), rbox(.2, .09, 1.12, .01), -X - .04, 2.19, z); }; frameAt(-1);
  for (const z of [-6.2, -11.4, -16.6]) { frameAt(z); const d = greenDoor(); d.rotation.y = Math.PI / 2; d.position.set(-X + .02, 0, z + .47); root.add(d); }
  for (const z of [1.6, -3.6, -8.8, -14]) jalousie(k, -X + .005, z, 2.2, 1.15, 2.3, 1, 3);
  // posts on the open side, pilasters between the rooms, beams overhead, lamps between the beams
  for (const z of posts) { k.add(Y(), rbox(.36, H, .34, .012), X + .1, H / 2, z); k.add(G(), rbox(.39, .24, .37, .01), X + .1, .12, z); k.add(Y(), rbox(X * 2 + .5, .34, .28, .012), 0, H - .17, z); }
  for (const z of [-2.3, -5.0, -7.55, -10.2, -12.75, -15.4, -18]) { k.add(Y(), rbox(.16, H, .26, .012), -X + .01, H / 2, z); k.add(G(), rbox(.19, .24, .29, .01), -X + .01, .12, z); }
  for (let i = 0; i < 8; i++) tubeLamp(k, 0, H - .05, posts[i] - STEP / 2);
  k.add(paint(SCHOOL.white, .95), rbox(X * 2 + .8, .08, L, .01), 0, H + .04, midZ);
  // low wall with a green pipe rail
  k.add(Y(), rbox(.16, .72, L, .01), X + .1, .36, midZ); k.add(G(), rbox(.18, .24, L, .008), X + .1, .12, midZ); k.add(paint(SCHOOL.white, .8), rbox(.24, .05, L, .012), X + .1, .74, midZ); k.add(G(), cyl(.028, .028, L, 12), X + .1, 1.0, midZ, Math.PI / 2); for (let i = 0; i < 18; i++) k.add(G(), cyl(.018, .018, .26, 8), X + .1, .87, 3.4 - i * 1.3);
  // life: a bin, a bench with somebody's bag, plants in old paint cans
  k.add(BLACK(), lathe([[0, 0], [.14, 0], [.18, .5], [.19, .5], [.19, .54], [.16, .54], [.13, .02], [0, .02]]), 1.14, 0, -4.7);
  for (const [x, z, s, q] of [[1.14, -2.1, 1.1, 4], [1.14, -7.3, 1.15, 12], [1.14, -9.9, 1.05, 16], [-1.2, -10.65, 1, 22]]) pottedPlant(k, x, z, s, q, [0xD9D2C0, 0x2E6FB4, 0xC8443A][q % 3]);
  k.at(-1.15, 0, -8.8, Math.PI / 2, () => { const W = OAK[0](); for (const q of [-.7, .7]) k.add(BLACK(), rbox(.04, .42, .32, .006), q, .21, 0); for (let i = 0; i < 3; i++) k.add(W, rbox(1.8, .03, .11, .008), 0, .44, -.12 + i * .12); }); backpack(k, cloth(0xB8433A), cloth(0x7A2620), -1.14, .46, -8.45, 1.3, .9);
  // far end: low wall, then trees
  k.add(Y(), rbox(X * 2 + .6, .9, .14, .01), 0, .45, END + .4); k.add(G(), rbox(X * 2 + .6, .24, .18, .008), 0, .12, END + .4); k.add(Y(), rbox(X * 2 + .6, .5, .2, .01), 0, H - .25, END + .4);
  k.build(root);
  const trees = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ toneMapped: false, map: makeTex(900, 500, (c, w, h) => { c.fillStyle = '#DDF0E2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 520; i++) { const v = i / 520; c.fillStyle = `rgb(${50 + v * 80 + hash(i) * 30},${92 + v * 88 + hash(i * 3) * 30},${46 + v * 34})`; c.beginPath(); c.ellipse(hash(i * 5) * w, h * (.12 + hash(i * 7) * .9), 8 + hash(i) * 22, 6 + hash(i * 2) * 14, hash(i) * 3, 0, 7); c.fill(); } }) })); trees.position.set(0, 2, END - 1.5); root.add(trees);
  const board = (w, h, y, z, map, ry = Math.PI / 2, x = -X + .03) => { const m = sheet(w, h, map); m.position.set(x, y, z); m.rotation.y = ry; root.add(m); };
  board(.5, .36, 1.8, -5.4, makeTex(540, 372, (c, w, h) => { c.fillStyle = '#B3261E'; c.fillRect(0, 0, w, h); c.strokeStyle = '#FFF'; c.lineWidth = 12; c.strokeRect(18, 18, w - 36, h - 36); txt(c, 'BAWAL', w / 2, h * .36, 96, '#FFF', w - 80); txt(c, 'MAINGAY', w / 2, h * .68, 84, '#FFF3B8', w - 80); }));
  board(.66, .22, 2.42, -1, makeTex(660, 220, (c, w, h) => { c.fillStyle = '#FFFDF4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1F6B3A'; c.lineWidth = 14; c.strokeRect(10, 10, w - 20, h - 20); txt(c, 'GRADE 9', w / 2, 70, 56, '#1F6B3A', w - 60); txt(c, 'SAMPAGUITA', w / 2, 148, 76, '#1F6B3A', w - 60); }), 0, -X + .36);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.3), new THREE.MeshBasicMaterial({ toneMapped: false, map: makeTex(160, 230, (c, w, h) => { const g = c.createRadialGradient(80, 110, 6, 80, 110, 150); g.addColorStop(0, '#F3C070'); g.addColorStop(1, '#6A3A40'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) })); inside.rotation.y = Math.PI / 2; inside.position.set(-X - .75, 1.1, -1); root.add(inside);
  const leaf = greenDoor(); leaf.position.set(-X + .02, 0, -1.48); root.add(leaf);
  // one lonely paper ball, the Filipino tumbleweed
  const paper = new THREE.Mesh(new THREE.IcosahedronGeometry(.13, 1), std(0xF6EFDD, { flatShading: true, roughness: .95 })); { const p = paper.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const h = hash(Math.round(p.getX(i) * 900) + Math.round(p.getY(i) * 700) * 3 + Math.round(p.getZ(i) * 800) * 7), s = .78 + h * .4; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } paper.geometry.computeVertexNormals(); } paper.castShadow = true; root.add(paper);
  const sun = new THREE.DirectionalLight(0xFFD894, 8.5); sun.position.set(8, 7.6, -1.2); sun.target.position.set(0, 0, -5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0008; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 8, bottom: -8, near: 1, far: 26 }); root.add(sun, sun.target, new THREE.HemisphereLight(0xE6ECF6, 0xC09A66, 1.25));
  return { root, X: 1200, paper, update(t, door = 0) { leaf.rotation.y = -Math.PI / 2 + door; const r = t * 1.1; paper.position.set(1.15 - r * .62, .11 + Math.abs(Math.sin(r * 3.2)) * .13, -5.6 + r * .55); paper.rotation.set(r * 5, r * 2, r * 4); } };
}
