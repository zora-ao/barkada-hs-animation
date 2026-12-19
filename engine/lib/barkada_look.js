// Barkada look, version 3 (thin clean lines, cap-like hair, cream heads, slim bodies, long legs): white bean people in richly painted costumes. Pure 2D drawing (barkada_look_rig.js puts it in a 3D scene).
// Rules: plain head (no ears, no nose, no eyeballs), one-line limbs, tiny hands. ALL the detail goes into hair, clothes and props.
//   drawBarkada(ctx, 'carlo', { expr: 'worry', turn: .4 })   feet at 0,0; +y down; about 800 units tall
//   drawHead(ctx, 'bea', { expr: 'deadpan' })                head centre at 0,0; radius 150
export const INK = '#17121C';
const LW = 10.5, THIN = .74, LIMB = 15, R = 150, SLIM = .9, LEGS = 1.16, PAPER = '#FFFDF6';
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- brushes
const P = (d) => new Path2D(d);
const curve = (pts, n = 14) => {
  const s = [], m = pts.length;
  for (let i = 0; i < m - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(m - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, f = (q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); s.push([f(0), f(1)]); }
  }
  s.push(pts[m - 1]); return s;
};
// Tapered brush line. ends: how thin each end gets (1 = not at all)
function brush(x, pts, w, c = INK, e0 = .15, e1 = .15) {
  const s = curve(pts), L = [], Q = [], m = s.length;
  s.forEach((p, i) => {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(m - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / (m - 1);
    const k = Math.min(1, e0 + (1 - e0) * Math.min(1, t * 2.6), e1 + (1 - e1) * Math.min(1, (1 - t) * 2.6)), h = w / 2 * k;
    L.push([p[0] - dy / l * h, p[1] + dx / l * h]); Q.push([p[0] + dy / l * h, p[1] - dx / l * h]);
  });
  x.beginPath(); [...L, ...Q.reverse()].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fillStyle = c; x.fill();
}
const fill = (x, d, c) => { x.fillStyle = c; x.fill(typeof d === 'string' ? P(d) : d); };
const glow = (x, cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
const dot = (x, a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
// A painted object: colour, inside painting (clipped), soft light and shade, then the ink line, a little heavier on the shade side.
function object(x, d, colour, o = {}) {
  const p = P(d), w = o.w ? (o.w === LW ? LW : o.w * THIN) : LW * .74; x.save(); x.lineJoin = x.lineCap = 'round';
  fill(x, p, colour); x.save(); x.clip(p); if (o.in) o.in();
  if (o.lit !== 0) { const [x0, x1] = o.span || [-100, 100], g = x.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(44,26,78,.34)'); g.addColorStop(.42, 'rgba(44,26,78,0)'); g.addColorStop(.75, 'rgba(255,244,214,0)'); g.addColorStop(1, 'rgba(255,244,214,.28)'); x.fillStyle = g; x.fillRect(-600, -1200, 1200, 2400); }
  x.restore(); x.strokeStyle = INK; x.lineWidth = w; x.stroke(p); x.translate(-w * .1, w * .1); x.lineWidth = w * .8; x.stroke(p); x.restore();
}
const stitch = (x, pts, c, w = 2.6, dash = [9, 7]) => { x.save(); x.setLineDash(dash); x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'butt'; x.beginPath(); curve(pts).forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); x.restore(); };

// ---------------------------------------------------------------- faces: eye, eye tilt, brows [height, slant, arch], mouth
export const FACES = {
  neutral:    { eye: 'oval', brow: [0, 0, 7], mouth: 'tiny' },
  happy:      { eye: 'arc', brow: [-6, -2, 10], mouth: 'grin', blush: 1 },
  deadpan:    { eye: 'half', brow: [12, 0, 1], mouth: 'flat' },
  smug:       { eye: 'half', brow: [8, 4, 4], browR: [-10, -3, 11], mouth: 'smirk' },
  worry:      { eye: 'oval', brow: [-10, -13, 3], mouth: 'wobble', sweat: 1 },
  angry:      { eye: 'glare', brow: [11, 15, 0], mouth: 'grit', hot: 1 },
  shock:      { eye: 'ring', brow: [-12, -4, 9], mouth: 'oh' },
  scream:     { eye: 'ring', brow: [-9, -11, 3], mouth: 'scream' },
  sparkle:    { eye: 'star', brow: [-6, -4, 9], mouth: 'grin', blush: 1 },
  suspicious: { eye: 'slit', brow: [11, 9, 0], browR: [-10, 2, 9], mouth: 'side' },
  scheming:   { eye: 'glare', brow: [10, 13, 2], mouth: 'teeth' },
  sleepy:     { eye: 'closed', brow: [0, -4, 6], mouth: 'snore' },
  pain:       { eye: 'squeeze', brow: [4, 9, 2], mouth: 'wave', sweat: 1 },
  crying:     { eye: 'shut', brow: [-4, -17, 2], mouth: 'bawl', tears: 1 },
  proud:      { eye: 'closed', brow: [-9, -2, 9], mouth: 'smile' },
  soul:       { eye: 'pin', brow: [-13, -11, 2], mouth: 'flat', gloom: 1 }
};
function eye(x, kind, s, lash, look = [0, 0]) {
  const oval = P('M-14,1 C-14,-14 -8,-21 1,-21 C10,-21 15,-12 14,2 C13,15 7,21 -1,21 C-9,21 -14,13 -14,1Z');
  const cut = (a, b) => { x.save(); x.beginPath(); x.moveTo(-40, a); x.lineTo(40, b); x.lineTo(40, 40); x.lineTo(-40, 40); x.closePath(); x.clip(); fill(x, oval, INK); x.restore(); };
  const shine = (y = -9) => { x.save(); x.translate(4.5, y); x.rotate(.4); x.fillStyle = '#FFF'; x.beginPath(); x.ellipse(0, 0, 3.1, 4.6, 0, 0, TAU); x.fill(); x.restore(); };
  if (lash && ['oval', 'half', 'glare', 'star', 'slit'].includes(kind)) { const y = kind === 'oval' || kind === 'star' ? -11 : -3; brush(x, [[s * 10, y], [s * 20, y - 4], [s * 27, y - 12]], 6.5, INK, 1, .2); }
  switch (kind) {
    case 'oval': fill(x, oval, INK); return shine();
    case 'half': cut(-4, -4); return brush(x, [[-23, -4], [0, -6], [23, -4]], 8.5, INK, .5, .5);
    case 'slit': x.save(); x.beginPath(); x.rect(-40, -3, 80, 13); x.clip(); fill(x, oval, INK); x.restore(); brush(x, [[-22, -3], [0, -5], [22, -3]], 8, INK, .5, .5); return brush(x, [[-13, 14], [0, 16], [13, 14]], 4.5);
    case 'glare': cut(s > 0 ? 3 : -13, s > 0 ? -13 : 3); return brush(x, [[-22 , s > 0 ? 6 : -15], [22, s > 0 ? -15 : 6]], 8.5, INK, .6, .6);
    case 'arc': return brush(x, [[-21, 8], [-12, -7], [0, -12], [12, -7], [21, 8]], 10, INK, .5, .5);
    case 'closed': return brush(x, [[-21, -3], [-10, 6], [0, 8], [10, 6], [21, -3]], 9.5, INK, .5, .5);
    case 'shut': brush(x, [[-20, 5], [0, -5], [20, 5]], 9.5, INK, .6, .6); return brush(x, [[-11, 12], [0, 8], [11, 12]], 4.5);
    case 'squeeze': return [[-14, 0], [14, 0]].forEach(([y]) => brush(x, [[s * 17, y], [-s * 14, 0]], 9.5, INK, .6, 1));
    case 'pin': return dot(x, 0, 0, 6, INK);
    case 'ring': x.fillStyle = '#FFF'; x.strokeStyle = INK; x.lineWidth = 8.5; x.beginPath(); x.ellipse(0, 0, 30, 31, 0, 0, TAU); x.fill(); x.stroke(); return dot(x, -s * 3 + look[0] * 14, 1 + look[1] * 14, 6.5, INK);
    case 'star': { fill(x, oval, INK); x.fillStyle = '#FFD45A'; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 4 : 15, a = i * Math.PI / 4 - Math.PI / 2; x.lineTo(Math.cos(a) * r * .85, -2 + Math.sin(a) * r); } x.fill(); return dot(x, 0, -2, 2.6, '#FFF6D0'); }
  }
}
function mouth(x, kind) {
  const open = (d, o = {}) => {
    const p = P(d); fill(x, p, '#3A0F1B'); x.save(); x.clip(p);
    if (o.tongue) { x.fillStyle = '#E2606B'; x.beginPath(); x.ellipse(0, o.tongue, o.tw || 26, 18, 0, 0, TAU); x.fill(); brush(x, [[0, o.tongue - 12], [1, o.tongue + 10]], 3, '#B13E4D'); }
    if (o.teeth) { fill(x, o.teeth, '#FFF'); x.strokeStyle = 'rgba(40,20,40,.5)'; x.lineWidth = 2.4; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 14 + 7, -40); x.lineTo(i * 13 + 6.5, o.low ?? 9); x.stroke(); } }
    x.restore(); x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = 8; x.stroke(p);
  };
  const L = (pts, w = 8.5) => brush(x, pts, w, INK, .45, .45);
  switch (kind) {
    case 'talkA': return open('M-20,-4 C-8,-8 8,-8 20,-4 C18,12 8,17 0,17 C-8,17 -18,12 -20,-4Z', { teeth: 'M-40,-20 L40,-20 L40,0 L-40,0Z', low: 0 });
    case 'talkB': return open('M-30,-8 C-10,-14 10,-14 30,-8 C30,20 16,34 0,34 C-16,34 -30,20 -30,-8Z', { teeth: 'M-40,-30 L40,-30 L40,-1 L-40,-1Z', tongue: 34, low: -1 });
    case 'talkC': return open('M0,-9 C11,-9 15,0 14,9 C13,20 7,24 0,24 C-7,24 -13,20 -14,9 C-15,0 -11,-9 0,-9Z', { tongue: 27, tw: 11 });
    case 'tiny': return L([[-13, 0], [0, 5], [13, 0]]);
    case 'smile': return L([[-27, -5], [-12, 7], [0, 10], [12, 7], [27, -5]]);
    case 'flat': return L([[-17, 1], [0, 0], [17, 1]]);
    case 'side': return L([[-4, 5], [12, -1], [28, 4]]);
    case 'smirk': L([[-22, 5], [2, 9], [22, 1], [33, -11]]); return L([[27, -17], [39, -8]], 6);
    case 'wave': return L([[-22, 7], [-11, -4], [0, 4], [11, -4], [22, 7]]);
    case 'wobble': return L([[-30, 3], [-20, -5], [-10, 5], [0, -5], [10, 5], [20, -5], [30, 3]], 7.5);
    case 'grin': return open('M-42,-10 C-16,-2 16,-2 42,-10 C40,20 22,34 0,34 C-22,34 -40,20 -42,-10Z', { teeth: 'M-50,-20 L50,-20 L50,2 C20,12 -20,12 -50,2Z', tongue: 34 });
    case 'teeth': return open('M-38,-4 C-14,4 18,2 43,-14 C42,10 26,23 2,23 C-18,23 -34,14 -38,-4Z', { teeth: 'M-60,-30 L60,-30 L60,40 L-60,40Z', low: 40 });
    case 'grit': open('M-36,-12 C-12,-17 12,-17 36,-12 C42,-4 42,12 36,18 C12,23 -12,23 -36,18 C-42,12 -42,-4 -36,-12Z', { teeth: 'M-60,-30 L60,-30 L60,40 L-60,40Z', low: 40 }); return L([[-36, 3], [0, 4], [36, 3]], 4.5);
    case 'oh': return open('M0,-12 C13,-12 18,0 17,13 C16,27 9,34 0,34 C-9,34 -16,27 -17,13 C-18,0 -13,-12 0,-12Z', { tongue: 35, tw: 14 });
    case 'snore': return open('M0,-3 C8,-3 11,3 10,9 C9,16 5,18 0,18 C-5,18 -9,16 -10,9 C-11,3 -8,-3 0,-3Z');
    case 'scream': return open('M-34,-12 C-12,-20 12,-20 34,-12 C44,22 36,56 0,57 C-36,56 -44,22 -34,-12Z', { teeth: 'M-60,-40 L60,-40 L60,-6 C20,0 -20,0 -60,-6Z', tongue: 50, tw: 28, low: -3 });
    case 'bawl': return open('M-36,14 C-30,-14 30,-14 36,14 C40,34 18,28 0,28 C-18,28 -40,34 -36,14Z', { teeth: 'M-60,-30 L60,-30 L60,0 C20,-4 -20,-4 -60,0Z', tongue: 33, low: 0 });
  }
}
const drop = (x, a, b, k = 1) => { x.save(); x.translate(a, b); x.rotate(-.25); x.scale(k, k); object(x, 'M0,-34 C9,-12 21,2 20,17 C19,31 10,37 0,37 C-10,37 -19,31 -20,17 C-21,2 -9,-12 0,-34Z', '#8FD0F2', { w: 8, span: [-20, 24], in: () => { glow(x, 6, 20, 24, '255,255,255', .6); } }); brush(x, [[-9, 12], [-8, 22], [-1, 28]], 5, '#FFF'); x.restore(); };

