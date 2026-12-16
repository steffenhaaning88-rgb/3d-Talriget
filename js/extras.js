'use strict';
/* ==========================================================================
   Pets (kæledyr), skins (udseende), the daily challenge (Opslagstavlen)
   and weapons you can see change in your hero's hands.
   Rules follow the original 2D game. Data lives in petdata.js.
   ========================================================================== */

/* ---------------- pets ---------------- */
const PET_LEVELS = [0, 25, 75, 150, 250];
const PET_BONUS = { dmg: { label: 'skade', per: 0.03, icon: '⚔️' }, def: { label: 'mindre skade fra monstre', per: 0.03, icon: '🛡️' }, gold: { label: 'guld', per: 0.04, icon: '🪙' }, xp: { label: 'XP', per: 0.04, icon: '⭐' } };
const petById = id => PET_DATA.find(p => p.id === id) || null;
const petOfZone = z => PET_DATA.find(p => p.zone === z) || null;
const petLevel = b => { let l = 1; PET_LEVELS.forEach((t, i) => { if (b >= t) l = i + 1; }); return l; };
function petBonus() {
  const r = { dmg: 0, def: 0, gold: 0, xp: 0 }; if (!G || !G.pets) return r;
  const p = G.activePet ? petById(G.activePet) : null; if (!p || G.pets[p.id] === undefined) return r;
  r[p.bonus] = PET_BONUS[p.bonus].per * petLevel(G.pets[p.id]); return r;
}
const pct = v => Math.round(v * 100) + ' %';

/* save data: new heroes and loaded saves (3D or 2D) get pets, skins and the daily streak */
function emptyDaily() { return { lastCompletedDate: null, streak: 0, totalCompleted: 0, bestStreak: 0, claimed: [], freezeUsedOn: null }; }
const _newHero = newHero;
newHero = function (o) { return Object.assign(_newHero(o), { pets: {}, activePet: null, skinId: 'ingen', ownedSkins: ['ingen'], dailyChallenge: emptyDaily() }); };
const _normalizeSave = normalizeSave;
normalizeSave = function (d) {
  const g = _normalizeSave(d); if (!g) return g;
  const pets = {}; if (d.pets && typeof d.pets === 'object') for (const [k, v] of Object.entries(d.pets)) if (petById(k) && Number.isFinite(Number(v))) pets[k] = Math.max(0, Math.floor(Number(v)));
  g.pets = pets; g.activePet = pets[d.activePet] !== undefined ? d.activePet : Object.keys(pets)[0] || null;
  g.ownedSkins = [...new Set(['ingen', ...(Array.isArray(d.ownedSkins) ? d.ownedSkins.filter(s => SKIN_DATA.some(x => x.id === s)) : [])])];
  g.skinId = g.ownedSkins.includes(d.skinId) ? d.skinId : 'ingen';
  const dc = d.dailyChallenge && typeof d.dailyChallenge === 'object' ? d.dailyChallenge : {};
  g.dailyChallenge = Object.assign(emptyDaily(), { lastCompletedDate: typeof dc.lastCompletedDate === 'string' ? dc.lastCompletedDate : null, streak: Math.max(0, Number(dc.streak) || 0), totalCompleted: Math.max(0, Number(dc.totalCompleted) || 0), bestStreak: Math.max(0, Number(dc.bestStreak) || 0), claimed: Array.isArray(dc.claimed) ? dc.claimed.filter(x => typeof x === 'string') : [], freezeUsedOn: typeof dc.freezeUsedOn === 'string' ? dc.freezeUsedOn : null });
  // bosses beaten in an older 3D save still give their pets
  (g.defeatedBosses || []).forEach(b => { const p = petOfZone(String(b).replace(/^boss_/, '')); if (p && g.pets[p.id] === undefined) g.pets[p.id] = 0; });
  if (!g.activePet) g.activePet = Object.keys(g.pets)[0] || null;
  return g;
};
function ensureExtras() { if (!G) return; if (!G.pets) G.pets = {}; if (!G.ownedSkins) G.ownedSkins = ['ingen']; if (!G.skinId) G.skinId = 'ingen'; if (!G.dailyChallenge) G.dailyChallenge = emptyDaily(); }

/* the pet gets +1 bond for every correct answer */
const _recordAnswer = recordAnswer;
recordAnswer = function (q, given, ok) {
  _recordAnswer(q, given, ok); ensureExtras();
  if (ok && G.activePet && G.pets[G.activePet] !== undefined) {
    const before = petLevel(G.pets[G.activePet]); G.pets[G.activePet]++;
    if (PET) PET.happy = 0.8;
    const after = petLevel(G.pets[G.activePet]); if (after > before) { const p = petById(G.activePet); toast(`🐾 ${p.name} er nu på bånd-niveau ${after}! Bonus: +${pct(PET_BONUS[p.bonus].per * after)} ${PET_BONUS[p.bonus].label}`); }
  }
};
// the active pet's attack bonus
const _heroStats = heroStats;
heroStats = function () { const s = _heroStats(), pb = petBonus(); s.atk = Math.round(s.atk * (1 + pb.dmg)); s.petDef = pb.def; return s; };
// called by battle.js when a boss falls
function winPet(lines) {
  ensureExtras(); const p = petOfZone(ZONE.id); if (!p || G.pets[p.id] !== undefined) return;
  G.pets[p.id] = 0; const first = !G.activePet; if (first) G.activePet = p.id;
  lines.push(`🐾 <b>Nyt kæledyr: ${esc(p.name)}!</b> ${esc(p.desc)} ${first ? 'Det følger dig nu!' : 'Vælg det i Heltebogen.'}`);
  if (first) setPetFollower();
}

