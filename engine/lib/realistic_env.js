// =========================================================================
// STUDIO-GRADE PROCEDURAL 3D PHILIPPINE ENVIRONMENT LIBRARY (Three.js WebGL2)
// Replaces blocky primitives with true sculpted 3D architecture & PBR nature:
//   1. Multi-octave FBM 3D Heightmap Terrain with carved riverbed & vertex biome shading + PBR normal maps
//   2. Rugged 3D Displaced Mount Mayon Volcano & 3-tier jagged mountain ranges (ZERO smooth spheres!)
//   3. Curved Coconut Palm Trees (CatmullRomCurve3 ringed trunks + coconuts + 12 arched serrated fronds!)
//   4. Lush Multi-Branch Tropical Canopy Trees (Narra/Mango) + Mossy Displaced Boulders
//   5. Architectural Bahay Kubo (stilts, cross-braces, bamboo stairs, porch, propped sawali shutters, overhanging nipa eaves!)
// =========================================================================
import * as THREE from '../node_modules/three/build/three.module.js';

export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return x - Math.floor(x); };
const hash2 = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123; return h - Math.floor(h); };

export function noise2D(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2D(x, y, octaves = 4) {
  let v = 0, amp = 0.5, freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    v += amp * noise2D(x * freq, y * freq);
    freq *= 2.04; amp *= 0.5;
  }
  return v;
}

export function makeTex(w, h, drawFn, rx = 1, ry = 1, isColor = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (rx > 1 || ry > 1) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, ry); }
  return tex;
}

// Generate a true tangent-space Normal Map from a grayscale height canvas!
export function makeNormalTex(w, h, heightFn, strength = 2.5, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const grid = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) grid[y * w + x] = heightFn(x / w, y / h);
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w, xp = (x + 1) % w;
      const ym = (y - 1 + h) % h, yp = (y + 1) % h;
      const dx = (grid[y * w + xp] - grid[y * w + xm]) * strength;
      const dy = (grid[yp * w + x] - grid[ym * w + x]) * strength;
      const len = Math.hypot(dx, dy, 1.0);
      const idx = (y * w + x) * 4;
      img.data[idx]     = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((( 1.0 / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  if (rx > 1 || ry > 1) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, ry); }
  return tex;
}

// =========================================================================
// 1. REAL 3D HEIGHTMAP BICOL VALLEY TERRAIN + CARVED RIVER CHANNEL
// =========================================================================
export function getRiverCenterX(z) {
  return 6.8 + Math.sin(z * 0.085) * 2.4 + Math.cos(z * 0.04) * 1.1;
}

export function getTerrainHeight(x, z) {
  // Flat-ish gently rolling valley floor where characters act (z = +8..-22, x = -6..+4)
  const rcx = getRiverCenterX(z);
  const distRiver = Math.abs(x - rcx);

  // Carved riverbed channel dipping down to -1.35m below water level (y = -0.35)!
  let riverCarve = 0;
  if (distRiver < 6.4) {
    const t = Math.max(0, 1 - distRiver / 6.4);
    riverCarve = -1.45 * t * t * (3 - 2 * t);
  }

  // Rolling organic hills rising smoothly on far left/right valley flanks & volcanic ridge on far-left (-14.5, -14)
  const micro = (fbm2D(x * 0.09 + 12, z * 0.09 + 7, 4) - 0.5) * 0.52;
  const valleyWall = Math.max(0, (Math.abs(x + 1.0) - 10.5) * 0.22);
  const hills = valleyWall * (0.65 + fbm2D(x * 0.06, z * 0.06, 3) * 1.35);

  // Sculpted natural volcanic crag ridge for Pagtuga around (-14.5, -14.0)
  const dRidge = Math.hypot((x + 14.5) * 0.85, (z + 14.0) * 0.95);
  const ridgeBump = dRidge < 7.5 ? 3.85 * Math.pow(Math.max(0, 1 - dRidge / 7.5), 1.65) : 0;

  // Keep central action zones gently grounded (soften micro-bumps near hero stage)
  const stageFlat = (x > -5.5 && x < 4.5 && z > -22 && z < 4) ? 0.22 : 1.0;

  return riverCarve + micro * stageFlat + hills + ridgeBump;
}

