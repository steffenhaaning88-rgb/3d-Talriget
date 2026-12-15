'use strict';
/* ============================ BIOMES & THEMED ZONES (4–30) ============================ */
const SC = (x, z) => groundY(x, z);
function scatter(n, ok, fn, pad = 3.6, area = 44) { let c = 0; for (let i = 0; i < n * 4 && c < n; i++) { const x = rand(-area, area), z = rand(-area, area); if (!ok(x, z, pad)) continue; fn(x, z, SC(x, z)); c++; } }
function rocksI(list) { instanced(new THREE.DodecahedronGeometry(1, 0), T(0xffffff, { flatShading: true, map: rockTex }), list); }
function addRocks(ok, n, cols, smin = 0.5, smax = 1.4) { const l = []; scatter(n, ok, (x, z, y) => { const s = rand(smin, smax); l.push([x, y + 0.25 * s, z, s, s * rand(0.6, 1), s * 1.1, rand(0, 6), pick(cols)]); addCircle(x, z, s * 0.9); }); rocksI(l); }
function glowCrystals(ok, n, cols, smin = 0.5, smax = 1.3, pad = 3) {
  const by = {}; scatter(n, ok, (x, z, y) => { const c = pick(cols); (by[c] = by[c] || []); const s = rand(smin, smax); for (let k = 0; k < 3; k++) by[c].push([x + rand(-0.4, 0.4), y + 0.3 * s, z + rand(-0.4, 0.4), 0.22 * s, rand(0.6, 1.3) * s, 0.22 * s, rand(0, 6)]); addCircle(x, z, 0.5 * s); }, pad);
  for (const [c, l] of Object.entries(by)) instanced(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: hdr(+c, 1.7) }), l, false);
}
function liquidPools(Z, colA, colB, lava = false, rimCols = [0x9a9aaa, 0xb0b0b8]) {
  Z.flats.slice(2).forEach(([x, z, rr], i) => {
    const y = groundY(x, z) + 0.12, w = mesh(new THREE.CircleGeometry(rr, 36), waterMat(colA, colB, lava), x, y, z, world, false); w.rotation.x = -Math.PI / 2; w.renderOrder = 2;
    const rim = []; for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; rim.push([x + Math.cos(a) * rr, y - 0.05, z + Math.sin(a) * rr, rand(0.3, 0.55), rand(0.2, 0.3), rand(0.3, 0.55), rand(0, 6), pick(rimCols)]); }
    rocksI(rim); addCircle(x, z, rr - 0.2);
    if (lava) { glowSprite(0xff7a2a, rr * 2.8, 0.45).position.set(x, y + 0.8, z); fireSpots.push([x, y + 0.3, z, rr]); if (i < 3) zoneLight(i, x, y + 1.5, z, 0xff6a20, 1.6, rr * 4); }
  });
}
function signPost(x, z, text, col = '#ffd166') { const y = SC(x, z); mesh(cyl, T(0x6b3e22), x, y + 0.8, z).scale.set(0.07, 1.6, 0.07); box(1.4, 0.45, 0.08, T(0xa87a4a), x, y + 1.5, z); const l = makeLabel(text, { size: 26, color: col }); l.position.set(x, y + 2.15, z); world.add(l); addCircle(x, z, 0.2); }
function tower(x, z, h, r, wall, roof, win = 0xffd98a) {
  const y = SC(x, z), g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
  mesh(new THREE.CylinderGeometry(r, r * 1.1, h, 10), T(wall, { map: rockTex }), 0, h / 2, 0, g);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; box(0.5, 0.6, 0.5, T(wall, { map: rockTex }), Math.cos(a) * r, h + 0.3, Math.sin(a) * r, g); }
  if (roof != null) mesh(cone, T(roof), 0, h + 1.6, 0, g).scale.set(r * 1.25, 2.6, r * 1.25);
  for (let k = 0; k < 3; k++) box(0.35, 0.6, 0.1, new THREE.MeshBasicMaterial({ color: hdr(win, 1.4) }), 0, h * (0.35 + k * 0.2), r + 0.02, g, false);
  addCircle(x, z, r + 0.2); return g;
}
function wallSeg(x1, z1, x2, z2, h, col, thick = 0.9) { const L = Math.hypot(x2 - x1, z2 - z1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, y = Math.min(SC(x1, z1), SC(x2, z2)), m = box(L, h, thick, T(col, { map: rockTex }), cx, y + h / 2 - 0.3, cz); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); for (let t = 0; t <= L; t += 1.2) addCircle(x1 + (x2 - x1) * t / L, z1 + (z2 - z1) * t / L, thick * 0.7); return m; }
function stripedTex(a, b, n = 8, vertical = true) { return canvasTex(64, 64, g => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; vertical ? g.fillRect(i * 64 / n, 0, 64 / n + 1, 64) : g.fillRect(0, i * 64 / n, 64, 64 / n + 1); } }); }

/* ---------- sky decorations: stars, moon, aurora, planets, rainbow ---------- */
function skyDecor(Z) {
  const L = Z.look;
  if (L.stars || L.moon || L.aurora) {
    const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const d = randDir(1), y = Math.abs(d[1]) * 0.9 + 0.05; const v = new THREE.Vector3(d[0], y, d[2]).normalize().multiplyScalar(420); p.set([v.x, v.y, v.z], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    world.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 2.6, map: dotTex, color: 0xffffff, transparent: true, depthWrite: false, fog: false, sizeAttenuation: true, blending: THREE.AdditiveBlending })));
  }
  if (L.moon) { const m = mesh(new THREE.SphereGeometry(18, 24, 16), new THREE.MeshBasicMaterial({ color: hdr(0xfff6d8, 1.3), fog: false }), -120, 150, -300, world, false); const gs = glowSprite(0xd8e0ff, 120, 0.6); gs.material.fog = false; gs.position.copy(m.position); }
  if (L.planets) { [[160, 120, -280, 26, 0xf0abfc], [-200, 90, -240, 14, 0x7fd3ff], [60, 170, 300, 18, 0xfacc15]].forEach(([x, y, z, r, c], i) => { const m = mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, fog: false }), x, y, z, world, false); if (i === 0) { const ring = mesh(new THREE.RingGeometry(r * 1.4, r * 2.1, 48), new THREE.MeshBasicMaterial({ color: 0xffe0f8, side: THREE.DoubleSide, transparent: true, opacity: 0.6, fog: false }), x, y, z, world, false); ring.rotation.x = 1.2; } }); }
  if (L.aurora) {
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { uTime: U_TIME, uK: { value: HDR ? 2.2 : 1 } },
      vertexShader: 'varying vec2 vUv; uniform float uTime; void main(){ vUv=uv; vec3 p=position; p.z+=sin(p.x*0.02+uTime*0.4)*25.0; p.y+=sin(p.x*0.035+uTime*0.6)*8.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }',
      fragmentShader: 'varying vec2 vUv; uniform float uTime; uniform float uK; void main(){ float a=smoothstep(0.0,0.3,vUv.y)*smoothstep(1.0,0.5,vUv.y); float s=0.6+0.4*sin(vUv.x*40.0+uTime*1.5); vec3 c=mix(vec3(0.1,1.0,0.6),vec3(0.6,0.3,1.0),vUv.y); gl_FragColor=vec4(c*uK*s,a*0.55); }' });
    for (let k = 0; k < 3; k++) { const m = mesh(new THREE.PlaneGeometry(700, 70, 80, 1), mat, 0, 110 + k * 25, -180 - k * 50, world, false); m.rotation.x = 0.25; }
  }
  if (L.rainbow) { const cols = [0xff4d6d, 0xff9a2a, 0xffd23f, 0x3bd16f, 0x4fb3ff, 0xb46bff]; cols.forEach((c, i) => { const m = mesh(new THREE.TorusGeometry(150 - i * 5, 2.6, 6, 80, Math.PI), new THREE.MeshBasicMaterial({ color: hdr(c, 1.1), transparent: true, opacity: 0.55, fog: false, depthWrite: false }), 30, -10, -260, world, false); }); }
  if (L.underwater) { // god rays
    const rm = new THREE.MeshBasicMaterial({ color: hdr(0x9ae8ff, 1.2), transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    for (let k = 0; k < 14; k++) { const m = mesh(new THREE.PlaneGeometry(rand(3, 7), 60), rm, rand(-40, 40), 25, rand(-40, 40), world, false); m.rotation.set(0.25, rand(0, 3), 0.15); animated.push((dt, t) => { m.material.opacity = 0.06 + Math.sin(t * 0.7 + k) * 0.03; }); }
  }
}

/* ---------- camp in every zone: tent, campfire (heals), merchant & wanderer ---------- */
function buildCamp(Z) {
  const [cx, cz] = Z.flats[0], dz = Z.classic ? -3 : 0;
  // tent
  const tx = cx - 6, tz = cz + dz - 1, ty = SC(tx, tz), tg = new THREE.Group(); tg.position.set(tx, ty, tz); tg.rotation.y = 0.5; world.add(tg);
  const tcol = Z.pal.obsA || 0xc8203c, tent = prism(3, 2.2, 3, T(tcol, { side: THREE.DoubleSide })); tg.add(tent); box(0.8, 1.4, 0.05, T(0x2a1a1a), 0, 0.7, 1.52, tg, false);
  addCircle(tx, tz, 1.7);
  // campfire
  const fx = cx - 3.2, fz = cz + dz + 2.8, fy = SC(fx, fz), stones = [];
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; stones.push([fx + Math.cos(a) * 0.75, fy + 0.1, fz + Math.sin(a) * 0.75, 0.22, 0.16, 0.22, a, 0x8a8a90]); }
  rocksI(stones); for (let k = 0; k < 3; k++) { const l = mesh(cyl, T(0x6a4a2a), fx, fy + 0.15, fz); l.scale.set(0.09, 1.1, 0.09); l.rotation.set(Math.PI / 2, k, 0); l.rotation.order = 'YXZ'; l.rotation.y = k * 1.05; }
  glowSprite(0xff9a40, 2.4, 0.9).position.set(fx, fy + 0.8, fz); fireSpots.push([fx, fy + 0.3, fz]); zoneLight(2, fx, fy + 1.5, fz, 0xff9a40, 1.5, 12); addCircle(fx, fz, 0.8);
  for (const s of [-1, 1]) { const lg = mesh(cyl, T(0x7a5a3a), fx + s * 1.8, fy + 0.25, fz + 0.3); lg.scale.set(0.22, 1.4, 0.22); lg.rotation.z = Math.PI / 2; lg.rotation.y = s * 0.4; }
  healSpots.push({ x: fx, z: fz });
  addNPC('koebmand', cx + 5.2, cz + dz - 2.5, 'Købmand Mynte');
  addNPC('vandrer', cx - 6.5, cz + dz + 3.6, zoneQuest(Z).name);
  lanternPost(cx + 3.2, cz + dz - 4.5, null);
}

