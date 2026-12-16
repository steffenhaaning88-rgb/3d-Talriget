'use strict';
/* ==========================================================================
   Shared code for the Tal-Riget spin-offs (Monsterstormen & Tårnforsvaret).
   Uses the 3D game's math engine, zones, monsters, models and effects.
   Each game defines a GAME object and calls boot().
   ========================================================================== */

const show = (id, on) => $(id).classList.toggle('hidden', !on);
const PROFILE_3D_KEYS = ['talrigets3d_save_v1', 'talrigets_helte_save_v1'];
let ZONE = null, RUN = null, PAUSED = false, GT = 0;
const TEMPO = { roligt: 0.7, normal: 1, hurtigt: 1.25 };
const tempo = () => TEMPO[G && G.tempo] || 1;

/* ---------------- profile & save ---------------- */
function newProfile(o) {
  return {
    name: (o.name || '').trim().slice(0, 20) || 'Regnehelt', heroClass: CLASSES[o.heroClass] ? o.heroClass : 'ridder',
    grade: clamp(Number(o.grade) || 3, 2, 4), answerMode: o.answerMode === 'type' ? 'type' : 'choose', tempo: 'normal',
    coins: 0, upg: {}, stars: {}, unlocked: 1, mathStats: emptyStats(), weekLog: {}, totalAnswers: 0, correctAnswers: 0
  };
}
function saveProfile() { if (G) store.set(GAME.saveKey, JSON.stringify(G)); }
function loadProfile() {
  try {
    const d = JSON.parse(store.get(GAME.saveKey) || 'null'); if (!d || !d.name) return null;
    const p = newProfile(d);
    ['coins', 'unlocked', 'totalAnswers', 'correctAnswers'].forEach(k => p[k] = Math.max(k === 'unlocked' ? 1 : 0, Number(d[k]) || 0));
    p.unlocked = Math.min(p.unlocked, ZONES.length); p.tempo = TEMPO[d.tempo] ? d.tempo : 'normal';
    if (d.upg && typeof d.upg === 'object') p.upg = d.upg; if (d.stars && typeof d.stars === 'object') p.stars = d.stars;
    if (d.mathStats && d.mathStats.categories) p.mathStats = d.mathStats; if (d.weekLog && typeof d.weekLog === 'object') p.weekLog = d.weekLog;
    return p;
  } catch (e) { return null; }
}
function hero3D() {
  for (const k of PROFILE_3D_KEYS) { try { const d = JSON.parse(store.get(k) || 'null'); if (d && d.name && d.heroClass) return d; } catch (e) { } }
  return null;
}
const upLv = id => (G.upg && G.upg[id]) || 0;

/* ---------------- small UI helpers ---------------- */
let toastT = 0;
function toast(msg, cls = '') { const t = $('toast'); t.textContent = msg; t.className = 'show ' + cls; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 2200); }
let banT = 0;
function banner(big, small = '', dur = 2.4) { $('bBig').textContent = big; $('bSmall').textContent = small; $('banner').classList.add('show'); clearTimeout(banT); banT = setTimeout(() => $('banner').classList.remove('show'), dur * 1000); }
function closeOverlays() { ['title', 'create', 'map', 'settings', 'result', 'pause'].forEach(id => show(id, false)); }
function starStr(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }

