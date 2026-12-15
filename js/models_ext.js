'use strict';
/* ============================ MONSTER SHAPES FOR ZONES 4–30 ============================
   Each builder fills M (legs, arms, wings, tail, head, eyes, main) for the shared animator.
   Themed details are picked by monster id. */
const halfSph = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const goldMat = () => T(0xffd166, { emissive: 0x664400 });
function crown(head, y, r, col = 0xffd166, n = 6) {
  const m = T(col, { emissive: new THREE.Color(col).multiplyScalar(0.35).getHex(), side: THREE.DoubleSide });
  part(head, new THREE.CylinderGeometry(r, r, r * 0.6, 12, 1, true), m, 0, y, 0);
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; part(head, cone, m, Math.cos(a) * r, y + r * 0.5, Math.sin(a) * r, r * 0.16, r * 0.5, r * 0.16); }
  part(head, new THREE.OctahedronGeometry(r * 0.16), B(hdr(0xff3b6b, 1.6)), 0, y + r * 0.1, r * 1.02, 1, 1, 1, false);
}
function hornPair(h, x, y, z, s, col = 0xfff0d0, curl = 0.5) { for (const k of [-1, 1]) { const c = part(h, cone, T(col), k * x, y, z, s * 0.25, s, s * 0.25); c.rotation.z = -k * curl; } }
function legsQuad(M, body, mat, w, y, l, len, th) { for (const [x, z] of [[-w, l], [w, l], [-w, -l], [w, -l]]) { const g = new THREE.Group(); g.position.set(x, y, z); body.add(g); part(g, capsule, mat, 0, -len / 2, 0, th, len, th); M.legs.push(g); } }
function eyesOn(h, r, opts) { return face(h, r, opts.z ?? 0.75, Object.assign({ angry: true, noCheeks: true }, opts)); }

