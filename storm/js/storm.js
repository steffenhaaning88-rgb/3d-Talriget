'use strict';
/* ==========================================================================
   MONSTERSTORMEN — wave-shooter.
   The hero guards Regnestavens magic barrier in the middle of the arena.
   Monsters walk in from portals; every correct answer fires at them.
   ========================================================================== */
const ARENA_R = 24, BARRIER_R = 3.9, WAVES = 7;
const PORTAL_ANG = [0.17, 1.05, 2.09, 2.97]; // radians, measured from +x towards the back of the arena
let W = null;

const GAME = {
  id: 'storm', monsterScale: 1.3, saveKey: 'talriget_storm_v1',
  title: 'Tal-Rigets Helte: Monsterstormen', logo: 'Monsterstormen', sub: '★ Tal-Rigets Helte ★',
  intro: 'Monstrene stormer mod Regnestavens magiske barriere! Hvert rigtigt svar sender et angreb af sted — og jo flere rigtige i træk, jo flere skud. Hver 4. opgave er en ⭐ Kraftopgave, der rammer ALLE monstre.',
  help: 'Svar: klik på et svar eller tryk 1–4 · Skriv selv: tast tallet og tryk Enter · Pause: P<br>Ingen reklamer, ingen konti — alt gemmes kun i denne browser.',
  classPerk: { ridder: 'Barrieren får 2 ekstra hjerter', troldmand: 'Superangrebet giver dobbelt skade', bueskytte: 'Skyder altid én ekstra pil' },
  upgrades: [
    { id: 'kraft', em: '⚔️', name: 'Skarpere våben', desc: '+0,5 skade på hvert skud.', cost: [40, 90, 160, 260, 380] },
    { id: 'multi', em: '🎯', name: 'Flere skud', desc: 'Hvert rigtigt svar rammer ét monster mere.', cost: [120, 300] },
    { id: 'barriere', em: '🛡️', name: 'Stærkere barriere', desc: '+2 hjerter til barrieren.', cost: [50, 110, 190, 290] },
    { id: 'ladning', em: '💎', name: 'Kraft-krystaller', desc: 'Gem ét skud mere, når der ingen monstre er.', cost: [40, 100, 180] },
    { id: 'super', em: '⭐', name: 'Hyppigere superangreb', desc: 'Kraftopgaven kommer hver 3. gang i stedet for hver 4.', cost: [220] }
  ],
  kinds: {
    normal: {},
    power: { diff: 'hard', badge: '⭐ KRAFTOPGAVE · rammer alle monstre', cls: 'power' }
  },
  kindFor(n) { return n % (upLv('super') ? 3 : 4) === 0 ? 'power' : 'normal'; }
};