/* ---------- biome dispatch ---------- */
function buildBiome(Z, r, ok) {
  const P = Z.pal, b = Z.biome;
  if (b === 'desert') desertBiome(Z, r, ok);
  else if (b === 'ice') iceBiome(Z, r, ok);
  else if (b === 'swamp') swampBiome(Z, r, ok);
  else if (b === 'lagoon') lagoonBiome(Z, r, ok);
  else if (b === 'cave') caveBiome(Z, r, ok);
  else if (b === 'sky') skyBiome(Z, r, ok);
  else if (b === 'cosmos') cosmosBiome(Z, r, ok);
  else if (b === 'water') waterBiome(Z, r, ok);
  else if (b === 'volcano') volcanoBiome(Z, r, ok);
  else if (b === 'forest') forestBiome(Z, r, ok);
  else meadowBiome(Z, r, ok);
}

/* ---------- meadow family: Solsikke-Engen, Kanaldalen, Karnevalsbyen, Slikkelandet ---------- */
function meadowBiome(Z, r, ok) {
  const P = Z.pal, id = Z.id;
  if (id === 'slikkelandet') return candyLand(Z, r, ok);
  liquidPools(Z, mixHex(P.liquid, 0x000000, 0.3), mixHex(P.liquid, 0xffffff, 0.4));
  const leaf = [mixHex(P.obsB, 0x2f9a4a, 0.5), mixHex(P.obsB, 0x4ab868, 0.3), P.obsB];
  scatter(id === 'karnevalsbyen' ? 50 : 110, ok, (x, z) => addTree(x, z, rand(0.8, 1.4), r() < 0.8 ? 'round' : 'pine', { leaf }));
  addRocks(ok, 18, [0x9a9aaa, 0xaaaab0, 0x8a8a95]);
  if (id === 'solsikkeengen') {
    const st = [], hd = [], ct = []; scatter(260, ok, (x, z, y) => { const h = rand(1.4, 2.6); st.push([x, y, z, 1, h, 1, 0, 0x3a9a3a]); hd.push([x, y + h, z + 0.05, 1, 1, 1, rand(-0.4, 0.4), 0xffd23f]); ct.push([x, y + h, z + 0.12, 1, 1, 1, 0, 0x7a4a1a]); }, 2.8);
    const sg = new THREE.CylinderGeometry(0.04, 0.05, 1, 5); sg.translate(0, 0.5, 0); instanced(sg, windify(T(0xffffff, {}), 0.15, 'sfs'), st, false);
    const hg = new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12); hg.rotateX(Math.PI / 2); instanced(hg, windify(T(0xffffff, {}), 0.15, 'sfh'), hd, false);
    const cg = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10); cg.rotateX(Math.PI / 2); instanced(cg, windify(T(0xffffff, {}), 0.15, 'sfc'), ct, false);
    for (let k = 0; k < 5; k++) { const x = -34 + k * 3, z = 14 + (k % 2) * 3, y = SC(x, z); mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.1, 10), T(0xd8a040), x, y + 0.55, z); for (let j = 0; j < 3; j++) mesh(new THREE.TorusGeometry(0.52 - j * 0.04, 0.06, 6, 14), T(0xb88020), x, y + 0.25 + j * 0.3, z).rotation.x = Math.PI / 2; mesh(new THREE.CircleGeometry(0.14, 10), B(0x2a1a0a), x, y + 0.4, z + 0.55, world, false); mesh(cone, T(0xc87a2a), x, y + 1.3, z).scale.set(0.6, 0.4, 0.6); addCircle(x, z, 0.6); }
    for (let k = 0; k < 6; k++) { const x = rand(-20, 20), z = rand(-30, 30); if (!ok(x, z)) continue; const y = SC(x, z), hb = mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.3, 14), T(0xe8c060), x, y + 0.9, z); hb.rotation.z = Math.PI / 2; hb.rotation.y = rand(0, 3); addCircle(x, z, 1); }
  }
  if (id === 'kanaldalen') {
    // canal across the zone with two bridges
    const cz = -6, cw = 3, wm = waterMat(mixHex(P.liquid, 0x000000, 0.3), mixHex(P.liquid, 0xffffff, 0.4));
    let bx = 0; for (let i = 0; i < Z.path.length - 1; i++) { const [ax, az] = Z.path[i], [qx, qz] = Z.path[i + 1]; if ((az - cz) * (qz - cz) <= 0) bx = ax + (qx - ax) * ((cz - az) / ((qz - az) || 1)); }
    for (let x = -46; x <= 46; x += 2) { const wy = Math.min(SC(x - 1, cz - cw), SC(x + 1, cz + cw), SC(x, cz)) + 0.2, seg = mesh(new THREE.PlaneGeometry(2.1, cw * 2), wm, x, wy, cz, world, false); seg.rotation.x = -Math.PI / 2; seg.renderOrder = 2; if (Math.abs(x - bx) > 3) addCircle(x, cz, 1.6); }
    const edge = []; for (let x = -46; x <= 46; x += 0.9) for (const s of [-1, 1]) edge.push([x, SC(x, cz + s * cw) + 0.05, cz + s * cw, rand(0.25, 0.4), rand(0.15, 0.25), rand(0.25, 0.4), rand(0, 6), pick([0xa8a29e, 0x8a8480])]); rocksI(edge);
    const br = new THREE.Group(); br.position.set(bx, SC(bx, cz) + 0.35, cz); world.add(br); for (let k = 0; k < 9; k++) box(3.4, 0.14, 0.7, T(0xa87a4a), 0, Math.sin(k / 8 * Math.PI) * 0.45, -2.8 + k * 0.7, br, false); for (const s of [-1, 1]) box(0.1, 0.8, 6.2, T(0x6b3e22), s * 1.65, 0.7, 0, br, false);
    for (const [x, z, s] of [[-28, 14, 1], [24, 20, 0.9], [30, -24, 1.1]]) windmill(x, z, s, P);
    const tl = []; scatter(200, ok, (x, z, y) => { tl.push([x, y + 0.45, z, 1, 1, 1, 0, pick([0xff3b6b, 0xffd23f, 0xff8c2b, 0xffffff, 0xb46bff])]); }, 2.6);
    instanced(new THREE.SphereGeometry(0.13, 8, 6), windify(T(0xffffff, { emissive: 0x220000 }), 0.15, 'tul'), tl, false);
  }
  if (id === 'karnevalsbyen') {
    for (const [x, z, s, c] of [[-26, 10, 1.4, 0xef4444], [26, 14, 1.2, 0x3b82f6], [-22, -22, 1.1, 0xa855f7], [28, -20, 1, 0xf59e0b]]) circusTent(x, z, s, c);
    ferrisWheel(-34, -6);
    const bl = []; for (let k = 0; k < 30; k++) { const x = rand(-40, 40), z = rand(-40, 40); if (!ok(x, z, 3)) continue; const y = SC(x, z), col = pick([0xff3b6b, 0xffd23f, 0x3bd16f, 0x4fb3ff, 0xb46bff]), bm = mesh(sph, T(col, { emissive: col, emissiveIntensity: 0.15 }), x, y + rand(3, 6), z, world, true); bm.scale.set(0.45, 0.55, 0.45); const str = mesh(cyl, B(0xffffff), x, y + bm.position.y / 2 - y / 2, z, world, false); str.scale.set(0.01, bm.position.y - y, 0.01); str.position.y = y + (bm.position.y - y) / 2; const ph = rand(0, 6), by = bm.position.y; animated.push((dt, t) => { bm.position.y = by + Math.sin(t * 1.5 + ph) * 0.25; }); }
    // bunting flags along the path
    const fl = []; for (let i = 0; i < Z.path.length - 1; i++) { const [ax, az] = Z.path[i], [bx2, bz] = Z.path[i + 1]; for (let t = 0; t < 1; t += 0.12) { const x = ax + (bx2 - ax) * t + 3.4, z = az + (bz - az) * t; fl.push([x, SC(x, z) + 2.6 + Math.sin(t * 20) * 0.1, z, 1, 1, 1, 0, pick([0xff3b6b, 0xffd23f, 0x3bd16f, 0x4fb3ff])]); } }
    const fg = new THREE.ConeGeometry(0.22, 0.4, 3); fg.rotateX(Math.PI); instanced(fg, windify(T(0xffffff, {}), 0.2, 'flag'), fl, false);
    for (let k = 0; k < 6; k++) lanternPost(rand(-30, 30), rand(-30, 30), null);
  }
}
function windmill(x, z, s, P) {
  const y = SC(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); world.add(g);
  mesh(new THREE.CylinderGeometry(1.4, 2.2, 6, 8), T(0xf4e8d0), 0, 3, 0, g); mesh(cone, T(0x8a3a2a), 0, 7, 0, g).scale.set(1.8, 2, 1.8);
  box(0.9, 1.4, 0.1, T(0x6b3e22), 0, 0.7, 2.1, g, false);
  const hub = new THREE.Group(); hub.position.set(0, 5.8, 1.7); g.add(hub);
  for (let k = 0; k < 4; k++) { const bl = new THREE.Group(); bl.rotation.z = k * Math.PI / 2; hub.add(bl); box(0.25, 4.2, 0.08, T(0x6b3e22), 0, 2.2, 0, bl, false); box(0.9, 3.4, 0.04, T(0xffffff), 0.5, 2.5, 0, bl, false); }
  animated.push(dt => { hub.rotation.z += dt * 0.8; }); addCircle(x, z, 2.2 * s);
}
function circusTent(x, z, s, col) {
  const y = SC(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); world.add(g);
  const tex = stripedTex('#ffffff', '#' + col.toString(16).padStart(6, '0'), 12);
  mesh(new THREE.CylinderGeometry(3, 3, 2.4, 16, 1, true), T(0xffffff, { map: tex, side: THREE.DoubleSide }), 0, 1.2, 0, g);
  mesh(new THREE.ConeGeometry(3.4, 2.8, 16), T(0xffffff, { map: tex }), 0, 3.8, 0, g);
  mesh(cyl, T(0xffd23f), 0, 5.6, 0, g).scale.set(0.05, 1.2, 0.05); const fl = mesh(new THREE.PlaneGeometry(0.7, 0.4), T(col, { side: THREE.DoubleSide }), 0.35, 5.9, 0, g, false);
  box(1.4, 1.8, 0.1, T(0x2a1a1a), 0, 0.9, 2.98, g, false); addCircle(x, z, 3.1 * s);
}
function ferrisWheel(x, z) {
  const y = SC(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.PI / 2; world.add(g);
  for (const s of [-1, 1]) { const l = mesh(cyl, T(0x9a9aaa), s * 2.2, 3.5, 0.6, g); l.scale.set(0.15, 7.4, 0.15); l.rotation.z = s * 0.3; const l2 = mesh(cyl, T(0x9a9aaa), s * 2.2, 3.5, -0.6, g); l2.scale.set(0.15, 7.4, 0.15); l2.rotation.z = s * 0.3; }
  const wheel = new THREE.Group(); wheel.position.y = 7; g.add(wheel);
  mesh(new THREE.TorusGeometry(5, 0.12, 6, 40), new THREE.MeshBasicMaterial({ color: hdr(0xff7ac8, 1.4) }), 0, 0, 0, wheel, false);
  const cars = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const sp = mesh(cyl, T(0xdddddd), Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0, wheel, false); sp.scale.set(0.05, 5, 0.05); sp.rotation.z = a - Math.PI / 2; const c = new THREE.Group(); c.position.set(Math.cos(a) * 5, Math.sin(a) * 5, 0); wheel.add(c); box(0.9, 0.7, 0.8, T(pick([0xff3b6b, 0xffd23f, 0x3bd16f, 0x4fb3ff])), 0, -0.5, 0, c); cars.push(c); }
  animated.push(dt => { wheel.rotation.z += dt * 0.25; cars.forEach(c => c.rotation.z = -wheel.rotation.z); }); addCircle(x, z, 2.6);
}
function candyLand(Z, r, ok) {
  const P = Z.pal;
  liquidPools(Z, 0x5a2a10, 0x9a5a2a, false, [0xff9ac8, 0xffffff, 0x7fd3ff]); // chocolate pools
  const caneTex = stripedTex('#ffffff', '#ff3b5b', 10, false);
  scatter(40, ok, (x, z, y) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rand(0, 6); world.add(g); const h = rand(2.5, 4.5); mesh(cyl, T(0xffffff, { map: caneTex }), 0, h / 2, 0, g).scale.set(0.2, h, 0.2); const hook = mesh(new THREE.TorusGeometry(0.5, 0.2, 8, 16, Math.PI), T(0xffffff, { map: caneTex }), 0.5, h, 0, g); addCircle(x, z, 0.4); });
  scatter(30, ok, (x, z, y) => { const h = rand(2, 3.5), col = pick([0xff4d8d, 0x7fd3ff, 0xffd23f, 0x3bd16f, 0xb46bff]); mesh(cyl, T(0xffffff), x, y + h / 2, z).scale.set(0.08, h, 0.08); const lp = mesh(new THREE.CylinderGeometry(1, 1, 0.25, 24), T(col, { map: canvasTex(64, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#' + col.toString(16).padStart(6, '0'); g.lineWidth = 6; g.beginPath(); for (let a = 0; a < 18; a += 0.2) g.lineTo(32 + Math.cos(a) * a * 1.7, 32 + Math.sin(a) * a * 1.7); g.stroke(); }) }), x, y + h + 0.6, z); lp.rotation.x = Math.PI / 2; lp.rotation.z = rand(0, 3); addCircle(x, z, 0.3); });
  const gd = []; scatter(60, ok, (x, z, y) => { const s = rand(0.5, 1.2); gd.push([x, y, z, s, s * 0.9, s, 0, pick([0xff4d8d, 0x7fd3ff, 0xffd23f, 0x3bd16f, 0xb46bff, 0xff8c2b])]); addCircle(x, z, s * 0.8); });
  instanced(halfSph, new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 120, specular: 0xffffff, transparent: true, opacity: 0.92 }), gd);
  for (const [x, z, c] of [[-28, 14, 0xff9ac8], [26, 18, 0x7fd3ff], [-30, -20, 0xfde047], [28, -26, 0xc4b5fd]]) { const y = SC(x, z), g = new THREE.Group(); g.position.set(x, y, z); world.add(g); mesh(new THREE.CylinderGeometry(2.2, 1.8, 2.6, 16), T(0xd8a060, { map: stripedTex('#e0a868', '#c89050', 16) }), 0, 1.3, 0, g); mesh(sph, T(c), 0, 2.8, 0, g).scale.set(2.5, 1.5, 2.5); mesh(sph, T(0xff3b5b), 0, 4.4, 0, g).scale.setScalar(0.45); box(1, 1.6, 0.1, T(0x5a2a10), 0, 0.8, 2.0, g, false); addCircle(x, z, 2.3); }
  const tr = []; scatter(40, ok, (x, z) => addTree(x, z, rand(0.8, 1.3), 'round', { leaf: [0xff9ac8, 0xfde047, 0xa7f3d0, 0xc4b5fd], trunk: 0x7a3a1a }));
}

/* ---------- forest family: Svampeskoven, Lyngheden, Bambusjunglen, Urskoven ---------- */
function forestBiome(Z, r, ok) {
  const P = Z.pal, id = Z.id;
  liquidPools(Z, mixHex(P.liquid, 0x000000, 0.4), mixHex(P.liquid, 0xffffff, 0.3));
  if (id === 'svampeskoven') {
    scatter(140, ok, (x, z) => addTree(x, z, rand(0.9, 1.6), r() < 0.5 ? 'pine' : 'round', { leaf: [0x5b21b6, 0x7c3aed, 0x4c1d95, 0x6d28d9] }), 3.2);
    const caps = [], stems = [], dots = []; scatter(45, ok, (x, z, y) => { const s = rand(1, 3.2), col = pick([P.obsA, P.obsB, 0xf0abfc]); stems.push([x, y, z, s * 0.22, s * 1.2, s * 0.22, 0, 0xfff0e0]); caps.push([x, y + 1.15 * s, z, s * 0.85, s * 0.6, s * 0.85, rand(0, 6), col]); for (let k = 0; k < 5; k++) dots.push([x + Math.cos(k * 1.4) * 0.45 * s, y + 1.55 * s, z + Math.sin(k * 1.4) * 0.45 * s, 0.09 * s, 0.05 * s, 0.09 * s, 0, 0xffffff]); addCircle(x, z, 0.35 * s); }, 3);
    const sg = new THREE.CylinderGeometry(1, 1.2, 1, 10); sg.translate(0, 0.5, 0); instanced(sg, T(0xffffff), stems);
    instanced(halfSph, T(0xffffff, { emissive: 0x3a0a3a }), caps); instanced(sphLo, new THREE.MeshBasicMaterial({ color: hdr(0xfff0ff, 1.3) }), dots, false);
    glowCrystals(ok, 18, [0xf0abfc, 0x5eead4], 0.3, 0.6);
  } else if (id === 'lyngheden') {
    scatter(40, ok, (x, z) => addTree(x, z, rand(0.7, 1.2), 'round', { leaf: [0x4a3a6a, 0x5a4a7a, 0x3a5a4a] }));
    const hz = []; scatter(320, ok, (x, z, y) => { const s = rand(0.35, 0.7); hz.push([x, y + s * 0.3, z, s, s * 0.6, s, rand(0, 6), pick([P.obsA, P.obsB, 0xc084fc, 0xe9d5ff])]); }, 2.8);
    instanced(new THREE.IcosahedronGeometry(1, 0), windify(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradTex, flatShading: true }), 0.12, 'hz'), hz, false);
    const [sx, sz] = [-26, -6]; for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, x = sx + Math.cos(a) * 5, z = sz + Math.sin(a) * 5, y = SC(x, z), h = rand(2.4, 3.6); const st = box(0.9, h, 0.5, T(0x8a8a9a, { map: rockTex, flatShading: true }), x, y + h / 2 - 0.2, z); st.rotation.y = -a; addCircle(x, z, 0.6); const rn = new THREE.Sprite(new THREE.SpriteMaterial({ map: runeTex, color: hdr(0xd8b4fe, 1.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); rn.scale.set(0.6, 0.6, 1); rn.position.set(x, y + h * 0.6, z); world.add(rn); }
    addRocks(ok, 24, [0x8a8a9a, 0x7a7a8a]);
  } else if (id === 'bambusjunglen') {
    const bam = [], nodes = []; scatter(260, ok, (x, z, y) => { const n = 3 + (Math.random() * 4 | 0); for (let k = 0; k < n; k++) { const bx = x + rand(-0.8, 0.8), bz = z + rand(-0.8, 0.8), h = rand(4, 8); bam.push([bx, y, bz, 1, h, 1, 0, pick([0x5aa83a, 0x6ab84a, 0x4a983a, 0x8ac05a])]); for (let j = 1; j < h; j += 1.1) nodes.push([bx, y + j, bz, 1, 1, 1, 0, 0x3a7a2a]); } addCircle(x, z, 0.9); }, 3);
    const bg = new THREE.CylinderGeometry(0.09, 0.11, 1, 6); bg.translate(0, 0.5, 0); instanced(bg, windify(T(0xffffff, {}), 0.04, 'bam'), bam);
    instanced(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 6), windify(T(0xffffff, {}), 0.04, 'bamn'), nodes, false);
    ferns(ok, 160, [0x2a8a3a, 0x3a9a4a, 0x4aaa5a]);
    for (const [x, z] of [[-24, 18], [24, -22]]) pagoda(x, z);
    for (let k = 0; k < 4; k++) lanternPost(rand(-30, 30), rand(-30, 30), null);
  } else { // urskoven
    scatter(130, ok, (x, z) => addTree(x, z, rand(1.4, 2.6), 'round', { leaf: [0x2a6a1a, 0x3a7a2a, 0x4a8a2a, 0x1a5a1a], trunk: 0x5a3a1a }), 3.6);
    ferns(ok, 260, [0x2a7a2a, 0x3a8a2a, 0x5aa03a]);
    for (const [x, z] of [[-28, -8], [30, 6]]) { const y = SC(x, z); for (let k = 0; k < 7; k++) { const rb = mesh(new THREE.TorusGeometry(1.4 - k * 0.08, 0.12, 6, 16, Math.PI), T(0xf4ecd8), x + k * 0.6 - 2, y + 0.1, z); rb.rotation.y = Math.PI / 2; } const sk = mesh(sph, T(0xf4ecd8), x - 3.2, y + 0.6, z); sk.scale.set(0.8, 0.6, 1.1); addCircle(x, z, 2); }
    const vy = mtnGroup; const v = mesh(new THREE.CylinderGeometry(12, 50, 70, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0x3a3a2a, flatShading: true }), 80, 29, -200, world, false); glowSprite(0xff6a1a, 50, 0.5).position.set(80, 66, -200); smokeSpots.push([80, 66, -200]);
  }
}
function ferns(ok, n, cols) { const l = []; scatter(n, ok, (x, z, y) => { const s = rand(0.6, 1.3); for (let k = 0; k < 5; k++) l.push([x, y, z, s * 0.25, s * 1.1, s, k * 1.25 + rand(-0.2, 0.2), pick(cols)]); }, 2.8); const g = new THREE.ConeGeometry(1, 1, 3); g.rotateX(-1.1); g.translate(0, 0.35, 0.5); instanced(g, windify(T(0xffffff, { side: THREE.DoubleSide }), 0.2, 'fern'), l, false); }
function pagoda(x, z) { const y = SC(x, z), g = new THREE.Group(); g.position.set(x, y, z); world.add(g); for (let k = 0; k < 3; k++) { box(3.2 - k * 0.7, 1.4, 3.2 - k * 0.7, T(0x8a2a1a), 0, 0.7 + k * 1.8, 0, g); const rf = mesh(new THREE.ConeGeometry(2.8 - k * 0.6, 0.9, 4), T(0x2a4a3a), 0, 1.8 + k * 1.8, 0, g); rf.rotation.y = Math.PI / 4; } mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshBasicMaterial({ color: hdr(0xffb040, 1.6) }), 0, 0.9, 1.62, g, false); addCircle(x, z, 2.2); }

