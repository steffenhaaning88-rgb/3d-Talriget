'use strict';

/* ============================ HERO & CAMERA ============================ */
let HERO = null, state = 'title';
const CAM = { yaw: 0, pitch: 0.42, dist: 8.5, shake: 0, punch: 0, manualT: -9, reset: false };
const BCAM = { off: 0, zoom: 1 };
if (S.follow === undefined) S.follow = true; if (S.mouseLock === undefined) S.mouseLock = false;
function camTouched() { CAM.manualT = GT; CAM.reset = false; hintUsed(); }
let hintT = 14; function hintUsed() { hintT = Math.min(hintT, 3); }
const keys = {}; const touchIn = { mx: 0, my: 0 };
function makeHero() {
  if (HERO) scene.remove(HERO.M.root);
  const M = heroModel(G.heroClass); scene.add(M.root);
  if (HERO && HERO.shadow) scene.remove(HERO.shadow);
  HERO = { M, pos: M.root.position, yaw: 0, hurt: 0, attackT: 0, lunge: 0, moving: 0, t: 0, stepT: 0, shadow: blobShadow(1.3, scene) };
}
function enterZone(id, atStart = true) {
  buildZone(id); G.currentZoneId = id;
  if (atStart || !G.pos) HERO.pos.set(ZONE.start[0], 0, ZONE.start[1] - 2); else HERO.pos.set(G.pos[0], 0, G.pos[1]);
  if (!freeAt(HERO.pos.x, HERO.pos.z, 0.5)) HERO.pos.set(ZONE.start[0], 0, ZONE.start[1] - 2);
  HERO.pos.y = groundY(HERO.pos.x, HERO.pos.z); HERO.yaw = Math.PI; CAM.yaw = 0;
  banner(`ZONE ${ZONE.num}: ${ZONE.name}`, ZONE.sub + (G.level < ZONE.rec - 2 ? ` · Anbefalet: Lvl ${ZONE.rec}` : ''), 3); setText('zNum', `ZONE ${ZONE.num}`); setText('zName', ZONE.name);
  saveGame();
}
function updateHero(dt) {
  let ix = 0, iz = 0;
  if (keys.KeyW) iz += 1; if (keys.KeyS) iz -= 1; if (keys.KeyA) ix -= 1; if (keys.KeyD) ix += 1;
  const ks = 1.9 * S.sens;
  if (keys.ArrowLeft) { CAM.yaw += ks * dt; camTouched(); } if (keys.ArrowRight) { CAM.yaw -= ks * dt; camTouched(); }
  if (keys.ArrowUp) { CAM.pitch = clamp(CAM.pitch + ks * 0.6 * dt, 0.08, 1.2); camTouched(); } if (keys.ArrowDown) { CAM.pitch = clamp(CAM.pitch - ks * 0.6 * dt, 0.08, 1.2); camTouched(); }
  if (keys.Equal || keys.NumpadAdd) CAM.dist = clamp(CAM.dist - 8 * dt, 3.5, 16); if (keys.Minus || keys.NumpadSubtract) CAM.dist = clamp(CAM.dist + 8 * dt, 3.5, 16);
  ix += touchIn.mx; iz += touchIn.my; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
  const s = Math.sin(CAM.yaw), c = Math.cos(CAM.yaw);
  const mx = -s * iz + c * ix, mz = -c * iz - s * ix, sp = (keys.ShiftLeft || keys.ShiftRight ? 8.5 : 6.2);
  HERO.moving = lerp(HERO.moving, l > 0.1 ? 1 : 0, Math.min(1, dt * 10));
  if (l > 0.1) {
    HERO.pos.x += mx * sp * dt; HERO.pos.z += mz * sp * dt;
    const ty = Math.atan2(mx, mz); let d = ty - HERO.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); HERO.yaw += d * Math.min(1, dt * 12);
    if (S.follow && GT - CAM.manualT > 1.4 && iz > 0.2) { let cd = (HERO.yaw + Math.PI) - CAM.yaw; cd = Math.atan2(Math.sin(cd), Math.cos(cd)); CAM.yaw += cd * Math.min(1, dt * 1.6 * iz); }
    HERO.stepT -= dt; if (HERO.stepT <= 0) { HERO.stepT = 0.32; Snd.step(); if (ZONE.biome !== 'volcano' && Math.random() < 0.5) emit(HERO.pos.x, HERO.pos.y + 0.1, HERO.pos.z, rand(-.5, .5), 0.6, rand(-.5, .5), ZONE.pal.path, 0.5, 3); }
  }
  resolve(HERO.pos, 0.45); HERO.pos.x = clamp(HERO.pos.x, -44, 44); HERO.pos.z = clamp(HERO.pos.z, -44, 44);
  HERO.pos.y = groundY(HERO.pos.x, HERO.pos.z);
}
function animateHero(dt) {
  const H = HERO.M; HERO.t += dt; H.root.rotation.y = HERO.yaw;
  const w = HERO.t * 9, mv = BT ? 0 : HERO.moving;
  H.legs.forEach((lg, i) => lg.rotation.x = Math.sin(w + i * Math.PI) * 0.7 * mv);
  H.body.position.y = Math.abs(Math.sin(w)) * 0.07 * mv + Math.sin(HERO.t * 2) * 0.02;
  if (HERO.attackT > 0) {
    HERO.attackT += dt; const k = HERO.attackT / 0.45;
    H.handR.rotation.x = k < 0.4 ? lerp(0, -2.6, k / 0.4) : lerp(-2.6, 0.4, Math.min(1, (k - 0.4) / 0.25));
    if (G.heroClass === 'bueskytte') { H.handL.rotation.x = -1.5; H.handR.rotation.x = -1.4; }
    if (k >= 1.2) { HERO.attackT = 0; H.handL.rotation.x = 0; }
  } else { H.arms.forEach((a, i) => a.rotation.x = Math.sin(w + (i ? 0 : Math.PI)) * 0.6 * mv); }
  if (HERO.lunge > 0 && BT) { HERO.lunge += dt; const k = HERO.lunge / 0.45, f = k < 0.5 ? k * 2 : 2 - k * 2; HERO.pos.copy(BT.homeH).addScaledVector(BT.dir, f * (BT.mon.boss ? 2.4 : 1.8)); HERO.pos.y = groundY(HERO.pos.x, HERO.pos.z) + Math.sin(Math.min(1, k) * Math.PI) * (HERO.power ? 1.2 : 0.3); if (k >= 1) { HERO.lunge = 0; HERO.pos.copy(BT.homeH); } }
  if (HERO.hurt > 0) { HERO.hurt -= dt; H.body.position.x = Math.sin(HERO.t * 70) * 0.05; } else H.body.position.x = 0;
  if (H.gem) H.gem.rotation.y += dt * 2;
  if (H.cape) H.cape.rotation.x = 0.15 + HERO.moving * 0.45 + Math.sin(HERO.t * 5) * 0.06;
  blink(H.eyes, HERO.t);
  HERO.shadow.position.set(HERO.pos.x, groundY(HERO.pos.x, HERO.pos.z) + 0.04, HERO.pos.z);
  if (CAM.reset) { let cd = (HERO.yaw + Math.PI) - CAM.yaw; cd = Math.atan2(Math.sin(cd), Math.cos(cd)); CAM.yaw += cd * Math.min(1, dt * 6); CAM.pitch = lerp(CAM.pitch, 0.38, Math.min(1, dt * 4)); if (Math.abs(cd) < 0.02) CAM.reset = false; }
}
const camTarget = new THREE.Vector3(), camPosT = new THREE.Vector3(), camLook = new THREE.Vector3();
function updateCamera(dt, snap) {
  CAM.shake = Math.max(0, CAM.shake - dt * 0.6);
  if (BT && BT.mode === 'battle') {
    const mid = HERO.pos.clone().lerp(BT.m.pos, 0.42), big = (BT.mon.boss ? 1.6 : 1) * BCAM.zoom;
    const ba = Math.atan2(BT.dir.x, BT.dir.z) + Math.PI + 0.68 + BCAM.off, rr = 5.4 * big;
    camPosT.set(HERO.pos.x + Math.sin(ba) * rr, HERO.pos.y + 3.4 * big, HERO.pos.z + Math.cos(ba) * rr);
    camTarget.copy(mid); camTarget.y += 1.6 * (BT.mon.boss ? 1.6 : 1);
    const gy = groundY(camPosT.x, camPosT.z) + 0.8; if (camPosT.y < gy) camPosT.y = gy;
  } else {
    camTarget.copy(HERO.pos); camTarget.y += 1.6;
    camPosT.set(HERO.pos.x + Math.sin(CAM.yaw) * Math.cos(CAM.pitch) * CAM.dist, HERO.pos.y + 1.6 + Math.sin(CAM.pitch) * CAM.dist, HERO.pos.z + Math.cos(CAM.yaw) * Math.cos(CAM.pitch) * CAM.dist);
    const gy = groundY(camPosT.x, camPosT.z) + 0.8; if (camPosT.y < gy) camPosT.y = gy;
  }
  const k = snap ? 1 : Math.min(1, dt * (BT ? 4 : 8));
  camera.position.lerp(camPosT, k); camLook.lerp(camTarget, snap ? 1 : Math.min(1, dt * 10));
  CAM.punch = Math.max(0, CAM.punch - dt * 4); const fovT = 60 - CAM.punch * 6; if (Math.abs(camera.fov - fovT) > 0.01) { camera.fov = fovT; camera.updateProjectionMatrix(); }
  camera.lookAt(camLook); if (CAM.shake > 0) { camera.position.x += rand(-1, 1) * CAM.shake; camera.position.y += rand(-1, 1) * CAM.shake; }
  const sd = sky.material.uniforms.sunDir.value; sun.position.set(HERO.pos.x + sd.x * 60, HERO.pos.y + sd.y * 60, HERO.pos.z + sd.z * 60); sun.target.position.copy(HERO.pos);
  sky.position.copy(camera.position); clouds.position.set(camera.position.x, 0, camera.position.z); clouds.rotation.y += dt * 0.005;
}