export function createRealisticTerrain() {
  const group = new THREE.Group();
  const size = 190, segs = 150;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const distRiver = Math.abs(x - getRiverCenterX(z));
    const n = fbm2D(x * 0.16 + 3.1, z * 0.16 + 5.7, 3);
    const isTrail = Math.abs(x + 0.8 + Math.sin(z * 0.12) * 1.2) < 2.2 && z > -22 && z < 8;

    if (y < -0.25 || distRiver < 4.6) {
      // Wet dark mossy river-bank mud & pebbles
      col.setRGB(0.24 + n * 0.07, 0.23 + n * 0.06, 0.18 + n * 0.05);
    } else if (isTrail) {
      // Warm packed earth village footpath
      col.setRGB(0.39 + n * 0.10, 0.32 + n * 0.08, 0.23 + n * 0.06);
    } else if (y > 2.2) {
      // Rugged dark volcanic basalt-moss highland rock
      col.setRGB(0.22 + n * 0.08, 0.24 + n * 0.08, 0.21 + n * 0.07);
    } else {
      // Lush rich tropical Philippine meadow & fern moss
      col.setRGB(0.20 + n * 0.11, 0.30 + n * 0.13, 0.17 + n * 0.07);
    }
    colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const soilNorm = makeNormalTex(256, 256, (u, v) => fbm2D(u * 18, v * 18, 4), 2.2, 16, 16);
  const soilRough = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#E5E5E5'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(190,190,190,0.35)' : 'rgba(248,248,248,0.35)';
      ctx.fillRect(hash(i * 2.1) * w, hash(i * 5.7) * h, 3, 3);
    }
  }, 16, 16, false);

  const terrainMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true, normalMap: soilNorm, normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: soilRough, roughness: 0.94, metalness: 0.0
  }));
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Realistic Flowing River Surface resting cleanly INSIDE the carved riverbed (y = -0.34)!
  const waterTex = makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1D3E57'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const rx = hash(i * 3.1) * w, ry = hash(i * 7.3) * h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(142, 198, 232, 0.24)' : 'rgba(14, 34, 52, 0.36)';
      ctx.beginPath(); ctx.ellipse(rx, ry, 28 + hash(i) * 48, 3 + hash(i * 2) * 3, 0, 0, Math.PI * 2); ctx.fill();
    }
  }, 3, 14, true);
  const waterNorm = makeNormalTex(256, 256, (u, v) => fbm2D(u * 10, v * 28, 3), 1.4, 3, 14);
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 150),
    new THREE.MeshStandardMaterial({
      map: waterTex, normalMap: waterNorm, normalScale: new THREE.Vector2(0.45, 0.45),
      color: 0x2F5F82, roughness: 0.22, metalness: 0.18, transparent: true, opacity: 0.92
    })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(7.2, -0.34, -8);
  group.add(waterMesh);

  return { group, waterTex, waterNorm };
}

