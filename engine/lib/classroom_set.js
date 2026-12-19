// A Filipino public high school classroom: red waxed floor, wooden armchairs, jalousie windows,
// green board, cleaners list, walis tambo in the corner, ceiling and wall fans.
//
//   const room = createClassroom(); scene.add(room.root); room.update(time); room.setMood(0..1)
//
// Students face -z (the board). Windows are on +x. In shots of the class the camera looks towards +z,
// so +x is screen LEFT. Walls only render from inside, so the camera may stand outside the room.
import * as THREE from '../node_modules/three/build/three.module.js';
import { hash, makeTex } from './realistic_env.js';

export const ROOM = { X: 3.4, FRONT: -5.2, BACK: 3.9, H: 3.2, SEAT_H: 0.43, COLS: [1.9, 0.95, 0, -0.95, -1.9], ROWS: [-1.6, -0.35, 0.9, 2.15] };
// Where a seated character stands: just in front of the seat edge, so the legs hang in front of the chair.
export const seatPos = (col, row) => [ROOM.COLS[col], 0, ROOM.ROWS[row] - 0.24];

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .78, metalness: 0, ...o });
function box(w, h, d, mat, x = 0, y = 0, z = 0, cast = true) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; }
function plane(w, h, map, x, y, z, ry = 0, o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(0xFFFFFF, { map, ...o })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; return m; }

// Simplified map of the Philippines in a 100 x 170 box (also used for Carlo's torn paper gag).
export const PH_ISLANDS = [
  [[38, 4], [54, 6], [57, 22], [52, 36], [58, 50], [70, 56], [84, 68], [80, 74], [64, 64], [50, 62], [42, 58], [38, 46], [30, 36], [36, 22]], // Luzon + Bicol
  [[40, 68], [50, 70], [50, 78], [44, 80]], [[14, 100], [22, 92], [24, 96], [8, 120], [2, 124]], // Mindoro, Palawan
  [[86, 80], [96, 82], [94, 98], [88, 92]], [[52, 90], [64, 92], [58, 102], [50, 100]], [[66, 94], [72, 96], [66, 114], [60, 110]], [[76, 98], [82, 100], [74, 114], [72, 110]], // Samar/Leyte, Panay, Negros, Cebu
  [[52, 134], [64, 126], [78, 124], [88, 116], [96, 128], [98, 146], [88, 160], [76, 152], [66, 142], [56, 150], [48, 146]] // Mindanao
];

function woodTex(base, dark, seed, w = 256, h = 256) {
  return makeTex(w, h, (c) => { c.fillStyle = base; c.fillRect(0, 0, w, h); c.strokeStyle = dark; for (let i = 0; i < 34; i++) { c.globalAlpha = .1 + hash(seed + i) * .25; c.lineWidth = 1 + hash(seed + i * 3) * 3; const y = hash(seed + i * 7) * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + 10 * (hash(i + seed) - .5), w * .6, y + 14 * (hash(i * 2 + seed) - .5), w, y); c.stroke(); } c.globalAlpha = 1; });
}

function armchair(wood, dark, seed) {
  const g = new THREE.Group();
  for (const [x, z] of [[-.19, -.18], [.19, -.18], [-.19, .18], [.19, .18]]) g.add(box(.036, z > 0 ? .86 : .42, .036, dark, x, z > 0 ? .43 : .21, z));
  g.add(box(.44, .035, .42, wood, 0, .415, 0), box(.40, .09, .022, wood, 0, .80, .19), box(.40, .09, .022, wood, 0, .65, .19), box(.40, .026, .03, dark, 0, .14, -.18));
  g.add(box(.036, .3, .036, dark, .235, .56, -.16)); // post and writing arm (the student's right is +x)
  const arm = box(.2, .026, .5, wood, .245, .705, -.14); g.add(arm);
  g.rotation.y = (hash(seed) - .5) * .12; return g;
}

