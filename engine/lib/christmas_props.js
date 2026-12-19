// Christmas party costumes and hand props for Barkada HS. Import once; they join PROPS. Origin of a prop is in the hand, +y down, ink units.
//   HATS.on = true            everybody wears something (santa hat, antlers or a parol star)
//   PROPS.mug, parcel, plastic, sphagbag, lumpiabag, bigbag, tray, budget, crate      overlays: program(len, t), lightsCoil(t)
import { CAST, PROPS, INK, object, brush, fill, dot } from './barkada_look.js';
import { makeTex, hash } from './world_kit.js';

// ---------------------------------------------------------------- hats: drawn on top of the head
export const HATS = { on: false };
const santa = (x) => {
  x.save(); x.translate(4, -8); x.rotate(.06);
  object(x, 'M-128,-96 C-120,-190 -40,-268 44,-276 C120,-282 176,-236 196,-150 C170,-176 140,-190 112,-184 C128,-156 132,-124 130,-96Z', '#D8302C', { w: 10, span: [-130, 200], in: () => { brush(x, [[20, -262], [84, -236], [118, -186]], 9, 'rgba(90,0,10,.5)'); brush(x, [[-92, -120], [-70, -180], [-20, -228]], 12, 'rgba(255,170,150,.55)', .2, .2); } });
  object(x, 'M-150,-104 C-156,-136 -128,-140 -110,-134 C-92,-152 -58,-152 -44,-140 C-22,-158 14,-158 30,-142 C52,-156 84,-152 98,-138 C122,-146 152,-130 146,-100 C144,-72 116,-70 98,-78 C74,-64 46,-66 30,-76 C6,-62 -24,-64 -42,-76 C-64,-62 -92,-66 -108,-76 C-132,-68 -150,-80 -150,-104Z', '#FFFDF6', { w: 9, lit: 0, in: () => { for (let i = 0; i < 9; i++) brush(x, [[-128 + i * 31, -92], [-116 + i * 31, -84], [-104 + i * 31, -94]], 4, 'rgba(120,110,170,.4)'); } });
  object(x, 'M196,-178 C222,-182 234,-160 228,-140 C222,-118 194,-112 178,-126 C162,-142 170,-174 196,-178Z', '#FFFDF6', { w: 9, lit: 0 }); x.restore();
};
const BAND = [[-142, -70], [-104, -126], [0, -158], [104, -126], [142, -70]];
const antlers = (x) => {
  for (const s of [-1, 1]) { const p = [[[s * 62, -140], [s * 84, -200], [s * 78, -264]], [[s * 80, -196], [s * 124, -222], [s * 130, -262]], [[s * 82, -224], [s * 54, -246], [s * 46, -272]]]; p.forEach((q) => brush(x, q, 31, INK, 1, .9)); p.forEach((q) => brush(x, q, 14, '#A8662E', 1, .9)); }
  brush(x, BAND, 25, INK, 1, 1); brush(x, BAND, 12, '#D8302C', 1, 1); for (const s of [-1, 1]) { dot(x, s * 62, -146, 15, INK); dot(x, s * 62, -146, 10, '#FFD45A'); dot(x, s * 62, -142, 3, INK); }
};
const starHat = (x) => {
  brush(x, BAND, 23, INK, 1, 1); brush(x, BAND, 11, '#2E8F4E', 1, 1);
  const st = (r, c, w) => { let d = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .47 : r; d += `${i ? 'L' : 'M'}${Math.cos(a) * q},${-226 + Math.sin(a) * q} `; } object(x, d + 'Z', c, { w, lit: 0 }); };
  st(86, '#FFC93A', 10); st(48, '#E4443A', 6); dot(x, 0, -226, 11, '#FFF3B8');
};
const WHO = { carlo: santa, mikey: santa, jun: santa, maam: santa, bea: antlers, pres: starHat }; for (let i = 0; i < 12; i++) WHO['x' + i] = [santa, antlers, null, santa, null, starHat][i % 6];
export const ALWAYS = new Set(['maam']); // Ma'am is ready since September
for (const k in WHO) if (WHO[k]) { const old = CAST[k].specs; CAST[k] = { ...CAST[k], specs(a) { if (old) old(a); if (HATS.on || ALWAYS.has(k)) WHO[k](a.x); } }; }

