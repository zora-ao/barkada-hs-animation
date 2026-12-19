// Puts the version 2 cast (barkada_look.js) into a 3D scene as painted cards that act.
//   const bea = createLook('bea'); scene.add(bea.group);
//   bea.setPose({ time, expr: 'deadpan', turn: .4, handR: [120, -60], propR: 'pen' }); bea.place(x, y, z); bea.faceCamera(camera);
// Classmates are 'x0' to 'x11'. Everything is a pure function of the pose: no random, no clock.
import * as THREE from '../node_modules/three/build/three.module.js';
import { drawBarkada, CAST } from './barkada_look.js';
export { CAST, PROPS, INK, drawHead } from './barkada_look.js';
export { blink, talkShape, poseAt, walk } from './barkada_rig.js';
// shared light for every character: side the light comes from (-1 left, 1 right of screen), rim colour and strength, shade colour
export const LIGHT = { uSide: { value: new THREE.Vector2(1, .6) }, uRim: { value: new THREE.Color('#FFD9A0') }, uRimK: { value: .5 }, uShade: { value: new THREE.Color('#B9B4DA') }, uShadeK: { value: .5 } };
let blobTex; const blob = () => { if (blobTex) return blobTex; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 3, 64, 64, 62); g.addColorStop(0, 'rgba(14,4,16,.8)'); g.addColorStop(.45, 'rgba(14,4,16,.38)'); g.addColorStop(1, 'rgba(14,4,16,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (blobTex = new THREE.CanvasTexture(c)); };
const CW = 880, CH = 1180, GROUND = 1140; // card size in ink units
const HEIGHTS = { carlo: 1.5, bea: 1.44, mikey: 1.54, pres: 1.36, jun: 1.78, maam: 1.66, carmela: 1.5 };
export function createLook(id, opts = {}) {
  const cfg = CAST[id]; if (!cfg) throw new Error(`Unknown character "${id}". Known: ${Object.keys(CAST).join(', ')}`);
  const res = opts.res || 1.4, height = opts.height || HEIGHTS[id] || 1.46 + (cfg.leg % 7) * .02, M = height / (cfg.leg * 1.16 + cfg.H + 290); // metres per ink unit
  const canvas = document.createElement('canvas'); canvas.width = Math.round(CW * res); canvas.height = Math.round(CH * res);
  const ctx = canvas.getContext('2d', { willReadFrequently: true }), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(CW * M, CH * M); geo.translate(0, (GROUND - CH / 2) * M, 0);
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: .12, side: THREE.DoubleSide, toneMapped: false }), mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.userData.flat = true;
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, LIGHT); s.fragmentShader = 'uniform vec2 uSide; uniform vec3 uRim, uShade; uniform float uRimK, uShadeK;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    float lit = smoothstep(.28, .66, .5 + (vMapUv.x - .5) * uSide.x * 1.5 + (vMapUv.y - .45) * uSide.y * .5); diffuseColor.rgb *= mix(mix(vec3(1.), uShade, uShadeK), vec3(1.), lit);
    float edge = 1. - texture2D(map, vMapUv + vec2(.0026, .0019) * uSide).a; diffuseColor.rgb = mix(diffuseColor.rgb, uRim, clamp(edge * uRimK, 0., 1.) * diffuseColor.a);`); };
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .4 });
  const group = new THREE.Group(); group.add(mesh); const foot = new THREE.Mesh(new THREE.PlaneGeometry(.62, .34), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false })); foot.rotation.x = -Math.PI / 2; foot.renderOrder = -1; if (opts.contact !== false) group.add(foot); const v = new THREE.Vector3();
  return { id, group, mesh, cfg, M, name: cfg.name,
    setPose(p = {}) {
      ctx.setTransform(res, 0, 0, res, 0, 0); ctx.clearRect(0, 0, CW, CH); ctx.translate(CW / 2, GROUND);
      drawBarkada(ctx, id, { time: 0, ...p, live: true, seat: p.seat ? p.seat / M + 12 : 0, hop: (p.hop || 0) / M }); map.needsUpdate = true;
    },
    place(x, y, z) { group.position.set(x, y, z); foot.position.y = .012 - y; foot.visible = y > -.06; foot.material.opacity = Math.max(.25, 1 - y * 3); },
    tint(c) { mat.color.set(c); }, // let the mood of the room colour the character
    faceCamera(cam) { cam.getWorldDirection(v); group.rotation.y = Math.atan2(-v.x, -v.z); } }; // camera direction, so cards stay parallel
}