/* ============================ MONSTERS IN THE WORLD ============================ */
function updateMonsters(dt) {
  for (const m of monsters) {
    if (!m.alive || m.inBattle) continue;
    m.t += dt; m.calm = Math.max(0, (m.calm || 0) - dt);
    const dx = HERO.pos.x - m.pos.x, dz = HERO.pos.z - m.pos.z, d = Math.hypot(dx, dz);
    let mvx = 0, mvz = 0;
    if (m.static) {
      const near = d < 16; if (near) { const ty = Math.atan2(dx, dz); let a = ty - m.M.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); m.M.root.rotation.y += a * Math.min(1, dt * 3); }
      if (d < bossArena.r && !m.calm && !BT) { startBattle(m); continue; }
      animateBody(m.M, m.t, 0.1, dt); m.pos.y = groundY(m.pos.x, m.pos.z); m.shadow.position.set(m.pos.x, m.pos.y + 0.04, m.pos.z); continue;
    }
    const sp = (m.d.speed || 2) * (m.ghost ? 1.2 : 1);
    if (!m.calm && d < (m.ghost ? 14 : 7.5)) { mvx = dx / d * sp; mvz = dz / d * sp; if (d < 1.9 && !BT) { startBattle(m); continue; } }
    else {
      m.wander -= dt;
      if (m.wander <= 0) { m.wander = rand(2, 5); const a = rand(0, 6.28), r = rand(0, 6); m.tx = m.home.x + Math.cos(a) * r; m.tz = m.home.z + Math.sin(a) * r; }
      const wx = m.tx - m.pos.x, wz = m.tz - m.pos.z, wd = Math.hypot(wx, wz); if (wd > 0.4) { mvx = wx / wd * sp * 0.45; mvz = wz / wd * sp * 0.45; }
    }
    m.pos.x += mvx * dt; m.pos.z += mvz * dt; if (!m.ghost) resolve(m.pos, 0.5); m.pos.x = clamp(m.pos.x, -43, 43); m.pos.z = clamp(m.pos.z, -43, 43);
    m.pos.y = groundY(m.pos.x, m.pos.z);
    const mv = Math.hypot(mvx, mvz) > 0.1 ? 1 : 0; m.moving = lerp(m.moving, mv, Math.min(1, dt * 8));
    if (mv) { const ty = Math.atan2(mvx, mvz); let a = ty - m.M.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); m.M.root.rotation.y += a * Math.min(1, dt * 8); }
    animateBody(m.M, m.t, m.moving, dt);
    m.shadow.position.set(m.pos.x, m.pos.y + 0.04, m.pos.z);
  }
}

/* ============================ INTERACTION ============================ */
let nearThing = null;
function findNear() {
  nearThing = null; if (BT) return;
  let best = 2.8;
  for (const n of npcs) { const d = Math.hypot(n.x - HERO.pos.x, n.z - HERO.pos.z); if (d < best) { best = d; nearThing = { type: 'npc', n, label: n.kind === 'tavle' ? '📋 Læs Opslagstavlen' : `💬 Tal med ${n.name}` }; } }
  for (const h of healSpots) { const d = Math.hypot(h.x - HERO.pos.x, h.z - HERO.pos.z); if (d < Math.min(best, 2.6)) { best = d; nearThing = { type: 'heal', h, label: '🔥 Hvil ved bålet' }; } }
  for (const c of chests) { if (c.opened) continue; const d = Math.hypot(c.x - HERO.pos.x, c.z - HERO.pos.z); if (d < Math.min(best, 2.3)) { best = d; nearThing = { type: 'chest', c, label: '🎁 Åbn skattekisten' }; } }
  for (const p of portals) { const d = Math.hypot(p.x - HERO.pos.x, p.z - HERO.pos.z), ok = G.unlockedZones.includes(p.target); if (d < 1.5 && ok) { travelTo(p.target); return; } if (d < 3.5) { nearThing = ok ? { type: 'portal', p, label: `🌀 Rejs til ${zoneById(p.target).name}` } : { type: 'locked', p, label: `🔒 ${zoneById(p.target).name} er stadig låst! Besejr bossen først.` }; } }
}
function interact() {
  if (!nearThing || BT || uiOpen()) return;
  const t = nearThing; Snd.click();
  if (t.type === 'npc') talk(t.n);
  else if (t.type === 'chest') openChest(t.c);
  else if (t.type === 'heal') restAtFire(t.h);
  else if (t.type === 'portal') travelTo(t.p.target);
  else if (t.type === 'locked') toast(`${zoneById(t.p.target).name} er stadig låst! Besejr den forrige zones boss først.`, 'warn');
}
function travelTo(id) {
  if (!G.unlockedZones.includes(id)) return;
  Snd.portal(); burst(HERO.pos.x, HERO.pos.y + 1, HERO.pos.z, 50, [0x9fe8ff, 0xb07bff, 0xffffff]);
  closeAll(); enterZone(id, true); updateCamera(0, true);
}
function openChest(c) {
  startQuiz({ n: 1, title: 'Skattekiste', difficulty: 'medium', failEnds: true, intro: '🎁 Kisten er låst med en <b>regne-lås</b>! Svar rigtigt for at åbne den.', onDone(ok) {
    if (!ok) { toast('Låsen klikkede ikke… prøv igen!', 'warn'); return; }
    c.opened = true; G.openedChests.push(c.id); c.glow.visible = false; c.lid.rotation.x = -1.8; Snd.chest(); burst(c.x, groundY(c.x, c.z) + 1, c.z, 50, [0xffd166, 0xffffff, 0xffb02e], 5);
    const z = ZONE.num, gold = Math.round(rand(25, 45) * z), lines = [`🪙 +${gold} guld`]; G.gold += gold;
    if (Math.random() < 0.5) { G.potions++; lines.push('🧪 +1 Helbredelseseliksir'); } else { G.scrolls++; lines.push('📜 +1 Visdomsrulle'); }
    if (ZONE.material && Math.random() < 0.25) { G.materials[ZONE.material] = (G.materials[ZONE.material] || 0) + 1; lines.push(`💎 +1 ${MATERIALS[ZONE.material].name}`); }
    G.xp += 15 * z; lines.push(`⭐ +${15 * z} XP`); if (levelUps()) lines.push(`🎉 Nyt niveau! Lvl ${G.level}`);
    saveGame(); openReward('Skattekisten er åben!', lines.join('<br>'));
  } });
}

