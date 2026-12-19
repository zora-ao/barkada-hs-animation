// Barkada rig: the second-generation house character (round white head, ink limbs) for the high school stories.
// What it adds over character_rig.js:
//   - head turn: `turn` (-1..1) slides the face, nose, ears and fringe around the head, so a flat card reads as 3D
//   - hands are posed by TARGET (2-bone IK finds the elbow), with real hand shapes: open, fist, point, pinch, flat
//   - hair breaks the head circle, so every character has their own silhouette
//   - uniforms, sleeves, trousers, skirts; props drawn in the hand with the same ink line
//   - a back view (`back: true`) for over-the-shoulder shots, and seated legs drawn in 2D
//
//   const bea = createBarkada('bea'); scene.add(bea.group);
//   bea.setPose({ time, expr: 'deadpan', turn: 0.5, handR: [120, -40], shapeR: 'point' });
//   bea.place(x, y, z); bea.faceCamera(camera);
//
// Body space: origin at the hips, +y down, in "ink pixels". Torso is ~220 tall, head radius ~158, legs ~290.
// turn > 0 and x > 0 both mean screen right. Everything is a pure function of the pose (no random, no clock).
import * as THREE from '../node_modules/three/build/three.module.js';

const INK = '#15131A', WHITE = '#FFFFFF', SHADE = 'rgba(92,96,150,0.15)', MOUTH = '#4A1420', TONGUE = '#E8727F';
const CW = 1100, CH = 1400, GROUND = 1360, LW = 11;
const lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- drawing helpers
function spline(ctx, p, closed = false) {
  const n = p.length, at = (i) => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]);
  ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    ctx.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) ctx.closePath();
}
function shape(ctx, pathFn, fill, lw = LW, stroke = INK) {
  ctx.beginPath(); pathFn(ctx);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}
