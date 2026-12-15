'use strict';
let ZONE = null, hFn = () => 0, monsters = [], npcs = [], chests = [], portals = [], bossArena = null, crystalShow = null, moatFix = null, smokeSpots = [], fireSpots = [], mtnGroup = null;
let animated = [], healSpots = [];
const groundY = (x, z) => hFn(x, z);
const ZL = []; for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffb060, 0, 14, 2); scene.add(l); ZL.push(l); }
function zoneLight(i, x, y, z, col, int, dist = 14) { const l = ZL[i]; if (!l) return; l.position.set(x, y, z); l.color.setHex(col); l.intensity = int; l.distance = dist; l.userData.base = int; }

/* ============================ ZONE BUILDING ============================ */
function instanced(geo, mat, list, cast = true) { // list of [x,y,z,sx,sy,sz,ry,color?]
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler(), c = new THREE.Color();
  list.forEach((it, i) => { p.set(it[0], it[1], it[2]); s.set(it[3], it[4], it[5]); e.set(0, it[6] || 0, 0); q.setFromEuler(e); m4.compose(p, q, s); im.setMatrixAt(i, m4); if (it[7] != null) im.setColorAt(i, c.setHex(it[7])); });
  im.castShadow = cast; im.receiveShadow = true; world.add(im); return im;
}
const TREE = { trunk: [], blob: [], cone: [] };
function addTree(x, z, s, kind, o = {}) {
  const y = groundY(x, z), ry = rand(0, 6);
  if (kind === 'round') {
    TREE.trunk.push([x, y, z, s * 0.9, s * 2.1, s * 0.9, ry, o.trunk || 0x7a4a2a]);
    const base = pick(o.leaf || (ZONE.pal.grass.length ? [0x2f9a4a, 0x3aa85a, 0x4ab868, 0x5cc060] : [0x3a8a4a]));
    for (let k = 0; k < 4; k++) { const a = k * 2.1 + ry, r = k ? 0.75 * s : 0; TREE.blob.push([x + Math.cos(a) * r, y + s * (2.4 + (k ? 0 : 0.9)), z + Math.sin(a) * r, s * (k ? 0.95 : 1.25), s * (k ? 0.85 : 1.1), s * (k ? 0.95 : 1.25), ry + k, new THREE.Color(base).offsetHSL(rand(-0.02, 0.02), 0, rand(-0.06, 0.06)).getHex()]); }
    addCircle(x, z, 0.45 * s);
  } else {
    TREE.trunk.push([x, y, z, s * 0.8, s * 1.2, s * 0.8, ry, o.trunk || 0x5a3420]);
    const base = pick(o.leaf || [0x1a6a3e, 0x1f7a46, 0x237f4a, 0x2a8a50]);
    for (let k = 0; k < 3; k++) { TREE.cone.push([x, y + (1.0 + k * 1.05) * s, z, (1.65 - k * 0.42) * s, 1.9 * s, (1.65 - k * 0.42) * s, ry + k, new THREE.Color(base).offsetHSL(0, 0, k * 0.03).getHex()]); if (o.snow) TREE.cone.push([x, y + (1.75 + k * 1.05) * s, z, (0.9 - k * 0.22) * s, 0.9 * s, (0.9 - k * 0.22) * s, ry + k, 0xf4faff]); }
    TREE.cone.push([x, y + 4.0 * s, z, 0.45 * s, 0.6 * s, 0.45 * s, ry, (o.snow || ZONE.biome === 'forest' && ZONE.classic) && Math.random() < (o.snow ? 1 : 0.3) ? 0xffffff : new THREE.Color(base).offsetHSL(0, 0, 0.08).getHex()]);
    addCircle(x, z, 0.55 * s);
  }
}
function flushTrees() {
  const tg = new THREE.CylinderGeometry(0.16, 0.26, 1, 8); tg.translate(0, 0.5, 0);
  instanced(tg, T(0xffffff), TREE.trunk);
  const bg = new THREE.IcosahedronGeometry(1, 1); instanced(bg, windify(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradTex, flatShading: true }), 0.06, 'blob'), TREE.blob);
  const cg = new THREE.ConeGeometry(1, 1, 8); cg.translate(0, 0.5, 0); instanced(cg, windify(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradTex, flatShading: true }), 0.05, 'cone'), TREE.cone);
  TREE.trunk = []; TREE.blob = []; TREE.cone = [];
}
function grassField(okG) {
  const cols = ZONE.pal.grass; if (!cols.length) return;
  const n = S.quality === 'low' ? 900 : S.quality === 'high' ? 7000 : 4000, list = [], fl = [];
  for (let i = 0; i < n * 3 && list.length < n; i++) { const x = rand(-46, 46), z = rand(-46, 46); if (!okG(x, z)) continue; const y = groundY(x, z), s = rand(0.7, 1.4); list.push([x, y, z, s, s * rand(0.8, 1.5), s, rand(0, 6), pick(cols)]); }
  const g = new THREE.ConeGeometry(0.07, 0.55, 3); g.translate(0, 0.27, 0);
  const im = instanced(g, windify(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradTex }), 0.35, 'grass'), list, false);
  if (im) im.receiveShadow = false;
  if (ZONE.biome === 'meadow') {
    for (let i = 0; i < 900 && fl.length < 450; i++) { const x = rand(-44, 44), z = rand(-44, 44); if (!okG(x, z)) continue; fl.push([x, groundY(x, z) + 0.35, z, 1, 1, 1, 0, pick([0xffd23f, 0xff8cc8, 0xffffff, 0xb46bff, 0xff5a5a, 0x7fd3ff])]); }
    instanced(new THREE.IcosahedronGeometry(0.11, 0), windify(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradTex, emissive: 0x222222 }), 0.2, 'flw'), fl, false);
    const st = fl.map(f => [f[0], f[1] - 0.35, f[2], 1, 1, 1, 0, 0x3a9a4a]); const sg = new THREE.CylinderGeometry(0.012, 0.012, 0.35, 3); sg.translate(0, 0.175, 0); instanced(sg, windify(T(0xffffff, {}), 0.2, 'stem'), st, false);
  }
}
function buildZone(id) {
  disposeWorld(); boxes = []; circles = []; monsters = []; npcs = []; chests = []; portals = []; bossArena = null; crystalShow = null; moatFix = null; smokeSpots = []; fireSpots = []; animated = []; healSpots = [];
  ZL.forEach(l => { l.intensity = 0; l.userData.base = 0; });
  ZONE = zoneById(id); const Z = ZONE, L = Z.look, r = mulberry(Z.seed * 977);
  scene.fog.color.setHex(Z.fog[0]); scene.fog.near = Z.fog[1]; scene.fog.far = Z.fog[2];
  const su = sky.material.uniforms; su.top.value.setHex(Z.sky[0]); su.hor.value.setHex(Z.sky[1]); su.bot.value.setHex(Z.sky[2]); su.sunCol.value.setHex(Z.sunCol);
  hemi.color.setHex(Z.hemi[0]); hemi.groundColor.setHex(Z.hemi[1]); hemi.intensity = Z.hemi[2]; sun.intensity = Z.sun; sun.color.setHex(Z.sunCol);
  clouds.visible = !(L.volcano || L.cave || L.stars || L.underwater || L.moon);
  clouds.position.y = L.floating ? -70 : 0;
  mtnGroup = L.floating || L.underwater ? new THREE.Group() : mountains(Z.mtn, Z.snowCaps, !!L.volcano);
  skyDecor(Z);
  // terrain
  const o1 = Z.seed * 1.7, o2 = Z.seed * 0.9;
  const pathD = (x, z) => { let d = 1e9; for (let i = 0; i < Z.path.length - 1; i++) d = Math.min(d, segDist(x, z, Z.path[i][0], Z.path[i][1], Z.path[i + 1][0], Z.path[i + 1][1])); return d; };
  const flatK = (x, z) => { let k = smooth(2.2, 7, pathD(x, z)); for (const f of Z.flats) k = Math.min(k, smooth(f[2], f[2] + 6, Math.hypot(x - f[0], z - f[1]))); return k; };
  const edgeH = L.volcano ? 24 : L.cave ? 30 : L.floating ? -40 : L.underwater ? 18 : 16;
  hFn = (x, z) => {
    const n = Math.sin(x * 0.07 + o1) * Math.cos(z * 0.06 + o2) * 1.4 + Math.sin(x * 0.15 + z * 0.11 + o1) * 0.6 + Math.cos(z * 0.21 - x * 0.05) * 0.3 + Math.sin(x * 0.45 + z * 0.37) * 0.08;
    const dune = Z.biome === 'desert' ? Math.sin(x * 0.11 + z * 0.05 + o2) * 1.2 : 0;
    const edge = smooth(40, 62, Math.max(Math.abs(x), Math.abs(z))) * edgeH;
    return (n * Z.amp + dune) * flatK(x, z) + edge;
  };
  const SZ = 160, SEG = S.quality === 'low' ? 110 : 160, geo = new THREE.PlaneGeometry(SZ, SZ, SEG, SEG); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, hFn(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const rockCol = L.volcano ? 0x3a3030 : L.cave ? mixHex(Z.pal.wall, 0x2a2a3a, 0.4) : Z.biome === 'desert' ? 0xc89a5a : Z.biome === 'ice' ? 0x9ab8d8 : L.floating ? 0xe8eef8 : L.underwater ? 0x0a3048 : L.stars ? 0x2a1a5a : 0x8a8a80;
  const nrm = geo.attributes.normal, cols = new Float32Array(pos.count * 3), ca = new THREE.Color(Z.pal.a), cb = new THREE.Color(Z.pal.b), cp = new THREE.Color(Z.pal.path), cpl = new THREE.Color(Z.pal.plaza), c = new THREE.Color(), rock = new THREE.Color(rockCol), snow = new THREE.Color(0xffffff), lava = new THREE.Color(Z.pal.liquid && L.volcano ? Z.pal.liquid : 0xff7a2a);
  const snowy = !L.volcano && !L.cave && !L.underwater && !L.stars && Z.biome !== 'desert';
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i), ny = nrm.getY(i);
    const nn = (Math.sin(x * 0.31 + o1) * Math.cos(z * 0.27) + Math.sin(x * 0.9 + z * 0.7) * 0.3 + 1.3) / 2.6; c.copy(ca).lerp(cb, clamp(nn, 0, 1));
    const pd = pathD(x, z); if (pd < 2.8) c.lerp(cp, smooth(2.8, 1.5, pd));
    for (const f of Z.flats.slice(0, 2)) { const fd = Math.hypot(x - f[0], z - f[1]); if (fd < f[2] * 0.75) c.lerp(cpl, smooth(f[2] * 0.75, f[2] * 0.4, fd) * 0.75); }
    c.lerp(rock, smooth(0.86, 0.68, ny)); if (y > 6) c.lerp(rock, smooth(6, 11, y)); if (y > 15 && snowy) c.lerp(snow, smooth(15, 19, y));
    if (L.volcano) { const cr = Math.sin(x * 0.9 + z * 0.3) * Math.cos(z * 0.8 - x * 0.2); if (cr > 0.86 && pd > 3) c.lerp(lava, smooth(0.86, 0.95, cr)); }
    if (L.floating && y < -4) c.lerp(new THREE.Color(0xc8d8f0), smooth(-4, -14, y));
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const tsrc = { grass: grassTex, rock: rockTex, sand: sandTex, snow: sandTex }[L.tex] || grassTex;
  const tmap = tsrc.clone(); tmap.needsUpdate = true; tmap.wrapS = tmap.wrapT = THREE.RepeatWrapping; tmap.repeat.set(40, 40);
  const ter = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradTex, map: tmap })); ter.receiveShadow = true; world.add(ter);
  // path stones
  const peb = [], pebCols = L.cave || L.stars ? [0x4a4a6a, 0x5a5a7a, 0x3a3a5a] : Z.biome === 'desert' ? [0xd8b080, 0xc8a070, 0xe0c090] : Z.biome === 'ice' ? [0xd8e8f8, 0xc0d8f0, 0xffffff] : [0xb8b0a0, 0xa8a090, 0xc8c0b0];
  for (let i = 0; i < Z.path.length - 1; i++) { const [ax, az] = Z.path[i], [bx, bz] = Z.path[i + 1], Ln = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / Ln, nz = (bx - ax) / Ln; for (let t = 0; t < Ln; t += 1.1) { for (const s of [-1, 1]) { const x = ax + (bx - ax) * t / Ln + nx * s * rand(2.3, 2.9), z = az + (bz - az) * t / Ln + nz * s * rand(2.3, 2.9); peb.push([x, groundY(x, z) + 0.02, z, rand(0.15, 0.3), rand(0.08, 0.14), rand(0.15, 0.3), rand(0, 6), pick(pebCols)]); } } }
  instanced(new THREE.DodecahedronGeometry(1, 0), T(0xffffff, { flatShading: true }), peb, false);
  const okSpot = (x, z, pad = 3.6) => pathD(x, z) > pad && Z.flats.every(f => Math.hypot(x - f[0], z - f[1]) > f[2] + 1.5) && Math.abs(x) < 43 && Math.abs(z) < 43 && freeAt(x, z, 1.2);
  if (Z.id === 'groenningen') buildMeadow(r, okSpot); else if (Z.id === 'talskoven') buildForest(r, okSpot); else if (Z.id === 'dragebjerget') buildVolcano(r, okSpot);
  if (Z.id !== 'groenningen') buildCamp(Z); else addNPC('vandrer', -4.5, 37, zoneQuest(Z).name);
  if (!Z.classic) buildBiome(Z, r, okSpot);
  flushTrees();
  if (Z.pal.grass.length) grassField((x, z) => pathD(x, z) > 2.6 && Z.flats.slice(2).every(f => Math.hypot(x - f[0], z - f[1]) > f[2] + 0.5) && Math.hypot(x - Z.flats[0][0], z - Z.flats[0][1]) > Z.flats[0][2] * 0.6 && Math.hypot(x - Z.flats[1][0], z - Z.flats[1][1]) > 8.8 && freeAt(x, z, 0.3) && groundY(x, z) < 9);
  // boss arena: rune circle, pillars, braziers
  const ar = Z.flats[1]; bossArena = { x: ar[0], z: ar[1], r: 7 };
  const ay = groundY(ar[0], ar[1]), dark = L.volcano || L.cave || L.stars || L.underwater, pilCol = dark ? mixHex(Z.pal.wall || 0x3a2a2a, 0x4a4a5a, 0.5) : Z.biome === 'desert' ? 0xd8b070 : Z.biome === 'ice' ? 0xc8e0f8 : 0x9a9aaa;
  const rc = mesh(new THREE.RingGeometry(6.2, 6.8, 48), new THREE.MeshBasicMaterial({ color: hdr(Z.ccol, 1.6), transparent: true, opacity: 0.7, depthWrite: false }), ar[0], ay + 0.06, ar[1], world, false); rc.rotation.x = -Math.PI / 2;
  const disk = mesh(new THREE.CircleGeometry(6.2, 40), T(dark ? 0x4a3a4a : mixHex(Z.pal.plaza, 0xa8a090, 0.5)), ar[0], ay + 0.04, ar[1], world, false); disk.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (Math.sin(a) > 0.7) continue; const x = ar[0] + Math.cos(a) * 8.5, z = ar[1] + Math.sin(a) * 8.5, y = groundY(x, z), h = 2.6 + Math.sin(i * 1.7) * 0.6;
    const p = mesh(new THREE.CylinderGeometry(0.45, 0.6, 1, 6), T(pilCol, { flatShading: true, map: rockTex }), x, y + h / 2, z); p.scale.y = h;
    const rn = new THREE.Sprite(new THREE.SpriteMaterial({ map: runeTex, color: hdr(Z.ccol, 1.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); rn.scale.set(0.7, 0.7, 1); rn.position.set(x, y + h * 0.6, z); world.add(rn);
    addCircle(x, z, 0.6); }
  const fcol = L.underwater ? 0x5ae8ff : L.stars ? 0xc08aff : Z.biome === 'ice' ? 0x9fe8ff : 0xff8a2a;
  for (const s of [-1, 1]) { const x = ar[0] + s * 4.2, z = ar[1] + 7.5, y = groundY(x, z); mesh(new THREE.CylinderGeometry(0.35, 0.25, 1.1, 8), T(0x4a4040), x, y + 0.55, z); mesh(new THREE.CylinderGeometry(0.5, 0.35, 0.3, 10), T(0x6a5a4a), x, y + 1.2, z); glowSprite(fcol, 2.2, 0.9).position.set(x, y + 1.7, z); fireSpots.push([x, y + 1.4, z, 0, fcol]); addCircle(x, z, 0.5); }
  zoneLight(3, ar[0], ay + 3, ar[1] + 7, fcol, 1.4, 16);
  const zi = ZONES.indexOf(Z);
  if (zi > 0) addPortal(Z.start[0] + 5, Z.start[1] + 1, ZONES[zi - 1].id, '◀ ' + ZONES[zi - 1].name);
  if (zi < ZONES.length - 1) addPortal(ar[0], ar[1] - 6.5, ZONES[zi + 1].id, ZONES[zi + 1].name + ' ▶');
  if (!Z.classic) { const spots = [[-30, 8], [30, -14], [-26, -26], [26, 22]]; spots.forEach(([x, z], k) => { if (k < 3) addChest(`z${Z.num}_${k + 1}`, x + rand(-4, 4), z + rand(-4, 4)); }); }
  for (let i = 0; i < 9; i++) spawnMonster(Z.enemies[i % 2], r);
  if (!G.defeatedBosses.includes('boss_' + Z.id)) spawnBoss(); else showCrystal();
  if (G.pendingGhost) spawnGhost();
}
function pond(x, z, rr, colA = 0x2a7ac8, colB = 0x7fd8ff) {
  const y = groundY(x, z) + 0.12;
  const w = mesh(new THREE.CircleGeometry(rr, 36), waterMat(colA, colB, false), x, y, z, world, false); w.rotation.x = -Math.PI / 2; w.renderOrder = 2;
  const rim = []; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; rim.push([x + Math.cos(a) * rr, y - 0.05, z + Math.sin(a) * rr, rand(0.3, 0.5), rand(0.2, 0.3), rand(0.3, 0.5), rand(0, 6), pick([0x9a9aaa, 0xb0b0b8, 0x8a8a95])]); }
  instanced(new THREE.DodecahedronGeometry(1, 0), T(0xffffff, { flatShading: true }), rim);
  for (let i = 0; i < 4; i++) { const a = rand(0, 6.28), d = rand(0.3, rr * 0.6); const lp = mesh(new THREE.CircleGeometry(0.35, 10, 0.4, 5.6), T(0x3fae55, { side: THREE.DoubleSide }), x + Math.cos(a) * d, y + 0.02, z + Math.sin(a) * d, world, false); lp.rotation.x = -Math.PI / 2; }
  addCircle(x, z, rr - 0.2);
}
function cottage(x, z, w, d, wall, roof, rot = 0) {
  const g = new THREE.Group(), y = groundY(x, z); g.position.set(x, y, z); g.rotation.y = rot; world.add(g);
  box(w + 0.2, 0.4, d + 0.2, T(0x8a8a90, { map: rockTex }), 0, 0.2, 0, g);
  box(w, 2.5, d, T(wall), 0, 1.45, 0, g);
  const beam = T(0x5a3420); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.18, 2.5, 0.18, beam, sx * w / 2, 1.45, sz * d / 2, g, false);
  box(w + 0.06, 0.16, 0.16, beam, 0, 1.6, d / 2, g, false); box(w + 0.06, 0.16, 0.16, beam, 0, 2.62, d / 2, g, false);
  const rf = prism(w + 0.8, 1.9, d + 0.8, T(roof)); rf.position.y = 2.7; g.add(rf);
  box(0.9, 1.6, 0.1, T(0x7a3b1d), 0, 1.0, d / 2 + 0.05, g, false); mesh(sphLo, T(0xffd166), 0.3, 1.0, d / 2 + 0.12, g, false).scale.setScalar(0.05);
  for (const s of [-1, 1]) { box(0.7, 0.7, 0.08, new THREE.MeshBasicMaterial({ color: hdr(0xffd98a, 1.3) }), s * w * 0.3, 1.75, d / 2 + 0.05, g, false); box(0.8, 0.15, 0.22, T(0x8a5a2a), s * w * 0.3, 1.32, d / 2 + 0.14, g, false); for (let k = 0; k < 3; k++) mesh(sphLo, T(pick([0xff5a8a, 0xffd23f, 0xff8c2b])), s * w * 0.3 + (k - 1) * 0.22, 1.45, d / 2 + 0.16, g, false).scale.setScalar(0.09); }
  box(0.5, 1.3, 0.5, T(0x8a4b3a, { map: rockTex }), w * 0.25, 3.7, 0, g);
  g.updateMatrixWorld(); const cv = new THREE.Vector3(w * 0.25, 4.45, 0).applyMatrix4(g.matrixWorld); smokeSpots.push([cv.x, cv.y, cv.z]);
  const hw = Math.abs(Math.cos(rot)) > 0.5 ? [w / 2 + 0.1, d / 2 + 0.1] : [d / 2 + 0.1, w / 2 + 0.1]; addBox(x - hw[0], x + hw[0], z - hw[1], z + hw[1]);
  return g;
}
function lanternPost(x, z, li) {
  const y = groundY(x, z); mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.4, 6), T(0x3a2a1a), x, y + 1.2, z);
  mesh(new THREE.BoxGeometry(0.32, 0.4, 0.32), new THREE.MeshBasicMaterial({ color: hdr(0xffd890, 2.0) }), x, y + 2.5, z, world, false); mesh(cone, T(0x3a2a1a), x, y + 2.82, z).scale.set(0.3, 0.25, 0.3);
  glowSprite(0xffc070, 2.2, 0.6).position.set(x, y + 2.5, z); if (li != null) zoneLight(li, x, y + 2.4, z, 0xffc070, 1.1, 12); addCircle(x, z, 0.2);
}
function buildMeadow(r, ok) {
  const vx = ZONE.flats[0][0], vz = ZONE.flats[0][1];
  cottage(vx - 9, vz + 2, 4, 3.5, 0xfff0c8, 0xc8203c, Math.PI / 2); cottage(vx + 9, vz + 3, 4, 3.5, 0xffd8e0, 0x2a5fb0, -Math.PI / 2); cottage(vx - 7, vz - 7, 3.6, 3.2, 0xd8f0e0, 0x8a4a2a, 0.3); cottage(vx + 8, vz - 6, 3.6, 3.2, 0xe8dcff, 0x1f8a5b, -0.4);
  { const y = groundY(vx, vz + 2); mesh(new THREE.CylinderGeometry(0.9, 1, 0.9, 16), T(0x9a9aaa, { map: rockTex }), vx, y + 0.45, vz + 2); const wt = mesh(new THREE.CircleGeometry(0.75, 16), waterMat(0x2a7ac8, 0x7fd8ff), vx, y + 0.86, vz + 2, world, false); wt.rotation.x = -Math.PI / 2; for (const s of [-1, 1]) mesh(cube, T(0x6b3e22), vx + s * 0.8, y + 1.4, vz + 2).scale.set(0.12, 1.6, 0.12); const rf = prism(2.2, 0.8, 1.6, T(0xc8203c)); rf.position.set(vx, y + 2.1, vz + 2); rf.rotation.y = Math.PI / 2; world.add(rf); addCircle(vx, vz + 2, 1.1); }
  { const fx = vx + 6, fz = vz + 8, y = groundY(fx, fz); box(3, 0.1, 2.4, T(0x6a5a4a), fx, y + 0.05, fz, world, false); mesh(cube, T(0x555566), fx - 0.6, y + 0.5, fz).scale.set(0.8, 0.5, 0.4); const fg = mesh(cube, T(0x8a3a2a, { map: rockTex }), fx + 0.8, y + 0.6, fz - 0.4); fg.scale.set(1, 1.2, 1); mesh(new THREE.BoxGeometry(0.6, 0.3, 0.1), new THREE.MeshBasicMaterial({ color: hdr(0xff8c2b, 2.2) }), fx + 0.8, y + 0.6, fz + 0.12, world, false); glowSprite(0xff8c2b, 1.8, 0.8).position.set(fx + 0.8, y + 1.3, fz - 0.4); fireSpots.push([fx + 0.8, y + 1.25, fz - 0.4]); zoneLight(0, fx + 0.8, y + 1.6, fz, 0xff9a40, 1.3, 10); for (const s of [-1, 1]) for (const t of [-1, 1]) mesh(cyl, T(0x6b3e22), fx + s * 1.4, y + 1.2, fz + t * 1.1).scale.set(0.08, 2.4, 0.08); const rf = prism(3.4, 0.8, 2.8, T(0x8a4a2a)); rf.position.set(fx, y + 2.4, fz); rf.rotation.y = Math.PI / 2; world.add(rf); addBox(fx - 1.5, fx + 1.5, fz - 1.2, fz + 1.2); }
  // market stall
  { const sx = vx - 5, sz = vz - 1, y = groundY(sx, sz); box(2.4, 0.9, 1, T(0x9a6a3a), sx, y + 0.45, sz); for (let k = 0; k < 5; k++) mesh(sph, T(pick([0xff3b3b, 0xffd23f, 0x7fd46a, 0xff8c2b])), sx - 0.9 + k * 0.45, y + 1.0, sz, world).scale.setScalar(0.17); for (const s of [-1, 1]) mesh(cyl, T(0x6b3e22), sx + s * 1.1, y + 1.2, sz - 0.45).scale.set(0.06, 2.4, 0.06); const aw = box(2.6, 0.08, 1.4, T(0xffffff, { map: canvasTex(64, 64, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#e63950'; g.fillRect(i * 8, 0, 8, 64); } }) }), sx, y + 2.35, sz - 0.1); aw.rotation.x = 0.25; addBox(sx - 1.2, sx + 1.2, sz - 0.5, sz + 0.5); }
  addNPC('smed', vx + 6, vz + 5.8, 'Smed Gnist'); addNPC('krumme', vx - 4, vz + 4.5, 'Bager Krumme'); addNPC('iris', vx + 2.5, vz - 3, 'Ældste Iris');
  lanternPost(vx - 3, vz + 9, 1); lanternPost(vx + 3.5, vz - 8.5, 2); lanternPost(vx - 3, vz - 8, null); lanternPost(vx + 3, vz + 11, null);
  // moat island with Tove's bridge
  const ix = ZONE.flats[2][0], iz = ZONE.flats[2][1], iy = groundY(ix, iz);
  const water = mesh(new THREE.RingGeometry(5.6, 9.2, 48), waterMat(0x1f6ab8, 0x7fd8ff, false), ix, iy + 0.12, iz, world, false); water.rotation.x = -Math.PI / 2; water.renderOrder = 2;
  const isl = mesh(new THREE.CircleGeometry(5.7, 36), T(0x8fe08a, { map: grassTex }), ix, iy + 0.16, iz, world, false); isl.rotation.x = -Math.PI / 2;
  for (let k = 0; k < 3; k++) addTree(ix + rand(-3, 3), iz + rand(-3, -1), rand(0.7, 0.9), 'round');
  const moat = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, cc = { x: ix + Math.cos(a) * 7.4, z: iz + Math.sin(a) * 7.4, r: 1.75 }; circles.push(cc); moat.push([a, cc]); }
  const blockers = moat.filter(([a]) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.3).map(x => x[1]);
  const bridge = new THREE.Group(); bridge.position.set(ix + 7.4, iy + 0.25, iz); world.add(bridge);
  for (let k = 0; k < 8; k++) box(0.5, 0.12, 2.4, T(0xa87a4a), -2.1 + k * 0.6, Math.sin(k / 7 * Math.PI) * 0.25, 0, bridge, false);
  for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) box(0.1, 0.7, 0.1, T(0x6b3e22), -1.8 + k * 1.2, 0.5, s * 1.15, bridge, false); box(4.4, 0.08, 0.08, T(0x6b3e22), 0, 0.85, s * 1.15, bridge, false); }
  const broken = new THREE.Group(); broken.position.copy(bridge.position); world.add(broken); box(0.5, 0.12, 2.4, T(0xa87a4a), -2, 0, 0, broken, false); box(0.5, 0.12, 1.4, T(0xa87a4a), 1.7, -0.1, 0.4, broken, false).rotation.z = 0.3;
  moatFix = { bridge, broken, blockers, apply() { const rep = G.quests.tove.status === 'done'; bridge.visible = rep; broken.visible = !rep; blockers.forEach(b => { const i = circles.indexOf(b); if (rep && i >= 0) circles.splice(i, 1); if (!rep && i < 0) circles.push(b); }); } };
  moatFix.apply();
  addNPC('tove', ix + 11, iz + 2.5, 'Brobygger Tove');
  addChest('g_isle1', ix - 1.5, iz + 1.5); addChest('g_isle2', ix + 1.5, iz - 1.8);
  pond(ZONE.flats[3][0], ZONE.flats[3][1], 4);
  // picket fence around village
  const posts = []; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; if (Math.abs(Math.cos(a)) < 0.22) continue; const x = vx + Math.cos(a) * 15.5, z = vz + Math.sin(a) * 13; posts.push([x, groundY(x, z), z, 0.12, 1.0, 0.08, -a, 0xf4e8d0]); }
  const pg = new THREE.BoxGeometry(1, 1, 1); pg.translate(0, 0.5, 0); instanced(pg, T(0xffffff), posts);
  for (let i = 0; i < 150; i++) { const x = rand(-44, 44), z = rand(-44, 44); if (!ok(x, z)) continue; addTree(x, z, rand(0.8, 1.4), r() < 0.78 ? 'round' : 'pine'); }
  const rk = []; for (let i = 0; i < 26; i++) { const x = rand(-40, 40), z = rand(-40, 40); if (!ok(x, z)) continue; const s = rand(0.5, 1.2); rk.push([x, groundY(x, z) + 0.25 * s, z, s, s * 0.75, s * 1.1, rand(0, 6), pick([0x9a9aaa, 0xaaaab0, 0x8a8a95])]); addCircle(x, z, s * 0.9); }
  instanced(new THREE.DodecahedronGeometry(1, 0), T(0xffffff, { flatShading: true, map: rockTex }), rk);
  addChest('g_1', 30, -10); addChest('g_2', -24, -24);
}
function buildForest(r, ok) {
  for (let i = 0; i < 420; i++) { const x = rand(-45, 45), z = rand(-45, 45); if (!ok(x, z, 3.2)) continue; addTree(x, z, rand(0.9, 1.8), r() < 0.85 ? 'pine' : 'round'); }
  const caps = [], stems = [], dots = [];
  for (let i = 0; i < 30; i++) { const x = rand(-40, 40), z = rand(-40, 40); if (!ok(x, z)) continue; const y = groundY(x, z), s = rand(0.6, 1.6), col = pick([0xdc2626, 0xb46bff, 0xff8c2b]); stems.push([x, y, z, s * 0.22, s * 1.2, s * 0.22, 0, 0xfff0e0]); caps.push([x, y + 1.15 * s, z, s * 0.85, s * 0.6, s * 0.85, rand(0, 6), col]); for (let k = 0; k < 4; k++) dots.push([x + Math.cos(k * 1.7) * 0.42 * s, y + 1.52 * s, z + Math.sin(k * 1.7) * 0.42 * s, 0.09 * s, 0.05 * s, 0.09 * s, 0, 0xffffff]); addCircle(x, z, 0.4 * s); }
  const sg = new THREE.CylinderGeometry(1, 1.2, 1, 10); sg.translate(0, 0.5, 0); instanced(sg, T(0xffffff), stems);
  instanced(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), T(0xffffff, { emissive: 0x220011 }), caps);
  instanced(sphLo, T(0xffffff), dots, false);
  const logs = []; for (let i = 0; i < 12; i++) { const x = rand(-38, 38), z = rand(-38, 38); if (!ok(x, z)) continue; const lg = mesh(new THREE.CylinderGeometry(0.35, 0.35, 3, 10), T(0x6a4a2a), x, groundY(x, z) + 0.35, z); lg.rotation.set(0, rand(0, 3), Math.PI / 2); addCircle(x, z, 1); }
  const hut = ZONE.flats[2]; cottage(hut[0] + 3, hut[1] - 2, 3.4, 3, 0xbfa07a, 0x2f6a3a, -0.6); addNPC('birk', hut[0] - 1, hut[1] + 1, 'Skovvogter Birk'); lanternPost(hut[0] - 2.5, hut[1] - 2, 1);
  pond(ZONE.flats[3][0], ZONE.flats[3][1], 4, 0x1a5a6a, 0x6ad8c8);
  addChest('t_1', -26, 20); addChest('t_2', 28, -24); addChest('t_3', -30, -30);
  zoneLight(2, 0, 4, 20, 0x9fffd0, 0.6, 30);
}
function buildVolcano(r, ok) {
  const rk = [];
  for (let i = 0; i < 110; i++) { const x = rand(-44, 44), z = rand(-44, 44); if (!ok(x, z)) continue; const s = rand(0.6, 2.4); rk.push([x, groundY(x, z) + 0.35 * s, z, s, s * rand(0.7, 1.4), s, rand(0, 6), pick([0x3a3030, 0x4a4040, 0x2a2424, 0x5a4a44])]); addCircle(x, z, s * 0.9); }
  instanced(new THREE.DodecahedronGeometry(1, 0), T(0xffffff, { flatShading: true, map: rockTex }), rk);
  const pil = []; for (let i = 0; i < 30; i++) { const x = rand(-42, 42), z = rand(-42, 42); if (!ok(x, z)) continue; const h = rand(2, 6.5); pil.push([x, groundY(x, z), z, 1, h, 1, rand(0, 6), 0x2a2020]); addCircle(x, z, 0.8); }
  const pg = new THREE.CylinderGeometry(0.6, 0.85, 1, 6); pg.translate(0, 0.5, 0); instanced(pg, T(0xffffff, { flatShading: true }), pil);
  const crys = []; for (let i = 0; i < 26; i++) { const x = rand(-40, 40), z = rand(-40, 40); if (!ok(x, z, 3)) continue; crys.push([x, groundY(x, z) + 0.3, z, 0.25, rand(0.6, 1.2), 0.25, rand(0, 6)]); }
  instanced(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: hdr(0xff5a3a, 1.8) }), crys, false);
  ZONE.flats.slice(2).forEach(([x, z, rr], i) => {
    const y = groundY(x, z);
    const lv = mesh(new THREE.CircleGeometry(rr, 32), waterMat(0xb02a00, 0xffb020, true), x, y + 0.12, z, world, false); lv.rotation.x = -Math.PI / 2;
    mesh(new THREE.TorusGeometry(rr, 0.4, 6, 24), T(0x2a2020, { flatShading: true }), x, y + 0.1, z).rotation.x = -Math.PI / 2;
    glowSprite(0xff7a2a, rr * 2.8, 0.45).position.set(x, y + 0.8, z); fireSpots.push([x, y + 0.3, z, rr]); if (i < 3) zoneLight(i, x, y + 1.5, z, 0xff6a20, 1.6, rr * 4);
    addCircle(x, z, rr + 0.2);
  });
  addChest('d_1', -28, 12); addChest('d_2', 26, -20); addChest('d_3', 30, 26);
}
function addNPC(kind, x, z, name) {
  const H = npcModel(kind); H.root.position.set(x, groundY(x, z), z); world.add(H.root);
  const lbl = makeLabel(name, { size: 36, color: '#ffd166' }); lbl.position.y = 2.75; H.root.add(lbl);
  const mark = makeLabel('!', { size: 70, color: '#ffd23f' }); mark.position.y = 3.4; H.root.add(mark);
  const sh = blobShadow(1.4); sh.position.set(x, groundY(x, z) + 0.04, z);
  addCircle(x, z, 0.5); npcs.push({ kind, name, H, x, z, mark, t: Math.random() * 6 });
}
function addChest(id, x, z) {
  if (!freeAt(x, z, 0.8)) { for (let k = 0; k < 20; k++) { const nx = x + rand(-5, 5), nz = z + rand(-5, 5); if (freeAt(nx, nz, 0.9)) { x = nx; z = nz; break; } } }
  const g = new THREE.Group(), y = groundY(x, z); g.position.set(x, y, z); g.rotation.y = rand(0, 6); world.add(g);
  box(1.1, 0.6, 0.75, T(0xa8622a), 0, 0.3, 0, g); box(1.14, 0.12, 0.79, T(0xffd166, { emissive: 0x553300 }), 0, 0.15, 0, g, false); box(0.14, 0.62, 0.79, T(0xffd166, { emissive: 0x553300 }), 0, 0.3, 0, g, false);
  const lid = new THREE.Group(); lid.position.set(0, 0.6, -0.37); g.add(lid); const lm = mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.1, 14, 1, false, 0, Math.PI), T(0xc07a3a), 0, 0, 0.37, lid); lm.rotation.z = Math.PI / 2; lm.rotation.y = Math.PI / 2;
  outline(g, 1.05);
  const glow = glowSprite(0xffd166, 2.2, 0.55, g); glow.position.y = 0.8;
  const opened = G.openedChests.includes(id); if (opened) { lid.rotation.x = -1.8; glow.visible = false; }
  addCircle(x, z, 0.65); chests.push({ id, x, z, g, lid, glow, opened });
}
const portalMat = () => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uTime: U_TIME, uK: { value: HDR ? 3.2 : 1 }, uOn: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'varying vec2 vUv; uniform float uTime; uniform float uK; uniform float uOn; void main(){ vec2 p=vUv-0.5; float r=length(p); float a=atan(p.y,p.x); float s=sin(a*5.0+r*22.0-uTime*4.0)*0.5+0.5; vec3 c=mix(vec3(0.35,0.2,0.95),vec3(0.55,0.95,1.0),s); float al=smoothstep(0.5,0.3,r)*(0.45+0.45*s)*mix(0.25,1.0,uOn); gl_FragColor=vec4(c*mix(0.5,uK,uOn),al); }' });
function addPortal(x, z, target, label) {
  const g = new THREE.Group(), y = groundY(x, z); g.position.set(x, y, z); world.add(g);
  const ring = mesh(new THREE.TorusGeometry(1.6, 0.24, 10, 36), T(0x9a8ac8, { emissive: 0x5a3aa8, emissiveIntensity: 0.6, map: rockTex }), 0, 1.9, 0, g);
  const disc = mesh(new THREE.CircleGeometry(1.5, 40), portalMat(), 0, 1.9, 0, g, false);
  for (const s of [-1, 1]) mesh(new THREE.DodecahedronGeometry(0.5, 0), T(0x8a8aa0, { flatShading: true }), s * 1.6, 0.3, 0, g);
  const lbl = makeLabel(label, { size: 34, color: '#9fe8ff' }); lbl.position.y = 4; g.add(lbl);
  const lock = makeLabel('🔒 Låst', { size: 34, color: '#ff8fa3' }); lock.position.y = 4.6; g.add(lock);
  portals.push({ x, z, target, g, disc, ring, lock });
}
function monsterSpot(r) { for (let k = 0; k < 60; k++) { const x = rand(-38, 38), z = rand(-34, 34); if (Math.hypot(x - ZONE.start[0], z - ZONE.start[1]) < 16 || Math.hypot(x - bossArena.x, z - bossArena.z) < 13 || ZONE.flats.some(f => Math.hypot(x - f[0], z - f[1]) < f[2] + 2) || !freeAt(x, z, 1)) continue; if (HERO && Math.hypot(x - HERO.pos.x, z - HERO.pos.z) < 14) continue; return [x, z]; } return [rand(-20, 20), rand(-20, 10)]; }
function spawnMonster(type, r, at) {
  const [x, z] = at || monsterSpot(r), M = monsterModel(type);
  M.root.position.set(x, groundY(x, z), z); world.add(M.root);
  const d = MONSTERS[type], lbl = makeLabel(d.name, { size: 30, color: d.boss ? '#ffd166' : '#ffffff' }); lbl.position.y = M.labelY; M.root.add(lbl); lbl.scale.multiplyScalar(1 / M.scale);
  const sh = blobShadow((d.shape === 'dragon' ? 4 : d.shape === 'golem' ? 2.2 : 1.5) * M.scale);
  const m = { type, d, M, pos: M.root.position, home: new THREE.Vector3(x, 0, z), t: Math.random() * 10, wander: rand(0, 6), tx: x, tz: z, alive: true, boss: !!d.boss, ghost: type === 'fejl_spog', moving: 0, shadow: sh };
  monsters.push(m); return m;
}
function spawnBoss() { const a = bossArena; const m = spawnMonster(ZONE.boss, null, [a.x, a.z]); m.pos.y = groundY(a.x, a.z); m.M.root.rotation.y = 0; m.static = true; }
function spawnGhost() {
  if (monsters.some(m => m.ghost)) return;
  let at = null; if (HERO) for (let k = 0; k < 30; k++) { const a = rand(0, 6.28), d = rand(8, 13), x = HERO.pos.x + Math.cos(a) * d, z = HERO.pos.z + Math.sin(a) * d; if (Math.abs(x) < 40 && Math.abs(z) < 40 && freeAt(x, z, 1)) { at = [x, z]; break; } }
  const m = spawnMonster('fejl_spog', null, at || undefined); m.ghostInfo = G.pendingGhost;
}
function showCrystal() {
  const a = bossArena, g = new THREE.Group(); g.position.set(a.x, groundY(a.x, a.z), a.z); world.add(g);
  mesh(new THREE.CylinderGeometry(0.8, 1, 0.8, 8), T(0x8a8a9a, { map: rockTex, flatShading: true }), 0, 0.4, 0, g);
  const c = mesh(new THREE.OctahedronGeometry(0.6), new THREE.MeshPhongMaterial({ color: ZONE.ccol, emissive: ZONE.ccol, emissiveIntensity: HDR ? 3.5 : 0.6, shininess: 120, transparent: true, opacity: 0.92 }), 0, 1.8, 0, g); c.scale.y = 1.5;
  glowSprite(ZONE.ccol, 3.4, 0.7, g).position.y = 1.8; addCircle(a.x, a.z, 1); crystalShow = c;
}