// ---------------------------------------------------------------- mug: every mug in the story has this one design
export function mugArt(x, s = 1, side = -1) { // centred on 0,0, about 120 units wide; side: where the handle is
  x.save(); x.scale(s, s); x.lineJoin = 'round'; const h = [[side * 44, -34], [side * 92, -36], [side * 92, 22], [side * 40, 24]]; brush(x, h, 30, INK, 1, 1); brush(x, h, 12, '#FFFDF6', 1, 1);
  object(x, 'M-58,-60 C-30,-50 30,-50 58,-60 L52,46 C40,60 -40,60 -52,46Z', '#FFFDF6', { w: 9, span: [-60, 60], in: () => fill(x, 'M-70,28 h140 v40 h-140Z', '#D8302C') });
  object(x, 'M-58,-60 C-58,-74 58,-74 58,-60 C58,-46 -58,-46 -58,-60Z', '#B5241F', { w: 8, lit: 0 });
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#D8302C'; x.font = '900 50px "Arial Black",Arial'; x.fillText('#1', 0, -18); x.fillStyle = INK; x.font = '900 15px "Arial Black",Arial'; x.fillText('FRIEND', 0, 15, 92); x.restore();
}
// held by the handle, the mug itself on the outside: mug and bigmug for the right hand, bigmugL for the left
PROPS.mug = (x) => { x.translate(84, 4); mugArt(x, 1); };
PROPS.bigmug = (x) => { x.translate(113, 6); mugArt(x, 1.35); };
PROPS.bigmugL = (x) => { x.translate(-113, 6); mugArt(x, 1.35, 1); };