/* ---------- NPCs & quests ---------- */
function talk(n) {
  const q = G.quests, name = esc(G.name);
  if (n.kind === 'smed') return dialog('Smed Gnist', 'Velkommen til smedjen! Bedre våben og rustning gør dig stærkere — og eliksirer og Visdomsruller hjælper i svære kampe. Har du materialer fra zonerne, kan jeg også <b>fortrylle</b> dit udstyr!', [['⚒️ Åbn butikken', () => { closeDialog(); openShop(); }, 'green'], ['✨ Fortryl', () => { closeDialog(); openShop('f'); }, 'purple'], ['Farvel', closeDialog, 'blue']]);
  if (n.kind === 'koebmand') return dialog('Købmand Mynte', `Hej ${name}! Jeg rejser rundt i hele Tal-Riget med min rygsæk. Her kan du købe udstyr, eliksirer og Visdomsruller — og jeg kan <b>fortrylle</b> dit våben og din rustning med materialer, du finder hos monstrene.`, [['⚒️ Butik', () => { closeDialog(); openShop(); }, 'green'], ['✨ Fortryl', () => { closeDialog(); openShop('f'); }, 'purple'], ['Farvel', closeDialog, 'blue']]);
  if (n.kind === 'vandrer') return talkWanderer(n);
  if (n.kind === 'iris') {
    const k = G.storyProgress.crystalsCollected.length;
    const nextZ = ZONES.find(z => !G.defeatedBosses.includes('boss_' + z.id));
    if (k >= 3) { G.storyProgress.introSeen = true; return dialog('Ældste Iris', nextZ ? `Regnestaven lyser igen, ${name}! Men Regne-Rex' knuste <b>Regne-Rune</b> er spredt ud over hele riget, og nye vogtere har taget magten. Næste vogter er <b>${MONSTERS[nextZ.boss].name}</b> i <b>${nextZ.name}</b> (zone ${nextZ.num}). Snak med vandrerne i hver zone — de har opgaver til dig!` : `Du har besejret alle 30 vogtere og selv Tal-Titanen! Du er Tal-Rigets største helt, ${name}! 🌟`, [['Tak!', closeDialog, 'green']]); }
    const txt = k === 0 ? `Velkommen til Tal-Riget, ${name}! Dragen Regne-Rex har splittet Rigets Regnestav i tre Tal-Krystaller og gemt dem hos sine vogtere. Den første vogter, <b>Goble-Kongen</b>, gemmer sig for enden af stien mod syd.`
      : k < 3 ? `Flot klaret, ${name}! Du har allerede samlet ${k} ud af 3 Tal-Krystaller! Næste vogter venter i <b>${ZONES[k].name}</b>.` : `Alle Tre Tal-Krystaller er samlet! Regnestaven lyser igen — du er en sand helt, ${name}!`;
    G.storyProgress.introSeen = true; return dialog('Ældste Iris', txt, [['Tak!', closeDialog, 'green']]);
  }
  if (n.kind === 'krumme') {
    const k = q.krumme;
    if (k.status === 'available') return dialog('Bager Krumme', 'Øv, øv! Grønne monstre har spist alle mine kager! Kan du besejre <b>5 grønne monstre</b> (Plus-Slim eller Minus-Nisse)?', [['Ja, jeg hjælper!', () => { k.status = 'active'; k.greenMonsters = 0; closeDialog(); toast('Ny opgave: Besejr 5 grønne monstre', 'info'); saveGame(); }, 'green'], ['Senere', closeDialog, 'blue']]);
    if (k.status === 'active' && k.greenMonsters < 5) return dialog('Bager Krumme', `Du har besejret ${k.greenMonsters} af 5 grønne monstre. Bliv ved, helt!`, [['Okay!', closeDialog, 'green']]);
    if (k.status === 'active') return dialog('Bager Krumme', 'Tusind tak! Nu kan jeg bage igen. Her er en belønning — og et par friske eliksirer!', [['Tag imod (+80 guld, +2 🧪, +80 XP)', () => { k.status = 'done'; G.gold += 80; G.potions += 2; G.xp += 80; levelUps(); Snd.coin(); closeDialog(); saveGame(); }, 'green']]);
    return dialog('Bager Krumme', 'Kagerne er i sikkerhed takket være dig! Kig forbi igen.', [['Farvel', closeDialog, 'blue']]);
  }
  if (n.kind === 'tove') {
    const t = q.tove;
    if (t.status !== 'done') return dialog('Brobygger Tove', 'Broen til skatte-øen er gået i stykker! Hvis du hjælper mig med at regne <b>5 opgaver</b> rigtigt, kan jeg måle plankerne og bygge den igen.', [['Lad os regne!', () => { closeDialog(); startQuiz({ n: 5, title: 'Bro-opgave', difficulty: 'medium', intro: '🌉 Hjælp Tove med at måle plankerne!', onDone() { t.status = 'done'; moatFix.apply(); G.xp += 100; G.scrolls += 2; levelUps(); Snd.levelUp(); burst(moatFix.bridge.position.x, moatFix.bridge.position.y + 1, moatFix.bridge.position.z, 60); saveGame(); openReward('Broen er repareret!', '+100 XP & +2 Visdomsruller!<br>Gå over broen og find skattene på øen.'); } }); }, 'green'], ['Senere', closeDialog, 'blue']]);
    return dialog('Brobygger Tove', 'Broen holder som en klippe! Har du fundet skattene på øen?', [['Farvel', closeDialog, 'blue']]);
  }
  if (n.kind === 'birk') {
    const b = q.birk;
    if (b.status === 'available') return dialog('Skovvogter Birk', 'Talskoven er fuld af vrede Tabel-Ulve og Skov-Golemer. Vind <b>4 kampe</b> her i skoven, så skal du få en flot belønning.', [['Det klarer jeg!', () => { b.status = 'active'; b.forestWins = 0; closeDialog(); toast('Ny opgave: Vind 4 kampe i Talskoven', 'info'); saveGame(); }, 'green'], ['Senere', closeDialog, 'blue']]);
    if (b.status === 'active' && b.forestWins < 4) return dialog('Skovvogter Birk', `Du har vundet ${b.forestWins} af 4 kampe. Husk dine gangetabeller!`, [['Okay!', closeDialog, 'green']]);
    if (b.status === 'active') return dialog('Skovvogter Birk', 'Imponerende arbejde i Talskoven! Du er en sand vogter af tallene!', [['Tag imod (+150 guld, +120 XP, +1 📜)', () => { b.status = 'done'; G.gold += 150; G.xp += 120; G.scrolls++; levelUps(); Snd.coin(); closeDialog(); saveGame(); }, 'green']]);
    return dialog('Skovvogter Birk', 'Skoven er roligere nu. Tak, helt!', [['Farvel', closeDialog, 'blue']]);
  }
}
function questMark(n) {
  const q = G.quests;
  if (n.kind === 'krumme') return q.krumme.status === 'available' ? '!' : q.krumme.status === 'active' ? (q.krumme.greenMonsters >= 5 ? '?' : '…') : '';
  if (n.kind === 'tove') return q.tove.status === 'done' ? '' : '!';
  if (n.kind === 'birk') return q.birk.status === 'available' ? '!' : q.birk.status === 'active' ? (q.birk.forestWins >= 4 ? '?' : '…') : '';
  if (n.kind === 'iris') return G.storyProgress.introSeen ? '' : '!';
  if (n.kind === 'vandrer') return wanderMark();
  return '';
}
function dialog(who, txt, btns) {
  $('dWho').textContent = who; $('dTxt').innerHTML = txt;
  $('dBtns').innerHTML = ''; btns.forEach(([l, fn, cls]) => { const b = document.createElement('button'); b.className = 'btn small ' + (cls || ''); b.textContent = l; b.onclick = () => { Snd.click(); fn(); }; $('dBtns').appendChild(b); });
  show('dialog', true);
}
function closeDialog() { show('dialog', false); }

/* ============================ OVERLAYS ============================ */
const OVER = ['title', 'create', 'shop', 'map', 'book', 'settings', 'reward'];
function uiOpen() { return OVER.some(o => !$(o).classList.contains('hidden')) || !$('dialog').classList.contains('hidden'); }
function closeAll() { ['shop', 'map', 'book', 'settings'].forEach(o => show(o, false)); }
document.querySelectorAll('[data-close]').forEach(x => x.addEventListener('click', () => { Snd.click(); closeAll(); saveGame(); }));
let rewardCb = null;
function openReward(title, html, cb) { $('rwT').textContent = title; $('rwBody').innerHTML = html; show('reward', true); rewardCb = cb || null; }
function closeReward() { if ($('reward').classList.contains('hidden')) return; show('reward', false); Snd.click(); const cb = rewardCb; rewardCb = null; cb && cb(); }
$('rwOk').onclick = closeReward;
function finale() { G.storyProgress.finaleSeen = true; saveGame(); Snd.bells(); openReward('Regnestaven er hel igen! 🌟', `Alle Tre Tal-Krystaller er samlet, ${esc(G.name)}!<br>Smaragd, Safir og Rubin lyser igen i Rigets Regnestav.<br><br><span style="font-size:15px;opacity:.85">Men da Regne-Rex faldt, splintrede hans <b>Regne-Rune</b> — og stumperne fløj ud over hele riget. Nye vogtere har taget dem! Portalen til <b>Solørkenen Minus-Klit</b> er åben. Rejs videre og besejr alle 30 vogtere!</span>`); }
function finaleEmperor() { G.storyProgress.emperorFinaleSeen = true; saveGame(); Snd.bells(); openReward('Kejser Uendelig er faldet! 👑', `Stjerne-Fæstningen er befriet, ${esc(G.name)}!<br>Kejserens uendelige tal er brudt, og stjernerne lyser igen over Tal-Riget.<br><br><span style="font-size:15px;opacity:.85">Men langt ude bag stjernerne venter 20 nye zoner — fra Solsikke-Engen til <b>Tal-Rigets Tinde</b>, hvor Tal-Titanen Nulpunkt vogter det sidste stykke af Regne-Runen.</span>`); }
function finaleTitan() { G.storyProgress.titanFinaleSeen = true; saveGame(); Snd.bells(); openReward('Tal-Riget er reddet! 🌟🏆🌟', `Tal-Titanen Nulpunkt er besejret, ${esc(G.name)}!<br>Alle stumper af Regne-Runen er samlet, og hele Tal-Riget fejrer dig som den største regnehelt nogensinde.<br><br><span style="font-size:15px;opacity:.85">Du har klaret alle 30 zoner! Du kan blive ved med at træne, fortrylle dit udstyr og fange Fejl-Spøgelser.</span>`); burst(HERO.pos.x, HERO.pos.y + 2, HERO.pos.z, 120, [0xffd166, 0xff7ac8, 0x7fd3ff, 0x7dffb0], 8); }

