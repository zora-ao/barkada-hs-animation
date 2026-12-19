// Game-engine finishing for the 3D world: contact shading (screen-space ambient occlusion), glow and colour grading.
// Only lit 3D materials get the contact shading, so the flat 2D characters keep their clean look.
//   const post = createPost(renderer, scene, camera, W, H);  post.ao()  before each render;  post.grade(ctx2d, canvas, mood)  after it
import * as THREE from '../node_modules/three/build/three.module.js';

export function createPost(renderer, scene, camera, W, H, o = {}) {
  const w = W >> 1, h = H >> 1, mk = (extra) => new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...extra });
  const depthRT = mk({ depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }), aoRT = mk(), blurRT = mk();
  const uAO = { value: blurRT.texture }, uRes = { value: new THREE.Vector2(W, H) }, uK = { value: o.strength ?? 1 };
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), quadScene = new THREE.Scene(); quad.frustumCulled = false; quadScene.add(quad);
  const vs = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const aoMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tD: { value: depthRT.depthTexture }, uInv: { value: camera.projectionMatrixInverse }, uP: { value: camera.projectionMatrix }, uPx: { value: new THREE.Vector2(1 / w, 1 / h) }, uR: { value: o.radius ?? .34 } }, vertexShader: vs, fragmentShader: `
    varying vec2 v; uniform sampler2D tD; uniform mat4 uInv, uP; uniform vec2 uPx; uniform float uR;
    vec3 pos(vec2 u){ vec4 p = uInv * vec4(vec3(u, texture2D(tD, u).x) * 2. - 1., 1.); return p.xyz / p.w; }
    void main(){
      if (texture2D(tD, v).x > .99999) { gl_FragColor = vec4(1.); return; }
      vec3 p = pos(v), r = pos(v + vec2(uPx.x, 0.)) - p, l = p - pos(v - vec2(uPx.x, 0.)), t = pos(v + vec2(0., uPx.y)) - p, b = p - pos(v - vec2(0., uPx.y));
      vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
      float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, occ = 0.;
      for (int i = 0; i < 14; i++) {
        float fi = float(i) + .5, a = a0 + fi * 2.39996, rr = sqrt(fi / 14.);
        vec4 q = uP * vec4(p, 1.); vec2 s = v + vec2(cos(a), sin(a)) * rr * uR * vec2(uP[0][0], uP[1][1]) * .5 / max(.4, q.w);
        vec3 d = pos(s) - p; float L = length(d); occ += max(0., dot(n, d / (L + 1e-4)) - .12) * smoothstep(uR * 2.2, uR * .4, L);
      }
      gl_FragColor = vec4(vec3(clamp(1. - occ / 14. * 2.5, 0., 1.)), 1.);
    }` });
  const blurMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tA: { value: aoRT.texture }, tD: { value: depthRT.depthTexture }, uPx: { value: new THREE.Vector2(1 / w, 1 / h) }, uNF: { value: new THREE.Vector2(camera.near, camera.far) } }, vertexShader: vs, fragmentShader: `
    varying vec2 v; uniform sampler2D tA, tD; uniform vec2 uPx, uNF; float z(vec2 u){ float d = texture2D(tD, u).x; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
    void main(){ float z0 = z(v), s = 0., k = 0.; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { vec2 u = v + vec2(float(i), float(j)) * uPx * 1.3; float g = exp(-abs(z(u) - z0) * 9. / max(.5, z0 * .5)); s += texture2D(tA, u).r * g; k += g; } gl_FragColor = vec4(vec3(s / k), 1.); }` });
  const patched = new Set();
  const patch = () => scene.traverse((m) => { // call after the world is built
    const mat = m.material; if (!mat || !m.isMesh) return; if (!mat.transparent && mat.depthWrite !== false && !m.userData.flat) m.layers.enable(1);
    if (!mat.isMeshStandardMaterial || patched.has(mat)) return; patched.add(mat);
    mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uAO, uAORes: uRes, uAOK: uK }); s.fragmentShader = 'uniform sampler2D uAO; uniform vec2 uAORes; uniform float uAOK;\n' + s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n float sAO = mix(1., texture2D(uAO, gl_FragCoord.xy / uAORes).r, uAOK); vec3 sTint = mix(vec3(.16, .10, .20), vec3(1.), sAO); reflectedLight.indirectDiffuse *= sTint; reflectedLight.indirectSpecular *= sAO; reflectedLight.directDiffuse *= mix(vec3(1.), sTint, .55); reflectedLight.directSpecular *= sAO;'); }; mat.needsUpdate = true;
  });
  const flatDepth = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const full = (mat, rt) => { quad.material = mat; renderer.setRenderTarget(rt); renderer.render(quadScene, quadCam); };
  const small = document.createElement('canvas'); small.width = W >> 3; small.height = H >> 3; const sx = small.getContext('2d');
  return { patch,
    ao() {
      const layers = camera.layers.mask, auto = renderer.shadowMap.autoUpdate, bg = scene.background; renderer.shadowMap.autoUpdate = false; camera.layers.set(1); scene.overrideMaterial = flatDepth; scene.background = null;
      renderer.setRenderTarget(depthRT); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = null; scene.background = bg; camera.layers.mask = layers; full(aoMat, aoRT); full(blurMat, blurRT); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = auto;
    },
    grade(x, src, night = 0) { // x: 2D context that already holds the frame
      sx.filter = 'brightness(.82) contrast(2.1) saturate(1.25)'; sx.globalAlpha = 1; sx.drawImage(x.canvas, 0, 0, small.width, small.height); sx.filter = 'none';
      x.save(); x.globalCompositeOperation = 'screen'; x.filter = 'blur(26px)'; x.globalAlpha = .17 + night * .06; x.drawImage(small, 0, 0, W, H); x.filter = 'none';
      x.globalAlpha = 1; x.globalCompositeOperation = 'soft-light'; const g = x.createLinearGradient(W, 0, 0, H); g.addColorStop(0, 'rgba(255,186,96,.22)'); g.addColorStop(.55, 'rgba(255,186,96,.03)'); g.addColorStop(1, `rgba(40,64,168,${.2 + night * .1})`); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'lighten'; x.fillStyle = 'rgb(15,13,32)'; x.fillRect(0, 0, W, H); x.restore(); // blacks settle into deep blue, never dead black
    } };
}
