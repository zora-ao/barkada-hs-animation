// Funny dances for the Barkada cast. Every dance is a pure function of the beat, so it always lands on the music.
//   const b = (t - songStart) * BPM / 60;
//   cast.mikey.setPose({ expr: 'smug', ...dance('budots', b, cast.mikey.M) });
// Returned extras that are not part of the rig pose: spin (card width, -1..1, for paper-thin turns) and roll (whole body, radians).
const S = Math.sin, C = Math.cos, PI = Math.PI, mix = (a, b, u) => a + (b - a) * u;
const snap = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const sway = (b, k = 2.4) => Math.tanh(S(b * PI) * k) / Math.tanh(k);            // left-right once every two beats, with a hold on each side
const bump = (b) => Math.abs(S(b * PI));                                          // up on the off-beat, down on the beat
const pick = (list, b, q = .3) => { const i = Math.floor(b), n = list.length, p = list[((i - 1) % n + n) % n], c = list[(i % n + n) % n], u = snap((b - i) / q); // hold a pose, then hit the next one
  const out = {}; for (const k in c) out[k] = typeof c[k] === 'number' ? mix(p[k] ?? 0, c[k], u) : Array.isArray(c[k]) ? c[k].map((v, j) => mix(p[k]?.[j] ?? v, v, u)) : c[k]; return out; };
// bend the knees by d ink units: hips go down, feet stay on the floor, knees open outwards
const crouch = (d, M, w = 26, l = 0, r = 0) => ({ hop: -d * M, footL: [-w, -d - l, -1], footR: [w, -d - r, 1] });