const HEAD = 'M-4,-150 C62,-153 118,-122 141,-64 C160,-14 152,54 112,102 C82,136 42,150 -2,149 C-52,148 -98,132 -126,92 C-158,44 -160,-20 -138,-70 C-114,-122 -62,-148 -4,-150Z';
export function drawHead(x, id, o = {}) {
  const c = CAST[id], f0 = FACES[o.expr || 'neutral'], T = o.turn || 0, time = o.time || 0;
  const f = { ...f0 }; if (o.blink && ['oval', 'half', 'slit', 'glare', 'star'].includes(f.eye)) f.eye = 'closed'; if (o.talk) f.mouth = ['', 'talkA', 'talkB', 'talkC'][o.talk] || f.mouth; if (o.sweat) f.sweat = 1; if (o.gloom) f.gloom = 1; if (o.hot != null) f.hot = o.hot;
  const lk = o.look || [0, 0], h = { x, T, s: T * R * .2 };
  x.save(); x.rotate(o.tilt || 0); x.lineJoin = x.lineCap = 'round';
  if (c.hairBack) c.hairBack(h);
  object(x, HEAD, '#FFFCF4', { w: LW, lit: 0, in: () => {
    // airbrushed, not cel: lavender on the shade side, a breath of warmth on the lit side
    glow(x, -185, 110, 170, '140,122,180', .34); glow(x, -30, 225, 150, '140,122,180', .26); glow(x, 130, -60, 170, '255,236,206', .3);
    const top = x.createLinearGradient(0, -150, 0, -30); top.addColorStop(0, 'rgba(110,90,160,.12)'); top.addColorStop(1, 'rgba(110,90,160,0)'); x.fillStyle = top; x.fillRect(-200, -200, 400, 200);
    if (f.hot) { const g = x.createLinearGradient(0, -90, 0, 50); g.addColorStop(0, 'rgba(226,44,40,.62)'); g.addColorStop(1, 'rgba(226,44,40,0)'); x.fillStyle = g; x.fillRect(-200, -200, 400, 260); }
    if (f.gloom) { const g = x.createLinearGradient(0, -130, 0, 60); g.addColorStop(0, 'rgba(48,38,104,.85)'); g.addColorStop(1, 'rgba(48,38,104,0)'); x.fillStyle = g; x.fillRect(-200, -200, 400, 270); }
  } });
  // face: small, close together, slides with the turn
  const fx = T * 62, sp = 37 + (f.eye === 'ring' ? -2 : 0), ey = (o.nod || 0) * 24 + 9;
  if (f.blush || c.blush) for (const s of [-1, 1]) { x.save(); x.translate(fx + s * 72 * (1 - Math.max(0, s * T) * .3), ey + 34); x.scale(1, .55); glow(x, 0, 0, 34, '240,92,104', f.blush ? .6 : .34); x.restore(); for (const k of [-1, 0, 1]) if (f.blush) brush(x, [[fx + s * 72 * (1 - Math.max(0, s * T) * .3) + k * 10 + 3, ey + 28], [fx + s * 72 * (1 - Math.max(0, s * T) * .3) + k * 10 - 3, ey + 40]], 3, 'rgba(206,60,78,.75)'); }
  for (const s of [-1, 1]) {
    const far = Math.max(0, s * T), b = (s > 0 && f.browR) || f.brow, ex = fx + s * sp * (1 - far * .14);
    x.save(); x.translate(ex + lk[0] * 13, ey + lk[1] * 10); x.scale(1 - far * .16, 1); eye(x, f.eye, s, c.lash, lk); x.restore();
    const by = ey - (f.eye === 'ring' ? 36 : 37) + b[0]; x.save(); x.translate(ex + s * 3, by); x.scale(1 - far * .14, 1);
    brush(x, [[-s * 23, b[1] * .9], [0, -b[2]], [s * 25, -b[1] * .9]], c.browW || 12.5, INK, .8, .25); x.restore();
  }
  x.save(); x.translate(fx * 1.06 + lk[0] * 7, ey + 59 + lk[1] * 5); x.scale(1 - Math.abs(T) * .08, 1); mouth(x, f.mouth); x.restore();
  if (c.mole) dot(x, fx + 40, ey + 46, 4.6, INK);
  if (f.tears) for (const s of [-1, 1]) object(x, `M${fx + s * 40 - 11},${ey + 14} C${fx + s * 44 - 14},${ey + 60} ${fx + s * 58 - 16},${ey + 96} ${fx + s * 60 - 16},${ey + 128} L${fx + s * 60 + 14},${ey + 128} C${fx + s * 58 + 12},${ey + 90} ${fx + s * 46 + 12},${ey + 56} ${fx + s * 40 + 11},${ey + 14}Z`, '#9AD6F4', { w: 6, lit: 0 });
  x.save(); const fit = c.fit ?? .74; x.translate(0, -150 * (1 - fit)); x.scale(c.fitX ?? .965, fit); c.hair(h); x.restore();
  if (c.specs) c.specs({ x, fx, ey, sp, T });
  if (f.sweat) drop(x, T > 0 ? -104 : 104, -62 + (time * .9 % 1) * 22, .95);
  x.restore();
}