const poly = (pts) => (c) => { pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
// A limb with an ink outline: wide ink stroke, then a narrower coloured one on top.
function tube(ctx, pts, w, fill) {
  for (const [lw, c] of fill ? [[w + LW * 1.7, INK], [w, fill]] : [[w, INK]]) {
    ctx.beginPath(); ctx.moveTo(...pts[0]);
    if (pts.length === 3) ctx.quadraticCurveTo(...pts[1], ...pts[2]); else ctx.lineTo(...pts[1]);
    ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.stroke();
  }
}
function ik(a, t, l1, l2, bend) {
  const dx = t[0] - a[0], dy = t[1] - a[1], d0 = Math.hypot(dx, dy) || 1, d = clamp(d0, Math.abs(l1 - l2) + 2, l1 + l2 - 2);
  const k = d / d0, base = Math.atan2(dy, dx), q = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * bend;
  return { joint: [a[0] + Math.cos(base + q) * l1, a[1] + Math.sin(base + q) * l1], end: [a[0] + dx * k, a[1] + dy * k] };
}

// ---------------------------------------------------------------- faces
// eye: [kind, w, h, pupil, lidTop 0..1, lidLow 0..1]   brow: [height, inward tilt (+ = angry), arch]
const F = {
  neutral:    { eye: ['open', 26, 33, 18, .05, 0], brow: [0, 0, 8], mouth: 'smile' },
  happy:      { eye: ['arc'], brow: [-8, -3, 11], mouth: 'grin', blush: 1 },
  smile:      { eye: ['open', 27, 34, 19, .04, 0], brow: [-5, -3, 10], mouth: 'smileWide', blush: 1 },
  sparkle:    { eye: ['star', 34, 40], brow: [-16, -8, 11], mouth: 'grin', blush: 1 },
  deadpan:    { eye: ['open', 28, 31, 15, .48, 0], brow: [8, 0, 0], mouth: 'flat' },
  smug:       { eye: ['open', 28, 31, 15, .42, .1], brow: [-3, 4, 8], browR: [-20, -4, 13], mouth: 'smirk' },
  suspicious: { eye: ['open', 28, 26, 11, .4, .3], brow: [9, 9, 2], browR: [-9, 3, 9], mouth: 'flatSide' },
  angry:      { eye: ['open', 27, 31, 11, .26, 0], brow: [10, 18, 0], mouth: 'grit' },
  worry:      { eye: ['open', 29, 36, 14, 0, 0], brow: [-9, -14, 4], mouth: 'wobble' },
  sad:        { eye: ['open', 27, 34, 17, .14, 0], brow: [-3, -17, 3], mouth: 'frown', tears: 1 },
  shock:      { eye: ['ring', 39, 43, 7], brow: [-25, -4, 13], mouth: 'O' },
  scream:     { eye: ['ring', 41, 46, 6], brow: [-22, -14, 6], mouth: 'scream' },
  squeeze:    { eye: ['squeeze'], brow: [7, 11, 0], mouth: 'grit' },
  focus:      { eye: ['open', 27, 27, 10, .3, .26], brow: [11, 13, 0], mouth: 'tongue' },
  sleepy:     { eye: ['closed'], brow: [2, -5, 6], mouth: 'snore' },
  evil:       { eye: ['open', 27, 28, 10, .34, .2], brow: [8, 14, 3], mouth: 'grin' },
  soul:       { eye: ['dots'], brow: [-12, -12, 4], mouth: 'flat' } // the soul has left the body
};
export const EXPRESSIONS = Object.keys(F);

function drawEye(ctx, e, side, look, blinking, lash) {
  const [kind, w = 26, h = 32, pr = 13, lid = 0, low = 0] = e;
  const arc = (dir, r = 23) => shape(ctx, (c) => { c.moveTo(-r, dir * 7); c.quadraticCurveTo(0, -dir * 19, r, dir * 7); }, null, 10);
  if (kind === 'arc') return arc(1);
  if (kind === 'closed' || blinking) return arc(-1, 24);
  if (kind === 'dots') return shape(ctx, (c) => c.arc(0, 0, 7, 0, 7), INK, 0);
  if (kind === 'squeeze') return shape(ctx, (c) => { c.moveTo(side * 23, -17); c.lineTo(-side * 17, 1); c.lineTo(side * 23, 18); }, null, 11);
  const path = (c) => c.ellipse(0, 0, w, h, 0, 0, 7);
  shape(ctx, path, WHITE, 0);
  ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
  if (kind === 'star') {
    ctx.fillStyle = INK; ctx.fillRect(-60, -60, 120, 120); ctx.fillStyle = '#FFD84A'; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 10 : 25, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.fill();
  } else {
    const px = look[0] * (w - pr * .75), py = look[1] * (h - pr) * .8 + (lid > .3 ? h * .22 : 0);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(px, py, pr, pr * 1.16, 0, 0, 7); ctx.fill();
    if (pr > 9) { ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(px - pr * .32, py - pr * .42, pr * .34, 0, 7); ctx.fill(); }
    ctx.fillStyle = WHITE;
    if (lid > .1) ctx.fillRect(-60, -h - 4, 120, h * 2 * lid + 4);
    if (low > .05) ctx.fillRect(-60, h - h * 2 * low, 120, 80);
  }
  ctx.restore();
  const yT = -h + h * 2 * lid, yB = h - h * 2 * low, half = (y) => w * Math.sqrt(Math.max(0, 1 - (y / h) ** 2));
  if (lid > .1 || low > .05) { // cut the eye with a heavy lid line: this is where the attitude comes from
    const aT = Math.asin(clamp(yT / h, -1, 1)), aB = Math.asin(clamp(yB / h, -1, 1)), xT = half(yT), xB = half(yB);
    shape(ctx, (c) => c.ellipse(0, 0, w, h, 0, aT, aB), null, 6.5);
    shape(ctx, (c) => c.ellipse(0, 0, w, h, 0, Math.PI - aB, Math.PI - aT), null, 6.5);
    if (low > .05) shape(ctx, (c) => { c.moveTo(-xB, yB); c.quadraticCurveTo(0, yB - 5, xB, yB); }, null, 6);
    shape(ctx, (c) => { c.moveTo(-xT - 5, yT + 1); c.lineTo(xT + 5, yT + 1); }, null, 11);
  } else {
    shape(ctx, path, null, 6.5);
    shape(ctx, (c) => c.ellipse(0, 0, w, h, 0, Math.PI * 1.1, Math.PI * 1.9), null, 10.5);
  }
  if (lash) for (const k of [0, 1]) shape(ctx, (c) => { const y = Math.max(yT, -h * .62) + k * 11, x = half(y) * side; c.moveTo(x, y); c.lineTo(x + side * 14, y - 10 + k * 4); }, null, 6.5);
}

function drawMouth(ctx, kind, talk, t) {
  const fillMouth = (path, teeth = -99, tongueY = 0) => {
    shape(ctx, path, MOUTH, 0); ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    if (tongueY) { ctx.fillStyle = TONGUE; ctx.beginPath(); ctx.ellipse(0, tongueY, 25, 17, 0, 0, 7); ctx.fill(); }
    if (teeth > -99) { ctx.fillStyle = WHITE; ctx.fillRect(-80, -40, 160, 40 + teeth); }
    ctx.restore(); shape(ctx, path, null, 8);
  };
  const line = (fn, lw = 9) => shape(ctx, fn, null, lw);
  if (talk === 1) return fillMouth((c) => { c.moveTo(-23, 0); c.quadraticCurveTo(0, -5, 23, 0); c.quadraticCurveTo(0, 27, -23, 0); c.closePath(); }, 4);
  if (talk === 2) return fillMouth((c) => { c.moveTo(-33, -5); c.quadraticCurveTo(0, -12, 33, -5); c.bezierCurveTo(30, 46, -30, 46, -33, -5); c.closePath(); }, 4, 36);
  if (talk === 3) return fillMouth((c) => c.ellipse(0, 10, 17, 21, 0, 0, 7), -99, 29);
  switch (kind) {
    case 'smile': return line((c) => { c.moveTo(-21, 0); c.quadraticCurveTo(0, 16, 21, 0); });
    case 'smileWide': return line((c) => { c.moveTo(-37, -6); c.quadraticCurveTo(0, 29, 37, -6); c.moveTo(-43, -9); c.lineTo(-32, -8); c.moveTo(43, -9); c.lineTo(32, -8); });
    case 'grin': return fillMouth((c) => { c.moveTo(-45, -12); c.quadraticCurveTo(0, 2, 45, -12); c.bezierCurveTo(38, 47, -38, 47, -45, -12); c.closePath(); }, 9, 38);
    case 'flat': return line((c) => { c.moveTo(-21, 3); c.lineTo(21, 3); });
    case 'flatSide': return line((c) => { c.moveTo(-10, 6); c.quadraticCurveTo(10, -3, 32, 5); });
    case 'smirk': return line((c) => { c.moveTo(-25, 6); c.quadraticCurveTo(15, 17, 37, -11); c.moveTo(30, -17); c.lineTo(43, -5); });
    case 'frown': return line((c) => { c.moveTo(-24, 14); c.quadraticCurveTo(0, -11, 24, 14); });
    case 'wobble': return line((c) => { c.moveTo(-34, 6); for (let i = 0; i < 4; i++) c.quadraticCurveTo(-25.5 + i * 17, i % 2 ? 19 : -8, -17 + i * 17, 6); });
    case 'grit': shape(ctx, (c) => c.roundRect(-38, -13, 76, 35, 14), WHITE, 8); return line((c) => { c.moveTo(-36, 5); c.lineTo(36, 5); for (const x of [-19, 0, 19]) { c.moveTo(x, -12); c.lineTo(x, 21); } }, 5);
    case 'O': return fillMouth((c) => c.ellipse(0, 12, 20, 27, 0, 0, 7), -99, 37);
    case 'scream': { const j = Math.sin(t * 46) * 3; return fillMouth((c) => { c.moveTo(-41, -10); c.quadraticCurveTo(0, -21, 41, -10); c.bezierCurveTo(51, 66 + j, -51, 66 + j, -41, -10); c.closePath(); }, -3, 50); }
    case 'tongue': line((c) => { c.moveTo(-25, 3); c.quadraticCurveTo(0, 10, 25, 1); }); return shape(ctx, (c) => { c.moveTo(5, 6); c.bezierCurveTo(5, 33, 31, 31, 27, 3); c.closePath(); }, TONGUE, 7);
    case 'snore': { const r = 9 + 3 * Math.sin(t * 2.4); return fillMouth((c) => c.ellipse(0, 6, r, r * 1.2, 0, 0, 7)); }
  }
}

function drawFace(ctx, o, cfg) {
  const f = F[o.expr] || F.neutral, T = o.turn, R = cfg.headR;
  const fx = T * R * .40, sp = 49 * (1 - Math.abs(T) * .14), ey = -4 + o.nod * 24, ring = f.eye[0] === 'ring';
  if (f.blush || o.blush) {
    ctx.fillStyle = 'rgba(255,108,120,0.36)';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + s * sp * 1.75, ey + 47, 23 * (1 - Math.max(0, s * T) * .5), 12, 0, 0, 7); ctx.fill(); }
  }
  for (const s of [-1, 1]) { // the eye on the far side gets narrower
    const far = clamp(s * T, 0, 1), b = (s > 0 && f.browR) || f.brow, ex = fx + s * sp * (1 - far * .16);
    ctx.save(); ctx.translate(ex, ey); ctx.scale(1 - far * .24, 1); drawEye(ctx, f.eye, s, o.look, o.blink, cfg.lash); ctx.restore();
    ctx.save(); ctx.translate(ex + s * 2, ey - 54 + b[0] - (ring ? 4 : 0)); ctx.scale(1 - far * .2, 1);
    shape(ctx, (c) => { c.moveTo(-s * 25, b[1]); c.quadraticCurveTo(0, -b[2] * 1.35, s * 25, -b[1]); }, null, cfg.browW || 11); ctx.restore();
  }
  // tiny nose: the cheapest way to say which way a round head is pointing
  const nx = fx * 1.36, d = T < 0 ? -1 : 1;
  shape(ctx, (c) => { c.moveTo(nx - d * 5, ey + 33); c.quadraticCurveTo(nx + d * 10, ey + 37, nx - d, ey + 44); }, null, 6.5);
  ctx.save(); ctx.translate(fx * 1.12, ey + 73); ctx.scale(1 - Math.abs(T) * .12, 1); drawMouth(ctx, f.mouth, o.talk, o.time); ctx.restore();
  if (cfg.mole) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(fx + 47, ey + 60, 5, 0, 7); ctx.fill(); }
  if (f.tears || o.tears) for (const s of [-1, 1]) {
    const y = ey + 36 + ((o.time * 1.5 + (s > 0 ? .5 : 0)) % 1) * 36, x = fx + s * sp * 1.15;
    shape(ctx, (c) => { c.moveTo(x, y - 15); c.bezierCurveTo(x + 15, y + 9, x - 15, y + 9, x, y - 15); }, '#7CCBFF', 5);
  }
}
function drawGlasses(ctx, o, cfg) {
  const T = o.turn, R = cfg.headR, fx = T * R * .40, sp = 49 * (1 - Math.abs(T) * .14), ey = -4 + o.nod * 24;
  for (const s of [-1, 1]) { const far = clamp(s * T, 0, 1); shape(ctx, (c) => c.ellipse(fx + s * sp * 1.04 * (1 - far * .16), ey + 2, 44 * (1 - far * .22), 45, 0, 0, 7), 'rgba(190,225,255,0.16)', 8, cfg.glasses); }
  shape(ctx, (c) => { c.moveTo(fx - 8, ey - 4); c.quadraticCurveTo(fx, ey - 11, fx + 8, ey - 4); c.moveTo(fx - sp - 42, ey - 4); c.lineTo(-R * .97, ey - 14); c.moveTo(fx + sp + 42, ey - 4); c.lineTo(R * .97, ey - 14); }, null, 8, cfg.glasses);
}