// =========================================================================
// 2. SCULPTED RUGGED MOUNT MAYON VOLCANO + LAYERED DISTANT MOUNTAIN RANGES!
// =========================================================================
export function createRealisticMayon() {
  const g = new THREE.Group();
  const radSegs = 80, hSegs = 44;
  const geo = new THREE.CylinderGeometry(1.9, 28.5, 29.0, radSegs, hSegs, true);
  geo.translate(0, 14.5, 0);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const u = y / 29.0; // 0 = base, 1 = summit crater
    const ang = Math.atan2(z, x);

    // Iconic hyperbolic concave silhouette of real Mount Mayon!
    const idealR = 28.5 * Math.pow(1 - u, 1.44) + 1.85;
    // Sculpted radial volcanic gullies (ravines) + rocky ridge crags!
    const gully = Math.sin(ang * 13 + fbm2D(Math.cos(ang) * 2, u * 4, 2) * 2.2) * (0.75 * (1 - u * 0.45));
    const crag = (fbm2D(Math.cos(ang) * 3.5 + 4, u * 7.5 + 2, 4) - 0.5) * (1.85 * (1 - u * 0.35));
    const r = Math.max(1.4, idealR + gully + crag);

    // Jagged authentic crater rim notches at the very top
    const rimNotch = u > 0.92 ? (Math.sin(ang * 7) * 0.45 + Math.cos(ang * 11) * 0.25) * ((u - 0.92) / 0.08) : 0;
    pos.setXYZ(i, Math.cos(ang) * r, y + rimNotch, Math.sin(ang) * r);

    // Elevation-blended realistic volcanic biome colors (emerald jungle base -> ash scree -> dark basalt peak!)
    const n = fbm2D(ang * 3.0, u * 9.0, 3);
    if (u < 0.45) {
      // Lush emerald-olive volcanic rainforest slopes
      const mix = u / 0.45;
      col.setRGB(0.14 + mix * 0.11 + n * 0.05, 0.25 - mix * 0.02 + n * 0.06, 0.14 + mix * 0.07 + n * 0.04);
    } else if (u < 0.78) {
      // Misty grey-brown volcanic ash gullies & ridges
      const mix = (u - 0.45) / 0.33;
      col.setRGB(0.25 - mix * 0.06 + n * 0.06, 0.23 - mix * 0.05 + n * 0.05, 0.21 - mix * 0.02 + n * 0.05);
    } else {
      // Dark dramatic basalt summit cone catching glowing crater rim light!
      col.setRGB(0.16 + n * 0.05, 0.15 + n * 0.04, 0.17 + n * 0.05);
    }
    colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const rockNorm = makeNormalTex(256, 256, (u, v) => fbm2D(u * 22, v * 16, 4), 2.8, 6, 4);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true, normalMap: rockNorm, normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.94, metalness: 0.03, side: THREE.DoubleSide
  }));
  g.add(mesh);

  // Glowing HDR crater core & molten fissure veins on upper cone
  const craterGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.25, 0.20) });
  const craterGlow = new THREE.Mesh(new THREE.CircleGeometry(1.85, 24), craterGlowMat);
  craterGlow.rotation.x = -Math.PI / 2; craterGlow.position.y = 28.6;
  g.add(craterGlow);

  const volcanoLight = new THREE.PointLight(0xFF5A16, 0, 95, 1.25);
  volcanoLight.position.set(0, 31.5, 2.5);
  g.add(volcanoLight);

  return { group: g, craterGlowMat, volcanoLight };
}

// Multi-tier Jagged Distant Mountain Ranges (ZERO smooth semi-circle domes!)
export function createRuggedMountainRange(zDist = -78, width = 220, maxH = 16, colorHex = 0x2C3C54, seed = 1) {
  const segsX = 96, segsZ = 14;
  const geo = new THREE.PlaneGeometry(width, 28, segsX, segsZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const zEnv = Math.max(0, 1 - Math.abs(z) / 14);
    const ridge1 = Math.abs(fbm2D(x * 0.022 + seed * 7, z * 0.04 + seed, 4) - 0.42) * 2.1;
    const ridge2 = fbm2D(x * 0.06 + seed * 13, z * 0.08, 3);
    const h = (ridge1 * 0.72 + ridge2 * 0.45) * maxH * zEnv - 1.5;
    pos.setY(i, h);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.96, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0, zDist);
  return mesh;
}

// =========================================================================
// 3. REALISTIC CURVED COCONUT PALM TREES + TROPICAL CANOPY TREES + BOULDERS!
// =========================================================================
const palmBarkTex = makeTex(128, 512, (ctx, w, h) => {
  ctx.fillStyle = '#5B4635'; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) {
    ctx.fillStyle = 'rgba(34, 24, 16, 0.55)'; ctx.fillRect(0, y, w, 5);
    ctx.fillStyle = 'rgba(130, 108, 86, 0.25)'; ctx.fillRect(0, y + 5, w, 4);
  }
}, 1, 3, true);
const palmBarkMat = new THREE.MeshStandardMaterial({ map: palmBarkTex, roughness: 0.92 });

// High-detail feathery serrated coconut palm frond texture (NOT flat green rectangles!)
const frondTex = makeTex(512, 256, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  // Central arched palm rib
  ctx.strokeStyle = '#3C662F'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10, h * 0.5); ctx.quadraticCurveTo(w * 0.5, h * 0.44, w - 12, h * 0.52); ctx.stroke();
  // 42 individual slender tapering leaflets radiating gracefully on both sides!
  for (let i = 0; i < 42; i++) {
    const u = i / 41;
    const bx = 24 + u * (w - 42);
    const by = h * (0.5 - Math.sin(u * Math.PI) * 0.04);
    const env = Math.sin(Math.pow(u, 0.72) * Math.PI);
    const len = 18 + env * 102;
    for (const s of [-1, 1]) {
      const tipX = bx + 26 + u * 28;
      const tipY = by + s * len;
      ctx.fillStyle = i % 2 === 0 ? '#274E24' : '#33632C';
      ctx.beginPath();
      ctx.moveTo(bx - 4, by);
      ctx.quadraticCurveTo(bx + 14, by + s * len * 0.55, tipX, tipY);
      ctx.quadraticCurveTo(bx + 6, by + s * len * 0.48, bx + 5, by);
      ctx.closePath(); ctx.fill();
    }
  }
});
const frondMat = new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.35, roughness: 0.76, side: THREE.DoubleSide });