/* ---------------- title / hero ---------------- */
function openTitle() {
  stopRun(); closeOverlays(); show('title', true); $('hud').classList.add('hidden');
  const own = loadProfile(), h3 = hero3D(), btns = [];
  if (own) btns.push(`<button class="btn green" id="tCont">▶ Fortsæt som ${esc(own.name)}</button>`);
  else if (h3) btns.push(`<button class="btn green" id="tImport">🦸 Spil som ${esc(h3.name)}<small style="display:block;font-size:12px;opacity:.85">helten fra 3D-eventyret</small></button>`);
  btns.push(`<button class="btn ${own || h3 ? 'blue' : 'green'}" id="tNew">✨ Ny helt</button>`);
  $('titleBtns').innerHTML = btns.join('');
  if ($('tCont')) $('tCont').onclick = () => { Snd.init(); G = own; openMap(); };
  if ($('tImport')) $('tImport').onclick = () => { Snd.init(); G = newProfile(h3); saveProfile(); toast(`Velkommen, ${G.name}!`); openMap(); };
  $('tNew').onclick = () => { Snd.init(); if (own && !confirm('Vil du starte forfra med en ny helt? Dine stjerner og opgraderinger her bliver slettet.')) return; openCreate(); };
}
const NEW = { cls: 'ridder', grade: 3, mode: 'choose' };
function openCreate() {
  closeOverlays(); show('create', true); const h3 = hero3D();
  if (h3) { NEW.cls = h3.heroClass; NEW.grade = clamp(Number(h3.grade) || 3, 2, 4); NEW.mode = h3.answerMode === 'type' ? 'type' : 'choose'; $('cName').value = h3.name; }
  const draw = () => {
    $('cClass').innerHTML = Object.values(CLASSES).map(c => `<div class="choice ${NEW.cls === c.id ? 'on' : ''}" data-c="${c.id}"><div class="em">${c.em}</div><b>${c.name}</b><span>${GAME.classPerk[c.id]}</span></div>`).join('');
    $('cGrade').innerHTML = [2, 3, 4].map(g => `<div class="choice ${NEW.grade === g ? 'on' : ''}" data-g="${g}"><b>${g}. klasse</b></div>`).join('');
    $('cMode').innerHTML = [['choose', '🔵 Vælg mellem 4 svar'], ['type', '⌨️ Skriv svaret selv']].map(([m, t]) => `<div class="choice ${NEW.mode === m ? 'on' : ''}" data-m="${m}"><b>${t}</b></div>`).join('');
  };
  draw();
  $('create').onclick = e => {
    const c = e.target.closest('[data-c]'), g = e.target.closest('[data-g]'), m = e.target.closest('[data-m]');
    if (c) NEW.cls = c.dataset.c; if (g) NEW.grade = +g.dataset.g; if (m) NEW.mode = m.dataset.m; if (c || g || m) { Snd.click(); draw(); }
  };
  $('cBack').onclick = openTitle;
  $('cGo').onclick = () => { G = newProfile({ name: $('cName').value, heroClass: NEW.cls, grade: NEW.grade, answerMode: NEW.mode }); saveProfile(); openMap(); };
}

