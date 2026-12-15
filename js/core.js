'use strict';

if (!window.THREE) { document.body.innerHTML = '<div style="padding:40px;font:20px sans-serif;color:#fff">Kunne ikke hente 3D-motoren (Three.js). Tjek internetforbindelsen og genindlæs siden.</div>'; throw new Error('THREE missing'); }

/* ============================ UTILITIES ============================ */
const $ = id => document.getElementById(id);
const isTouch = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const pick = arr => arr[(Math.random() * arr.length) | 0];
function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? clamp(((px - ax) * dx + (pz - az) * dz) / l, 0, 1) : 0; return Math.hypot(px - (ax + dx * t), pz - (az + dz * t)); }
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PAL = [0xff3b6b, 0x3bd16f, 0xffd23f, 0x4fb3ff, 0xff8c2b, 0xb46bff];

/* ============================ ORIGINAL MATH ENGINE (from Tal-Rigets Helte) ============================ */
/* math engine: js/mathgen.js */

const CAT_LABELS = { plus: 'Plus (+)', minus: 'Minus (−)', gange: 'Gange (×)', division: 'Division (÷)', blandet: 'Ligninger & Blandet' };
const parseAnswer = s => { const t = String(s).trim().replace(',', '.'); return t === '' || t === '-' ? NaN : Number(t); };
function isCorrect(q, given) { const v = parseAnswer(given); return !isNaN(v) && Math.abs(v - q.answer) < 0.001; }
function makeChoices(q) {
  const a = q.answer, step = q.allowDecimal ? 0.5 : 1, out = new Set([a]);
  const near = [];
  if (q.table) near.push(a + q.table, a - q.table);
  if (/× x|Find x/.test(q.question)) near.push(a + 1, a - 1);
  near.push(a + step, a - step, a + 10 * step, a - 10 * step, a + 2 * step);
  if (Number.isInteger(a) && a >= 12 && a < 100) { const sw = (a % 10) * 10 + Math.floor(a / 10); if (sw !== a) near.push(sw); }
  if (Number.isInteger(a) && a >= 100) near.push(a + 100, a - 100);
  const pool = near.filter(v => v >= 0 && v !== a).map(v => Math.round(v * 100) / 100);
  while (out.size < 4 && pool.length) { const i = Math.random() < 0.65 ? 0 : (Math.random() * pool.length) | 0; out.add(pool.splice(i, 1)[0]); }
  let k = 3; while (out.size < 4) { out.add(Math.max(0, a + k * step)); k++; }
  return [...out].sort(() => Math.random() - 0.5);
}
// column layout for + and − (same idea as the original "opstilling")
function columnForm(q) {
  const m = /^\s*(-?[\d.]+(?:,\d+)?)\s*([+−-])\s*(-?[\d.]+(?:,\d+)?)\s*=\s*\?\s*$/.exec(q.question || ''); if (!m) return '';
  const rows = [m[1], m[3], q.displayAnswer], w = Math.max(...rows.map(r => r.length)) + 2;
  return `${m[1].padStart(w)}\n${(m[2] === '-' ? '−' : m[2]) + m[3].padStart(w - 1)}\n${'─'.repeat(w)}\n${q.displayAnswer.padStart(w)}`;
}