// ---------------------------------------------------------------- hair (head space: centre 0,0, radius R)
// `back` is drawn behind the head, `front` over the face. T slides the fringe with the face; sw is swing.
const arcPts = (R, k, a0, a1, n) => [...Array(n)].map((_, i) => { const a = lerp(a0, a1, i / (n - 1)); return [Math.cos(a) * R * k * 1.04, Math.sin(a) * R * k]; });
const cap = (R, k, l, r) => arcPts(R, k, Math.PI * l, Math.PI * r, 9);
const sheen = (ctx, R, T, c) => shape(ctx, (p) => p.arc(T * 14, 6, R * .93, Math.PI * 1.25, Math.PI * 1.42), null, 12, c);
const HAIR = {
  sidepart: { front(ctx, R, T, sw, col, hi) {
    const x = T * R * .24;
    shape(ctx, (c) => { c.moveTo(-R * .34, -R * 1.0); c.bezierCurveTo(-R * .4, -R * 1.5, R * .1, -R * 1.46, R * .14, -R * 1.3); c.bezierCurveTo(-R * .06, -R * 1.34, -R * .06, -R * 1.18, R * .02, -R * 1.0); }, col);
    shape(ctx, (c) => spline(c, [[-R * 1.03, 12], ...cap(R, 1.12, 1.06, 1.94), [R * 1.03, 8], [R * .9, -R * .34], [R * .62 + x, -R * .52], [R * .12 + x, -R * .46], [-R * .38 + x, -R * .7], [-R * .7 + x, -R * .5], [-R * .9, -R * .3]], true), col);
    sheen(ctx, R, T, hi);
  } },
  ponytail: {
    back(ctx, R, T, sw, col) {
      const s = T > .12 ? -1 : 1, q = sw * 60 * s; ctx.save(); ctx.scale(s, 1);
      shape(ctx, (c) => spline(c, [[R * .5, -R * .98], [R * 1.1, -R * 1.34], [R * 1.66, -R * .9], [R * 1.72 + q * .5, -R * .1], [R * 1.4 + q, R * .62], [R * 1.28 + q * .6, R * .1], [R * 1.02, -R * .42]], true), col);
      ctx.restore();
    },
    front(ctx, R, T, sw, col, hi, cfg) {
      const x = T * R * .26, s = T > .12 ? -1 : 1;
      shape(ctx, (c) => spline(c, [[-R * 1.07, R * .36], [-R * 1.1, -R * .1], ...cap(R, 1.11, 1.1, 1.9), [R * 1.1, -R * .1], [R * 1.07, R * .36], [R * .9, R * .06], [R * .8 + x * .4, -R * .34], [R * .34 + x, -R * .6], [-R * .1 + x, -R * .38], [-R * .46 + x, -R * .36], [-R * .84 + x * .4, -R * .3], [-R * .9, R * .06]], true), col);
      shape(ctx, (c) => { c.moveTo(R * .34 + x, -R * .6); c.quadraticCurveTo(R * .3, -R * .86, R * .42, -R * 1.02); }, null, 6, hi);
      sheen(ctx, R, T, hi);
      ctx.save(); ctx.translate(s * R * .72, -R * .98); ctx.rotate(s * .7); shape(ctx, (c) => c.ellipse(0, 0, 37, 19, 0, 0, 7), cfg.accent, 8); ctx.restore();
    } },
  messy: { front(ctx, R, T, sw, col, hi) {
    const x = T * R * .28, sp = [[-1.06, .1], [-1.3, -.2], [-1.1, -.36], [-1.38, -.72], [-.98, -.76], [-1.02, -1.2], [-.6, -1.06], [-.38, -1.5], [-.08, -1.16], [.3, -1.52], [.44, -1.1], [.92, -1.28], [.86, -.84], [1.34, -.84], [1.1, -.42], [1.28, -.16], [1.06, .12]];
    const fr = [[.86, -.3], [.66, -.5], [.5, -.2], [.3, -.52], [.06, -.18], [-.14, -.54], [-.4, -.22], [-.56, -.52], [-.84, -.2], [-1.06, .1]];
    shape(ctx, (c) => {
      c.moveTo(sp[0][0] * R, sp[0][1] * R);
      for (let i = 1; i < sp.length; i++) { const a = sp[i - 1], b = sp[i], k = i % 2 ? 1.07 : .99; c.quadraticCurveTo((a[0] + b[0]) / 2 * R * k, (a[1] + b[1]) / 2 * R * k, b[0] * R, b[1] * R); }
      for (const [a, b] of fr) c.lineTo(a * R + (Math.abs(a) < .8 ? x : 0), b * R);
      c.closePath();
    }, col);
    sheen(ctx, R, T, hi);
  } },
  braids: {
    back(ctx, R, T, sw, col, hi, cfg) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) shape(ctx, (c) => c.ellipse(s * (R * 1.06 + i * 5) - T * 12 + sw * i * 12, R * .3 + i * 47, 33 - i * 3, 30, s * .3, 0, 7), col, 9);
        shape(ctx, (c) => c.ellipse(s * (R * 1.06 + 18) - T * 12 + sw * 46, R * .3 + 174, 21, 14, 0, 0, 7), cfg.accent, 7);
      }
    },
    front(ctx, R, T, sw, col, hi, cfg) {
      const x = T * R * .26, band = (c) => c.arc(0, 0, R * 1.04, Math.PI * 1.2, Math.PI * 1.8);
      shape(ctx, (c) => spline(c, [[-R * 1.08, R * .3], ...cap(R, 1.09, 1.05, 1.95), [R * 1.08, R * .3], [R * .92, -R * .06], [R * .56 + x * .7, -R * .42], [x * 1.1, -R * .74], [-R * .56 + x * .7, -R * .42], [-R * .92, -R * .06]], true), col);
      shape(ctx, band, null, 34); shape(ctx, band, null, 18, cfg.accent);
    } },
  flattop: { front(ctx, R, T, sw, col, hi) {
    const x = T * R * .2;
    shape(ctx, (c) => {
      c.moveTo(-R * 1.04, -R * .04); c.lineTo(-R * 1.02, -R * .5); c.quadraticCurveTo(-R * .96, -R * 1.34, -R * .6, -R * 1.36);
      for (let i = 0; i < 6; i++) c.quadraticCurveTo(R * (-.5 + i * .2), -R * 1.52, R * (-.4 + i * .2), -R * 1.36);
      c.quadraticCurveTo(R * .98, -R * 1.3, R * 1.02, -R * .5); c.lineTo(R * 1.04, -R * .04); c.lineTo(R * .88, -R * .34); c.quadraticCurveTo(x, -R * .92, -R * .88, -R * .34); c.closePath();
    }, col);
    sheen(ctx, R, T, hi);
  } },
  bun: {
    back(ctx, R, T, sw, col, hi) {
      const x = -T * 24, pencil = (c) => { c.moveTo(x - 92, -R * 1.62); c.lineTo(x + 100, -R * 1.2); };
      shape(ctx, pencil, null, 25); shape(ctx, pencil, null, 11, '#F2B632');
      shape(ctx, (c) => c.ellipse(x, -R * 1.34, 64, 57, 0, 0, 7), col); shape(ctx, (c) => c.arc(x, -R * 1.34, 31, 2.6, 5.4), null, 7, hi);
    },
    front(ctx, R, T, sw, col, hi) {
      const x = T * R * .25;
      shape(ctx, (c) => spline(c, [[-R * 1.05, R * .2], ...cap(R, 1.1, 1.05, 1.95), [R * 1.05, R * .2], [R * .92, -R * .2], [R * .66 + x, -R * .5], [R * .1 + x, -R * .72], [-R * .5 + x, -R * .36], [-R * .9, -R * .16]], true), col);
      sheen(ctx, R, T, hi);
    } },
  bob: {
    back(ctx, R, T, sw, col) { shape(ctx, (c) => spline(c, [[-R * 1.02, -R * .4], [-R * 1.26, R * .3], [-R * 1.1 + sw * 20, R * .86], [0, R * .92], [R * 1.1 + sw * 20, R * .86], [R * 1.26, R * .3], [R * 1.02, -R * .4]], true), col); },
    front(ctx, R, T, sw, col, hi) {
      const x = T * R * .26;
      shape(ctx, (c) => spline(c, [[-R * 1.16, R * .5], ...cap(R, 1.11, 1.06, 1.94), [R * 1.16, R * .5], [R * .94, R * .1], [R * .82, -R * .34], [R * .4 + x, -R * .37], [x, -R * .4], [-R * .4 + x, -R * .37], [-R * .82, -R * .34], [-R * .94, R * .1]], true), col);
      sheen(ctx, R, T, hi);
    } },
  curly: { front(ctx, R, T, sw, col, hi) {
    const x = T * R * .2;
    for (const [r, c] of [[47, INK], [37, col]]) for (const [px, py] of arcPts(R, 1.08, Math.PI * .98, Math.PI * 2.02, 9)) { ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fillStyle = c; ctx.fill(); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, R * 1.05, Math.PI * 1.06, Math.PI * 1.94); ctx.fill();
    shape(ctx, (c) => { c.moveTo(-R * .96, -R * .1); for (let i = 0; i < 5; i++) c.quadraticCurveTo(R * (-.78 + i * .39) + x, -R * .3, R * (-.58 + i * .39) + x, -R * .58); c.lineTo(R * .96, -R * .1); c.lineTo(R * .9, -R * .6); c.lineTo(-R * .9, -R * .6); }, col, 0);
    shape(ctx, (c) => { c.moveTo(-R * .96, -R * .1); for (let i = 0; i < 5; i++) c.quadraticCurveTo(R * (-.78 + i * .39) + x, -R * .3, R * (-.58 + i * .39) + x, -R * .58); }, null, 8);
    sheen(ctx, R, T, hi);
  } }
};