// ---------------------------------------------------------------- hair. Dark mass first, then painted strands, then a gloss.
const HAIRC = '#221B26';
function strands(x, list, c, w) { list.forEach((p, i) => brush(x, p, w * .8 * (.7 + .3 * ((i * 7) % 3) / 2), c, .1, .1)); }
function mass(h, d, base = HAIRC, paint) { object(h.x, d, base, { w: LW, lit: 0, in: () => { glow(h.x, 70, -150, 170, '128,92,112', .38); if (paint) paint(h.x); } }); }

// ---------------------------------------------------------------- bodies (origin at the hips, +y down)
const bean = (t, b, H) => `M${-t * .5},${-H} C${-t * .96},${-H + 4} ${-t * 1.02},${-H + 56} ${-b * .98},${-H * .42} C${-b * 1.08},-30 ${-b},16 ${-b * .58},18 C${-b * .2},23 ${b * .2},23 ${b * .58},18 C${b},16 ${b * 1.08},-30 ${b * .98},${-H * .42} C${t * 1.02},${-H + 56} ${t * .96},${-H + 4} ${t * .5},${-H}Z`;
const folds = (x, list, c = 'rgba(60,46,92,.42)') => list.forEach(([w, ...p]) => brush(x, p, w, c, .1, .1));
const weave = (x, H, c, step = 9) => { x.strokeStyle = c; x.lineWidth = 1.5; for (let i = -130; i < 130; i += step) { x.beginPath(); x.moveTo(i, -H - 10); x.lineTo(i * 1.06, 30); x.stroke(); } };
const button = (x, a, b, r = 6.5, c = '#E9E4F2') => { dot(x, a, b, r + 2.6, INK); dot(x, a, b, r, c); dot(x, a - 2, b, 1.3, INK); dot(x, a + 2, b, 1.3, INK); };
function idCard(x, bx, H, lace, photo) { // school ID: the most Filipino-student object there is
  for (const s of [-1, 1]) { const p = [[bx + s * 44, -H - 4], [bx + s * 34, -H + 60], [bx + s * 5, -H + 118]]; brush(x, p, 16, INK, 1, 1); brush(x, p, 8.5, lace, 1, 1); stitch(x, p, 'rgba(255,255,255,.75)', 2.4, [5, 9]); }
  object(x, `M${bx - 7},${-H + 112} h14 v16 h-14Z`, '#C9CCD6', { w: 5, lit: 0 });
  x.save(); x.translate(bx, -H + 126); x.rotate(.05);
  object(x, 'M-29,0 h58 q5,0 5,5 v68 q0,5 -5,5 h-58 q-5,0 -5,-5 v-68 q0,-5 5,-5Z', '#FFFFFF', { w: 7, span: [-34, 60], in: () => { fill(x, 'M-40,-4 h80 v19 h-80Z', lace); fill(x, 'M-14,21 h28 v28 h-28Z', '#BFE0F2'); dot(x, 0, 33, 7.5, '#FFF'); dot(x, 0, 29, 7, photo || HAIRC); fill(x, 'M-11,49 q11,-13 22,0Z', '#FFF'); x.fillStyle = '#8A86A0'; x.fillRect(-20, 56, 40, 4); x.fillRect(-13, 65, 26, 4); } });
  x.restore();
}
const collar = (x, bx, H, c = '#FFFFFF') => { for (const s of [-1, 1]) object(x, `M${bx},${-H + 16} L${bx + s * 50},${-H - 10} C${bx + s * 64},${-H + 10} ${bx + s * 66},${-H + 26} ${bx + s * 56},${-H + 44} L${bx + s * 24},${-H + 54}Z`, c, { w: 8, span: s < 0 ? [bx - 70, bx + 60] : [bx - 70, bx + 70], in: () => stitch(x, [[bx + s * 10, -H + 23], [bx + s * 27, -H + 44], [bx + s * 50, -H + 36], [bx + s * 55, -H + 8]], 'rgba(70,56,110,.5)', 2.2, [6, 5]) }); };

// ---------------------------------------------------------------- props (origin in the hand)
export const PROPS = {
  buko(x) { object(x, 'M-46,-40 C-50,-84 50,-84 46,-40 C44,0 22,16 0,16 C-22,16 -44,0 -46,-40Z', '#7DA23E', { w: 8, span: [-50, 50] }); object(x, 'M-28,-66 C-20,-78 20,-78 28,-66 C20,-56 -20,-56 -28,-66Z', '#FBF6E4', { w: 6, lit: 0 }); brush(x, [[6, -62], [16, -118]], 13, INK, 1, 1); brush(x, [[6, -62], [16, -116]], 6, '#E4443A', 1, 1); },
  pen(x) { x.rotate(.5); brush(x, [[0, 34], [0, -58]], 19, INK, 1, 1); brush(x, [[0, 30], [0, -40]], 9, '#2E6FB4', 1, 1); brush(x, [[0, -42], [0, -56]], 9, '#FFF', 1, .4); },
  deck(x) { // a stack of index cards
    x.rotate(-.12); for (let i = 4; i >= 0; i--) object(x, `M${-44 + i * 2.5},${-58 - i * 4} h92 v62 h-92Z`, i ? '#EFE6CE' : PAPER, { w: 5.5, lit: 0 }); x.lineWidth = 3; x.strokeStyle = '#EA7F86'; x.beginPath(); x.moveTo(-40, -42); x.lineTo(44, -42); x.stroke(); x.strokeStyle = '#8FB9E6'; for (const y of [-30, -19, -8]) { x.beginPath(); x.moveTo(-36, y); x.lineTo(40, y); x.stroke(); } },
  card(x) { x.rotate(.08); object(x, 'M-52,-78 h104 v72 h-104Z', '#E9DDBE', { w: 8, span: [-60, 60], in: () => { x.strokeStyle = 'rgba(120,90,60,.35)'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-60, -64 + i * 15); x.lineTo(60, -64 + i * 15); x.stroke(); } } }); },
  mikeycard(x) { x.rotate(-.08); object(x, 'M-78,-112 h156 v104 h-156Z', PAPER, { w: 8, span: [-160, 80], in: () => { x.strokeStyle = '#EA7F86'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(-80, -84); x.lineTo(80, -84); x.stroke(); x.font = '900 42px "Arial Black",Arial'; x.textAlign = 'center'; x.fillStyle = INK; x.fillText('MIKEY', 0, -38, 138); } }); },
  notes(x) { // a notebook held upside down
    object(x, 'M-96,-132 h192 v142 h-192Z', '#3D85CC', { w: 9, span: [-110, 110], in: () => { x.fillStyle = 'rgba(10,20,60,.35)'; x.fillRect(-5, -140, 10, 160); x.save(); x.translate(48, -62); x.rotate(Math.PI); object(x, 'M-36,-24 h72 v48 h-72Z', '#FFF6DC', { w: 5, lit: 0 }); x.font = '900 19px "Arial Black",Arial'; x.textAlign = 'center'; x.fillStyle = INK; x.fillText('NOTES', 0, 7, 64); x.restore(); for (const y of [-112, -92, -72, -52, -32, -12]) dot(x, 0, y, 4, '#E9E4F2'); } }); },
  pad(x) { // one whole pad of paper, guarded like treasure
    x.rotate(-.1); x.scale(.74, .74); object(x, 'M-74,-120 L76,-120 L78,74 L-72,74Z', '#E8DCBE', { w: 9, span: [-90, 90] });
    object(x, 'M-72,-122 L72,-122 L73,66 L-72,66Z', PAPER, { w: 7, span: [-120, 80], in: () => { x.lineWidth = 2.8; for (let i = 0; i < 9; i++) { x.strokeStyle = '#8FB9E6'; x.beginPath(); x.moveTo(-80, -76 + i * 16); x.lineTo(80, -76 + i * 16); x.stroke(); } x.strokeStyle = '#EA7F86'; x.beginPath(); x.moveTo(-44, -130); x.lineTo(-44, 80); x.stroke(); } });
    object(x, 'M-76,-136 h152 v30 h-152Z', '#D8382F', { w: 8, span: [-90, 80], in: () => { stitch(x, [[-70, -114], [70, -114]], '#FFD9A8', 3, [10, 8]); } });
  },
  fan(x) { // abaniko (woven palm fan)
    x.rotate(-.28); x.scale(.86, .86); brush(x, [[0, 46], [0, -30]], 22, INK, 1, 1); brush(x, [[0, 42], [0, -30]], 10, '#9A5B27', 1, 1);
    object(x, 'M0,-12 C-58,-22 -92,-72 -78,-118 C-66,-156 -30,-176 0,-196 C30,-176 66,-156 78,-118 C92,-72 58,-22 0,-12Z', '#E3B45C', { w: 9, span: [-90, 90], in: () => { x.lineWidth = 3; for (let i = -14; i < 15; i++) { x.strokeStyle = i % 2 ? 'rgba(140,82,30,.6)' : 'rgba(255,236,176,.7)'; x.beginPath(); x.moveTo(i * 15 - 110, -210); x.lineTo(i * 15 + 110, 10); x.moveTo(i * 15 + 110, -210); x.lineTo(i * 15 - 110, 10); x.stroke(); } fill(x, 'M0,-146 L32,-104 L0,-62 L-32,-104Z', '#C8352E'); fill(x, 'M0,-126 L17,-104 L0,-82 L-17,-104Z', '#F2C24A'); } });
    object(x, 'M-13,-34 h26 v26 h-26Z', '#C8352E', { w: 6, lit: 0 });
  },
  megaphone(x) { x.rotate(-.12); object(x, 'M-22,-16 L30,-22 L100,-58 L100,50 L30,14 L-22,10Z', '#E4443A', { w: 9, lit: 0, in: () => { fill(x, 'M-30,-6 L110,-24 L110,-70 L-30,-30Z', 'rgba(255,190,160,.45)'); fill(x, 'M62,-70 h16 v140 h-16Z', '#FFF'); } }); object(x, 'M100,-62 C114,-58 118,-30 118,-4 C118,24 114,50 100,54 C90,30 90,-40 100,-62Z', '#FFD9C8', { w: 8, lit: 0 }); object(x, 'M4,10 h18 l4,36 h-18Z', '#3A3442', { w: 7, lit: 0 }); }
};

