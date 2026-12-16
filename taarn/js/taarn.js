'use strict';
/* ==========================================================================
   TÅRNFORSVARET — tower defense.
   Correct answers earn gold. Gold builds towers on the stone pads.
   Upgrading a tower needs a "Mester-opgave" (a hard problem).
   ========================================================================== */
const COLS = 18, ROWS = 11, TILE = 2.6, WAVES = 8;
const tx = c => (c - (COLS - 1) / 2) * TILE, tz = r => (r - (ROWS - 1) / 2) * TILE;
const LAYOUTS = [
  [[-1, 5], [4, 5], [4, 1], [9, 1], [9, 8], [14, 8], [14, 4], [18, 4]],
  [[-1, 2], [6, 2], [6, 8], [11, 8], [11, 2], [15, 2], [15, 6], [18, 6]],
  [[-1, 8], [3, 8], [3, 3], [8, 3], [8, 9], [13, 9], [13, 1], [16, 1], [16, 5], [18, 5]],
  [[-1, 1], [2, 1], [2, 9], [7, 9], [7, 4], [12, 4], [12, 9], [16, 9], [16, 3], [18, 3]],
  [[-1, 5], [3, 5], [3, 1], [7, 1], [7, 9], [11, 9], [11, 1], [15, 1], [15, 6], [18, 6]]
];
const TOWERS = {
  pil: { name: 'Pile-tårn', em: '🏹', cost: 50, range: 7.5, rate: 1.1, dmg: 1, col: 0x2f9a52, roof: 0x1f5a32, desc: 'Hurtige pile mod ét monster ad gangen' },
  magi: { name: 'Magi-tårn', em: '🔮', cost: 80, range: 6.5, rate: 0.55, dmg: 1.3, splash: 2.4, col: 0x7a3ad8, roof: 0x3a1a7a, desc: 'Magiske kugler rammer flere på én gang' },
  is: { name: 'Is-tårn', em: '❄️', cost: 60, range: 6.5, rate: 0.8, dmg: 0.4, slow: 2.2, col: 0x4fb3ff, roof: 0xe0f4ff, desc: 'Fryser monstrene, så de går langsomt' },
  kanon: { name: 'Drage-kanon', em: '🔥', cost: 120, range: 9.5, rate: 0.32, dmg: 4.5, splash: 1.6, col: 0xe63950, roof: 0x5a1a22, desc: 'Langsomt, men meget kraftigt skud' }
};
const LV = { dmg: [1, 1.6, 2.4], range: [1, 1.1, 1.2], rate: [1, 1.12, 1.25] };
const upCost = t => Math.round(TOWERS[t.kind].cost * (t.lv === 1 ? 1 : 1.5));
let W = null;

const GAME = {
  id: 'taarn', saveKey: 'talriget_taarn_v1',
  title: 'Tal-Rigets Helte: Tårnforsvaret', logo: 'Tårnforsvaret', sub: '★ Tal-Rigets Helte ★',
  intro: 'Monstrene marcherer mod borgen! Regn opgaver for at tjene guld, og byg tårne langs stien. Vil du opgradere et tårn, skal du klare en 🔧 Mester-opgave. 5 rigtige i træk kalder Tal-lynet ned over alle monstre!',
  help: 'Klik på et stenfelt for at bygge · Klik på et tårn for at opgradere eller sælge · Svar: klik eller tryk 1–4 · ⏩ Hurtig frem: F · Pause: P<br>Ingen reklamer, ingen konti — alt gemmes kun i denne browser.',
  classPerk: { ridder: 'Borgen starter med 3 ekstra liv', troldmand: 'Magi-tårne giver 25 % mere skade', bueskytte: 'Pile-tårne skyder 25 % hurtigere' },
  upgrades: [
    { id: 'guld', em: '💰', name: 'Skattekiste', desc: '+40 guld, når en zone starter.', cost: [40, 90, 160, 250] },
    { id: 'rente', em: '🧮', name: 'Regne-bonus', desc: '+2 guld for hvert rigtigt svar.', cost: [60, 140, 240] },
    { id: 'skarp', em: '⚔️', name: 'Skarpere tårne', desc: 'Alle tårne giver 10 % mere skade.', cost: [50, 110, 180, 270, 380] },
    { id: 'liv', em: '🏰', name: 'Tykkere mure', desc: 'Borgen får 3 ekstra liv.', cost: [50, 120, 210] },
    { id: 'lyn', em: '⚡', name: 'Stærkere Tal-lyn', desc: 'Tal-lynet (5 i træk) giver 50 % mere skade.', cost: [80, 180, 300] }
  ],
  kinds: {
    normal: {},
    gold: { diff: 'hard', badge: '💰 GULDOPGAVE · +35 guld', cls: 'gold' },
    upgrade: { diff: 'hard', badge: '🔧 MESTER-OPGAVE · opgrader dit tårn', cls: 'upgrade' }
  },
  kindFor(n) { return n % 5 === 0 ? 'gold' : 'normal'; },
  speedMul: () => (W && W.fast ? 2 : 1)
};