/* ---------------- the pet that follows you ---------------- */
let PET = null;
function setPetFollower() {
  if (PET) { scene.remove(PET.M.root); scene.remove(PET.shadow); PET = null; }
  if (!G || !HERO || !G.activePet || !G.pets || G.pets[G.activePet] === undefined) return;
  const p = petById(G.activePet); if (!p || !MONSTERS[p.monsterType]) return;
  const M = monsterModel(p.monsterType), k = 0.42; M.root.scale.setScalar(k); M.scale = k; scene.add(M.root);
  const back = new THREE.Vector3(Math.sin(HERO.yaw) * -1.6, 0, Math.cos(HERO.yaw) * -1.6);
  M.root.position.copy(HERO.pos).add(back);
  PET = { M, pos: M.root.position, t: 0, happy: 0, hop: 0, shadow: blobShadow(0.7, scene) };
}
function updatePet(dt) {
  if (!PET || !HERO) return; PET.t += dt;
  let tx, tz;
  if (BT && BT.mode === 'battle' && BT.homeH) { const side = new THREE.Vector3(-BT.dir.z, 0, BT.dir.x); tx = BT.homeH.x + side.x * 1.4 - BT.dir.x * 0.6; tz = BT.homeH.z + side.z * 1.4 - BT.dir.z * 0.6; }
  else { tx = HERO.pos.x - Math.sin(HERO.yaw) * 1.5 + Math.cos(HERO.yaw) * 0.9; tz = HERO.pos.z - Math.cos(HERO.yaw) * 1.5 - Math.sin(HERO.yaw) * 0.9; }
  const dx = tx - PET.pos.x, dz = tz - PET.pos.z, d = Math.hypot(dx, dz);
  if (d > 14) { PET.pos.x = tx; PET.pos.z = tz; }
  const moving = d > 0.35 ? 1 : 0, sp = Math.min(d * 3.2, 8);
  if (moving) { PET.pos.x += dx / d * sp * dt; PET.pos.z += dz / d * sp * dt; PET.M.root.rotation.y = Math.atan2(dx, dz); }
  else if (BT && BT.m) PET.M.root.rotation.y = Math.atan2(BT.m.pos.x - PET.pos.x, BT.m.pos.z - PET.pos.z);
  PET.happy = Math.max(0, PET.happy - dt);
  PET.pos.y = groundY(PET.pos.x, PET.pos.z) + (PET.happy > 0 ? Math.abs(Math.sin(PET.t * 14)) * 0.45 : 0);
  if (PET.happy > 0.7) emit(PET.pos.x, PET.pos.y + 1, PET.pos.z, rand(-0.6, 0.6), 1.6, rand(-0.6, 0.6), 0xff6b9a, 0.7, 1);
  animateBody(PET.M, PET.t, moving, dt);
  PET.shadow.position.set(PET.pos.x, groundY(PET.pos.x, PET.pos.z) + 0.04, PET.pos.z);
}