/* ---------- shop ---------- */
let shopTab = 'w';
function openShop(tab) { closeAll(); if (tab) shopTab = tab; renderShop(); show('shop', true); }
function renderShop() {
  $('shopTabs').innerHTML = [['w', '⚔️ Våben'], ['s', '🛡️ Rustning'], ['f', '✨ Fortryl'], ['i', '🧪 Ting']].map(([k, l]) => `<div class="tab ${shopTab === k ? 'on' : ''}" data-t="${k}">${l}</div>`).join('') + `<div class="tab" style="pointer-events:none;background:none">🪙 ${G.gold}</div>`;
  let h = '';
  const hz = highestZoneNum();
  if (shopTab === 'w') h = WEAPONS[G.heroClass].map(([id, n, atk, price, req]) => { const own = G.ownedWeapons.includes(id), eq = G.weaponId === id; if (req > hz && !own) return `<div class="item" style="opacity:.5"><h4>${n}<span>+${atk} ⚔️</span></h4><p>🔒 Kan købes, når zone ${req} er åben</p></div>`; return `<div class="item ${eq ? 'eq' : ''}"><h4>${n}<span>+${atk} ⚔️</span></h4><p>${eq ? 'Udstyret' : own ? 'Du ejer dette våben' : price + ' guld'}</p>${eq ? '' : own ? `<button class="btn tiny green" data-eq="w:${id}">Udstyr</button>` : `<button class="btn tiny" data-buy="w:${id}:${price}" ${G.gold < price ? 'disabled' : ''}>Køb</button>`}</div>`; }).join('');
  else if (shopTab === 's') h = SHIELDS.map(([id, n, hp, def, price, req]) => { const own = G.ownedShields.includes(id), eq = G.shieldId === id; if (req > hz && !own) return `<div class="item" style="opacity:.5"><h4>${n}<span>+${hp} ❤️ · ${def} 🛡️</span></h4><p>🔒 Kan købes, når zone ${req} er åben</p></div>`; return `<div class="item ${eq ? 'eq' : ''}"><h4>${n}<span>+${hp} ❤️ · ${def} 🛡️</span></h4><p>${eq ? 'Udstyret' : own ? 'Du ejer denne rustning' : price + ' guld'}</p>${eq ? '' : own ? `<button class="btn tiny green" data-eq="s:${id}">Udstyr</button>` : `<button class="btn tiny" data-buy="s:${id}:${price}" ${G.gold < price ? 'disabled' : ''}>Køb</button>`}</div>`; }).join('');
  else if (shopTab === 'f') h = enchantHTML();
  else h = `<div class="item"><h4>🧪 Helbredelseseliksir<span>Du har ${G.potions}</span></h4><p>Giver 50 % liv tilbage. Kan bruges i kamp uden at regne en opgave.</p><button class="btn tiny" data-buy="p::30" ${G.gold < 30 ? 'disabled' : ''}>Køb · 30 guld</button></div>
    <div class="item"><h4>📜 Visdomsrulle<span>Du har ${G.scrolls}</span></h4><p>Giver et regnetip under en opgave og fjerner to forkerte svar.</p><button class="btn tiny" data-buy="r::45" ${G.gold < 45 ? 'disabled' : ''}>Køb · 45 guld</button></div>`;
  $('shopBody').innerHTML = h;
}
$('shopTabs').addEventListener('click', e => { const t = e.target.closest('.tab'); if (t && t.dataset.t) { shopTab = t.dataset.t; Snd.click(); renderShop(); } });
$('shopBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.ench) { startEnchant(b.dataset.ench); return; }
  if (b.dataset.eq) { const [k, id] = b.dataset.eq.split(':'); if (k === 'w') { G.weaponId = id; saveGame(); showWeapon((WEAPONS[G.heroClass].find(w => w[0] === id) || [])[1] || ''); return; } else { G.shieldId = id; heroHp(); saveGame(); showArmor((SHIELDS.find(x => x[0] === id) || [])[1] || ''); return; } heroHp(); Snd.shield(); toast(`Smed Gnist: "${G.name} er nu udstyret og klar til kamp!"`); }
  if (b.dataset.buy) { const [k, id, p] = b.dataset.buy.split(':'), price = +p; if (G.gold < price) return; G.gold -= price; Snd.coin();
    if (k === 'w') { G.ownedWeapons.push(id); G.weaponId = id; saveGame(); showWeapon((WEAPONS[G.heroClass].find(w => w[0] === id) || [])[1] || ''); return; }
    else if (k === 's') { G.ownedShields.push(id); G.shieldId = id; G.hp = heroStats().maxHp; saveGame(); showArmor((SHIELDS.find(x => x[0] === id) || [])[1] || ''); return; }
    else if (k === 'p') G.potions++; else if (k === 'r') G.scrolls++; }
  saveGame(); renderShop();
});

/* ---------- map ---------- */
function openMap() {
  closeAll();
  $('mapBody').innerHTML = ZONES.map(z => { const un = G.unlockedZones.includes(z.id), beat = G.defeatedBosses.includes('boss_' + z.id), cur = ZONE && ZONE.id === z.id;
    return `<div class="item ${cur ? 'eq' : ''}" style="${un ? '' : 'opacity:.5'}"><h4>${z.num}. ${z.name}<span>${beat ? (z.classic ? '💎' : '🏆') : un ? '' : '🔒'}</span></h4><p>${z.sub}<br>Boss: <b>${MONSTERS[z.boss].name}</b> — ${z.bossFocus}<br><small>Anbefalet: Lvl ${z.rec}${z.material ? ' · ' + MATERIALS[z.material].name : ''}</small><br>${beat ? '✅ Besejret' : un ? (z.classic ? 'Krystallen venter!' : 'Vogteren venter!') : 'Besejr den forrige zones boss først.'}</p>${un && !cur ? `<button class="btn tiny green" data-go="${z.id}">🌀 Rejs hertil</button>` : cur ? '<p><b>📍 Du er her</b></p>' : ''}</div>`; }).join('');
  show('map', true);
}
$('mapBody').addEventListener('click', e => { const b = e.target.closest('button[data-go]'); if (b) travelTo(b.dataset.go); });