// ---------------------------------------------------------------- courier pouch
const crinkle = (x, n, seed, w, h, dark, lite) => { for (let i = 0; i < n; i++) { const a = (hash(seed + i) - .5) * w, b = (hash(seed + i * 3) - .5) * h, l = 18 + hash(i * 5) * 46, r = hash(i * 7 + seed) * 3; brush(x, [[a, b], [a + Math.cos(r) * l * .5, b + Math.sin(r) * l * .5 + 6], [a + Math.cos(r) * l, b + Math.sin(r) * l]], 3 + hash(i) * 5, i % 2 ? dark : lite, .1, .1); } };
export const POUCH = { orange: ['#F0512C', 'rgba(110,10,0,.4)', 'rgba(255,200,160,.7)'], navy: ['#28305E', 'rgba(0,0,20,.5)', 'rgba(150,170,235,.55)'], gray: ['#A9B6C2', 'rgba(50,60,80,.4)', 'rgba(255,255,255,.75)'] };
export function pouchArt(x, kind = 'orange', bow = 1, label = 1) { // centred, about 230 x 280
  const [c, dk, lt] = POUCH[kind];
  object(x, 'M-112,-128 L-60,-136 L-10,-126 L52,-138 L110,-128 C104,-70 118,-20 108,40 L114,126 L50,120 L4,134 L-52,124 L-114,132 C-106,70 -120,10 -110,-50Z', c, { w: 10, span: [-115, 115], in: () => { crinkle(x, 34, 5, 220, 260, dk, lt); fill(x, 'M-130,-112 h260 v9 h-260Z', dk); } });
  if (label) {
    x.save(); x.translate(-4, 22); x.rotate(-.07);
    object(x, 'M-74,-62 h148 v128 h-148Z', '#FFFDF6', { w: 6, lit: 0, in: () => { x.fillStyle = INK; for (let i = 0; i < 26; i++) x.fillRect(-64 + i * 3.4, -52, 1 + hash(i) * 2.2, 30); for (const y of [-8, 4, 16]) x.fillRect(-64, y, 70 + hash(y) * 40, 4); x.fillRect(36, -52, 28, 28); x.fillStyle = '#D8302C'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '900 36px "Arial Black",Arial'; x.fillText('COD', 0, 56, 130); } });
    x.restore();
  }
  fill(x, 'M-30,-152 L34,-146 L30,-104 L-34,-110Z', 'rgba(230,205,150,.72)'); // packing tape
  if (bow) { x.save(); x.translate(64, -92); x.rotate(.2); for (const d of [-1, 1]) object(x, `M0,0 C${d * 14},-28 ${d * 50},-36 ${d * 54},-14 C${d * 58},12 ${d * 46},32 ${d * 30},24 C${d * 14},18 ${d * 6},8 0,0Z`, '#36A35A', { w: 7, lit: 0 }); dot(x, 0, 0, 12, INK); dot(x, 0, 0, 7, '#FFD45A'); x.restore(); }
}
PROPS.parcel = (x) => { x.translate(-20, 70); x.rotate(-.12); x.scale(.78, .78); pouchArt(x); };
PROPS.openparcel = (x) => { x.translate(-10, 70); x.rotate(.06); x.scale(.82, .82); pouchArt(x); object(x, 'M-112,-128 L-70,-152 L-30,-122 L14,-150 L58,-124 L110,-128 C70,-104 -60,-104 -112,-128Z', '#6A1508', { w: 8, lit: 0 }); };
// the shipping label, large and readable
export const labelTex = () => makeTex(1000, 900, (c, w, h) => {
  const t = (s, x, y, z, col = INK, al = 'left', m = 900) => { c.font = `900 ${z}px "Arial Black",Arial`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y, m); };
  c.fillStyle = '#FFFDF6'; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = 9; c.strokeRect(16, 16, w - 32, h - 32); c.fillStyle = INK; c.fillRect(16, 16, w - 32, 104); t('MIKEY EXPRESS', 46, 70, 62, '#FFD45A', 'left', 640); t('"Darating din"', 956, 72, 34, '#FFF', 'right', 260);
  c.fillStyle = INK; let x = 50; for (let i = 0; x < 640; i++) { const b = 4 + hash(i) * 12; c.fillRect(x, 150, b, 120); x += b + 4 + hash(i * 3) * 9; }
  for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) if (hash(i * 17 + j * 5) > .48 || ((i < 4 || i > 8) && j < 4) || (i < 4 && j > 8)) c.fillRect(744 + i * 15, 142 + j * 10.5, 15, 10.5);
  c.fillRect(16, 296, w - 32, 7); t('TO:', 46, 354, 46, '#7A7488'); t('BEA, GRADE 9', 250, 354, 60, INK, 'left', 700); c.fillStyle = INK; c.fillRect(16, 410, w - 32, 7); t('SENDER:', 46, 480, 46, '#7A7488'); t('MIKEY', 290, 480, 96, '#1F4FB0', 'left', 600); c.fillStyle = INK; c.fillRect(16, 552, w - 32, 7);
  t('ITEM: MUG (1 of 40)', 46, 602, 44, '#7A7488'); c.fillStyle = '#D8302C'; c.fillRect(16, 650, w - 32, h - 666); t('COD', 52, 766, 190, '#FFF', 'left', 420); t('₱99', 950, 766, 200, '#FFD45A', 'right', 460);
  c.globalAlpha = .06; for (let i = 0; i < 30; i++) { c.strokeStyle = i % 2 ? '#000' : '#FFF'; c.lineWidth = 6 + hash(i) * 16; c.beginPath(); c.moveTo(hash(i * 3) * w, hash(i * 5) * h); c.lineTo(hash(i * 7) * w, hash(i * 9) * h); c.stroke(); } c.globalAlpha = 1;
});
export const pouchTex = (kind, bow = 0, label = 1) => makeTex(512, 620, (c) => { c.translate(256, 312); c.scale(2.05, 2.05); pouchArt(c, kind, bow, label); });
export const bubbleTex = () => makeTex(256, 256, (c, w, h) => {
  c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(214,232,246,.42)'; c.fillRect(0, 0, w, h);
  for (let j = 0; j < 9; j++) for (let i = 0; i < 8; i++) { const x = (i + (j % 2 ? .5 : 0)) * 32 + 8, y = j * 28.4 + 14, g = c.createRadialGradient(x - 4, y - 5, 1, x, y, 13); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(226,240,250,.75)'); g.addColorStop(1, 'rgba(120,150,180,.7)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 12.5, 0, 7); c.fill(); }
});