/* ---------------- weapons you can see ---------------- */
// one look per weapon tier w0…w11 (wood, iron, rune, dragon, sun, frost, thunder, star, rainbow, time, titan, infinity)
const W_LOOK = [
  { c: 0x8a5a3a, a: 0x6b3e22 }, { c: 0xc8ccd8, a: 0x6b3e22 }, { c: 0xa8c8ff, a: 0x2a4a8a, g: 0x5fa8ff }, { c: 0xe63950, a: 0x3a1a1a, g: 0xff7a2a },
  { c: 0xffd166, a: 0xb46b1a, g: 0xffe27a }, { c: 0xcff4ff, a: 0x4fb3ff, g: 0x9fe8ff }, { c: 0xffe14a, a: 0x3a3a5a, g: 0xfff27a, spark: 1 }, { c: 0xffffff, a: 0xffd166, g: 0xfff6c0, star: 1 },
  { c: 0xffffff, a: 0xb46bff, g: 0xff8cff, rainbow: 1 }, { c: 0x9a6bff, a: 0x2a1a5a, g: 0xc8a8ff, ring: 1 }, { c: 0x4a4f6a, a: 0xe63950, g: 0xff4d6d }, { c: 0xd8b8ff, a: 0xff8cff, g: 0xffb0ff, ring: 1, star: 1 }
];
const weaponTier = () => clamp(parseInt(String(G.weaponId || 'w0').slice(1), 10) || 0, 0, 11);
function wMat(L, which = 'c') {
  if (which === 'c' && L.rainbow) return T(0xffffff, { map: rainbowTex(), emissive: 0x222222 });
  const col = which === 'c' ? L.c : L.a;
  return L.g && which === 'c' ? T(col, { emissive: L.g, emissiveIntensity: 0.18 }) : T(col);
}
function wGlow(g, L, x, y, z, s = 1) { if (L.g) glowSprite(L.g, 0.9 * s, 0.4, g).position.set(x, y, z); }
function wDeco(g, L, x, y, z, s = 1) {
  if (L.star) { const st = part(g, new THREE.OctahedronGeometry(0.11 * s), new THREE.MeshBasicMaterial({ color: hdr(0xfff6c0, 2) }), x, y, z, 1, 1, 1, false); st.userData.spin = 1; }
  if (L.ring) { const r = part(g, new THREE.TorusGeometry(0.2 * s, 0.022, 6, 20), new THREE.MeshBasicMaterial({ color: hdr(L.g || 0xffffff, 1.6) }), x, y, z, 1, 1, 1, false); r.userData.spin = 2; }
}
function clearGroup(g) { while (g.children.length) g.remove(g.children[0]); }
function buildWeapon(H) {
  const tier = weaponTier(), L = W_LOOK[tier], s = 1 + tier * 0.045, cls = G.heroClass, wp = H.weapon;
  if (!wp) return; clearGroup(wp); H.gem = null; H.wTier = tier;
  if (GAME_STYLE === 'tal') {
    if (cls === 'ridder') {
      const len = 0.85 * s, bw = 0.07 + tier * 0.006;
      part(wp, cube, wMat(L), 0, 0, 0.1 + len / 2, bw, 0.035, len);
      part(wp, cone, wMat(L), 0, 0, 0.1 + len + 0.06, bw * 0.75, 0.14, 0.035).rotation.x = Math.PI / 2;
      part(wp, cube, wMat(L, 'a'), 0, 0, 0.07, 0.32 + tier * 0.02, 0.07, 0.07);
      if (tier >= 3) for (const x of [-1, 1]) part(wp, cone, wMat(L, 'a'), x * (0.2 + tier * 0.01), 0, 0.12, 0.05, 0.14, 0.05).rotation.x = Math.PI / 2;
      part(wp, cyl, T(0x6b3e22), 0, 0, -0.07, 0.035, 0.2, 0.035).rotation.x = Math.PI / 2;
      part(wp, sph, wMat(L, 'a'), 0, 0, -0.19, 0.055, 0.055, 0.055);
      wGlow(wp, L, 0, 0, 0.1 + len * 0.6, s); wDeco(wp, L, 0, 0, -0.26, s); H.wTip = [0, 0, 0.1 + len];
    } else if (cls === 'troldmand') {
      part(wp, cyl, tier ? wMat(L, 'a') : T(0x8a5a3a), 0, 0.1, 0.1, 0.035, 1.45, 0.035);
      for (let i = 0; i < Math.min(3, Math.floor(tier / 3)); i++) part(wp, new THREE.TorusGeometry(0.05, 0.015, 6, 12), T(0xffd166), 0, 0.3 + i * 0.22, 0.1, 1, 1, 1).rotation.x = Math.PI / 2;
      const gs = 0.15 + tier * 0.012; H.gem = part(wp, tier >= 7 ? new THREE.IcosahedronGeometry(gs, 0) : new THREE.OctahedronGeometry(gs), new THREE.MeshBasicMaterial(L.rainbow ? { map: rainbowTex() } : { color: hdr(L.g || 0x9fe8ff, 2.2) }), 0, 0.85 + gs * 0.4, 0.1, 1, 1, 1, false);
      glowSprite(L.g || 0x7fd3ff, 0.9 + tier * 0.07, 0.8, wp).position.set(0, 0.85 + gs * 0.4, 0.1);
      if (tier >= 4) { const cr = part(wp, new THREE.TorusGeometry(0.22 + tier * 0.008, 0.025, 6, 20, Math.PI * 1.4), wMat(L, 'a'), 0, 0.85, 0.1, 1, 1, 1); cr.rotation.z = Math.PI * 0.8; }
      wDeco(wp, L, 0, 1.25, 0.1, s); H.wTip = [0, 0.95, 0.1];
    } else {
      // bow lives in the left hand
      const bw = H.bow; if (bw) { clearGroup(bw); const r = 0.5 * s;
        const bow = part(bw, new THREE.TorusGeometry(r, 0.035 + tier * 0.002, 6, 18, Math.PI), tier ? wMat(L) : T(0x9a6a2a), 0, -0.42, 0.15); bow.rotation.set(0, Math.PI / 2, Math.PI / 2);
        part(bw, cyl, B(0xeeeeee), 0, -0.42, 0.15, 0.006, r * 2, 0.006, false);
        if (tier >= 2) for (const y of [-1, 1]) part(bw, cone, wMat(L, 'a'), 0, -0.42 + y * r, 0.15, 0.05, 0.16, 0.05).rotation.x = y > 0 ? 0 : Math.PI;
        wGlow(bw, L, 0, -0.42, 0.4, s); wDeco(bw, L, 0, -0.42, 0.62, s); outline(bw); }
      H.wTip = null;
    }
  } else {
    if (cls === 'ridder') {
      part(wp, cyl, tier ? wMat(L, 'a') : T(0x6b3e22), 0, 0.35, 0.05, 0.04, 1.9, 0.04).rotation.x = -0.25;
      const head = new THREE.Group(); head.position.set(0, 1.28, -0.2); head.rotation.x = -0.25; head.scale.setScalar(1.35 * s); wp.add(head);
      const metal = tier ? wMat(L) : T(0xb8a070);
      part(head, cube, metal, 0, 0, 0, 0.36, 0.05, 0.05);
      for (const x of [-0.17, 0, 0.17]) part(head, cone, metal, x, 0.16, 0, 0.045, x ? 0.26 : 0.34, 0.045);
      wGlow(head, L, 0, 0.15, 0, s); wDeco(head, L, 0, -0.12, 0, s); H.wTip = [0, 1.1, -0.15];
    } else if (cls === 'troldmand') {
      part(wp, cyl, tier ? wMat(L, 'a') : T(0x3a2418), 0, 0.15, 0.1, 0.03, 0.75 * s, 0.03).rotation.x = -0.3;
      const gs = 0.12 + tier * 0.01; H.gem = part(wp, tier >= 7 ? new THREE.IcosahedronGeometry(gs, 0) : new THREE.OctahedronGeometry(gs), new THREE.MeshBasicMaterial(L.rainbow ? { map: rainbowTex() } : { color: hdr(L.g || 0xfff27a, 2.2) }), 0, 0.52 * s, -0.02, 1, 1, 1, false);
      glowSprite(L.g || 0xfff27a, 0.8 + tier * 0.07, 0.8, wp).position.set(0, 0.52 * s, -0.02);
      wDeco(wp, L, 0, 0.75 * s, -0.05, s); H.wTip = [0, 0.52 * s, -0.02];
    } else if (H.claws) {
      H.claws.forEach(g => { clearGroup(g); const cl = 0.2 + tier * 0.018;
        for (const x of [-0.07, 0, 0.07]) { const c = part(g, cone, tier ? wMat(L) : T(0xffffff), x, -0.55 - cl * 0.45, 0.07, 0.04 + tier * 0.0015, cl, 0.04); c.rotation.x = Math.PI - 0.25; }
        if (tier >= 2) part(g, new THREE.TorusGeometry(0.11, 0.025, 6, 14), wMat(L, 'a'), 0, -0.42, 0, 1, 1, 1).rotation.x = Math.PI / 2;
        wGlow(g, L, 0, -0.62, 0.06, 0.8); outline(g); });
      H.wTip = null;
    }
  }
  outline(wp); wp.traverse(o => { if (o.isMesh && o.material !== outlineMat) o.castShadow = true; });
}