/* ---------------- building the arena ---------------- */
GAME.build = Z => {
  const r = mulberry(Z.seed * 31 + 7), pal = Z.pal;
  const maxB = 10 + upLv('barriere') * 2 + (G.heroClass === 'ridder' ? 2 : 0);
  W = { Z, wave: 0, state: 'intro', introT: 2.6, monsters: [], shots: [], queue: [], spawnT: 0, breakT: 0, barrier: maxB, maxB, charges: 0,
    maxC: 2 + upLv('ladning'), autoT: 0, shake: 0, domeFlash: 0, portals: [], atk: 0, aim: 0, aimT: 0, cheer: 0, hudKey: '' };

  const ground = mesh(new THREE.CircleGeometry(140, 48), T(mixHex(pal.b, 0x000000, 0.28)), 0, -0.02, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  const arena = mesh(new THREE.CircleGeometry(ARENA_R + 3, 64), T(mixHex(pal.a, 0x000000, 0.15)), 0, 0, 0); arena.rotation.x = -Math.PI / 2; arena.castShadow = false;
  // stones around the rim
  for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2; if (PORTAL_ANG.some(p => Math.abs(Math.atan2(Math.sin(a - p), Math.cos(a - p))) < 0.12)) continue; const s = mesh(decoGeo.dode, T(zcol(Z, 'wall')), Math.cos(a) * (ARENA_R + 3), 0.3, -Math.sin(a) * (ARENA_R + 3)); s.scale.set(0.9, 0.7, 0.9); s.rotation.y = a * 3; }
  // paths and portals
  PORTAL_ANG.forEach(a => {
    const len = ARENA_R - 2, p = mesh(new THREE.PlaneGeometry(3, len), T(pal.path), Math.cos(a) * (len / 2 + 3), 0.03, -Math.sin(a) * (len / 2 + 3)); p.rotation.x = -Math.PI / 2; p.rotation.z = a - Math.PI / 2; p.castShadow = false;
    const g = new THREE.Group(), px = Math.cos(a) * (ARENA_R + 1.5), pz = -Math.sin(a) * (ARENA_R + 1.5); g.position.set(px, 0, pz); g.rotation.y = a - Math.PI / 2; world.add(g);
    mesh(new THREE.BoxGeometry(0.7, 4.6, 0.7), T(zcol(Z, 'wall')), -1.9, 2.3, 0, g); mesh(new THREE.BoxGeometry(0.7, 4.6, 0.7), T(zcol(Z, 'wall')), 1.9, 2.3, 0, g);
    mesh(new THREE.BoxGeometry(4.6, 0.7, 0.8), T(zcol(Z, 'wall')), 0, 4.7, 0, g);
    const sw = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshBasicMaterial({ color: hdr(Z.ccol, 1.3), transparent: true, opacity: 0.75, side: THREE.DoubleSide })); sw.position.set(0, 2.3, 0); g.add(sw);
    glowSprite(Z.ccol, 6, 0.6, g).position.set(0, 2.3, 0);
    W.portals.push({ a, x: px, z: pz, sw });
  });
  // props outside the arena
  for (let i = 0, k = 0; i < 70 && k < 300; k++) { const a = r() * Math.PI * 2, d = ARENA_R + 6 + r() * 36; if (PORTAL_ANG.some(p => Math.abs(Math.atan2(Math.sin(a - p), Math.cos(a - p))) < 0.2) && d < ARENA_R + 14) continue; prop(Z, Math.cos(a) * d, -Math.sin(a) * d, 0.9 + r() * 1.1, r); i++; }
  // centre platform, rune ring and barrier dome
  mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.5, 28), T(0x9a96a8), 0, 0.25, 0);
  const rune = new THREE.Mesh(new THREE.RingGeometry(BARRIER_R - 0.25, BARRIER_R, 48), new THREE.MeshBasicMaterial({ color: hdr(0x7fd3ff, 1.2), transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); rune.rotation.x = -Math.PI / 2; rune.position.y = 0.06; world.add(rune);
  W.dome = new THREE.Mesh(new THREE.SphereGeometry(BARRIER_R, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7fd3ff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  world.add(W.dome);
  // the staff (Regnestaven) behind the hero
  const staff = new THREE.Group(); staff.position.set(0, 0.5, -1.6); world.add(staff);
  mesh(decoGeo.cyl, T(0x8a5a3a), 0, 1.3, 0, staff).scale.set(0.12, 2.6, 0.12);
  W.gem = mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshBasicMaterial({ color: hdr(Z.ccol, 2) }), 0, 2.9, 0, staff); glowSprite(Z.ccol, 2.6, 0.8, staff).position.set(0, 2.9, 0);
  // hero
  W.H = heroModel(G.heroClass); W.H.root.scale.setScalar(1.45); W.H.root.position.set(0, 0.5, 0.3); world.add(W.H.root);
  blobShadow(1.2).position.set(0, 0.52, 0.3);
  $('nextWave').classList.add('hidden'); hud();
  banner(`Zone ${Z.num}`, Z.name, 2.4);
};
GAME.cleanup = () => { W = null; $('nextWave').classList.add('hidden'); $('charges').innerHTML = ''; };

/* ---------------- waves ---------------- */
function startWave(n) {
  const Z = W.Z; W.wave = n; W.state = 'wave'; W.queue = []; W.spawnT = 1.2; $('nextWave').classList.add('hidden');
  const base = 1 + Math.floor((Z.num - 1) / 6) * 0.5;
  if (n < WAVES) {
    const cnt = 3 + n + Math.floor(Z.num / 5);
    for (let i = 0; i < cnt; i++) { const tough = n >= 2 && Math.random() < 0.15 + n * 0.06; W.queue.push({ type: tough ? Z.enemies[1] : Z.enemies[0], hp: (tough ? base + 1 : base) + (n >= 5 ? 0.5 : 0), tough }); }
    W.gap = Math.max(2.4, 5.2 - n * 0.32 - Z.num * 0.03) * (Z.num <= 2 ? 1.4 : Z.num <= 4 ? 1.2 : 1);
    banner(`Bølge ${n} af ${WAVES}`, n === 1 ? 'Svar rigtigt for at skyde!' : '', 1.8); Snd.whoosh();
  } else {
    W.queue.push({ type: Z.boss, hp: Math.round(6 + Z.num * 1.0), boss: true });
    const esc = 4 + Math.floor(Z.num / 6); for (let i = 0; i < esc; i++) W.queue.push({ type: Z.enemies[i % 2], hp: base + (i % 2), tough: i % 2 === 1 });
    W.gap = Math.max(4, 7 - Z.num * 0.05);
    const B = MONSTERS[Z.boss]; banner(B.name, B.intro, 4); Snd.roar(); flashScreen(0.3);
  }
  hud();
}
function spawn(e) {
  const p = e.boss ? W.portals[1 + (Math.random() * 2 | 0)] : pick(W.portals), m = makeMonster(e.type, p.x, p.z);
  m.hp = m.maxHp = e.hp; m.ang = p.a; m.r = ARENA_R + 1.5; m.seed = rand(0, 9); m.pending = 0; m.tough = !!e.tough; m.atkT = 2;
  m.speed = e.boss ? 0.45 : (0.5 + 0.2 * (MONSTERS[e.type].speed || 2)) * (1 + (W.Z.num - 1) * 0.012);
  setBar(m.bar, 1); W.monsters.push(m); burst(p.x, 2.3, p.z, 14, [W.Z.ccol, 0xffffff], 4); Snd.squeak();
}
function waveDone() {
  if (W.wave >= WAVES) {
    const f = W.barrier / W.maxB, stars = f >= 0.8 ? 3 : f >= 0.45 ? 2 : 1;
    W.state = 'won'; W.cheer = 3; banner('Sejr!', `${W.Z.name} er reddet`, 2.5); burst(0, 3, 0, 90, GLIT, 10, 4, 1.6);
    endRun(true, stars, `<div>🛡️ Barrieren: ${W.barrier} af ${W.maxB} hjerter</div>`); return;
  }
  W.state = 'break'; W.breakT = 14; W.cheer = 1.2;
  if (W.barrier < W.maxB) { W.barrier++; fxRing(0, 0.6, 0, BARRIER_R + 1, 0x7fffb0, 0.7); Snd.heal(); }
  banner(`Bølge ${W.wave} klaret!`, W.barrier < W.maxB ? 'Barrieren fik 1 hjerte tilbage' : 'Godt regnet!', 2);
  show('nextWave', true); hud();
}
GAME.wire = () => { $('nextWave').onclick = () => { if (W && W.state === 'break') { Snd.click(); startWave(W.wave + 1); } }; };
GAME.onKey = e => { if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyN') && W && W.state === 'break' && Q.phase !== 'review') startWave(W.wave + 1); };

/* ---------------- attacking ---------------- */
const heroDmg = () => 1 + upLv('kraft') * 0.5;
function targets(n) {
  return W.monsters.filter(m => !m.dead && m.hp - m.pending > 0.001 && m.r < ARENA_R + 0.5).sort((a, b) => (a.r - (a.boss ? 3 : 0)) - (b.r - (b.boss ? 3 : 0))).slice(0, n);
}
const shotGeo = {
  ridder: new THREE.TorusGeometry(0.55, 0.09, 6, 18, Math.PI), orb: new THREE.SphereGeometry(0.32, 12, 8),
  shaft: new THREE.CylinderGeometry(0.04, 0.04, 1.1, 5), tip: new THREE.ConeGeometry(0.1, 0.28, 6)
};
function shotMesh(cls, big) {
  const g = new THREE.Group(), k = big ? 1.6 : 1;
  if (cls === 'ridder') { mesh(shotGeo.ridder, new THREE.MeshBasicMaterial({ color: hdr(0xffd166, 1.6), side: THREE.DoubleSide }), 0, 0, 0, g, false).scale.setScalar(k); glowSprite(0xffd166, 1.6 * k, 0.7, g); }
  else if (cls === 'troldmand') { mesh(shotGeo.orb, new THREE.MeshBasicMaterial({ color: hdr(0x9fe8ff, 2) }), 0, 0, 0, g, false).scale.setScalar(k); glowSprite(0x7fd3ff, 2 * k, 0.9, g); }
  else { const a = new THREE.Group(); a.rotation.x = Math.PI / 2; g.add(a); mesh(shotGeo.shaft, T(0x9a6a2a), 0, 0, 0, a, false); mesh(shotGeo.tip, new THREE.MeshBasicMaterial({ color: hdr(0xff3b6b, 1.4) }), 0, 0.62, 0, a, false); a.scale.setScalar(k); }
  world.add(g); return g;
}
function fire(m, dmg, sky = false, delay = 0) {
  m.pending += dmg; const cls = G.heroClass;
  const from = sky ? new THREE.Vector3(m.x + rand(-2, 2), 16, m.z + rand(-2, 2)) : new THREE.Vector3(Math.sin(W.aim) * 0.6, 1.8, 0.3 + Math.cos(W.aim) * 0.6);
  const d = Math.hypot(m.x - from.x, m.z - from.z);
  W.shots.push({ g: shotMesh(cls, sky), from, m, t: -delay, dur: sky ? 0.55 : clamp(d / (cls === 'troldmand' ? 17 : 24), 0.25, 1.4), arc: sky ? 0 : cls === 'bueskytte' ? 2.5 + d * 0.08 : 0.6, dmg, sky, cls });
  if (!sky) { W.aim = Math.atan2(m.x, m.z - 0.3); W.atk = 0.3; delay ? null : (cls === 'ridder' ? Snd.sword() : cls === 'troldmand' ? Snd.magic() : Snd.arrow()); }
}
function volley(n, dmg) {
  const ts = targets(n); let fired = 0;
  ts.forEach((m, i) => { fire(m, dmg, false, i * 0.09); fired++; });
  const rest = n - fired; if (rest > 0 && fired === 0) addCharge(1); return fired;
}
function addCharge(n) { const before = W.charges; W.charges = Math.min(W.maxC, W.charges + n); if (W.charges > before) { Snd.coin(); fxRing(0, 0.6, 0, 2, Z_col(), 0.5); } hud(); }
const Z_col = () => W ? W.Z.ccol : 0xffffff;
function superAttack() {
  const all = W.monsters.filter(m => !m.dead);
  if (!all.length) { addCharge(2); toast('Ingen monstre lige nu — 2 kraft-krystaller gemt!', 'info'); return; }
  const dmg = heroDmg() * (G.heroClass === 'troldmand' ? 2 : 1);
  banner('⭐ Superangreb!', G.heroClass === 'ridder' ? 'Sværdregn!' : G.heroClass === 'troldmand' ? 'Meteorregn!' : 'Pileregn!', 1.3);
  flashScreen(0.35); Snd.magic(); W.atk = 0.5; W.H.root.position.y = 0.5;
  all.forEach((m, i) => fire(m, dmg, true, i * 0.07));
}
GAME.onCorrect = (q, kind, streak) => {
  if (!W || W.state === 'won' || RUN.over) return;
  if (kind === 'power') { superAttack(); return; }
  const n = 1 + upLv('multi') + (G.heroClass === 'bueskytte' ? 1 : 0) + (streak >= 3 ? 1 : 0) + (streak >= 6 ? 1 : 0);
  if (streak === 3 || streak === 6) toast(`🔥 ${streak} i træk — nu skyder du ${n} gange!`);
  volley(n, heroDmg());
};
GAME.onWrong = () => { if (!W) return; emit(0, 2, 0.3, 0, 1, 0, 0x888888, 0.6, 0); W.H.head.rotation.z = 0.3; };

/* ---------------- per-frame update ---------------- */
GAME.update = (dt, rdt) => {
  if (!W) return; const Z = W.Z;
  if (!RUN.over) {
    if (W.state === 'intro') { W.introT -= dt; if (W.introT <= 0) startWave(1); }
    else if (W.state === 'wave') {
      W.spawnT -= dt * tempo();
      if (W.queue.length && W.spawnT <= 0) { spawn(W.queue.shift()); W.spawnT = W.gap * rand(0.8, 1.15); }
      if (!W.queue.length && !W.monsters.length) waveDone();
    } else if (W.state === 'break') {
      W.breakT -= rdt; $('nextWave').innerHTML = `Næste bølge ▶ <small style="font-size:12px;opacity:.85">starter om ${Math.ceil(Math.max(0, W.breakT))} sek. · Enter</small>`;
      if (W.breakT <= 0) startWave(W.wave + 1);
    }
  }
  // monsters
  for (let i = W.monsters.length - 1; i >= 0; i--) {
    const m = W.monsters[i];
    if (m.dead) { if (dyingMonster(m, dt)) W.monsters.splice(i, 1); continue; }
    const stopR = m.boss ? BARRIER_R + 2 : BARRIER_R + 0.3; let moving = 0;
    if (!RUN.over && m.r > stopR) { m.r = Math.max(stopR, m.r - m.speed * tempo() * dt); moving = 1; }
    const wob = Math.sin(m.t * 0.7 + m.seed) * 0.16 * clamp((m.r - BARRIER_R) / 10, 0, 1), a = m.ang + wob, ox = m.x, oz = m.z;
    m.x = Math.cos(a) * m.r; m.z = -Math.sin(a) * m.r;
    placeMonster(m, moving ? m.x - ox : -m.x, moving ? m.z - oz : -m.z, moving ? 1 : 0.3, dt);
    if (RUN.over) continue;
    if (m.r <= stopR + 0.001) {
      if (m.boss) { m.atkT -= dt; if (m.atkT <= 0) { m.atkT = 5 / tempo(); hitBarrier(1 + Math.floor(Z.num / 10), m); m.M.body.position.z = 0.6; } }
      else { hitBarrier(1, m); m.dead = true; m.dieT = 0.3; burst(m.x, 1, m.z, 16, [0x7fd3ff, 0xffffff], 4); }
    }
  }
  // shots
  for (let i = W.shots.length - 1; i >= 0; i--) {
    const s = W.shots[i]; s.t += dt; if (s.t < 0) { s.g.visible = false; continue; }
    if (s.t < dt && !s.sky) s.from.set(Math.sin(W.aim) * 0.6, 1.8, 0.3 + Math.cos(W.aim) * 0.6);
    s.g.visible = true; const k = Math.min(1, s.t / s.dur), m = s.m, tx = m.x, ty = s.sky ? 0.9 : 1.1 * (m.M.scale || 1), tz = m.z;
    const x = lerp(s.from.x, tx, k), y = lerp(s.from.y, ty, k) + Math.sin(Math.PI * k) * s.arc, z = lerp(s.from.z, tz, k);
    const px = s.g.position.x, py = s.g.position.y, pz = s.g.position.z; s.g.position.set(x, y, z);
    if (s.cls === 'ridder') s.g.rotation.set(Math.PI / 2, 0, GT * 18); else s.g.lookAt(x + (x - px), y + (y - py), z + (z - pz));
    if (Math.random() < 0.7) emit(x, y, z, rand(-0.3, 0.3), rand(-0.3, 0.3), rand(-0.3, 0.3), s.cls === 'ridder' ? 0xffd166 : s.cls === 'troldmand' ? 0x9fe8ff : 0xffffff, 0.35, 0);
    if (k >= 1) {
      world.remove(s.g); W.shots.splice(i, 1); m.pending = Math.max(0, m.pending - s.dmg);
      if (!m.dead) {
        fxBall(tx, ty, tz, s.sky ? 1.4 : 0.9, s.cls === 'troldmand' ? 0x7fd3ff : 0xffd166, 0.3); hitStop(0.03);
        if (hurtMonster(m, s.dmg, s.sky ? '#e0b0ff' : '#fff')) { const c = m.boss ? 15 + Z.num : m.tough ? 2 : 1; addCoins(c, m.x, m.z); if (m.boss) W.queue.length = Math.min(W.queue.length, 0); }
      }
    }
  }
  // stored charges fire automatically
  W.autoT -= dt;
  if (W.charges > 0 && W.autoT <= 0 && W.state !== 'won') { const t = targets(1); if (t.length) { fire(t[0], heroDmg()); W.charges--; W.autoT = 0.45; hud(); } }
  animateWorld(dt);
  hud();
};
function hitBarrier(n, m) {
  W.barrier = Math.max(0, W.barrier - n); W.domeFlash = 1; W.shake = 0.5; Snd.hurt(); flashScreen(0.2);
  floatText(m.x * 0.6, 2.5, m.z * 0.6, '−' + n + ' ❤', '#ff8fa3', 26);
  if (W.barrier <= 0) {
    W.state = 'lost'; burst(0, 2, 0, 120, [0x7fd3ff, 0xffffff, 0x9fe8ff], 10); Snd.shieldBreak(); W.dome.visible = false;
    endRun(false, 0, `<div>Du nåede til bølge ${W.wave} af ${WAVES}</div>`);
  }
  hud();
}
function animateWorld(dt) {
  const H = W.H; animateBody(H, GT, 0, dt);
  W.atk = Math.max(0, W.atk - dt);
  const ry = H.root.rotation.y, d = Math.atan2(Math.sin(W.aim - ry), Math.cos(W.aim - ry)); H.root.rotation.y = ry + d * Math.min(1, dt * 10);
  if (W.atk > 0) { const k = Math.sin(W.atk / 0.3 * Math.PI); H.arms[1].rotation.x = -2.2 * k; if (G.heroClass === 'bueskytte') H.arms[0].rotation.x = -1.5 * k; }
  H.head.rotation.z *= Math.pow(0.02, dt);
  if (W.cheer > 0) { W.cheer -= dt; H.root.position.y = 0.5 + Math.abs(Math.sin(GT * 9)) * 0.6; H.arms[0].rotation.z = 2.6; H.arms[1].rotation.z = -2.6; }
  else { H.root.position.y = 0.5; H.arms[0].rotation.z = 0; H.arms[1].rotation.z = 0; }
  if (H.cape) H.cape.rotation.x = 0.15 + Math.sin(GT * 3) * 0.08;
  W.gem.rotation.y += dt * 1.5; W.gem.position.y = 2.9 + Math.sin(GT * 2) * 0.12;
  W.domeFlash = Math.max(0, W.domeFlash - dt * 2.5);
  W.dome.material.opacity = 0.1 + W.domeFlash * 0.35 + (W.barrier / W.maxB) * 0.05; W.dome.material.color.setHex(W.domeFlash > 0.2 ? 0xff6b81 : 0x7fd3ff);
  W.portals.forEach((p, i) => { p.sw.rotation.z += dt * 2; p.sw.scale.setScalar(1 + Math.sin(GT * 3 + i) * 0.06); });
  // camera
  const asp = camera.aspect, far = asp < 1.25 ? Math.pow(1.25 / asp, 1.12) : 1, sh = W.shake > 0 ? W.shake * 0.4 : 0; W.shake = Math.max(0, W.shake - dt * 2);
  camera.position.set(Math.sin(GT * 0.15) * 1.2 + rand(-sh, sh), 31 * far, 15 * far + rand(-sh, sh)); camera.lookAt(0, 0, -0.5 - (far - 1) * 3);
}
GAME.onResize = () => { };

/* ---------------- HUD ---------------- */
function hud() {
  if (!W) return;
  const key = [W.barrier, W.maxB, W.wave, W.state, W.charges, RUN && RUN.coins, W.monsters.length, W.queue.length].join('|'); if (key === W.hudKey) return; W.hudKey = key;
  $('waveT').textContent = W.state === 'intro' ? 'Gør dig klar…' : W.wave >= WAVES ? `👑 Boss-bølge!` : `Bølge ${W.wave} af ${WAVES}${W.state === 'break' ? ' · pause' : ''}`;
  $('hearts').innerHTML = W.maxB <= 14 ? '❤️'.repeat(W.barrier) + '🖤'.repeat(W.maxB - W.barrier) : `❤️ ${W.barrier} / ${W.maxB}`;
  const left = W.monsters.filter(m => !m.dead).length + W.queue.length;
  $('stats').innerHTML = `🪙 ${RUN ? RUN.coins : 0}<br><span style="font-size:14px">👾 ${left} tilbage</span>`;
  $('charges').innerHTML = W.maxC ? Array.from({ length: W.maxC }, (_, i) => `<span class="${i < W.charges ? 'on' : ''}">💎</span>`).join('') : '';
}

boot();