/* ---------- Heltebog ---------- */
let bookTab = 'helt';
function openBook() { closeAll(); renderBook(); show('book', true); }
function pctCol(p) { return p == null ? '#555' : p >= 85 ? '#36c07f' : p >= 65 ? '#ffb02e' : '#ff4d6d'; }
function renderBook() {
  $('bookTabs').innerHTML = [['helt', '🦸 Helt'], ['regn', '🧮 Regning'], ['pets', '🐾 Kæledyr'], ['skin', '👕 Udseende'], ['uge', '📅 Ugerapport'], ['gem', '💾 Gem']].map(([k, l]) => `<div class="tab ${bookTab === k ? 'on' : ''}" data-t="${k}">${l}</div>`).join('');
  const st = heroStats(); let h = '';
  if (bookTab === 'helt') {
    const pct = G.totalAnswers ? Math.round(G.correctAnswers / G.totalAnswers * 100) : 0;
    h = `<p style="font-size:18px"><b style="color:#ffd166">${esc(G.name)}</b> · ${st.cls.em} ${st.cls.name} · ${G.grade}. klasse · Lvl ${G.level}</p>
    <div class="grid" style="margin-top:10px">
      <div class="item"><h4>❤️ Liv</h4><p>${heroHp()} / ${st.maxHp}</p></div><div class="item"><h4>⚔️ Angreb</h4><p>${st.atk} (${st.weapon})</p></div><div class="item"><h4>🛡️ Forsvar</h4><p>${st.def} (${st.armor})</p></div>
      <div class="item"><h4>⭐ XP</h4><p>${G.xp} / ${xpNeed(G.level)}</p></div><div class="item"><h4>🧮 Opgaver</h4><p>${G.totalAnswers} regnet · ${pct} % rigtige</p></div><div class="item"><h4>👾 Monstre</h4><p>${G.monstersDefeated} besejret · ${G.ghostsCaught} spøgelser fanget</p></div>
      <div class="item"><h4>💎 Tal-Krystaller</h4><p>${G.storyProgress.crystalsCollected.length} af 3 · 🏆 ${G.defeatedBosses.length} af 30 vogtere</p></div><div class="item"><h4>✨ Fortryllelse</h4><p>Våben +${st.ew} · Rustning +${st.ea}</p></div><div class="item"><h4>🎁 Skattekister</h4><p>${G.openedChests.length} åbnet</p></div><div class="item"><h4>💥 Særligt træk</h4><p>${st.cls.powerName}</p></div>
    </div><h3 style="margin-top:12px">💎 Materialer</h3><div class="grid">${matsHTML()}</div>`;
  } else if (bookTab === 'regn') {
    const cats = Object.entries(CAT_LABELS).map(([k, l]) => { const c = G.mathStats.categories[k] || { correct: 0, wrong: 0 }, t = c.correct + c.wrong, p = t ? Math.round(c.correct / t * 100) : null; return `<div class="b"><span>${l}</span><div class="track"><div class="fill" style="width:${p || 0}%;background:${pctCol(p)}"></div></div><span style="width:110px;text-align:right">${p == null ? '—' : p + ' %'} <small style="opacity:.7">(${t})</small></span></div>`; }).join('');
    const tabs = Array.from({ length: 10 }, (_, i) => { const c = G.mathStats.tables[i + 1] || { correct: 0, wrong: 0 }, t = c.correct + c.wrong, p = t ? Math.round(c.correct / t * 100) : null; return `<div style="background:${pctCol(p)}">${i + 1}-tabellen<br>${p == null ? '—' : p + ' %'}</div>`; }).join('');
    const errs = (G.mathStats.recentErrors || []).map(e => `<div>❌ ${esc(e.q)} — du svarede <b>${esc(e.given)}</b>, rigtigt: <b style="color:#7dffb0">${esc(e.correct)}</b> <small style="opacity:.7">(${esc(e.cat)})</small></div>`).join('') || '<div>Ingen fejl endnu — flot!</div>';
    h = `<h3>Regnearter</h3><div class="bars">${cats}</div><h3>Gangetabeller</h3><div class="tables">${tabs}</div><h3>Seneste fejl (øv dem igen!)</h3><div class="errs">${errs}</div>`;
  } else if (bookTab === 'pets') { h = petsHTML();
  } else if (bookTab === 'skin') { h = skinsHTML();
  } else if (bookTab === 'uge') {
    const r = weekReport(), max = Math.max(1, ...r.days.map(d => d.c + d.w));
    h = `<h3>Seneste 7 dage</h3><div class="days">${r.days.map(d => `<div style="height:${(d.c + d.w) / max * 100}%" title="${d.c} rigtige, ${d.w} forkerte"><i>${d.label}</i></div>`).join('')}</div><pre class="report" id="repTxt">${esc(weekReportText(r))}</pre><div class="row"><button class="btn small" id="repCopy">📋 Kopiér rapport</button></div><p style="font-size:13px;opacity:.8;margin-top:8px;text-align:center">Til forældre og lærere: rapporten bruger samme tal som det oprindelige Tal-Rigets Helte.</p>`;
  } else {
    h = `<p>Fremskridt gemmes automatisk i denne browser. Brug en gem-fil, hvis du vil flytte din helt til en anden enhed — filerne virker også fra 2D-spillet.</p><div class="row" style="margin-top:14px"><button class="btn small green" id="bkExp">💾 Gem til fil</button><button class="btn small blue" id="bkImp">📂 Indlæs fil</button><button class="btn small red" id="bkNew">✨ Ny helt</button></div>`;
  }
  $('bookBody').innerHTML = h;
  const cp = $('repCopy'); if (cp) cp.onclick = () => { const t = $('repTxt').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Rapporten er kopieret!'), () => toast('Kunne ikke kopiere rapporten. Markér teksten og kopiér selv.', 'warn')); };
  const ex = $('bkExp'); if (ex) ex.onclick = exportSave; const im = $('bkImp'); if (im) im.onclick = () => $('fileIn').click();
  const nw = $('bkNew'); if (nw) nw.onclick = () => { closeAll(); dialog('Ny helt?', 'Vil du starte forfra med en ny helt? Din nuværende helt bliver slettet fra denne browser (gem den til fil først, hvis du vil beholde den).', [['Ja, ny helt', () => { closeDialog(); openCreate(); }, 'red'], ['Nej', closeDialog, 'blue']]); };
}
$('bookTabs').addEventListener('click', e => { const t = e.target.closest('.tab'); if (t) { bookTab = t.dataset.t; Snd.click(); renderBook(); } });

/* ---------- settings ---------- */
function openSettings() { closeAll(); if (document.pointerLockElement) document.exitPointerLock(); $('sLock').checked = !!S.mouseLock; $('sBloom').checked = S.bloom !== false; $('sFollow').checked = !!S.follow; $('sVol').value = S.vol; $('sSens').value = S.sens; $('sQual').value = S.quality; $('sRed').checked = S.reduced; if (G) { $('sMode').value = G.answerMode; $('sTime').checked = !!G.timeBonus; $('sGrade').value = String(G.grade); } show('settings', true); }
$('sVol').oninput = e => { S.vol = +e.target.value; Snd.setVol(S.vol); saveSettings(); };
$('sSens').oninput = e => { S.sens = +e.target.value; saveSettings(); };
$('sQual').onchange = e => { S.quality = e.target.value; applyQuality(); saveSettings(); };
$('sRed').onchange = e => { S.reduced = e.target.checked; saveSettings(); };
$('sLock').onchange = e => { S.mouseLock = e.target.checked; saveSettings(); toast(S.mouseLock ? 'Mus-styring til: klik i spillet for at låse musen, Esc for at slippe den.' : 'Mus-styring fra: træk med musen for at se dig omkring.', 'info'); };
$('sFollow').onchange = e => { S.follow = e.target.checked; saveSettings(); };
$('sBloom').onchange = e => { S.bloom = e.target.checked; if (bloomPass) bloomPass.enabled = HDR && S.bloom; saveSettings(); };
$('sMode').onchange = e => { if (G) { G.answerMode = e.target.value; saveGame(); } };
$('sTime').onchange = e => { if (G) { G.timeBonus = e.target.checked; saveGame(); } };
$('sGrade').onchange = e => { if (G) { G.grade = +e.target.value; saveGame(); toast(`Klassetrin skiftet til ${G.grade}. klasse!`); } };
$('sTitle').onclick = () => { saveGame(); closeAll(); goTitle(); };
function applyQuality() { const q = S.quality; renderer.setPixelRatio(q === 'low' ? Math.min(devicePixelRatio, 1) * 0.8 : Math.min(devicePixelRatio, q === 'high' ? 2 : 1.5)); renderer.shadowMap.enabled = q !== 'low'; const ss = q === 'high' ? 2048 : 1024; if (sun.shadow.mapSize.x !== ss) { sun.shadow.mapSize.set(ss, ss); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } resizePost(); scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); }

/* ---------- title & hero creation ---------- */
function goTitle() {
  state = 'title'; show('hud', false); show('battle', false); show('touch', false); closeDialog(); show('title', true); show('create', false);
  const saved = store.get(SAVE_KEY), old = store.get(OLD_KEY); let html = '';
  let sg = null; try { sg = saved ? normalizeSave(JSON.parse(saved)) : null; } catch (e) { }
  if (sg) html += `<button class="btn green" id="tCont">▶ Fortsæt med ${esc(sg.name)}<small>Lvl ${sg.level} · ${CLASSES[sg.heroClass].name} · ${sg.defeatedBosses.length}/30 vogtere besejret</small></button>`;
  let og = null; try { og = !sg && old ? normalizeSave(JSON.parse(old)) : null; } catch (e) { }
  if (og) html += `<button class="btn purple" id="tOld">⬆ Fortsæt med ${esc(og.name)} fra 2D-spillet<small>Lvl ${og.level} · niveau, guld og statistik følger med</small></button>`;
  html += `<button class="btn" id="tNew">✨ Ny helt</button><button class="btn blue" id="tLoad">📂 Indlæs gem-fil<small>også fra 2D-spillet</small></button>`;
  $('titleBtns').innerHTML = html;
  if (sg) $('tCont').onclick = () => startGame(sg);
  if (og) $('tOld').onclick = () => startGame(og);
  $('tNew').onclick = () => { Snd.init(); openCreate(); };
  $('tLoad').onclick = () => { Snd.init(); $('fileIn').click(); };
}
$('fileIn').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return; const rd = new FileReader();
  rd.onload = () => { const r = parseSaveText(rd.result); e.target.value = ''; if (!r.ok) { toast(r.error, 'warn'); alertTitle(r.error); return; } closeAll(); startGame(r.game); toast(`Velkommen tilbage, ${r.game.name}!`); };
  rd.readAsText(f);
});
function alertTitle(msg) { if (state === 'title') { const s = document.createElement('div'); s.className = 'sub'; s.style.color = '#ff8fa3'; s.textContent = msg; $('titleBtns').appendChild(s); } }
const CR = { cls: 'ridder', grade: 3, mode: 'choose' };
function openCreate() {
  show('title', false); show('create', true);
  $('cClass').innerHTML = Object.values(CLASSES).map(c => `<div class="choice ${CR.cls === c.id ? 'on' : ''}" data-v="${c.id}"><div class="em">${c.em}</div><b>${c.name}</b><span>${c.desc}<br>Særligt træk: ${c.powerName}</span></div>`).join('');
  $('cGrade').innerHTML = [2, 3, 4].map(g => `<div class="choice ${CR.grade === g ? 'on' : ''}" data-v="${g}"><b>${g}. klasse</b><span>${g === 2 ? 'Plus & minus til 100, 2-5-10-tabeller, talfølger' : g === 3 ? 'Tal til 1000, alle tabeller, division, manglende led' : 'Store tal, gange med tocifrede, ligninger, decimaltal, regnearternes hierarki'}</span></div>`).join('');
  $('cMode').innerHTML = [['choose', '🔮 Vælg svaret', 'Fire svar-kugler svæver i luften — klik på den rigtige'], ['type', '⌨️ Skriv svaret', 'Skriv selv svaret på tastaturet, som i det gamle spil']].map(([k, l, d]) => `<div class="choice ${CR.mode === k ? 'on' : ''}" data-v="${k}"><b>${l}</b><span>${d}</span></div>`).join('');
}
$('cClass').addEventListener('click', e => { const c = e.target.closest('.choice'); if (c) { CR.cls = c.dataset.v; Snd.click(); openCreate(); } });
$('cGrade').addEventListener('click', e => { const c = e.target.closest('.choice'); if (c) { CR.grade = +c.dataset.v; Snd.click(); openCreate(); } });
$('cMode').addEventListener('click', e => { const c = e.target.closest('.choice'); if (c) { CR.mode = c.dataset.v; Snd.click(); openCreate(); } });
$('cBack').onclick = () => { show('create', false); goTitle(); };
$('cGo').onclick = () => { Snd.init(); const g = newHero({ name: $('cName').value, heroClass: CR.cls, grade: CR.grade, answerMode: CR.mode, timeBonus: $('cTime').checked }); store.set(SAVE_KEY, JSON.stringify(g)); startGame(g); };
function startGame(g) {
  Snd.init(); G = g; G.hp = null; heroHp(); store.set(SAVE_KEY, JSON.stringify(G));
  show('title', false); show('create', false); makeHero(); enterZone(G.unlockedZones.includes(G.currentZoneId) ? G.currentZoneId : 'groenningen', !G.pos); updateCamera(0, true);
  state = 'play'; show('hud', true); show('touch', isTouch); $('hName').textContent = G.name;
  if (!G.storyProgress.introSeen) after(0.6, () => { const iris = npcs.find(n => n.kind === 'iris'); if (iris) talk(iris); });
}