const EXT_SHAPES = {
  /* ---------- humanoids: mummies, queens, witches, pirates, knights, clowns, vikings ---------- */
  humanoid(type, d, M, main, acc, body) {
    const id = type, skinCol = { mummy: 0xe8dcc0, pharaoh_minus: 0xd8a060, ice_queen: 0xcfeaff, swamp_witch: 0x8ac060, hedeheks: 0xb8a0d8, emperor_infinity: 0xd8c8ff, spejl_dobbelt: 0xc8e8ff, svampegnom: 0xffcfae, viking_draug: 0x9ab0a8, jarl_hammer: 0xffcfae, sir_minus: 0x9aa0b0, sky_knight: 0xffcfae, klovn_goegler: 0xffffff, klovnkongen: 0xffffff, slikkepind_soldat: 0xffcfae, captain_comma: 0xffcfae }[id] || 0xffcfae;
    const robe = ['ice_queen', 'swamp_witch', 'hedeheks', 'emperor_infinity', 'pharaoh_minus'].includes(id);
    const H = humanoid({ skin: skinCol, shirtMat: main, pants: d.accent, boots: 0x3a2a2a, robe, angry: true, hair: { ice_queen: 0xeaf6ff, swamp_witch: 0x2a3a1a, hedeheks: 0x6a3a8a, klovn_goegler: 0xff3b3b, klovnkongen: 0x3bd16f, captain_comma: 0x3a2a1a, jarl_hammer: 0xc0602a, slikkepind_soldat: 0x5a3a1a }[id] });
    body.add(H.root); M.legs = H.legs; M.arms = H.arms; M.head = H.head; M.eyes = H.eyes;
    const hd = H.head, hand = new THREE.Group(); hand.position.y = -0.48; H.handR.add(hand);
    const staff = (col, top) => { part(hand, cyl, T(0x6a4a3a), 0, 0.3, 0.05, 0.035, 1.6, 0.035); const g = part(hand, top || new THREE.OctahedronGeometry(0.16), B(hdr(col, 1.8)), 0, 1.15, 0.05, 1, 1, 1, false); glowSprite(col, 0.8, 0.6, hand).position.set(0, 1.15, 0.05); return g; };
    const sword = (col = 0xdde4f0) => { part(hand, cube, T(col, { emissive: 0x222233 }), 0, 0, 0.5, 0.07, 0.035, 0.8); part(hand, cube, goldMat(), 0, 0, 0.08, 0.3, 0.06, 0.06); };
    if (id === 'mummy') { for (let k = 0; k < 6; k++) part(H.body, new THREE.TorusGeometry(0.34, 0.035, 4, 16), T(0xd8ccb0), 0, 0.6 + k * 0.12, 0, 1, 1, 0.85).rotation.set(Math.PI / 2 + rand(-0.2, 0.2), 0, rand(-0.2, 0.2)); for (let k = 0; k < 3; k++) part(hd, new THREE.TorusGeometry(0.42, 0.04, 4, 16), T(0xd8ccb0), 0, -0.1 + k * 0.15, 0, 1, 1, 0.95).rotation.x = Math.PI / 2 + rand(-0.3, 0.3); }
    else if (id === 'pharaoh_minus') { const n = part(hd, halfSph, T(0x2a5fd0), 0, 0.02, -0.04, 0.48, 0.5, 0.48); for (let k = 0; k < 4; k++) part(hd, new THREE.TorusGeometry(0.47, 0.03, 4, 20, Math.PI), goldMat(), 0, 0.05 + k * 0.08, -0.02, 1, 1, 1).rotation.y = Math.PI / 2; for (const s of [-1, 1]) part(hd, cube, T(0x2a5fd0), s * 0.42, -0.35, -0.05, 0.14, 0.6, 0.28); part(hd, cyl, goldMat(), 0, 0.5, 0.18, 0.06, 0.25, 0.06); staff(0xffd166, new THREE.TorusGeometry(0.15, 0.04, 6, 12)); }
    else if (id === 'ice_queen') { crown(hd, 0.42, 0.3, 0xbfe8ff, 7); staff(0x9fe8ff); part(H.body, new THREE.PlaneGeometry(1.1, 1.3), T(0xbfe8ff, { side: THREE.DoubleSide, transparent: true, opacity: 0.8 }), 0, 0.7, -0.35).rotation.x = 0.15; }
    else if (id === 'swamp_witch' || id === 'hedeheks') { const hc = id === 'hedeheks' ? 0x4a1a6a : 0x1a2a10; part(hd, cyl, T(hc), 0, 0.28, 0, 0.62, 0.05, 0.62); const ht = part(hd, cone, T(hc), 0.05, 0.75, -0.05, 0.36, 0.95, 0.36); ht.rotation.z = -0.25; part(hd, sph, T(0x9acc60), 0, -0.04, 0.44, 0.07, 0.1, 0.07); staff(id === 'hedeheks' ? 0xd08aff : 0xbef264); }
    else if (id === 'captain_comma') { const hat = part(hd, new THREE.CylinderGeometry(0.62, 0.62, 0.14, 3), T(0x1a1a2a), 0, 0.38, 0); hat.rotation.y = Math.PI / 6; part(hd, sph, T(0x1a1a2a), 0, 0.45, 0, 0.4, 0.22, 0.4); part(hd, cube, B(0xffffff), 0, 0.5, 0.36, 0.12, 0.12, 0.02, false); part(hd, cube, T(0x111111), 0.16, 0.06, 0.4, 0.16, 0.14, 0.04, false); sword(); part(hd, cone, T(0x3a2a1a), 0, -0.36, 0.22, 0.26, 0.36, 0.18).rotation.x = Math.PI; }
    else if (id === 'sky_knight' || id === 'sir_minus') { part(hd, halfSph, T(id === 'sir_minus' ? 0x7a8090 : 0xe8eef8, { map: id === 'sir_minus' ? rockTex : null }), 0, 0.02, 0, 0.48, 0.52, 0.48); part(hd, cube, T(0x2a2a3a), 0, 0.02, 0.42, 0.5, 0.08, 0.1, false); part(hd, cone, T(id === 'sir_minus' ? 0x8a2a2a : 0x38bdf8), 0, 0.6, -0.1, 0.07, 0.4, 0.07).rotation.x = -0.6; sword(); const sh = new THREE.Group(); sh.position.set(-0.1, -0.35, 0.12); H.handL.add(sh); part(sh, cyl, T(id === 'sir_minus' ? 0x5a5a6a : 0x2a5fd0), 0, 0, 0, 0.3, 0.06, 0.34).rotation.x = Math.PI / 2; if (id === 'sir_minus') part(sh, cyl, B(0x111111), 0, 0, 0.03, 0.1, 0.06, 0.1).rotation.x = Math.PI / 2; else for (const s of [-1, 1]) { const w = part(H.body, new THREE.CircleGeometry(0.6, 5), T(0xffffff, { side: THREE.DoubleSide }), s * 0.45, 1.1, -0.35); w.rotation.y = s * 0.8; M.wings.push(w); } }
    else if (id === 'viking_draug' || id === 'jarl_hammer') { part(hd, halfSph, T(0x9aa0aa), 0, 0.06, 0, 0.47, 0.46, 0.46); hornPair(hd, 0.42, 0.42, 0, 0.45, 0xfff0d0, 0.9); part(hd, cone, T(id === 'jarl_hammer' ? 0xc0602a : 0x6a7a70), 0, -0.4, 0.22, 0.32, 0.5, 0.2).rotation.x = Math.PI; if (id === 'jarl_hammer') { part(hand, cyl, T(0x6b3e22), 0, 0, 0.25, 0.04, 0.7, 0.04).rotation.x = Math.PI / 2; part(hand, cube, T(0x8a8a9a, { map: rockTex }), 0, 0, 0.62, 0.5, 0.3, 0.3); } else sword(0xa8b0a0); const sh = new THREE.Group(); sh.position.set(-0.1, -0.35, 0.12); H.handL.add(sh); part(sh, cyl, T(0xc8203c), 0, 0, 0, 0.34, 0.06, 0.34).rotation.x = Math.PI / 2; part(sh, cyl, T(0xffd166), 0, 0, 0.04, 0.1, 0.06, 0.1).rotation.x = Math.PI / 2; }
    else if (id === 'klovn_goegler' || id === 'klovnkongen') { part(hd, sph, B(hdr(0xff2a2a, 1.2)), 0, -0.08, 0.42, 0.09, 0.09, 0.09, false); if (id === 'klovnkongen') crown(hd, 0.42, 0.28, 0xffd166); else { const c = part(hd, cone, T(0x3bd16f), 0, 0.62, 0, 0.3, 0.7, 0.3); part(hd, sph, T(0xffd23f), 0, 1.0, 0, 0.09, 0.09, 0.09); } for (let k = 0; k < 3; k++) part(H.body, sph, T(pick([0xffd23f, 0x3bd16f, 0x4fb3ff])), 0, 0.75 + k * 0.17, 0.3, 0.06, 0.06, 0.06, false); part(H.body, new THREE.TorusGeometry(0.3, 0.09, 6, 14), T(0xffffff), 0, 1.25, 0, 1, 1, 1).rotation.x = Math.PI / 2; }
    else if (id === 'svampegnom') { part(hd, halfSph, T(0xdc2626), 0, 0.28, 0, 0.62, 0.48, 0.62); for (let k = 0; k < 5; k++) part(hd, sph, B(0xffffff), Math.cos(k * 1.3) * 0.38, 0.58, Math.sin(k * 1.3) * 0.38, 0.07, 0.04, 0.07, false); part(hd, cone, T(0xeeeeee), 0, -0.38, 0.2, 0.28, 0.4, 0.18).rotation.x = Math.PI; }
    else if (id === 'spejl_dobbelt') { M.main = new THREE.MeshPhongMaterial({ color: d.color, emissive: 0xffffff, emissiveIntensity: 0, shininess: 160, specular: 0xffffff, transparent: true, opacity: 0.85 }); H.root.traverse(o => { if (o.isMesh && o.material === main) o.material = M.main; }); sword(0xe0f2fe); }
    else if (id === 'slikkepind_soldat') { part(hand, cyl, T(0xffffff), 0, 0.3, 0.05, 0.03, 1.4, 0.03); const lp = part(hand, cyl, T(0xff4d8d), 0, 1.05, 0.05, 0.3, 0.06, 0.3); lp.rotation.x = Math.PI / 2; part(hand, new THREE.TorusGeometry(0.18, 0.04, 6, 14), T(0xffffff), 0, 1.05, 0.09); part(hd, cyl, T(0xff4d8d), 0, 0.5, 0, 0.3, 0.42, 0.3); part(hd, cyl, T(0xffffff), 0, 0.5, 0, 0.31, 0.08, 0.31); }
    else if (id === 'emperor_infinity') { crown(hd, 0.42, 0.3, 0xffd166, 8); part(H.body, new THREE.PlaneGeometry(1.2, 1.5), T(0x4c1d95, { side: THREE.DoubleSide }), 0, 0.6, -0.35).rotation.x = 0.15; staff(0xf0abfc, new THREE.TorusKnotGeometry(0.12, 0.04, 40, 6)); for (let k = 0; k < 3; k++) { const s = part(H.body, starGeo(), B(hdr(0xfde047, 1.6)), Math.cos(k * 2.1) * 0.9, 1.6 + k * 0.15, Math.sin(k * 2.1) * 0.9, 0.15, 0.15, 0.15, false); M.orbit = M.orbit || []; M.orbit.push(s); } }
    else sword();
    if (d.boss && !['pharaoh_minus', 'ice_queen', 'klovnkongen', 'emperor_infinity', 'swamp_witch', 'hedeheks', 'captain_comma', 'jarl_hammer', 'sir_minus'].includes(id)) crown(hd, 0.45, 0.3);
    M.labelY = 2.4;
  },
  /* ---------- skeletons ---------- */
  skull(type, d, M, main, acc, body) {
    const bone = main;
    for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.16, 0.6, 0); body.add(l); part(l, cyl, bone, 0, -0.28, 0, 0.05, 0.56, 0.05); part(l, sph, bone, 0, -0.56, 0.06, 0.1, 0.06, 0.16); M.legs.push(l); }
    part(body, cyl, bone, 0, 0.95, 0, 0.05, 0.7, 0.05);
    for (let k = 0; k < 4; k++) part(body, new THREE.TorusGeometry(0.22 - k * 0.02, 0.035, 4, 14), bone, 0, 0.9 + k * 0.11, 0.02, 1, 1, 0.8).rotation.x = Math.PI / 2;
    part(body, new THREE.TorusGeometry(0.22, 0.05, 4, 14), bone, 0, 0.62, 0, 1, 1, 0.8).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.3, 1.28, 0); body.add(a); part(a, cyl, bone, 0, -0.25, 0, 0.04, 0.5, 0.04); part(a, sph, bone, 0, -0.52, 0, 0.07, 0.07, 0.07); M.arms.push(a); if (s > 0) { const w = new THREE.Group(); w.position.y = -0.5; a.add(w); part(w, cube, T(0xb8c0c8, { emissive: 0x222233 }), 0, 0, 0.45, 0.06, 0.03, 0.75); part(w, cube, T(0x6a5a4a), 0, 0, 0.06, 0.24, 0.05, 0.05); } }
    const h = new THREE.Group(); h.position.set(0, 1.62, 0); body.add(h); M.head = h;
    part(h, sph, bone, 0, 0, 0, 0.36, 0.34, 0.34); part(h, cube, bone, 0, -0.26, 0.08, 0.36, 0.16, 0.28);
    for (const s of [-1, 1]) { const e = part(h, sph, B(0x120a18), s * 0.14, 0.02, 0.27, 0.1, 0.12, 0.08, false); e.userData.noOutline = true; const gl = part(h, sph, B(hdr(0x7fd3ff, 2)), s * 0.14, 0.02, 0.33, 0.035, 0.035, 0.02, false); gl.userData.noOutline = true; }
    part(h, halfSph, T(0x6a6a7a, { map: rockTex }), 0, 0.06, 0, 0.4, 0.4, 0.4);
    M.labelY = 2.4;
  },
  /* ---------- quadrupeds: foxes, mice, wolves, tigers, sphinx, raptors, deer ---------- */
  beast(type, d, M, main, acc, body) {
    const id = type, big = ['tyranno_tal', 'rovdyr_oegle'].includes(id), rodent = ['engmus', 'molle_rotte', 'grave_muldvarp'].includes(id), cat = ['tiger_dobbelt', 'maanesfinx'].includes(id), bear = id === 'gummibjoern', ape = id === 'jungleabe';
    if (big) { // upright dinosaur
      part(body, sph, main, 0, 1.3, -0.1, 0.6, 0.7, 0.9); part(body, sph, acc, 0, 1.15, 0.25, 0.42, 0.5, 0.55);
      const h = new THREE.Group(); h.position.set(0, 2.05, 0.7); body.add(h); M.head = h; part(h, sph, main, 0, 0, 0, 0.42, 0.38, 0.55); part(h, cube, B(0xffffff), 0, -0.22, 0.3, 0.5, 0.06, 0.45, false); M.eyes = eyesOn(h, 0.4, { sep: 0.5, y: 0.3, z: 0.6, pupil: 0x8a1a00 });
      for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.38, 0.95, -0.2); body.add(l); part(l, capsule, main, 0, -0.42, 0.05, 0.2, 0.85, 0.22); M.legs.push(l); const a = new THREE.Group(); a.position.set(s * 0.42, 1.45, 0.6); body.add(a); part(a, capsule, main, 0, -0.15, 0.05, 0.07, 0.3, 0.07); M.arms.push(a); }
      const tl = part(body, cone, main, 0, 1.15, -1.25, 0.32, 1.5, 0.32); tl.rotation.x = -1.35; M.tail = tl;
      for (let k = 0; k < 6; k++) part(body, cone, acc, 0, 2.0 - k * 0.05, 0.3 - k * 0.3, 0.07, 0.25, 0.07);
      M.labelY = 3; return;
    }
    if (ape) {
      const H = humanoid({ skin: d.accent, shirtMat: main, pants: d.color, boots: d.color, ears: false }); body.add(H.root); M.legs = H.legs; M.arms = H.arms; M.head = H.head; M.eyes = H.eyes;
      part(H.head, sph, main, 0, 0.05, -0.05, 0.47, 0.46, 0.44); for (const s of [-1, 1]) part(H.head, sph, T(d.accent), s * 0.45, 0, 0, 0.13, 0.15, 0.06);
      part(H.head, sph, T(d.accent), 0, -0.05, 0.25, 0.3, 0.26, 0.22); M.labelY = 2.4; return;
    }
    if (bear) {
      const gm = new THREE.MeshPhongMaterial({ color: d.color, emissive: 0xffffff, emissiveIntensity: 0, transparent: true, opacity: 0.88, shininess: 140, specular: 0xffffff }); M.main = gm;
      part(body, sph, gm, 0, 0.75, 0, 0.55, 0.62, 0.5); const h = new THREE.Group(); h.position.set(0, 1.55, 0); body.add(h); M.head = h; part(h, sph, gm, 0, 0, 0, 0.45, 0.42, 0.42); for (const s of [-1, 1]) part(h, sph, gm, s * 0.34, 0.34, 0, 0.14, 0.14, 0.1);
      part(h, sph, gm, 0, -0.1, 0.36, 0.18, 0.14, 0.12); M.eyes = face(h, 0.42, 0.8, { pupil: 0x3a0a1a });
      for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.5, 1.0, 0.1); body.add(a); part(a, sph, gm, 0, -0.15, 0, 0.17, 0.25, 0.17); M.arms.push(a); const l = new THREE.Group(); l.position.set(s * 0.25, 0.3, 0.1); body.add(l); part(l, sph, gm, 0, -0.1, 0.05, 0.18, 0.2, 0.22); M.legs.push(l); }
      M.labelY = 2.3; return;
    }
    const L = rodent ? 0.75 : 1, bh = rodent ? 0.55 : 0.78;
    part(body, sph, main, 0, bh, 0, 0.44 * L + (cat ? 0.05 : 0), 0.42 * L, 0.82 * L);
    if (cat || id === 'nordlyshjort') part(body, sph, acc, 0, bh - 0.12, 0.15, 0.36 * L, 0.3 * L, 0.6 * L);
    const h = new THREE.Group(); h.position.set(0, bh + 0.32 * L, 0.85 * L); body.add(h); M.head = h;
    part(h, sph, main, 0, 0, 0, 0.36, 0.33, 0.38);
    part(h, sph, cat ? acc : main, 0, -0.08, 0.3, rodent ? 0.16 : 0.2, 0.15, rodent ? 0.3 : 0.25);
    part(h, sph, B(rodent ? 0xff8aa0 : 0x111111), 0, -0.04, rodent ? 0.6 : 0.55, 0.06, 0.05, 0.05, false);
    M.eyes = eyesOn(h, 0.32, { sep: 0.42, y: 0.25, z: 0.72, pupil: id === 'nul_fenris' ? 0xff2a5a : 0x2a2a44 });
    if (rodent) { for (const s of [-1, 1]) part(h, sph, T(d.accent), s * 0.3, 0.32, -0.05, 0.17, 0.17, 0.05); if (id === 'grave_muldvarp') { part(h, sph, T(0xff9ab0), 0, -0.06, 0.6, 0.1, 0.08, 0.06); for (const s of [-1, 1]) part(body, cube, T(0xffe0c0), s * 0.3, 0.3, 0.6, 0.22, 0.05, 0.18); part(h, cyl, T(0xffd23f), 0, 0.36, 0, 0.3, 0.12, 0.3); part(h, sph, B(hdr(0xfff3a0, 2)), 0, 0.38, 0.3, 0.07, 0.07, 0.04, false); } }
    else if (cat) { for (const s of [-1, 1]) part(h, cone, main, s * 0.22, 0.32, -0.02, 0.1, 0.2, 0.07); for (let k = 0; k < 5; k++) part(body, cube, B(0x1a1a1a), 0, bh + 0.38, 0.5 - k * 0.28, 0.5, 0.04, 0.06, false); if (id === 'maanesfinx') { const n = part(h, halfSph, T(0x2a5fd0), 0, 0.02, -0.04, 0.42, 0.44, 0.42); for (const s of [-1, 1]) part(h, cube, T(0x2a5fd0), s * 0.36, -0.3, -0.05, 0.12, 0.5, 0.24); for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.35, bh + 0.3, 0); body.add(w); const wm = part(w, new THREE.CircleGeometry(0.9, 5), T(0xfde68a, { side: THREE.DoubleSide }), s * 0.6, 0.2, -0.1); wm.rotation.y = Math.PI / 2; M.wings.push(w); } } }
    else if (id === 'nordlyshjort') { for (const s of [-1, 1]) { const ant = new THREE.Group(); ant.position.set(s * 0.15, 0.3, -0.05); h.add(ant); const am = B(hdr(0x7fffd0, 1.6)); part(ant, cyl, am, 0, 0.3, 0, 0.03, 0.6, 0.03, false).rotation.z = -s * 0.4; for (let k = 0; k < 3; k++) part(ant, cyl, am, s * (0.1 + k * 0.06), 0.25 + k * 0.15, 0, 0.025, 0.25, 0.025, false).rotation.z = -s * 1.1; } glowSprite(0x7fffd0, 2.2, 0.4, h).position.y = 0.6; }
    else { for (const s of [-1, 1]) part(h, cone, main, s * 0.2, 0.36, -0.05, 0.09, 0.28, 0.07); if (id === 'ice_wolf' || id === 'taage_ulv' || id === 'nul_fenris') for (let k = 0; k < 5; k++) part(body, cone, acc, rand(-0.15, 0.15), bh + 0.4, 0.5 - k * 0.2, 0.08, 0.3, 0.08, false).rotation.x = -0.6; }
    const legLen = rodent ? 0.32 : 0.52; legsQuad(M, body, main, 0.25 * L, bh - 0.2, 0.45 * L, legLen, 0.1);
    const tail = part(body, cone, rodent ? T(0xff9ab0) : acc, 0, bh + 0.12, -0.95 * L, rodent ? 0.05 : 0.14, rodent ? 1 : 0.75, rodent ? 0.05 : 0.14); tail.rotation.x = -1.2; M.tail = tail;
    if (id === 'nat_raev' || id === 'hederaev' || id === 'polar_raev') { tail.scale.set(0.24, 0.9, 0.24); part(tail, sph, T(0xffffff), 0, 0.5, 0, 0.6, 0.25, 0.6); }
    if (id === 'nul_fenris') { M.main.transparent = true; M.main.opacity = 0.85; glowSprite(0x6a2aff, 2.4, 0.45, body).position.y = bh; }
    if (d.boss && !['maanesfinx'].includes(id)) crown(h, 0.38, 0.22);
    M.labelY = rodent ? 1.7 : 2.2;
  },
  /* ---------- insects & crabs: scorpion, crab, bees, dragonfly, butterfly ---------- */
  insect(type, d, M, main, acc, body) {
    const id = type;
    if (id === 'scorpion' || id === 'giant_crab') {
      const crab = id === 'giant_crab';
      part(body, sph, main, 0, 0.55, 0, 0.6, 0.32, crab ? 0.5 : 0.7);
      const h = new THREE.Group(); h.position.set(0, 0.72, crab ? 0.4 : 0.65); body.add(h); M.head = h;
      if (crab) { for (const s of [-1, 1]) { const st = part(h, cyl, main, s * 0.15, 0.15, 0, 0.03, 0.3, 0.03); const e = new THREE.Group(); e.position.set(s * 0.15, 0.32, 0); h.add(e); part(e, sph, eyeW, 0, 0, 0, 0.1, 0.1, 0.1, false); part(e, sph, eyeP, 0, 0, 0.07, 0.06, 0.06, 0.04, false); M.eyes.push(e); } }
      else M.eyes = eyesOn(h, 0.26, { sep: 0.4, y: 0.1, z: 0.8, pupil: 0x6a1a00 });
      for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.5, 0.6, crab ? 0.35 : 0.7); body.add(a); part(a, capsule, main, s * 0.15, 0, 0.2, 0.08, 0.45, 0.08).rotation.x = Math.PI / 2; const cl = new THREE.Group(); cl.position.set(s * 0.15, 0, 0.5); a.add(cl); part(cl, sph, acc, 0, 0, 0.12, 0.17, 0.12, 0.25); const pin = part(cl, cone, acc, s * 0.06, 0, 0.35, 0.06, 0.25, 0.06); pin.rotation.x = Math.PI / 2; M.arms.push(a); }
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.5, 0.5, 0.3 - k * 0.3); body.add(l); const lm = part(l, cyl, main, s * 0.2, -0.15, 0, 0.035, 0.5, 0.035); lm.rotation.z = s * 0.9; M.legs.push(l); }
      if (!crab) { const tail = new THREE.Group(); tail.position.set(0, 0.6, -0.6); body.add(tail); let p = tail; for (let k = 0; k < 4; k++) { const seg = new THREE.Group(); seg.position.set(0, k ? 0.25 : 0, k ? -0.05 : 0); seg.rotation.x = -0.55; p.add(seg); part(seg, sph, main, 0, 0.12, 0, 0.15 - k * 0.015, 0.17, 0.15 - k * 0.015); p = seg; } const st = part(p, cone, acc, 0, 0.35, 0.05, 0.08, 0.28, 0.08); st.rotation.x = 0.6; M.tail = tail; }
      M.labelY = 1.8; M.flatGround = true; return;
    }
    // flying insects: bees, dragonfly, butterfly
    const bee = id === 'humlebi' || id === 'dronning_bi', fly = id === 'kaempe_guldsmed', butter = id === 'regnbue_sommerfugl';
    const ab = part(body, sph, main, 0, 1.25, -0.25, bee ? 0.45 : 0.2, bee ? 0.42 : 0.2, bee ? 0.55 : fly ? 1.1 : 0.55);
    if (bee) for (let k = 0; k < 3; k++) part(body, new THREE.TorusGeometry(0.42, 0.06, 6, 18), B(0x1a1a1a), 0, 1.25, -0.4 + k * 0.22, 1 - Math.abs(k - 1) * 0.12, 1 - Math.abs(k - 1) * 0.12, 1, false);
    if (bee) part(body, cone, B(0x1a1a1a), 0, 1.25, -0.85, 0.06, 0.25, 0.06).rotation.x = -Math.PI / 2;
    part(body, sph, acc, 0, 1.3, 0.3, 0.27, 0.27, 0.27);
    const h = new THREE.Group(); h.position.set(0, 1.42, 0.62); body.add(h); M.head = h; part(h, sph, main, 0, 0, 0, 0.3, 0.28, 0.28);
    M.eyes = face(h, 0.28, 0.75, { sep: 0.45, pupil: 0x1a1030, noCheeks: !bee });
    for (const s of [-1, 1]) { part(h, cyl, B(0x1a1a1a), s * 0.1, 0.32, 0, 0.015, 0.35, 0.015, false).rotation.z = -s * 0.3; part(h, sph, B(0x1a1a1a), s * 0.2, 0.5, 0, 0.04, 0.04, 0.04, false); }
    const wcol = butter ? null : 0xe0f8ff, wm = butter ? T(0xffffff, { side: THREE.DoubleSide, map: rainbowTex(), transparent: true, opacity: 0.95 }) : new THREE.MeshBasicMaterial({ color: wcol, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const pairs = fly ? 2 : 1;
    for (let p = 0; p < pairs; p++) for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.15, 1.5, 0.2 - p * 0.35); body.add(w); const sz = butter ? 0.85 : fly ? 0.9 : 0.55; const wg = part(w, new THREE.CircleGeometry(sz, 16), wm, s * sz * 0.9, 0.1, 0, 1, butter ? 1 : 0.45, 1, false); wg.rotation.x = -Math.PI / 2; wg.userData.noOutline = true; M.wings.push(w); }
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.15, 1.1, 0.35 - k * 0.12); body.add(l); part(l, cyl, B(0x1a1a1a), s * 0.1, -0.12, 0, 0.02, 0.3, 0.02, false).rotation.z = s * 0.5; M.legs.push(l); }
    if (id === 'dronning_bi') crown(h, 0.3, 0.2);
    M.hover = 0.5; M.fastWings = true; M.labelY = 2.4;
  },
  /* ---------- birds & bats & pegasus & phoenix & griffin ---------- */
  bird(type, d, M, main, acc, body) {
    const id = type, bat = id === 'cave_bat', peg = id === 'sky_pegasus' || id === 'storm_griffin', fire = id === 'askefeniks' || id === 'prisme_feniks', drone = id === 'dron_fugl', swan = id === 'is_svane';
    if (drone) {
      part(body, sph, main, 0, 1.3, 0, 0.45, 0.25, 0.45); part(body, cube, acc, 0, 1.3, 0, 1.6, 0.06, 0.1); part(body, cube, acc, 0, 1.3, 0, 0.1, 0.06, 1.6);
      for (const [x, z] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) { const w = new THREE.Group(); w.position.set(x, 1.4, z); body.add(w); part(w, cube, T(0x222222), 0, 0, 0, 0.6, 0.02, 0.08, false); part(w, cube, T(0x222222), 0, 0, 0, 0.08, 0.02, 0.6, false); M.props = M.props || []; M.props.push(w); }
      const h = new THREE.Group(); h.position.set(0, 1.3, 0.38); body.add(h); M.head = h; const e = part(h, sph, B(hdr(0xff3b3b, 2.2)), 0, 0, 0.05, 0.12, 0.12, 0.06, false); e.userData.noOutline = true;
      M.hover = 0.6; M.labelY = 2.3; return;
    }
    if (peg) { // horse/lion body with wings
      part(body, sph, main, 0, 1.0, 0, 0.42, 0.42, 0.8); const h = new THREE.Group(); h.position.set(0, 1.55, 0.75); body.add(h); M.head = h;
      if (id === 'storm_griffin') { part(h, sph, acc, 0, 0, 0, 0.36, 0.36, 0.36); part(h, cone, T(0xffb02e), 0, -0.05, 0.42, 0.1, 0.32, 0.1).rotation.x = Math.PI / 2; for (let k = 0; k < 5; k++) part(h, cone, acc, 0, 0.3, -0.1 - k * 0.08, 0.06, 0.3, 0.06).rotation.x = -0.9; }
      else { part(h, sph, main, 0, 0, 0, 0.3, 0.32, 0.36); part(h, sph, main, 0, -0.1, 0.28, 0.2, 0.18, 0.26); for (const s of [-1, 1]) part(h, cone, main, s * 0.13, 0.32, -0.05, 0.07, 0.2, 0.06); for (let k = 0; k < 5; k++) part(h, sph, T(pick([0xff7ac8, 0x7fd3ff, 0xfde047])), 0, 0.2 - k * 0.12, -0.25 - k * 0.04, 0.08, 0.12, 0.1); }
      M.eyes = eyesOn(h, 0.3, { sep: 0.48, y: 0.2, z: 0.72 });
      legsQuad(M, body, main, 0.22, 0.75, 0.45, 0.6, 0.09);
      for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.35, 1.3, 0.1); body.add(w); const wm = part(w, new THREE.CircleGeometry(1.1, 6), T(id === 'storm_griffin' ? acc.color.getHex() : 0xffffff, { side: THREE.DoubleSide }), s * 0.9, 0.25, 0); wm.rotation.y = Math.PI / 2; wm.rotation.x = -0.3; M.wings.push(w); }
      const tail = part(body, cone, acc, 0, 1.1, -0.85, 0.12, 0.7, 0.12); tail.rotation.x = -1.1; M.tail = tail;
      if (d.boss) crown(h, 0.36, 0.2);
      M.labelY = 2.6; M.slowWings = true; return;
    }
    const bodyY = bat ? 1.6 : 1.05;
    part(body, sph, main, 0, bodyY, 0, 0.42, swan ? 0.4 : 0.45, swan ? 0.6 : 0.5);
    part(body, sph, acc, 0, bodyY - 0.08, 0.2, 0.3, 0.32, 0.3);
    const h = new THREE.Group(); h.position.set(0, bodyY + (swan ? 0.85 : 0.45), swan ? 0.45 : 0.3); body.add(h); M.head = h;
    if (swan) { const n = part(body, cyl, main, 0, bodyY + 0.45, 0.4, 0.08, 0.8, 0.08); n.rotation.x = -0.2; }
    part(h, sph, main, 0, 0, 0, 0.3, 0.3, 0.3);
    if (bat) { for (const s of [-1, 1]) part(h, cone, main, s * 0.18, 0.3, 0, 0.1, 0.3, 0.06); for (const s of [-1, 1]) part(h, cone, B(0xffffff), s * 0.06, -0.15, 0.25, 0.025, 0.08, 0.025, false).rotation.x = Math.PI; }
    else { const bk = part(h, cone, T(id === 'maage_pirat' ? 0xffb02e : fire ? 0xffd23f : 0xff9a2a), 0, -0.04, 0.35, 0.09, 0.3, 0.09); bk.rotation.x = Math.PI / 2; }
    M.eyes = eyesOn(h, 0.28, { sep: 0.48, y: 0.15, z: 0.75, angry: !swan, pupil: fire ? 0x8a1a00 : 0x1a1030 });
    if (id === 'maage_pirat') { part(h, cube, T(0x111111), 0.12, 0.05, 0.27, 0.14, 0.12, 0.03, false); const hat = part(h, new THREE.CylinderGeometry(0.4, 0.4, 0.1, 3), T(0x1a1a2a), 0, 0.3, 0); hat.rotation.y = Math.PI / 6; }
    if (id === 'thunder_bird') for (let k = 0; k < 4; k++) part(h, cone, B(hdr(0xfde047, 1.5)), 0, 0.3, -0.05 - k * 0.08, 0.05, 0.3, 0.05, false).rotation.x = -0.8;
    if (fire) { for (let k = 0; k < 4; k++) part(h, cone, B(hdr(id === 'prisme_feniks' ? pick([0xff7ac8, 0x7fd3ff, 0xfde047, 0x7dffb0]) : 0xffa020, 1.6)), (k - 1.5) * 0.08, 0.32, -0.05, 0.05, 0.35, 0.05, false).rotation.x = -0.6; glowSprite(id === 'prisme_feniks' ? 0xff9af0 : 0xff7a20, 3.2, 0.5, body).position.y = bodyY; M.flame = glowSprite(0xffb020, 1.4, 0.7, body); M.flame.position.set(0, bodyY - 0.3, -0.5); }
    const wingMat = bat ? T(acc.color.getHex(), { side: THREE.DoubleSide }) : fire ? new THREE.MeshBasicMaterial({ color: hdr(id === 'prisme_feniks' ? 0xff9af0 : 0xff8a2a, 1.3), side: THREE.DoubleSide }) : T(id === 'prisme_feniks' ? 0xffffff : main.color.getHex(), { side: THREE.DoubleSide, map: id === 'prisme_feniks' ? rainbowTex() : null });
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.35, bodyY + 0.1, 0); body.add(w); const wm = part(w, new THREE.CircleGeometry(bat ? 0.85 : 0.95, bat ? 4 : 7), wingMat, s * 0.75, 0.05, 0); wm.rotation.y = Math.PI / 2; wm.rotation.x = -0.35; M.wings.push(w); }
    const tail = part(body, cone, acc, 0, bodyY, -0.55, 0.2, 0.5, 0.08); tail.rotation.x = -1.6; M.tail = tail;
    if (!bat) for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.15, bodyY - 0.4, 0); body.add(l); part(l, cyl, T(0xffa020), 0, -0.2, 0, 0.03, 0.4, 0.03); M.legs.push(l); }
    if (d.boss && !fire) crown(h, 0.3, 0.2);
    M.hover = bat || fire ? 0.6 : 0; M.labelY = bat ? 2.8 : 2.4;
  },
  /* ---------- fish ---------- */
  fish(type, d, M, main, acc, body) {
    const lantern = type === 'lanterne_fisk';
    part(body, sph, main, 0, 1.2, 0, 0.42, 0.5, 0.75); part(body, sph, acc, 0, 1.05, 0.05, 0.3, 0.32, 0.6);
    const h = new THREE.Group(); h.position.set(0, 1.25, 0.55); body.add(h); M.head = h; M.eyes = eyesOn(h, 0.3, { sep: 0.85, y: 0.25, z: 0.6, angry: lantern });
    const mouth = part(h, new THREE.TorusGeometry(0.1, 0.03, 6, 12), B(0x2a1a1a), 0, -0.12, 0.22, 1, 1, 1, false); mouth.userData.noOutline = true;
    if (lantern) { for (let k = 0; k < 4; k++) part(h, cone, B(0xffffff), (k - 1.5) * 0.08, -0.2, 0.2, 0.025, 0.12, 0.025, false).rotation.x = Math.PI; const st = part(body, cyl, main, 0, 1.85, 0.5, 0.02, 0.6, 0.02); st.rotation.x = 0.6; part(body, sph, B(hdr(0xfff3a0, 2.4)), 0, 2.05, 0.85, 0.1, 0.1, 0.1, false); glowSprite(0xfff3a0, 1.8, 0.8, body).position.set(0, 2.05, 0.85); }
    const tail = new THREE.Group(); tail.position.set(0, 1.2, -0.7); body.add(tail); const tf = part(tail, new THREE.CircleGeometry(0.45, 3), T(d.accent, { side: THREE.DoubleSide }), 0, 0, -0.3); tf.rotation.y = Math.PI / 2; tf.rotation.z = Math.PI; M.tail = tail;
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.35, 1.1, 0.1); body.add(w); const f = part(w, new THREE.CircleGeometry(0.25, 3), T(d.accent, { side: THREE.DoubleSide }), s * 0.15, 0, 0); f.rotation.y = Math.PI / 2; M.wings.push(w); }
    part(body, cone, acc, 0, 1.75, 0, 0.06, 0.4, 0.35);
    for (let k = 0; k < 4; k++) part(body, sph, T(0xfde68a), rand(-0.3, 0.3), 1.3 + rand(-0.2, 0.2), rand(-0.3, 0.3), 0.06, 0.06, 0.02, false);
    M.hover = 0.6; M.swim = true; M.labelY = 2.6;
  },
  /* ---------- snakes, salamanders, sea serpent, licorice dragon ---------- */
  serpent(type, d, M, main, acc, body) {
    const id = type, sal = id === 'gloed_salamander', licorice = id === 'lakridsdrage', sea = id === 'havslange';
    const n = sal ? 4 : 9, segs = [];
    for (let k = 0; k < n; k++) { const g = new THREE.Group(); body.add(g); const r = (sal ? 0.35 : 0.32) * (1 - k / n * 0.55) * (d.boss ? 1.1 : 1); part(g, sph, k % 2 && (licorice || sea) ? acc : main, 0, 0, 0, r, r, r * 1.2); segs.push(g); }
    M.segs = segs; M.segBase = sal ? 0.4 : 0.35;
    const h = new THREE.Group(); h.position.set(0, sal ? 0.5 : 0.75, sal ? 0.55 : 0.4); body.add(h); M.head = h;
    part(h, sph, main, 0, 0, 0, 0.36, 0.3, 0.42); M.eyes = eyesOn(h, 0.32, { sep: 0.5, y: 0.35, z: 0.6, pupil: sal ? 0xff4a00 : 0x2a6a00 });
    if (!sal) { const tg = part(h, cone, B(0xff3b6b), 0, -0.1, 0.48, 0.03, 0.25, 0.01, false); tg.rotation.x = Math.PI / 2; }
    if (sal) { legsQuad(M, body, main, 0.3, 0.35, 0.3, 0.3, 0.07); for (let k = 0; k < 5; k++) part(body, sph, B(hdr(0xffa020, 1.6)), 0, 0.6, 0.35 - k * 0.3, 0.07, 0.07, 0.07, false); glowSprite(0xff7a20, 2, 0.4, body).position.y = 0.6; }
    if (licorice || sea) { hornPair(h, 0.2, 0.35, -0.1, 0.35, licorice ? 0xff4d8d : 0x7fd3ff, 0.4); for (let k = 0; k < 6; k++) part(body, cone, acc, 0, 0.75, -k * 0.35, 0.06, 0.25, 0.06); }
    if (sea) { for (const s of [-1, 1]) { const f = part(h, new THREE.CircleGeometry(0.3, 3), T(d.accent, { side: THREE.DoubleSide }), s * 0.35, 0.1, -0.1); f.rotation.y = Math.PI / 2; } }
    if (d.boss) crown(h, 0.3, 0.22);
    M.hover = sea ? 0.8 : 0; M.labelY = sea ? 2.4 : 1.8; M.flatGround = true;
  },
  /* ---------- blobs: toad, squid, snail, mushroom, balloon, jellyfish ---------- */
  blob(type, d, M, main, acc, body) {
    const id = type;
    if (id === 'giant_toad') {
      part(body, sph, main, 0, 0.6, 0, 0.75, 0.55, 0.7); part(body, sph, acc, 0, 0.5, 0.25, 0.55, 0.4, 0.5);
      const h = new THREE.Group(); h.position.set(0, 0.95, 0.35); body.add(h); M.head = h; M.eyes = face(h, 0.36, 0.2, { sep: 0.85, y: 0.55, pupil: 0x3a2a00 });
      for (let k = 0; k < 7; k++) part(body, sph, T(d.accent), rand(-0.5, 0.5), 0.95 + rand(-0.1, 0.1), rand(-0.5, 0.1), 0.08, 0.05, 0.08, false);
      for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.6, 0.35, -0.2); body.add(l); part(l, sph, main, 0, -0.15, 0.15, 0.22, 0.18, 0.4); M.legs.push(l); }
      M.hop = true; M.labelY = 1.8; return;
    }
    if (id === 'pirate_squid' || id === 'dybhavs_vandmand') {
      const jelly = id === 'dybhavs_vandmand', jm = jelly ? new THREE.MeshPhongMaterial({ color: d.color, emissive: d.color, emissiveIntensity: 0.6, transparent: true, opacity: 0.75, shininess: 120 }) : main;
      if (jelly) M.main = jm;
      part(body, jelly ? halfSph : sph, jm, 0, 1.3, 0, 0.6, jelly ? 0.55 : 0.75, 0.6);
      const h = new THREE.Group(); h.position.set(0, 1.25, 0.45); body.add(h); M.head = h; M.eyes = face(h, 0.4, 0.3, { sep: 0.5, angry: !jelly, pupil: 0x1a1030 });
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, t = new THREE.Group(); t.position.set(Math.cos(a) * 0.35, 1.0, Math.sin(a) * 0.35); body.add(t); part(t, cone, jelly ? new THREE.MeshBasicMaterial({ color: hdr(d.accent, 1.4), transparent: true, opacity: 0.7 }) : main, 0, -0.4, 0, jelly ? 0.04 : 0.1, 0.8, jelly ? 0.04 : 0.1).rotation.x = Math.PI; M.legs.push(t); }
      if (!jelly) { const hat = part(body, new THREE.CylinderGeometry(0.55, 0.55, 0.12, 3), T(0x1a1a2a), 0, 2.0, 0); hat.rotation.y = Math.PI / 6; part(body, sph, T(0x1a1a2a), 0, 2.08, 0, 0.35, 0.2, 0.35); }
      else glowSprite(d.color, 2.6, 0.5, body).position.y = 1.3;
      M.hover = 0.6; M.labelY = 2.6; return;
    }
    if (id === 'sporesnegl') {
      part(body, sph, main, 0, 0.3, 0.2, 0.35, 0.3, 0.8);
      const sh = new THREE.Group(); sh.position.set(0, 0.75, -0.1); body.add(sh); const shm = part(sh, new THREE.TorusGeometry(0.35, 0.22, 10, 18), acc, 0, 0, 0); shm.rotation.y = Math.PI / 2; part(sh, sph, acc, 0, 0, 0, 0.2, 0.2, 0.2);
      for (let k = 0; k < 5; k++) part(sh, sph, B(hdr(0xf0abfc, 1.4)), 0.25, rand(-0.3, 0.3), rand(-0.3, 0.3), 0.05, 0.05, 0.05, false);
      const h = new THREE.Group(); h.position.set(0, 0.55, 0.75); body.add(h); M.head = h; part(h, sph, main, 0, 0, 0, 0.25, 0.25, 0.25);
      for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.12, 0.45, 0.05); h.add(e); part(h, cyl, main, s * 0.12, 0.22, 0, 0.03, 0.45, 0.03); part(e, sph, eyeW, 0, 0, 0, 0.09, 0.09, 0.09, false); part(e, sph, eyeP, 0, 0, 0.06, 0.05, 0.05, 0.04, false); M.eyes.push(e); }
      M.labelY = 1.7; M.slide = true; return;
    }
    if (id === 'sporax') {
      part(body, cyl, T(0xfff0e0), 0, 0.8, 0, 0.55, 1.6, 0.55); const cap = part(body, halfSph, main, 0, 1.55, 0, 1.3, 0.9, 1.3);
      for (let k = 0; k < 10; k++) { const a = k * 2.4, r2 = 0.5 + (k % 3) * 0.3; part(body, sph, B(0xffffff), Math.cos(a) * r2, 1.55 + Math.sqrt(Math.max(0, 1 - (r2 / 1.3) ** 2)) * 0.88, Math.sin(a) * r2, 0.15, 0.06, 0.15, false); }
      const h = new THREE.Group(); h.position.set(0, 1.0, 0.5); body.add(h); M.head = h; M.eyes = face(h, 0.4, 0.15, { angry: true, sep: 0.5 });
      for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.55, 1.0, 0); body.add(a); part(a, capsule, T(0xfff0e0), 0, -0.3, 0, 0.12, 0.6, 0.12); M.arms.push(a); }
      glowSprite(0xf0abfc, 4, 0.35, body).position.y = 1.8; M.labelY = 3; return;
    }
    if (id === 'ballon_spog') {
      part(body, sph, main, 0, 1.6, 0, 0.6, 0.72, 0.6); part(body, cone, main, 0, 0.85, 0, 0.12, 0.15, 0.12);
      part(body, cyl, B(0xffffff), 0, 0.45, 0, 0.01, 0.8, 0.01, false);
      const h = new THREE.Group(); h.position.set(0, 1.6, 0.5); body.add(h); M.head = h; M.eyes = face(h, 0.45, 0.2, { sep: 0.45, angry: true });
      part(body, sph, T(0xffffff, { transparent: true, opacity: 0.5 }), -0.22, 1.95, 0.35, 0.12, 0.18, 0.06, false);
      M.hover = 0.5; M.labelY = 2.8; return;
    }
    // fallback: slime-like
    const sm = new THREE.MeshPhongMaterial({ color: d.color, emissive: 0xffffff, emissiveIntensity: 0, transparent: true, opacity: 0.9, shininess: 120, specular: 0xffffff }); M.main = sm;
    M.blob = part(body, sph, sm, 0, 0.55, 0, 0.72, 0.58, 0.72); const h = new THREE.Group(); h.position.set(0, 0.62, 0.5); body.add(h); M.eyes = face(h, 0.42, 0.25, { sep: 0.5 }); M.labelY = 1.8;
  },
  /* ---------- ghosts / spirits ---------- */
  ghost(type, d, M, main, acc, body) {
    const id = type, armor = id === 'rustning_spog', shadow = id === 'tal_skygge', mirror = id === 'spejldronning';
    const gm = new THREE.MeshToonMaterial({ color: d.color, gradientMap: gradTex, transparent: true, opacity: shadow ? 0.85 : 0.72, emissive: d.color, emissiveIntensity: shadow ? 0.1 : 0.4 }); M.main = gm;
    if (armor) { part(body, sph, T(0x8a94a8, { map: rockTex }), 0, 1.3, 0, 0.5, 0.55, 0.42); part(body, halfSph, T(0x8a94a8), 0, 1.75, 0, 0.42, 0.5, 0.42); part(body, cube, B(hdr(0x7fd3ff, 2)), 0, 1.85, 0.36, 0.4, 0.06, 0.1, false); const tl = part(body, cone, gm, 0, 0.6, 0, 0.45, 0.8, 0.45); tl.rotation.x = Math.PI; glowSprite(0x7fd3ff, 2.4, 0.35, body).position.y = 1.4; M.labelY = 2.6; M.hover = 0.3; return; }
    part(body, sph, gm, 0, 1.4, 0, 0.58, 0.62, 0.58); const tail = part(body, cone, gm, 0, 0.72, 0, 0.58, 0.95, 0.58); tail.rotation.x = Math.PI;
    const h = new THREE.Group(); h.position.set(0, 1.45, 0.45); body.add(h); M.eyes = face(h, 0.48, 0.15, { pupil: shadow ? 0xfacc15 : 0x4a1a8a, angry: !['fejl_spog', 'lys_aand'].includes(id) });
    for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.55, 1.3, 0); body.add(a); part(a, sph, gm, 0, -0.2, 0.1, 0.15, 0.32, 0.15); M.arms.push(a); }
    if (id === 'fejl_spog') { const q = makeLabel('?', { size: 60, color: '#ede9fe' }); q.position.set(0, 2.35, 0); body.add(q); }
    if (id === 'star_ghost') for (let k = 0; k < 4; k++) part(body, starGeo(), B(hdr(0xfde047, 1.5)), Math.cos(k * 1.6) * 0.75, 1.8 + Math.sin(k) * 0.3, Math.sin(k * 1.6) * 0.5, 0.12, 0.12, 0.12, false);
    if (id === 'sand_spog') part(body, halfSph, T(0x2a5fd0), 0, 1.75, 0, 0.5, 0.35, 0.5);
    if (id === 'sky_spog' || id === 'taagealf') for (let k = 0; k < 5; k++) part(body, sph, T(0xffffff, { transparent: true, opacity: 0.6 }), rand(-0.6, 0.6), rand(0.4, 1), rand(-0.4, 0.4), 0.3, 0.2, 0.3, false);
    if (id === 'taagealf') for (const s of [-1, 1]) part(h, cone, gm, s * 0.48, 0.25, -0.2, 0.07, 0.35, 0.07).rotation.z = -s * 1.2;
    if (mirror) { crown(h, 0.5, 0.3, 0xe0f2fe, 7); const mr = part(body, new THREE.CircleGeometry(0.4, 24), new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 200, specular: 0xffffff, emissive: 0x6a8aaa }), 0.8, 1.4, 0.2); }
    if (d.boss && !mirror) crown(h, 0.5, 0.3);
    glowSprite(d.color, 3, 0.35, body).position.y = 1.3;
    M.hover = 0.3; M.labelY = 2.6;
  },
  /* ---------- golems: yetis, mud, stone, crystal, robots, coal, ore, the Titan ---------- */
  golem(type, d, M, main, acc, body) {
    const id = type, robot = id === 'skrue_robot' || id === 'algoritme_x', yeti = id === 'frost_yeti', crystal = id === 'crystal_colossus' || id === 'tinde_golem' || id === 'tal_titan' || id === 'galaxy_golem';
    if (robot) {
      part(body, cube, main, 0, 1.3, 0, 1.0, 0.9, 0.7); part(body, cube, acc, 0, 1.3, 0.36, 0.6, 0.5, 0.04);
      for (let k = 0; k < 3; k++) part(body, sph, B(hdr(pick([0xff3b3b, 0x3bd16f, 0xffd23f]), 1.8)), -0.2 + k * 0.2, 1.4, 0.39, 0.05, 0.05, 0.03, false);
      const h = new THREE.Group(); h.position.set(0, 2.05, 0); body.add(h); M.head = h; part(h, cube, main, 0, 0, 0, 0.6, 0.45, 0.5);
      for (const s of [-1, 1]) { const e = part(h, cyl, B(hdr(0x38bdf8, 2.2)), s * 0.15, 0.02, 0.26, 0.09, 0.04, 0.09, false); e.rotation.x = Math.PI / 2; e.userData.noOutline = true; M.eyes.push(e); }
      part(h, cyl, T(0x888899), 0, 0.35, 0, 0.02, 0.3, 0.02); const ant = part(h, sph, B(hdr(0xff3b3b, 2)), 0, 0.52, 0, 0.06, 0.06, 0.06, false); M.blinkLight = ant;
      for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.62, 1.6, 0); body.add(a); part(a, cyl, T(0x888899), 0, -0.35, 0, 0.08, 0.7, 0.08); part(a, cube, acc, 0, -0.75, 0, 0.25, 0.22, 0.25); M.arms.push(a); const l = new THREE.Group(); l.position.set(s * 0.28, 0.85, 0); body.add(l); part(l, cyl, T(0x888899), 0, -0.35, 0, 0.1, 0.7, 0.1); part(l, cube, main, 0, -0.75, 0.08, 0.28, 0.14, 0.4); M.legs.push(l); }
      if (id === 'algoritme_x') { const g = part(body, new THREE.TorusGeometry(0.25, 0.08, 6, 8), T(0xffd23f), 0, 1.3, -0.4); M.gear = g; }
      M.labelY = 2.9; return;
    }
    part(body, sph, main, 0, 1.4, 0, 0.78, 0.82, 0.62); part(body, sph, acc, 0, 1.95, -0.1, 0.58, 0.27, 0.47);
    const h = new THREE.Group(); h.position.set(0, 1.88, 0.42); body.add(h); part(h, sph, main, 0, 0, 0, 0.34, 0.3, 0.3); M.eyes = face(h, 0.32, 0.72, { angry: true, noCheeks: true, pupil: crystal ? 0xfacc15 : 0x0a3a2a }); M.head = h;
    for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.82, 1.7, 0); body.add(a); part(a, capsule, main, 0, -0.45, 0, 0.19, 0.9, 0.19); part(a, sph, acc, 0, -0.95, 0, 0.27, 0.27, 0.27); M.arms.push(a); const l = new THREE.Group(); l.position.set(s * 0.36, 0.7, 0); body.add(l); part(l, capsule, main, 0, -0.35, 0, 0.21, 0.7, 0.21); M.legs.push(l); }
    if (yeti) { for (let k = 0; k < 14; k++) part(body, sph, T(0xffffff), rand(-0.6, 0.6), rand(0.9, 2.0), rand(-0.4, 0.4), 0.28, 0.28, 0.28); hornPair(h, 0.28, 0.25, 0, 0.3, 0xd8e0ff, 0.7); }
    else if (crystal) { const cm = B(hdr(id === 'galaxy_golem' ? 0xf0abfc : id === 'tal_titan' ? 0xfacc15 : d.accent, 1.8)); for (let k = 0; k < 7; k++) { const c = part(body, new THREE.OctahedronGeometry(1, 0), cm, rand(-0.5, 0.5), 2.05 + rand(0, 0.2), rand(-0.4, 0.1), 0.12, rand(0.3, 0.5), 0.12, false); c.rotation.z = rand(-0.5, 0.5); } glowSprite(id === 'galaxy_golem' ? 0xf0abfc : 0xfacc15, 3, 0.35, body).position.y = 1.6; if (id === 'galaxy_golem' || id === 'tal_titan') for (let k = 0; k < 8; k++) part(body, sph, B(0xffffff), rand(-0.6, 0.6), rand(1, 1.8), 0.5, 0.04, 0.04, 0.02, false); if (id === 'tal_titan') { crown(h, 0.38, 0.3, 0xfacc15, 8); const ring = part(body, new THREE.TorusGeometry(1.3, 0.05, 6, 40), B(hdr(0xfacc15, 1.8)), 0, 1.5, 0, 1, 1, 1, false); ring.rotation.x = 1.2; M.orbitRing = ring; } }
    else if (id === 'mud_golem') for (let k = 0; k < 8; k++) part(body, sph, T(0x5a4a2a), rand(-0.6, 0.6), rand(1, 2), rand(-0.3, 0.5), 0.18, 0.12, 0.18, false);
    else if (id === 'kul_golem') { for (let k = 0; k < 8; k++) part(body, sph, B(hdr(0xff7a20, 1.8)), rand(-0.5, 0.5), rand(1, 1.9), 0.55, 0.06, 0.04, 0.02, false); glowSprite(0xff6a1a, 3, 0.35, body).position.y = 1.4; }
    else if (id === 'malm_golem' || id === 'kobberkaempe') { for (let k = 0; k < 8; k++) part(body, new THREE.OctahedronGeometry(1, 0), T(pick([0xd8843a, 0xb46b2a, 0x14b8a6]), { emissive: 0x2a1a0a }), rand(-0.6, 0.6), rand(1, 2.1), rand(-0.3, 0.5), 0.14, 0.14, 0.14); if (id === 'kobberkaempe') { part(h, cyl, T(0xffd23f), 0, 0.3, 0, 0.36, 0.14, 0.36); part(h, sph, B(hdr(0xfff3a0, 2)), 0, 0.32, 0.33, 0.08, 0.08, 0.04, false); const pk = new THREE.Group(); pk.position.y = -0.9; M.arms[1].add(pk); part(pk, cyl, T(0x6b3e22), 0, 0, 0.5, 0.06, 1.1, 0.06).rotation.x = Math.PI / 2; part(pk, cone, T(0x9aa0aa), 0, 0, 1.05, 0.08, 0.9, 0.08).rotation.z = Math.PI / 2; } }
    else if (id === 'molle_mester') { for (let k = 0; k < 4; k++) { const b = part(body, cube, T(0xf4e8d0), 0, 2.4, -0.2, 0.25, 1.4, 0.05); b.rotation.z = k * Math.PI / 4; } M.mill = body.children[body.children.length - 1]; part(h, cyl, T(0xf4e8d0), 0, 0.3, 0, 0.3, 0.2, 0.3); }
    else if (id === 'stone_guard') { part(body, cube, T(0x9aa0aa, { map: rockTex }), 0, 1.4, 0.55, 0.6, 0.7, 0.1); for (let k = 0; k < 3; k++) part(body, sph, B(hdr(0x7fd3ff, 1.6)), -0.18 + k * 0.18, 1.45, 0.62, 0.05, 0.05, 0.02, false); }
    else if (id === 'forest_troll' || id === 'troll') for (let k = 0; k < 6; k++) part(body, cone, T(0x2a9a3a), rand(-0.4, 0.4), 2.08, rand(-0.3, 0.2), 0.08, 0.32, 0.08, false);
    if (id === 'forest_troll') { const log = new THREE.Group(); log.position.y = -0.9; M.arms[1].add(log); part(log, cyl, T(0x6a4a2a), 0, 0, 0.6, 0.18, 1.4, 0.18).rotation.x = Math.PI / 2; }
    if (d.boss && !['tal_titan', 'forest_troll', 'kobberkaempe'].includes(id)) crown(h, 0.36, 0.26);
    M.labelY = 2.8;
  }
};
EXT_SHAPES.goblinX = null;
let _rbTex = null;
function rainbowTex() { if (_rbTex) return _rbTex; _rbTex = canvasTex(64, 64, g => { const c = ['#ff4d6d', '#ff9a2a', '#ffd23f', '#3bd16f', '#4fb3ff', '#b46bff']; c.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 64 / 6, 64, 64 / 6 + 1); }); }); return _rbTex; }
let _starGeo = null;
function starGeo() { if (_starGeo) return _starGeo; const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.45 : 1, a = i * Math.PI / 5 + Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } _starGeo = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); _starGeo.translate(0, 0, -0.15); return _starGeo; }
