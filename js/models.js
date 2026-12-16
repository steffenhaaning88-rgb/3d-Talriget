'use strict';
/* ============================ CHARACTER MODELS (chibi style) ============================ */
const sph = new THREE.SphereGeometry(1, 20, 16), sphLo = new THREE.SphereGeometry(1, 12, 10), cyl = new THREE.CylinderGeometry(1, 1, 1, 14), cone = new THREE.ConeGeometry(1, 1, 14), cube = new THREE.BoxGeometry(1, 1, 1);
const capsule = (() => { const g = new THREE.CylinderGeometry(1, 0.85, 1, 14); return g; })();
function part(parent, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, cast = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = cast; parent.add(m); return m; }
const eyeW = B(0xffffff), eyeP = B(0x1a1030), cheekM = new THREE.MeshBasicMaterial({ color: 0xff8aa0, transparent: true, opacity: 0.6 });
// big cute eyes with highlights; returns eye groups for blinking
function face(head, r, z = 0.86, opts = {}) {
  const eyes = [], sep = opts.sep || 0.36, ey = opts.y ?? 0.05;
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * sep * r, ey * r, z * r); head.add(e);
    const w = part(e, sph, eyeW, 0, 0, 0, 0.24 * r, 0.3 * r, 0.12 * r, false); w.userData.noOutline = true;
    const p = part(e, sph, opts.pupil ? B(opts.pupil) : eyeP, s * 0.01 * r, -0.02 * r, 0.06 * r, 0.16 * r, 0.22 * r, 0.08 * r, false); p.userData.noOutline = true;
    const h = part(e, sph, eyeW, s * 0.05 * r - 0.03 * r, 0.08 * r, 0.12 * r, 0.06 * r, 0.07 * r, 0.03 * r, false); h.userData.noOutline = true;
    if (opts.angry) { const b = part(e, cube, B(0x2a1a10), 0, 0.36 * r, 0.06 * r, 0.32 * r, 0.06 * r, 0.04 * r, false); b.rotation.z = -s * 0.4; b.userData.noOutline = true; }
    eyes.push(e);
  }
  if (!opts.noCheeks) for (const s of [-1, 1]) { const c = part(head, sph, cheekM, s * 0.6 * r, -0.22 * r, (z - 0.12) * r, 0.16 * r, 0.09 * r, 0.04 * r, false); c.userData.noOutline = true; }
  const mouth = part(head, new THREE.TorusGeometry(0.12 * r, 0.025 * r, 6, 12, Math.PI), eyeP, 0, -0.3 * r, (z + 0.02) * r, 1, opts.angry ? -1 : 1, 1, false); mouth.rotation.z = Math.PI; mouth.userData.noOutline = true;
  return eyes;
}
function humanoid(o) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const sk = T(o.skin || 0xffcfae), shirt = o.shirtMat || T(o.shirt), pants = T(o.pants || 0x3a3a5a), boots = T(o.boots || 0x5a3420);
  const legs = []; for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.15, 0.5, 0); body.add(l); part(l, capsule, pants, 0, -0.22, 0, 0.12, 0.44, 0.12); part(l, sph, boots, 0, -0.44, 0.05, 0.15, 0.11, 0.2); legs.push(l); }
  if (o.robe) part(body, new THREE.ConeGeometry(1, 1, 16), shirt, 0, 0.75, 0, 0.48, 1.05, 0.44);
  else part(body, sph, shirt, 0, 0.88, 0, 0.36, 0.42, 0.3);
  part(body, new THREE.TorusGeometry(0.33, 0.05, 8, 20), T(o.belt || 0x6a3a1a), 0, 0.72, 0, 1, 1, 0.85).rotation.x = Math.PI / 2;
  const arms = []; for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.38, 1.12, 0); body.add(a); part(a, capsule, shirt, 0, -0.2, 0, 0.1, 0.42, 0.1); part(a, sph, sk, 0, -0.45, 0, 0.11, 0.11, 0.11); arms.push(a); }
  const head = new THREE.Group(); head.position.y = 1.58; body.add(head);
  const hr = 0.42 * (o.headS || 1);
  part(head, sph, sk, 0, 0, 0, hr, hr * 0.95, hr * 0.92);
  const eyes = face(head, hr, 0.86, { angry: o.angry, pupil: o.pupil });
  if (o.hair) { const h = part(head, new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), T(o.hair), 0, 0.04, -0.03, hr * 1.06, hr * 1.04, hr * 1.04); h.rotation.x = -0.25; }
  if (o.ears) for (const s of [-1, 1]) { const e = part(head, cone, sk, s * hr * 1.05, 0.05, 0, 0.1, 0.42, 0.1); e.rotation.z = -s * 1.25; }
  return { root, body, head, arms, legs, eyes, handR: arms[1], handL: arms[0] };
}
function heroModel(cls) {
  const H = humanoid(cls === 'ridder' ? { shirt: 0x2f6fe0, pants: 0x34405a, hair: 0x8a5a2a } : cls === 'troldmand' ? { shirt: 0x7a3ad8, robe: true, pants: 0x3a2a6a, hair: 0xe8c070 } : { shirt: 0x2f9a52, pants: 0x5a4a2a, hair: 0xc0602a });
  const wp = new THREE.Group(); wp.position.set(0, -0.48, 0.05); H.handR.add(wp); H.weapon = wp;
  if (cls === 'ridder') {
    part(H.head, new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), T(0xc8d0e0), 0, 0.06, 0, 0.47, 0.46, 0.46);
    part(H.head, cone, T(0xe63950), 0, 0.55, -0.1, 0.07, 0.35, 0.07).rotation.x = -0.6;
    part(wp, cube, T(0xeef4ff, { emissive: 0x334466 }), 0, 0, 0.52, 0.07, 0.035, 0.85); part(wp, cube, T(0xffd166), 0, 0, 0.07, 0.32, 0.07, 0.07); part(wp, cyl, T(0x6b3e22), 0, 0, -0.07, 0.035, 0.2, 0.035).rotation.x = Math.PI / 2;
    const sh = new THREE.Group(); sh.position.set(-0.1, -0.35, 0.12); H.handL.add(sh); H.shieldG = sh; part(sh, cyl, T(0x2a5fb0), 0, 0, 0, 0.3, 0.06, 0.34).rotation.x = Math.PI / 2; part(sh, cyl, T(0xffd166), 0, 0, 0.04, 0.11, 0.04, 0.11).rotation.x = Math.PI / 2;
    const cape = new THREE.Group(); cape.position.set(0, 1.18, -0.26); H.body.add(cape); const cm = part(cape, new THREE.PlaneGeometry(0.62, 0.8), T(0xc8203c, { side: THREE.DoubleSide }), 0, -0.4, 0); H.cape = cape;
  } else if (cls === 'troldmand') {
    const hat = part(H.head, cone, T(0x5a2aa8), 0, 0.6, -0.05, 0.42, 0.85, 0.42); hat.rotation.x = -0.18; part(H.head, cyl, T(0x5a2aa8), 0, 0.26, 0, 0.56, 0.05, 0.56);
    for (let k = 0; k < 3; k++) part(H.head, new THREE.OctahedronGeometry(0.05), B(0xffd166), Math.cos(k * 2) * 0.22, 0.45 + k * 0.15, 0.18 - k * 0.06, 1, 1, 1, false);
    part(wp, cyl, T(0x8a5a3a), 0, 0.1, 0.1, 0.035, 1.45, 0.035); wp.rotation.x = -0.3;
    H.gem = part(wp, new THREE.OctahedronGeometry(0.15), new THREE.MeshBasicMaterial({ color: hdr(0x9fe8ff, 2.2) }), 0, 0.85, 0.1, 1, 1, 1, false); glowSprite(0x7fd3ff, 0.9, 0.8, wp).position.set(0, 0.85, 0.1);
  } else {
    const hood = part(H.head, new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), T(0x1f6a3a), 0, 0.05, -0.05, 0.48, 0.5, 0.48); hood.rotation.x = -0.35;
    part(H.head, cone, T(0xff3b6b), 0.25, 0.42, -0.2, 0.04, 0.3, 0.04).rotation.z = -0.8;
    const bw = new THREE.Group(); H.handL.add(bw); H.bow = bw;
    const bow = part(bw, new THREE.TorusGeometry(0.5, 0.035, 6, 18, Math.PI), T(0x9a6a2a), 0, -0.42, 0.15); bow.rotation.set(0, Math.PI / 2, Math.PI / 2);
    part(bw, cyl, B(0xeeeeee), 0, -0.42, 0.15, 0.006, 1.0, 0.006, false);
    const q = part(H.body, cyl, T(0x8a4a2a), 0.12, 1.0, -0.3, 0.12, 0.55, 0.12); q.rotation.x = 0.3; for (let i = 0; i < 3; i++) part(H.body, cone, T(0xff3b6b), 0.08 + i * 0.04, 1.32, -0.4, 0.04, 0.1, 0.04, false);
  }
  outline(H.root); H.root.traverse(o => { if (o.isMesh && o.material !== outlineMat) o.castShadow = true; });
  return H;
}
function npcModel(kind) {
  const o = { smed: { shirt: 0x7a4a2a, pants: 0x3a2a1a, beard: 0x7a4a2a, hair: 0x5a3a1a }, krumme: { shirt: 0xffffff, pants: 0x5a5a7a, hat: 'chef', hair: 0xd09050 }, tove: { shirt: 0xff8c2b, pants: 0x2a4a8a, hat: 'hard', hair: 0xa04020 }, birk: { shirt: 0x2f6a3a, pants: 0x4a3a2a, hat: 'hood', beard: 0xb0a090 }, iris: { shirt: 0xb07bff, robe: true, beard: 0xeeeeee, hair: 0xeeeeee }, koebmand: { shirt: 0xc8203c, pants: 0x3a2a4a, hat: 'turban', hair: 0x3a2a1a, beard: 0x3a2a1a }, vandrer: { shirt: [0x2a7ac8, 0xd8843a, 0x3aa85a, 0x9a4ad8, 0xe0a030][(ZONE ? ZONE.num : 0) % 5], pants: 0x4a3a2a, hat: 'wide', hair: [0x5a3a1a, 0xc0602a, 0xe8c070, 0x2a1a0a][(ZONE ? ZONE.num : 0) % 4] } }[kind];
  const H = humanoid(o), hr = 0.42;
  if (o.beard) part(H.head, cone, T(o.beard), 0, -0.36, 0.22, 0.3, 0.42, 0.2).rotation.x = Math.PI;
  if (o.hat === 'chef') { part(H.head, cyl, T(0xffffff), 0, 0.45, 0, 0.32, 0.36, 0.32); part(H.head, sph, T(0xffffff), 0, 0.7, 0, 0.38, 0.22, 0.38); }
  if (o.hat === 'hard') part(H.head, new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), T(0xffd23f), 0, 0.08, 0, 0.46, 0.4, 0.46);
  if (o.hat === 'hood') part(H.head, new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), T(0x1f4a2a), 0, 0.05, -0.05, 0.48, 0.5, 0.48).rotation.x = -0.35;
  if (o.hat === 'turban') { part(H.head, sph, T(0xffd166), 0, 0.32, -0.02, 0.46, 0.3, 0.46); part(H.head, sph, B(hdr(0x3bd16f, 1.4)), 0, 0.38, 0.42, 0.07, 0.07, 0.05, false); }
  if (o.hat === 'wide') { part(H.head, cyl, T(0x8a5a2a), 0, 0.3, 0, 0.66, 0.05, 0.66); part(H.head, cyl, T(0x8a5a2a), 0, 0.45, 0, 0.32, 0.3, 0.32); part(H.body, cube, T(0x8a5a3a), 0, 0.95, -0.36, 0.5, 0.6, 0.3); part(H.body, cyl, T(0x3aa85a), 0, 1.3, -0.36, 0.18, 0.5, 0.18).rotation.z = Math.PI / 2; const st = new THREE.Group(); st.position.y = -0.48; H.handR.add(st); part(st, cyl, T(0x8a5a3a), 0, 0.3, 0.05, 0.03, 1.5, 0.03); }
  if (kind === 'koebmand') { part(H.body, cube, T(0x6a4a2a), 0.45, 0.6, -0.1, 0.4, 0.5, 0.35); part(H.body, sph, T(0xffd166, { emissive: 0x442200 }), 0.45, 0.9, -0.1, 0.12, 0.12, 0.12); }
  if (kind === 'smed') { const hm = new THREE.Group(); hm.position.y = -0.48; H.handR.add(hm); part(hm, cyl, T(0x6b3e22), 0, 0, 0.2, 0.03, 0.5, 0.03).rotation.x = Math.PI / 2; part(hm, cube, T(0x777788), 0, 0, 0.45, 0.25, 0.14, 0.14); part(H.body, cube, T(0x5a3a2a), 0, 0.85, 0.27, 0.5, 0.6, 0.04); }
  if (kind === 'birk' || kind === 'iris') { const st = new THREE.Group(); st.position.y = -0.48; H.handR.add(st); part(st, cyl, T(0x8a5a3a), 0, 0.3, 0.05, 0.035, 1.6, 0.035); if (kind === 'iris') { part(st, sph, new THREE.MeshBasicMaterial({ color: hdr(0xd8b0ff, 2) }), 0, 1.15, 0.05, 0.11, 0.11, 0.11, false); glowSprite(0xb07bff, 0.8, 0.7, st).position.set(0, 1.15, 0.05); } }
  outline(H.root); H.root.traverse(m => { if (m.isMesh && m.material !== outlineMat) m.castShadow = true; });
  return H;
}
function monsterModel(type) {
  const d = MONSTERS[type], main = T(d.color, { emissive: 0xffffff, emissiveIntensity: 0 }), acc = T(d.accent), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const M = { root, body, legs: [], arms: [], wings: [], shape: d.shape, main, eyes: [] };
  if (EXT_SHAPES[d.shape]) EXT_SHAPES[d.shape](type, d, M, main, acc, body);
  else if (d.shape === 'slime') {
    const sm = new THREE.MeshPhongMaterial({ color: d.color, emissive: 0xffffff, emissiveIntensity: 0, transparent: true, opacity: 0.9, shininess: 120, specular: 0xffffff }); M.main = sm;
    M.blob = part(body, sph, sm, 0, 0.55, 0, 0.72, 0.58, 0.72);
    const h = new THREE.Group(); h.position.set(0, 0.62, 0.5); body.add(h); M.eyes = face(h, 0.42, 0.25, { sep: 0.5 });
    part(body, cube, acc, 0, 1.2, 0, 0.32, 0.09, 0.09); part(body, cube, acc, 0, 1.2, 0, 0.09, 0.32, 0.09);
  } else if (d.shape === 'ghost') {
    const gm = new THREE.MeshToonMaterial({ color: d.color, gradientMap: gradTex, transparent: true, opacity: 0.72, emissive: d.color, emissiveIntensity: 0.4 }); M.main = gm;
    part(body, sph, gm, 0, 1.4, 0, 0.58, 0.62, 0.58); const tail = part(body, cone, gm, 0, 0.72, 0, 0.58, 0.95, 0.58); tail.rotation.x = Math.PI;
    const h = new THREE.Group(); h.position.set(0, 1.45, 0.45); body.add(h); M.eyes = face(h, 0.48, 0.15, { pupil: 0x4a1a8a });
    const q = makeLabel('?', { size: 60, color: '#ede9fe' }); q.position.set(0, 2.35, 0); body.add(q);
    glowSprite(0xb07bff, 3, 0.35, body).position.y = 1.3;
  } else if (d.shape === 'goblin') {
    const H = humanoid({ skin: d.color, shirtMat: T(type === 'goblin_king' ? 0x7a1a8a : 0x8a5a2a), pants: 0x4a3a1a, ears: true, angry: true });
    H.root.traverse(o => { if (o.isMesh && o.material === T(d.color)) o.material = main; });
    body.add(H.root); M.legs = H.legs; M.arms = H.arms; M.head = H.head; M.eyes = H.eyes;
    const club = new THREE.Group(); club.position.y = -0.48; H.handR.add(club); part(club, cyl, T(0x8a5a2a), 0, 0, 0.3, 0.06, 0.7, 0.06).rotation.x = Math.PI / 2; part(club, sph, T(0x6a4a2a), 0, 0, 0.72, 0.16, 0.16, 0.22);
    part(H.body, cube, acc, 0, 0.9, 0.29, 0.26, 0.07, 0.04, false);
    if (type === 'goblin_king') { part(H.head, new THREE.CylinderGeometry(0.36, 0.36, 0.22, 12, 1, true), T(0xffd166, { side: THREE.DoubleSide, emissive: 0x664400 }), 0, 0.44, 0); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; part(H.head, cone, T(0xffd166, { emissive: 0x664400 }), Math.cos(a) * 0.36, 0.62, Math.sin(a) * 0.36, 0.06, 0.18, 0.06); } part(H.body, new THREE.PlaneGeometry(0.9, 1.0), T(0xc8203c, { side: THREE.DoubleSide }), 0, 0.75, -0.3).rotation.x = 0.15; }
  } else if (d.shape === 'golem') {
    part(body, sph, main, 0, 1.4, 0, 0.78, 0.82, 0.62); part(body, sph, acc, 0, 1.95, -0.1, 0.58, 0.27, 0.47);
    const h = new THREE.Group(); h.position.set(0, 1.88, 0.42); body.add(h); part(h, sph, main, 0, 0, 0, 0.34, 0.3, 0.3); M.eyes = face(h, 0.32, 0.72, { angry: true, noCheeks: true, pupil: 0x0a3a2a }); M.head = h;
    for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.82, 1.7, 0); body.add(a); part(a, capsule, main, 0, -0.45, 0, 0.19, 0.9, 0.19); part(a, sph, acc, 0, -0.95, 0, 0.27, 0.27, 0.27); M.arms.push(a); const l = new THREE.Group(); l.position.set(s * 0.36, 0.7, 0); body.add(l); part(l, capsule, main, 0, -0.35, 0, 0.21, 0.7, 0.21); M.legs.push(l); }
    for (let k = 0; k < 6; k++) part(body, cone, T(0x2a9a3a), rand(-0.4, 0.4), 2.08, rand(-0.3, 0.2), 0.08, 0.32, 0.08, false);
    if (type === 'forest_troll') { const log = new THREE.Group(); log.position.y = -0.9; M.arms[1].add(log); part(log, cyl, T(0x6a4a2a), 0, 0, 0.6, 0.18, 1.4, 0.18).rotation.x = Math.PI / 2; }
  } else if (d.shape === 'wolf' || d.shape === 'drake') {
    const isD = d.shape === 'drake';
    part(body, sph, main, 0, 0.78, 0, 0.44, 0.42, 0.82);
    const h = new THREE.Group(); h.position.set(0, 1.1, 0.85); body.add(h); M.head = h; part(h, sph, main, 0, 0, 0, 0.36, 0.33, 0.38); part(h, sph, main, 0, -0.08, 0.32, 0.2, 0.16, 0.26); part(h, sph, B(0x111111), 0, -0.02, 0.58, 0.07, 0.06, 0.05, false);
    M.eyes = face(h, 0.32, 0.72, { angry: true, noCheeks: true, sep: 0.42, y: 0.25, pupil: isD ? 0x8a1a00 : 0x2a2a44 });
    if (!isD) for (const s of [-1, 1]) part(h, cone, main, s * 0.2, 0.36, -0.05, 0.09, 0.26, 0.07);
    else for (let k = 0; k < 6; k++) part(body, cone, acc, 0, 1.18, 0.5 - k * 0.24, 0.08, 0.24, 0.08);
    for (const [x, z] of [[-0.25, 0.45], [0.25, 0.45], [-0.25, -0.45], [0.25, -0.45]]) { const l = new THREE.Group(); l.position.set(x, 0.58, z); body.add(l); part(l, capsule, main, 0, -0.26, 0, 0.1, 0.52, 0.1); M.legs.push(l); }
    const tail = part(body, cone, isD ? main : acc, 0, 0.9, -0.95, 0.13, 0.72, 0.13); tail.rotation.x = -1.2; M.tail = tail;
    if (isD) glowSprite(0xff8c2b, 1.2, 0.5, body).position.set(0, 0.8, -1.35);
  } else if (d.shape === 'imp') {
    part(body, sph, main, 0, 0.9, 0, 0.36, 0.42, 0.33);
    const h = new THREE.Group(); h.position.set(0, 1.45, 0); body.add(h); M.head = h; part(h, sph, main, 0, 0, 0, 0.34, 0.31, 0.31); M.eyes = face(h, 0.33, 0.78, { angry: true, pupil: 0x6a0000 }); for (const s of [-1, 1]) part(h, cone, T(0x2a1a1a), s * 0.18, 0.34, 0, 0.06, 0.28, 0.06).rotation.z = -s * 0.4;
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.25, 1.1, -0.2); body.add(w); const wm = part(w, new THREE.CircleGeometry(0.5, 3), T(0x7a1a1a, { side: THREE.DoubleSide }), s * 0.35, 0.1, 0); wm.rotation.y = Math.PI / 2; M.wings.push(w); const l = new THREE.Group(); l.position.set(s * 0.14, 0.55, 0); body.add(l); part(l, capsule, main, 0, -0.22, 0, 0.07, 0.45, 0.07); M.legs.push(l); }
    const fl = glowSprite(0xffb020, 1.1, 0.9, body); fl.position.set(0, 0.5, -0.45); M.flame = fl;
  } else if (d.shape === 'dragon') {
    part(body, sph, main, 0, 1.6, 0, 1.12, 1.02, 1.62); part(body, sph, acc, 0, 1.35, 0.42, 0.82, 0.72, 1.12);
    const neck = part(body, capsule, main, 0, 2.6, 1.3, 0.36, 1.4, 0.36); neck.rotation.x = 0.6;
    const h = new THREE.Group(); h.position.set(0, 3.3, 1.9); body.add(h); M.head = h; part(h, sph, main, 0, 0, 0, 0.58, 0.48, 0.72); part(h, sph, main, 0, -0.14, 0.58, 0.4, 0.3, 0.52); M.eyes = face(h, 0.5, 0.62, { angry: true, noCheeks: true, sep: 0.55, y: 0.3, pupil: 0x8a1a00 });
    for (const s of [-1, 1]) { part(h, cone, T(0xfff0c0), s * 0.32, 0.5, -0.2, 0.09, 0.55, 0.09).rotation.x = -0.6; const w = new THREE.Group(); w.position.set(s * 0.8, 2.3, 0); body.add(w); const wm = part(w, new THREE.CircleGeometry(1.8, 3), T(0x8a1414, { side: THREE.DoubleSide }), s * 1.3, 0.3, -0.2); wm.rotation.y = Math.PI / 2; M.wings.push(w); }
    for (const [x, z] of [[-0.7, 0.8], [0.7, 0.8], [-0.7, -0.8], [0.7, -0.8]]) { const l = new THREE.Group(); l.position.set(x, 1.0, z); body.add(l); part(l, capsule, main, 0, -0.45, 0, 0.26, 0.9, 0.26); M.legs.push(l); }
    for (let k = 0; k < 7; k++) part(body, cone, acc, 0, 2.62 - k * 0.12, 0.8 - k * 0.45, 0.14, 0.42, 0.14);
    const tail = part(body, cone, main, 0, 1.4, -2.3, 0.36, 2.0, 0.36); tail.rotation.x = -1.3; M.tail = tail;
    part(h, new THREE.CylinderGeometry(0.36, 0.36, 0.2, 10, 1, true), T(0xffd166, { side: THREE.DoubleSide, emissive: 0x664400 }), 0, 0.52, -0.1);
  }
  M.scale = d.boss ? ({ dragon: 1.3, golem: 1.7, serpent: 1.7 }[d.shape] || (type === 'tyranno_tal' ? 1.45 : 1.9)) * (type === 'tal_titan' ? 1.2 : 1) : 1; root.scale.setScalar(M.scale);
  if (!M.labelY) M.labelY = d.shape === 'dragon' ? 4.8 : d.shape === 'golem' ? 2.8 : 2.4;
  outline(root, d.shape === 'ghost' || d.shape === 'slime' ? 1.05 : 1.07);
  root.traverse(o => { if (o.isMesh && o.material !== outlineMat) o.castShadow = true; });
  return M;
}
function blink(eyes, t, seed = 0) { const k = ((t + seed) % 3.6) < 0.12 ? 0.12 : 1; eyes.forEach(e => e.scale.y = k); }
function animateBody(M, t, moving, dt) {
  const w = t * 8;
  M.legs.forEach((l, i) => l.rotation.x = Math.sin(w + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.6 * moving);
  if (M.arms) M.arms.forEach((a, i) => { a.rotation.x = Math.sin(w + (i ? 0 : Math.PI)) * 0.5 * moving; });
  const hov = M.hover != null ? M.hover : M.shape === 'imp' ? 0.3 : 0;
  M.body.position.y = Math.abs(Math.sin(w)) * 0.06 * moving * (hov ? 0 : 1) + (hov ? hov + Math.sin(t * 2.5) * 0.15 : 0);
  if (M.hop) M.body.position.y = Math.max(0, Math.sin(t * 5)) * 0.35 * (0.3 + moving);
  if (M.swim) M.body.rotation.y = Math.sin(t * 3) * 0.12;
  if (M.segs) M.segs.forEach((g, k) => g.position.set(Math.sin(t * 4 - k * 0.8) * 0.22 * (0.4 + moving), M.segBase + (M.hover || 0) * 0, 0.25 - k * 0.3));
  if (M.props) M.props.forEach(p => p.rotation.y += dt * 30);
  if (M.orbit) M.orbit.forEach((o, k) => { const a = t * 1.2 + k * 2.1; o.position.set(Math.cos(a) * 0.9, 1.6 + Math.sin(t * 2 + k) * 0.15, Math.sin(a) * 0.9); o.rotation.y = t * 2; });
  if (M.orbitRing) M.orbitRing.rotation.z = t * 0.8;
  if (M.gear) M.gear.rotation.z = t * 2;
  if (M.mill) M.mill.rotation.z = t * 1.5;
  if (M.blinkLight) M.blinkLight.visible = (t % 1) < 0.6;
  M.body.scale.set(1 + Math.sin(t * 2) * 0.015, 1 - Math.sin(t * 2) * 0.02, 1 + Math.sin(t * 2) * 0.015);
  if (M.blob) { const s = Math.sin(t * 6) * 0.08 * (0.5 + moving); M.blob.scale.set(0.72 + s, 0.58 - s, 0.72 + s); M.body.position.y = Math.abs(Math.sin(t * 6)) * 0.25 * moving; }
  if (M.wings) M.wings.forEach((wg, i) => wg.rotation.z = Math.sin(t * (M.shape === 'dragon' || M.slowWings ? 3 : M.fastWings ? 30 : M.shape === 'bird' ? 9 : 14)) * (M.fastWings ? 0.3 : 0.4) * (i % 2 ? 1 : -1));
  if (M.tail) M.tail.rotation.y = Math.sin(t * 3) * 0.3;
  if (M.flame) M.flame.scale.setScalar(1 + Math.random() * 0.3);
  if (M.eyes) blink(M.eyes, t, M.root.id % 5);
  if (M.flashT > 0) { M.flashT -= dt; M.main.emissiveIntensity = Math.max(0, M.flashT / 0.18) * 0.9; }
}