/* ---------------- skins ---------------- */
const skinById = id => SKIN_DATA.find(s => s.id === id) || SKIN_DATA[0];
function applySkin(H) {
  if (H.skinG) { H.skinG.forEach(o => o.parent && o.parent.remove(o)); }
  if (H.origMats) { H.origMats.forEach(([m, mat]) => m.material = mat); H.origMats = null; }
  if (H.hidCape && H.cape) { H.cape.visible = true; H.hidCape = false; }
  if (H.floaties) H.floaties.forEach(f => f.s.parent && f.s.parent.remove(f.s)); H.floaties = [];
  H.skinG = []; H.skinFx = G.skinId || 'ingen'; H.orbit = null; H.wingsS = null;
  const add = (parent, g) => { parent.add(g); H.skinG.push(g); return g; }, id = H.skinFx;
  if (id === 'cape') {
    if (H.cape) { H.cape.visible = false; H.hidCape = true; }
    const c = add(H.body, new THREE.Group()); c.position.set(0, 1.22, -0.27); part(c, new THREE.PlaneGeometry(0.8, 1.02), T(0xd8203c, { side: THREE.DoubleSide }), 0, -0.51, 0);
    part(c, new THREE.PlaneGeometry(0.8, 0.07), T(0xffd166, { side: THREE.DoubleSide }), 0, -1.0, 0.005); part(c, new THREE.CircleGeometry(0.09, 16), T(0xffd166, { side: THREE.DoubleSide }), 0, -0.04, 0.01); H.skinCape = c;
  } else if (id === 'krone') {
    const g = add(H.head, new THREE.Group()); crown(g, G.heroClass === 'troldmand' ? 0.62 : 0.4, 0.34);
  } else if (id === 'solbriller') {
    const g = add(H.head, new THREE.Group()); g.position.set(0, 0.03, 0.38); const m = T(0x111118, { emissive: 0x222244 });
    for (const x of [-0.15, 0.15]) part(g, cube, m, x, 0, 0, 0.2, 0.12, 0.04); part(g, cube, m, 0, 0.03, 0, 0.12, 0.03, 0.03);
    for (const x of [-1, 1]) part(g, cube, m, x * 0.27, 0.03, -0.15, 0.03, 0.03, 0.3);
    part(g, cube, B(0xffffff), -0.2, 0.03, 0.025, 0.05, 0.02, 0.01, false);
  } else if (id === 'ninja') {
    const g = add(H.head, new THREE.Group()); g.position.y = 0.16; part(g, new THREE.TorusGeometry(0.41, 0.05, 6, 24), T(0xe63950), 0, 0, 0, 1, 1, 1).rotation.x = Math.PI / 2;
    part(g, cube, T(0xc0c8d8), 0, 0, 0.42, 0.14, 0.08, 0.02);
    const tails = new THREE.Group(); tails.position.set(0, 0, -0.42); g.add(tails); H.ninjaTails = tails;
    for (const x of [-0.06, 0.06]) part(tails, cube, T(0xe63950), x, -0.12, -0.12, 0.06, 0.3, 0.02).rotation.x = 0.8;
  } else if (id === 'vinger') {
    const w = []; for (const s of [-1, 1]) { const g = add(H.body, new THREE.Group()); g.position.set(s * 0.15, 1.1, -0.25);
      const f = part(g, sph, T(0xffffff, { emissive: 0x8899bb, emissiveIntensity: 0.3 }), s * 0.42, 0.1, -0.05, 0.45, 0.22, 0.05); f.rotation.z = s * 0.35;
      part(g, sph, T(0xf0f4ff), s * 0.3, -0.12, -0.05, 0.3, 0.14, 0.04).rotation.z = s * 0.6; outline(g); w.push(g); }
    H.wingsS = w;
  } else if (id === 'isaura') {
    const o = add(H.root, new THREE.Group()); H.orbit = o;
    for (let i = 0; i < 3; i++) { const c = part(o, new THREE.OctahedronGeometry(0.16), T(0xdff6ff, { emissive: 0x9fe8ff, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 }), Math.cos(i * 2.09) * 0.85, 1.0, Math.sin(i * 2.09) * 0.85, 0.8, 1.4, 0.8, false); c.userData.spin = 1; }
  } else if (id === 'tordensky') {
    const c = add(H.root, new THREE.Group()); c.position.y = 2.75; H.cloud = c;
    for (let i = 0; i < 5; i++) part(c, sph, T(0x6a7088), (i - 2) * 0.2, Math.sin(i * 1.7) * 0.06, (i % 2) * 0.12 - 0.06, 0.24, 0.17, 0.2, false);
  } else if (id === 'regnbue') {
    const r = add(H.root, new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 40), new THREE.MeshBasicMaterial({ map: rainbowTex(), transparent: true, opacity: 0.85 }))); r.rotation.x = Math.PI / 2; r.position.y = 0.08; H.rainbowRing = r;
  } else if (id === 'guldrustning') {
    H.origMats = []; const gold = T(0xffd166, { emissive: 0x6a4200, emissiveIntensity: 0.5 }), skip = new Set();
    [H.weapon, H.bow, ...(H.claws || []), ...H.eyes].forEach(g => g && g.traverse(o => skip.add(o)));
    H.root.traverse(o => { if (o.isMesh && !skip.has(o) && o.material !== outlineMat && !o.userData.noOutline && !(o.material && o.material.isMeshBasicMaterial)) { H.origMats.push([o, o.material]); o.material = gold; } });
  }
}
const emojiMats = {};
function emojiMat(e) { if (!emojiMats[e]) { const t = canvasTex(64, 64, g => { g.font = '48px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 32, 36); }); emojiMats[e] = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }); } return emojiMats[e]; }
function floaty(H, e, x, y, z, vy = 0.8, life = 1.4, size = 0.32) {
  if (H.floaties.length > 24) return; const s = new THREE.Sprite(emojiMat(e).clone()); s.scale.setScalar(size); s.position.set(x, y, z); scene.add(s); H.floaties.push({ s, life, max: life, vy });
}
function updateSkinFx(H, dt) {
  H.floaties = H.floaties || [];
  for (let i = H.floaties.length - 1; i >= 0; i--) { const f = H.floaties[i]; f.life -= dt; f.s.position.y += f.vy * dt; f.s.material.opacity = Math.min(1, f.life / f.max * 2); if (f.life <= 0) { scene.remove(f.s); f.s.material.dispose(); H.floaties.splice(i, 1); } }
  const id = H.skinFx, p = HERO.pos;
  if (H.skinCape) H.skinCape.rotation.x = 0.15 + HERO.moving * 0.45 + Math.sin(HERO.t * 5) * 0.06;
  if (H.ninjaTails) H.ninjaTails.rotation.x = 0.3 + HERO.moving * 0.6 + Math.sin(HERO.t * 9) * 0.15;
  if (H.wingsS) H.wingsS.forEach((w, i) => w.rotation.y = (i ? -1 : 1) * (0.2 + Math.sin(HERO.t * (HERO.moving ? 10 : 3)) * 0.35));
  if (H.orbit) { H.orbit.rotation.y += dt * 1.6; H.orbit.children.forEach((c, i) => c.position.y = 1 + Math.sin(HERO.t * 2 + i * 2) * 0.25); }
  if (H.rainbowRing) H.rainbowRing.rotation.z += dt * 1.5;
  if (H.cloud) { H.cloud.position.y = 2.75 + Math.sin(HERO.t * 1.5) * 0.08; if (Math.random() < dt * 0.9) { burst(p.x, p.y + 2.5, p.z, 6, [0xfff27a, 0xffffff], 2, 8, 0.35); } if (Math.random() < dt * 6) emit(p.x + rand(-0.3, 0.3), p.y + 2.5, p.z + rand(-0.3, 0.3), 0, -3, 0, 0x9fd8ff, 0.4, 2); }
  const r = S.reduced ? 0.35 : 1;
  if (id === 'stjerner' && Math.random() < dt * 5 * r) floaty(H, pick(['⭐', '✨', '🌟']), p.x + rand(-0.8, 0.8), p.y + rand(0.4, 2.2), p.z + rand(-0.8, 0.8), 0.25, 1.2, 0.28);
  if (id === 'hjerter' && Math.random() < dt * 4 * r) floaty(H, pick(['❤️', '💖', '💕']), p.x + rand(-0.6, 0.6), p.y + rand(0.6, 1.8), p.z + rand(-0.6, 0.6), 0.8, 1.5, 0.3);
  if (id === 'regnbue' && Math.random() < dt * 8 * r) { const a = rand(0, 6.28); emit(p.x + Math.cos(a) * 0.75, p.y + 0.15, p.z + Math.sin(a) * 0.75, 0, 0.9, 0, pick(GLIT), 0.7, 0); }
  if (id === 'flamme' && Math.random() < dt * 3 * r) floaty(H, '🔥', p.x + rand(-0.5, 0.5), p.y + rand(0, 0.5), p.z + rand(-0.5, 0.5), 1.4, 0.8, 0.34);
  if (id === 'flamme' && Math.random() < dt * 22 * r) emit(p.x + rand(-0.45, 0.45), p.y + rand(0, 0.6), p.z + rand(-0.45, 0.45), rand(-0.2, 0.2), rand(1.5, 2.6), rand(-0.2, 0.2), pick([0xff6a1a, 0xffb02e, 0xff3b1a]), 0.6, -1);
  if (id === 'isaura' && Math.random() < dt * 4 * r) emit(p.x + rand(-0.8, 0.8), p.y + rand(0.3, 2), p.z + rand(-0.8, 0.8), 0, -0.3, 0, 0xdff6ff, 0.9, 0);
  if (id === 'guldrustning' && Math.random() < dt * 5 * r) emit(p.x + rand(-0.4, 0.4), p.y + rand(0.4, 1.8), p.z + rand(-0.4, 0.4), 0, 0.2, 0, 0xffe27a, 0.6, 0);
  // weapon sparkle for the strongest weapons
  if (H.wTier >= 6 && Math.random() < dt * (H.wTier - 4) * 1.5 * r) { const wpos = new THREE.Vector3(); (H.bow || H.weapon).getWorldPosition(wpos); emit(wpos.x + rand(-0.2, 0.2), wpos.y + rand(0, 0.6), wpos.z + rand(-0.2, 0.2), 0, 0.5, 0, (W_LOOK[H.wTier].g || 0xffffff), 0.5, 0); }
  H.root.traverse(o => { if (o.userData && o.userData.spin) o.rotation.y += dt * 3 * o.userData.spin; });
}

/* ---------------- armour you can see ---------------- */
// one look per armour tier s0…s11 (leather, chain mail, plate, star, desert, ice, crystal, cosmos, northern lights, robot, deep sea, infinity)
const A_LOOK = [
  { c: 0x8a5a3a, a: 0x5a3a20 }, { c: 0x737a86, a: 0x4a505a, rings: 1 }, { c: 0x9aa4b8, a: 0x5a6274, pads: 1 }, { c: 0x4f7fe0, a: 0xffd166, pads: 1, emblem: 'star' },
  { c: 0xd09a40, a: 0x1f9888, pads: 1, emblem: 'gem' }, { c: 0x6cc8ee, a: 0x2a78c8, g: 0x9fe8ff, pads: 1, spikes: 0xdff6ff }, { c: 0x9a50f0, a: 0x5a20a8, g: 0xd8a8ff, pads: 1, spikes: 0xd8b8ff, emblem: 'gem' },
  { c: 0x2a2a6a, a: 0xffd166, g: 0x8a7aff, pads: 1, emblem: 'star', stars: 1 }, { c: 0x3fd8b0, a: 0x1a5a6a, g: 0x7fffd0, pads: 1, aurora: 1, emblem: 'gem' }, { c: 0x667284, a: 0x2a3240, g: 0x4fe8ff, pads: 1, robot: 1 },
  { c: 0x158a84, a: 0xf0d0c0, g: 0x7fe8e0, shell: 1, emblem: 'pearl' }, { c: 0xb890f0, a: 0xff6be0, g: 0xffb0ff, pads: 1, spikes: 0xffd8ff, emblem: 'star', ring: 1 }
];
const armorTier = () => clamp(parseInt(String(G.shieldId || 's0').slice(1), 10) || 0, 0, 11);
function buildArmor(H) {
  if (H.armorG) H.armorG.parent && H.armorG.parent.remove(H.armorG);
  const tier = armorTier(), L = A_LOOK[tier], g = new THREE.Group(); H.body.add(g); H.armorG = g; H.aTier = tier; H.auroraMats = [];
  const main = L.g ? T(L.c, { emissive: L.g, emissiveIntensity: 0.08 }) : T(L.c), acc = T(L.a);
  if (L.aurora) H.auroraMats.push(main);
  const robe = G.heroClass === 'troldmand';
  // chest piece over the shirt
  if (tier === 0) { for (const x of [-1, 1]) { const v = part(g, sph, main, x * 0.13, 0.9, 0.07, 0.2, 0.36, 0.25); v.rotation.z = x * 0.15; } part(g, cube, acc, 0, 0.92, 0.29, 0.03, 0.4, 0.02); }
  else part(g, sph, main, 0, robe ? 0.98 : 0.9, 0.02, 0.385, robe ? 0.34 : 0.4, 0.33);
  if (L.rings) for (let i = 0; i < 3; i++) part(g, new THREE.TorusGeometry(0.37 - i * 0.03, 0.018, 6, 24), acc, 0, 0.78 + i * 0.13, 0.02, 1, 1, 0.88).rotation.x = Math.PI / 2;
  // shoulder pads
  if (L.pads || L.shell) for (const x of [-1, 1]) {
    const sp = new THREE.Group(); sp.position.set(x * 0.38, 1.15, 0); g.add(sp);
    if (L.shell) { const c = part(sp, cone, main, 0, 0.04, 0, 0.17, 0.24, 0.17); c.rotation.z = -x * 0.5; part(sp, new THREE.TorusGeometry(0.12, 0.03, 6, 14), acc, 0, -0.02, 0, 1, 1, 1).rotation.x = Math.PI / 2; }
    else { part(sp, sph, main, 0, 0, 0, 0.17, 0.12, 0.17); part(sp, new THREE.TorusGeometry(0.16, 0.025, 6, 16), acc, 0, -0.03, 0, 1, 1, 1).rotation.x = Math.PI / 2; }
    if (L.spikes) for (let k = 0; k < 3; k++) { const c = part(sp, cone, T(L.spikes, { emissive: L.g || L.spikes, emissiveIntensity: 0.3 }), (k - 1) * 0.08 * x, 0.12 + (k === 1 ? 0.04 : 0), 0, 0.04, 0.18 + (k === 1 ? 0.06 : 0), 0.04); c.rotation.z = -x * (0.25 + (k - 1) * 0.2); }
    if (L.robot) part(sp, sph, new THREE.MeshBasicMaterial({ color: hdr(0x4fe8ff, 1.6) }), 0, 0.05, 0.12, 0.04, 0.04, 0.04, false).userData.blink = 1;
  }
  // emblem on the chest
  const ez = 0.35, ey = robe ? 1.0 : 0.95;
  if (L.emblem === 'star') { const st = part(g, new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: hdr(L.a, 1.6) }), 0, ey, ez, 1, 1, 0.4, false); st.rotation.z = Math.PI / 4; }
  else if (L.emblem === 'gem') part(g, new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: hdr(L.g || L.a, 1.8) }), 0, ey, ez, 0.8, 1.1, 0.5, false);
  else if (L.emblem === 'pearl') part(g, sph, T(0xfff6f0, { emissive: 0xffe8f0, emissiveIntensity: 0.4 }), 0, ey, ez, 0.07, 0.07, 0.05, false);
  if (L.robot) { for (const x of [-0.1, 0, 0.1]) part(g, cube, new THREE.MeshBasicMaterial({ color: hdr(0x4fe8ff, 1.6) }), x, ey, ez, 0.05, 0.03, 0.02, false).userData.blink = 1; part(g, cube, acc, 0, ey - 0.12, ez - 0.01, 0.26, 0.04, 0.02); }
  if (L.g && tier >= 5) glowSprite(L.g, 0.7, 0.35, g).position.set(0, ey, ez + 0.05);
  if (L.ring) { const r = part(g, new THREE.TorusGeometry(0.55, 0.02, 6, 30), new THREE.MeshBasicMaterial({ color: hdr(L.g, 1.5) }), 0, 0.9, 0, 1, 1, 1, false); r.rotation.x = Math.PI / 2; r.userData.ringSpin = 1; }
  if (L.stars) for (let k = 0; k < 5; k++) part(g, new THREE.OctahedronGeometry(0.025), new THREE.MeshBasicMaterial({ color: 0xffffff }), rand(-0.25, 0.25), rand(0.75, 1.1), 0.3 + rand(0, 0.04), 1, 1, 1, false).userData.blink = 2;
  // the knight's shield in Tal-Riget follows the armour too
  if (H.shieldG) { clearGroup(H.shieldG); const sc = 1 + tier * 0.03;
    part(H.shieldG, cyl, tier ? main : T(0x2a5fb0), 0, 0, 0, 0.3 * sc, 0.06, 0.34 * sc).rotation.x = Math.PI / 2;
    part(H.shieldG, cyl, tier ? acc : T(0xffd166), 0, 0, 0.04, 0.11 * sc, 0.04, 0.11 * sc).rotation.x = Math.PI / 2;
    if (tier >= 3) part(H.shieldG, new THREE.TorusGeometry(0.3 * sc, 0.025, 6, 24), acc, 0, 0, 0.03, 1, 1.13, 1);
    if (L.g) glowSprite(L.g, 0.6, 0.3, H.shieldG).position.set(0, 0, 0.08); outline(H.shieldG); }
  outline(g, 1.04); g.traverse(o => { if (o.isMesh && o.material !== outlineMat) o.castShadow = true; });
}
function updateArmorFx(H, dt) {
  if (!H.armorG) return;
  if (H.auroraMats && H.auroraMats.length) H.auroraMats.forEach(m => m.emissive.setHSL((HERO.t * 0.15) % 1, 0.8, 0.45));
  H.armorG.traverse(o => { if (o.userData.blink === 1) o.visible = (HERO.t * 2 + o.position.x * 9) % 1 < 0.7; else if (o.userData.blink === 2) o.visible = (HERO.t * 1.3 + o.position.x * 17) % 1 < 0.5; if (o.userData.ringSpin) { o.rotation.z += dt * 1.5; o.position.y = 0.9 + Math.sin(HERO.t * 2) * 0.1; } });
}
function dressHero(H) { ensureExtras(); buildWeapon(H); buildArmor(H); applySkin(H); }