/* ---------------- map / upgrades / stats ---------------- */
let mapTab = 'zones';
function openMap() {
  stopRun(); closeOverlays(); show('map', true); $('hud').classList.add('hidden'); previewScene();
  $('mapHead').innerHTML = `<span>${CLASSES[G.heroClass].em} <b>${esc(G.name)}</b> · ${G.grade}. klasse</span><span>🪙 <b>${G.coins}</b> mønter · ⭐ ${Object.values(G.stars).reduce((a, b) => a + b, 0)}/${ZONES.length * 3}</span>`;
  $('mapTabs').innerHTML = [['zones', '🗺 Zoner'], ['upg', '🛠 Opgraderinger'], ['stats', '📊 Mine regnetal']].map(([k, t]) => `<div class="tab ${mapTab === k ? 'on' : ''}" data-t="${k}">${t}</div>`).join('') + `<div class="tab" data-t="set">⚙ Indstillinger</div><div class="tab" data-t="home">🏠 Forside</div>`;
  const B = $('mapBody');
  if (mapTab === 'zones') {
    B.className = 'zgrid';
    B.innerHTML = ZONES.map(z => {
      const open = z.num <= G.unlocked, st = G.stars[z.id] || 0, col = '#' + new THREE.Color(z.sky[0]).getHexString(), col2 = '#' + new THREE.Color(z.pal.a).getHexString();
      return `<div class="zcard ${open ? '' : 'locked'}" data-z="${z.id}" style="background:linear-gradient(160deg,${col},${col2})"><i>${z.num}</i><b>${esc(z.name)}</b><span>${open ? starStr(st) : '🔒'}</span><small>${open ? esc(MONSTERS[z.boss].name) : 'Klar zone ' + (z.num - 1)}</small></div>`;
    }).join('');
  } else if (mapTab === 'upg') {
    B.className = 'grid';
    B.innerHTML = GAME.upgrades.map(u => {
      const lv = upLv(u.id), maxed = lv >= u.cost.length, c = maxed ? 0 : u.cost[lv];
      return `<div class="item"><h4>${u.em} ${u.name} <span style="float:right;color:#9fe8ff">${'◆'.repeat(lv)}${'◇'.repeat(u.cost.length - lv)}</span></h4><p>${u.desc}</p>${maxed ? '<b style="color:#7cf29a">Fuldt opgraderet!</b>' : `<button class="btn tiny ${G.coins >= c ? 'green' : ''}" data-u="${u.id}" ${G.coins >= c ? '' : 'disabled'}>Køb · 🪙 ${c}</button>`}</div>`;
    }).join('') + `<p style="grid-column:1/-1;opacity:.8;font-size:13px">Du tjener mønter ved at besejre monstre og klare zoner. Opgraderinger gælder i alle zoner.</p>`;
  } else {
    B.className = '';
    const ms = G.mathStats, pct = G.totalAnswers ? Math.round(G.correctAnswers / G.totalAnswers * 100) : 0, wr = weekReport();
    const bars = Object.entries(CAT_LABELS).map(([k, l]) => { const c = ms.categories[k] || { correct: 0, wrong: 0 }, t = c.correct + c.wrong, p = t ? Math.round(c.correct / t * 100) : 0; return `<div class="b"><span>${l}</span><div class="track"><div class="fill" style="width:${p}%;background:${p >= 85 ? '#3bd16f' : p >= 60 ? '#ffd23f' : '#ff6b81'}"></div></div><span style="width:90px;text-align:right">${t ? p + ' % (' + t + ')' : '—'}</span></div>`; }).join('');
    const errs = (ms.recentErrors || []).slice(0, 6).map(e => `<div>${esc(e.q)} → du svarede <b style="color:#ff8fa3">${esc(e.given)}</b>, rigtigt er <b style="color:#7cf29a">${esc(e.correct)}</b></div>`).join('') || '<div>Ingen fejl endnu — flot!</div>';
    B.innerHTML = `<p style="font-size:17px;font-weight:900">Opgaver i alt: ${G.totalAnswers} · ${pct} % rigtige · Denne uge: ${wr.total} opgaver på ${wr.activeDays} dag(e)</p><div class="bars">${bars}</div><h3 style="margin-top:12px">Seneste fejl at øve</h3><div class="errs" style="font-size:14px;line-height:1.7">${errs}</div>`;
  }
  $('map').onclick = e => {
    const t = e.target.closest('[data-t]'), z = e.target.closest('[data-z]'), u = e.target.closest('[data-u]');
    if (t) { Snd.click(); if (t.dataset.t === 'set') return openSettings(); if (t.dataset.t === 'home') return openTitle(); mapTab = t.dataset.t; openMap(); }
    else if (z) { const Z = zoneById(z.dataset.z); if (Z.num > G.unlocked) { Snd.wrong(); toast(`Klar zone ${Z.num - 1} først!`, 'warn'); return; } startZone(Z); }
    else if (u) { const up = GAME.upgrades.find(x => x.id === u.dataset.u), lv = upLv(up.id); if (lv >= up.cost.length || G.coins < up.cost[lv]) return; G.coins -= up.cost[lv]; G.upg[up.id] = lv + 1; saveProfile(); Snd.levelUp(); toast(`${up.name} er nu niveau ${lv + 1}!`); openMap(); }
  };
}

/* ---------------- settings & pause ---------------- */
let settingsBack = null;
function openSettings() {
  settingsBack = RUN ? 'pause' : 'map'; show('map', false); show('pause', false); show('settings', true);
  $('sVol').value = S.vol; $('sQual').value = S.quality; $('sRed').checked = !!S.reduced;
  $('sMode').value = G.answerMode; $('sGrade').value = String(G.grade); $('sTempo').value = G.tempo;
}
function closeSettings() { show('settings', false); if (settingsBack === 'pause') show('pause', true); else openMap(); }
function wireSettings() {
  $('sVol').oninput = e => { S.vol = +e.target.value; Snd.setVol(S.vol); saveSettings(); };
  $('sQual').onchange = e => { S.quality = e.target.value; renderer.setPixelRatio(S.quality === 'low' ? 1 : Math.min(devicePixelRatio, 1.5)); resizePost(); saveSettings(); };
  $('sRed').onchange = e => { S.reduced = e.target.checked; saveSettings(); };
  $('sMode').onchange = e => { G.answerMode = e.target.value; saveProfile(); if (Q.phase === 'answer') renderQuiz(); };
  $('sGrade').onchange = e => { G.grade = +e.target.value; saveProfile(); };
  $('sTempo').onchange = e => { G.tempo = e.target.value; saveProfile(); };
  $('settings').querySelector('[data-close]').onclick = closeSettings;
  $('pResume').onclick = () => setPause(false);
  $('pSet').onclick = openSettings;
  $('pQuit').onclick = () => { setPause(false); openMap(); };
  $('pRetry').onclick = () => { setPause(false); startZone(ZONE); };
  $('bPause').onclick = () => setPause(true);
}
function setPause(on) { if (!RUN) return; PAUSED = on; show('pause', on); if (!on) show('settings', false); }