// Curved 3D frond mesh (arches naturally downward like real coconut fronds!)
const frondGeo = new THREE.PlaneGeometry(3.2, 1.35, 12, 3);
frondGeo.translate(1.55, 0, 0);
{
  const p = frondGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const u = x / 3.1;
    p.setZ(i, -u * u * 1.15 - Math.abs(y) * 0.25); // Graceful natural arch + V-fold!
  }
  frondGeo.computeVertexNormals();
}

export function createRealisticPalmTree(x, z, height = 7.4, bendX = 0.85, bendZ = 0.35) {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(x, z);
  g.position.set(x, baseY - 0.15, z);

  // Graceful S-curved ringed trunk via CatmullRomCurve3 + tapered TubeGeometry!
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(bendX * 0.45, height * 0.36, bendZ * 0.45),
    new THREE.Vector3(bendX * 0.92, height * 0.72, bendZ * 0.85),
    new THREE.Vector3(bendX, height, bendZ)
  ]);
  const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.16, 8, false);
  // Taper trunk naturally from thick base to slender crown!
  const tp = tubeGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const v = new THREE.Vector3(tp.getX(i), tp.getY(i), tp.getZ(i));
    const u = Math.max(0, Math.min(1, v.y / height));
    const center = curve.getPoint(u);
    const taper = 1.25 - u * 0.62;
    v.sub(center).multiplyScalar(taper).add(center);
    tp.setXYZ(i, v.x, v.y, v.z);
  }
  tubeGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(tubeGeo, palmBarkMat);
  trunk.castShadow = true; g.add(trunk);

  // Crown cluster of coconuts!
  const crown = new THREE.Group();
  crown.position.set(bendX, height, bendZ);
  const cocoMat = new THREE.MeshStandardMaterial({ color: 0x4A3820, roughness: 0.8 });
  for (let c = 0; c < 5; c++) {
    const a = (c / 5) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), cocoMat);
    nut.position.set(Math.cos(a) * 0.20, -0.18, Math.sin(a) * 0.20); crown.add(nut);
  }

  // 11 Arched Feathery Coconut Fronds in two natural tiers (upper crown + drooping lower fronds!)
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + hash(i * 3.7) * 0.25;
    const isUpper = i % 2 === 0;
    const f = new THREE.Mesh(frondGeo, frondMat);
    f.rotation.order = 'YXZ';
    f.rotation.y = a;
    f.rotation.x = Math.PI / 2 - (isUpper ? 0.36 : -0.12);
    const sc = isUpper ? 0.84 : 1.05;
    f.scale.set(sc, sc, sc);
    crown.add(f);
  }
  g.add(crown);
  return g;
}

// Lush Multi-Branch Tropical Forest Canopy Tree (Narra/Mango — organic foliage silhouettes!)
const foliageCardTex = makeTex(256, 256, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 42; i++) {
    const a = hash(i * 3.1) * Math.PI * 2;
    const r = Math.pow(hash(i * 5.7), 0.7) * (w * 0.36);
    const cx = w / 2 + Math.cos(a) * r, cy = h / 2 + Math.sin(a) * r;
    ctx.fillStyle = i % 3 === 0 ? '#1C3522' : (i % 3 === 1 ? '#294C2E' : '#3B663A');
    ctx.beginPath(); ctx.ellipse(cx, cy, 18 + hash(i) * 16, 10 + hash(i * 2) * 10, hash(i * 4) * Math.PI, 0, Math.PI * 2); ctx.fill();
  }
});
const foliageMat = new THREE.MeshStandardMaterial({ map: foliageCardTex, alphaTest: 0.35, roughness: 0.86, side: THREE.DoubleSide });