// ---------------------------------------------------------------- props (hand space: origin in the palm, drawn upright)
function paper(ctx, w, h, lines, cy = -h * .42) {
  shape(ctx, (c) => c.rect(-w / 2, cy - h / 2, w, h), '#FFFDF3', 8);
  for (let i = 1; i <= lines; i++) shape(ctx, (c) => { const y = cy - h / 2 + i * h / (lines + 1); c.moveTo(-w / 2 + 7, y); c.lineTo(w / 2 - 7, y); }, null, 3.5, '#8DB7E8');
  shape(ctx, (c) => { c.moveTo(-w * .34, cy - h / 2 + 5); c.lineTo(-w * .34, cy + h / 2 - 5); }, null, 3.5, '#EE8A8A');
}
export const PROPS = { // scenes may add their own: PROPS.trophy = (ctx) => {...}
  quarter(ctx) { paper(ctx, 92, 70, 3); },
  sheet(ctx) { paper(ctx, 150, 196, 8); },
  folded(ctx) { paper(ctx, 150, 98, 4); shape(ctx, (c) => { c.moveTo(-75, 8); c.lineTo(75, 8); }, null, 11); },
  wonky(ctx) { // a torn "quarter" that went very wrong
    shape(ctx, poly([[-40, -118], [8, -128], [26, -92], [4, -70], [30, -44], [58, -22], [38, -2], [66, 22], [44, 54], [12, 40], [2, 14], [-24, 10], [-18, -24], [-48, -50], [-28, -78]]), '#FFFDF3', 7);
    shape(ctx, (c) => { c.moveTo(-28, -60); c.lineTo(8, -60); c.moveTo(-8, -30); c.lineTo(34, -30); c.moveTo(4, 4); c.lineTo(46, 4); }, null, 4, '#8DB7E8');
  },
  pad(ctx) { ctx.rotate(-.06); shape(ctx, (c) => c.roundRect(-84, -190, 168, 206, 8), '#E9E2CE', 9); paper(ctx, 160, 190, 8, -92); shape(ctx, (c) => c.roundRect(-86, -206, 172, 36, 8), '#E2483D', 9); },
  padThin(ctx) { // all that is left of the pad: the cover strip and a torn edge
    ctx.rotate(-.06); shape(ctx, (c) => { c.moveTo(-78, -50); for (let i = 0; i <= 10; i++) c.lineTo(-78 + i * 15.6, -26 + (i % 2) * 15); c.lineTo(78, -50); c.closePath(); }, '#FFFDF3', 6); shape(ctx, (c) => c.roundRect(-86, -82, 172, 36, 8), '#E2483D', 9);
  },
  pen(ctx) { ctx.rotate(.5); shape(ctx, (c) => c.roundRect(-9, -92, 18, 96, 7), '#2F6FE0', 7); shape(ctx, (c) => c.roundRect(-10, -104, 20, 30, 7), '#1C3F8F', 7); },
  stick(ctx) { ctx.rotate(-.32); tube(ctx, [[0, 46], [0, -250]], 11, '#D9A25A'); },
  fan(ctx) { shape(ctx, (c) => { c.moveTo(0, 10); c.bezierCurveTo(-130, -60, -96, -176, 0, -184); c.bezierCurveTo(96, -176, 130, -60, 0, 10); }, '#E9B44C', 9); shape(ctx, (c) => { for (const x of [-64, -32, 0, 32, 64]) { c.moveTo(0, 4); c.lineTo(x, -150 + Math.abs(x) * .4); } }, null, 5, '#A8641F'); shape(ctx, (c) => { c.moveTo(0, -4); c.lineTo(0, 48); }, null, 14); }
};
function drawHand(ctx, p, from, side, kind, prop) {
  ctx.save(); ctx.translate(p[0], p[1]);
  if (PROPS[prop]) { ctx.save(); PROPS[prop](ctx); ctx.restore(); kind = 'pinch'; }
  ctx.rotate(Math.atan2(p[1] - from[1], p[0] - from[0])); if (side < 0) ctx.scale(1, -1);
  const fingers = { open: [[42, -24], [51, -4], [44, 16], [11, -35]], flat: [[50, -10], [51, 5], [6, -30]], point: [[57, -8], [8, -27]], fist: [[10, -25]], pinch: [[27, -22], [32, -2], [27, 14]] }[kind] || [[34, -11], [35, 8], [9, -27]];
  for (const [w, c, rx, ry] of [[25, INK, 25, 23], [12, WHITE, 18.5, 16.5]]) {
    ctx.lineWidth = w; ctx.strokeStyle = c; ctx.fillStyle = c;
    for (const f of fingers) { ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(...f); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(8, 0, rx, ry, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- clothes
function drawTorso(ctx, cfg, o) {
  const { sw, hw, bh, top, accent, outfit } = cfg, bx = o.turn * 15, mid = lerp(sw, hw, .6);
  const body = (c) => { c.moveTo(-sw * .5, -bh - 8); c.bezierCurveTo(-sw * .98, -bh - 4, -sw * 1.04, -bh + 44, -mid, -bh * .42); c.bezierCurveTo(-hw * 1.07, -bh * .2, -hw * 1.06, 4, -hw * .94, 14); c.quadraticCurveTo(0, 30, hw * .94, 14); c.bezierCurveTo(hw * 1.06, 4, hw * 1.07, -bh * .2, mid, -bh * .42); c.bezierCurveTo(sw * 1.04, -bh + 44, sw * .98, -bh - 4, sw * .5, -bh - 8); c.closePath(); };
  if (outfit === 'blouse' || outfit === 'teacher') {
    const girl = outfit === 'blouse', L = girl ? 88 : 118, w = girl ? hw * 1.5 : hw * 1.02, s = o.skirt;
    shape(ctx, (c) => { c.moveTo(-hw * .86, -22); c.quadraticCurveTo(-hw * 1.06, 20, -w + s, L); c.quadraticCurveTo(s, L + 15, w + s, L); c.quadraticCurveTo(hw * 1.06, 20, hw * .86, -22); c.closePath(); }, cfg.bottom);
    if (girl) shape(ctx, (c) => { for (const k of [-.62, -.22, .22, .62]) { c.moveTo(k * hw * .9, 14); c.lineTo(k * w * 1.05 + s, L + 2); } }, null, 6, 'rgba(8,8,24,0.55)');
  } else shape(ctx, (c) => { c.moveTo(-hw * .9, -20); c.lineTo(-hw * .9, 30); c.quadraticCurveTo(0, 64, hw * .9, 30); c.lineTo(hw * .9, -20); c.closePath(); }, cfg.bottom);
  shape(ctx, body, top, 0);
  ctx.save(); ctx.beginPath(); body(ctx); ctx.clip();
  const ln = (fn, lw = 6.5, c = INK) => shape(ctx, fn, null, lw, c);
  if (!o.back) {
    if (outfit === 'openpolo') { // unbuttoned polo over a loud shirt
      shape(ctx, poly([[bx - 28, -bh - 20], [bx - 36, 60], [bx + 36, 60], [bx + 28, -bh - 20]]), accent, 7.5);
      const y = -bh * .46; shape(ctx, poly([[bx + 7, y - 31], [bx - 17, y + 5], [bx - 1, y + 5], [bx - 8, y + 35], [bx + 18, y - 5], [bx + 2, y - 5]]), '#D8402F', 5);
    } else if (outfit === 'polo') {
      ln((c) => { c.moveTo(bx, -bh); c.lineTo(bx, 40); }); ctx.fillStyle = INK;
      for (const k of [.66, .42, .18]) { ctx.beginPath(); ctx.arc(bx + 10, -bh * k, 4.6, 0, 7); ctx.fill(); }
      shape(ctx, (c) => c.roundRect(bx * .6 + sw * .34, -bh * .64, 37, 41, 5), top, 6);
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(bx * .6 + sw * .34 + 18.5, -bh * .64 + 20, 10, 0, 7); ctx.fill();
    } else if (outfit === 'teacher') { shape(ctx, poly([[bx - 35, -bh - 20], [bx, -bh * .34], [bx + 35, -bh - 20]]), '#FFF3D9', 7); ln((c) => { c.moveTo(bx, -bh * .34); c.lineTo(bx, 40); }); }
  }
  ctx.fillStyle = SHADE; ctx.beginPath(); ctx.ellipse(-hw * 1.25 - bx, -bh * .3, hw * .78, bh, 0, 0, 7); ctx.fill();
  ctx.fillRect(-200, -bh - 20, 400, 37); // shadow from the head
  ctx.restore(); shape(ctx, body, null);
  if (o.back) return;
  if (outfit !== 'teacher') for (const s of [-1, 1]) shape(ctx, poly([[bx, -bh + 14], [bx + s * 25, -bh + 43], [bx + s * 55, -bh + 4], [bx + s * 35, -bh - 18]]), WHITE, 7);
  if (outfit === 'blouse') { // school necktie
    shape(ctx, poly([[bx - 9, -bh + 20], [bx - 19, -bh + 102], [bx, -bh + 124], [bx + 19, -bh + 102], [bx + 9, -bh + 20]]), cfg.bottom, 7);
    shape(ctx, (c) => c.roundRect(bx - 16, -bh + 8, 32, 25, 8), cfg.bottom, 7);
  }
  if (cfg.lanyard) {
    ln((c) => { c.moveTo(bx - 36, -bh - 6); c.quadraticCurveTo(bx - 25, -bh + 80, bx - 2, -bh + 106); c.quadraticCurveTo(bx + 25, -bh + 80, bx + 36, -bh - 6); }, 8, accent);
    shape(ctx, (c) => c.roundRect(bx - 25, -bh + 102, 46, 60, 6), WHITE, 7); ctx.fillStyle = '#6FA8DC'; ctx.fillRect(bx - 15, -bh + 114, 26, 22);
  }
  if (cfg.sash) {
    shape(ctx, poly([[sw * .9, -bh + 12], [sw * .52, -bh - 6], [-hw * .98, -22], [-hw * .9, 12]]), cfg.sash, 8);
    ctx.save(); ctx.translate(-2, -bh * .49); ctx.rotate(-.94); ctx.fillStyle = WHITE; ctx.font = '900 26px "Arial Black"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PRES', 0, 2); ctx.restore();
  }
}

// ---------------------------------------------------------------- the cast
const navy = '#26365F', white = '#E9F0F8';
const student = { sw: 80, hw: 80, bh: 222, headR: 158, leg: 292, top: white, bottom: navy, accent: '#E2483D', hairColor: '#2A2431', hairHi: '#5B4F6B', shoe: '#1B1A20', outfit: 'polo' };
export const BARKADA = {
  // main trio: the page's own Carlo, Bea and Mikey, back in third year high school
  carlo: { ...student, name: 'Carlo', height: 1.52, hair: 'sidepart', accent: '#4B8FD9' },
  bea:   { ...student, name: 'Bea', height: 1.50, hair: 'ponytail', outfit: 'blouse', sw: 68, hw: 70, bh: 210, accent: '#F4C430', lash: true, hairColor: '#33222B', hairHi: '#75505F' },
  mikey: { ...student, name: 'Mikey', height: 1.56, hair: 'messy', outfit: 'openpolo', sw: 76, hw: 72, accent: '#F2B632', browW: 14, tsinelas: '#F2B632', hairColor: '#221F2C' },
  // classroom regulars (guest roles)
  pres:  { ...student, name: 'Pres', height: 1.42, hair: 'braids', outfit: 'blouse', sw: 64, hw: 72, bh: 190, leg: 250, headR: 162, glasses: '#B3261E', sash: '#C8342B', lash: true },
  jun:   { ...student, name: 'Jun', height: 1.80, hair: 'flattop', sw: 78, hw: 70, bh: 284, leg: 372, headR: 146, accent: '#2E9E6B', browW: 14 },
  maam:  { ...student, name: "Ma'am Santos", height: 1.66, hair: 'bun', outfit: 'teacher', sw: 82, hw: 96, bh: 246, leg: 300, top: '#1E8A84', bottom: '#2C2F45', accent: '#E9B44C', glasses: '#5A2A1C', lanyard: true, lash: true, mole: true, hairColor: '#3A2A2A', hairHi: '#7C5C55' }
};
// Background classmates: pick any number, always the same look for the same number.
const XT = [['bob', 'blouse'], ['curly', 'polo'], ['sidepart', 'polo'], ['ponytail', 'blouse'], ['flattop', 'openpolo'], ['braids', 'blouse'], ['messy', 'polo'], ['bob', 'blouse']];
const XC = [['#2A2431', '#5B4F6B'], ['#4A3026', '#85604C'], ['#1F2430', '#4E5A72'], ['#3A2430', '#74505F']], XA = ['#E2678A', '#3FA7A0', '#E9873A', '#7B6BD0', '#4B8FD9'];
export function extraConfig(i) {
  const [hair, outfit] = XT[i % 8], [hairColor, hairHi] = XC[(i * 3 + 1) % 4], girl = outfit === 'blouse';
  return { ...student, name: 'classmate ' + i, hair, outfit, hairColor, hairHi, accent: XA[(i * 2) % 5], lash: girl, sw: girl ? 68 : 78 + (i % 3) * 8, hw: girl ? 72 : 76 + (i % 3) * 12, height: 1.46 + ((i * 7) % 5) * .03, glasses: i % 5 === 1 ? '#23305A' : undefined };
}

// ---------------------------------------------------------------- the rig
export function createBarkada(id, opts = {}) {
  const base = typeof id === 'number' ? extraConfig(id) : BARKADA[id];
  if (!base) throw new Error(`Unknown character "${id}". Known: ${Object.keys(BARKADA).join(', ')} or a number for a classmate`);
  const cfg = { ...base, ...opts }, res = opts.res || 1.4;
  const headY = -cfg.bh - cfg.headR * .84, M = cfg.height / (cfg.leg + cfg.bh + cfg.headR * 1.95); // metres per ink pixel
  const canvas = document.createElement('canvas'); canvas.width = CW * res; canvas.height = CH * res;
  const ctx = canvas.getContext('2d', { willReadFrequently: true }), tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .12, side: THREE.DoubleSide, toneMapped: false, color: opts.tint || 0xFFFFFF });
  const geo = new THREE.PlaneGeometry(CW * M, CH * M); geo.translate(0, (GROUND - CH / 2) * M, 0);
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .4 });
  const group = new THREE.Group(); group.add(mesh);
  // soft contact shadow on the floor
  const bc = document.createElement('canvas'); bc.width = bc.height = 64;
  const b2 = bc.getContext('2d'), g = b2.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(20,6,10,.62)'); g.addColorStop(1, 'rgba(20,6,10,0)'); b2.fillStyle = g; b2.fillRect(0, 0, 64, 64);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(.62, .36), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = .006; group.add(blob);

  function drawLegs(o, hip) {
    const pants = cfg.outfit === 'polo' || cfg.outfit === 'openpolo';
    for (const s of [-1, 1]) {
      const a = [s * cfg.hw * .46, 10], ft = (s < 0 ? o.footL : o.footR) || [0, 0]; let pts;
      if (o.seat) { const foot = [s * (cfg.hw * .6 + 4) + ft[0], -hip - 12 + ft[1]]; pts = [a, [s * (cfg.hw * .62 + 22), 24], foot]; }
      else { const r = ik(a, [s * cfg.hw * .5 + ft[0], -hip - 13 + ft[1]], cfg.leg * .5, cfg.leg * .475, (ft[2] ?? s) > 0 ? -1 : 1); pts = [a, r.joint, r.end]; }
      const foot = pts[2], knee = pts[1], d = ft[2] ?? (s * .7 + o.turn);
      if (pants) tube(ctx, [pts[0], pts[1], [foot[0], foot[1] - 12]], 33, cfg.bottom);
      else { tube(ctx, pts, 15); if (cfg.outfit === 'blouse') tube(ctx, [[lerp(foot[0], knee[0], .3), lerp(foot[1], knee[1], .3)], foot], 17, WHITE); }
      ctx.save(); ctx.translate(foot[0] + d * 10, foot[1] + 1);
      if (cfg.tsinelas) { shape(ctx, (c) => c.ellipse(0, -1, 24, 13, 0, 0, 7), WHITE, 8); shape(ctx, (c) => c.roundRect(-34, 3, 68, 13, 6), cfg.tsinelas, 7); shape(ctx, (c) => c.arc(0, 5, 18, Math.PI, 0), null, 9, '#D8402F'); }
      else shape(ctx, (c) => { c.moveTo(-31, 13); c.quadraticCurveTo(-33, -19, 2, -18); c.quadraticCurveTo(33, -13, 33, 13); c.closePath(); }, cfg.shoe, 8);
      ctx.restore();
    }
  }
  function drawArm(o, s, t, kind, prop) {
    const a = [s * cfg.sw * .8, -cfg.bh + 34], r = [1, -1].map((b) => ik(a, t, 112, 116, b)).sort((m, n) => s * (n.joint[0] - m.joint[0]))[0], q = r.joint; // elbow always points outwards
    tube(ctx, [a, [q[0] * 1.5 - (a[0] + r.end[0]) * .25, q[1] * 1.5 - (a[1] + r.end[1]) * .25], r.end], 15.5);
    const k = cfg.outfit === 'teacher' ? .95 : .62; tube(ctx, [[a[0] - s * 6, a[1] + 2], [lerp(a[0], q[0], k), lerp(a[1], q[1], k)]], 37, cfg.top);
    drawHand(ctx, r.end, q, s, kind, prop);
  }
  function drawHead(o, breathe) {
    const R = cfg.headR, H = HAIR[cfg.hair], T = o.turn, sw = o.sway + Math.sin(o.time * 2.1) * .05 - o.headTilt * .8, hair = (fn, t) => fn && fn(ctx, R, t, sw, cfg.hairColor, cfg.hairHi, cfg);
    ctx.save(); ctx.translate(T * 10, headY + breathe); ctx.translate(0, R * .8); ctx.rotate(o.headTilt); ctx.translate(0, -R * .8);
    const path = (c) => spline(c, [[0, -R], [R * .75, -R * .7], [R * 1.04, 0], [R * .77, R * .7], [T * 10, R * .98], [-R * .77, R * .7], [-R * 1.04, 0], [-R * .75, -R * .7]], true);
    if (o.back) {
      for (const s of [-1, 1]) shape(ctx, (c) => c.ellipse(s * R * 1.04, R * .16, 19, 27, 0, 0, 7), WHITE, 9);
      shape(ctx, path, WHITE); hair(H.front, 0);
      shape(ctx, (c) => spline(c, [[-R * 1.02, -R * .2], [-R * .86, R * .56], [0, R * .7], [R * .86, R * .56], [R * 1.02, -R * .2], [0, -R * .9]], true), cfg.hairColor, 0);
      shape(ctx, (c) => spline(c, [[-R * 1.02, 0], [-R * .86, R * .56], [0, R * .7], [R * .86, R * .56], [R * 1.02, 0]]), null); sheen(ctx, R, 0, cfg.hairHi); hair(H.back, 0);
    } else {
      hair(H.back, T);
      for (const s of [-1, 1]) { const vis = 1 - s * T * .55; if (vis > .55) { shape(ctx, (c) => c.ellipse(s * R * 1.02 - T * 16, R * .16, 21 * vis, 28, 0, 0, 7), WHITE, 9); shape(ctx, (c) => c.arc(s * R * 1.05 - T * 16, R * .17, 9, s > 0 ? -1.2 : 2, s > 0 ? 1.2 : 4.3), null, 5); } }
      shape(ctx, path, WHITE, 0);
      ctx.save(); ctx.beginPath(); path(ctx); ctx.clip(); ctx.fillStyle = SHADE; // crescent of shade on the lower left
      ctx.beginPath(); ctx.rect(-400, -400, 800, 800); ctx.moveTo(R * 1.18, -R * .14); ctx.ellipse(R * .13, -R * .14, R * 1.05, R, 0, 0, Math.PI * 2, true); ctx.fill('evenodd');
      if (o.gloom) { const gg = ctx.createLinearGradient(0, -R, 0, R * .4); gg.addColorStop(0, `rgba(58,48,120,${.75 * o.gloom})`); gg.addColorStop(1, 'rgba(58,48,120,0)'); ctx.fillStyle = gg; ctx.fillRect(-R * 1.2, -R, R * 2.4, R * 1.5); }
      ctx.restore(); shape(ctx, path, null);
      drawFace(ctx, o, cfg); hair(H.front, T); if (cfg.glasses) drawGlasses(ctx, o, cfg);
    }
    if (o.sweat) { const x = R * 1.0, y = -R * .52 + (o.time * .9 % 1) * 24; shape(ctx, (c) => { c.moveTo(x, y - 33); c.bezierCurveTo(x + 32, y + 18, x - 32, y + 18, x, y - 33); }, '#7CCBFF', 7); }
    if (o.vein) { ctx.save(); ctx.translate(R * .8, -R * .86); const k = 1 + .12 * Math.sin(o.time * 14); ctx.scale(k, k); for (const [lw, col] of [[17, INK], [8, '#E8392E']]) for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); shape(ctx, (c) => { c.moveTo(9, 30); c.quadraticCurveTo(9, 9, 30, 9); }, null, lw, col); } ctx.restore(); }
    if (o.zzz) for (let i = 0; i < 3; i++) { const u = (o.time * .45 + i / 3) % 1; ctx.save(); ctx.globalAlpha = Math.sin(u * Math.PI); ctx.font = `900 ${34 + u * 44}px "Arial Black"`; ctx.lineWidth = 11; ctx.strokeStyle = INK; ctx.fillStyle = WHITE; ctx.strokeText('Z', R * .9 + u * 90, -R * .7 - u * 170); ctx.fillText('Z', R * .9 + u * 90, -R * .7 - u * 170); ctx.restore(); }
    ctx.restore();
  }
  function setPose(p = {}) {
    const o = { time: 0, expr: 'neutral', turn: 0, nod: 0, look: [0, 0], talk: 0, blink: false, tilt: 0, headTilt: 0, squash: 0, hop: 0, seat: 0, back: false, sway: 0, skirt: 0, crouch: 0, ...p };
    o.turn = clamp(o.turn, -1, 1);
    const breathe = Math.sin(o.time * 3.4 + cfg.height * 9) * 3;
    const hL = o.handL || [-cfg.hw - 36, -8 + breathe], hR = o.handR || [cfg.hw + 36, -8 + breathe];
    ctx.setTransform(res, 0, 0, res, 0, 0); ctx.clearRect(0, 0, CW, CH); ctx.lineCap = ctx.lineJoin = 'round';
    ctx.save(); ctx.translate(CW / 2, GROUND - o.hop / M); ctx.scale(1 + o.squash * .7, 1 - o.squash);
    const hip = o.seat ? -o.seat / M - 26 : -cfg.leg - 14 + o.crouch; ctx.translate(0, hip);
    drawLegs(o, hip); ctx.rotate(o.tilt);
    // arms: wide ones behind the body, inward ones in front of it, hands on the face last of all
    const arms = [[-1, hL, o.shapeL, o.propL], [1, hR, o.shapeR, o.propR]].map((a) => { const x = Math.abs(a[1][0]), high = a[1][1] < -cfg.bh + 10 && x < cfg.headR * 1.1; return [...a, high ? 2 : x > cfg.hw * .95 && !a[3] ? 0 : 1]; });
    const draw = (layer) => arms.filter((a) => a[4] === layer).forEach((a) => drawArm(o, ...a));
    if (o.back) { draw(1); draw(0); drawTorso(ctx, cfg, o); } else { draw(0); drawTorso(ctx, cfg, o); draw(1); }
    drawHead(o, breathe); draw(2);
    ctx.restore(); tex.needsUpdate = true;
    blob.visible = !o.seat; blob.scale.setScalar(1 / (1 + o.hop * 2.5));
  }
  const v = new THREE.Vector3();
  return { group, mesh, canvas, cfg, name: cfg.name, setPose, M,
    place(x, y, z) { group.position.set(x, y, z); },
    // Turn to the camera's DIRECTION, not its position: all cards stay parallel, so neighbours never slice through each other.
    faceCamera(cam) { cam.getWorldDirection(v); group.rotation.y = Math.atan2(-v.x, -v.z); } };
}