/* hook into the hero */
const _makeHero = makeHero;
makeHero = function () { _makeHero(); dressHero(HERO.M); setPetFollower(); };
let showT = 0;
const _animateHero = animateHero;
animateHero = function (dt) {
  _animateHero(dt); const H = HERO.M;
  if (showT > 0) {
    showT -= dt; const k = Math.min(1, (1.9 - showT) * 4);
    H.handR.rotation.x = lerp(0, -2.9, k); H.handR.rotation.z = -0.25 * k; H.body.position.y = Math.abs(Math.sin(showT * 8)) * 0.12;
    if (G.heroClass === 'bueskytte' && H.bow) { H.handL.rotation.x = lerp(0, -2.9, k); }
    if (Math.random() < 0.6) { const wpos = new THREE.Vector3(); (H.bow && G.heroClass === 'bueskytte' ? H.handL : H.weapon).getWorldPosition(wpos); emit(wpos.x + rand(-0.3, 0.3), wpos.y + rand(0, 0.8), wpos.z + rand(-0.3, 0.3), rand(-0.5, 0.5), 1.2, rand(-0.5, 0.5), pick([0xffd166, 0xffffff, W_LOOK[H.wTier || 0].g || 0xffe27a]), 0.8, 0); }
    if (showT <= 0) { H.handR.rotation.z = 0; H.handL.rotation.x = 0; }
  }
  if (armorShowT > 0) { armorShowT -= dt; const k = Math.min(1, (1.9 - armorShowT) * 4); H.arms.forEach((ar, i) => ar.rotation.z = (i ? -1 : 1) * 1.2 * k); H.body.position.y = Math.abs(Math.sin(armorShowT * 8)) * 0.12;
    if (Math.random() < 0.6) emit(HERO.pos.x + rand(-0.5, 0.5), HERO.pos.y + rand(0.6, 1.4), HERO.pos.z + rand(-0.5, 0.5), rand(-0.6, 0.6), 1, rand(-0.6, 0.6), pick([0xffd166, 0xffffff, A_LOOK[H.aTier || 0].g || 0x9fe8ff]), 0.8, 0);
    if (armorShowT <= 0) H.arms.forEach(ar => ar.rotation.z = 0); }
  updateSkinFx(H, dt); updateArmorFx(H, dt); updatePet(dt);
};
let armorShowT = 0;
function showArmor(name) {
  closeAll(); dressHero(HERO.M); armorShowT = 1.9; HERO.yaw = CAM.yaw; Snd.shield(); Snd.levelUp(); flashScreen(0.25);
  burst(HERO.pos.x, HERO.pos.y + 1.2, HERO.pos.z, 50, [0xffd166, 0xffffff, A_LOOK[armorTier()].g || 0x9fe8ff], 5); fxRing(HERO.pos.x, HERO.pos.y, HERO.pos.z, 2.5, A_LOOK[armorTier()].g || 0xffd166, 0.6);
  banner('Ny rustning!', name, 2.2);
}
// weapon showcase after buying or equipping a weapon
function showWeapon(name) {
  closeAll(); dressHero(HERO.M); showT = 1.9; HERO.yaw = CAM.yaw; Snd.levelUp(); flashScreen(0.25);
  burst(HERO.pos.x, HERO.pos.y + 2.4, HERO.pos.z, 50, [0xffd166, 0xffffff, W_LOOK[weaponTier()].g || 0xffe27a], 5);
  banner('Nyt våben!', name, 2.2);
}