export function createTropicalCanopyTree(x, z, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(x, getTerrainHeight(x, z) - 0.15, z);
  g.scale.setScalar(scale);

  // Main gnarled trunk + 3 spreading branches
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 3.2, 8), palmBarkMat);
  tr.position.y = 1.6; tr.castShadow = true; g.add(tr);

  const canopyCenters = [[0, 4.4, 0, 2.4], [-1.5, 3.7, 0.6, 1.9], [1.4, 3.8, -0.5, 2.0], [0.2, 3.6, 1.3, 1.8]];
  for (const [bx, by, bz, br] of canopyCenters) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 2.0, 6), palmBarkMat);
    branch.position.set(bx * 0.45, 2.6, bz * 0.45);
    branch.rotation.set(bz * 0.35, 0, -bx * 0.38); g.add(branch);
    // 3 crossed leaf cluster cards per branch for rich 3D volume from ANY orbital camera angle!
    for (let k = 0; k < 3; k++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(br * 2.1, br * 1.85), foliageMat);
      card.position.set(bx, by, bz);
      card.rotation.set((k === 2 ? Math.PI / 2.6 : 0.15), (k * Math.PI) / 3, 0);
      g.add(card);
    }
  }
  return g;
}

// Sculpted Moss-Topped River/Volcanic Boulder
export function createMossyBoulder(x, z, radius = 0.65) {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const n = fbm2D(vx * 2.8 + x, vz * 2.8 + z, 3);
    const d = 0.82 + n * 0.38;
    pos.setXYZ(i, vx * d * 1.25, vy * d * 0.68, vz * d);
    if (vy > radius * 0.18) c.setRGB(0.24, 0.34, 0.21); // mossy top
    else c.setRGB(0.28, 0.29, 0.31); // wet slate stone sides
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90 }));
  m.position.set(x, getTerrainHeight(x, z) + radius * 0.18, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// =========================================================================
// 4. ARCHITECTURAL BAHAY KUBO (STILTS, PORCH, STAIRS, PROPPED SHUTTERS, EAVES!)
// =========================================================================
const sawaliTex = makeTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#7E613D'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#4B361E'; ctx.lineWidth = 5;
  for (let i = -h; i < w + h; i += 20) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i + h, 0); ctx.lineTo(i, h); ctx.stroke();
  }
  ctx.strokeStyle = '#382614'; ctx.lineWidth = 10; ctx.strokeRect(4, 4, w - 8, h - 8);
}, 2, 1, true);
const sawaliNorm = makeNormalTex(128, 128, (u, v) => Math.sin((u + v) * 38) * 0.5 + Math.sin((u - v) * 38) * 0.5, 2.0, 2, 1);

const nipaTex = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#5A4327'; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 14) {
    ctx.fillStyle = 'rgba(34, 23, 12, 0.58)'; ctx.fillRect(0, y, w, 5);
    ctx.fillStyle = 'rgba(132, 102, 58, 0.34)'; ctx.fillRect(0, y + 5, w, 5);
  }
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(26,18,10,0.42)' : 'rgba(148,118,70,0.28)';
    ctx.fillRect(hash(i * 3.1) * w, hash(i * 7.7) * h, 2, 16);
  }
}, 3, 2, true);
const nipaNorm = makeNormalTex(256, 256, (u, v) => fbm2D(u * 36, v * 10, 3) + Math.sin(v * 90) * 0.35, 2.4, 3, 2);

const kuboWoodMat = new THREE.MeshStandardMaterial({ color: 0x3D2A1B, roughness: 0.90 });
const kuboWallMat = new THREE.MeshStandardMaterial({ map: sawaliTex, normalMap: sawaliNorm, roughness: 0.90 });
const kuboRoofMat = new THREE.MeshStandardMaterial({ map: nipaTex, normalMap: nipaNorm, roughness: 0.96, side: THREE.DoubleSide });