/* ---------- volcano family: Askesletten ---------- */
function volcanoBiome(Z, r, ok) {
  const P = Z.pal;
  liquidPools(Z, 0xb02a00, 0xffb020, true, [0x2a2020, 0x3a2a2a]);
  addRocks(ok, 90, [0x3a3030, 0x4a4040, 0x2a2424, 0x5a4a44], 0.6, 2.2);
  scatter(50, ok, (x, z, y) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rand(0, 6); world.add(g); const h = rand(2.5, 4.5); mesh(new THREE.CylinderGeometry(0.12, 0.25, h, 6), T(0x2a2020), 0, h / 2, 0, g); for (let k = 0; k < 3; k++) { const br = mesh(new THREE.CylinderGeometry(0.04, 0.1, 1.6, 5), T(0x2a2020), 0, h * (0.5 + k * 0.15), 0, g); br.rotation.z = (k % 2 ? 1 : -1) * 0.9; br.rotation.y = k * 2; br.position.x = (k % 2 ? -1 : 1) * 0.5; } addCircle(x, z, 0.4); });
  glowCrystals(ok, 22, [0xff5a3a, 0xffa020], 0.4, 0.9);
  const ash = []; scatter(120, ok, (x, z, y) => { ash.push([x, y + 0.02, z, rand(0.8, 2), 0.05, rand(0.8, 2), rand(0, 6), pick([0x6a6460, 0x7a7470, 0x5a5450])]); }, 2.6);
  instanced(sphLo, T(0xffffff), ash, false);
}

