'use strict';

/* ============================ SCHEDULER ============================ */
let GT = 0; const timers = [];
function after(sec, fn) { timers.push([GT + sec, fn]); }
function runTimers() { for (let i = timers.length - 1; i >= 0; i--) if (timers[i][0] <= GT) { const f = timers[i][1]; timers.splice(i, 1); f(); } }

/* ============================ BATTLE / QUIZ ============================ */
let BT = null;
const orbGroup = new THREE.Group(); scene.add(orbGroup);
const ORB_COLS = ['#ff4d6d', '#36c07f', '#4f9bff', '#ffb02e'];
const shots = [];
function heroHp() { const st = heroStats(); if (G.hp == null || G.hp > st.maxHp) G.hp = st.maxHp; return G.hp; }
function setBattleUI(on) { $('battle').classList.toggle('hidden', !on); $('hud').classList.toggle('hidden', on); $('touch').classList.toggle('hidden', on || !isTouch); }
function show(id, v) { $(id).classList.toggle('hidden', !v); }
function logB(t) { $('bLog').innerHTML = t; }

function startBattle(m) {
  if (BT) return;
  const d = m.d, gi = m.ghostInfo || G.pendingGhost, ghost = !!(m.ghost && gi);
  const mon = { name: ghost && gi ? `Fejl-Spøgelse (${gi.label})` : d.name, hp: d.hp, maxHp: d.hp, atk: d.atk, xp: d.xp, gold: d.gold, boss: !!d.boss, focus: d.focus || null, line: d.line, finale: d.finale || null };
  if (ghost) { const ref = MONSTERS[ZONE.enemies[0]], k = ZONE.num > 1 ? 0.6 : 1; mon.hp = mon.maxHp = Math.round(Math.max(d.hp, ref.hp * k) * 0.85); mon.atk = Math.round(Math.max(d.atk, ref.atk * k)); mon.xp = Math.round(Math.max(d.xp, ref.xp) * 1.6); mon.gold = Math.round(Math.max(d.gold, ref.gold) * 1.6); }
  mon.combo = d.combo || 2;
  BT = { mode: 'battle', m, mon, phase: 'choose', streak: 0, shieldActive: false, bossShieldActive: false, bossShieldCombo: 0, phase2: false, ghost: ghost ? gi : null, removed: new Set() };
  m.inBattle = true;
  // stage: put the monster a few metres in front of the hero
  const hx = HERO.pos.x, hz = HERO.pos.z;
  let dx = m.pos.x - hx, dz = m.pos.z - hz, dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
  const dist = mon.boss ? (d.shape === 'dragon' ? 7.5 : 5.5) : 3.6;
  if (mon.boss) { HERO.pos.set(m.pos.x - dx * dist, 0, m.pos.z - dz * dist); }
  else { m.pos.x = hx + dx * dist; m.pos.z = hz + dz * dist; }
  m.pos.y = groundY(m.pos.x, m.pos.z); HERO.pos.y = groundY(HERO.pos.x, HERO.pos.z);
  BT.dir = new THREE.Vector3(dx, 0, dz); BT.homeM = m.pos.clone(); BT.homeH = HERO.pos.clone();
  HERO.yaw = Math.atan2(dx, dz); HERO.M.root.rotation.y = HERO.yaw; m.M.root.rotation.y = Math.atan2(-dx, -dz);
  BCAM.off = 0; BCAM.zoom = 1; setBattleUI(true); show('bTop', true); show('bItems', true); show('bHero', true);
  $('powName').textContent = CLASSES[G.heroClass].powerName;
  logB(ghost ? `👻 Et Fejl-Spøgelse gemmer sig i dine <b>${esc(gi.label)}</b>-opgaver! Fang det ved at svare rigtigt!` : mon.boss ? `👑 ZONE-BOSS! <b>${esc(mon.name)}</b>: “${esc(d.intro)}” <br><small>(${esc(ZONE.bossFocus)})</small>` : `Et vildt <b>${esc(mon.name)}</b> dukker op! Vælg dit træk.`);
  if (mon.boss) { Snd.roar(); fxRing(m.pos.x, m.pos.y, m.pos.z, 6, 0xffd166, 0.7); } else Snd.squeak();
  enterChoose(); updateBattleUI();
}
function startQuiz(o) {
  if (BT) return;
  BT = Object.assign({ mode: 'quiz', phase: 'answer', streak: 0, correct: 0, removed: new Set() }, o);
  setBattleUI(true); show('bTop', false); show('bItems', false); show('bHero', false); show('actions', false);
  logB(o.intro || ''); nextQuizQuestion();
}
function nextQuizQuestion() { newProblem(o => o, BT.diffs ? BT.diffs[Math.min(BT.asked, BT.diffs.length - 1)] : BT.difficulty || 'medium', BT.focus || null); }
function enterChoose() {
  BT.phase = 'choose'; show('actions', true); show('answers', false); show('keypad', false); show('review', false); show('problem', false);
  clearOrbs(); updateBattleUI();
}
function chooseAction(a) {
  if (!BT || BT.mode !== 'battle' || BT.phase !== 'choose') return;
  BT.action = a; Snd.click();
  newProblem(null, a === 'power' ? 'hard' : a === 'defend' ? 'easy' : 'medium', BT.mon.focus);
}
function newProblem(_, diff, focus) {
  const q = fa(G.grade, diff, { mathStats: G.mathStats, adaptive: true, focus, ghost: BT.ghost || null });
  BT.q = q; BT.input = ''; BT.qStart = GT; BT.phase = 'answer'; BT.removed = new Set(); BT.hinted = false;
  $('pCat').textContent = BT.mode === 'quiz' ? (BT.title || q.category) + (BT.total ? ` · opgave ${BT.asked + 1}/${BT.total}` : BT.n ? ` · ${BT.correct + 1}/${BT.n}` : '') : q.category;
  $('pQ').textContent = q.question;
  show('problem', true); show('actions', false); show('review', false);
  if (G.answerMode === 'type') { show('answers', false); show('keypad', true); renderKeypad(); clearOrbs(); }
  else { BT.choices = makeChoices(q); show('keypad', false); show('answers', true); renderAnswers(); spawnOrbs(); }
  show('timeRing', !!(G.timeBonus && BT.mode === 'battle'));
}
function renderAnswers() {
  $('answers').innerHTML = BT.choices.map((v, i) => `<div class="orb ${BT.removed.has(i) ? 'gone' : ''}" data-i="${i}" style="background:${ORB_COLS[i]}">${esc(ad(v))}<small>${isTouch ? '' : i + 1}</small></div>`).join('');
}
function renderKeypad() {
  const k = ['7', '8', '9', '⌫', '4', '5', '6', 'C', '1', '2', '3', ',', '0', 'OK'];
  $('keypad').innerHTML = `<div class="disp" id="kDisp">${esc(BT.input) || '&nbsp;'}</div>` + k.map(x => `<button data-k="${x}" class="${x === 'OK' ? 'ok' : x === '⌫' || x === 'C' ? 'del' : ''}">${x}</button>`).join('');
}
function keyInput(x) {
  if (!BT || BT.phase !== 'answer' || G.answerMode !== 'type') return;
  if (x === 'OK' || x === 'Enter') { if (BT.input !== '' && BT.input !== '-') submitAnswer(BT.input); return; }
  if (x === '⌫' || x === 'Backspace') BT.input = BT.input.slice(0, -1);
  else if (x === 'C') BT.input = '';
  else if ((x === ',' || x === '.') && BT.q.allowDecimal) { if (!BT.input.includes(',')) BT.input = BT.input === '' ? '0,' : BT.input + ','; }
  else if (/^[0-9]$/.test(x) && BT.input.length < 7) BT.input += x;
  Snd.click(); const el = $('kDisp'); if (el) el.innerHTML = esc(BT.input) || '&nbsp;';
}
/* 3D answer orbs */
function clearOrbs() { while (orbGroup.children.length) { const c = orbGroup.children.pop(); c.traverse(o => { if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); } }
function spawnOrbs() {
  clearOrbs(); if (BT.mode !== 'battle') return;
  const mid = HERO.pos.clone().lerp(BT.m.pos, 0.5), side = new THREE.Vector3(-BT.dir.z, 0, BT.dir.x);
  BT.choices.forEach((v, i) => {
    const g = new THREE.Group(), off = (i - 1.5) * 1.25;
    g.position.copy(mid).addScaledVector(side, off); g.position.y = Math.max(HERO.pos.y, BT.m.pos.y) + 2.7 + (i % 2) * 0.25;
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(ORB_COLS[i]), transparent: true, opacity: 0.85 })); g.add(s);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: new THREE.Color(ORB_COLS[i]), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.set(1.8, 1.8, 1); g.add(gl);
    const lbl = makeLabel(ad(v), { size: 54, scale: 0.0085, depthTest: false }); lbl.position.y = 0.02; g.add(lbl);
    g.userData = { i, base: g.position.y, sphere: s }; g.visible = !BT.removed.has(i); orbGroup.add(g);
  });
}
function orbAnswer(i) { if (!BT || BT.phase !== 'answer' || G.answerMode === 'type' || BT.removed.has(i) || !BT.choices) return; submitAnswer(ad(BT.choices[i]), i); }
function submitAnswer(given, orbI) {
  const q = BT.q, ok = isCorrect(q, given);
  recordAnswer(q, given, ok); BT.phase = 'anim'; show('answers', false); show('keypad', false);
  const og = orbI != null ? orbGroup.children.find(c => c.userData.i === orbI) : null;
  if (og) { burst(og.position.x, og.position.y, og.position.z, 24, ok ? [0x7dffb0, 0xffffff, 0xffd166] : [0xff4d6d, 0xffffff]); }
  clearOrbs();
  if (BT.mode === 'quiz') return quizResult(ok, given);
  if (!ok) return battleWrong(given);
  battleCorrect();
}
function quizResult(ok, given) {
  if (BT.total) {
    BT.asked++; if (ok) { BT.correct++; Snd.correct(); floatText(HERO.pos.x, HERO.pos.y + 2.4, HERO.pos.z, 'Rigtigt!', '#7dffb0'); }
    const fin = () => { if (!BT) return; if (BT.asked >= BT.total) { const cb = BT.onDone, c = BT.correct; endBattleUI(); cb && cb(c); } else nextQuizQuestion(); };
    if (ok) after(0.5, fin); else { Snd.wrong(); showReview(given); BT.afterReview = fin; } return;
  }
  if (ok) { BT.correct++; Snd.correct(); floatText(HERO.pos.x, HERO.pos.y + 2.4, HERO.pos.z, 'Rigtigt!', '#7dffb0');
    if (BT.correct >= (BT.n || 1)) { const cb = BT.onDone; endBattleUI(); cb && cb(true); return; }
    after(0.5, () => BT && nextQuizQuestion()); return; }
  Snd.wrong(); showReview(given, BT.n ? 'Ikke helt — prøv en ny opgave!' : null);
  BT.afterReview = () => { if (BT.failEnds) { const cb = BT.onDone; endBattleUI(); cb && cb(false); } else nextQuizQuestion(); };
}
function showReview(given, extra) {
  const q = BT.q; BT.phase = 'review';
  $('rvT').innerHTML = `Ikke helt! Det rigtige svar var <b style="color:#fff">${esc(q.displayAnswer)}</b>` + (given ? ` <span style="opacity:.75">(du svarede ${esc(given)})</span>` : '');
  const col = columnForm(q); $('rvCol').innerHTML = col ? `<pre>${esc(col)}</pre>` : '';
  $('rvTip').textContent = '💡 ' + (q.tip || '') + (extra ? ' ' + extra : '');
  show('review', true);
}
function battleWrong(given) {
  Snd.wrong(); BT.streak = 0; if (BT.bossShieldActive) BT.bossShieldCombo = 0;
  const q = BT.q;
  G.pendingGhost = q.table ? { kind: 'table', table: q.table, label: `${q.table}-tabellen` } : { kind: 'category', id: q.statCat, label: (CAT_LABELS[q.statCat] || q.category).replace(/ \(.*\)/, '') };
  monsterAttack(1, () => { showReview(given); BT.afterReview = () => { if (G.hp <= 0) return defeat(); enterChoose(); }; });
}
function battleCorrect() {
  const st = heroStats(), elapsed = GT - BT.qStart, fast = G.timeBonus && elapsed <= 12;
  BT.streak++; Snd.correct();
  const a = BT.action;
  let broke = false;
  if (BT.bossShieldActive) {
    BT.bossShieldCombo++;
    if (BT.bossShieldCombo >= BT.mon.combo) { broke = true; flashScreen(0.4); hitStop(0.12); BT.bossShieldActive = false; BT.bossShieldCombo = 0; Snd.shieldBreak(); burst(BT.m.pos.x, BT.m.pos.y + 2, BT.m.pos.z, 60, [0x9fe8ff, 0xffffff, 0xffd166], 7); fxBall(BT.m.pos.x, BT.m.pos.y + 2, BT.m.pos.z, 3, 0x9fe8ff, 0.5); logB('💥 <b>Tal-skjoldet blev knust!</b> Nu kan du ramme bossen!'); BT.m.shieldMesh && (BT.m.shieldMesh.visible = false); }
    else logB(`🛡️ Rigtigt! Tal-skjold: <b>${BT.bossShieldCombo}/${BT.mon.combo}</b> — svar rigtigt ${BT.mon.combo - BT.bossShieldCombo === 1 ? 'én gang' : (BT.mon.combo - BT.bossShieldCombo) + ' gange'} til i træk!`);
  }
  if (a === 'defend') {
    const heal = Math.max(12, Math.round(st.maxHp * 0.28)); G.hp = Math.min(st.maxHp, heroHp() + heal); BT.shieldActive = true; Snd.heal();
    floatText(HERO.pos.x, HERO.pos.y + 2.4, HERO.pos.z, `+${heal} HP`, '#7dffb0'); fxRing(HERO.pos.x, HERO.pos.y, HERO.pos.z, 2.2, 0x7dffb0, 0.5); $('heal').style.opacity = 0.8;
    if (!broke) logB(`🛡️ Rigtigt svar! +${heal} HP og halv skade næste runde.` + (BT.bossShieldActive ? ` (Tal-skjold: ${BT.bossShieldCombo}/2)` : ''));
    after(0.7, () => monsterAttack(0.6, afterRound));
    return;
  }
  let dmg = Math.round(st.atk * (a === 'power' ? 1.95 : 1) * (fast ? 1.35 : 1) * rand(0.9, 1.1));
  heroAttack(a === 'power', () => {
    if (BT.bossShieldActive) { floatText(BT.m.pos.x, BT.m.pos.y + 3, BT.m.pos.z, 'SKJOLD!', '#9fe8ff', 24); Snd.shield(); }
    else {
      BT.mon.hp = Math.max(0, BT.mon.hp - dmg); Snd.hit(); BT.m.hurt = 0.35; BT.m.M.flashT = 0.18; hitStop(a === 'power' ? 0.11 : 0.07); CAM.punch = a === 'power' ? 1 : 0.5; if (a === 'power') flashScreen(0.25); if (BT.mon.hp <= 0) { slowMo(0.7, 0.3); flashScreen(0.3); }
      floatText(BT.m.pos.x, BT.m.pos.y + (BT.mon.boss ? 4 : 2.4), BT.m.pos.z, `-${dmg}`, a === 'power' ? '#ffd166' : '#ffffff', a === 'power' ? 36 : 28);
      if (fast) floatText(BT.m.pos.x, BT.m.pos.y + 3.2, BT.m.pos.z, '⚡ Lynhurtig!', '#9fe8ff', 20);
      if (!broke) logB(`${a === 'power' ? '💥 ' + CLASSES[G.heroClass].powerName + '!' : '⚔️ Rigtigt!'} Du gav <b>${dmg}</b> skade.${BT.streak >= 3 ? ` 🔥 ${BT.streak} i træk!` : ''}`);
      if (BT.mon.boss && !BT.phase2 && BT.mon.hp > 0 && BT.mon.hp <= BT.mon.maxHp * 0.5) { BT.phase2 = true; BT.bossShieldActive = true; BT.bossShieldCombo = 0; Snd.roar(); logB(`👑 <b>${esc(BT.mon.name)}:</b> “${esc(BT.mon.line)}” <br>Bryd Tal-skjoldet med <b>2 rigtige svar i træk</b>!`); addBossShield(); }
    }
    updateBattleUI();
    if (BT.mon.hp <= 0) return after(0.5, victory);
    after(0.45, () => monsterAttack(0.6, afterRound));
  });
}
function afterRound() { if (!BT) return; if (G.hp <= 0) return after(0.4, defeat); enterChoose(); }
function addBossShield() { const m = BT.m; if (!m.shieldMesh) { m.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })); m.shieldMesh.scale.setScalar(m.d.shape === 'dragon' ? 4 : 2.6); m.shieldMesh.position.y = m.d.shape === 'dragon' ? 2.2 : 1.8; m.M.root.add(m.shieldMesh); m.shieldMesh.scale.divideScalar(m.M.scale); } m.shieldMesh.visible = true; Snd.shield(); }
function monsterAttack(mult, done) {
  if (!BT) return;
  const st = heroStats(), m = BT.m;
  let dmg = Math.max(2, Math.round(BT.mon.atk * (BT.phase2 ? 1.2 : 1) * mult * rand(0.9, 1.1) - st.def * 0.72));
  dmg = Math.max(1, Math.round(dmg * (1 - (st.petDef || 0))));
  const halved = BT.shieldActive; if (halved) { dmg = Math.max(1, Math.round(dmg / 2)); BT.shieldActive = false; }
  m.lunge = 0.01; Snd.whoosh();
  after(0.22, () => {
    if (!BT) return;
    G.hp = Math.max(0, heroHp() - dmg); Snd.hurt(); HERO.hurt = 0.35; hitStop(0.06); CAM.shake = S.reduced ? 0.05 : 0.18; $('vignette').style.opacity = S.reduced ? 0.4 : 0.85;
    floatText(HERO.pos.x, HERO.pos.y + 2.3, HERO.pos.z, `-${dmg}${halved ? ' 🛡️' : ''}`, '#ff8fa3', 26);
    if (m.d.shape === 'dragon' || m.d.shape === 'imp' || m.d.shape === 'drake') for (let k = 0; k < 24; k++) { const t = k / 24; emit(lerp(m.pos.x, HERO.pos.x, t), lerp(m.pos.y + 2, HERO.pos.y + 1.2, t), lerp(m.pos.z, HERO.pos.z, t), rand(-.5, .5), rand(0, 1), rand(-.5, .5), pick([0xff6a1a, 0xffd166, 0xff3b1a]), 0.6, -1); }
    burst(HERO.pos.x, HERO.pos.y + 1.2, HERO.pos.z, 10, [0xff8fa3, 0xffffff], 3);
    updateBattleUI();
    after(0.35, done);
  });
}
function heroAttack(power, onHit) {
  const cls = G.heroClass, m = BT.m, tgt = m.pos.clone(); tgt.y += BT.mon.boss ? (m.d.shape === 'dragon' ? 2.5 : 2.2) : 1;
  const from = HERO.pos.clone(); from.y += 1.5;
  HERO.attackT = 0.01; HERO.power = power;
  if (cls === 'ridder') {
    Snd.sword(); HERO.lunge = 0.01;
    after(0.2, () => { const sl = new THREE.Mesh(new THREE.TorusGeometry(power ? 2 : 1.3, 0.08, 6, 24, Math.PI), new THREE.MeshBasicMaterial({ color: hdr(power ? 0xffd166 : 0xffffff, 1.6), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })); sl.position.copy(tgt); sl.lookAt(HERO.pos.x, tgt.y, HERO.pos.z); sl.rotateZ(rand(-0.6, 0.6)); scene.add(sl); shots.push({ mesh: sl, fade: 0.3, t: 0 }); burst(tgt.x, tgt.y, tgt.z, power ? 40 : 18, [0xffffff, 0xffd166, 0x9fe8ff], 5); if (power) { fxRing(m.pos.x, m.pos.y, m.pos.z, 4, 0xffd166, 0.5); CAM.shake = 0.15; } onHit(); });
  } else {
    const n = power ? (cls === 'bueskytte' ? 5 : 3) : 1;
    cls === 'troldmand' ? Snd.magic() : Snd.arrow();
    for (let k = 0; k < n; k++) after(0.12 + k * 0.09, () => {
      let mesh;
      if (cls === 'troldmand') { mesh = new THREE.Group(); mesh.add(new THREE.Mesh(new THREE.SphereGeometry(power ? 0.3 : 0.22, 12, 10), new THREE.MeshBasicMaterial({ color: hdr(power ? 0xffd166 : 0x9fe8ff, 2) }))); const gl = glowSprite(power ? 0xffd166 : 0x7fd3ff, 1.4, 0.8, mesh); }
      else { mesh = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 5), B(0x8a5a2a)); sh.rotation.x = Math.PI / 2; mesh.add(sh); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), B(0xdddddd)); tip.rotation.x = Math.PI / 2; tip.position.z = 0.5; mesh.add(tip); }
      const off = new THREE.Vector3(rand(-0.6, 0.6) * (n > 1), rand(-0.3, 0.5) * (n > 1), 0);
      mesh.position.copy(from).add(off); scene.add(mesh);
      shots.push({ mesh, from: mesh.position.clone(), to: tgt.clone().add(new THREE.Vector3(rand(-.3, .3), rand(-.3, .3), rand(-.3, .3))), t: 0, dur: cls === 'troldmand' ? 0.38 : 0.24, arc: cls === 'troldmand' ? 1 : 0.4, trail: cls === 'troldmand' ? (power ? 0xffd166 : 0x9fe8ff) : null,
        onHit: () => { burst(tgt.x, tgt.y, tgt.z, power ? 26 : 14, cls === 'troldmand' ? [0x9fe8ff, 0xb07bff, 0xffffff, 0xffd166] : [0xffffff, 0xffd166], 5); if (k === n - 1) onHit(); else Snd.hit(); } });
    });
  }
}
function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.t += dt;
    if (s.fade) { s.mesh.material.opacity = 0.9 * (1 - s.t / s.fade); s.mesh.scale.setScalar(1 + s.t * 2); if (s.t >= s.fade) { scene.remove(s.mesh); shots.splice(i, 1); } continue; }
    const k = Math.min(1, s.t / s.dur); s.mesh.position.lerpVectors(s.from, s.to, k); s.mesh.position.y += Math.sin(k * Math.PI) * s.arc;
    s.mesh.lookAt(s.to); if (s.trail && Math.random() < 0.8) emit(s.mesh.position.x, s.mesh.position.y, s.mesh.position.z, rand(-.3, .3), rand(-.3, .3), rand(-.3, .3), s.trail, 0.4, 0);
    if (k >= 1) { scene.remove(s.mesh); shots.splice(i, 1); s.onHit && s.onHit(); }
  }
}
function useScroll() {
  if (!BT || BT.phase !== 'answer' || BT.hinted) return;
  if (G.scrolls <= 0) { toast('Du har ingen Visdomsruller! Køb dem hos Smed Gnist.', 'warn'); return; }
  G.scrolls--; BT.hinted = true; Snd.magic();
  logB('📜 <b>Visdomsrulle:</b> ' + esc(BT.q.tip || 'Tænk dig godt om!'));
  if (G.answerMode !== 'type' && BT.choices) { const wrong = BT.choices.map((v, i) => i).filter(i => Math.abs(BT.choices[i] - BT.q.answer) > 0.001).sort(() => Math.random() - 0.5).slice(0, 2); wrong.forEach(i => BT.removed.add(i)); renderAnswers(); orbGroup.children.forEach(c => c.visible = !BT.removed.has(c.userData.i)); }
  updateBattleUI();
}
function usePotion() {
  if (!BT || BT.mode !== 'battle' || BT.phase !== 'choose') { if (!BT) return explorePotion(); return; }
  if (G.potions <= 0) { toast('Du har ingen eliksirer!', 'warn'); return; }
  const st = heroStats(); if (heroHp() >= st.maxHp) { toast('Du har allerede fuldt liv!'); return; }
  G.potions--; const h = Math.round(st.maxHp * 0.5); G.hp = Math.min(st.maxHp, G.hp + h); Snd.heal(); floatText(HERO.pos.x, HERO.pos.y + 2.4, HERO.pos.z, `+${h} HP`, '#7dffb0'); fxRing(HERO.pos.x, HERO.pos.y, HERO.pos.z, 2.2, 0x7dffb0); $('heal').style.opacity = 0.8;
  logB(`🧪 Du drak en Helbredelseseliksir: +${h} HP.`); updateBattleUI();
}
function explorePotion() { if (G.potions <= 0) { toast('Du har ingen eliksirer!', 'warn'); return; } const st = heroStats(); if (heroHp() >= st.maxHp) { toast('Du har allerede fuldt liv!'); return; } G.potions--; G.hp = Math.min(st.maxHp, G.hp + Math.round(st.maxHp * 0.5)); Snd.heal(); $('heal').style.opacity = 0.8; saveGame(); }
function flee() {
  if (!BT || BT.mode !== 'battle' || BT.phase !== 'choose') return;
  const m = BT.m; m.inBattle = false; m.calm = 5; if (m.boss) { m.pos.x = bossArena.x; m.pos.z = bossArena.z; m.pos.y = groundY(m.pos.x, m.pos.z); HERO.pos.set(bossArena.x - BT.dir.x * 11, 0, bossArena.z - BT.dir.z * 11); HERO.pos.y = groundY(HERO.pos.x, HERO.pos.z); } toast('Du flygtede sikkert tilbage uden straf.', 'info'); endBattleUI(); saveGame();
}
function endBattleUI() { clearOrbs(); BT = null; setBattleUI(false); show('problem', false); show('review', false); show('answers', false); show('keypad', false); $('streak').textContent = ''; }
function updateBattleUI() {
  if (!BT) return;
  const st = heroStats(), hp = heroHp();
  $('bhName').textContent = `${G.name} · Lvl ${G.level}`; $('bhHpT').textContent = `${hp}/${st.maxHp}`; $('bhHp').style.width = (hp / st.maxHp * 100) + '%';
  $('bhStatus').textContent = (BT.shieldActive ? '🛡️ Halv skade næste runde ' : '') + (G.timeBonus && BT.mode === 'battle' ? '⏱ Tidsbonus til' : '');
  if (BT.mode === 'battle') {
    $('mName').textContent = BT.mon.name; $('mHpF').style.width = (BT.mon.hp / BT.mon.maxHp * 100) + '%'; $('mHpT').textContent = `${BT.mon.hp}/${BT.mon.maxHp}`;
    $('shieldPips').textContent = BT.bossShieldActive ? `🛡️ TAL-SKJOLD  ${'◆'.repeat(BT.bossShieldCombo)}${'◇'.repeat(Math.max(0, BT.mon.combo - BT.bossShieldCombo))}` : '';
  }
  $('iPotN').textContent = G.potions; $('iScrN').textContent = G.scrolls;
  $('streak').textContent = BT.streak >= 2 ? `🔥 ${BT.streak} i træk` : '';
}
function updateBattle(dt) {
  if (!BT) return;
  // orb bobbing / time ring
  orbGroup.children.forEach((c, i) => { c.position.y = c.userData.base + Math.sin(GT * 2 + i) * 0.12; c.userData.sphere.scale.setScalar(1 + Math.sin(GT * 4 + i) * 0.05); });
  if (BT.phase === 'answer' && G.timeBonus && BT.mode === 'battle') { const left = Math.max(0, 12 - (GT - BT.qStart)); $('timeRing').style.setProperty('--p', (left / 12 * 100) + '%'); $('timeRing').textContent = Math.ceil(left); }
  if (BT.mode !== 'battle') return;
  const m = BT.m;
  // monster lunge
  if (m.lunge > 0) { m.lunge += dt; const k = m.lunge / 0.45, f = k < 0.5 ? k * 2 : 2 - k * 2; m.pos.copy(BT.homeM).addScaledVector(BT.dir, -f * (BT.mon.boss ? 2.2 : 1.6)); m.pos.y = groundY(m.pos.x, m.pos.z); if (k >= 1) { m.lunge = 0; m.pos.copy(BT.homeM); } }
  if (m.hurt > 0) { m.hurt -= dt; m.M.root.position.x += Math.sin(GT * 60) * 0.03; }
  animateBody(m.M, GT, 0.15, dt);
}
function victory() {
  if (!BT) return;
  const m = BT.m, mon = BT.mon, wasBoss = mon.boss, wasGhost = !!m.ghost;
  Snd.victory(); burst(m.pos.x, m.pos.y + 1.5, m.pos.z, 70); fxBall(m.pos.x, m.pos.y + 1.5, m.pos.z, 2.5, 0xffd166, 0.4);
  m.alive = false; world.remove(m.M.root); if (m.shadow) world.remove(m.shadow); monsters.splice(monsters.indexOf(m), 1);
  { const pb = petBonus(); mon.xp = Math.round(mon.xp * (1 + pb.xp)); mon.gold = Math.round(mon.gold * (1 + pb.gold)); }
  G.xp += mon.xp; G.gold += mon.gold; G.monstersDefeated++;
  const lines = [`⭐ +${mon.xp} XP`, `🪙 +${mon.gold} guld`];
  if (!wasBoss && Math.random() < 0.12) { G.potions++; lines.push('🧪 +1 Helbredelseseliksir'); }
  if (!wasBoss && Math.random() < 0.1) { G.scrolls++; lines.push('📜 +1 Visdomsrulle'); }
  if (wasGhost) { G.ghostsCaught++; G.pendingGhost = null; lines.push('👻 Fejl-Spøgelset er fanget!'); }
  if (m.d.green && G.quests.krumme.status === 'active') { G.quests.krumme.greenMonsters++; if (G.quests.krumme.greenMonsters >= 5) lines.push('📋 Krummes opgave er klar — gå tilbage til ham!'); }
  if (ZONE.id === 'talskoven' && G.quests.birk.status === 'active') { G.quests.birk.forestWins++; if (G.quests.birk.forestWins >= 4) lines.push('📋 Birks opgave er klar — gå tilbage til ham!'); }
  // materials: bosses always drop 1–2, normal monsters 25 %
  const matId = ZONE.material; if (matId && !wasGhost && (wasBoss || Math.random() < 0.25)) { const q = wasBoss ? 1 + (Math.random() < 0.5 ? 1 : 0) : 1; G.materials[matId] = (G.materials[matId] || 0) + q; lines.push(`💎 +${q} ${MATERIALS[matId].name}`); }
  // zone quest progress
  const zq = zqState(ZONE.id); if (zq.status === 'active') { const ch = zoneQuest(ZONE).chapters[zq.ch]; if (ch.kind === 'kills' && !wasGhost && !wasBoss) { zq.kills++; if (zq.kills >= ch.target) lines.push(`📋 ${ch.title} er klar — gå tilbage til ${zoneQuest(ZONE).name}!`); } if (ch.kind === 'boss' && wasBoss) { zq.boss = 1; lines.push(`📋 ${ch.title} er klar — gå tilbage til ${zoneQuest(ZONE).name}!`); } }
  let title = wasGhost ? 'Spøgelse fanget!' : 'Sejr!', after2 = null;
  if (wasBoss) {
    title = `${mon.name} er besejret!`; if (!G.defeatedBosses.includes('boss_' + ZONE.id)) G.defeatedBosses.push('boss_' + ZONE.id); winPet(lines);
    const zi = ZONES.indexOf(ZONE), nx = ZONES[zi + 1]; if (nx && !G.unlockedZones.includes(nx.id)) G.unlockedZones.push(nx.id);
    G.potions += 2; G.scrolls += 2; lines.push('🧪 +2 eliksirer · 📜 +2 Visdomsruller');
    if (ZONE.classic) {
      if (!G.storyProgress.crystalsCollected.includes(ZONE.id)) G.storyProgress.crystalsCollected.push(ZONE.id);
      lines.push(`💎 Du fandt <b>${ZONE.crystal}</b>!`);
      const n = G.storyProgress.crystalsCollected.length; lines.push(n < 3 ? `Flot klaret, ${esc(G.name)}! Du har allerede samlet ${n} ud af 3 Tal-Krystaller!` : '<b>Alle Tre Tal-Krystaller er samlet!</b>');
      if (n === 3 && !G.storyProgress.finaleSeen) after2 = finale;
    } else lines.push(`🔮 <b>${ZONE.crystal}</b> lyser igen!`);
    if (nx) lines.push(`🗺 <b>${nx.name}</b> er nu åben! Gå gennem portalen.`);
    const cap = enchantCap(highestZoneNum()); if (cap > enchantCap(ZONE.num)) lines.push(`✨ Du kan nu fortrylle op til +${cap} hos Købmanden!`);
    if (mon.finale === 'emperor' && !G.storyProgress.emperorFinaleSeen) after2 = finaleEmperor;
    if (mon.finale === 'titan' && !G.storyProgress.titanFinaleSeen) after2 = finaleTitan;
    showCrystal();
  }
  const lv = levelUps(); if (lv) lines.push(`🎉 <b>Nyt niveau! Du er nu Lvl ${G.level}</b> — fuldt liv!`);
  endBattleUI(); saveGame();
  if (!wasBoss && !wasGhost) { const zid = ZONE.id, re = () => { if (!ZONE || ZONE.id !== zid) return; if (BT) return after(3, re); if (monsters.filter(x => !x.boss && !x.ghost).length < 9) spawnMonster(m.type); }; after(22, re); }
  if (G.pendingGhost && !wasGhost && Math.random() < 0.45) after(6, () => ZONE && spawnGhost());
  openReward(title, lines.filter(Boolean).join('<br>'), after2);
}
function levelUps() { let n = 0; while (G.xp >= xpNeed(G.level)) { G.xp -= xpNeed(G.level); G.level++; n++; } if (n) { G.hp = heroStats().maxHp; Snd.levelUp(); burst(HERO.pos.x, HERO.pos.y + 1, HERO.pos.z, 60, [0xffd166, 0x7fd3ff, 0xffffff], 6); fxRing(HERO.pos.x, HERO.pos.y, HERO.pos.z, 4, 0xffd166, 0.8); } return n; }
function defeat() {
  if (!BT) return;
  const m = BT.m; m.inBattle = false; m.calm = 8; m.hpReset = true; if (m.boss) { m.pos.x = bossArena.x; m.pos.z = bossArena.z; m.pos.y = groundY(m.pos.x, m.pos.z); }
  Snd.defeat(); endBattleUI();
  G.hp = heroStats().maxHp; HERO.pos.set(ZONE.start[0], 0, ZONE.start[1] - 3); saveGame();
  openReward('Du blev slået ud!', `Bare rolig — helte rejser sig igen! 💪<br>Du er tilbage ved zonens indgang med fuldt liv.<br><span style="font-size:15px;opacity:.85">Tip: Brug 🛡️ Forsvar og 🧪 eliksirer, når livet er lavt — og læs tippet, når et svar driller.</span>`);
}