/* ============================ SAVE / STATS ============================ */
const SAVE_KEY = 'talrigets3d_save_v1', OLD_KEY = 'talrigets_helte_save_v1', FORMAT = 'talrigets-helte-save';
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
const S = Object.assign({ vol: 0.7, sens: 1, quality: 'auto', reduced: false }, (() => { try { return JSON.parse(store.get('talrigets3d_settings') || '{}'); } catch (e) { return {}; } })());
const saveSettings = () => store.set('talrigets3d_settings', JSON.stringify(S));
let G = null;
function emptyStats() { const c = {}; Object.keys(CAT_LABELS).forEach(k => c[k] = { correct: 0, wrong: 0 }); const t = {}; for (let i = 1; i <= 10; i++) t[i] = { correct: 0, wrong: 0 }; return { categories: c, tables: t, recentErrors: [] }; }
function newHero({ name, heroClass, grade, answerMode, timeBonus }) {
  return {
    name: (name || '').trim() || 'Regnehelt', heroClass, grade, answerMode, timeBonus, level: 1, xp: 0, gold: 25, hp: null,
    weaponId: 'w0', shieldId: 's0', ownedWeapons: ['w0'], ownedShields: ['s0'], potions: 1, scrolls: 1, openedChests: [], defeatedBosses: [], unlockedZones: ['groenningen'],
    currentZoneId: 'groenningen', pos: null, correctAnswers: 0, totalAnswers: 0, monstersDefeated: 0, ghostsCaught: 0, mathStats: emptyStats(), weekLog: {},
    storyProgress: { introSeen: false, crystalsCollected: [], finaleSeen: false, emperorFinaleSeen: false, titanFinaleSeen: false }, materials: {}, enchant: { weapon: 0, armor: 0 }, zoneQuests: {}, quests: { krumme: { status: 'available', greenMonsters: 0 }, tove: { status: 'available', solved: 0 }, birk: { status: 'available', forestWins: 0 } },
    pendingGhost: null, game3d: true
  };
}
function normalizeSave(d) {
  if (!d || typeof d !== 'object' || !d.name || !d.heroClass) return null;
  const base = newHero({ name: d.name, heroClass: ['ridder', 'troldmand', 'bueskytte'].includes(d.heroClass) ? d.heroClass : 'ridder', grade: clamp(Number(d.grade) || 3, 2, 4), answerMode: d.answerMode || 'choose', timeBonus: !!d.timeBonus });
  const classic = ['groenningen', 'talskoven', 'dragebjerget'], zoneIds = ZONES.map(z => z.id);
  const okW = id => /^w([0-9]|1[01])$/.test(id), okS = id => /^s([0-9]|1[01])$/.test(id);
  Object.assign(base, {
    level: clamp(Number(d.level) || 1, 1, 99), xp: Math.max(0, Number(d.xp) || 0), gold: Math.max(0, Number(d.gold) || 0),
    weaponId: okW(d.weaponId) ? d.weaponId : 'w0', shieldId: okS(d.shieldId) ? d.shieldId : 's0',
    ownedWeapons: Array.isArray(d.ownedWeapons) ? [...new Set(['w0', ...d.ownedWeapons.filter(okW)])] : ['w0'],
    ownedShields: Array.isArray(d.ownedShields) ? [...new Set(['s0', ...d.ownedShields.filter(okS)])] : ['s0'],
    potions: Math.max(0, Number(d.potions) || 0), scrolls: Math.max(0, Number(d.scrolls) || 0),
    openedChests: Array.isArray(d.openedChests) && d.game3d ? d.openedChests : [],
    defeatedBosses: Array.isArray(d.defeatedBosses) ? [...new Set(d.defeatedBosses.filter(b => zoneIds.includes(String(b).replace(/^boss_/, ''))))] : [],
    correctAnswers: Number(d.correctAnswers) || 0, totalAnswers: Number(d.totalAnswers) || 0, monstersDefeated: Number(d.monstersDefeated) || 0, ghostsCaught: Number(d.ghostsCaught) || 0,
    weekLog: d.weekLog && typeof d.weekLog === 'object' ? d.weekLog : {}
  });
  if (d.mathStats && d.mathStats.categories) { const ms = emptyStats(); Object.keys(ms.categories).forEach(k => { const c = d.mathStats.categories[k]; if (c) ms.categories[k] = { correct: Number(c.correct) || 0, wrong: Number(c.wrong) || 0 }; }); for (let i = 1; i <= 10; i++) { const t = d.mathStats.tables && d.mathStats.tables[String(i)]; if (t) ms.tables[i] = { correct: Number(t.correct) || 0, wrong: Number(t.wrong) || 0 }; } if (Array.isArray(d.mathStats.recentErrors)) ms.recentErrors = d.mathStats.recentErrors.slice(0, 15); base.mathStats = ms; }
  base.unlockedZones = zoneIds.filter((z, i) => i === 0 || base.defeatedBosses.includes('boss_' + zoneIds[i - 1]) || (Array.isArray(d.unlockedZones) && d.unlockedZones.includes(z)));
  const ench = d.enchant || d.enchantLevels; if (ench) base.enchant = { weapon: clamp(Number(ench.weapon) || 0, 0, ENCH_MAX), armor: clamp(Number(ench.armor) || 0, 0, ENCH_MAX) };
  if (d.materials && typeof d.materials === 'object') Object.keys(MATERIALS).forEach(k => { const v = Number(d.materials[k]) || 0; if (v > 0) base.materials[k] = v; });
  base.storyProgress.emperorFinaleSeen = !!(d.storyProgress && d.storyProgress.emperorFinaleSeen); base.storyProgress.titanFinaleSeen = !!(d.storyProgress && d.storyProgress.titanFinaleSeen);
  base.storyProgress.crystalsCollected = classic.filter(z => base.defeatedBosses.includes('boss_' + z));
  base.storyProgress.introSeen = !!(d.storyProgress && d.storyProgress.introSeen);
  base.storyProgress.finaleSeen = !!(d.storyProgress && d.storyProgress.finaleSeen && base.storyProgress.crystalsCollected.length === 3);
  if (d.game3d) { if (d.quests) base.quests = Object.assign(base.quests, d.quests); if (d.zoneQuests && typeof d.zoneQuests === 'object') base.zoneQuests = d.zoneQuests; base.currentZoneId = base.unlockedZones.includes(d.currentZoneId) ? d.currentZoneId : 'groenningen'; base.pos = d.pos || null; base.answerMode = d.answerMode || 'choose'; base.pendingGhost = d.pendingGhost || null; base.hp = d.hp ?? null; }
  return base;
}
function parseSaveText(txt) {
  try { const e = JSON.parse(String(txt).trim()), d = e && e.format === FORMAT ? e.data : e; const g = normalizeSave(d); return g ? { ok: true, game: g } : { ok: false, error: 'Det ligner ikke en gyldig Tal-Riget gem-fil.' }; }
  catch (err) { return { ok: false, error: 'Kunne ikke læse filen.' }; }
}
let saveT = 0;
function saveGame() { if (!G) return; G.pos = HERO ? [Math.round(HERO.pos.x * 10) / 10, Math.round(HERO.pos.z * 10) / 10] : G.pos; store.set(SAVE_KEY, JSON.stringify(G)); }
function exportSave() {
  saveGame();
  const txt = JSON.stringify({ format: FORMAT, version: 1, savedAt: new Date().toISOString(), data: G });
  const d = new Date(), fn = `talrigets3d-${(G.name || 'helt').replace(/[^a-zA-Z0-9æøåÆØÅ_-]+/g, '_').slice(0, 20)}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = fn; document.body.appendChild(a); a.click(); document.body.removeChild(a);
}
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function recordAnswer(q, given, ok) {
  G.totalAnswers++; if (ok) G.correctAnswers++;
  const ms = G.mathStats, c = ms.categories[q.statCat] || (ms.categories[q.statCat] = { correct: 0, wrong: 0 }); ok ? c.correct++ : c.wrong++;
  if (q.table >= 1 && q.table <= 10) { const t = ms.tables[q.table] || (ms.tables[q.table] = { correct: 0, wrong: 0 }); ok ? t.correct++ : t.wrong++; }
  if (!ok) ms.recentErrors = [{ q: q.question, given: given || '—', correct: q.displayAnswer, cat: q.category }, ...(ms.recentErrors || [])].slice(0, 15);
  const k = dayKey(), o = G.weekLog[k] || { c: 0, w: 0, cat: {} }, l = o.cat[q.statCat] || [0, 0];
  G.weekLog[k] = { c: o.c + (ok ? 1 : 0), w: o.w + (ok ? 0 : 1), cat: { ...o.cat, [q.statCat]: [l[0] + (ok ? 1 : 0), l[1] + (ok ? 0 : 1)] } };
  const keys = Object.keys(G.weekLog).sort(); if (keys.length > 28) keys.slice(0, keys.length - 28).forEach(x => delete G.weekLog[x]);
}
const DAYN = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];
function weekReport() {
  const t = G.weekLog, now = new Date(), r = [];
  for (let x = 13; x >= 0; x--) { const b = new Date(now.getFullYear(), now.getMonth(), now.getDate() - x), A = t[dayKey(b)] || { c: 0, w: 0, cat: {} }; r.push({ key: dayKey(b), label: DAYN[b.getDay()], c: A.c, w: A.w, cat: A.cat || {} }); }
  const sum = x => x.reduce((b, A) => ({ c: b.c + A.c, w: b.w + A.w, active: b.active + (A.c + A.w > 0 ? 1 : 0) }), { c: 0, w: 0, active: 0 });
  const prev = r.slice(0, 7), cur = r.slice(7), d = sum(cur), h = sum(prev), s = {};
  cur.forEach(x => Object.entries(x.cat).forEach(([b, A]) => { s[b] = s[b] || [0, 0]; s[b][0] += A[0]; s[b][1] += A[1]; }));
  const f = Object.entries(s).map(([x, b]) => ({ id: x, label: CAT_LABELS[x] || x, correct: b[0], total: b[0] + b[1], pct: Math.round(b[0] / Math.max(1, b[0] + b[1]) * 100) })).filter(x => x.total >= 5).sort((x, b) => b.pct - x.pct);
  const pct = x => x.c + x.w ? Math.round(x.c / (x.c + x.w) * 100) : null;
  return { days: cur, total: d.c + d.w, correct: d.c, pct: pct(d), activeDays: d.active, prevTotal: h.c + h.w, prevPct: pct(h), best: f[0] || null, weak: f.length > 1 ? f[f.length - 1] : null };
}
function weekReportText(e) {
  const a = [`Ugerapport for ${G.name} (seneste 7 dage)`, `Opgaver regnet: ${e.total}${e.pct != null ? ` — ${e.pct} % rigtige` : ''}`, `Aktive dage: ${e.activeDays} af 7`];
  if (e.prevTotal > 0) a.push(`Ugen før: ${e.prevTotal} opgaver${e.prevPct != null ? ` (${e.prevPct} % rigtige)` : ''}`);
  if (e.best) a.push(`Stærkest: ${e.best.label} (${e.best.pct} %)`); if (e.weak && e.weak.pct < 90) a.push(`Skal øves mere: ${e.weak.label} (${e.weak.pct} %)`);
  return a.join('\n');
}

/* ============================ AUDIO ============================ */
const Snd = (() => {
  let ac = null, master = null, nb = null, on = true;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = S.vol; const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tone(f0, f1, dur, type = 'sine', v = 0.2, delay = 0) {
    if (!ac) return; const t = ac.currentTime + delay, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(dur, v = 0.2, f0 = 1000, type = 'lowpass', delay = 0, f1 = f0, q = 1) {
    if (!ac) return; const t = ac.currentTime + delay, s = ac.createBufferSource(); s.buffer = nb;
    const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.03);
  }
  const notes = (arr, step = 0.09, type = 'triangle', v = 0.1, dur = 0.22) => arr.forEach((f, i) => tone(f, f, dur, type, v, i * step));
  return {
    init, setVol(v) { if (master) master.gain.value = v; },
    click() { tone(1500, 1300, 0.04, 'square', 0.05); },
    correct() { notes([784, 988, 1319], 0.07, 'triangle', 0.12); },
    wrong() { tone(330, 220, 0.25, 'triangle', 0.15); tone(260, 180, 0.3, 'sine', 0.1, 0.12); },
    sword() { noise(0.18, 0.3, 4000, 'bandpass', 0, 900, 2); tone(1200, 900, 0.12, 'square', 0.05, 0.12); },
    magic() { for (let i = 0; i < 6; i++) tone(rand(900, 2400), rand(1500, 3000), 0.25, 'sine', 0.05, i * 0.04); },
    arrow() { noise(0.2, 0.2, 2500, 'bandpass', 0, 500, 3); tone(500, 300, 0.06, 'triangle', 0.1, 0.2); },
    hit() { tone(180, 60, 0.18, 'triangle', 0.4); noise(0.1, 0.2, 800, 'lowpass'); },
    hurt() { tone(220, 90, 0.25, 'sawtooth', 0.12); noise(0.12, 0.2, 600, 'lowpass'); },
    heal() { notes([523, 659, 784, 1047], 0.06, 'sine', 0.09, 0.3); },
    shield() { tone(600, 900, 0.2, 'triangle', 0.1); tone(900, 1200, 0.2, 'sine', 0.06, 0.05); },
    shieldBreak() { for (let i = 0; i < 7; i++) tone(rand(2000, 4500), rand(1000, 2000), 0.2, 'triangle', 0.06, i * 0.03); noise(0.3, 0.25, 5000, 'highpass'); },
    levelUp() { notes([523, 659, 784, 1047, 1319, 1568], 0.08, 'triangle', 0.12, 0.3); },
    coin() { tone(1800, 1800, 0.06, 'square', 0.05); tone(2400, 2400, 0.1, 'square', 0.05, 0.06); },
    chest() { noise(0.2, 0.15, 600, 'lowpass'); notes([659, 880, 1175, 1568], 0.07, 'triangle', 0.1); },
    portal() { tone(200, 1200, 0.8, 'sine', 0.12); noise(0.8, 0.08, 400, 'bandpass', 0, 3000, 2); },
    roar() { tone(110, 60, 0.9, 'sawtooth', 0.12); noise(0.9, 0.2, 700, 'lowpass', 0, 200); },
    squeak() { const p = rand(600, 1000); tone(p, p * 1.7, 0.12, 'square', 0.04); },
    pop() { tone(380, 1500, 0.16, 'sine', 0.2); for (let i = 0; i < 4; i++) tone(rand(2500, 4200), rand(2500, 4200), 0.12, 'sine', 0.025, 0.04 + i * 0.035); },
    victory() { notes([523, 659, 784, 1047, 784, 1047], 0.11, 'triangle', 0.12, 0.3); },
    defeat() { notes([523, 494, 466, 392], 0.3, 'triangle', 0.13, 0.45); },
    whoosh() { noise(0.35, 0.12, 400, 'bandpass', 0, 2400, 1.5); },
    step() { noise(0.05, 0.03, 600, 'lowpass'); },
    bells() { for (let i = 0; i < 10; i++) { const b = rand(2200, 2800); tone(b, b, 0.25, 'sine', 0.04, i * 0.06); } notes([523, 659, 784, 1047], 0.12, 'triangle', 0.07, 0.35); }
  };
})();

/* ============================ RENDERER ============================ */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9fd8ff, 45, 150);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 700);
scene.add(camera);

function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const dotTex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const starTex = canvasTex(128, 128, g => { g.translate(64, 64); g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 16; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 18 : 58, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); });
const gradTex = new THREE.DataTexture(new Uint8Array([110, 165, 215, 255]), 4, 1, THREE.LuminanceFormat);
gradTex.minFilter = gradTex.magFilter = THREE.NearestFilter; gradTex.needsUpdate = true;
const mcache = {};
function T(color, opt) { if (!opt) { if (!mcache[color]) mcache[color] = new THREE.MeshToonMaterial({ color, gradientMap: gradTex }); return mcache[color]; } return new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: gradTex }, opt)); }
const bcache = {}; function B(color) { if (!bcache[color]) bcache[color] = new THREE.MeshBasicMaterial({ color }); return bcache[color]; }
let world = new THREE.Group(); scene.add(world);
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = world, cast = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }
function box(w, h, d, mat, x, y, z, parent = world, cast = true) { return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent, cast); }
function glowSprite(color, size, opacity = 0.7, parent = world) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color, transparent: true, opacity: opacity * 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.set(size, size, 1); parent.add(s); return s; }
function prism(width, height, length, mat) { const s = new THREE.Shape(); s.moveTo(-width / 2, 0); s.lineTo(width / 2, 0); s.lineTo(0, height); s.lineTo(-width / 2, 0); const g = new THREE.ExtrudeGeometry(s, { depth: length, bevelEnabled: false }); g.translate(0, 0, -length / 2); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
function makeLabel(text, opts = {}) {
  const fs = opts.size || 44, pad = 14, c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = `900 ${fs}px "Nunito","Arial Rounded MT Bold","Trebuchet MS",sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + pad * 2, h = fs + pad * 1.4; c.width = w; c.height = h;
  g.font = `900 ${fs}px "Nunito","Arial Rounded MT Bold","Trebuchet MS",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (opts.bg) { g.fillStyle = opts.bg; const r = h / 2; g.beginPath(); g.moveTo(r, 0); g.lineTo(w - r, 0); g.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2); g.lineTo(r, h); g.arc(r, r, r, Math.PI / 2, Math.PI * 1.5); g.fill(); }
  g.lineWidth = 8; g.strokeStyle = opts.stroke || 'rgba(0,0,0,.75)'; g.strokeText(text, w / 2, h / 2 + 2); g.fillStyle = opts.color || '#fff'; g.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: opts.depthTest !== false }));
  const k = (opts.scale || 0.012); s.scale.set(w * k, h * k, 1); s.renderOrder = 5; return s;
}
function disposeWorld() {
  const keep = new Set([...Object.values(mcache), ...Object.values(bcache)]);
  world.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!keep.has(m)) { if (m.map && m.map !== dotTex && m.map !== starTex) m.map.dispose(); m.dispose(); } }); });
  scene.remove(world); world = new THREE.Group(); scene.add(world);
}

/* ---------- sky & light ---------- */
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x3a8fe0) }, hor: { value: new THREE.Color(0xffe2b0) }, bot: { value: new THREE.Color(0x9fd8ff) }, sunDir: { value: new THREE.Vector3(0.45, 0.55, 0.3).normalize() }, sunCol: { value: new THREE.Color(0xfff0c0) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vP; void main(){ float h=vP.y; vec3 c = h>0.0 ? mix(hor,top,smoothstep(0.0,0.55,h)) : mix(hor,bot,smoothstep(0.0,-0.3,h)); float s=max(dot(normalize(vP),sunDir),0.0); c += sunCol*(pow(s,700.0)*2.2 + pow(s,12.0)*0.22 + pow(s,3.0)*0.06); gl_FragColor=vec4(c,1.0); }'
}));
scene.add(sky);
const clouds = new THREE.Group(); scene.add(clouds);
for (let i = 0; i < 14; i++) { const c = new THREE.Group(), a = i / 14 * Math.PI * 2, d = rand(160, 260); c.position.set(Math.cos(a) * d, rand(55, 90), Math.sin(a) * d); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(rand(8, 14), 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.9 })); m.position.set(k * 10 - 15, rand(-2, 3), rand(-4, 4)); m.scale.y = 0.55; c.add(m); } clouds.add(c); }
const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x5a7a3a, 0.75); scene.add(hemi);
const amb = new THREE.AmbientLight(0xffffff, 0.15); scene.add(amb);
const sun = new THREE.DirectionalLight(0xfff0d0, 0.9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 160 }); sun.shadow.bias = -0.0006;
scene.add(sun); scene.add(sun.target);

/* ============================ PARTICLES ============================ */
const PMAX = 1800;
const pPos = new Float32Array(PMAX * 3), pCol = new Float32Array(PMAX * 3), pVel = new Float32Array(PMAX * 3), pBase = new Float32Array(PMAX * 3), pLife = new Float32Array(PMAX), pMaxL = new Float32Array(PMAX), pGrav = new Float32Array(PMAX);
for (let i = 0; i < PMAX; i++) pPos[i * 3 + 1] = -999;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
const pMat = new THREE.PointsMaterial({ size: 0.25, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
const particles = new THREE.Points(pGeo, pMat); particles.frustumCulled = false; scene.add(particles);
let pIdx = 0; const tmpC = new THREE.Color();
function emit(x, y, z, vx, vy, vz, color, life, grav) {
  const i = pIdx; pIdx = (pIdx + 1) % PMAX; const j = i * 3;
  pPos[j] = x; pPos[j + 1] = y; pPos[j + 2] = z; pVel[j] = vx; pVel[j + 1] = vy; pVel[j + 2] = vz;
  tmpC.set(color); const k = S.reduced ? 0.45 : 1; pBase[j] = tmpC.r * k; pBase[j + 1] = tmpC.g * k; pBase[j + 2] = tmpC.b * k; pLife[i] = pMaxL[i] = life; pGrav[i] = grav;
}
function updateParticles(dt) {
  for (let i = 0; i < PMAX; i++) {
    if (pLife[i] <= 0) continue; const j = i * 3; pLife[i] -= dt;
    if (pLife[i] <= 0) { pPos[j + 1] = -999; continue; }
    pVel[j + 1] -= pGrav[i] * dt; const dr = Math.exp(-1.5 * dt); pVel[j] *= dr; pVel[j + 2] *= dr;
    pPos[j] += pVel[j] * dt; pPos[j + 1] += pVel[j + 1] * dt; pPos[j + 2] += pVel[j + 2] * dt;
    const f = pLife[i] / pMaxL[i]; pCol[j] = pBase[j] * f; pCol[j + 1] = pBase[j + 1] * f; pCol[j + 2] = pBase[j + 2] * f;
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}
function randDir(v) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u); return [Math.cos(a) * s * v, u * v, Math.sin(a) * s * v]; }
const GLIT = [0xff3b6b, 0x3bd16f, 0xffd23f, 0x4fb3ff, 0xff8cff, 0xffffff, 0xffd166];
function burst(x, y, z, n, cols = GLIT, sp = 5, grav = 5, life = 1) { n = Math.round(n * (S.reduced ? 0.35 : 1)); for (let i = 0; i < n; i++) { const d = randDir(rand(sp * 0.4, sp)); emit(x, y, z, d[0], d[1] + sp * 0.3, d[2], cols[i % cols.length], rand(life * 0.5, life), grav); } }
const fxs = [], fxGeo = new THREE.SphereGeometry(1, 16, 12), ringGeo = new THREE.RingGeometry(0.85, 1, 48);
function fxBall(x, y, z, r, color, dur = 0.35, op = 0.6) { const m = new THREE.Mesh(fxGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op * (S.reduced ? 0.4 : 1), blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.scale.setScalar(0.1); scene.add(m); fxs.push({ m, r, t: 0, dur, o: m.material.opacity }); }
function fxRing(x, y, z, r, color, dur = 0.5) { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.08, z); m.scale.setScalar(0.1); scene.add(m); fxs.push({ m, r, t: 0, dur, o: 0.85 }); }
function updateFx(dt) { for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i]; f.t += dt; const k = f.t / f.dur; f.m.scale.setScalar(Math.max(0.01, f.r * (1 - Math.pow(1 - Math.min(1, k), 3)))); f.m.material.opacity = f.o * (1 - k); if (k >= 1) { scene.remove(f.m); f.m.material.dispose(); fxs.splice(i, 1); } } }

/* floating numbers */
const dnPool = [];
for (let i = 0; i < 24; i++) { const el = document.createElement('div'); el.className = 'dn'; el.style.display = 'none'; $('dmgLayer').appendChild(el); dnPool.push({ el, p: new THREE.Vector3(), life: 0, on: false }); }
let dnIdx = 0;
function floatText(x, y, z, text, color = '#fff', size = 26) { const d = dnPool[dnIdx]; dnIdx = (dnIdx + 1) % dnPool.length; d.p.set(x, y, z); d.life = 1.2; d.on = true; d.el.textContent = text; d.el.style.color = color; d.el.style.fontSize = size + 'px'; d.el.style.display = 'block'; }
const dnV = new THREE.Vector3();
function updateFloat(dt) {
  for (const d of dnPool) {
    if (!d.on) continue; d.life -= dt; d.p.y += dt * 1.3;
    if (d.life <= 0) { d.on = false; d.el.style.display = 'none'; continue; }
    dnV.copy(d.p).project(camera); if (dnV.z > 1) { d.el.style.display = 'none'; continue; }
    d.el.style.display = 'block'; d.el.style.transform = `translate(${(dnV.x * 0.5 + 0.5) * innerWidth}px,${(-dnV.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%) scale(${0.8 + Math.min(1, d.life * 3) * 0.3})`; d.el.style.opacity = Math.min(1, d.life * 2.5);
  }
}

/* ============================ COLLISION ============================ */
let boxes = [], circles = [];
function addBox(minX, maxX, minZ, maxZ) { boxes.push({ minX, maxX, minZ, maxZ }); }
function addCircle(x, z, r) { circles.push({ x, z, r }); }
function resolve(p, r) {
  for (let k = 0; k < 2; k++) {
    for (const b of boxes) {
      const cx = clamp(p.x, b.minX, b.maxX), cz = clamp(p.z, b.minZ, b.maxZ), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), push = (r - d) / d; p.x += dx * push; p.z += dz * push; }
      else { const l = p.x - b.minX, rr = b.maxX - p.x, f = p.z - b.minZ, bk = b.maxZ - p.z, m = Math.min(l, rr, f, bk); if (m === l) p.x = b.minX - r; else if (m === rr) p.x = b.maxX + r; else if (m === f) p.z = b.minZ - r; else p.z = b.maxZ + r; }
    }
    for (const c of circles) { const dx = p.x - c.x, dz = p.z - c.z, d2 = dx * dx + dz * dz, R = c.r + r; if (d2 < R * R) { const d = Math.sqrt(d2) || 0.001; p.x = c.x + dx / d * R; p.z = c.z + dz / d * R; } }
  }
}
function freeAt(x, z, r) { for (const b of boxes) { const dx = Math.max(b.minX - x, 0, x - b.maxX), dz = Math.max(b.minZ - z, 0, z - b.maxZ); if (dx * dx + dz * dz < r * r) return false; } for (const c of circles) { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz < (c.r + r) ** 2) return false; } return true; }