/* ---------------- map ---------------- */
function expandPath(L) {
  const tiles = [];
  for (let i = 0; i < L.length - 1; i++) {
    let [c, r] = L[i]; const [c2, r2] = L[i + 1], dc = Math.sign(c2 - c), dr = Math.sign(r2 - r);
    while (c !== c2 || r !== r2) { tiles.push([c, r]); c += dc; r += dr; }
  }
  tiles.push(L[L.length - 1]); return tiles;
}
function pathPos(d) {
  const P = W.pts; let i = 0; while (i < W.cum.length - 2 && d > W.cum[i + 1]) i++;
  const a = P[i], b = P[i + 1], seg = W.cum[i + 1] - W.cum[i], k = seg ? clamp((d - W.cum[i]) / seg, 0, 1) : 0;
  return { x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k), dx: b[0] - a[0], dz: b[1] - a[1] };
}
GAME.build = Z => {
  const r = mulberry(Z.seed * 53 + 11), pal = Z.pal, L = LAYOUTS[(Z.num - 1) % LAYOUTS.length];
  W = { Z, wave: 0, state: 'build', gold: 100 + upLv('guld') * 40, lives: 15 + upLv('liv') * 3 + (G.heroClass === 'ridder' ? 3 : 0), monsters: [], towers: [], shots: [], bolts: [],
    queue: [], spawnT: 0, fast: false, pads: [], click: [], sel: null, cheer: 0, hudKey: '' };
  W.maxLives = W.lives;
  W.pts = L.map(([c, rr]) => [tx(c), tz(rr)]); W.pts[0][0] -= TILE; W.pts[W.pts.length - 1][0] += TILE * 0.6;
  W.cum = [0]; for (let i = 1; i < W.pts.length; i++) W.cum.push(W.cum[i - 1] + Math.hypot(W.pts[i][0] - W.pts[i - 1][0], W.pts[i][1] - W.pts[i - 1][1]));
  W.len = W.cum[W.cum.length - 1];
  const path = new Set(expandPath(L).map(([c, rr]) => c + ',' + rr)), isPath = (c, rr) => path.has(c + ',' + rr);

  const ground = mesh(new THREE.PlaneGeometry(260, 260), T(mixHex(pal.b, 0x000000, 0.28)), 0, -0.02, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  const field = mesh(new THREE.BoxGeometry(COLS * TILE + 2, 0.3, ROWS * TILE + 2), T(mixHex(pal.a, 0x000000, 0.15)), 0, -0.14, 0); field.castShadow = false;
  const pathMat = T(mixHex(pal.path, 0x8a5a20, 0.25)), fieldCol = mixHex(pal.a, 0x000000, 0.15), lum = new THREE.Color(fieldCol).getHSL({}).l, padMat = T(lum > 0.45 ? mixHex(fieldCol, 0x4a4038, 0.45) : mixHex(fieldCol, 0xd8d0e0, 0.55));
  for (let c = -1; c <= COLS; c++) for (let rr = 0; rr < ROWS; rr++) {
    const x = tx(c), z = tz(rr);
    if (isPath(c, rr)) continue;
    if (c < 0 || c >= COLS) continue;
    let near = false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && isPath(c + a, rr + b)) near = true;
    if (near) {
      const pad = mesh(new THREE.BoxGeometry(TILE * 0.8, 0.2, TILE * 0.8), padMat, x, 0.1, z); pad.castShadow = false; pad.receiveShadow = false;
      pad.userData = { pad: true, c, r: rr, x, z }; W.pads.push(pad); W.click.push(pad);
    } else if (r() < 0.3) prop(Z, x + rand(-0.4, 0.4), z + rand(-0.4, 0.4), 0.5 + r() * 0.35, r);
  }
  // the path: one long slab per straight piece (no seams between tiles)
  for (let i = 0; i < L.length - 1; i++) {
    const [c1, r1] = L[i], [c2, r2] = L[i + 1], x1 = tx(Math.min(c1, c2)), x2 = tx(Math.max(c1, c2)), z1 = tz(Math.min(r1, r2)), z2 = tz(Math.max(r1, r2));
    const p = mesh(new THREE.BoxGeometry(x2 - x1 + TILE, 0.1, z2 - z1 + TILE), pathMat, (x1 + x2) / 2, 0.03 + (i % 2) * 0.004, (z1 + z2) / 2); p.castShadow = false;
  }
  // props around the field
  for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 120, z = (r() - 0.5) * 90; if (Math.abs(x) < COLS * TILE / 2 + 4 && Math.abs(z) < ROWS * TILE / 2 + 3) continue; prop(Z, x, z, 0.9 + r() * 1.2, r); }
  // portal
  const s0 = W.pts[0], pg = new THREE.Group(); pg.position.set(s0[0], 0, s0[1]); pg.rotation.y = Math.PI / 2; world.add(pg);
  mesh(new THREE.BoxGeometry(0.6, 4, 0.6), T(zcol(Z, 'wall')), -1.6, 2, 0, pg); mesh(new THREE.BoxGeometry(0.6, 4, 0.6), T(zcol(Z, 'wall')), 1.6, 2, 0, pg); mesh(new THREE.BoxGeometry(3.8, 0.6, 0.7), T(zcol(Z, 'wall')), 0, 4.1, 0, pg);
  W.swirl = new THREE.Mesh(new THREE.CircleGeometry(1.35, 32), new THREE.MeshBasicMaterial({ color: hdr(Z.ccol, 1.3), transparent: true, opacity: 0.75, side: THREE.DoubleSide })); W.swirl.position.y = 2; pg.add(W.swirl); glowSprite(Z.ccol, 5, 0.6, pg).position.y = 2;
  // castle
  const e = W.pts[W.pts.length - 1], cg = new THREE.Group(); cg.position.set(e[0] + 2.2, 0, e[1]); world.add(cg); W.castle = cg;
  const wallM = T(0xd8d0c0), roofM = T(0xe63950);
  mesh(new THREE.BoxGeometry(3.6, 3, 4.4), wallM, 0, 1.5, 0, cg);
  [[-1.6, -2], [-1.6, 2], [1.6, -2], [1.6, 2]].forEach(([x, z]) => { mesh(new THREE.CylinderGeometry(0.75, 0.85, 4.4, 10), wallM, x, 2.2, z, cg); mesh(new THREE.ConeGeometry(1, 1.6, 10), roofM, x, 5.2, z, cg); });
  mesh(new THREE.BoxGeometry(0.3, 2, 1.6), T(0x6b3e22), -1.82, 1, 0, cg);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 5), T(0x6b3e22), 0, 4.1, 0, cg); W.flag = mesh(new THREE.PlaneGeometry(1.1, 0.7), T(0xffd166, { side: THREE.DoubleSide }), 0.55, 4.8, 0, cg);
  W.H = heroModel(G.heroClass); W.H.root.position.set(e[0] + 0.6, 0, e[1] + 2.6); W.H.root.rotation.y = -Math.PI / 2; world.add(W.H.root); blobShadow(1.1).position.set(e[0] + 0.6, 0.03, e[1] + 2.6);
  // range ring
  W.ring = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }));
  W.ring.rotation.x = -Math.PI / 2; W.ring.visible = false; world.add(W.ring);
  W.ringFill = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false })); W.ringFill.rotation.x = -Math.PI / 2; W.ringFill.visible = false; world.add(W.ringFill);
  $('bSpeed').classList.remove('on');
  readyForWave(); banner(`Zone ${Z.num}`, `${Z.name} — byg dine første tårne på stenfelterne`, 3);
};
GAME.cleanup = () => { W = null; closeMenu(); $('nextWave').classList.add('hidden'); $('charges').innerHTML = ''; };