export const DANCES = {
  // Davao street style: very low, knees open, arms swimming, face completely serious
  budots(b, M) { const a = sway(b, 1.4), q = S(b * PI * 2); return { ...crouch(96 + 26 * q, M, 62 + 18 * q), lean: a * .2, tilt: -a * .22, turn: a * .5, handL: [-96 + a * 78, -176 + q * 54], handR: [96 + a * 78, -176 - q * 54], shapeL: 'open', shapeR: 'open' }; },
  // both stiff arms swing to the same side while the hips go to the other
  floss(b, M) { const a = sway(b * 2, 2), f = S(b * PI); return { ...crouch(20 + 14 * bump(b * 2), M, 22), lean: -a * .24, tilt: a * .2, turn: -a * .3, handL: [-34 + a * 206, -66 - 26 * f], handR: [34 + a * 206, -66 + 26 * f], shapeL: 'open', shapeR: 'open' }; },
  // right angles only, one pose per half beat, with a little machine shudder
  robot(b, M) { const U = [-272, -262], D = [-236, -34], I = [-30, -170], m = (p) => [-p[0], p[1]], p = pick([{ handL: U, handR: m(D), tilt: -.14, turn: -.85, lean: -.1, dip: 0 }, { handL: D, handR: m(U), tilt: .14, turn: .85, lean: .1, dip: 0 }, { handL: U, handR: m(U), tilt: 0, turn: 0, lean: 0, dip: 60 }, { handL: I, handR: [226, -190], tilt: .24, turn: .6, lean: .16, dip: 20 }, { handL: [-226, -190], handR: m(I), tilt: -.24, turn: -.6, lean: -.16, dip: 20 }], b * 2, .2), j = S(b * 60) * Math.exp(-(b * 2 % 1) * 6); return { ...p, ...crouch(8 + p.dip, M, 22 + p.dip * .6), tilt: p.tilt + j * .04, lean: p.lean + j * .02, shapeL: 'open', shapeR: 'open' }; },
  // elbows out, flapping twice a beat, neck pecking, one leg always in the air
  chicken(b, M) { const f = bump(b * 2), leg = Math.floor(b) % 2, u = bump(b); return { ...crouch(34, M, 20, leg ? 0 : 70 * u, leg ? 70 * u : 0), lean: (leg ? -1 : 1) * .12, turn: (Math.floor(b / 2) % 2 ? -1 : 1) * .65, nod: f * .35, tilt: S(b * PI * 2) * .16, handL: [-236, -70 - f * 170], handR: [236, -70 - f * 170], shapeL: 'open', shapeR: 'open' }; },
  // hopping from foot to foot over bamboo poles that are not there
  tinikling(b, M) { const leg = Math.floor(b) % 2, u = bump(b), a = leg ? 1 : -1; return { hop: u * .16, footL: [-10, leg ? -10 : -96 * u, -1], footR: [10, leg ? -96 * u : -10, 1], lean: a * .1, tilt: -a * .12, turn: a * .3, handL: [-150, -330 - a * 34], handR: [150, -330 + a * 34], shapeL: 'open', shapeR: 'open' }; },
  // a wave that travels from one hand, through the shoulders, to the other
  noodle(b, M) { const p = b * PI; return { ...crouch(26 + 16 * S(p), M, 30), lean: S(p - 1.2) * .13, tilt: S(p - 2) * .2, turn: S(p * .5) * .5, handL: [-214, -196 + S(p) * 118], handR: [214, -196 + S(p - 2.4) * 118], shapeL: 'open', shapeR: 'open' }; },
  // point at the ceiling, point at the floor, big hip
  disco(b, M) { const up = Math.floor(b) % 2, u = snap((b % 1) / .3), k = up ? u : 1 - u; return { ...crouch(22, M, 40), lean: mix(.16, -.14, k), tilt: mix(.16, -.16, k), turn: mix(-.4, .5, k), handR: [mix(-64, 196, k), mix(-34, -372, k)], handL: [-118, -70], shapeR: 'point' }; },
  // one hand on the head, the other arm waters the whole classroom in little jerks
  sprinkler(b, M) { const s = Math.floor(b * 4) / 4, u = (s % 4) / 4, x = u < .8 ? mix(-60, 226, u / .8) : mix(226, -60, (u - .8) / .2); return { ...crouch(14 + 14 * bump(b), M, 30), lean: x / 226 * .12, tilt: x / 226 * .16, turn: mix(-.6, .8, (x + 60) / 286), handL: [-104, -392], handR: [x, -216], shapeR: 'open' }; },
  // arms straight to one side, stiff hop, other side
  zombie(b, M) { const a = sway(b * .5 + .25, 5), u = bump(b); return { hop: u * .12, footL: [0, 0, -1], footR: [0, 0, 1], squash: (1 - u) * .05, lean: a * .1, tilt: -a * .26, turn: a * .8, handL: [a > 0 ? -18 : -226, -214], handR: [a > 0 ? 226 : 18, -214] }; },
  // rowing a boat that is not there
  boat(b, M) { const a = S(b * PI), q = C(b * PI); return { ...crouch(40 + 22 * q, M, 44), lean: a * .22, tilt: a * .12, turn: .35, handL: [-70 + a * 84, -150 + q * 52], handR: [66 + a * 84, -190 + q * 52] }; },
  // the paper-thin twirl, then a proud landing
  twirl(b, M) { const c = b % 4, u = snap(c / 2.2), on = c < 2.2; return { ...crouch(on ? 4 : 30 * Math.exp(-(c - 2.2) * 3), M, 12), spin: C(u * PI * 6), tilt: on ? 0 : S(c * 9) * .08, turn: 0, handL: on ? [-60, -404] : [-206, -250], handR: on ? [60, -404] : [206, -250], shapeL: 'open', shapeR: 'open' }; },
  // hair first, everything else follows
  headbang(b, M) { const u = C(b * PI * 2) * .5 + .5; return { ...crouch(44 + 16 * u, M, 58), nod: u * .95, lean: S(b * PI) * .07, tilt: S(b * PI) * .3, turn: 0, handL: [-128, -250 - u * 60], handR: [128, -250 - (1 - u) * 60], shapeR: 'peace', shapeL: 'peace' }; }
};
// name: a dance. b: beats since the song started. M: metres per ink unit of the character (cast.x.M)
export const dance = (name, b, M) => DANCES[name](b, M);