/* ---------------- scene helpers ---------------- */
function applyLook(Z) {
  disposeWorld();
  scene.fog.color.setHex(Z.fog[0]); scene.fog.near = Math.max(Z.fog[1], 55); scene.fog.far = Math.max(Z.fog[2], 170);
  const su = sky.material.uniforms; su.top.value.setHex(Z.sky[0]); su.hor.value.setHex(Z.sky[1]); su.bot.value.setHex(Z.sky[2]); su.sunCol.value.setHex(Z.sunCol);
  hemi.color.setHex(Z.hemi[0]); hemi.groundColor.setHex(Z.hemi[1]); hemi.intensity = clamp(Z.hemi[2], 0.55, 0.85) * 0.78; sun.intensity = clamp(Z.sun, 0.6, 1.05) * 0.72; sun.color.setHex(Z.sunCol);
  sun.position.set(30, 60, 25); sun.target.position.set(0, 0, 0);
  const L = Z.look || {}; clouds.visible = !(L.volcano || L.cave || L.stars || L.underwater || L.moon);
  if (!L.floating && !L.underwater) mountains(Z.mtn, Z.snowCaps, !!L.volcano);
  if (L.stars || L.cave || L.moon) { const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 400; i++) { const d = randDir(1); if (d[1] < 0.05) d[1] = -d[1] + 0.1; p.push(d[0] * 420, d[1] * 420, d[2] * 420); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); world.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, color: 0xffffff, fog: false }))); }
}
const zcol = (Z, k) => Z.pal[k] != null ? Z.pal[k] : k === 'obsA' ? mixHex(Z.pal.a, 0x000000, 0.35) : k === 'obsB' ? mixHex(Z.pal.b, 0x000000, 0.2) : k === 'wall' ? mixHex(Z.pal.a, 0x000000, 0.5) : k === 'decor' ? Z.ccol : Z.pal.a;
const decoGeo = { cone: new THREE.ConeGeometry(1, 1, 7), ball: new THREE.IcosahedronGeometry(1, 0), cyl: new THREE.CylinderGeometry(1, 1, 1, 7), dode: new THREE.DodecahedronGeometry(1, 0) };
// a themed prop: trees in green zones, crystals in caves/space, rocks elsewhere
function prop(Z, x, z, s, r) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r() * 6; world.add(g); const b = Z.biome;
  if ((b === 'meadow' || b === 'forest' || b === 'swamp' || b === 'lagoon') && r() < 0.75) {
    mesh(decoGeo.cyl, T(0x7a4a2a), 0, 0.9 * s, 0, g).scale.set(0.22 * s, 1.8 * s, 0.22 * s);
    const c = b === 'lagoon' ? 0x2fb36a : zcol(Z, 'obsB');
    if (b === 'forest' || r() < 0.4) { for (let k = 0; k < 3; k++) mesh(decoGeo.cone, T(mixHex(c, 0x000000, k * 0.08)), 0, (2 + k * 0.8) * s, 0, g).scale.set((1.4 - k * 0.35) * s, 1.4 * s, (1.4 - k * 0.35) * s); }
    else mesh(decoGeo.ball, T(c), 0, 2.4 * s, 0, g).scale.setScalar(1.3 * s);
  } else if (b === 'cave' || b === 'cosmos' || b === 'sky' || b === 'ice') {
    const col = b === 'ice' ? 0xbfe8ff : Z.ccol;
    for (let k = 0; k < 3; k++) { const m = mesh(decoGeo.cone, T(col, { emissive: col, emissiveIntensity: b === 'ice' ? 0.1 : 0.45 }), (k - 1) * 0.5 * s, 0.8 * s, (k % 2) * 0.4 * s, g); m.scale.set(0.35 * s, (1.6 + k * 0.5) * s, 0.35 * s); m.rotation.z = (k - 1) * 0.3; }
  } else if (b === 'desert' && r() < 0.5) {
    mesh(decoGeo.cyl, T(0x3f9a4a), 0, 1.2 * s, 0, g).scale.set(0.35 * s, 2.4 * s, 0.35 * s);
    mesh(decoGeo.cyl, T(0x3f9a4a), 0.5 * s, 1.4 * s, 0, g).scale.set(0.22 * s, 1 * s, 0.22 * s);
  } else {
    mesh(decoGeo.dode, T(zcol(Z, 'obsA')), 0, 0.5 * s, 0, g).scale.set(1.1 * s, 0.8 * s, 0.9 * s);
    if (r() < 0.5) mesh(decoGeo.dode, T(zcol(Z, 'wall')), 0.8 * s, 0.3 * s, 0.4 * s, g).scale.setScalar(0.5 * s);
  }
  return g;
}