/* ---------------- waves ---------------- */
function readyForWave() { W.state = 'build'; show('nextWave', true); $('nextWave').innerHTML = `Start bølge ${W.wave + 1} af ${WAVES} ▶ <small style="font-size:12px;opacity:.85">${isTouch ? 'byg først, hvis du vil' : 'Enter · byg først, hvis du vil'}</small>`; hud(); }
function startWave() {
  if (!W || W.state !== 'build') return;
  const Z = W.Z, n = ++W.wave, hpBase = (2.4 + n * 0.95) * (1 + (Z.num - 1) * 0.21);
  W.state = 'wave'; W.queue = []; W.spawnT = 0.5; show('nextWave', false);
  if (n < WAVES) {
    const cnt = 5 + Math.round(n * 1.2) + Math.floor(Z.num / 6);
    for (let i = 0; i < cnt; i++) { const tough = n >= 2 && Math.random() < 0.15 + n * 0.07; W.queue.push({ type: tough ? Z.enemies[1] : Z.enemies[0], hp: hpBase * (tough ? 1.7 : 1), tough }); }
    W.gap = Math.max(0.85, 1.7 - n * 0.06);
    banner(`Bølge ${n} af ${WAVES}`, '', 1.6); Snd.whoosh();
  } else {
    W.queue.push({ type: Z.boss, hp: hpBase * 11, boss: true });
    const esc = 8 + Math.floor(Z.num / 4); for (let i = 0; i < esc; i++) W.queue.push({ type: Z.enemies[i % 2], hp: hpBase * (i % 2 ? 1.7 : 1), tough: i % 2 === 1 });
    W.gap = 1.6; const B = MONSTERS[Z.boss]; banner(B.name, B.intro, 4); Snd.roar(); flashScreen(0.3);
  }
  hud();
}
function spawn(e) {
  const p = W.pts[0], m = makeMonster(e.type, p[0], p[1]);
  m.hp = m.maxHp = e.hp; m.d = 0; m.tough = !!e.tough; m.pending = 0;
  m.speed = e.boss ? 0.6 : (0.75 + 0.22 * (MONSTERS[e.type].speed || 2)) * (1 + (W.Z.num - 1) * 0.01);
  setBar(m.bar, 1); W.monsters.push(m); burst(p[0], 2, p[1], 12, [W.Z.ccol, 0xffffff], 4);
}
function waveDone() {
  W.cheer = 1.5;
  if (W.wave >= WAVES) {
    const f = W.lives / W.maxLives, stars = f >= 0.9 ? 3 : f >= 0.5 ? 2 : 1;
    W.state = 'won'; W.cheer = 4; banner('Sejr!', `Borgen i ${W.Z.name} står stadig`, 2.5); burst(W.castle.position.x, 4, W.castle.position.z, 90, GLIT, 10, 4, 1.6);
    endRun(true, stars, `<div>🏰 Borgen: ${W.lives} af ${W.maxLives} liv · 🗼 ${W.towers.length} tårne</div>`); return;
  }
  const bonus = 20 + W.wave * 5; W.gold += bonus; Snd.coin();
  banner(`Bølge ${W.wave} klaret!`, `+${bonus} guld i bonus`, 2); readyForWave();
}
GAME.wire = () => {
  $('nextWave').onclick = () => { Snd.click(); closeMenu(); startWave(); };
  $('bSpeed').onclick = () => toggleFast();
  renderer.domElement.addEventListener('pointerdown', onPick);
};
function toggleFast() { if (!W) return; W.fast = !W.fast; $('bSpeed').classList.toggle('on', W.fast); toast(W.fast ? '⏩ Dobbelt fart' : '▶ Normal fart', 'info'); }
GAME.onKey = e => {
  if (!W) return;
  if (e.code === 'KeyF') toggleFast();
  else if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyN') && W.state === 'build') { closeMenu(); startWave(); }
};