/* ---------- desert family: Solørkenen, Vikingestranden, Måneklitterne ---------- */
function desertBiome(Z, r, ok) {
  const P = Z.pal, id = Z.id;
  if (id === 'vikingestranden') return vikingBeach(Z, r, ok);
  // oasis pools with palms
  liquidPools(Z, mixHex(P.liquid, 0x000000, 0.3), mixHex(P.liquid, 0xffffff, 0.4), false, [0xd8b080, 0xc8a070]);
  if (id !== 'maaneklitterne') Z.flats.slice(2).forEach(([x, z, rr]) => { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + 0.3; palm(x + Math.cos(a) * (rr + 1.5), z + Math.sin(a) * (rr + 1.5), rand(0.9, 1.3)); } });
  scatter(id === 'maaneklitterne' ? 14 : 40, ok, (x, z) => cactus(x, z, rand(0.8, 1.4), id === 'maaneklitterne' ? 0x4a6a8a : 0x3a9a4a));
  addRocks(ok, 40, id === 'maaneklitterne' ? [0x6a6ab8, 0x7a7ac8, 0x5a5aa8] : [0xd09a5a, 0xc08a4a, 0xe0aa6a], 0.6, 2.2);
  // pyramids & obelisks at the edges
  for (const [x, z, s] of [[-34, -10, 1], [34, 12, 0.8], [-30, 30, 0.6]]) { const y = SC(x, z), py = mesh(new THREE.ConeGeometry(7 * s, 8 * s, 4), T(id === 'maaneklitterne' ? 0x8a8ad8 : 0xe0b870, { map: sandTex, flatShading: true }), x, y + 4 * s - 0.4, z); py.rotation.y = Math.PI / 4; mesh(new THREE.ConeGeometry(1.4 * s, 1.6 * s, 4), new THREE.MeshBasicMaterial({ color: hdr(0xffd23f, 1.4) }), x, y + 8 * s - 0.8, z, world, false).rotation.y = Math.PI / 4; addCircle(x, z, 5 * s); }
  for (let k = 0; k < 4; k++) { const x = rand(-34, 34), z = rand(-30, 30); if (!ok(x, z)) continue; const y = SC(x, z); mesh(new THREE.CylinderGeometry(0.35, 0.55, 5, 4), T(id === 'maaneklitterne' ? 0x6a6ab8 : 0xc8a070, { flatShading: true, map: rockTex }), x, y + 2.5, z).rotation.y = Math.PI / 4; mesh(new THREE.ConeGeometry(0.38, 0.7, 4), goldMat(), x, y + 5.3, z).rotation.y = Math.PI / 4; addCircle(x, z, 0.6); }
  if (id === 'maaneklitterne') glowCrystals(ok, 26, [0xa5b4fc, 0xfef9c3, 0x818cf8], 0.4, 0.9);
  const bones = []; scatter(18, ok, (x, z, y) => { bones.push([x, y + 0.1, z, 0.6, 0.12, 0.12, rand(0, 6), 0xf4ecd8]); });
  instanced(capsule, T(0xffffff), bones, false);
}
function palm(x, z, s) {
  const y = SC(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = rand(0, 6); world.add(g);
  const lean = rand(0.1, 0.3); for (let k = 0; k < 6; k++) { const sg = mesh(new THREE.CylinderGeometry(0.16 - k * 0.012, 0.2 - k * 0.012, 0.75, 7), T(0x9a6a3a), k * lean * 0.3, 0.375 + k * 0.72, 0, g); sg.rotation.z = -lean * 0.4; }
  const top = new THREE.Group(); top.position.set(6 * lean * 0.3, 4.4, 0); g.add(top);
  const lm = windify(T(0x3aa83a, { side: THREE.DoubleSide }), 0.12, 'palm');
  for (let k = 0; k < 7; k++) { const lf = mesh(new THREE.PlaneGeometry(0.6, 2.6, 1, 4), lm, 0, 0, 0, top, true); lf.geometry.translate(0, 1.3, 0); const p = lf.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.pow(p.getY(i) / 2.6, 2) * 1.2); lf.rotation.set(-Math.PI / 2 + 0.6, k / 7 * Math.PI * 2, 0, 'YXZ'); }
  for (let k = 0; k < 3; k++) mesh(sph, T(0x6a4a2a), Math.cos(k * 2) * 0.22, -0.15, Math.sin(k * 2) * 0.22, top).scale.setScalar(0.15);
  addCircle(x, z, 0.35 * s);
}
function cactus(x, z, s, col) {
  const y = SC(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = rand(0, 6); world.add(g); const m = T(col);
  mesh(capsule, m, 0, 1.2, 0, g).scale.set(0.3, 2.4, 0.3); mesh(sph, m, 0, 2.4, 0, g).scale.setScalar(0.3);
  for (const sd of [-1, 1]) { if (Math.random() < 0.25) continue; const h = rand(0.9, 1.5); mesh(capsule, m, sd * 0.45, h, 0, g).scale.set(0.18, 0.4, 0.18).constructor; const up = mesh(capsule, m, sd * 0.62, h + 0.45, 0, g); up.scale.set(0.18, 0.8, 0.18); mesh(sph, m, sd * 0.62, h + 0.85, 0, g).scale.setScalar(0.18); const arm = mesh(cyl, m, sd * 0.32, h, 0, g); arm.scale.set(0.16, 0.5, 0.16); arm.rotation.z = Math.PI / 2; }
  if (Math.random() < 0.4) mesh(sph, T(0xff6ab0), 0, 2.72, 0, g, false).scale.set(0.15, 0.08, 0.15);
  addCircle(x, z, 0.45 * s);
}
function vikingBeach(Z, r, ok) {
  const P = Z.pal;
  // sea along the east side
  const sea = mesh(new THREE.PlaneGeometry(60, 140), waterMat(0x0a4a8a, 0x5ab8e8), 64, 0.3, 0, world, false); sea.rotation.x = -Math.PI / 2;
  const foam = []; for (let z = -46; z <= 46; z += 1.2) { foam.push([35.5 + Math.sin(z * 0.3) * 0.6, SC(35, z) + 0.15, z, 0.8, 0.08, 0.6, rand(0, 3), 0xffffff]); addCircle(37 + Math.sin(z * 0.3) * 0.6, z, 1.4); }
  instanced(sphLo, T(0xffffff), foam, false); animated.push((dt, t) => { sea.position.y = 0.3 + Math.sin(t * 0.8) * 0.08; });
  liquidPools(Z, 0x0a4a8a, 0x5ab8e8, false, [0x64748b, 0x94a3b8]);
  // longship
  { const x = 30, z = -4, y = SC(x, z), g = new THREE.Group(); g.position.set(x, y + 0.3, z); g.rotation.y = 0.2; world.add(g);
    const hull = mesh(new THREE.CylinderGeometry(1.6, 1.6, 10, 16, 1, true, 0, Math.PI), T(0x7a4a2a, { side: THREE.DoubleSide }), 0, 1.4, 0, g); hull.rotation.set(Math.PI / 2, 0, Math.PI);
    for (const s of [-1, 1]) { const nk = mesh(new THREE.TorusGeometry(0.8, 0.18, 6, 12, Math.PI), T(0x7a4a2a), 0, 2.2, s * 5, g); nk.rotation.y = Math.PI / 2; }
    mesh(cyl, T(0x6b3e22), 0, 4, 0, g).scale.set(0.12, 6, 0.12); const sail = mesh(new THREE.PlaneGeometry(4, 3.4), T(0xffffff, { side: THREE.DoubleSide, map: stripedTex('#ffffff', '#c8203c', 6) }), 0, 5, 0.1, g); sail.rotation.y = Math.PI / 2;
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const sh = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 12), T(pick([0xc8203c, 0xffd23f, 0x2a5fd0])), s * 1.6, 2.2, -3 + k * 1.5, g); sh.rotation.z = Math.PI / 2; }
    addBox(x - 2, x + 2, z - 5.5, z + 5.5); }
  // longhouse
  { const x = -28, z = 10, y = SC(x, z), g = new THREE.Group(); g.position.set(x, y, z); world.add(g); box(5, 2, 10, T(0x7a5a3a), 0, 1, 0, g); const rf = prism(6.2, 3, 10.6, T(0x5a7a3a)); rf.position.y = 2; g.add(rf); box(1.2, 1.6, 0.1, T(0x3a2a1a), 0, 0.8, 5.02, g, false); for (const s of [-1, 1]) { const h = mesh(cone, T(0x7a5a3a), s * 0.5, 5.2, 5.3, g); h.scale.set(0.15, 0.9, 0.15); h.rotation.z = -s * 0.5; } addBox(x - 2.6, x + 2.6, z - 5.3, z + 5.3); smokeSpots.push([x, y + 5, z]); }
  // rune stones & grass tufts
  for (let k = 0; k < 6; k++) { const x = rand(-34, 20), z = rand(-34, 34); if (!ok(x, z)) continue; const y = SC(x, z), h = rand(2, 3); box(1.1, h, 0.4, T(0x8a8a9a, { map: rockTex }), x, y + h / 2 - 0.2, z).rotation.y = rand(0, 3); const l = makeLabel(pick(['+', '−', '×', '÷', '=']), { size: 40, color: '#ffb02e' }); l.position.set(x, y + h + 0.4, z); world.add(l); addCircle(x, z, 0.6); }
  const tufts = []; scatter(260, ok, (x, z, y) => { if (x > 30) return; tufts.push([x, y, z, 1, rand(0.8, 1.5), 1, rand(0, 6), pick([0x9ab86a, 0x8aa85a, 0xb0c080])]); }, 2.6);
  const tg = new THREE.ConeGeometry(0.06, 0.7, 3); tg.translate(0, 0.35, 0); instanced(tg, windify(T(0xffffff, {}), 0.4, 'tuft'), tufts, false);
  addRocks(ok, 30, [0x64748b, 0x94a3b8, 0x475569]);
  scatter(16, ok, (x, z) => addTree(x, z, rand(0.9, 1.3), 'pine', { leaf: [0x2a5a4a, 0x3a6a5a] }));
}