/* HP bar that floats over a monster */
const barBgMat = new THREE.SpriteMaterial({ color: 0x1b1736, transparent: true, opacity: 0.8, depthWrite: false });
function makeBar(w = 1.4) {
  const g = new THREE.Group(), bg = new THREE.Sprite(barBgMat); bg.scale.set(w + 0.12, 0.26, 1); g.add(bg);
  const fill = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xff4d6d, depthWrite: false })); fill.center.set(0, 0.5); fill.position.set(-w / 2, 0, 0.01); fill.scale.set(w, 0.16, 1); g.add(fill);
  g.userData = { fill, w }; g.renderOrder = 6; world.add(g); return g;
}
function setBar(g, frac) { const f = g.userData.fill; f.scale.x = Math.max(0.001, g.userData.w * clamp(frac, 0, 1)); f.material.color.setHex(frac > 0.5 ? 0x3bd16f : frac > 0.25 ? 0xffd23f : 0xff4d6d); }

/* shared monster object */
function makeMonster(type, x, z) {
  const d = MONSTERS[type], M = monsterModel(type); M.scale = (M.scale || 1) * (GAME.monsterScale || 1); M.root.scale.setScalar(M.scale); M.root.position.set(x, 0, z); world.add(M.root);
  const sh = blobShadow((d.boss ? 3 : 1.5) * (GAME.monsterScale || 1)); sh.position.set(x, 0.04, z);
  const bar = makeBar(d.boss ? 2.6 : 1.3);
  return { type, d, M, shadow: sh, bar, x, z, t: rand(0, 5), hp: 1, maxHp: 1, dead: false, dieT: 0, slowT: 0, boss: d.boss, barY: (M.labelY || 2.4) * (M.scale || 1) * (d.boss ? 0.62 : 0.85) };
}
function placeMonster(m, dx, dz, moving, dt) {
  m.t += dt; m.M.root.position.set(m.x, 0, m.z); if (dx || dz) m.M.root.rotation.y = Math.atan2(dx, dz);
  m.shadow.position.set(m.x, 0.04, m.z); m.bar.position.set(m.x, m.barY, m.z); animateBody(m.M, m.t, moving, dt);
  if (m.slowT > 0) { m.slowT -= dt; if (Math.random() < 0.3) emit(m.x + rand(-0.4, 0.4), rand(0.3, 1.5), m.z + rand(-0.4, 0.4), 0, 0.5, 0, 0xbfe8ff, 0.6, 0); }
}
// returns true when the monster died from this hit
function hurtMonster(m, dmg, color = '#fff') {
  if (m.dead) return false; m.hp -= dmg; m.M.flashT = 0.18; setBar(m.bar, m.hp / m.maxHp);
  floatText(m.x, m.barY + 0.4, m.z, '−' + (Math.round(dmg * 10) / 10).toString().replace('.', ','), color, m.boss ? 30 : 22);
  if (m.hp <= 0.001) { m.dead = true; m.dieT = 0.3; Snd.pop(); burst(m.x, 1, m.z, m.boss ? 70 : 24, [m.d.color, m.d.accent, 0xffffff, 0xffd166], m.boss ? 9 : 6); if (m.boss) { flashScreen(0.5); slowMo(0.8, 0.3); Snd.victory(); } return true; }
  Snd.hit(); return false;
}
function removeMonster(m) { world.remove(m.M.root); world.remove(m.shadow); world.remove(m.bar); }
// shrink animation, returns true when finished
function dyingMonster(m, dt) { m.dieT -= dt; m.M.root.scale.setScalar(Math.max(0.01, (m.M.scale || 1) * m.dieT / 0.3)); m.bar.visible = false; if (m.dieT <= 0) { removeMonster(m); return true; } return false; }