/* ---------------- towers ---------------- */
const tGeo = { base: new THREE.CylinderGeometry(0.95, 1.05, 0.9, 10), body: new THREE.CylinderGeometry(0.7, 0.8, 1.6, 10), roof: new THREE.ConeGeometry(1.05, 1.1, 10), ring: new THREE.TorusGeometry(0.76, 0.07, 6, 20) };
function towerModel(t) {
  const D = TOWERS[t.kind], g = new THREE.Group(), s = 1 + (t.lv - 1) * 0.1; g.position.set(t.x, 0.2, t.z); g.scale.setScalar(s); world.add(g);
  mesh(tGeo.base, T(0xa8a2b0), 0, 0.45, 0, g); mesh(tGeo.body, T(D.col), 0, 1.7, 0, g);
  for (let i = 1; i < t.lv; i++) { const rg = mesh(tGeo.ring, new THREE.MeshBasicMaterial({ color: hdr(0xffd166, 1.4) }), 0, 1.1 + i * 0.45, 0, g, false); rg.rotation.x = Math.PI / 2; }
  const head = new THREE.Group(); head.position.y = 2.6; g.add(head);
  if (t.kind === 'pil') { mesh(tGeo.roof, T(D.roof), 0, 0.55, 0, g).position.y = 3.2; mesh(new THREE.BoxGeometry(0.9, 0.12, 0.12), T(0x8a5a2a), 0, 0.2, 0.3, head); mesh(new THREE.BoxGeometry(0.1, 0.1, 0.8), T(0x6b3e22), 0, 0.2, 0.2, head); }
  else if (t.kind === 'magi') { t.gem = mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshBasicMaterial({ color: hdr(0xc89bff, 2) }), 0, 0.9, 0, head, false); glowSprite(0xb46bff, 2.2, 0.8, head).position.y = 0.9; mesh(new THREE.CylinderGeometry(0.85, 0.7, 0.3, 10), T(D.roof), 0, 0.1, 0, head); }
  else if (t.kind === 'is') { for (let k = 0; k < 4; k++) { const c = mesh(decoGeo.cone, T(0xdff6ff, { emissive: 0x9fe8ff, emissiveIntensity: 0.35 }), Math.cos(k * 1.57) * 0.3, 0.6, Math.sin(k * 1.57) * 0.3, head); c.scale.set(0.22, 1 + (k % 2) * 0.4, 0.22); c.rotation.z = Math.cos(k * 1.57) * -0.3; c.rotation.x = Math.sin(k * 1.57) * 0.3; } }
  else { mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.5, 10), T(D.roof), 0, 0.1, 0, head); const b = mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.5, 10), T(0x2a2430), 0, 0.55, 0.45, head); b.rotation.x = Math.PI / 2 - 0.25; }
  outline(g, 1.05);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(TILE * 0.8, 4, TILE * 0.8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 2; g.add(hit); hit.userData = { tower: t }; t.g = g; t.head = head; t.hit = hit; return g;
}
const tStat = t => { const D = TOWERS[t.kind], i = t.lv - 1, sk = 1 + upLv('skarp') * 0.1, cls = (t.kind === 'magi' && G.heroClass === 'troldmand' ? 1.25 : 1);
  return { dmg: D.dmg * LV.dmg[i] * sk * cls, range: D.range * LV.range[i], rate: D.rate * LV.rate[i] * (t.kind === 'pil' && G.heroClass === 'bueskytte' ? 1.25 : 1), splash: D.splash, slow: D.slow }; };