// ---------------------------------------------------------------- food and its plastic bags
const bag = (x, food, s = 1) => {
  x.scale(s, s); x.translate(0, 66); brush(x, [[-34, -92], [-8, -62], [0, -56], [10, -62], [32, -94]], 22, INK, .6, .6); brush(x, [[-34, -92], [-8, -62], [0, -56], [10, -62], [32, -94]], 9, 'rgba(225,240,250,.95)', .4, .4);
  object(x, 'M-14,-58 C-58,-40 -82,20 -72,70 C-60,98 60,98 72,70 C82,20 58,-40 14,-58Z', 'rgba(214,234,248,.8)', { w: 8, lit: 0, in: () => { if (food) food(x); brush(x, [[-50, 50], [-52, 0], [-26, -34]], 10, 'rgba(255,255,255,.85)'); brush(x, [[30, -36], [52, 4], [54, 40]], 5, 'rgba(255,255,255,.6)'); } });
};
const noodles = (x, y0 = 6, w = 80) => {
  fill(x, `M${-w},${y0} C-30,${y0 - 18} 30,${y0 - 18} ${w},${y0} V110 H${-w}Z`, '#E25A24');
  for (let i = 0; i < 26; i++) { const a = (hash(i) - .5) * w * 1.8, b = y0 + 6 + hash(i * 3) * 74; brush(x, [[a - 24, b], [a - 6, b - 10], [a + 12, b + 8], [a + 28, b - 2]], 6, i % 3 ? '#F6B65A' : '#B8331A', .6, .6); }
  for (let i = 0; i < 6; i++) { const a = (hash(i * 9) - .5) * w * 1.5, b = y0 + 8 + hash(i * 5) * 50; dot(x, a, b, 9, INK); dot(x, a, b, 6.4, '#E8443C'); }
};
PROPS.plastic = (x) => bag(x, null, 1.25);
PROPS.sphagbag = (x) => bag(x, (c) => noodles(c), 1.15);
PROPS.lumpiabag = (x) => bag(x, (c) => { for (let i = 0; i < 9; i++) { c.save(); c.translate(-44 + (i % 4) * 30, 66 - Math.floor(i / 4) * 27); c.rotate((hash(i) - .5) * 1.2); object(c, 'M-26,-10 h52 q6,0 6,10 q0,10 -6,10 h-52 q-6,0 -6,-10 q0,-10 6,-10Z', '#D9943C', { w: 5, lit: 0 }); c.restore(); } }, 1.15);
PROPS.bigbag = (x) => bag(x, (c) => { noodles(c, -8); c.save(); c.translate(-18, -6); c.rotate(-.3); object(c, 'M-34,-14 h58 q16,14 0,28 h-58 q-16,-14 0,-28Z', '#C9702C', { w: 6, lit: 0 }); c.restore(); }, 1.95);
PROPS.tray = (x) => { // big spaghetti tray, carried with both hands
  x.translate(-118, 0); object(x, 'M-168,-14 h336 l-26,56 h-284Z', '#C9D0DA', { w: 10, span: [-170, 170] });
  object(x, 'M-156,-10 C-140,-66 -70,-94 0,-90 C70,-94 140,-66 156,-10Z', '#E25A24', { w: 9, lit: 0, in: () => {
    for (let i = 0; i < 46; i++) { const a = (hash(i) - .5) * 290, b = -16 - hash(i * 3) * 66; brush(x, [[a - 30, b], [a - 8, b - 12], [a + 14, b + 8], [a + 32, b - 2]], 7.5, i % 3 ? '#F6B65A' : '#B8331A', .6, .6); }
    for (let i = 0; i < 12; i++) { const a = (hash(i * 9) - .5) * 250, b = -20 - hash(i * 5) * 52; dot(x, a, b, 12, INK); dot(x, a, b, 8.5, '#E8443C'); }
    for (let i = 0; i < 24; i++) { x.save(); x.translate((hash(i * 4) - .5) * 220, -40 - hash(i * 7) * 46); x.rotate(i); x.fillStyle = '#FFE27A'; x.fillRect(-11, -2.5, 22, 5); x.restore(); } } });
  brush(x, [[-172, -13], [172, -13]], 13, INK, 1, 1); brush(x, [[-168, -13], [168, -13]], 5, '#EEF2F6', 1, 1);
};
PROPS.budget = (x) => { x.rotate(.36); object(x, 'M-92,-176 h184 v128 h-184Z', '#FFD23A', { w: 10, lit: 0, in: () => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#D8302C'; x.font = '900 82px "Arial Black",Arial'; x.fillText('₱100', 0, -120, 168); x.fillStyle = INK; x.font = '900 23px "Arial Black",Arial'; x.fillText('BAWAL UTANG', 0, -68, 160); } }); brush(x, [[0, -48], [0, 26]], 17, INK, 1, 1); brush(x, [[0, -44], [0, 22]], 7, '#B98248', 1, 1); };
PROPS.crate = (x) => { // empty, carried with both hands
  x.translate(-104, 8); object(x, 'M-118,-70 h236 l-12,104 h-212Z', '#C08A4C', { w: 10, span: [-118, 118], in: () => {
    fill(x, 'M-130,-70 h260 v26 h-260Z', 'rgba(50,20,0,.55)'); for (const y of [-40, -2]) brush(x, [[-130, y], [130, y]], 6, INK, 1, 1); for (let i = 0; i < 12; i++) brush(x, [[-110 + i * 20, -30 + (i % 3) * 12], [-96 + i * 20, -28 + (i % 3) * 12]], 3, 'rgba(90,46,10,.5)');
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7A1E14'; x.font = '900 33px "Arial Black",Arial'; x.fillText('MUGS', 0, -20, 190); x.font = '900 25px "Arial Black",Arial'; x.fillText('SOLD OUT', 0, 16, 190); } });
};
// Pres and the four page program: pass program(length in ink units, t) as overlay; both hands hold the top corners near [+-92, -176]
const ITEMS = ['1. Prayer', '2. Opening remarks', '3. Pres speaks', '4. Pres speaks again', '5. Reflection', '6. Seatwork', '7. Review ng #6', '8. Message: Pres', '9. Pahinga (2 min)', '10. Quiz', '11. Quiz part 2', '12. Closing remarks', '13. More remarks', '14. Uwian (maybe)'];
export const program = (len, t = 0) => (x) => {
  const w = 92, y0 = -176, y1 = y0 + len, s = Math.sin(t * 5) * 5; x.save();
  object(x, `M${-w},${y0} h${w * 2} L${w + s},${y1} h${-w * 2}Z`, '#FFFDF4', { w: 9, lit: 0, in: () => {
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#C8261E'; x.font = '900 35px "Arial Black",Arial'; x.fillText('PROGRAM', 0, y0 + 34, 160); x.fillStyle = INK; x.font = 'bold 19px "Comic Sans MS",Arial'; ITEMS.forEach((q, i) => x.fillText(q, 0, y0 + 76 + i * 32, 168));
    for (const q of [1, 2, 3]) { const y = y0 + q * 150; x.strokeStyle = 'rgba(80,60,120,.4)'; x.lineWidth = 3; x.setLineDash([9, 7]); x.beginPath(); x.moveTo(-w, y); x.lineTo(w, y); x.stroke(); x.setLineDash([]); } } });
  object(x, `M${-w - 8 + s},${y1 - 10} h${w * 2 + 16} q8,11 0,22 h${-w * 2 - 16} q-8,-11 0,-22Z`, '#E9E2CC', { w: 8, lit: 0 }); x.restore();
};
// Jun became the Christmas tree
export const lightsCoil = (t) => (x, { H }) => {
  const C = ['#FF4A4A', '#FFD23A', '#4AD06A', '#4AB4FF', '#FF7AD0'];
  for (let r = 0; r < 5; r++) { const y = -H + 44 + r * 46; brush(x, [[-118, y], [-50, y + 24], [40, y + 26], [116, y + 6]], 9, '#1F6B3A', 1, 1);
    for (let i = 0; i < 6; i++) { const u = i / 5, a = -108 + u * 216, b = y + 17 + Math.sin(u * Math.PI) * 22, on = (i + r + Math.floor(t * 4)) % 2, c = C[(i * 2 + r) % 5]; if (on) { const g = x.createRadialGradient(a, b, 2, a, b, 30); g.addColorStop(0, c + 'cc'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.beginPath(); x.arc(a, b, 30, 0, 7); x.fill(); } dot(x, a, b, 12, INK); dot(x, a, b, 8.5, on ? c : '#6A5F70'); } }
};