/* ---------------- quiz panel ---------------- */
const ORB_COLS = ['linear-gradient(#ff5a7e,#d6204a)', 'linear-gradient(#4fc3ff,#1f7ad6)', 'linear-gradient(#5be38a,#1f9a52)', 'linear-gradient(#ffc94a,#e08a00)'];
const Q = { q: null, kind: 'normal', choices: null, input: '', phase: 'off', streak: 0, n: 0, reviewT: 0, waitT: 0, data: null };
function quizStart() { Q.streak = 0; Q.n = 0; show('quiz', true); quizNext(); }
function quizStop() { Q.phase = 'off'; show('quiz', false); }
function quizNext(force) {
  Q.n++; Q.data = null;
  Q.kind = force ? force.kind : GAME.kindFor(Q.n);
  if (force) Q.data = force.data;
  const K = GAME.kinds[Q.kind], z = ZONE ? ZONE.num : 1;
  const diff = K.diff || (Math.random() < (z <= 6 ? 0.55 : z <= 15 ? 0.4 : 0.25) ? 'easy' : 'medium');
  Q.q = fa(G.grade, diff, { mathStats: G.mathStats, focus: ZONE ? MONSTERS[ZONE.boss].focus : null, adaptive: true });
  Q.input = ''; Q.choices = G.answerMode === 'type' ? null : makeChoices(Q.q); Q.phase = 'answer';
  renderQuiz();
}
function renderQuiz() {
  const K = GAME.kinds[Q.kind];
  $('qCard').className = 'qcard ' + (K.cls || '');
  $('qCard').innerHTML = `${K.badge ? `<em>${K.badge}</em>` : ''}<small>${esc(Q.q.category)}</small><span>${esc(Q.q.question)}</span>`;
  show('review', false);
  if (G.answerMode === 'type') {
    show('answers', false); show('kp', true);
    const k = ['1', '2', '3', '4', '5', '6', '⌫', '7', '8', '9', '0', ',', 'C', 'OK'];
    $('kp').innerHTML = `<div class="disp" id="kDisp">${esc(Q.input) || '&nbsp;'}</div>` + k.map(x => `<button data-k="${x}" class="${x === 'OK' ? 'ok' : x === '⌫' || x === 'C' ? 'del' : ''}">${x}</button>`).join('');
  } else {
    show('kp', false); show('answers', true);
    $('answers').innerHTML = Q.choices.map((v, i) => `<div class="orb" data-i="${i}" style="background:${ORB_COLS[i]}">${esc(ad(v))}<small>${isTouch ? '' : i + 1}</small></div>`).join('');
  }
  $('qStreak').textContent = Q.streak >= 2 ? `🔥 ${Q.streak} i træk` : '';
}
function keyIn(x) {
  if (Q.phase !== 'answer' || G.answerMode !== 'type') return; Snd.click();
  if (x === 'OK' || x === 'Enter') { if (Q.input) submit(Q.input); return; }
  if (x === '⌫' || x === 'Backspace') Q.input = Q.input.slice(0, -1); else if (x === 'C') Q.input = '';
  else if (Q.input.length < 7 && (x !== ',' || !Q.input.includes(','))) Q.input += x;
  $('kDisp').innerHTML = esc(Q.input) || '&nbsp;';
}
function submit(given, orb) {
  if (Q.phase !== 'answer') return;
  const q = Q.q, ok = isCorrect(q, given); recordAnswer(q, given, ok);
  if (RUN) { RUN.answers++; if (ok) RUN.correct++; }
  if (orb != null) { const el = $('answers').children[orb]; if (el) el.classList.add(ok ? 'right' : 'wrongO'); }
  if (ok) {
    Snd.correct(); Q.streak++; if (RUN) RUN.bestStreak = Math.max(RUN.bestStreak, Q.streak);
    $('qCard').classList.add('good'); Q.phase = 'wait'; Q.waitT = 0.35;
    GAME.onCorrect(q, Q.kind, Q.streak, Q.data);
  } else {
    Snd.wrong(); const lost = Q.streak; Q.streak = 0; GAME.onWrong(q, Q.kind, Q.data);
    Q.phase = 'review'; Q.reviewT = 3.6; show('answers', false); show('kp', false); show('review', true);
    const col = columnForm(q);
    $('rvT').innerHTML = `Ikke helt! ${esc(q.question.replace('= ?', '='))} <b style="color:#7cf29a">${esc(q.displayAnswer)}</b>${lost >= 3 ? ` <span style="opacity:.8;font-size:14px">(serien på ${lost} sluttede)</span>` : ''}`;
    $('rvCol').innerHTML = col ? `<pre>${esc(col)}</pre>` : ''; $('rvTip').textContent = '💡 ' + q.tip;
  }
  $('qStreak').textContent = Q.streak >= 2 ? `🔥 ${Q.streak} i træk` : '';
}
function quizTick(rdt) {
  if (Q.phase === 'wait') { Q.waitT -= rdt; if (Q.waitT <= 0) quizNext(); }
  else if (Q.phase === 'review') { Q.reviewT -= rdt; $('rvBar').style.width = clamp(Q.reviewT / 3.6, 0, 1) * 100 + '%'; if (Q.reviewT <= 0) quizNext(); }
}
// replace the current question with a special one (e.g. an upgrade question)
function quizForce(kind, data) { if (Q.phase === 'off') return false; quizNext({ kind, data }); Q.n--; return true; }