function build(pad, kind) {
  const D = TOWERS[kind]; if (W.gold < D.cost) { Snd.wrong(); toast(`Du mangler ${D.cost - W.gold} guld — regn flere opgaver!`, 'warn'); return; }
  W.gold -= D.cost; const u = pad.userData, t = { kind, c: u.c, r: u.r, x: u.x, z: u.z, lv: 1, spent: D.cost, cd: 0.3, yaw: 0 };
  towerModel(t); W.towers.push(t); W.click.splice(W.click.indexOf(pad), 1); pad.visible = false; t.pad = pad; W.click.push(t.hit);
  Snd.chest(); burst(t.x, 1.5, t.z, 26, [D.col, 0xffffff, 0xffd166], 5); fxRing(t.x, 0.2, t.z, 2, D.col, 0.5); closeMenu(); hud();
}
function rebuildTower(t) { W.click.splice(W.click.indexOf(t.hit), 1); world.remove(t.g); towerModel(t); W.click.push(t.hit); }
function sell(t) {
  const back = Math.round(t.spent * 0.6); W.gold += back; world.remove(t.g); W.towers.splice(W.towers.indexOf(t), 1); W.click.splice(W.click.indexOf(t.hit), 1);
  t.pad.visible = true; W.click.push(t.pad); t.sold = true; Snd.coin(); floatText(t.x, 2, t.z, `+${back} 💰`, '#ffd166', 20); closeMenu(); hud();
}
function askUpgrade(t) {
  if (t.lv >= 3) return; const c = upCost(t);
  if (W.gold < c) { Snd.wrong(); toast(`Du mangler ${c - W.gold} guld — regn flere opgaver!`, 'warn'); return; }
  if (!quizForce('upgrade', t)) return; closeMenu(); toast('🔧 Løs Mester-opgaven for at opgradere!', 'info');
}