/* ---------------- daily challenge (Opslagstavlen) ---------------- */
const dayOffset = n => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d); };
const dailyDone = () => G && G.dailyChallenge && G.dailyChallenge.lastCompletedDate === dayKey();
function nextMilestone() { const dc = G.dailyChallenge; return STREAK_REWARDS.find(r => !dc.claimed.includes(r.id)) || null; }
function talkBoard() {
  ensureExtras(); const dc = G.dailyChallenge, m = nextMilestone(), sk = m && m.skin ? skinById(m.skin).name : null;
  const streakTxt = `🔥 Din serie: <b>${dc.streak} dag${dc.streak === 1 ? '' : 'e'} i træk</b>${dc.bestStreak > dc.streak ? ` (rekord: ${dc.bestStreak})` : ''}.`;
  const next = m ? `<br>🎁 Ved <b>${m.streak} dage i træk</b> får du ${m.gold} guld${m.scrolls ? `, ${m.scrolls} Visdomsruller` : ''}${m.potions ? `, ${m.potions} eliksirer` : ''}${sk ? ` og udseendet <b>${esc(sk)}</b>` : ''}!` : '<br>🏆 Du har vundet alle seriens belønninger!';
  if (dailyDone()) return dialog('📋 Opslagstavlen', `Du har allerede klaret <b>Dagens Udfordring</b> i dag — flot! Kom tilbage i morgen og hold serien i gang.<br>${streakTxt}${next}`, [['Okay!', closeDialog, 'green']]);
  dialog('📋 Opslagstavlen', `<b>Dagens Udfordring:</b> 5 opgaver fra let til svær. Klarer du mindst 3, får du <b>100 guld og en Visdomsrulle</b>, og din serie vokser.<br>${streakTxt}${next}<br><span style="opacity:.8;font-size:13px">Glemmer du én dag, redder et serie-skjold din serie (højst én gang om ugen).</span>`,
    [['Start udfordringen!', () => { closeDialog(); startDaily(); }, 'green'], ['Senere', closeDialog]]);
}
function startDaily() {
  startQuiz({ title: '📋 Dagens Udfordring', total: 5, asked: 0, diffs: ['easy', 'easy', 'medium', 'medium', 'hard'], intro: '📋 <b>Dagens Udfordring!</b> 5 opgaver — klar mindst 3.', onDone: finishDaily });
}
function finishDaily(score) {
  const dc = G.dailyChallenge, today = dayKey();
  if (score < 3) { Snd.wrong(); return openReward('Næsten!', `Du fik ${score} af 5 rigtige. Du skal have mindst 3 — prøv igen, tavlen venter på dig!`); }
  if (dc.lastCompletedDate === today) return;
  const last = dc.lastCompletedDate, yesterday = last === dayOffset(-1);
  const shieldUsedRecently = dc.freezeUsedOn && Array.from({ length: 7 }, (_, i) => dayOffset(-i)).includes(dc.freezeUsedOn);
  const saved = !yesterday && last === dayOffset(-2) && dc.streak > 0 && !shieldUsedRecently;
  const streak = yesterday || saved ? dc.streak + 1 : 1;
  const ms = STREAK_REWARDS.filter(r => streak >= r.streak && !dc.claimed.includes(r.id));
  const gold = 100 + ms.reduce((a, r) => a + r.gold, 0), scrolls = 1 + ms.reduce((a, r) => a + (r.scrolls || 0), 0), potions = ms.reduce((a, r) => a + (r.potions || 0), 0);
  G.gold += gold; G.scrolls += scrolls; G.potions += potions;
  const skins = ms.map(r => r.skin).filter(Boolean); skins.forEach(s => { if (!G.ownedSkins.includes(s)) G.ownedSkins.push(s); });
  Object.assign(dc, { lastCompletedDate: today, streak, bestStreak: Math.max(dc.bestStreak || 0, streak), totalCompleted: (dc.totalCompleted || 0) + 1, claimed: [...new Set([...dc.claimed, ...ms.map(r => r.id)])], freezeUsedOn: saved ? today : dc.freezeUsedOn });
  Snd.levelUp(); saveGame();
  const lines = [`✅ ${score} af 5 rigtige!`, `🔥 Serie: <b>${streak} dag${streak === 1 ? '' : 'e'} i træk</b>${saved ? ' (reddet af dit serie-skjold!)' : ''}`, `🪙 +${gold} guld · 📜 +${scrolls}${potions ? ` · 🧪 +${potions}` : ''}`];
  skins.forEach(s => lines.push(`👕 Nyt udseende: <b>${esc(skinById(s).name)}</b>! Tag det på i Heltebogen.`));
  openReward('Dagens Udfordring klaret!', lines.join('<br>'));
}
function boardModel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  for (const x of [-0.75, 0.75]) part(body, cyl, T(0x6b3e22), x, 0.9, 0, 0.07, 1.8, 0.07);
  part(body, cube, T(0x9a6a3a), 0, 1.35, 0, 1.7, 1.0, 0.1); part(body, cube, T(0x6b3e22), 0, 1.92, 0, 1.9, 0.12, 0.22);
  const notes = [0xfff6c0, 0xffd0e0, 0xd0f0ff, 0xd8ffd0]; for (let i = 0; i < 4; i++) part(body, cube, T(notes[i]), -0.5 + i * 0.34, 1.32 + (i % 2) * 0.14, 0.06, 0.26, 0.34, 0.02, false);
  part(body, cube, B(0xe63950), 0.6, 1.66, 0.07, 0.08, 0.08, 0.02, false);
  outline(root); return { root, body };
}
function addBoard(x, z) {
  for (let k = 0; k < 40 && !freeAt(x, z, 1.2); k++) { x += rand(-2, 2); z += rand(-2, 2); }
  const H = boardModel(), y = groundY(x, z); H.root.position.set(x, y, z); H.root.rotation.y = Math.atan2(-x, 40 - z) * 0 + Math.PI * 0.1; world.add(H.root);
  const lbl = makeLabel('Opslagstavlen', { size: 36, color: '#ffd166' }); lbl.position.y = 2.75; H.root.add(lbl);
  const mark = makeLabel('!', { size: 70, color: '#ffd23f' }); mark.position.y = 3.4; H.root.add(mark);
  const sh = blobShadow(2); sh.position.set(x, y + 0.04, z); addCircle(x, z, 0.9);
  npcs.push({ kind: 'tavle', name: 'Opslagstavlen', H, x, z, mark, t: Math.random() * 6 });
}
const _buildZone = buildZone;
buildZone = function (id) {
  _buildZone(id);
  if (ZONE.id === 'groenningen') addBoard(4.5, 35.5);
  else { const [cx, cz] = ZONE.flats[0], dz = ZONE.classic ? -3 : 0; addBoard(cx + 0.6, cz + dz - 5.2); }
};
const _questMark = questMark;
questMark = function (n) { return n.kind === 'tavle' ? (dailyDone() ? '' : '!') : _questMark(n); };
const _talk = talk;
talk = function (n) { return n.kind === 'tavle' ? talkBoard() : _talk(n); };