const text = (c, s, x, y, font, color, align = 'center') => { c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); };

// { cinematic: true }: low golden sun against cool shade, thick light shafts, dust, textured surfaces, real school clutter.
export function createClassroom(opts = {}) {
  const cine = !!opts.cinematic, sunMax = cine ? 8.5 : 4.2, hemiMax = cine ? 1.45 : 1.5, fillMax = cine ? 7.5 : 9, shaftMax = cine ? .3 : .13;
  const root = new THREE.Group(), { X, FRONT, BACK, H } = ROOM, depth = BACK - FRONT, midZ = (BACK + FRONT) / 2;

  // ---------------- shell
  const floorTex = makeTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#8E2A20'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(${i % 2 ? '255,120,80' : '40,0,0'},${.04 + hash(i) * .08})`; c.fillRect(i * 64, 0, 64, h); c.fillStyle = 'rgba(40,6,4,.55)'; c.fillRect(i * 64, 0, 3, h); c.fillRect(i * 64, hash(i * 5) * h, 64, 3); }
    for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(255,190,150,${hash(i) * .1})`; c.lineWidth = 5 + hash(i * 2) * 14; c.beginPath(); c.arc(hash(i * 3) * w, hash(i * 4) * h, 40 + hash(i * 6) * 60, 0, 4); c.stroke(); } // coconut husk polish swirls
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, depth), std(0xFFFFFF, { map: floorTex, roughness: .34 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, midZ); floor.receiveShadow = true; root.add(floor);
  const wallTex = (seed) => makeTex(1024, 512, (c, w, h) => {
    c.fillStyle = '#E3D2A6'; c.fillRect(0, 0, w, h); c.fillStyle = '#5E9C84'; c.fillRect(0, h * .62, w, h * .38); c.fillStyle = '#3C6F5D'; c.fillRect(0, h * .61, w, 9);
    for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(90,60,30,${hash(seed + i) * .06})`; c.beginPath(); c.ellipse(hash(seed + i * 3) * w, hash(seed + i * 7) * h, 30 + hash(i) * 70, 14 + hash(i * 2) * 40, 0, 0, 7); c.fill(); }
    c.fillStyle = '#4A2A1A'; c.fillRect(0, h - 22, w, 22);
  });
  const walls = [plane(X * 2, H, wallTex(1), 0, H / 2, FRONT), plane(X * 2, H, wallTex(2), 0, H / 2, BACK, Math.PI), plane(depth, H, wallTex(3), -X, H / 2, midZ, Math.PI / 2)]; root.add(...walls);
  const ceilTex = makeTex(512, 512, (c, w, h) => { c.fillStyle = '#CDBE98'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8C7650'; c.lineWidth = 7; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, h); c.moveTo(0, i * 128); c.lineTo(w, i * 128); c.stroke(); } }, 2, 3);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, depth), std(0xFFFFFF, { map: ceilTex })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, midZ); root.add(ceil);

  // ---------------- window wall (+x): built in pieces so the sun really comes through the jalousies
  const cream = std(0xE3D2A6), green = std(0x5E9C84), frame = std(0x6B4326), glass = std(0xBFE3DC, { transparent: true, opacity: .55, roughness: .2 });
  const wins = [-3.4, -.9, 1.6], wW = 1.7, y0 = 1.05, y1 = 2.55;
  root.add(box(.12, y0, depth, green, X + .06, y0 / 2, midZ), box(.12, H - y1, depth, cream, X + .06, (H + y1) / 2, midZ));
  let zPrev = FRONT;
  for (const z of [...wins, 99]) { const a = zPrev, b = z === 99 ? BACK : z - wW / 2; root.add(box(.12, y1 - y0, b - a, cream, X + .06, (y0 + y1) / 2, (a + b) / 2)); zPrev = z + wW / 2; }
  for (const z of wins) {
    root.add(box(.16, .07, wW + .1, frame, X, y0, z), box(.16, .07, wW + .1, frame, X, y1, z), box(.12, y1 - y0, .06, frame, X, (y0 + y1) / 2, z));
    for (let i = 0; i < 9; i++) { const s = box(.15, .012, wW, glass, X, y0 + .12 + i * .16, z); s.rotation.z = .55; root.add(s); }
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.25), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, opacity: .13, map: makeTex(256, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,214,140,0)'); g.addColorStop(1, 'rgba(255,214,140,1)'); c.fillStyle = g; c.fillRect(0, 0, w, h); const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(.3, 'rgba(0,0,0,0)'); v.addColorStop(.7, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = v; c.fillRect(0, 0, w, h); }) }));
    shaft.position.set(X - 1.75, 1.0, z + .35); shaft.rotation.z = .62; shaft.userData.shaft = true; root.add(shaft);
  }
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(22, 8), new THREE.MeshBasicMaterial({ toneMapped: false, map: makeTex(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#79C3EE'); g.addColorStop(.75, '#FDE9BE'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) { c.fillStyle = ['#4E9A4B', '#3C8246', '#6BB050'][i % 3]; c.beginPath(); c.arc(hash(i) * w, h * (.62 + hash(i * 2) * .16), 26 + hash(i * 5) * 38, 0, 7); c.fill(); } c.fillStyle = '#D8BE8A'; c.fillRect(0, h * .86, w, h * .14);
  }) })); outside.rotation.y = -Math.PI / 2; outside.position.set(X + 4, 1.9, midZ); root.add(outside);

  // ---------------- front wall: board, flag, clock, teacher's table
  const boardTex = makeTex(1400, 560, (c, w, h) => {
    c.fillStyle = '#24533F'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(225,240,230,${.02 + hash(i) * .05})`; c.lineWidth = 30 + hash(i * 2) * 50; c.beginPath(); c.moveTo(hash(i * 3) * w, hash(i * 4) * h); c.quadraticCurveTo(hash(i * 5) * w, hash(i * 6) * h, hash(i * 7) * w, hash(i * 8) * h); c.stroke(); }
    const f = (s) => `${s}px "Comic Sans MS", "Segoe Print", cursive`;
    text(c, 'Barkada High School', 40, 52, f(40), '#EAF3EC', 'left'); text(c, 'Grade 9 - Sampaguita', 40, 104, f(34), '#EAF3EC', 'left');
    text(c, 'SURPRISE QUIZ', w / 2, 236, 'bold ' + f(104), '#FFF3B8'); c.strokeStyle = '#FFF3B8'; c.lineWidth = 7; c.beginPath(); c.moveTo(w * .23, 304); c.quadraticCurveTo(w / 2, 324, w * .77, 300); c.stroke();
    text(c, '1.', 200, 390, f(54), '#EAF3EC'); text(c, '2.', 200, 466, f(54), '#EAF3EC'); text(c, 'No erasures!', w * .74, 432, f(58), '#FFB3A7');
    c.strokeStyle = '#EAF3EC'; c.lineWidth = 3; c.strokeRect(w - 330, 24, 300, 128); text(c, 'NOISY:', w - 180, 50, f(30), '#EAF3EC'); text(c, 'Mikey  Mikey', w - 180, 88, f(30), '#EAF3EC'); text(c, 'Mikey  (x3)', w - 180, 126, f(30), '#EAF3EC');
  });
  root.add(plane(4.2, 1.68, boardTex, 0, 1.78, FRONT + .05, 0, { roughness: .95 }), box(4.4, .08, .08, frame, 0, 2.66, FRONT + .05), box(4.4, .05, .16, frame, 0, .92, FRONT + .09), box(.08, 1.8, .08, frame, -2.16, 1.78, FRONT + .05), box(.08, 1.8, .08, frame, 2.16, 1.78, FRONT + .05));
  for (let i = 0; i < 4; i++) root.add(box(.07, .022, .022, std([0xFFFFFF, 0xFFE28A, 0xFFFFFF, 0xFFB3A7][i]), -.6 + i * .16, .96, FRONT + .12));
  const flagTex = makeTex(300, 160, (c, w, h) => { c.fillStyle = '#1F49A8'; c.fillRect(0, 0, w, h / 2); c.fillStyle = '#C9252F'; c.fillRect(0, h / 2, w, h / 2); c.fillStyle = '#FFF'; c.beginPath(); c.moveTo(0, 0); c.lineTo(138, h / 2); c.lineTo(0, h); c.fill(); c.fillStyle = '#F8C921'; c.beginPath(); c.arc(46, h / 2, 17, 0, 7); c.fill(); c.strokeStyle = '#F8C921'; c.lineWidth = 5; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(46 + Math.cos(a) * 21, h / 2 + Math.sin(a) * 21); c.lineTo(46 + Math.cos(a) * 31, h / 2 + Math.sin(a) * 31); c.stroke(); } for (const [x, y] of [[12, 18], [12, h - 18], [118, h / 2]]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } });
  root.add(box(.66, .39, .03, frame, 0, 2.93, FRONT + .02), plane(.6, .32, flagTex, 0, 2.93, FRONT + .045));
  const clock = plane(.4, .4, makeTex(256, 256, (c) => { c.fillStyle = '#B3261E'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.fillStyle = '#FFF9EC'; c.beginPath(); c.arc(128, 128, 106, 0, 7); c.fill(); for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; text(c, String(i), 128 + Math.sin(a) * 82, 128 - Math.cos(a) * 82, 'bold 28px Arial', '#222'); } c.strokeStyle = '#222'; c.lineCap = 'round'; c.lineWidth = 10; c.beginPath(); c.moveTo(128, 128); c.lineTo(84, 104); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 58); c.stroke(); }), 2.75, 2.6, FRONT + .04, 0, { transparent: true }); root.add(clock);
  const wood = std(0xFFFFFF, { map: woodTex('#B9793F', '#5C3115', 3), roughness: .6 }), dark = std(0x6B3E1F, { roughness: .7 });
  const desk = new THREE.Group(); desk.add(box(1.25, .05, .6, wood, 0, .76, 0), box(1.15, .5, .03, wood, 0, .49, .26)); for (const x of [-.56, .56]) for (const z of [-.24, .24]) desk.add(box(.06, .74, .06, dark, x, .37, z));
  desk.add(box(.26, .05, .34, std(0x1F5FA8), -.34, .81, .02), box(.24, .04, .32, std(0xC8342B), -.33, .855, .02), box(.23, .035, .3, std(0xF2B632), -.35, .892, .02));
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(.05, .035, .16, 14), std(0x3FA7A0)); vase.position.set(.42, .865, .04); desk.add(vase);
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.042, 10, 8), std([0xE2483D, 0xF4C430, 0xE2678A][i % 3])); b.position.set(.42 + Math.cos(i * 1.05) * .06, 1.0 + (i % 2) * .05, .04 + Math.sin(i * 1.05) * .05); b.castShadow = true; desk.add(b); }
  desk.userData.replace = true; desk.position.set(-1.75, 0, -3.95); desk.rotation.y = -.22; root.add(desk);

  // ---------------- back wall: bulletin board, cleaners, map, rules, brooms
  const B = BACK - .03, onBack = (w, h, tex, x, y) => { root.add(box(w + .07, h + .07, .03, frame, x, y, BACK - .01), plane(w, h, tex, x, y, B - .012, Math.PI)); };
  onBack(1.5, 1.0, makeTex(900, 600, (c, w, h) => {
    c.fillStyle = '#C99A5B'; c.fillRect(0, 0, w, h); c.fillStyle = '#E2483D'; for (let i = 0; i < 23; i++) { c.beginPath(); c.arc(i * 41, 0, 24, 0, 7); c.arc(i * 41, h, 24, 0, 7); c.fill(); }
    text(c, 'CLASS OFFICERS', w / 2, 78, '900 62px "Arial Black"', '#FFF9EC');
    [['PRES', '#F4C430'], ['V-PRES', '#9AD4C3'], ['SEC', '#F6A5B8'], ['TREAS', '#A9C8F0'], ['P.R.O.', '#F2B27A'], ['MUSE', '#F6A5B8'], ['ESCORT', '#A9C8F0'], ['PEACE', '#9AD4C3']].forEach(([t, col], i) => { const x = 60 + (i % 4) * 202, y = 140 + Math.floor(i / 4) * 214; c.fillStyle = col; c.fillRect(x, y, 172, 190); c.fillStyle = '#FFF'; c.beginPath(); c.arc(x + 86, y + 74, 48, 0, 7); c.fill(); c.lineWidth = 6; c.strokeStyle = '#222'; c.stroke(); c.fillStyle = '#222'; c.beginPath(); c.arc(x + 70, y + 72, 6, 0, 7); c.arc(x + 102, y + 72, 6, 0, 7); c.fill(); text(c, t, x + 86, y + 160, '900 32px Arial', '#222'); });
  }), .55, 1.95);
  onBack(.72, .98, makeTex(420, 580, (c, w, h) => { c.fillStyle = '#FFF6D8'; c.fillRect(0, 0, w, h); text(c, 'CLEANERS', w / 2, 46, '900 54px "Arial Black"', '#B3261E'); ['MON  Carlo', 'TUE  Pres', 'WED  Jun (zzz)', 'THU  Bea', 'FRI  Mikey', '        ABSENT'].forEach((s, i) => text(c, s, 36, 126 + i * 76, 'bold 42px "Comic Sans MS"', i === 5 ? '#B3261E' : '#2A2431', 'left')); }), 2.15, 1.98);
  onBack(.86, 1.3, makeTex(560, 846, (c, w, h) => {
    c.fillStyle = '#8CC8E8'; c.fillRect(0, 0, w, h); text(c, 'PILIPINAS', w / 2, 56, '900 64px "Arial Black"', '#1F3F7A');
    c.save(); c.translate(20, 106); c.scale(5.1, 4.3); PH_ISLANDS.forEach((p, k) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); c.fillStyle = k === 0 ? '#F2C14E' : k === 7 ? '#E9873A' : '#7CB85C'; c.fill(); c.lineWidth = 1.3; c.strokeStyle = '#2E4A2A'; c.lineJoin = 'round'; c.stroke(); }); c.restore();
  }), -1.35, 1.86);
  onBack(.74, .96, makeTex(440, 570, (c, w, h) => { c.fillStyle = '#2F6F8F'; c.fillRect(0, 0, w, h); text(c, 'CLASS RULES', w / 2, 48, '900 46px "Arial Black"', '#FFE28A'); ['1. Listen', '2. No noise', '3. No cheating', '4. Bring PAPER', '5. Read no. 4'].forEach((s, i) => text(c, s, 34, 132 + i * 88, 'bold 44px "Comic Sans MS"', i > 2 ? '#FFB3A7' : '#FFF', 'left')); }), -2.6, 1.9);
  for (const [x, tall, col] of [[3.05, 1.05, 0xC9A45C], [2.85, .95, 0x9C6B30]]) { const st = box(.024, tall, .024, dark, x, tall / 2 + .3, BACK - .12); st.rotation.x = .08; const br = new THREE.Mesh(new THREE.ConeGeometry(.15, .42, 12, 1, true), std(col, { side: THREE.DoubleSide })); br.position.set(x, .22, BACK - .17); br.scale.z = .35; br.castShadow = true; root.add(st, br); }
  root.add(box(.3, .02, .24, std(0xC8342B), 2.5, .03, BACK - .2));

  // ---------------- corridor side (-x): door, posters
  root.add(box(.05, 2.15, .95, std(0x3C6F5D), -X + .03, 1.075, -3.9), box(.07, 2.3, .08, frame, -X + .03, 1.15, -4.42), box(.07, 2.3, .08, frame, -X + .03, 1.15, -3.38), box(.07, .09, 1.12, frame, -X + .03, 2.24, -3.9));
  const poster = (z, bg, a, b) => root.add(plane(.8, .56, makeTex(480, 336, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = '#FFF'; c.lineWidth = 10; c.strokeRect(16, 16, w - 32, h - 32); text(c, a, w / 2, h * .4, '900 62px "Arial Black"', '#FFF'); text(c, b, w / 2, h * .68, 'bold 40px Arial', '#FFF3B8'); }), -X + .03, 1.95, z, Math.PI / 2));
  poster(-1.9, '#B3261E', 'SILENCE', 'Ma\'am is watching'); poster(-.2, '#1F5FA8', 'HONESTY', 'is the best policy'); poster(1.6, '#2E8B57', 'GO GREEN', 'segregate your trash');

  // ---------------- chairs
  const chairWood = [5, 9, 14].map((s) => std(0xFFFFFF, { map: woodTex(['#C08A4E', '#B67C42', '#C99355'][s % 3], '#6B3B18', s), roughness: .62 }));
  ROOM.ROWS.forEach((z, r) => ROOM.COLS.forEach((x, c) => { const ch = armchair(chairWood[(r + c) % 3], dark, r * 5 + c); ch.userData.replace = true; ch.position.set(x, 0, z); root.add(ch); }));

  // ---------------- ceiling: fans and fluorescent tubes
  const fans = [], blade = std(0x8A5A30), metal = std(0xD9D2BE, { metalness: .4, roughness: .4 });
  for (const z of [-2.2, 1.0]) { const f = new THREE.Group(); f.add(box(.2, .1, .2, metal)); for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.rotation.y = i * Math.PI / 2; p.add(box(.72, .012, .15, blade, .46, 0, 0)); f.add(p); } f.position.set(0, H - .42, z); fans.push(f); root.add(f, box(.03, .4, .03, metal, 0, H - .2, z)); }
  const tube = new THREE.MeshBasicMaterial({ color: 0xFFF8E2 }); for (const x of [-1.7, 1.7]) for (const z of [-3, -.2, 2.4]) root.add(box(.14, .05, 1.2, metal, x, H - .05, z, false), box(.05, .04, 1.1, tube, x, H - .1, z, false));

  // ---------------- light: warm afternoon sun through the windows, cool sky fill
  const hemi = new THREE.HemisphereLight(0xCFE2F2, 0x8A4A34, 1.5); root.add(hemi);
  const sun = new THREE.DirectionalLight(0xFFC98A, 4.2); sun.position.set(8, 6.2, -2.2); sun.target.position.set(0, .3, -.4); root.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 20 });
  const boardFill = new THREE.PointLight(0xFFE6C0, 9, 7, 1.6); boardFill.position.set(.4, 2.5, -2.9); root.add(boardFill);
  const backFill = new THREE.PointLight(0xFFE0B8, 9, 8, 1.6); backFill.position.set(0, 2.6, 1.6); root.add(backFill);
  const spot = new THREE.SpotLight(0xFFD27A, 0, 9, .34, .5, 1.1); spot.position.set(0, H - .1, -2.0); root.add(spot, spot.target);

  const dust = [], cineLights = [];
  if (cine) {
    hemi.color.set(0x9FC3F0); hemi.groundColor.set(0x6A3A3A); sun.color.set(0xFFB566); sun.position.set(8, 5.2, -3.2); sun.shadow.radius = 5;
    // surface grain: reuse each painted texture as its own bump map, so wood, walls and floor catch the light
    root.traverse((o) => { const m = o.material; if (m && m.isMeshStandardMaterial && m.map && !m.bumpMap) { m.bumpMap = m.map; m.bumpScale = o === floor ? .6 : 1.6; m.needsUpdate = true; } }); floor.material.roughness = .46;
    const blob = makeTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(20,4,14,.75)'); g.addColorStop(.5, 'rgba(20,4,14,.4)'); g.addColorStop(1, 'rgba(20,4,14,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
    const shade = (w, d, x, y, z, rx = -Math.PI / 2, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false })); m.rotation.set(rx, ry, 0); m.position.set(x, y, z); root.add(m); };
    ROOM.ROWS.forEach((z) => ROOM.COLS.forEach((x) => shade(.85, .8, x, .006, z))); shade(1.9, 1.2, -1.75, .006, -3.95);
    // corners fall into shadow
    const edge = makeTex(8, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(24,8,30,.62)'); g.addColorStop(1, 'rgba(24,8,30,0)'); c.fillStyle = g; c.fillRect(0, 0, 8, 256); });
    const corner = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, .9), new THREE.MeshBasicMaterial({ map: edge, transparent: true, depthWrite: false })); m.position.set(x, H - .45, z); m.rotation.y = ry; root.add(m); };
    corner(X * 2, 0, BACK - .035, Math.PI); corner(X * 2, 0, FRONT + .03, 0); corner(depth, -X + .02, midZ, Math.PI / 2);
    // curtains, tied at the side of every window
    const cloth = makeTex(256, 512, (c, w, h) => { c.fillStyle = '#F0C463'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const g = c.createLinearGradient(i * 29, 0, i * 29 + 29, 0); g.addColorStop(0, 'rgba(120,60,10,.5)'); g.addColorStop(.5, 'rgba(255,240,190,.35)'); g.addColorStop(1, 'rgba(120,60,10,.5)'); c.fillStyle = g; c.fillRect(i * 29, 0, 29, h); } for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? '#D8483A' : '#2F7F6B'; c.beginPath(); c.arc(hash(i) * w, hash(i * 3) * h, 8, 0, 7); c.fill(); } });
    for (const z of wins) for (const d of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.34, 1.7, 8, 1), std(0xFFFFFF, { map: cloth, side: THREE.DoubleSide, roughness: .95 })); const pos = m.geometry.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 40) * .025); m.geometry.computeVertexNormals(); m.rotation.y = -Math.PI / 2; m.position.set(X - .1, 1.78, z + d * .86); m.castShadow = true; root.add(m); }
    for (const z of wins) root.add(box(.03, .03, 2.1, dark, X - .1, 2.64, z));
    // banderitas across the room, as after every school programme
    const flagCols = [0xE4493D, 0xF2B930, 0x2E8F6A, 0x3D85CC, 0xF08BA0];
    for (const z of [-1.2, 2.9]) for (let i = 0; i < 22; i++) { const u = i / 21, x = -X + .1 + u * (X * 2 - .2), y = H - .22 - Math.sin(u * Math.PI) * .3, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.09, 0, 0, .09, 0, 0, 0, -.22, .02], 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, std(flagCols[i % 5], { side: THREE.DoubleSide })); m.position.set(x, y, z); m.castShadow = true; root.add(m, box(.32, .008, .008, dark, x, y, z, false)); }
    // bags, books and paper on and around the chairs
    const bagCols = [0x2E6FB4, 0xD8483A, 0x3A3442, 0x2E8F6A, 0xB8569A, 0xE39A2D];
    ROOM.ROWS.forEach((z, rr) => ROOM.COLS.forEach((x, cc) => { const n = rr * 5 + cc; if (hash(n * 7) < .62) { const b = new THREE.Group(), m = std(bagCols[n % 6], { roughness: .9 }); b.add(box(.24, .3, .14, m, 0, .15, 0), box(.18, .13, .06, m, 0, .1, -.09), box(.08, .04, .02, dark, 0, .32, 0)); b.userData.replace = true; b.position.set(x - .34, 0, z + .1); b.rotation.y = hash(n) - .5; root.add(b); }
      if (hash(n * 11) < .6) { const b = box(.14, .025, .19, std(bagCols[(n * 5 + 1) % 6]), x + .245, .732, z - .16); b.rotation.y = hash(n * 3) * .8 - .4; b.userData.replace = true; root.add(b); } }));
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.035 + hash(i) * .02, 0), std(0xF4EFE2)); b.userData.replace = true; b.position.set((hash(i * 3) - .5) * 5.6, .035, -3 + hash(i * 5) * 6); b.castShadow = true; root.add(b); }
    // bookshelf and water jug in the back corner
    const shelf = new THREE.Group(); for (const y of [.02, .45, .88]) shelf.add(box(.9, .03, .3, wood, 0, y, 0)); for (const x of [-.45, .45]) shelf.add(box(.03, .9, .3, dark, x, .45, 0)); for (let i = 0; i < 26; i++) { const h = .22 + hash(i) * .12; shelf.add(box(.05, h, .2, std(bagCols[i % 6]), -.38 + (i % 13) * .062, (i < 13 ? .035 : .465) + h / 2, 0)); }
    const jug = new THREE.Mesh(new THREE.CylinderGeometry(.11, .12, .3, 16), std(0x7FC4E8, { transparent: true, opacity: .75, roughness: .15 })); jug.position.set(.2, 1.05, 0); shelf.add(jug); shelf.userData.replace = true; shelf.position.set(1.0, 0, BACK - .2); root.add(shelf);
    // dust floating in the sunbeams
    const dotTex = makeTex(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 15); g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); });
    const pg = new THREE.BufferGeometry(), pp = []; for (let i = 0; i < 260; i++) pp.push(hash(i) * 6.4 - 3.2, .3 + hash(i * 3) * 2.5, -5 + hash(i * 7) * 8.6); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: dotTex, size: .03, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .7 })); root.add(pts); dust.push({ pts, base: pp });
    // visible cone under the ritual spotlight
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.0, H, 40, 1, true), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, opacity: 0, map: makeTex(8, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,220,150,1)'); g.addColorStop(1, 'rgba(255,210,130,0)'); c.fillStyle = g; c.fillRect(0, 0, 8, 256); }) })); root.add(cone); cineLights.push(cone);
    // cool moonlight-blue rim in the dark mood, so silhouettes stay readable
    const cool = new THREE.DirectionalLight(0x6E8CFF, 0); cool.position.set(5, 4, 2); root.add(cool); cineLights.push(cool);
  }

  return {
    root, spot, parts: { floor, walls, ceil, fans },
    update(t) { fans.forEach((f, i) => { f.rotation.y = t * (5.2 + i * .7); });
      for (const d of dust) { const a = d.pts.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, d.base[i * 3] + Math.sin(t * .3 + i) * .12, d.base[i * 3 + 1] + Math.sin(t * .22 + i * 2.1) * .1, d.base[i * 3 + 2] + Math.cos(t * .26 + i) * .1); a.needsUpdate = true; } },
    // mood 0 = normal day, 1 = dark "ritual" lighting with a golden spotlight on `at`
    setMood(k, at = [0, 0, 0]) {
      const m = 1 - k * .88; hemi.intensity = hemiMax * m; sun.intensity = sunMax * (1 - k); boardFill.intensity = backFill.intensity = fillMax * m; tube.color.setHex(0xFFF8E2).multiplyScalar(1 - k * .85);
      spot.intensity = 46 * k; spot.position.set(at[0], H - .1, at[2] - .5); spot.target.position.set(...at);
      root.traverse((o) => { if (o.userData.shaft) o.material.opacity = shaftMax * (1 - k); });
      if (cine) { cineLights[0].position.set(at[0], H / 2, at[2]); cineLights[0].material.opacity = .13 * k; cineLights[1].intensity = .7 * k; } outside.material.color.setScalar(1 - k * .8);
    }
  };
}