function wireQuiz() {
  $('answers').addEventListener('pointerdown', e => { const o = e.target.closest('.orb'); if (o && Q.phase === 'answer') submit(ad(Q.choices[+o.dataset.i]), +o.dataset.i); });
  $('kp').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); keyIn(b.dataset.k); } });
  $('rvOk').onclick = () => { if (Q.phase === 'review') quizNext(); };
  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (RUN && !$('settings').classList.contains('hidden')) closeSettings(); else if (RUN) setPause(!PAUSED); return; }
    if (PAUSED || !RUN) return;
    if (Q.phase === 'review' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter')) { e.preventDefault(); quizNext(); return; }
    if (Q.phase === 'answer') {
      if (G.answerMode === 'type') {
        if (/^[0-9]$/.test(e.key)) keyIn(e.key); else if (e.key === ',' || e.key === '.') keyIn(','); else if (e.code === 'Backspace') keyIn('Backspace');
        else if (e.code === 'Enter' || e.code === 'NumpadEnter') keyIn('Enter'); else if (e.code === 'Delete') keyIn('C');
        else if (GAME.onKey) GAME.onKey(e); return;
      }
      const n = '1234'.indexOf(e.key); if (n >= 0 && Q.choices) { submit(ad(Q.choices[n]), n); return; }
    }
    if (GAME.onKey) GAME.onKey(e);
  });
}