/* ---------------- Heltebog: pets and skins ---------------- */
function petsHTML() {
  ensureExtras(); const own = Object.keys(G.pets).length;
  return `<p>Slå en zones boss for at vinde dens kæledyr. Dit valgte kæledyr følger dig og får +1 i bånd for <b style="color:#ffd166">hvert rigtigt svar</b> — jo flere, jo stærkere bonus! (${own} af ${PET_DATA.length} kæledyr)</p><div class="grid" style="margin-top:10px">` +
    PET_DATA.slice().sort((a, b) => (zoneById(a.zone) || { num: 99 }).num - (zoneById(b.zone) || { num: 99 }).num).map(p => {
      const b = G.pets[p.id], has = b !== undefined, lv = has ? petLevel(b) : 0, nxt = PET_LEVELS[lv], act = G.activePet === p.id, bo = PET_BONUS[p.bonus], z = zoneById(p.zone);
      if (!has) return `<div class="item" style="opacity:.55"><h4>❔ ${esc(p.name)}<span>${bo.icon}</span></h4><p>🔒 Besejr bossen i <b>${esc(z ? z.name : p.zone)}</b> for at vinde dette kæledyr.</p></div>`;
      const prog = nxt !== undefined ? `<div class="bar" style="height:10px"><div class="xpF" style="width:${Math.round((b - PET_LEVELS[lv - 1]) / (nxt - PET_LEVELS[lv - 1]) * 100)}%"></div></div><p style="font-size:11px">Bånd ${b} · ${nxt - b} rigtige svar til niveau ${lv + 1}</p>` : `<p style="font-size:11px">Bånd ${b} · ⭐ Højeste niveau!</p>`;
      return `<div class="item ${act ? 'eq' : ''}"><h4>🐾 ${esc(p.name)}<span>Niv. ${lv}</span></h4><p>${esc(p.desc)}</p><p>${bo.icon} +${pct(bo.per * lv)} ${bo.label}</p>${prog}${act ? '<p style="color:#7dffb0;font-weight:900">Følger dig nu</p>' : `<button class="btn tiny green" data-pet="${p.id}">Vælg</button>`}</div>`;
    }).join('') + '</div>';
}
function skinsHTML() {
  ensureExtras(); const dc = G.dailyChallenge;
  return `<p>Skift dit udseende! Nogle vinder du med <b>Dagens Udfordring</b> på Opslagstavlen (din serie: ${dc.streak} dag${dc.streak === 1 ? '' : 'e'}), andre kan du købe for guld. Du har 🪙 ${G.gold}.</p><div class="grid" style="margin-top:10px">` +
    SKIN_DATA.map(s => {
      const own = G.ownedSkins.includes(s.id), on = G.skinId === s.id;
      const btn = on ? '<p style="color:#7dffb0;font-weight:900">Har det på</p>' : own ? `<button class="btn tiny green" data-skin="${s.id}">Tag på</button>` : s.price ? `<button class="btn tiny" data-buyskin="${s.id}" ${G.gold < s.price ? 'disabled' : ''}>Køb · ${s.price} guld</button>` : `<p>🔒 ${esc(s.how)}</p>`;
      return `<div class="item ${on ? 'eq' : ''}" style="${own || s.price ? '' : 'opacity:.6'}"><h4>${SKIN_ICON[s.id] || '👕'} ${esc(s.name)}</h4>${btn}</div>`;
    }).join('') + '</div>';
}
const SKIN_ICON = { ingen: '🙂', cape: '🦸', krone: '👑', stjerner: '✨', regnbue: '🌈', solbriller: '😎', ninja: '🥷', hjerter: '💖', vinger: '🪽', isaura: '❄️', tordensky: '⛈️', flamme: '🔥', guldrustning: '🏆' };
$('bookBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || !G) return;
  if (b.dataset.pet) { G.activePet = b.dataset.pet; setPetFollower(); Snd.heal(); const p = petById(G.activePet); toast(`🐾 ${p.name} følger dig nu!`); saveGame(); renderBook(); }
  else if (b.dataset.skin) { G.skinId = b.dataset.skin; applySkin(HERO.M); Snd.shield(); toast(`👕 Du har nu ${skinById(G.skinId).name} på!`); saveGame(); renderBook(); }
  else if (b.dataset.buyskin) { const s = skinById(b.dataset.buyskin); if (G.gold < s.price || G.ownedSkins.includes(s.id)) return; G.gold -= s.price; G.ownedSkins.push(s.id); G.skinId = s.id; applySkin(HERO.M); Snd.coin(); Snd.levelUp(); toast(`👕 Du købte ${s.name}!`); saveGame(); renderBook(); }
});

// the title screen was drawn before this file loaded: draw it again so saved pets and skins are read
if (typeof state !== 'undefined' && state === 'title') goTitle();