/* ============================ HUD ============================ */
let toastT = 0, bannerT = 0; const hc = {};
function setText(id, v) { if (hc[id] !== v) { hc[id] = v; $(id).textContent = v; } }
function setHTML(id, v) { if (hc[id + 'h'] !== v) { hc[id + 'h'] = v; $(id).innerHTML = v; } }
function toast(msg, kind = '') { const t = $('toast'); t.textContent = msg; t.className = 'show ' + kind; toastT = 3; }
function banner(big, small, dur = 2.5) { $('bBig').textContent = big; $('bSmall').textContent = small || ''; $('banner').classList.add('show'); bannerT = dur; }
function updateHUD(dt) {
  const st = heroStats(), hp = heroHp();
  setText('hLvl', `${CLASSES[G.heroClass].em} Lvl ${G.level}`); $('hHp').style.width = (hp / st.maxHp * 100) + '%'; setText('hHpT', `${hp}/${st.maxHp}`);
  $('hXp').style.width = Math.min(100, G.xp / xpNeed(G.level) * 100) + '%'; setText('hGear', `⚔️ ${st.weapon} · 🛡️ ${st.armor}`);
  setText('gold', String(G.gold)); setText('pots', String(G.potions)); setText('scrolls', String(G.scrolls));
  setHTML('crys', ZONES.slice(0, 3).map(z => `<span style="${G.storyProgress.crystalsCollected.includes(z.id) ? `background:#${z.ccol.toString(16).padStart(6, '0')};box-shadow:0 0 10px #${z.ccol.toString(16).padStart(6, '0')}` : ''}"></span>`).join('') + `<b style="margin-left:6px;font-size:14px">🏆 ${G.defeatedBosses.length}/30</b>`);
  const q = G.quests, qs = [];
  if (q.krumme.status === 'active') qs.push(`🧁 Krumme: grønne monstre ${Math.min(5, q.krumme.greenMonsters)}/5${q.krumme.greenMonsters >= 5 ? ' ✅' : ''}`);
  if (q.birk.status === 'active') qs.push(`🌲 Birk: kampe i Talskoven ${Math.min(4, q.birk.forestWins)}/4${q.birk.forestWins >= 4 ? ' ✅' : ''}`);
  { const zq = zqState(ZONE.id), Q = zoneQuest(ZONE); if (zq.status === 'active') { const ch = Q.chapters[zq.ch], p = wanderProgress(ZONE, zq); qs.push(`🧭 ${ch.title}: ${Math.min(p, ch.target)}/${ch.target}${p >= ch.target ? ' ✅' : ''}`); } }
  if (G.pendingGhost) qs.push(`👻 Et Fejl-Spøgelse lurer (${esc(G.pendingGhost.label)})`);
  if (!G.defeatedBosses.includes('boss_' + ZONE.id)) qs.push(`👑 Besejr ${MONSTERS[ZONE.boss].name} for enden af stien`);
  setHTML('questPanel', qs.map(x => `<div>${x}</div>`).join('')); $('questPanel').classList.toggle('hidden', !qs.length);
  const pr = $('prompt'); if (nearThing && !uiOpen()) { setHTML('prompt', nearThing.label + (isTouch || nearThing.type === 'locked' ? '' : ' <kbd>E</kbd>')); pr.classList.remove('hidden'); } else pr.classList.add('hidden');
  npcs.forEach(n => { const mk = questMark(n); if (n.mark.userData.t !== mk) { n.mark.userData.t = mk; n.mark.visible = !!mk; if (mk) { n.H.root.remove(n.mark); n.mark = makeLabel(mk, { size: 70, color: mk === '?' ? '#ffd23f' : mk === '…' ? '#bbbbbb' : '#ffd23f' }); n.mark.position.y = 3.2; n.mark.userData.t = mk; n.H.root.add(n.mark); } } n.mark.position.y = 3.2 + Math.sin(GT * 3 + n.t) * 0.12; });
  portals.forEach(p => { p.lock.visible = !G.unlockedZones.includes(p.target); p.disc.material.opacity = p.lock.visible ? 0.15 : 0.45 + Math.sin(GT * 3) * 0.15; p.disc.rotation.z += dt; });
}
function updateTimers(dt) {
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('show'); }
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('show'); }
  const v = $('vignette'), hl = $('heal'); v.style.opacity = Math.max(0, (+v.style.opacity || 0) - dt * 2); hl.style.opacity = Math.max(0, (+hl.style.opacity || 0) - dt * 1.5);
}
function ambient(dt) {
  if (!ZONE) return;
  ZL.forEach((l, i) => { if (l.userData.base) l.intensity = l.userData.base * (0.85 + Math.sin(GT * (7 + i) + i) * 0.08 + Math.random() * 0.07); });
  if (S.reduced) return;
  if (Math.random() < 0.25 && smokeSpots.length) { const s = pick(smokeSpots); emit(s[0] + rand(-.1, .1), s[1], s[2] + rand(-.1, .1), rand(-.15, .15) + 0.2, rand(0.6, 1), rand(-.15, .15), 0x9a9aa8, 3, -0.15); }
  for (const f of fireSpots) if (f && Math.random() < (f[3] ? 0.35 : 0.5)) emit(f[0] + rand(-.2, .2) * (f[3] || 1), f[1], f[2] + rand(-.2, .2) * (f[3] || 1), rand(-.2, .2), rand(1, 2.2), rand(-.2, .2), f[4] ? f[4] : pick([0xff8a2a, 0xffc040, 0xff5a1a]), 0.7, -0.5);
  for (const c of chests) if (!c.opened && Math.random() < 0.05) emit(c.x + rand(-.5, .5), groundY(c.x, c.z) + rand(0.5, 1.2), c.z + rand(-.5, .5), 0, 0.5, 0, 0xffd166, 1, 0);
  const n = ZONE.biome === 'volcano' || ZONE.look.underwater ? 0.5 : ZONE.biome === 'ice' ? 0.6 : 0.25; if (Math.random() > n) return;
  const a = rand(0, 6.28), d = rand(3, 18), x = HERO.pos.x + Math.cos(a) * d, z = HERO.pos.z + Math.sin(a) * d, y = groundY(x, z);
  if (!ZONE.classic) return ambientBiome(x, y, z);
  if (ZONE.biome === 'volcano') emit(x, y + 0.3, z, rand(-.2, .2), rand(1, 2.5), rand(-.2, .2), pick([0xff6a1a, 0xffb020, 0xff3b1a]), 2.5, -0.1);
  else if (ZONE.biome === 'forest') emit(x, y + rand(0.5, 2.5), z, rand(-.3, .3), rand(-.1, .2), rand(-.3, .3), pick([0xfff3a0, 0x9fffd0]), 2.5, 0);
  else emit(x, y + rand(0.5, 2), z, rand(-.5, .5), rand(0, .3), rand(-.5, .5), pick([0xffffff, 0xffd23f, 0xff8cc8]), 2, 0);
}