// ---------------------------------------------------------------- the cast
export const CAST = {
  carlo: { name: 'Carlo', fit: .74, leg: 262, t: 92, b: 98, H: 258, pose: { expr: 'worry', turn: .34, armL: [[-104, -150], [-92, -60]], armR: [[128, -176], [66, -196]], handR: 'grip' },
    hair({ x, s }) {
      mass({ x }, `M-40,-146 C-58,-196 -28,-226 8,-214 C-12,-206 -8,-190 6,-178 C16,-204 44,-210 60,-196 C42,-190 38,-172 42,-144Z`, HAIRC, () => strands(x, [[[-18, -146], [-32, -180], [-10, -204]], [[24, -148], [24, -178], [44, -194]]], '#8A6A78', 4));
      mass({ x }, `M-154,8 C-172,-70 -140,-150 -62,-172 C18,-190 106,-166 140,-104 C158,-70 162,-30 152,6 C140,-18 132,-44 118,-58 C${84 + s},-50 ${30 + s},-62 ${-12 + s},-92 C${-34 + s},-74 -84,-58 -116,-56 C-134,-42 -146,-14 -154,8Z`, HAIRC, () => {
        strands(x, [[[-12 + s, -96], [-60, -130], [-118, -108], [-146, -46]], [[-10 + s, -108], [-50, -148], [-104, -138], [-140, -80]], [[-18 + s, -84], [-62, -98], [-112, -78], [-136, -36]], [[-6 + s, -100], [40, -108], [98, -92], [140, -32]], [[-4 + s, -112], [44, -134], [104, -120], [146, -56]], [[2 + s, -92], [52, -80], [96, -72], [124, -62]], [[-4, -126], [36, -158], [90, -146]]], '#5E4654', 5);
        strands(x, [[[22, -146], [64, -148], [104, -120]], [[34, -130], [72, -130], [110, -100]], [[-104, -128], [-82, -148], [-52, -156]]], '#B795A2', 5); });
    },
    back({ x, H }) { object(x, `M-78,${-H + 20} C-128,${-H + 24} -140,-150 -134,-70 C-130,-34 -104,-24 -70,-28 L80,-28 C112,-24 130,-40 132,-78 C136,-150 126,${-H + 26} 78,${-H + 20}Z`, '#2E6FB4', { span: [-140, 140], in: () => { folds(x, [[6, [-126, -150], [-118, -110], [-124, -70]], [6, [124, -150], [116, -110], [122, -70]]], 'rgba(12,28,70,.7)'); } }); },
    body({ x, bx, H, d }) {
      object(x, d, '#F6F5FB', { w: LW, in: () => { weave(x, H, 'rgba(120,110,170,.13)'); fill(x, 'M-140,-16 h280 v60 h-280Z', '#2B3C6B'); x.fillStyle = INK; x.fillRect(-140, -22, 280, 7); weave(x, 14, 'rgba(255,255,255,.1)', 7);
        x.fillStyle = 'rgba(96,84,150,.2)'; x.fillRect(bx - 15, -H, 7, H - 18); brush(x, [[bx - 8, -H + 20], [bx - 9, -24]], 4, INK, 1, 1); stitch(x, [[bx + 11, -H + 30], [bx + 11, -24]], 'rgba(70,56,110,.4)', 2.2);
        folds(x, [[9, [-92, -104], [-62, -90], [-40, -96]], [8, [-86, -58], [-56, -46], [-30, -54]], [7, [88, -62], [58, -44], [34, -48]], [6, [-70, -30], [-48, -36], [-30, -28]]]);
        x.save(); x.translate(bx * .6 + 56, -116); object(x, 'M-21,-25 h42 v42 l-21,13 l-21,-13Z', '#F6F5FB', { w: 5.5, lit: 0, in: () => { fill(x, 'M-11,-13 h22 v14 q-11,17 -22,0Z', '#2E6FB4'); dot(x, 0, -4, 4.5, '#FFD45A'); } }); x.restore(); } });
      for (const s of [-1, 1]) { const p = [[s * 62, -H + 2], [s * 76, -H + 70], [s * 78, -H + 130], [s * 88, -78]]; brush(x, p, 31, INK, 1, 1); brush(x, p, 18, '#3D85CC', 1, 1); stitch(x, p.map(([a, b]) => [a - 5, b]), '#CFE6F8', 2.4); object(x, `M${s * 77 - 13},-128 h26 v15 h-26Z`, '#D9DCE6', { w: 5, lit: 0 }); }
      idCard(x, bx, H, '#2E6FB4'); collar(x, bx, H);
    } },

  bea: { name: 'Bea', fit: .76, leg: 250, t: 84, b: 92, H: 236, lash: 1, pose: { expr: 'deadpan', turn: -.3, armL: [[-126, -104], [-70, -58]], armR: [[122, -96], [44, -26]], prop: { name: 'pad', at: [-14, -42] } },
    hairBack({ x }) { object(x, 'M70,-136 C120,-212 222,-190 232,-92 C240,-12 196,44 206,112 C168,98 142,56 148,2 C152,-42 132,-76 92,-98Z', '#2B1D26', { w: LW * .85, lit: 0, in: () => { strands(x, [[[96, -128], [170, -144], [204, -66], [182, 20], [194, 92]], [[100, -116], [158, -116], [182, -50], [164, 20], [178, 80]], [[104, -140], [184, -170], [220, -82], [198, 10]]], '#664250', 6); strands(x, [[[150, -156], [196, -138], [212, -84]], [[142, -138], [178, -120], [192, -76]]], '#C08C94', 5.5); } }); },
    hair({ x, s }) {
      mass({ x }, `M-150,42 C-178,-50 -150,-146 -64,-170 C20,-190 104,-166 138,-106 C160,-64 164,0 148,44 C138,14 138,-22 124,-52 C${104 + s * .5},-66 ${84 + s},-84 ${70 + s},-104 C${40 + s},-72 ${-50 + s},-62 -118,-60 C-134,-26 -140,8 -150,42Z`, '#2B1D26', () => {
        strands(x, [[[68 + s, -108], [20, -88], [-50, -70], [-116, -60]], [[70 + s, -120], [10, -118], [-70, -100], [-132, -50]], [[74 + s, -132], [0, -146], [-92, -128], [-144, -44]], [[80 + s, -108], [106, -90], [128, -50], [142, 6]], [[84 + s, -122], [122, -96], [144, -42]], [[60 + s, -98], [0, -72], [-60, -60]]], '#664250', 5.5);
        strands(x, [[[-112, -116], [-72, -144], [-20, -156]], [[-100, -98], [-58, -124], [-4, -136]]], '#C08C94', 6); });
      x.save(); x.translate(100, -126); x.rotate(.72); object(x, 'M-34,-15 C-20,-27 22,-27 34,-13 C40,4 32,20 18,21 C0,27 -22,25 -33,15 C-40,4 -40,-6 -34,-15Z', '#F2B930', { w: 8, span: [-36, 36], in: () => folds(x, [[5, [-18, -24], [-14, 0], [-20, 24]], [5, [-2, -24], [2, 0], [-2, 26]], [5, [14, -24], [17, 0], [13, 24]]], 'rgba(140,74,10,.7)') }); x.restore();
    },
    body({ x, bx, H, d }) {
      object(x, d, '#F6F5FB', { w: LW, in: () => { weave(x, H, 'rgba(120,110,170,.13)'); folds(x, [[8, [-84, -120], [-56, -108], [-36, -114]], [8, [82, -120], [58, -104], [34, -110]]]); } });
      pleats(x, 92, -74, 62, '#2B3C6B'); collar(x, bx, H, '#2F4379');
      for (const s of [-1, 1]) brush(x, [[bx + s * 17, -H + 34], [bx + s * 32, -H + 42], [bx + s * 47, -H + 34]], 3.4, '#E7EBF8', 1, 1);
      object(x, `M${bx - 2},${-H + 48} C${bx - 16},${-H + 70} ${bx - 24},${-H + 92} ${bx - 26},${-H + 112} L${bx - 8},${-H + 104} L${bx},${-H + 64} L${bx + 12},${-H + 106} L${bx + 28},${-H + 106} C${bx + 24},${-H + 84} ${bx + 14},${-H + 66} ${bx + 4},${-H + 48}Z`, '#D8382F', { w: 7, lit: 0 });
      object(x, `M${bx},${-H + 50} C${bx - 16},${-H + 28} ${bx - 44},${-H + 30} ${bx - 42},${-H + 50} C${bx - 44},${-H + 70} ${bx - 16},${-H + 70} ${bx},${-H + 54} C${bx + 16},${-H + 70} ${bx + 44},${-H + 70} ${bx + 42},${-H + 50} C${bx + 44},${-H + 30} ${bx + 16},${-H + 28} ${bx},${-H + 50}Z`, '#E4493D', { w: 7, lit: 0, in: () => glow(x, bx + 20, -H + 42, 26, '255,210,180', .6) }); dot(x, bx, -H + 52, 9, INK); dot(x, bx, -H + 52, 5, '#E4493D');
    } },

  mikey: { name: 'Mikey', fit: .86, leg: 272, t: 92, b: 96, H: 250, browW: 15, slippers: '#2E8F6A', pose: { expr: 'smug', turn: .42, armL: [[-146, -128], [-84, -46]], armR: [[134, -150], [176, -232]], handR: 'peace', legs: 'cool' },
    hair({ x, s }) {
      const tips = [[-156, -4], [-196, -38], [-164, -66], [-204, -118], [-146, -118], [-150, -182], [-92, -162], [-62, -226], [-18, -176], [44, -234], [58, -170], [128, -196], [118, -138], [190, -132], [154, -82], [188, -42], [154, -2]].map(([a, b]) => { const q = Math.hypot(a, b), k = q > 160 ? (152 + (q - 152) * .62) / q : 1; return [a * k, b * k]; }), fr = [[136, -50], [108 + s, -88], [84 + s, -56], [52 + s, -98], [22 + s, -54], [-14 + s, -98], [-48 + s, -56], [-82 + s, -92], [-118, -50], [-140, -50]];
      mass({ x }, 'M' + tips.map((p) => p.join(',')).join(' L') + ' L' + fr.map((p) => p.join(',')).join(' L') + 'Z', '#1E1A26', () => {
        strands(x, [[-196, -38], [-204, -118], [-150, -182], [-62, -226], [44, -234], [128, -196], [190, -132], [188, -42]].map(([a, b]) => [a * .86, b * .86]).flatMap(([a, b]) => [[[a * .92, b * .95], [a * .66, b * .72 - 14], [a * .36, b * .42 - 46]], [[a * .86 + 12, b * .9 + 4], [a * .6 + 12, b * .66 - 10], [a * .34 + 8, b * .4 - 46]]]), '#524A66', 6);
        strands(x, [[84 + s, -56], [22 + s, -54], [-48 + s, -56]].map(([a, b]) => [[a, b], [a - 4, b - 44], [a + 10, b - 92]]), '#524A66', 7);
        strands(x, [[[44, -182], [44, -158], [38, -134]], [[104, -158], [90, -136], [74, -118]], [[-48, -176], [-42, -152], [-26, -130]]], '#8A80A8', 4.5); });
    },
    body({ x, bx, H, d }) {
      object(x, d, '#F6F5FB', { w: LW, in: () => { weave(x, H, 'rgba(120,110,170,.13)');
        const tee = `M${bx - 42},${-H - 8} C${bx - 32},-160 ${bx - 44},-70 ${bx - 52},30 L${bx + 48},30 C${bx + 38},-70 ${bx + 32},-160 ${bx + 42},${-H - 8}Z`; object(x, tee, '#EDA92D', { w: 8, span: [bx - 60, bx + 60], in: () => { weave(x, H, 'rgba(130,60,0,.12)', 6); folds(x, [[7, [bx - 44, -40], [bx - 10, -28], [bx + 26, -38]], [6, [bx - 46, -70], [bx - 20, -62], [bx, -68]]], 'rgba(140,66,10,.6)'); } });
        // hand-printed jeepney on the tee
        x.save(); x.translate(bx, -118); x.scale(.82, .82); object(x, 'M-40,16 V-12 Q-40,-24 -28,-24 H18 Q28,-24 32,-10 L42,-4 V16Z', '#D8382F', { w: 5, lit: 0, in: () => { x.fillStyle = '#BFE6F2'; for (const a of [-32, -14, 4]) x.fillRect(a, -17, 13, 13); x.fillStyle = '#FFF'; x.fillRect(-50, 2, 100, 5); x.fillStyle = '#2E6FB4'; x.fillRect(-50, 8, 100, 5); } }); for (const a of [-22, 22]) { dot(x, a, 18, 11, INK); dot(x, a, 18, 5, '#E9E4F2'); } x.restore();
        folds(x, [[9, [-92, -100], [-70, -86], [-56, -90]], [8, [-88, -46], [-68, -36], [-56, -42]], [9, [90, -100], [66, -84], [50, -88]]]);
        stitch(x, [[bx - 54, -H + 60], [bx - 50, -100], [bx - 62, 10]], 'rgba(70,56,110,.5)', 2.4); stitch(x, [[bx + 53, -H + 60], [bx + 48, -100], [bx + 60, 10]], 'rgba(70,56,110,.5)', 2.4);
        fill(x, 'M-140,-2 h86 l4,40 h-90Z', '#2B3C6B'); fill(x, 'M140,-2 h-78 l-6,40 h90Z', '#2B3C6B'); } });
      [-150, -96, -42].forEach((y) => button(x, bx - 62 - (y + 150) * -.04, y)); collar(x, bx, H);
      // face towel on the shoulder
      const tw = `M38,${-H - 16} C62,${-H - 26} 92,${-H - 12} 98,${-H + 16} C106,${-H + 60} 104,${-H + 96} 100,${-H + 128} L44,${-H + 130} C50,${-H + 80} 44,${-H + 30} 38,${-H - 16}Z`;
      object(x, tw, '#FDFBF2', { w: 8, span: [20, 120], in: () => { x.fillStyle = '#3F87CE'; x.fillRect(30, -H + 98, 90, 8); x.fillRect(30, -H + 111, 90, 4); for (let i = 0; i < 46; i++) dot(x, 46 + (i * 23) % 56, -H - 6 + (i * 37) % 98, 1.6, 'rgba(120,110,150,.45)'); folds(x, [[6, [62, -H - 6], [72, -H + 40], [68, -H + 88]]]); } });
      for (let i = 0; i < 7; i++) brush(x, [[49 + i * 8, -H + 130], [48 + i * 8, -H + 141]], 4.5, INK, 1, .4);
    } },

  pres: { name: 'Pres', fit: .82, leg: 214, t: 80, b: 90, H: 216, lash: 1, pose: { expr: 'angry', turn: .3, armL: [[-140, -122], [-104, -84]], armR: [[132, -84], [206, -112]], prop: { name: 'megaphone', at: [206, -122] } },
    hairBack({ x }) { for (const s of [-1, 1]) { for (let i = 3; i >= 0; i--) { x.save(); x.translate(s * (150 + i * 5), 34 + i * 42); x.rotate(s * .2); object(x, `M0,-32 C26,-30 ${36 - i * 3},-8 ${32 - i * 3},10 C26,28 10,30 0,24 C-10,30 -26,28 ${-32 + i * 3},10 C${-36 + i * 3},-8 -26,-30 0,-32Z`, '#271C24', { w: 9, lit: 0, in: () => strands(x, [[[-18, -16], [-14, 4], [0, 18]], [[18, -16], [14, 4], [0, 18]], [[-8, -24], [-5, -4], [0, 8]], [[8, -24], [6, -4], [0, 8]]], '#7A5664', 4.5) }); x.restore(); } x.save(); x.translate(s * 170, 192); object(x, 'M-19,-12 h38 v20 h-38Z', '#E4493D', { w: 7, lit: 0 }); brush(x, [[-8, 12], [-12, 30], [-8, 42]], 13, INK, .9, .1); brush(x, [[6, 12], [9, 28], [5, 40]], 13, INK, .9, .1); x.restore(); } },
    hair({ x, s }) {
      mass({ x }, `M-156,40 C-178,-60 -142,-156 -50,-170 C20,-182 108,-164 140,-100 C160,-58 166,-4 152,40 C144,8 136,-30 116,-56 C${80 + s},-68 ${40 + s},-84 ${4 + s},-112 C${-34 + s},-82 -78,-64 -118,-54 C-138,-30 -148,8 -156,40Z`, '#271C24', () => strands(x, [[[2 + s, -116], [-50, -92], [-110, -68], [-146, 0]], [[0 + s, -132], [-64, -118], [-128, -78], [-152, -10]], [[8 + s, -116], [56, -90], [112, -68], [144, 0]], [[10 + s, -132], [72, -116], [126, -78], [150, -10]]], '#70505E', 5.5));
      const band = [[-146, -78], [-104, -146], [-34, -176], [42, -176], [108, -142], [146, -74]]; brush(x, band, 40, INK, 1, 1); brush(x, band, 25, '#E4493D', 1, 1); brush(x, [[10, -184], [66, -172], [112, -142]], 6, '#FFC0A8'); stitch(x, band.map(([a, b]) => [a * .965, b * .965]), 'rgba(90,10,20,.5)', 2.6);
    },
    specs({ x, fx, ey, sp, T }) { for (const s of [-1, 1]) { const far = Math.max(0, s * T), cx = fx + s * (sp + 5) * (1 - far * .1); x.lineWidth = 12; x.strokeStyle = INK; x.beginPath(); x.ellipse(cx, ey + 2, 36 * (1 - far * .12), 36, 0, 0, TAU); x.fillStyle = 'rgba(190,226,255,.2)'; x.fill(); x.stroke(); x.lineWidth = 5; x.strokeStyle = '#D8382F'; x.stroke(); brush(x, [[cx + 8, ey - 20], [cx + 22, ey - 8]], 5, 'rgba(255,255,255,.95)'); } brush(x, [[fx - 84, ey - 4], [-142, ey - 14]], 8, INK, 1, 1); brush(x, [[fx + 76, ey - 4], [146, ey - 14]], 8, INK, 1, 1); },
    body({ x, bx, H, d }) {
      object(x, d, '#F6F5FB', { w: LW, in: () => weave(x, H, 'rgba(120,110,170,.13)') }); pleats(x, 90, -66, 60, '#2B3C6B'); collar(x, bx, H, '#2F4379');
      object(x, `M72,${-H + 4} L96,${-H + 44} L-74,-36 L-98,-70Z`, '#C8302A', { w: 8, lit: 0, in: () => { brush(x, [[78, -H + 10], [-92, -62]], 4, '#FFD45A', 1, 1); brush(x, [[92, -H + 38], [-78, -42]], 4, '#FFD45A', 1, 1); x.save(); x.translate(2, -H * .57); x.rotate(-.5); x.font = '900 27px "Arial Black",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFF6DC'; x.fillText('PRESIDENT', 0, 0, 132); x.restore(); } });
      x.save(); x.translate(-70, -36); for (let i = 0; i < 10; i++) { x.rotate(TAU / 10); dot(x, 0, -22, 10, INK); } for (let i = 0; i < 10; i++) { x.rotate(TAU / 10); dot(x, 0, -21, 6.5, '#FFD45A'); } dot(x, 0, 0, 20, INK); dot(x, 0, 0, 15, '#FFF6DC'); x.fillStyle = '#C8302A'; x.font = '900 21px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('#1', 0, 1); x.restore();
    } },

  jun: { name: 'Jun', fit: .74, leg: 330, t: 92, b: 96, H: 290, browW: 16, pose: { expr: 'sleepy', turn: -.24, tilt: .16, armL: [[-112, -150], [-100, -44]], armR: [[116, -146], [102, -40]], zzz: 1 },
    hair({ x, s }) { mass({ x }, `M-154,-6 C-162,-56 -158,-120 -134,-176 C-116,-206 -98,-196 -84,-206 C-66,-216 -54,-200 -36,-212 C-18,-222 0,-204 20,-214 C40,-222 54,-204 74,-212 C96,-220 120,-204 134,-170 C154,-120 160,-56 152,-6 C144,-24 138,-44 130,-60 L112,-56 L104,-88 L${78 + s},-70 L${62 + s},-98 L${34 + s},-76 L${16 + s},-102 L${-10 + s},-78 L${-30 + s},-102 L${-54 + s},-76 L${-72 + s},-96 L-102,-70 L-116,-84 L-128,-54 C-140,-40 -148,-24 -154,-6Z`, '#1F1B24', () => { strands(x, [...Array(13)].map((_, i) => { const a = -126 + i * 21; return [[a, -78 - (i % 2) * 8], [a * 1.02, -140], [a * .98 + 4, -196]]; }), '#4E4658', 5.5); strands(x, [...Array(5)].map((_, i) => [[34 + i * 19, -122], [37 + i * 19, -156], [36 + i * 18, -188]]), '#9A8FAE', 5); for (const s2 of [-1, 1]) for (let i = 0; i < 12; i++) dot(x, s2 * (128 + (i * 5) % 18), -14 - (i * 9) % 60, 2.4, '#4E4658'); }); },
    body({ x, bx, H, d }) {
      object(x, d, '#1F8A5B', { w: LW, in: () => { weave(x, H, 'rgba(0,40,20,.16)', 6); for (const s of [-1, 1]) { brush(x, [[s * 92, -H], [s * 84, -150], [s * 92, 30]], 30, '#F6F5FB', 1, 1); brush(x, [[s * 92, -H], [s * 84, -150], [s * 92, 30]], 9, '#F2B930', 1, 1); } x.save(); x.translate(bx, -108); x.textAlign = 'center'; x.fillStyle = '#FFF6DC'; x.font = '900 46px "Arial Black",Arial'; x.fillText('P.E.', 0, 4, 96); x.fillStyle = '#F2B930'; x.fillRect(-44, 14, 88, 5); x.restore(); folds(x, [[9, [-74, -52], [-40, -36], [-4, -46]], [8, [70, -60], [40, -44], [18, -50]]], 'rgba(0,44,30,.6)'); fill(x, 'M-140,-14 h280 v60 h-280Z', '#14583C'); brush(x, [[-120, -14], [0, -8], [120, -14]], 7, INK, 1, 1); brush(x, [[bx - 6, -8], [bx - 12, 14]], 5, '#FFF6DC', 1, .6); brush(x, [[bx + 6, -8], [bx + 14, 12]], 5, '#FFF6DC', 1, .6); } });
      // neck pillow: he came prepared
      object(x, `M${bx - 100},${-H + 20} C${bx - 118},${-H - 28} ${bx - 60},${-H - 46} ${bx},${-H - 40} C${bx + 60},${-H - 46} ${bx + 118},${-H - 28} ${bx + 100},${-H + 20} C${bx + 92},${-H + 62} ${bx + 44},${-H + 66} ${bx + 18},${-H + 52} C${bx + 8},${-H + 40} ${bx - 8},${-H + 40} ${bx - 18},${-H + 52} C${bx - 44},${-H + 66} ${bx - 92},${-H + 62} ${bx - 100},${-H + 20}Z`, '#5B6FC0', { w: 10, span: [-110, 110], in: () => { for (const [a, b, r] of [[-70, 14, 8], [-40, 38, 6], [62, 34, 8], [84, 6, 5], [-88, 34, 4], [36, 46, 4]]) { dot(x, bx + a, -H + b, r, '#FFE28A'); dot(x, bx + a + r * .5, -H + b - r * .3, r * .85, '#5B6FC0'); } folds(x, [[5, [bx - 24, -H + 54], [bx - 40, -H + 34], [bx - 44, -H + 14]], [5, [bx + 24, -H + 54], [bx + 40, -H + 34], [bx + 44, -H + 14]]], 'rgba(20,20,70,.6)'); } });
    } },

  maam: { name: "Ma'am Santos", fit: .78, leg: 238, t: 94, b: 112, H: 262, lash: 1, mole: 1, pose: { expr: 'suspicious', turn: -.3, armL: [[-146, -104], [-206, -150]], armR: [[154, -124], [98, -58]], prop: { name: 'fan', at: [-208, -158] } },
    hairBack({ x }) { const pen = [[-72, -236], [104, -190]]; object(x, 'M-58,-150 C-82,-204 -44,-250 8,-250 C62,-250 92,-206 68,-150Z', '#3A2730', { w: LW * .85, lit: 0, in: () => { strands(x, [[[-36, -156], [-46, -206], [4, -234], [50, -206], [38, -166], [2, -164], [-14, -186], [6, -204]], [[-20, -152], [-30, -196], [4, -220]]], '#86606A', 6); strands(x, [[[14, -240], [48, -228], [62, -198]]], '#D0A4A4', 6); } }); brush(x, pen, 23, INK, 1, 1); brush(x, pen, 11, '#F2B930', 1, 1); brush(x, [[94, -193], [112, -188]], 23, INK, 1, 1); brush(x, [[97, -192], [110, -189]], 12, '#EE8A95', 1, 1); },
    hair({ x, s }) { mass({ x }, `M-154,30 C-176,-56 -146,-150 -52,-168 C30,-184 110,-160 140,-100 C158,-60 162,-10 150,30 C142,0 136,-32 122,-54 C${92 + s},-58 ${62 + s},-78 ${46 + s},-108 C${10 + s},-78 -66,-60 -120,-58 C-138,-24 -146,4 -154,30Z`, '#3A2730', () => { strands(x, [[[44 + s, -112], [-10, -80], [-70, -60], [-122, -56]], [[46 + s, -126], [-20, -110], [-90, -86], [-142, -20]], [[50 + s, -138], [-20, -144], [-104, -118], [-148, -30]], [[52 + s, -112], [84, -82], [124, -62], [144, 0]], [[56 + s, -126], [110, -104], [146, -40]]], '#80596A', 5.5); strands(x, [[[-108, -114], [-66, -142], [-12, -152]], [[-118, -88], [-84, -116], [-40, -130]]], '#D0A4A4', 5.5); strands(x, [[[118, -84], [134, -56], [142, -26]], [[112, -76], [126, -50], [134, -20]]], '#D9D4E0', 5); }); },
    body({ x, bx, H, d, live }) {
      object(x, d, '#14837E', { w: LW, in: () => { weave(x, H, 'rgba(0,40,50,.16)', 7); fill(x, 'M-160,-46 C-60,-34 60,-34 160,-46 V60 H-160Z', '#3A2B52'); brush(x, [[-150, -46], [0, -36], [150, -46]], 8, INK, 1, 1); weave(x, 40, 'rgba(255,255,255,.07)', 8);
        // calado embroidery panel, barong style
        for (const s of [-1, 1]) { stitch(x, [[bx + s * 40, -H + 30], [bx + s * 36, -54]], '#F3DFA8', 3, [7, 6]); for (let i = 0; i < 4; i++) { const cx = bx + s * 62, cy = -H + 74 + i * 37; for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - Math.PI / 2; dot(x, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, 5, '#F3DFA8'); } dot(x, cx, cy, 4, '#E4693D'); brush(x, [[cx, cy + 14], [cx + s * 9, cy + 20], [cx + s * 3, cy + 26]], 4.5, '#A9DBC0'); } }
        folds(x, [[9, [-104, -96], [-80, -80], [-66, -84]], [9, [106, -100], [84, -82], [70, -86]]], 'rgba(0,36,50,.6)'); } });
      [-140, -100, -66].forEach((y) => button(x, bx, y, 5.5, '#F3DFA8')); collar(x, bx, H, '#1B9A93');
      const beads = [[bx - 44, -H + 22], [bx - 26, -H + 58], [bx, -H + 70], [bx + 26, -H + 58], [bx + 44, -H + 22]]; curve(beads, 4).forEach(([a, b]) => { dot(x, a, b, 9.5, INK); dot(x, a, b, 6.2, '#FFF3DC'); dot(x, a + 2, b - 2, 2, '#FFF'); });
      // the dreaded class record
      if (!live) { x.save(); x.translate(94, -86); x.rotate(.14); object(x, 'M-40,-56 h74 q8,0 8,8 v98 q0,8 -8,8 h-74Z', '#7C2A35', { w: 9, span: [-60, 60], in: () => { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(-42, -60, 13, 130); } }); object(x, 'M-16,-34 h42 v28 h-42Z', '#FFF6DC', { w: 5, lit: 0 }); x.font = '900 12px Arial'; x.textAlign = 'center'; x.fillStyle = INK; x.fillText('CLASS', 5, -22); x.fillText('RECORD', 5, -10, 38); x.restore(); }
    } }
};
// Background classmates: pick a number, always the same person. Four hairstyles, two uniforms, four hair colours.
const XH = [['#2A2026', '#665060'], ['#3B2620', '#83604E'], ['#1E1F2C', '#4D5370'], ['#33202C', '#744E62']];
const XHAIR = {
  bob: { back: ({ x }, c) => object(x, 'M-140,-70 C-196,0 -196,90 -150,136 C-90,160 90,160 150,136 C196,90 196,0 140,-70Z', c[0], { w: 11, lit: 0 }),
    front: (h, c) => mass(h, `M-168,70 C-184,-50 -150,-166 0,-172 C150,-166 184,-50 168,70 C150,60 140,10 132,-40 C${60 + h.s},-54 ${-60 + h.s},-54 -132,-40 C-140,10 -150,60 -168,70Z`, c[0], () => strands(h.x, [-110, -70, -30, 10, 50, 90].map((a) => [[a * 1.1 + h.s, -50], [a, -100], [a * .5, -158]]), c[1], 5.5)) },
  curly: { front: (h, c) => { let d = 'M-158,-10'; const p = [[-176, -60], [-158, -116], [-108, -158], [-50, -184], [12, -190], [72, -178], [126, -146], [166, -96], [174, -40], [154, 0]]; p.forEach(([a, b], i) => { const q = i ? p[i - 1] : [-158, -10]; d += ` C${q[0] * 1.2},${q[1] * 1.14 - 14} ${a * 1.2},${b * 1.14 - 14} ${a},${b}`; }); d += ` C138,-20 134,-44 112,-50 C${90 + h.s},-84 ${60 + h.s},-40 ${40 + h.s},-66 C${20 + h.s},-92 ${-10 + h.s},-44 ${-34 + h.s},-68 C${-56 + h.s},-90 ${-80 + h.s},-44 -112,-52 C-136,-44 -140,-24 -158,-10Z`; mass(h, d, c[0], () => { for (let i = 0; i < 15; i++) { const a = -130 + (i * 53) % 262, b = -92 - (i * 37) % 74; brush(h.x, [[a - 12, b], [a - 4, b - 13], [a + 9, b - 6], [a + 4, b + 6]], 5.5, c[1]); } }); } },
  crop: { front: (h, c) => mass(h, `M-154,4 C-174,-80 -138,-168 -30,-178 C80,-188 152,-140 158,-60 C160,-34 156,-14 150,4 C142,-24 136,-48 124,-62 L${92 + h.s},-92 L${64 + h.s},-70 L${36 + h.s},-98 L${6 + h.s},-72 L${-26 + h.s},-100 L${-60 + h.s},-70 L-96,-88 L-122,-56 C-138,-40 -146,-20 -154,4Z`, c[0], () => strands(h.x, [-120, -84, -46, -8, 30, 70, 110].map((a) => [[a + h.s * .7, -82], [a * .9 + 12, -124], [a * .62 + 26, -168]]), c[1], 5.5)) },
  long: { back: ({ x }, c) => object(x, 'M-130,-80 C-196,20 -190,150 -166,236 C-120,250 -80,236 -60,200 L60,200 C80,236 120,250 166,236 C190,150 196,20 130,-80Z', c[0], { w: 11, lit: 0, in: () => strands(x, [-148, -126, 126, 148].map((a) => [[a * .9, 0], [a * 1.06, 110], [a, 220]]), c[1], 6) }),
    front: (h, c) => mass(h, `M-158,50 C-180,-60 -144,-166 0,-172 C144,-166 180,-60 158,50 C146,10 138,-30 118,-60 C${70 + h.s},-72 ${30 + h.s},-96 ${6 + h.s},-126 C${-20 + h.s},-96 ${-70 + h.s},-72 -118,-60 C-138,-30 -146,10 -158,50Z`, c[0], () => strands(h.x, [-1, 1].flatMap((k) => [[[4 + h.s, -130], [k * 66, -98], [k * 128, -54]], [[4 + h.s, -144], [k * 78, -122], [k * 142, -40]], [[4, -156], [k * 70, -144], [k * 132, -84]]]), c[1], 5.5)) }
};
[['bob', 1], ['curly', 0], ['long', 1], ['crop', 0], ['curly', 1], ['crop', 0], ['bob', 1], ['curly', 0], ['long', 1], ['crop', 0], ['bob', 1], ['crop', 0]].forEach(([hair, girl], i) => {
  const col = XH[(i * 3 + 1) % 4], k = XHAIR[hair], H = 226 + (i * 17) % 36;
  CAST['x' + i] = { name: 'classmate ' + i, extra: 1, fit: { bob: .84, curly: .76, crop: .74, long: .82 }[hair], leg: 250 + (i * 23) % 50, t: girl ? 82 : 90, b: girl ? 90 : 96, H, lash: girl, browW: girl ? 11 : 14, pose: { armL: [[-120, -110], [-96, -36]], armR: [[120, -110], [96, -36]] },
    hairBack: k.back && ((h) => k.back(h, col)), hair: (h) => k.front(h, col),
    body: ({ x, bx, H: h, d }) => {
      object(x, d, '#F6F5FB', { w: LW, in: () => { weave(x, h, 'rgba(120,110,170,.13)'); if (!girl) { fill(x, 'M-140,-16 h280 v60 h-280Z', '#2B3C6B'); x.fillStyle = INK; x.fillRect(-140, -22, 280, 7); brush(x, [[bx - 2, -h + 20], [bx - 2, -24]], 4, INK, 1, 1); } folds(x, [[8, [-86, -96], [-58, -84], [-38, -90]], [8, [86, -70], [58, -54], [36, -60]]]); } });
      if (girl) { pleats(x, 90, -68, 60, '#2B3C6B'); collar(x, bx, h, '#2F4379'); object(x, `M${bx - 8},${-h + 36} L${bx - 17},${-h + 108} L${bx},${-h + 126} L${bx + 17},${-h + 108} L${bx + 8},${-h + 36}Z`, '#2F4379', { w: 6, lit: 0 }); }
      else { if (i % 3 === 1) idCard(x, bx, h, '#2E8F6A', col[0]); else [-150, -100].forEach((y) => button(x, bx + 10, y, 5)); collar(x, bx, h); }
    } };
});
// Carmela: seen once, absent and enjoying it
CAST.carmela = { ...CAST.x2, name: 'Carmela', leg: 250, specs({ x, fx, ey, sp }) { for (const s of [-1, 1]) { object(x, `M${fx + s * sp - 31},${ey - 17} h62 q4,0 4,6 C${fx + s * sp + 34},${ey + 24} ${fx + s * sp + 14},${ey + 30} ${fx + s * sp},${ey + 30} C${fx + s * sp - 14},${ey + 30} ${fx + s * sp - 34},${ey + 24} ${fx + s * sp - 35},${ey - 11} q0,-6 4,-6Z`, '#3A2A52', { w: 8, lit: 0, in: () => brush(x, [[fx + s * sp - 20, ey + 12], [fx + s * sp + 8, ey - 12]], 9, 'rgba(255,190,150,.75)', .6, .6) }); } brush(x, [[fx - sp + 28, ey - 10], [fx + sp - 28, ey - 10]], 9, INK, 1, 1); },
  body({ x, bx, H, d }) { object(x, d, '#E8604C', { w: LW, in: () => { for (let i = 0; i < 26; i++) { const a = -100 + (i * 61) % 200, b = -H + 20 + (i * 37) % (H - 10); for (let k = 0; k < 5; k++) dot(x, a + Math.cos(k * 1.257) * 9, b + Math.sin(k * 1.257) * 9, 6, i % 2 ? '#FFE7B0' : '#FFFFFF'); dot(x, a, b, 5, '#F2B930'); } folds(x, [[8, [-80, -90], [-50, -78], [-30, -84]], [8, [84, -60], [56, -46], [34, -52]]]); } }); } };