/* ---------------- picking & menus ---------------- */
const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
function onPick(e) {
  if (!W || PAUSED || !RUN || RUN.over) return;
  mv.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(mv, camera);
  const hit = ray.intersectObjects(W.click, false)[0];
  if (!hit) { closeMenu(); return; }
  Snd.click(); const u = hit.object.userData;
  if (u.tower) openTowerMenu(u.tower, e.clientX, e.clientY); else if (u.pad) openBuildMenu(hit.object, e.clientX, e.clientY);
}
function placeMenu(x, y) { const m = $('menu3d'); show('menu3d', true); const w = m.offsetWidth, h = m.offsetHeight; m.style.left = clamp(x + 14, 6, innerWidth - w - 6) + 'px'; m.style.top = clamp(y - h / 2, 6, innerHeight - h - 6) + 'px'; }
function showRing(x, z, r, col) { W.ring.visible = W.ringFill.visible = true; W.ring.position.set(x, 0.25, z); W.ringFill.position.set(x, 0.24, z); W.ring.scale.setScalar(r); W.ringFill.scale.setScalar(r); W.ring.material.color.setHex(col); W.ringFill.material.color.setHex(col); }
function openBuildMenu(pad, x, y) {
  W.sel = { pad }; const u = pad.userData;
  $('menu3d').innerHTML = `<h4>🏗 Byg et tårn</h4>${Object.entries(TOWERS).map(([k, D]) => `<div class="opt ${W.gold >= D.cost ? '' : 'no'}" data-b="${k}"><span class="em">${D.em}</span><span>${D.name}<small>${D.desc}</small></span><b>💰 ${D.cost}</b></div>`).join('')}<div style="font-size:12px;opacity:.8;margin-top:4px">Du har 💰 ${W.gold} guld. Hvert rigtigt svar giver mere!</div>`;
  placeMenu(x, y); showRing(u.x, u.z, TOWERS.pil.range, 0xffffff);
  $('menu3d').onclick = ev => { const o = ev.target.closest('[data-b]'); if (o) build(pad, o.dataset.b); };
  $('menu3d').onmouseover = ev => { const o = ev.target.closest('[data-b]'); if (o) showRing(u.x, u.z, TOWERS[o.dataset.b].range, TOWERS[o.dataset.b].col); };
}
function openTowerMenu(t, x, y) {
  W.sel = { t }; const D = TOWERS[t.kind], s = tStat(t), c = t.lv < 3 ? upCost(t) : 0, f = n => (Math.round(n * 10) / 10).toString().replace('.', ',');
  $('menu3d').innerHTML = `<h4>${D.em} ${D.name} · niveau ${t.lv}</h4><div style="font-size:13px;font-weight:800;opacity:.9">Skade ${f(s.dmg)} · Rækkevidde ${f(s.range)} · ${f(s.rate)} skud/sek.${t.kills ? ` · ${t.kills} besejret` : ''}</div>
    ${t.lv < 3 ? `<div class="opt ${W.gold >= c ? '' : 'no'}" data-a="up"><span class="em">⬆️</span><span>Opgrader til niveau ${t.lv + 1}<small>Kræver en 🔧 Mester-opgave. Svarer du forkert, bruger du intet guld.</small></span><b>💰 ${c}</b></div>` : '<div style="margin:6px 0;color:#7cf29a;font-weight:900">⭐ Fuldt opgraderet!</div>'}
    <div class="opt" data-a="sell"><span class="em">💰</span><span>Sælg tårnet<small>Du får 60 % af guldet tilbage</small></span><b>+${Math.round(t.spent * 0.6)}</b></div>`;
  placeMenu(x, y); showRing(t.x, t.z, s.range, D.col);
  $('menu3d').onmouseover = null;
  $('menu3d').onclick = ev => { const o = ev.target.closest('[data-a]'); if (!o) return; if (o.dataset.a === 'up') askUpgrade(t); else sell(t); };
}
function closeMenu() { show('menu3d', false); if (W) { W.sel = null; W.ring.visible = W.ringFill.visible = false; } }

/* ---------------- answers ---------------- */
GAME.onCorrect = (q, kind, streak, data) => {
  if (!W || RUN.over) return;
  if (kind === 'upgrade') {
    const t = data; if (!t || t.sold || t.lv >= 3) return; const c = upCost(t);
    if (W.gold < c) { toast('Rigtigt! Men du har ikke guld nok lige nu.', 'warn'); return; }
    W.gold -= c; t.spent += c; t.lv++; rebuildTower(t); Snd.levelUp(); burst(t.x, 3, t.z, 40, [0xffd166, 0xffffff, TOWERS[t.kind].col], 6); fxRing(t.x, 0.3, t.z, 2.4, 0xffd166, 0.6);
    banner('Opgraderet!', `${TOWERS[t.kind].name} er nu niveau ${t.lv}`, 1.6); hud(); return;
  }
  const g = kind === 'gold' ? 35 : 10 + Math.min(10, 2 * (streak - 1)) + upLv('rente') * 2;
  W.gold += g; Snd.coin(); floatText(W.H.root.position.x, 3, W.H.root.position.z, `+${g} 💰`, '#ffd166', 24);
  if (streak % 5 === 0) talLyn(streak);
  if (W.sel && W.sel.pad && !$('menu3d').classList.contains('hidden')) openBuildMenu(W.sel.pad, parseFloat($('menu3d').style.left) - 14, parseFloat($('menu3d').style.top) + $('menu3d').offsetHeight / 2);
  hud();
};
GAME.onWrong = (q, kind) => { if (kind === 'upgrade') toast('Intet guld brugt — prøv igen, når du er klar!', 'info'); };
function talLyn(streak) {
  const all = W.monsters.filter(m => !m.dead);
  banner('⚡ Tal-lyn!', `${streak} rigtige i træk`, 1.4); flashScreen(0.45); Snd.shieldBreak();
  if (!all.length) { W.gold += 25; toast('Ingen monstre at ramme — du får 25 guld i stedet!', 'info'); return; }
  const dmg = 3 * (1 + upLv('lyn') * 0.5) * (1 + (W.Z.num - 1) * 0.12);
  all.forEach((m, i) => W.bolts.push({ m, t: -i * 0.06, dmg }));
}