// ---------------------------------------------------------------- motion helpers (all pure functions of time)
export const blink = (t, seed = 0) => ((Math.floor(t * 30) + seed * 41) % 103) < 4;
// Lip sync from the word timings: cycles mouth shapes while a word is being spoken, closes between words.
export function talkShape(words, t) { const w = words.find((x) => t >= x.start && t <= x.end); return w ? [2, 1, 3, 1, 2, 0][Math.floor((t - w.start) * 12 + w.word.length) % 6] : 0; }
// Walk cycle. ph in radians, dir -1 left / 1 right. Returns feet, hop and swinging arms.
export function walk(ph, dir = 1, k = 1) {
  const s = Math.sin(ph), c = Math.cos(ph);
  return { footL: [s * 78 * k * dir, -Math.max(0, c) * 52 * k, dir], footR: [-s * 78 * k * dir, -Math.max(0, -c) * 52 * k, dir], hop: Math.abs(c) * .035 * k, handL: [-92 - s * 62 * dir, -38], handR: [92 - s * 62 * dir, -38], tilt: .07 * dir, turn: .6 * dir, skirt: s * 8 };
}
// Blend pose keys: keys = [[time, pose], ...]. Numbers and number arrays ease with a little overshoot; faces and props snap in one frame.
export function poseAt(keys, t, blend = .24) {
  let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
  const b = keys[i][1]; if (!i) return { ...b };
  const a = keys[i - 1][1], x = clamp((t - keys[i][0]) / blend, 0, 1); if (x >= 1) return { ...b };
  const u = 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2, out = { ...b };
  for (const k in b) {
    const p = a[k], q = b[k];
    if (k === 'talk' || k === 'seat') continue;
    if (typeof q === 'number') out[k] = lerp(typeof p === 'number' ? p : 0, q, u);
    else if (Array.isArray(q) && Array.isArray(p)) out[k] = q.map((n, j) => lerp(p[j] ?? n, n, u));
  }
  return out;
}