function pleats(x, w, y0, y1, c) { // flared school skirt over the bean
  object(x, `M${-w * 1.0},${y0} C${-w * .4},${y0 + 10} ${w * .4},${y0 + 10} ${w * 1.0},${y0} C${w * 1.12},${y0 + 50} ${w * 1.3},${y1 - 30} ${w * 1.38},${y1 - 6} C${w * .6},${y1 + 16} ${-w * .6},${y1 + 16} ${-w * 1.38},${y1 - 6} C${-w * 1.3},${y1 - 30} ${-w * 1.12},${y0 + 50} ${-w},${y0}Z`, c, { w: LW * .9, span: [-w * 1.4, w * 1.4], in: () => { for (let i = -3; i <= 3; i++) { fill(x, `M${i * w * .29},${y0 - 5} L${i * w * .4},${y1 + 20} L${i * w * .4 + 17},${y1 + 20} L${i * w * .29 + 3},${y0}Z`, 'rgba(10,12,40,.5)'); brush(x, [[i * w * .29, y0 + 4], [i * w * .4, y1 + 14]], 5, INK, .5, 1); brush(x, [[i * w * .29 - 5, y0 + 16], [i * w * .4 - 8, y1 + 8]], 2.6, 'rgba(150,172,230,.6)'); } } });
  brush(x, [[-w, y0 + 2], [0, y0 + 11], [w, y0 + 2]], 17, INK, 1, 1); brush(x, [[-w, y0 + 2], [0, y0 + 11], [w, y0 + 2]], 6, '#4A62A8', 1, 1);
}
function hand(x, p, from, kind) { // small ink mitten; only as many fingers as the gesture needs
  const a = Math.atan2(p[1] - from[1], p[0] - from[0]); x.save(); x.translate(...p); x.rotate(a); x.fillStyle = INK; x.beginPath(); x.ellipse(5, 0, 16, 14, 0, 0, TAU); x.fill();
  const f = { peace: [[38, -13], [39, 8]], point: [[42, -2]], open: [[34, -14], [38, 0], [33, 13], [6, -27]], grip: [] }[kind] || [[10, -20]];
  f.forEach((q) => brush(x, [[4, q[1] * .4], q], 10.5, INK, 1, .8)); x.restore();
}
// Elbow for a hand target: two bones, always bending outwards.
function elbow(a, t, side, l1 = 112, l2 = 118) {
  const dx = t[0] - a[0], dy = t[1] - a[1], d0 = Math.hypot(dx, dy) || 1, d = Math.max(16, Math.min(l1 + l2 - 3, d0)), base = Math.atan2(dy, dx);
  const q = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), end = [a[0] + dx * d / d0, a[1] + dy * d / d0];
  const j = [1, -1].map((k) => [a[0] + Math.cos(base + q * k) * l1, a[1] + Math.sin(base + q * k) * l1]).sort((m, n) => side * (n[0] - m[0]))[0];
  return [j, end];
}
// Pose: expr turn tilt(head) lean(body) nod look talk blink | handL handR [x,y] from the hips, shapeL shapeR propL propR
//       footL footR [dx,dy,dir] | seat (hip height in units) hop squash time sweat gloom hot zzz overlay(x, S)
export function drawBarkada(x, id, over = {}) {
  const c = CAST[id], live = over.live, o = { turn: 0, tilt: 0, ...(live ? {} : c.pose), ...over }, { b, H } = c, t = c.t * SLIM, leg = c.leg * LEGS, bx = o.turn * 34, S = { x, bx, H, live, d: bean(c.t, b, H) };
  const breathe = live ? Math.sin((o.time || 0) * 3.4 + H) * 2.4 : 0;
  if (live) { const hl = o.handL || [-b - 26, -26 + breathe], hr = o.handR || [b + 26, -26 + breathe]; o.armL = elbow([-t * .78, -H + 46], hl, -1); o.armR = elbow([t * .78, -H + 46], hr, 1); o.handL = o.shapeL; o.handR = o.shapeR; }
  const hip = o.seat || leg;
  x.save(); x.lineJoin = x.lineCap = 'round'; x.translate(0, -(o.hop || 0)); if (o.squash) x.scale(1 + o.squash * .7, 1 - o.squash); x.translate(0, -hip);
  // legs: one line each, hooked foot
  for (const s of [-1, 1]) {
    const cool = o.legs === 'cool' && s > 0, ft = (s < 0 ? o.footL : o.footR) || (live && !o.seat ? [s * 9 + (s === (o.turn >= 0 ? 1 : -1) ? s * 14 : 0), 0] : [0, 0]), fx = s * 34 + (cool ? 30 : 0) + (o.seat ? s * 12 : 0) + ft[0], d = ft[2] ?? (o.turn >= 0 ? 1 : -1), fy = hip - 9 + ft[1], toe = c.slippers ? 30 : 38;
    const knee = o.seat ? [s * 64, hip * .16] : live ? [(s * 32 + fx) / 2 + d * Math.max(0, leg - Math.hypot(fx - s * 32, fy)) * .9, fy / 2] : [s * 42 + (cool ? 22 : s * 3), leg * .5];
    brush(x, [[s * 32, 0], knee, [fx, fy]], LIMB, INK, 1, 1); x.strokeStyle = INK; x.lineWidth = LIMB; x.beginPath(); x.moveTo(fx, fy - 3); x.quadraticCurveTo(fx, fy, fx + d * toe, fy); x.stroke();
    if (c.slippers) { object(x, `M${fx - 26 + d * 10},${fy + 5} h62 q8,0 8,7 q0,8 -8,8 h-62 q-8,0 -8,-8 q0,-7 8,-7Z`, c.slippers, { w: 6, lit: 0 }); brush(x, [[fx - d * 2, fy + 4], [fx + d * 14, fy - 11], [fx + d * 28, fy + 4]], 7, '#F2B930', 1, 1); }
  }
  const lean = (o.lean || 0) + (live ? o.turn * .085 + Math.sin((o.time || 0) * 1.15 + H) * .012 : 0); if (lean) x.rotate(lean); // the whole body leans into the look
  x.save(); x.scale(SLIM, 1); if (c.back) c.back(S);
  c.body(S); x.restore();
  // arms sit in front of the costume, like a marker line drawn last
  const arm = (s, a) => { const sh = [s * t * .78, -H + 46]; const pts = [sh, a[0], a[1]]; const s0 = curve(pts, 12); x.strokeStyle = INK; x.lineWidth = LIMB; x.beginPath(); s0.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); hand(x, a[1], a[0], s < 0 ? o.handL : o.handR); };
  if (o.overlay) o.overlay(x, S, { object, brush, fill, stitch, dot });
  const pr = live ? null : o.prop; if (pr) { x.save(); x.translate(...pr.at); PROPS[pr.name](x); x.restore(); }
  const held = (n, p) => { if (n && PROPS[n]) { x.save(); x.translate(...p); PROPS[n](x); x.restore(); } };
  // hands raised to the face or above it are drawn over the head, everything else under it
  const up = (a) => live && (o.propR === 'hidebook' || (a[1][1] < -H + 14 && Math.abs(a[1][0]) < 280)), both = (s) => { const a = s < 0 ? o.armL : o.armR; const n = s < 0 ? o.propL : o.propR, front = n === 'card' || n === 'mikeycard' || /mug/.test(n); if (live && !front) held(n, a[1]); arm(s, a); if (live && front) held(n, a[1]); }; // held-up cards sit in front of the arm
  for (const s of [-1, 1]) if (!up(s < 0 ? o.armL : o.armR)) both(s);
  x.save(); x.translate(o.turn * 8, -H - R * .80 + breathe); if (live) { x.translate(0, 110); x.rotate(o.tilt); x.translate(0, -110); } drawHead(x, id, live ? { ...o, tilt: 0 } : o); x.restore();
  for (const s of [-1, 1]) if (up(s < 0 ? o.armL : o.armR)) both(s);
  x.translate(o.turn * 8, -H - R * .80);
  if (o.zzz) (live ? [0, 1, 2].map((i) => { const u = ((o.time || 0) * .45 + i / 3) % 1; return [150 + u * 80, -60 - u * 120, 30 + u * 40]; }) : [[164, -70, 40], [204, -112, 52], [250, -166, 66]]).forEach(([a, e, z]) => { x.save(); x.translate(a, e); x.rotate(.12); x.font = `900 ${z}px "Arial Black",Arial`; x.lineWidth = 13; x.strokeStyle = INK; x.strokeText('Z', 0, 0); x.fillStyle = '#FFF'; x.fillText('Z', 0, 0); x.restore(); });
  x.restore();
}
// drawing tools for one-off costumes and extras (see barkada_extras.js)
export { object, brush, fill, folds, weave, dot, strands, collar, LW };