export function createRealisticBahayKubo(x, z, rotY = 0) {
  const k = new THREE.Group();
  k.position.set(x, getTerrainHeight(x, z) - 0.12, z);
  k.rotation.y = rotY;

  // 1. Six sturdy bamboo stilts + cross-beams + elevated slatted floor platform!
  for (const sx of [-1.75, 0, 1.75]) {
    for (const sz of [-1.45, 1.45, 2.25]) {
      if (sx === 0 && sz === 2.25) continue;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 1.45, 7), kuboWoodMat);
      st.position.set(sx, 0.72, sz); st.castShadow = true; k.add(st);
    }
  }
  // Diagonal cross-bracing under stilts
  for (const sx of [-1.75, 1.75]) {
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.1, 6), kuboWoodMat);
    brace.position.set(sx, 0.72, 0.0); brace.rotation.x = 1.08; k.add(brace);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 4.0), kuboWoodMat);
  deck.position.set(0, 1.40, 0.35); deck.castShadow = true; deck.receiveShadow = true; k.add(deck);

  // 2. Bamboo front porch railing (batalan) + authentic leaning bamboo ladder stairs (hagdan)!
  for (const rx of [-1.75, 1.75]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 2.2, 6), kuboWoodMat);
    post.position.set(rx, 2.45, 2.22); k.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.07, 0.07), kuboWoodMat);
  rail.position.set(-0.62, 2.15, 2.22); k.add(rail);
  // Slanted bamboo ladder stairs on front-right
  for (const lx of [0.85, 1.45]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.85, 6), kuboWoodMat);
    st.position.set(lx, 0.72, 2.68); st.rotation.x = -0.52; k.add(st);
  }
  for (let r = 0; r < 4; r++) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.68, 6), kuboWoodMat);
    rung.rotation.z = Math.PI / 2;
    rung.position.set(1.15, 0.28 + r * 0.34, 2.95 - r * 0.19); k.add(rung);
  }

  // 3. Woven Sawali Walls + Framed Doorway + Propped-Open Window Shutter (Tukod!) + Warm Oil Lamp Glow!
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.55, 2.15, 2.95), kuboWallMat);
  body.position.set(0, 2.52, -0.05); body.castShadow = true; k.add(body);

  // Dark wooden doorway + glowing warm interior crack
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.65, 0.10), kuboWoodMat);
  doorFrame.position.set(1.05, 2.28, 1.44); k.add(doorFrame);
  const doorInner = new THREE.Mesh(new THREE.PlaneGeometry(0.70, 1.50), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.38, 0.90, 0.40) }));
  doorInner.position.set(1.05, 2.28, 1.50); k.add(doorInner);

  // Front window with bamboo frame, warm oil-lamp glow & angled propped-open nipa awning shutter!
  const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.92, 0.10), kuboWoodMat);
  wFrame.position.set(-0.55, 2.58, 1.44); k.add(wFrame);
  const wGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.76), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.52, 1.06, 0.48) }));
  wGlow.position.set(-0.55, 2.58, 1.50); k.add(wGlow);
  // Propped awning shutter + bamboo tukod stick!
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.82, 0.06), kuboRoofMat);
  shutter.position.set(-0.55, 3.04, 1.78); shutter.rotation.x = -0.95; k.add(shutter);
  const tukod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 5), kuboWoodMat);
  tukod.position.set(-0.55, 2.66, 1.74); tukod.rotation.x = 0.55; k.add(tukod);

  // 4. Steep Overhanging Thatched Nipa Hip-Gable Roof (wide eaves + ridge pole + tie-beams!)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.95, 2.75, 4), kuboRoofMat);
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.02, 1.0, 1.24);
  roof.position.set(0, 4.78, 0.35); roof.castShadow = true; k.add(roof);
  // Bamboo ridge crest cap
  const ridgeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 1.4, 6), kuboWoodMat);
  ridgeCap.rotation.x = Math.PI / 2; ridgeCap.position.set(0, 6.12, 0.35); k.add(ridgeCap);

  // Hanging warm porch oil-lantern under the overhanging front eaves!
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.45, 0.65) }));
  lantern.scale.set(0.85, 1.2, 0.85); lantern.position.set(0.15, 3.32, 2.15); k.add(lantern);
  const porchLight = new THREE.PointLight(0xFF9C3C, 8.5, 11.5, 1.5);
  porchLight.position.set(0.15, 3.15, 2.35); k.add(porchLight);

  return k;
}

// Traditional Woven Bamboo Yard Fence Section
export function createBambooFence(x, z, rotY = 0, len = 4.2) {
  const g = new THREE.Group();
  g.position.set(x, getTerrainHeight(x, z), z);
  g.rotation.y = rotY;
  const posts = 5;
  for (let i = 0; i < posts; i++) {
    const px = -len / 2 + (i / (posts - 1)) * len;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.15, 6), kuboWoodMat);
    p.position.set(px, 0.56, 0); g.add(p);
  }
  for (const ry of [0.35, 0.82]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, len + 0.15, 6), kuboWoodMat);
    rail.rotation.z = Math.PI / 2; rail.position.set(0, ry, 0.04); g.add(rail);
  }
  return g;
}