/* ---------- ice family: Frostfjeldene, Spejlsøen, Tågebjergene, Nordlyssletten ---------- */
function iceBiome(Z, r, ok) {
  const P = Z.pal, id = Z.id;
  // frozen pools (shiny)
  const iceMat = new THREE.MeshPhongMaterial({ color: 0xbfe8ff, shininess: 200, specular: 0xffffff, transparent: true, opacity: 0.85, emissive: 0x1a3a5a });
  Z.flats.slice(2).forEach(([x, z, rr]) => { const y = SC(x, z) + 0.1, m = mesh(new THREE.CircleGeometry(rr, 36), iceMat, x, y, z, world, false); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; });
  if (id === 'spejlsoeen') { const lake = mesh(new THREE.CircleGeometry(16, 48), new THREE.MeshPhongMaterial({ color: 0xd8f0ff, shininess: 300, specular: 0xffffff, emissive: 0x2a4a7a, transparent: true, opacity: 0.9 }), -26, SC(-26, 4) + 0.15, 4, world, false); lake.rotation.x = -Math.PI / 2; for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; const sw = mirrorShard(-26 + Math.cos(a) * 17, 4 + Math.sin(a) * 17); } }
  const pines = id === 'nordlyssletten' ? 30 : id === 'spejlsoeen' ? 60 : 160;
  scatter(pines, ok, (x, z) => addTree(x, z, rand(0.9, 1.7), 'pine', { snow: true, leaf: [0x1a5a4e, 0x1f6a56, 0x2a7a60] }), 3.2);
  addRocks(ok, id === 'taagebjergene' ? 70 : 30, [0xb8c8d8, 0xa8b8c8, 0xd8e4f0], 0.6, id === 'taagebjergene' ? 2.8 : 1.6);
  glowCrystals(ok, id === 'frostfjeldene' ? 40 : 18, [0x9fe8ff, 0xe0f2fe, id === 'nordlyssletten' ? 0x7dffb0 : 0xbfdbfe], 0.5, 1.4);
  const sm = []; scatter(60, ok, (x, z, y) => { const s = rand(0.6, 1.4); sm.push([x, y + 0.2 * s, z, s * 1.4, s * 0.5, s * 1.2, rand(0, 6), 0xffffff]); }, 2.8); instanced(sphLo, T(0xffffff), sm, false);
  // snowmen
  for (let k = 0; k < 3; k++) { const x = rand(-30, 30), z = rand(-30, 30); if (!ok(x, z)) continue; const y = SC(x, z); mesh(sph, T(0xffffff), x, y + 0.6, z).scale.setScalar(0.7); mesh(sph, T(0xffffff), x, y + 1.45, z).scale.setScalar(0.5); mesh(sph, T(0xffffff), x, y + 2.1, z).scale.setScalar(0.35); { const n = mesh(cone, T(0xff8c2b), x, y + 2.1, z + 0.45); n.scale.set(0.07, 0.3, 0.07); n.rotation.x = Math.PI / 2; } addCircle(x, z, 0.7); }
  if (id === 'nordlyssletten') for (const [x, z] of [[-26, 14], [24, -18], [-22, -26]]) { const y = SC(x, z); mesh(halfSph, T(0xf0f8ff, { map: canvasTex(64, 64, g => { g.fillStyle = '#f4faff'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#c8dcf0'; g.lineWidth = 2; for (let i = 0; i < 64; i += 8) { g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); for (let j = (i / 8 % 2) * 4; j < 64; j += 8) { g.beginPath(); g.moveTo(j, i); g.lineTo(j, i + 8); g.stroke(); } } }) }), x, y, z).scale.set(2.6, 2.2, 2.6); box(1, 1.2, 1.6, T(0xf0f8ff), x, y + 0.6, z + 2.4); addCircle(x, z, 2.7); }
  if (id === 'frostfjeldene') for (let k = 0; k < 14; k++) { const x = rand(-40, 40), z = rand(-40, 40); if (!ok(x, z, 4)) continue; const y = SC(x, z), h = rand(3, 7); mesh(new THREE.ConeGeometry(rand(0.5, 1), h, 5), new THREE.MeshPhongMaterial({ color: 0xbfe8ff, shininess: 160, specular: 0xffffff, transparent: true, opacity: 0.85, emissive: 0x1a4a6a, flatShading: true }), x, y + h / 2 - 0.3, z); addCircle(x, z, 0.8); }
}
function mirrorShard(x, z) { const y = SC(x, z), h = rand(1.6, 3), m = mesh(new THREE.BoxGeometry(1.2, h, 0.15), new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 300, specular: 0xffffff, emissive: 0x3a5a8a }), x, y + h / 2, z); m.rotation.y = rand(0, 3); addCircle(x, z, 0.6); return m; }

/* ---------- swamp: Brøk-Mosen ---------- */
function swampBiome(Z, r, ok) {
  const P = Z.pal;
  liquidPools(Z, 0x2a3a10, 0x6a8a2a, false, [0x3a4a2a, 0x4a5a3a]);
  // extra murky puddles
  const pud = []; scatter(26, ok, (x, z, y) => { const rr = rand(1.2, 2.6); const w = mesh(new THREE.CircleGeometry(rr, 20), waterMat(0x2a3a10, 0x6a8a2a), x, y + 0.08, z, world, false); w.rotation.x = -Math.PI / 2; for (let k = 0; k < 3; k++) { const lp = mesh(new THREE.CircleGeometry(0.3, 10, 0.4, 5.6), T(0x4a9a3a, { side: THREE.DoubleSide }), x + rand(-rr, rr) * 0.6, y + 0.1, z + rand(-rr, rr) * 0.6, world, false); lp.rotation.x = -Math.PI / 2; } }, 4);
  // dead/twisted trees
  scatter(60, ok, (x, z, y) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rand(0, 6); world.add(g); const h = rand(3, 5.5); const tr = mesh(new THREE.CylinderGeometry(0.18, 0.4, h, 7), T(0x3a3020), 0, h / 2, 0, g); tr.rotation.z = rand(-0.15, 0.15); for (let k = 0; k < 4; k++) { const br = mesh(new THREE.CylinderGeometry(0.04, 0.12, rand(1.2, 2), 5), T(0x3a3020), 0, h * (0.55 + k * 0.12), 0, g); br.rotation.set(rand(-1, 1), k * 1.6, (k % 2 ? 1 : -1) * rand(0.7, 1.2)); br.position.x = (k % 2 ? -1 : 1) * 0.5; } const moss = mesh(sph, T(0x5a7a2a), 0, h, 0, g); moss.scale.set(1.2, 0.6, 1.2); addCircle(x, z, 0.5); }, 3.2);
  scatter(30, ok, (x, z) => addTree(x, z, rand(0.9, 1.4), 'round', { leaf: [0x3f6212, 0x4d7c0f, 0x365314], trunk: 0x3a3020 }));
  // reeds
  const rd = []; scatter(260, ok, (x, z, y) => { for (let k = 0; k < 4; k++) rd.push([x + rand(-0.4, 0.4), y, z + rand(-0.4, 0.4), 1, rand(1, 2), 1, 0, pick([0x6a8a3a, 0x8aa04a, 0x5a7a2a])]); }, 2.6);
  const rg = new THREE.CylinderGeometry(0.02, 0.03, 1, 4); rg.translate(0, 0.5, 0); instanced(rg, windify(T(0xffffff, {}), 0.3, 'reed'), rd, false);
  const cat = rd.filter((_, i) => i % 3 === 0).map(a => [a[0], a[1] + a[4] - 0.15, a[2], 1, 1, 1, 0, 0x5a3a1a]); instanced(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 5), windify(T(0xffffff, {}), 0.3, 'reedc'), cat, false);
  // glowing mushrooms
  const gm = []; scatter(40, ok, (x, z, y) => { gm.push([x, y + 0.15, z, rand(0.15, 0.3), 0.12, rand(0.15, 0.3), 0, pick([0xbef264, 0x84cc16])]); }, 2.6);
  instanced(halfSph, new THREE.MeshBasicMaterial({ color: hdr(0xbef264, 1.5) }), gm.map(g => g.slice(0, 7)), false);
  // the witch's hut on stilts
  { const x = -28, z = -14, y = SC(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = 0.6; world.add(g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(cyl, T(0x3a3020), sx * 1.3, 1, sz * 1.3, g).scale.set(0.12, 2, 0.12); box(3.2, 2.2, 3.2, T(0x5a4a2a), 0, 3.1, 0, g); const rf = mesh(new THREE.ConeGeometry(2.8, 2.4, 4), T(0x3a5a1a), 0, 5.4, 0, g); rf.rotation.y = Math.PI / 4; rf.rotation.z = 0.15; box(0.6, 0.6, 0.1, new THREE.MeshBasicMaterial({ color: hdr(0xbef264, 1.6) }), 0.6, 3.3, 1.62, g, false); addCircle(x, z, 2.3); smokeSpots.push([x, y + 6.5, z]); }
}

/* ---------- lagoon: Tal-Lagunen ---------- */
function lagoonBiome(Z, r, ok) {
  const P = Z.pal;
  const sea = mesh(new THREE.PlaneGeometry(60, 140), waterMat(0x0a7a9a, 0x6af0ff), -64, 0.3, 0, world, false); sea.rotation.x = -Math.PI / 2; animated.push((dt, t) => { sea.position.y = 0.3 + Math.sin(t * 0.8) * 0.08; });
  for (let z = -46; z <= 46; z += 1.4) addCircle(-37, z, 1.6);
  liquidPools(Z, 0x0a8aaa, 0x7af8ff, false, [0xfda4af, 0xf4ecd8]);
  scatter(40, ok, (x, z) => palm(x, z, rand(0.9, 1.4)), 3.4);
  const cor = []; scatter(50, ok, (x, z, y) => { const c = pick([0xf43f5e, 0xfb7185, 0xff8c2b, 0xb46bff]); for (let k = 0; k < 5; k++) cor.push([x + rand(-0.4, 0.4), y, z + rand(-0.4, 0.4), rand(0.08, 0.14), rand(0.5, 1.2), rand(0.08, 0.14), rand(0, 6), c]); addCircle(x, z, 0.5); });
  const cg = new THREE.CylinderGeometry(0.6, 1, 1, 5); cg.translate(0, 0.5, 0); instanced(cg, T(0xffffff), cor);
  const sh = []; scatter(40, ok, (x, z, y) => sh.push([x, y + 0.05, z, 0.2, 0.08, 0.25, rand(0, 6), pick([0xfde68a, 0xfda4af, 0xffffff])]), 2.6); instanced(halfSph, T(0xffffff), sh, false);
  // pirate shipwreck
  { const x = 28, z = 10, y = SC(x, z), g = new THREE.Group(); g.position.set(x, y - 0.6, z); g.rotation.set(0.15, -0.6, 0.25); world.add(g); const hull = mesh(new THREE.CylinderGeometry(2.2, 2.2, 11, 16, 1, true, 0, Math.PI), T(0x6a4a2a, { side: THREE.DoubleSide }), 0, 2, 0, g); hull.rotation.set(Math.PI / 2, 0, Math.PI); mesh(cyl, T(0x5a3a1a), 0, 5, 1, g).scale.set(0.15, 7, 0.15); const sail = mesh(new THREE.PlaneGeometry(3.4, 2.6), T(0x1a1a1a, { side: THREE.DoubleSide }), 0, 6.5, 1.1, g); sail.rotation.y = Math.PI / 2; const fl = makeLabel('☠', { size: 60, color: '#ffffff' }); fl.position.set(0, 9, 1); g.add(fl); addBox(x - 2.6, x + 2.6, z - 5, z + 5); }
  addRocks(ok, 20, [0xc8b090, 0xb8a080]);
  const tufts = []; scatter(160, ok, (x, z, y) => tufts.push([x, y, z, 1, rand(0.8, 1.4), 1, rand(0, 6), pick([0x6ab84a, 0x8ac85a])]), 2.6);
  const tg = new THREE.ConeGeometry(0.06, 0.7, 3); tg.translate(0, 0.35, 0); instanced(tg, windify(T(0xffffff, {}), 0.4, 'tuft'), tufts, false);
}

/* ---------- caves: Krystalgrotterne, Slotsruinen, Kobberminerne, Robotfabrikken ---------- */
function caveBiome(Z, r, ok) {
  const P = Z.pal, id = Z.id;
  // stalagmites everywhere (but fewer in the castle/factory)
  const sm = []; scatter(id === 'krystalgrotterne' ? 90 : 40, ok, (x, z, y) => { const h = rand(1.5, 5); sm.push([x, y - 0.2, z, rand(0.4, 0.9), h, rand(0.4, 0.9), rand(0, 6), pick([mixHex(P.wall, 0x6a6a7a, 0.5), mixHex(P.floorA, 0x4a4a5a, 0.5)])]); addCircle(x, z, 0.6); });
  const sg = new THREE.ConeGeometry(1, 1, 6); sg.translate(0, 0.5, 0); instanced(sg, T(0xffffff, { flatShading: true, map: rockTex }), sm);
  if (id === 'krystalgrotterne') { glowCrystals(ok, 70, [0xc084fc, 0x38bdf8, 0xfacc15, 0xf0abfc], 0.6, 1.8); liquidPools(Z, 0x3a0a6a, 0xa855f7); for (let i = 0; i < 2; i++) zoneLight(i, rand(-30, 30), 3, rand(-30, 30), pick([0xc084fc, 0x38bdf8]), 1.2, 22); }
  else if (id === 'slotsruinen') {
    liquidPools(Z, 0x0a1a4a, 0x2a4a9a, false, [0x64748b, 0x94a3b8]);
    // ruined castle walls around the arena and broken towers
    const ar = Z.flats[1]; for (let k = 0; k < 7; k++) { const a1 = -0.2 + k * 0.45 + Math.PI, a2 = a1 + 0.32; wallSeg(ar[0] + Math.cos(a1) * 14, ar[1] + Math.sin(a1) * 12, ar[0] + Math.cos(a2) * 14, ar[1] + Math.sin(a2) * 12, rand(1.5, 4), 0x7a8494); }
    for (const [x, z, h] of [[-30, -20, 8], [30, -26, 6], [-32, 16, 5], [28, 20, 9]]) tower(x, z, h, 2.2, 0x6a7484, h > 7 ? 0x2a3a6a : null, 0x9fd8ff);
    const gr = []; scatter(24, ok, (x, z, y) => { gr.push([x, y + 0.5, z, 0.7, 1, 0.2, rand(-0.3, 0.3), 0x8a94a4]); addCircle(x, z, 0.4); }); instanced(new THREE.BoxGeometry(1, 1, 1), T(0xffffff, { map: rockTex }), gr);
    for (let k = 0; k < 5; k++) { const x = rand(-30, 30), z = rand(-30, 30); if (!ok(x, z)) continue; const y = SC(x, z); for (const s of [-1, 1]) mesh(cyl, T(0x8a94a4, { map: rockTex }), x + s * 1.4, y + 1.5, z).scale.set(0.35, 3, 0.35); const ab = mesh(new THREE.TorusGeometry(1.4, 0.3, 6, 12, Math.PI), T(0x8a94a4, { map: rockTex }), x, y + 3, z); addCircle(x - 1.4, z, 0.4); addCircle(x + 1.4, z, 0.4); }
    glowCrystals(ok, 12, [0x9fd8ff], 0.3, 0.6);
  } else if (id === 'kobberminerne') {
    liquidPools(Z, 0x0a4a4a, 0x2ad4c4, false, [0x6a4a2a]);
    // rails along the path
    const rails = [], sleepers = []; for (let i = 0; i < Z.path.length - 1; i++) { const [ax, az] = Z.path[i], [bx, bz] = Z.path[i + 1], Ln = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / Ln, nz = (bx - ax) / Ln, ang = Math.atan2(bx - ax, bz - az); for (let t = 0; t < Ln; t += 0.9) { const x = ax + (bx - ax) * t / Ln + nx * 3.6, z = az + (bz - az) * t / Ln + nz * 3.6, y = SC(x, z); sleepers.push([x, y + 0.05, z, 1.2, 0.08, 0.25, ang + Math.PI / 2, 0x5a3a1a]); for (const s of [-1, 1]) rails.push([x + nx * s * 0.4, y + 0.14, z + nz * s * 0.4, 0.06, 0.08, 0.95, ang, 0x9a8a7a]); } }
    instanced(new THREE.BoxGeometry(1, 1, 1), T(0xffffff), sleepers, false); instanced(new THREE.BoxGeometry(1, 1, 1), T(0xffffff, { emissive: 0x111111 }), rails, false);
    for (let k = 0; k < 4; k++) { const x = rand(-30, 30), z = rand(-30, 30); if (!ok(x, z)) continue; const y = SC(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rand(0, 6); world.add(g); box(1.4, 0.8, 1, T(0x7a5a3a), 0, 0.7, 0, g); for (const s of [-1, 1]) for (const t of [-1, 1]) mesh(cyl, T(0x3a3a3a), s * 0.5, 0.2, t * 0.5, g).rotation.z = Math.PI / 2; const ore = []; for (let j = 0; j < 6; j++) ore.push(mesh(new THREE.OctahedronGeometry(0.2, 0), T(pick([0xd8843a, 0x14b8a6]), { emissive: 0x2a1a0a }), rand(-0.4, 0.4), 1.2, rand(-0.3, 0.3), g)); addCircle(x, z, 0.9); }
    for (const [x, z, ry] of [[-36, 0, Math.PI / 2], [36, -10, -Math.PI / 2], [-20, -36, 0]]) { const y = SC(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; world.add(g); for (const s of [-1, 1]) box(0.4, 4, 0.4, T(0x6a4a2a), s * 2, 2, 0, g); box(4.8, 0.45, 0.5, T(0x6a4a2a), 0, 4.1, 0, g); box(3.6, 3.8, 0.2, B(0x050302), 0, 1.9, -0.2, g, false); addCircle(x, z, 2.4); }
    for (let k = 0; k < 8; k++) { const x = rand(-34, 34), z = rand(-34, 34); if (!ok(x, z)) continue; lanternPost(x, z, null); }
    glowCrystals(ok, 30, [0xff9a4a, 0x2ad4c4], 0.4, 1);
    addRocks(ok, 30, [0x6a4a2a, 0x7a5a3a, 0x5a3a1a]);
  } else { // robotfabrikken
    liquidPools(Z, 0x0a3a0a, 0x3aff6a, false, [0x52525b, 0x71717a]);
    // gears
    for (let k = 0; k < 10; k++) { const x = rand(-36, 36), z = rand(-36, 36); if (!ok(x, z, 4)) continue; const y = SC(x, z), s = rand(1, 2.4), g = new THREE.Group(); g.position.set(x, y + s + 0.2, z); g.rotation.y = rand(0, 3); world.add(g); const gm = T(pick([0xa1a1aa, 0xfacc15, 0x71717a]), { flatShading: true }); mesh(new THREE.CylinderGeometry(s, s, 0.4, 16), gm, 0, 0, 0, g).rotation.x = Math.PI / 2; for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2; box(0.4, 0.4, 0.4, gm, Math.cos(a) * (s + 0.15), Math.sin(a) * (s + 0.15), 0, g); } mesh(new THREE.CylinderGeometry(s * 0.3, s * 0.3, 0.5, 10), T(0x3a3a3a), 0, 0, 0, g).rotation.x = Math.PI / 2; const sp = (k % 2 ? 1 : -1) * rand(0.3, 0.8); animated.push(dt => { g.rotation.z += dt * sp; }); addCircle(x, z, 0.8); }
    // pipes & chimneys & crates
    for (let k = 0; k < 6; k++) { const x = rand(-36, 36), z = rand(-36, 36); if (!ok(x, z, 4)) continue; const y = SC(x, z), h = rand(5, 9); mesh(new THREE.CylinderGeometry(0.8, 1, h, 10), T(0x52525b), x, y + h / 2, z); mesh(new THREE.TorusGeometry(0.85, 0.12, 6, 14), T(0xef4444), x, y + h * 0.8, z).rotation.x = Math.PI / 2; smokeSpots.push([x, y + h + 0.2, z]); addCircle(x, z, 1.1); }
    const cr = []; scatter(30, ok, (x, z, y) => { const s = rand(0.8, 1.4); cr.push([x, y + s / 2, z, s, s, s, rand(0, 3), pick([0x71717a, 0xa16207, 0x3f3f46])]); addCircle(x, z, s * 0.75); }); instanced(new THREE.BoxGeometry(1, 1, 1), T(0xffffff, { map: rockTex }), cr);
    // conveyor belt along the path side
    for (let i = 1; i < Z.path.length - 2; i++) { const [ax, az] = Z.path[i], [bx, bz] = Z.path[i + 1], Ln = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / Ln, nz = (bx - ax) / Ln, cx = (ax + bx) / 2 - nx * 4, cz = (az + bz) / 2 - nz * 4, y = SC(cx, cz); const belt = box(1.4, 0.3, Ln * 0.8, T(0x27272a), cx, y + 0.7, cz); belt.rotation.y = Math.atan2(bx - ax, bz - az); for (let t = -0.4; t <= 0.4; t += 0.2) addCircle(cx + (bx - ax) * t, cz + (bz - az) * t, 0.9); const bx2 = box(0.5, 0.5, 0.5, T(0xfacc15), cx, y + 1.1, cz); const ph = Math.random(); animated.push((dt, tt) => { const f = ((tt * 0.15 + ph) % 1) - 0.5; bx2.position.set(cx + (bx - ax) * f * 0.8, y + 1.1, cz + (bz - az) * f * 0.8); }); }
    // tesla coils
    for (const [x, z] of [[-14, -30], [14, -30]]) { const y = SC(x, z); mesh(new THREE.CylinderGeometry(0.3, 0.5, 3, 8), T(0x71717a), x, y + 1.5, z); mesh(new THREE.TorusGeometry(0.6, 0.25, 8, 16), T(0xa1a1aa), x, y + 3.2, z).rotation.x = Math.PI / 2; const gl = glowSprite(0x38bdf8, 2.4, 0.8); gl.position.set(x, y + 3.4, z); animated.push(() => { gl.material.opacity = Math.random() < 0.15 ? 0.9 : 0.35; }); addCircle(x, z, 0.6); }
    glowCrystals(ok, 14, [0x38bdf8, 0xef4444], 0.25, 0.5);
  }
}

/* ---------- sky: Sky-Citadellet, Regnbuebroen ---------- */
function skyBiome(Z, r, ok) {
  const P = Z.pal, id = Z.id;
  // cloud puffs on the ground
  const cp = []; scatter(180, ok, (x, z, y) => { const s = rand(0.8, 2); cp.push([x, y + 0.2, z, s * 1.3, s * 0.7, s, rand(0, 6), pick([0xffffff, 0xf4f8ff, 0xeaf2ff])]); addCircle(x, z, s * 0.7); }, 3.4);
  instanced(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradTex }), cp);
  // floating islands in the distance
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + 0.2, d = rand(60, 95), x = Math.cos(a) * d, z = Math.sin(a) * d, y = rand(-6, 14), s = rand(3, 7), g = new THREE.Group(); g.position.set(x, y, z); world.add(g); mesh(new THREE.ConeGeometry(s, s * 1.6, 7), T(0xc8b8a0, { flatShading: true, map: rockTex }), 0, -s * 0.8, 0, g).rotation.x = Math.PI; mesh(new THREE.CylinderGeometry(s, s, 0.6, 7), T(id === 'regnbuebroen' ? pick([0xfde68a, 0xa7f3d0, 0xfbcfe8]) : 0x9ade6e), 0, 0.3, 0, g); const ph = rand(0, 6); animated.push((dt, t) => { g.position.y = y + Math.sin(t * 0.4 + ph) * 0.8; }); }
  // golden pillars / temple
  for (let k = 0; k < 10; k++) { const x = rand(-36, 36), z = rand(-36, 36); if (!ok(x, z)) continue; const y = SC(x, z), h = rand(3, 6); mesh(new THREE.CylinderGeometry(0.45, 0.5, h, 12), T(0xf8f4e8), x, y + h / 2, z); box(1.3, 0.35, 1.3, goldMat(), x, y + h + 0.17, z); addCircle(x, z, 0.6); }
  if (id === 'skycitadellet') { for (const [x, z, h] of [[-28, -20, 10], [28, -24, 12], [-30, 18, 8], [30, 16, 9]]) tower(x, z, h, 2, 0xf1f5f9, 0x3b82f6, 0x38bdf8); glowCrystals(ok, 20, [0xfde047, 0x38bdf8], 0.4, 0.9); }
  else {
    // rainbow bridge arcs over the path
    const cols = [0xff4d6d, 0xff9a2a, 0xffd23f, 0x3bd16f, 0x4fb3ff, 0xb46bff];
    for (let i = 1; i < Z.path.length - 1; i += 2) { const [x, z] = Z.path[i], y = SC(x, z); cols.forEach((c, k) => { const arc = mesh(new THREE.TorusGeometry(5 - k * 0.22, 0.12, 6, 30, Math.PI), new THREE.MeshBasicMaterial({ color: hdr(c, 1.2) }), x, y, z, world, false); arc.rotation.y = Math.atan2(Z.path[i + 1][0] - Z.path[i - 1][0], Z.path[i + 1][1] - Z.path[i - 1][1]) + Math.PI / 2; }); }
    glowCrystals(ok, 40, [0xff7ac8, 0x7fd3ff, 0xfde047, 0x7dffb0, 0xc4b5fd], 0.4, 1.1);
    scatter(30, ok, (x, z) => addTree(x, z, rand(0.8, 1.2), 'round', { leaf: [0xfbcfe8, 0xa7f3d0, 0xfde68a, 0xc4b5fd] }));
  }
}

/* ---------- cosmos: Stjerne-Fæstningen, Tal-Rigets Tinde ---------- */
function cosmosBiome(Z, r, ok) {
  const P = Z.pal, id = Z.id;
  liquidPools(Z, 0x1a0a4a, 0x8a4aff);
  glowCrystals(ok, 50, [P.obsA, P.obsB, 0xfde047, 0x7fd3ff], 0.6, 1.8);
  addRocks(ok, 40, [0x2a1a5a, 0x3a2a6a, 0x1e1b4b], 0.6, 1.8);
  // floating rocks
  for (let k = 0; k < 20; k++) { const x = rand(-44, 44), z = rand(-44, 44), y = SC(x, z) + rand(6, 16), s = rand(0.6, 2.2), m = mesh(new THREE.DodecahedronGeometry(s, 0), T(0x3a2a6a, { flatShading: true, map: rockTex }), x, y, z); const ph = rand(0, 6), sp = rand(0.2, 0.6); animated.push((dt, t) => { m.position.y = y + Math.sin(t * sp + ph) * 0.8; m.rotation.y += dt * sp * 0.3; }); }
  // ground sparkles
  const sp = []; scatter(200, ok, (x, z, y) => sp.push([x, y + 0.05, z, 0.06, 0.06, 0.06, 0, pick([0xffffff, 0xfde047, 0xc4b5fd])]), 2.4); instanced(sphLo, new THREE.MeshBasicMaterial({ color: hdr(0xffffff, 1.5) }), sp, false);
  if (id === 'stjernefaestningen') {
    for (const [x, z, h] of [[-26, -24, 12], [26, -24, 12], [-30, 10, 9], [30, 12, 9]]) tower(x, z, h, 2.3, 0x2a1a5a, 0x4c1d95, 0xf0abfc);
    const ar = Z.flats[1]; wallSeg(ar[0] - 24, ar[1] + 12, ar[0] - 14, ar[1] + 14, 4, 0x2a1a5a); wallSeg(ar[0] + 14, ar[1] + 14, ar[0] + 24, ar[1] + 12, 4, 0x2a1a5a);
  } else {
    // number monoliths with floating digits
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, x = Math.cos(a) * 30, z = Math.sin(a) * 30 - 4; if (!freeAt(x, z, 2)) continue; const y = SC(x, z), h = rand(5, 9); const mo = box(1.6, h, 0.8, T(0x1e1b4b, { map: rockTex }), x, y + h / 2, z); mo.rotation.y = -a + Math.PI / 2; const l = makeLabel(String(k), { size: 90, color: '#facc15' }); l.position.set(x, y + h + 1.3, z); world.add(l); const by = l.position.y; animated.push((dt, t) => { l.position.y = by + Math.sin(t * 1.2 + k) * 0.3; }); addCircle(x, z, 1.1); }
    const ar = Z.flats[1]; const ring = mesh(new THREE.TorusGeometry(10, 0.15, 6, 64), new THREE.MeshBasicMaterial({ color: hdr(0xfacc15, 1.6) }), ar[0], SC(ar[0], ar[1]) + 6, ar[1], world, false); animated.push((dt, t) => { ring.rotation.x = 1.2 + Math.sin(t * 0.3) * 0.2; ring.rotation.z = t * 0.2; });
  }
}