/* ============================ INPUT ============================ */
addEventListener('keydown', e => {
  if (state === 'title' || !$('create').classList.contains('hidden')) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && document.activeElement.tagName !== 'INPUT') e.preventDefault();
  if (!$('reward').classList.contains('hidden')) { if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') closeReward(); return; }
  if (!$('dialog').classList.contains('hidden')) { if (e.code === 'Escape') closeDialog(); if (e.code === 'Enter' || e.code === 'Space') { const b = $('dBtns').querySelector('button'); b && b.click(); } return; }
  if (['shop', 'map', 'book', 'settings'].some(o => !$(o).classList.contains('hidden'))) { if (e.code === 'Escape' || (e.code === 'KeyM' && !$('map').classList.contains('hidden')) || (e.code === 'KeyH' && !$('book').classList.contains('hidden'))) { closeAll(); saveGame(); } return; }
  if (BT) {
    if (e.code === 'ArrowLeft') BCAM.off = clamp(BCAM.off + 0.15, -1.3, 1.3); if (e.code === 'ArrowRight') BCAM.off = clamp(BCAM.off - 0.15, -1.3, 1.3); if (e.code === 'KeyC') { BCAM.off = 0; BCAM.zoom = 1; }
    if (BT.phase === 'review' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter')) { $('rvOk').click(); return; }
    if (BT.phase === 'choose') { if (e.code === 'Digit1' || e.code === 'Numpad1') chooseAction('attack'); if (e.code === 'Digit2' || e.code === 'Numpad2') chooseAction('power'); if (e.code === 'Digit3' || e.code === 'Numpad3') chooseAction('defend'); if (e.code === 'KeyQ') usePotion(); if (e.code === 'KeyF') flee(); return; }
    if (BT.phase === 'answer') {
      if (e.code === 'KeyR') { useScroll(); return; }
      if (G.answerMode === 'type') { if (/^[0-9]$/.test(e.key)) keyInput(e.key); else if (e.key === ',' || e.key === '.') keyInput(','); else if (e.code === 'Backspace') keyInput('Backspace'); else if (e.code === 'Enter' || e.code === 'NumpadEnter') keyInput('Enter'); else if (e.code === 'Delete' || e.code === 'Escape') keyInput('C'); }
      else { const n = +e.key; if (n >= 1 && n <= 4) orbAnswer(n - 1); }
    }
    return;
  }
  keys[e.code] = true;
  if (e.code === 'KeyC') { CAM.reset = true; CAM.manualT = GT; hintUsed(); }
  if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') interact();
  if (e.code === 'KeyM') openMap(); if (e.code === 'KeyH') openBook(); if (e.code === 'KeyP' || e.code === 'Escape') openSettings(); if (e.code === 'KeyQ') explorePotion();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// battle buttons
$('aAtk').onclick = () => chooseAction('attack'); $('aPow').onclick = () => chooseAction('power'); $('aDef').onclick = () => chooseAction('defend');
$('iPot').onclick = usePotion; $('iScr').onclick = useScroll; $('iFlee').onclick = flee;
$('rvOk').onclick = () => { if (!BT || BT.phase !== 'review') return; show('review', false); const f = BT.afterReview; BT.afterReview = null; f && f(); };
$('answers').addEventListener('click', e => { const o = e.target.closest('.orb'); if (o) orbAnswer(+o.dataset.i); });
$('keypad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) keyInput(b.dataset.k); });
$('bMap').onclick = () => { Snd.click(); openMap(); }; $('bBook').onclick = () => { Snd.click(); openBook(); }; $('bSet').onclick = () => { Snd.click(); openSettings(); };
$('prompt').onclick = () => interact();
// camera drag + 3D orb clicks
const ray = new THREE.Raycaster(), mv2 = new THREE.Vector2();
let drag = null;
renderer.domElement.addEventListener('pointerdown', e => {
  Snd.init();
  if (BT && BT.phase === 'answer' && orbGroup.children.length) {
    mv2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(mv2, camera);
    const hits = ray.intersectObjects(orbGroup.children.map(c => c.userData.sphere)); if (hits.length) { const g = hits[0].object.parent; orbAnswer(g.userData.i); return; }
  }
  if (isTouch && e.pointerType === 'touch' && e.clientX < innerWidth * 0.42 && !BT) return;
  if (S.mouseLock && !isTouch && state === 'play' && !BT && !document.pointerLockElement) { try { const r = renderer.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (err) { } }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
const pointers = new Map(); let pinchD = 0;
function lookBy(dx, dy) {
  if (BT) { BCAM.off = clamp(BCAM.off - dx * 0.005 * S.sens, -1.3, 1.3); return; }
  CAM.yaw -= dx * 0.006 * S.sens; CAM.pitch = clamp(CAM.pitch + dy * 0.004 * S.sens, 0.08, 1.2); camTouched();
}
addEventListener('pointermove', e => {
  if (document.pointerLockElement === renderer.domElement) { if (state === 'play' && !uiOpen()) lookBy(e.movementX, e.movementY); return; }
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) { const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinchD) zoomBy((pinchD - d) * 0.03); pinchD = d; return; }
  if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (state === 'play' && !uiOpen()) lookBy(dx, dy);
});
addEventListener('pointerup', e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchD = 0; if (drag && e.pointerId === drag.id) drag = null; });
addEventListener('pointercancel', e => { pointers.delete(e.pointerId); pinchD = 0; if (drag && e.pointerId === drag.id) drag = null; });
function zoomBy(v) { if (state !== 'play' || uiOpen()) return; if (BT) BCAM.zoom = clamp(BCAM.zoom + v * 0.08, 0.7, 1.5); else { CAM.dist = clamp(CAM.dist + v, 3.5, 16); hintUsed(); } }
addEventListener('wheel', e => zoomBy(e.deltaY * 0.01), { passive: true });
renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) drag = null; });
$('camBtn').onclick = () => { if (BT) { BCAM.off = 0; BCAM.zoom = 1; } else { CAM.reset = true; CAM.manualT = GT; } Snd.click(); };
if (isTouch) { $('camBtn').style.display = 'block'; $('camHintT').textContent = 'Træk med fingeren i højre side for at se dig omkring · Knib for zoom · 🎥 kamera bag helten'; }
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); resizePost(); });
if (isTouch) {
  document.querySelectorAll('.dk').forEach(k => k.style.display = 'none');
  const joy = $('joy'), knob = $('knob'); let jid = null, jcx = 0, jcy = 0;
  renderer.domElement.addEventListener('touchstart', e => { for (const t of e.changedTouches) if (t.clientX < innerWidth * 0.42 && jid === null && !BT) { jid = t.identifier; const r = joy.getBoundingClientRect(); jcx = r.left + r.width / 2; jcy = r.top + r.height / 2; } }, { passive: true });
  renderer.domElement.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === jid) { let dx = t.clientX - jcx, dy = t.clientY - jcy; const d = Math.hypot(dx, dy), m = 55; if (d > m) { dx *= m / d; dy *= m / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; touchIn.mx = dx / m; touchIn.my = -dy / m; } }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === jid) { jid = null; touchIn.mx = touchIn.my = 0; knob.style.transform = ''; } };
  renderer.domElement.addEventListener('touchend', end); renderer.domElement.addEventListener('touchcancel', end);
}

/* ============================ MAIN LOOP ============================ */
let last = performance.now(), titleT = 0, fpsAcc = 0, fpsN = 0, autoPR = Math.min(devicePixelRatio, 1.5);
function frame(now) {
  requestAnimationFrame(frame);
  const rdt = Math.min(0.05, (now - last) / 1000); last = now; const dt = rdt * juiceScale(rdt);
  U_TIME.value += rdt; JUICE.flash = Math.max(0, JUICE.flash - rdt * 2.5); if (gradePass) gradePass.uniforms.uFlash.value = JUICE.flash;
  if (state === 'play') { hintT -= rdt; $('camHint').classList.toggle('fade', hintT <= 0); }
  if (state === 'title') {
    titleT += dt;
    if (!ZONE) { G = G || newHero({ name: 'Helt', heroClass: 'ridder', grade: 3, answerMode: 'choose' }); buildZone('groenningen'); }
    camera.position.set(Math.cos(titleT * 0.06) * 34, 14, Math.sin(titleT * 0.06) * 34 + 10); camera.lookAt(0, 2, 10);
    sky.position.copy(camera.position); updateMonsterIdle(dt);
  } else if (state === 'play') {
    const paused = uiOpen();
    if (!paused) {
      GT += dt; runTimers();
      if (ZONE) for (const f of animated) f(dt, GT);
      if (!BT) { updateHero(dt); updateMonsters(dt); findNear(); ambient(dt); saveT += dt; if (saveT > 10) { saveT = 0; saveGame(); } }
      else updateBattle(dt);
      updateShots(dt);
    }
    animateHero(dt); updateCamera(dt);
    if (crystalShow) { crystalShow.rotation.y += dt; crystalShow.position.y = 1.8 + Math.sin(GT * 2) * 0.15; }
    if (BT) updateBattleUI(); else updateHUD(dt);
  }
  updateParticles(dt); updateFx(dt); updateFloat(dt); updateTimers(dt);
  if (S.quality === 'auto') { fpsAcc += dt; fpsN++; if (fpsAcc > 2) { const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; if (fps < 45 && autoPR > 0.7) { autoPR -= 0.15; renderer.setPixelRatio(autoPR); resizePost(); } else if (fps > 58 && autoPR < Math.min(devicePixelRatio, 1.5)) { autoPR = Math.min(Math.min(devicePixelRatio, 1.5), autoPR + 0.1); renderer.setPixelRatio(autoPR); resizePost(); } if (fps < 28 && bloomPass) bloomPass.enabled = false; } }
  renderFrame(rdt);
}
function updateMonsterIdle(dt) { for (const m of monsters) { m.t += dt; animateBody(m.M, m.t, 0.3, dt); m.shadow.position.set(m.pos.x, m.pos.y + 0.04, m.pos.z); } }