/* ---------------- update ---------------- */
const shotG = { arrow: new THREE.CylinderGeometry(0.04, 0.04, 0.8, 5), orb: new THREE.SphereGeometry(0.28, 10, 8), shard: new THREE.OctahedronGeometry(0.25), ball: new THREE.SphereGeometry(0.38, 10, 8), bolt: new THREE.CylinderGeometry(0.12, 0.25, 14, 6) };
function shoot(t, m, s) {
  const k = t.kind, from = new THREE.Vector3(t.x, 3 * t.g.scale.y, t.z), g = new THREE.Group(); world.add(g); let mat;
  if (k === 'pil') { const a = mesh(shotG.arrow, T(0xffe0a0), 0, 0, 0, g, false); a.rotation.x = Math.PI / 2; mat = 0xffffff; }
  else if (k === 'magi') { mesh(shotG.orb, new THREE.MeshBasicMaterial({ color: hdr(0xd8b0ff, 2) }), 0, 0, 0, g, false); glowSprite(0xb46bff, 1.4, 0.9, g); mat = 0xc89bff; }
  else if (k === 'is') { mesh(shotG.shard, new THREE.MeshBasicMaterial({ color: hdr(0xbfefff, 1.6) }), 0, 0, 0, g, false); mat = 0xbfefff; }
  else { mesh(shotG.ball, T(0x2a2430), 0, 0, 0, g, false); glowSprite(0xff6a1a, 1.6, 0.8, g); mat = 0xff8a3a; }
  const d = Math.hypot(m.x - t.x, m.z - t.z);
  W.shots.push({ g, from, m, t: 0, dur: clamp(d / (k === 'pil' ? 22 : k === 'kanon' ? 11 : 15), 0.12, 1.1), arc: k === 'kanon' ? 2.5 : k === 'pil' ? 0.6 : 0.3, dmg: s.dmg, splash: s.splash, slow: s.slow, col: mat, tower: t, lx: m.x, lz: m.z });
  if (k === 'pil') Snd.arrow(); else if (k === 'kanon') { Snd.hit(); burst(t.x, 3, t.z, 8, [0xff8a3a, 0x555555], 3); } else if (k === 'magi') Snd.magic(); else Snd.squeak();
}
function damage(m, dmg, tower) {
  if (hurtMonster(m, dmg, '#fff')) {
    const gold = m.boss ? 25 : m.tough ? 2 : 1; W.gold += gold; RUN.coins += m.boss ? 15 + W.Z.num : m.tough ? 2 : 1; if (tower) tower.kills = (tower.kills || 0) + 1;
    floatText(m.x, m.barY + 1, m.z, `+${gold} 💰`, '#ffd166', 16); hud();
  }
}
GAME.update = (dt, rdt) => {
  if (!W) return;
  if (!RUN.over && W.state === 'wave') {
    W.spawnT -= dt * tempo();
    if (W.queue.length && W.spawnT <= 0) { spawn(W.queue.shift()); W.spawnT = W.gap * rand(0.75, 1.2); }
    if (!W.queue.length && !W.monsters.length) waveDone();
  }
  // monsters
  for (let i = W.monsters.length - 1; i >= 0; i--) {
    const m = W.monsters[i];
    if (m.dead) { if (dyingMonster(m, dt)) W.monsters.splice(i, 1); continue; }
    if (!RUN.over) m.d += m.speed * tempo() * (m.slowT > 0 ? 0.45 : 1) * dt;
    const p = pathPos(m.d); m.x = p.x; m.z = p.z; placeMonster(m, p.dx, p.dz, RUN.over ? 0.2 : m.slowT > 0 ? 0.5 : 1, dt);
    if (!RUN.over && m.d >= W.len) {
      const n = m.boss ? 5 : 1; W.lives = Math.max(0, W.lives - n); m.dead = true; m.dieT = 0.3; Snd.hurt(); flashScreen(0.25);
      floatText(m.x, 3, m.z, `−${n} ❤`, '#ff8fa3', 28); burst(W.castle.position.x, 3, W.castle.position.z, 20, [0xff6b81, 0xffffff], 5); hud();
      if (W.lives <= 0) { W.state = 'lost'; endRun(false, 0, `<div>Du nåede til bølge ${W.wave} af ${WAVES}</div>`); }
    }
  }
  // towers
  for (const t of W.towers) {
    const s = tStat(t); t.cd -= dt;
    let best = null; for (const m of W.monsters) { if (m.dead) continue; const d = Math.hypot(m.x - t.x, m.z - t.z); if (d <= s.range && (!best || m.d > best.d)) best = m; }
    if (best) { const want = Math.atan2(best.x - t.x, best.z - t.z), dd = Math.atan2(Math.sin(want - t.yaw), Math.cos(want - t.yaw)); t.yaw += dd * Math.min(1, dt * 10); t.head.rotation.y = t.yaw; }
    if (t.gem) { t.gem.rotation.y += dt * 2; t.gem.position.y = 0.9 + Math.sin(GT * 2 + t.x) * 0.12; }
    if (best && t.cd <= 0 && !RUN.over) { t.cd = 1 / s.rate; shoot(t, best, s); }
  }
  // shots
  for (let i = W.shots.length - 1; i >= 0; i--) {
    const s = W.shots[i]; s.t += dt; const k = Math.min(1, s.t / s.dur);
    if (!s.m.dead) { s.lx = s.m.x; s.lz = s.m.z; }
    const x = lerp(s.from.x, s.lx, k), y = lerp(s.from.y, 1, k) + Math.sin(Math.PI * k) * s.arc, z = lerp(s.from.z, s.lz, k);
    const o = s.g.position.clone(); s.g.position.set(x, y, z); s.g.lookAt(x * 2 - o.x, y * 2 - o.y, z * 2 - o.z);
    if (Math.random() < 0.5) emit(x, y, z, 0, 0, 0, s.col, 0.3, 0);
    if (k >= 1) {
      world.remove(s.g); W.shots.splice(i, 1);
      if (s.splash) {
        fxBall(s.lx, 0.8, s.lz, s.splash, s.col, 0.3); burst(s.lx, 0.8, s.lz, 14, [s.col, 0xffffff], 4);
        W.monsters.forEach(m => { if (!m.dead && Math.hypot(m.x - s.lx, m.z - s.lz) <= s.splash) damage(m, m === s.m ? s.dmg : s.dmg * 0.6, s.tower); });
      } else if (!s.m.dead) { damage(s.m, s.dmg, s.tower); if (s.slow) { s.m.slowT = s.slow; fxRing(s.m.x, 0.2, s.m.z, 1, 0xbfefff, 0.4); } }
    }
  }
  // tal-lyn bolts
  for (let i = W.bolts.length - 1; i >= 0; i--) {
    const b = W.bolts[i]; b.t += dt; if (b.t < 0) continue;
    if (!b.mesh) { b.mesh = mesh(shotG.bolt, new THREE.MeshBasicMaterial({ color: hdr(0xfff6a0, 2.4), transparent: true }), b.m.x, 7, b.m.z, world, false); fxBall(b.m.x, 1, b.m.z, 1.6, 0xfff6a0, 0.35); if (!b.m.dead) damage(b.m, b.dmg, null); }
    b.mesh.material.opacity = 1 - b.t / 0.35; b.mesh.scale.x = b.mesh.scale.z = 1 - b.t / 0.35 * 0.8;
    if (b.t > 0.35) { world.remove(b.mesh); W.bolts.splice(i, 1); }
  }
  animateWorld(dt); hud();
};
function animateWorld(dt) {
  const H = W.H; animateBody(H, GT, 0, dt);
  if (W.cheer > 0) { W.cheer -= dt; H.root.position.y = Math.abs(Math.sin(GT * 9)) * 0.5; H.arms[0].rotation.z = 2.6; H.arms[1].rotation.z = -2.6; }
  else { H.root.position.y = 0; H.arms[0].rotation.z = 0; H.arms[1].rotation.z = 0; }
  W.swirl.rotation.z += dt * 2; W.flag.rotation.y = Math.sin(GT * 3) * 0.3;
  if (W.ring.visible) W.ring.material.opacity = 0.5 + Math.sin(GT * 5) * 0.2;
  const asp = camera.aspect;
  if (asp < 0.9) { const f = Math.pow(0.62 / asp, 0.9); camera.position.set(-17 * f, 44 * f, 0); camera.lookAt(4 * f, 0, 0); }   // portrait: castle at the top
  else { const far = asp < 1.7 ? Math.pow(1.7 / asp, 0.9) : 1; camera.position.set(0, 33 * far, 19 * far); camera.lookAt(0, 0, 3.6 + (far - 1) * 2); }
}

/* ---------------- HUD ---------------- */
function hud() {
  if (!W) return;
  const left = W.monsters.filter(m => !m.dead).length + W.queue.length;
  const key = [W.gold, W.lives, W.wave, W.state, left].join('|'); if (key === W.hudKey) return; W.hudKey = key;
  $('waveT').textContent = W.state === 'build' ? `Byg tårne · bølge ${W.wave + 1} af ${WAVES} er klar` : W.wave >= WAVES ? '👑 Boss-bølge!' : `Bølge ${W.wave} af ${WAVES}`;
  $('hearts').innerHTML = `🏰 ${'❤️'.repeat(Math.min(W.lives, 6))}${W.lives > 6 ? '' : ''} <b style="display:inline;color:#fff;font-size:15px">${W.lives}/${W.maxLives}</b>`;
  $('stats').innerHTML = `💰 ${W.gold} guld<br><span style="font-size:14px">👾 ${left} tilbage · 🪙 ${RUN ? RUN.coins : 0}</span>`;
}

boot();