/* ---------- deep sea: Dybhavet ---------- */
function waterBiome(Z, r, ok) {
  const P = Z.pal;
  const sw = []; scatter(260, ok, (x, z, y) => { for (let k = 0; k < 3; k++) sw.push([x + rand(-0.4, 0.4), y, z + rand(-0.4, 0.4), 1, rand(1.5, 4.5), 1, rand(0, 6), pick([0x0e7490, 0x15803d, 0x0f766e, 0x166534])]); }, 2.8);
  const sg = new THREE.ConeGeometry(0.12, 1, 4); sg.translate(0, 0.5, 0); instanced(sg, windify(T(0xffffff, {}), 0.5, 'weed'), sw, false);
  const cor = []; scatter(70, ok, (x, z, y) => { const c = pick([0xbe123c, 0xf43f5e, 0xff8c2b, 0xb46bff, 0x67e8f9]); for (let k = 0; k < 6; k++) cor.push([x + rand(-0.5, 0.5), y, z + rand(-0.5, 0.5), rand(0.08, 0.16), rand(0.5, 1.6), rand(0.08, 0.16), rand(0, 6), c]); addCircle(x, z, 0.6); });
  const cg = new THREE.CylinderGeometry(0.6, 1, 1, 5); cg.translate(0, 0.5, 0); instanced(cg, T(0xffffff, { emissive: 0x220a1a }), cor);
  addRocks(ok, 40, [0x164e63, 0x0e3a4a, 0x1e5a6a], 0.6, 2);
  glowCrystals(ok, 30, [0x67e8f9, 0xf0abfc], 0.3, 0.7);
  // clams with pearls
  for (let k = 0; k < 8; k++) { const x = rand(-36, 36), z = rand(-36, 36); if (!ok(x, z)) continue; const y = SC(x, z); mesh(halfSph, T(0xfda4af), x, y, z).scale.set(0.7, 0.3, 0.6); const top = mesh(halfSph, T(0xfda4af), x, y + 0.08, z - 0.4); top.scale.set(0.7, 0.3, 0.6); top.rotation.x = -1.2; mesh(sph, new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 200, emissive: 0x3a3a4a }), x, y + 0.2, z).scale.setScalar(0.18); addCircle(x, z, 0.6); }
  // sunken ship
  { const x = -28, z = 6, y = SC(x, z), g = new THREE.Group(); g.position.set(x, y - 0.8, z); g.rotation.set(0.2, 0.7, -0.3); world.add(g); const hull = mesh(new THREE.CylinderGeometry(2.4, 2.4, 12, 16, 1, true, 0, Math.PI), T(0x3a2a1a, { side: THREE.DoubleSide }), 0, 2, 0, g); hull.rotation.set(Math.PI / 2, 0, Math.PI); const mst = mesh(cyl, T(0x2a1a0a), 0, 4, 2, g); mst.scale.set(0.15, 6, 0.15); mst.rotation.z = 0.4; addBox(x - 3, x + 3, z - 5, z + 5); }
  // jellyfish lights drifting
  for (let k = 0; k < 10; k++) { const x = rand(-40, 40), z = rand(-40, 40), y0 = SC(x, z) + rand(4, 10), c = pick([0xf0abfc, 0x67e8f9, 0xfde68a]); const j = mesh(halfSph, new THREE.MeshBasicMaterial({ color: hdr(c, 1.4), transparent: true, opacity: 0.7 }), x, y0, z, world, false); j.scale.set(0.6, 0.5, 0.6); const gl = glowSprite(c, 2, 0.5); const ph = rand(0, 6); animated.push((dt, t) => { const yy = y0 + Math.sin(t * 0.6 + ph) * 1.2; j.position.y = yy; gl.position.set(x, yy, z); j.scale.y = 0.5 + Math.sin(t * 3 + ph) * 0.08; }); }
}