/* ============================ INIT ============================ */
setupPost();
applyQuality();
goTitle();
document.addEventListener('pointerdown', () => Snd.init(), { once: true });
requestAnimationFrame(frame);


/* ============================ ZONE QUESTS, CAMPFIRE, ENCHANTING ============================ */
function zqState(zid) { G.zoneQuests = G.zoneQuests || {}; return G.zoneQuests[zid] || (G.zoneQuests[zid] = { status: 'available', ch: 0, kills: 0 }); }
const CHEST_PREFIX = { g_: 'groenningen', t_: 'talskoven', d_: 'dragebjerget' };
function chestZone(id) { const p = CHEST_PREFIX[id.slice(0, 2)]; if (p) return p; const m = /^z(\d+)_/.exec(id); return m ? (ZONES[+m[1] - 1] || {}).id : null; }
function wanderProgress(Z, zq) {
  const ch = zoneQuest(Z).chapters[zq.ch]; if (!ch) return 0;
  if (ch.kind === 'kills') return zq.kills || 0;
  if (ch.kind === 'chests') return G.openedChests.filter(id => chestZone(id) === Z.id).length;
  return G.defeatedBosses.includes('boss_' + Z.id) ? 1 : 0;
}
function wanderMark() { const zq = zqState(ZONE.id); if (zq.status === 'done') return ''; if (zq.status === 'available') return '!'; const ch = zoneQuest(ZONE).chapters[zq.ch]; return wanderProgress(ZONE, zq) >= ch.target ? '?' : '…'; }
function talkWanderer(n) {
  const Z = ZONE, Q = zoneQuest(Z), zq = zqState(Z.id), who = Q.name;
  if (zq.status === 'done') return dialog(who, `Tak igen, Zone-Helt! ${Z.name} er et tryggere sted med dig.`, [['Farvel', closeDialog, 'blue']]);
  const ch = Q.chapters[zq.ch];
  if (zq.status === 'available') return dialog(`${who} · ${ch.title}`, ch.intro + '<br><br><small>Husk: hver gang du svarer rigtigt, bliver du bedre til regning — og monstrene bliver svagere!</small>', [['Det klarer jeg!', () => { zq.status = 'active'; zq.kills = 0; closeDialog(); toast(`Ny opgave: ${ch.title}`, 'info'); saveGame(); }, 'green'], ['Senere', closeDialog, 'blue']]);
  const p = wanderProgress(Z, zq);
  if (p < ch.target) return dialog(who, ch.kind === 'chests' ? `Du mangler stadig at åbne ${ch.target - p} skattekiste${ch.target - p === 1 ? '' : 'r'} her.` : ch.kind === 'boss' ? `${MONSTERS[Z.boss].name} venter for enden af stien. Held og lykke!` : `Du mangler stadig ${ch.target - p} monstre. Du kan godt!`, [['Okay!', closeDialog, 'green']]);
  const rw = ch.reward, mat = Z.material, label = `Tag imod (+${rw.gold} guld, +${rw.potions} 🧪${mat ? `, +${rw.mat} ${MATERIALS[mat].name}` : ''})`;
  return dialog(who, ch.done, [[label, () => {
    G.gold += rw.gold; G.potions += rw.potions; if (mat) G.materials[mat] = (G.materials[mat] || 0) + rw.mat; G.xp += Math.round(xpNeed(G.level) * 0.15); levelUps();
    zq.ch++; zq.kills = 0; zq.status = zq.ch >= Q.chapters.length ? 'done' : 'available'; Snd.coin(); closeDialog(); saveGame();
    if (zq.status === 'done') { Snd.bells(); toast(`🏅 Du er nu Zone-Helt i ${Z.name}!`, 'info'); } else toast('📋 Vandreren har en ny opgave til dig!', 'info');
  }, 'green']]);
}
function restAtFire(h) {
  const st = heroStats(); if (heroHp() >= st.maxHp) { toast('Du er allerede helt frisk! 🔥'); return; }
  G.hp = st.maxHp; Snd.heal(); burst(HERO.pos.x, HERO.pos.y + 1, HERO.pos.z, 40, [0x7dffb0, 0xffffff, 0xffd166], 4); fxRing(HERO.pos.x, HERO.pos.y, HERO.pos.z, 3, 0x7dffb0, 0.6);
  toast('🔥 Du hviler ved bålet… fuldt liv igen!', 'info'); saveGame();
}
function matsHTML() {
  const have = Object.entries(MATERIALS).filter(([k]) => (G.materials[k] || 0) > 0);
  if (!have.length) return '<div class="item"><p>Ingen materialer endnu. Monstre taber dem nogle gange — og bosserne altid!</p></div>';
  return have.map(([k, m]) => `<div class="item"><h4><span style="color:#${m.color.replace('#', '')}">◆</span> ${m.name}<span>× ${G.materials[k]}</span></h4><p>Fra ${(zoneById(m.zone) || {}).name || ''}</p></div>`).join('');
}
function enchantHTML() {
  const cap = enchantCap(highestZoneNum());
  const row = (slot, label, cur) => {
    if (cur >= cap) return `<div class="item"><h4>${label} +${cur}<span>Maks. ${cap}</span></h4><p>Du har nået grænsen for nu. Besejr bosser i nye zoner for at fortrylle højere!</p></div>`;
    const c = enchantCost(cur + 1), m = MATERIALS[c.mat], has = G.materials[c.mat] || 0, ok = G.gold >= c.gold && has >= c.qty;
    return `<div class="item"><h4>${label} +${cur}<span>+${Math.round(ENCH_STEP * 100)} % pr. trin · maks. +${cap}</span></h4><p>Næste: <b>+${cur + 1}</b> · ${c.gold} 🪙 + ${c.qty} × ${m.name} <small>(du har ${has})</small></p><button class="btn tiny purple" data-ench="${slot}" ${ok ? '' : 'disabled'}>✨ Fortryl til +${cur + 1}</button></div>`;
  };
  return `<p style="margin-bottom:8px">Løs en opgave for at fortrylle. Hvert trin giver <b style="color:#ffd166">+12 %</b> ${'skade (våben) eller liv & forsvar (rustning)'}. Svarer du forkert, mister du <b>ingen</b> materialer.</p>` +
    row('weapon', '⚔️ ' + (WEAPONS[G.heroClass].find(w => w[0] === G.weaponId) || WEAPONS[G.heroClass][0])[1], G.enchant.weapon) + row('armor', '🛡️ ' + (SHIELDS.find(x => x[0] === G.shieldId) || SHIELDS[0])[1], G.enchant.armor) +
    `<h3 style="margin-top:10px">💎 Dine materialer</h3><div class="grid">${matsHTML()}</div>`;
}
function startEnchant(slot) {
  const cur = G.enchant[slot] || 0, nx = cur + 1, c = enchantCost(nx);
  if (nx > enchantCap(highestZoneNum()) || G.gold < c.gold || (G.materials[c.mat] || 0) < c.qty) return;
  closeAll(); Snd.click();
  startQuiz({ n: 1, title: 'Fortryllelse', difficulty: nx <= 2 ? 'easy' : nx <= 4 ? 'medium' : 'hard', failEnds: true, intro: `✨ Gnisterne danser om dit ${slot === 'weapon' ? 'våben' : 'rustning'}! Svar rigtigt for at fortrylle til <b>+${nx}</b>.`, onDone(ok) {
    if (!ok) { toast('Gnisterne fes ud! Du mistede ingen materialer — prøv igen.', 'warn'); openShop('f'); return; }
    G.gold -= c.gold; G.materials[c.mat] -= c.qty; G.enchant[slot] = nx; if (slot === 'armor') G.hp = heroStats().maxHp;
    Snd.levelUp(); burst(HERO.pos.x, HERO.pos.y + 1.2, HERO.pos.z, 60, [0xb46bff, 0xffd166, 0xffffff], 5); fxRing(HERO.pos.x, HERO.pos.y, HERO.pos.z, 3.5, 0xb46bff, 0.7);
    saveGame(); openReward('Fortryllet! ✨', `${slot === 'weapon' ? '⚔️ Dit våben' : '🛡️ Din rustning'} er nu <b>+${nx}</b>!`, () => openShop('f'));
  } });
}