/* ---------------- runs ---------------- */
function startZone(Z) {
  closeOverlays(); ZONE = Z; PAUSED = false;
  RUN = { zone: Z, answers: 0, correct: 0, bestStreak: 0, coins: 0, over: false, t: 0 };
  applyLook(Z); GAME.build(Z); $('hud').classList.remove('hidden');
  $('zTitle').textContent = `Zone ${Z.num} · ${Z.name}`;
  quizStart(); Snd.portal();
}
function stopRun() { RUN = null; PAUSED = false; quizStop(); if (GAME.cleanup) GAME.cleanup(); }
// called by the game when the zone is won or lost
function endRun(won, stars, extra = '') {
  if (!RUN || RUN.over) return; RUN.over = true; quizStop();
  const Z = RUN.zone, pct = RUN.answers ? Math.round(RUN.correct / RUN.answers * 100) : 0;
  let bonus = 0;
  if (won) {
    bonus = 25 + Z.num * 3 + stars * 10; const prev = G.stars[Z.id] || 0; if (stars > prev) G.stars[Z.id] = stars;
    if (Z.num >= G.unlocked && Z.num < ZONES.length) G.unlocked = Z.num + 1;
  }
  G.coins += RUN.coins + bonus; saveProfile(); const run = RUN;
  setTimeout(() => {
    if (RUN !== run) return; $('banner').classList.remove('show'); show('result', true); won ? Snd.victory() : Snd.defeat();
    $('resT').textContent = won ? (Z.num === ZONES.length ? '🏆 Tal-Riget er reddet!' : '🎉 Zonen er klaret!') : '💥 Monstrene slap igennem';
    $('resBody').innerHTML = `${won ? `<div style="font-size:44px;color:#ffd166;letter-spacing:4px">${starStr(stars)}</div>` : `<div style="font-size:15px;opacity:.85">Ingen fare — prøv igen, og husk at hvert rigtigt svar hjælper!${G.tempo !== 'roligt' ? '<br>💡 Tip: Under ⚙ Indstillinger kan du sætte monstrenes tempo til <b>Roligt</b>.' : ''}</div>`}
      ${extra}<div>✅ ${RUN.correct} rigtige af ${RUN.answers} (${pct} %)</div><div>🔥 Bedste serie: ${RUN.bestStreak} i træk</div><div>🪙 +${RUN.coins + bonus} mønter${bonus ? ` <span style="opacity:.75;font-size:14px">(heraf ${bonus} i zone-bonus)</span>` : ''}</div>`;
    const next = won && Z.num < ZONES.length ? ZONES[Z.num] : null;
    $('resBtns').innerHTML = `${next ? `<button class="btn green" id="rNext">Næste zone ▶</button>` : ''}<button class="btn blue" id="rAgain">↻ Prøv igen</button><button class="btn" id="rMap">🗺 Til kortet</button>`;
    if (next) $('rNext').onclick = () => startZone(next);
    $('rAgain').onclick = () => startZone(Z); $('rMap').onclick = openMap;
  }, won ? 1600 : 900);
}
function addCoins(n, x, z) { if (!RUN) return; RUN.coins += n; if (x != null) floatText(x, 2.2, z, '+' + n + ' 🪙', '#ffd166', 18); }

/* background scene shown behind the menus */
function previewScene() {
  const Z = ZONES[clamp((G ? G.unlocked : 1) - 1, 0, ZONES.length - 1)]; applyLook(Z);
  const gr = mesh(new THREE.CircleGeometry(90, 40), T(Z.pal.b), 0, 0, 0); gr.rotation.x = -Math.PI / 2; gr.castShadow = false;
  const r = mulberry(Z.seed || 5); for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 8 + r() * 40; prop(Z, Math.cos(a) * d, Math.sin(a) * d, 0.8 + r() * 0.8, r); }
  MENU_CAM = true;
}
let MENU_CAM = true;

/* ---------------- loop ---------------- */
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const rdt = Math.min(0.05, (now - last) / 1000); last = now; GT += rdt; U_TIME.value = GT;
  JUICE.flash = Math.max(0, JUICE.flash - rdt * 2.5); if (gradePass) gradePass.uniforms.uFlash.value = JUICE.flash;
  if (RUN && !PAUSED) {
    quizTick(rdt);
    const k = juiceScale(rdt) * (Q.phase === 'review' ? 0.35 : 1) * (GAME.speedMul ? GAME.speedMul() : 1);
    RUN.t += rdt * k; GAME.update(rdt * k, rdt);
    MENU_CAM = false;
  } else if (!RUN) {
    const a = GT * 0.05; camera.position.set(Math.cos(a) * 34, 14, Math.sin(a) * 34); camera.lookAt(0, 3, 0);
  }
  if (!PAUSED) { updateParticles(rdt); updateFx(rdt); }
  updateFloat(rdt);
  clouds.rotation.y += rdt * 0.004;
  renderFrame(rdt);
}
function onResize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); resizePost(); if (RUN && GAME.onResize) GAME.onResize(); }

function boot() {
  document.title = GAME.title; $('logoT').innerHTML = `${GAME.logo}<small>${GAME.sub}</small>`; $('introT').innerHTML = GAME.intro; $('helpT').innerHTML = GAME.help;
  if (S.quality === 'low') renderer.setPixelRatio(1);
  setupPost(); wireQuiz(); wireSettings(); if (GAME.wire) GAME.wire();
  addEventListener('resize', onResize); onResize();
  addEventListener('visibilitychange', () => { if (document.hidden && RUN && !RUN.over) setPause(true); });
  G = loadProfile(); previewScene(); openTitle(); requestAnimationFrame(loop);
}