/* ---------- ambient particles per biome ---------- */
function ambientBiome(x, y, z) {
  const b = ZONE.biome, id = ZONE.id, L = ZONE.look;
  if (L.underwater) return emit(x, y + rand(0, 1), z, rand(-0.1, 0.1), rand(0.6, 1.2), rand(-0.1, 0.1), 0xbff4ff, 4, -0.05);
  if (b === 'volcano') return emit(x, y + 0.3, z, rand(-.2, .2), rand(1, 2.5), rand(-.2, .2), pick([0xff6a1a, 0xffb020, 0xff3b1a]), 2.5, -0.1);
  if (b === 'ice' || id === 'taagebjergene') return emit(x, y + rand(4, 8), z, rand(-0.4, 0.4), rand(-0.8, -0.4), rand(-0.4, 0.4), 0xffffff, 4, 0);
  if (b === 'desert') return emit(x, y + rand(0.2, 1), z, rand(1, 2), rand(0, 0.2), rand(-0.3, 0.3), id === 'maaneklitterne' ? 0xc8d0ff : 0xffe0a0, 2, 0);
  if (b === 'swamp' || b === 'forest' || id === 'maaneklitterne') return emit(x, y + rand(0.5, 2.5), z, rand(-.3, .3), rand(-.1, .2), rand(-.3, .3), pick(b === 'swamp' ? [0xbef264, 0xfff3a0] : [0xfff3a0, 0x9fffd0]), 2.5, 0);
  if (b === 'cave') return emit(x, y + rand(0.5, 3), z, rand(-.2, .2), rand(-.05, .15), rand(-.2, .2), pick([ZONE.pal.decor || 0xc084fc, 0xffffff]), 3, 0);
  if (b === 'cosmos' || L.stars) return emit(x, y + rand(0.5, 4), z, rand(-.2, .2), rand(0, .3), rand(-.2, .2), pick([0xfde047, 0xf0abfc, 0xffffff]), 3, 0);
  if (b === 'sky') return emit(x, y + rand(0.5, 3), z, rand(1, 2), rand(-0.1, 0.1), rand(-0.3, 0.3), 0xffffff, 2, 0);
  if (id === 'karnevalsbyen' || id === 'slikkelandet') return emit(x, y + rand(2, 5), z, rand(-0.3, 0.3), rand(-0.6, -0.2), rand(-0.3, 0.3), pick([0xff3b6b, 0xffd23f, 0x3bd16f, 0x4fb3ff, 0xb46bff]), 3, 0.2);
  emit(x, y + rand(0.5, 2), z, rand(-.5, .5), rand(0, .3), rand(-.5, .5), pick([0xffffff, 0xffd23f, 0xff8cc8]), 2, 0);
}
