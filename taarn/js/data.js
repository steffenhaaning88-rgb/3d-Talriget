'use strict';
/* ============================ GAME DATA ============================
   Numbers come from the original 2D Tal-Rigets Helte (see gamedata.js).
   This file turns them into the shapes the 3D game uses. */
const hexN = s => typeof s === 'number' ? s : parseInt(String(s).replace('#', ''), 16);
const CLASSES = {
  ridder: { id: 'ridder', name: 'Ridder', powerName: 'Kraftslag', desc: 'Høj livskraft og stærkt forsvar.', bonusHp: 22, bonusAtk: 2, em: '🛡️' },
  troldmand: { id: 'troldmand', name: 'Troldmand', powerName: 'Talmagi', desc: 'Mægtig magisk skade på svære opgaver.', bonusHp: 6, bonusAtk: 6, em: '🔮' },
  bueskytte: { id: 'bueskytte', name: 'Bueskytte', powerName: 'Pilesalve', desc: 'Balanceret helt med skarpt sigte.', bonusHp: 14, bonusAtk: 4, em: '🏹' }
};
// [id, name, atk, price, reqZone]
const WEAPONS = WEAPON_DATA;
// [id, name, hp, def, price, reqZone]
const SHIELDS = SHIELD_DATA;
const MATERIALS = MATERIAL_DATA;
// XP needed for the next level (same curve as the original game)
const xpNeed = l => Math.round(55 + (l - 1) * 35 + Math.pow(l - 1, 1.45) * 14);

/* ---------- enchanting (Fortryllelse) — ported from the original ---------- */
const ENCH_STEP = 0.12;
const enchantCap = n => n <= 10 ? 5 : 5 + Math.ceil((n - 10) / 2); // max level by highest unlocked zone
const ENCH_MAX = enchantCap(30);
function highestZoneNum() { let n = 1; (G.unlockedZones || []).forEach(id => { const z = zoneById(id); if (z && z.num > n) n = z.num; }); return n; }
function enchantCost(lv) {
  const gold = [0, 80, 160, 280, 440, 680][lv] ?? 680 + (lv - 5) * 520;
  const qty = lv <= 2 ? 1 : lv <= 5 ? 2 : lv <= 9 ? 3 : lv <= 12 ? 4 : 5;
  const mats = ZONES.filter(z => G.unlockedZones.includes(z.id) && z.material).map(z => z.material);
  const list = mats.length ? mats : ['groenne_jern'], cap = Math.max(2, enchantCap(highestZoneNum()));
  const id = list[Math.min(list.length - 1, Math.floor((lv - 1) / (cap - 1) * (list.length - 1)))];
  return { gold, mat: id, qty };
}

/* ---------- monsters ---------- */
const SHAPE_SPEED = { slime: 1.6, blob: 1.5, goblin: 2.2, humanoid: 2.1, golem: 1.6, wolf: 3, beast: 2.8, drake: 2.2, imp: 2.6, insect: 2.6, bird: 2.8, fish: 2.2, ghost: 2, skull: 2, serpent: 2.2, dragon: 0 };
const BOSS_INTRO = {
  goblin_king: 'Hehehe! Grønningens krystal er MIN! Prøv bare at regne dig forbi mig!',
  forest_troll: 'Hvem tramper rundt i MIN skov? Kun dem, der kan deres tabeller, slipper forbi!',
  dragon_rex: 'Så DU er helten, alle taler om? Regnestaven bliver aldrig hel igen!',
  pharaoh_minus: 'Ørkenens sand skjuler de manglende tal — og dem finder du ALDRIG!',
  ice_queen: 'Velkommen til mit frosne rige. Kan du dine tabeller, før du fryser til is?',
  swamp_witch: 'Hihihi… Halvdelen af dig skal blive her i mosen for evigt!',
  captain_comma: 'Arrr! Mine kommatal og talfølger har sænket hundrede skibe!',
  crystal_colossus: 'REGNEARTERNES ORDEN ER MIN LOV. FØRST GANGE — SÅ PLUS!',
  storm_griffin: 'Skrrrah! Kun den, der kan finde det ukendte tal, flyver forbi mig!',
  emperor_infinity: 'Jeg er Kejser Uendelig! Mine tal slutter aldrig — men det gør din rejse!',
  tal_titan: 'Alt begynder og ender med NUL. Jeg er Tal-Titanen — og jeg er det sidste tal!'
};
const MONSTERS = {};
for (const [id, m] of Object.entries(MONSTER_DATA)) {
  const shape = m.shape;
  MONSTERS[id] = {
    id, name: m.name, zone: m.zone, hp: m.hp, atk: m.atk, xp: m.xp, gold: m.gold, shape,
    color: hexN(m.color), accent: hexN(m.accent), speed: SHAPE_SPEED[shape] ?? 2,
    boss: !!m.boss, focus: m.focus, line: m.line, combo: m.combo || 2, finale: m.finale || null,
    intro: m.boss ? (BOSS_INTRO[id] || `Så du har fundet vej hertil? Lad os se, om du kan regne dig forbi ${m.name}!`) : null
  };
}
MONSTERS.slime.green = MONSTERS.goblin.green = true;
MONSTERS.fejl_spog.isGhost = true;

function heroStats() {
  const c = CLASSES[G.heroClass], w = WEAPONS[G.heroClass].find(x => x[0] === G.weaponId) || WEAPONS[G.heroClass][0], s = SHIELDS.find(x => x[0] === G.shieldId) || SHIELDS[0];
  const ew = clamp(G.enchant ? G.enchant.weapon : 0, 0, ENCH_MAX), ea = clamp(G.enchant ? G.enchant.armor : 0, 0, ENCH_MAX), kw = 1 + ew * ENCH_STEP, ka = 1 + ea * ENCH_STEP;
  return {
    maxHp: Math.round((60 + c.bonusHp + (G.level - 1) * 16 + s[2]) * ka), atk: Math.round((14 + c.bonusAtk + (G.level - 1) * 5 + w[2]) * kw), def: Math.round((s[3] + Math.floor((G.level - 1) * 0.8)) * ka),
    weapon: w[1] + (ew ? ` +${ew}` : ''), armor: s[1] + (ea ? ` +${ea}` : ''), cls: c, ew, ea
  };
}

/* ============================ ZONES ============================ */
// Biome look presets (sky top/horizon/bottom, fog, hemisphere light, sun)
const BIOMES = {
  meadow: { sky: [0x3f8fe8, 0xffe6b8, 0xbfe4ff], fog: [0xcfe9ff, 60, 210], hemi: [0xd8ecff, 0x6a8a4a, 0.75], sun: 1.05, sunCol: 0xfff0d0, amp: 1.4, mtn: [0x7a9ac8, 0x8aa8d0, 0x6a8ab8], snow: true, tex: 'grass' },
  forest: { sky: [0x2a6a8a, 0xd8f5c8, 0x7aaa8a], fog: [0x8ab8a0, 25, 120], hemi: [0xcfeedd, 0x2a4a2a, 0.7], sun: 0.85, sunCol: 0xfff0c0, amp: 1.8, mtn: [0x4a7a6a, 0x5a8a7a, 0x3a6a5a], snow: true, tex: 'grass' },
  volcano: { sky: [0x2a0a22, 0xff8a4a, 0x4a1a1a], fog: [0x6a3030, 35, 150], hemi: [0xffc8a8, 0x3a1a1a, 0.7], sun: 0.85, sunCol: 0xffa060, amp: 3.2, mtn: [0x3a2020, 0x4a2a24, 0x2a1818], snow: false, tex: 'rock', volcano: true },
  desert: { sky: [0x2f86d8, 0xffe2a8, 0xf5d08a], fog: [0xf6dfb2, 55, 200], hemi: [0xfff0d8, 0xa8803a, 0.8], sun: 1.15, sunCol: 0xfff0c0, amp: 2.2, mtn: [0xd8a060, 0xc89050, 0xe0b070], snow: false, tex: 'sand' },
  ice: { sky: [0x5a9ae0, 0xeaf6ff, 0xd8ecff], fog: [0xe0f0ff, 40, 170], hemi: [0xeaf6ff, 0x7a9ab8, 0.85], sun: 0.95, sunCol: 0xf0f6ff, amp: 2, mtn: [0xc8dcf0, 0xa8c4e0, 0xe0ecf8], snow: true, tex: 'snow' },
  swamp: { sky: [0x3a5a4a, 0xc8d8a0, 0x4a5a3a], fog: [0x7a8a62, 16, 95], hemi: [0xd8e8c0, 0x2a3a1a, 0.75], sun: 0.7, sunCol: 0xf0f0c0, amp: 0.9, mtn: [0x3a4a3a, 0x4a5a40, 0x2a3a2a], snow: false, tex: 'grass' },
  lagoon: { sky: [0x1f8ae8, 0xfff0c8, 0x8fe0ff], fog: [0xcff4ff, 60, 220], hemi: [0xe8faff, 0x9a8a5a, 0.85], sun: 1.15, sunCol: 0xfff4d8, amp: 1.2, mtn: [0x3aa870, 0x4ab880, 0x2a9860], snow: false, tex: 'sand' },
  cave: { sky: [0x07051a, 0x2a1a4a, 0x07051a], fog: [0x161230, 14, 85], hemi: [0x9a8aff, 0x1a1030, 0.55], sun: 0.35, sunCol: 0xb0a0ff, amp: 1.5, mtn: [0x1a1430, 0x221a3a, 0x120e24], snow: false, tex: 'rock', cave: true },
  sky: { sky: [0x4aa0ff, 0xffffff, 0xd8eeff], fog: [0xe8f4ff, 50, 200], hemi: [0xffffff, 0xa8c8e8, 0.9], sun: 1.1, sunCol: 0xfffff0, amp: 1.1, mtn: [0xffffff, 0xf0f6ff, 0xe0ecf8], snow: false, tex: 'snow', floating: true },
  cosmos: { sky: [0x04021a, 0x3a1a6a, 0x04021a], fog: [0x1a0e3a, 40, 170], hemi: [0xc8a8ff, 0x1a0a3a, 0.7], sun: 0.6, sunCol: 0xe0c8ff, amp: 1.6, mtn: [0x2a1a5a, 0x3a2a6a, 0x1a1040], snow: false, tex: 'rock', stars: true },
  water: { sky: [0x021a30, 0x0a5a7a, 0x021a30], fog: [0x0a3a5a, 10, 75], hemi: [0x8ae8ff, 0x0a2a3a, 0.8], sun: 0.6, sunCol: 0x9ae8ff, amp: 1.8, mtn: [0x0a3a4a, 0x0a4a5a, 0x062a38], snow: false, tex: 'sand', underwater: true }
};
// per-zone tweaks (time of day, special sky features)
const ZONE_TWEAK = {
  maaneklitterne: { sky: [0x0a0a3a, 0x5a5ab8, 0x1a1a4a], fog: [0x3a3a7a, 40, 170], hemi: [0xb8c0ff, 0x2a2a5a, 0.7], sun: 0.55, sunCol: 0xd8e0ff, moon: true, stars: true },
  nordlyssletten: { sky: [0x06122a, 0x2a6a7a, 0x0a1a2a], fog: [0x2a4a5a, 40, 170], hemi: [0xc8fff0, 0x2a3a4a, 0.75], sun: 0.6, sunCol: 0xd8fff0, aurora: true, stars: true },
  taagebjergene: { fog: [0xb8c4d0, 12, 85], amp: 2.6 },
  askesletten: { sky: [0x3a2a2a, 0xc87a4a, 0x2a1a1a], fog: [0x5a4a44, 22, 120] },
  karnevalsbyen: { sky: [0x7a4ae8, 0xffc8e8, 0xffd8f0], sunCol: 0xffe8f0 },
  slikkelandet: { sky: [0xff8ac8, 0xfff0f8, 0xffd8ec], fog: [0xffe0f0, 55, 200], hemi: [0xfff0f8, 0xc86a9a, 0.85] },
  regnbuebroen: { rainbow: true },
  spejlsoeen: { mirror: true },
  bambusjunglen: { fog: [0x9ad8a8, 25, 120] },
  kobberminerne: { sky: [0x1a0e08, 0x5a3a1a, 0x1a0e08], fog: [0x2a1a10, 14, 85], hemi: [0xffd0a0, 0x2a1a0a, 0.6], sunCol: 0xffc080 },
  robotfabrikken: { sky: [0x0a0e14, 0x3a4a5a, 0x0a0e14], fog: [0x1e242c, 18, 95], hemi: [0xc0e0ff, 0x1a1a1a, 0.65], sunCol: 0xc0e0ff },
  slotsruinen: { sky: [0x2a3a5a, 0xa8b0c8, 0x3a4058], fog: [0x6a7488, 22, 120], hemi: [0xc8d0e0, 0x3a3a4a, 0.7], sun: 0.75 },
  talrigets_tinde: { stars: true, planets: true }
};
const CRYSTAL_NAMES = { groenningen: 'Grønningens Smaragd-Krystal', talskoven: 'Talskovens Safir-Krystal', dragebjerget: 'Dragebjergets Rubin-Krystal' };
const FOCUS_LABEL = { plus_minus_easy: 'Plus, minus & lette tabeller', tables: 'Gangetabeller', mult_div: 'Gange & division', minus_missing: 'Minus & manglende tal', div_half_double: 'Division, halvering & fordobling', mixed: 'Blandet mesterprøve', seq_decimal: 'Talfølger & decimaltal', order_ops: 'Regnearternes rækkefølge', equations: 'Ukendte tal & ligninger' };
const CLASSIC = {
  groenningen: { pal: { a: 0x58c96e, b: 0x9ade6e, path: 0xd9b27a, plaza: 0xcdb08a, grass: [0x4fbf5f, 0x6fd46a, 0x8fe06a, 0x3fae55] }, seed: 11, path: [[0, 40], [0, 26], [-6, 14], [-2, 2], [8, -10], [4, -24], [0, -36]], flats: [[0, 30, 10], [0, -37, 9], [-30, 22, 10], [18, 15, 5]], ccol: 0x34d399 },
  talskoven: { pal: { a: 0x2e8a4c, b: 0x4aa85a, path: 0xa8784a, plaza: 0x7a6a3a, grass: [0x2f8f45, 0x3f9f50, 0x2a7a3e, 0x55a850] }, seed: 22, path: [[0, 40], [8, 28], [2, 16], [-10, 6], [-6, -8], [6, -18], [0, -36]], flats: [[0, 38, 7], [0, -37, 9], [16, 10, 7], [-22, -20, 5]], ccol: 0x38bdf8 },
  dragebjerget: { pal: { a: 0x5a504c, b: 0x6e625a, path: 0x8f7a68, plaza: 0x5a4a4a, grass: [] }, seed: 33, path: [[0, 40], [-10, 30], [-4, 16], [10, 6], [6, -8], [-6, -18], [0, -36]], flats: [[0, 38, 7], [0, -37, 10], [-24, 18, 4], [22, 24, 3.5], [25, -6, 4], [-26, -12, 3.5], [14, -26, 3]], ccol: 0xfb7185 }
};
const GRASSY = { meadow: 1, forest: 1, swamp: 1 };
function mixHex(a, b, t) { return new THREE.Color(a).lerp(new THREE.Color(b), t).getHex(); }
const ZONES = ZONE_DATA.map(d => {
  const bio = Object.assign({}, BIOMES[d.biome] || BIOMES.meadow, ZONE_TWEAK[d.id] || {}), p = d.pal, Z = {
    id: d.id, num: d.num, name: d.name, sub: d.sub, biome: d.biome, enemies: d.enemies, boss: d.boss, material: d.material, rec: d.rec,
    bossFocus: FOCUS_LABEL[MONSTERS[d.boss].focus] || d.bossFocus, classic: d.num <= 3,
    sky: bio.sky, fog: bio.fog, hemi: bio.hemi, sun: bio.sun, sunCol: bio.sunCol, amp: bio.amp, mtn: bio.mtn, snowCaps: bio.snow, look: bio, start: [0, 40],
    crystal: CRYSTAL_NAMES[d.id] || `${d.name}s Rune-sten`, ccol: hexN(p.decor)
  };
  if (CLASSIC[d.id]) return Object.assign(Z, CLASSIC[d.id]);
  const r = mulberry(d.seed), fa = hexN(p.floorA), fb = hexN(p.floorB);
  const grass = GRASSY[d.biome] ? [fa, fb, mixHex(fa, 0xffffff, 0.15), mixHex(fb, 0x000000, 0.15)].map(c => mixHex(c, hexN(p.obsB), 0.15)) : [];
  Z.pal = { a: fa, b: fb, path: hexN(p.path), plaza: mixHex(hexN(p.path), 0xffffff, 0.25), grass, liquid: hexN(p.liquid), wall: hexN(p.wall), obsA: hexN(p.obsA), obsB: hexN(p.obsB), decor: hexN(p.decor) };
  Z.seed = d.num * 7 + 3;
  const xs = [0, 0, 0, 0, 0].map(() => Math.round((r() - 0.5) * 22));
  Z.path = [[0, 40], [xs[0] * 0.4, 28], [xs[1], 16], [xs[2], 4], [xs[3], -8], [xs[4] * 0.7, -20], [0, -36]];
  // flats: [camp, arena, feature spots…] — feature spots sit away from the path
  Z.flats = [[0, 33, 8], [0, -37, 9]];
  const pd = (x, z) => { let m = 1e9; for (let i = 0; i < Z.path.length - 1; i++) m = Math.min(m, segDist(x, z, Z.path[i][0], Z.path[i][1], Z.path[i + 1][0], Z.path[i + 1][1])); return m; };
  for (let k = 0, tries = 0; k < 3 && tries < 300; tries++) {
    const x = (r() - 0.5) * 70, z = (r() - 0.5) * 64, rr = 4 + r() * 3;
    if (pd(x, z) < rr + 5 || Z.flats.some(f => Math.hypot(x - f[0], z - f[1]) < f[2] + rr + 5)) continue;
    Z.flats.push([x, z, rr]); k++;
  }
  return Z;
});
const zoneById = id => ZONES.find(z => z.id === id);
const bossOfZone = z => MONSTERS[z.boss];

/* ---------- zone quests (wanderer NPC in every zone) — same structure as the original ---------- */
const WANDER_FIRST = ['Agnes', 'Bo', 'Cecilie', 'Dennis', 'Eva', 'Frederik', 'Gudrun', 'Hans', 'Ingrid', 'Jesper', 'Fie', 'Bjarke', 'Mille', 'Torben', 'Gitte', 'Anders', 'Sofie', 'Mads', 'Ida', 'Kasper', 'Lone', 'Emil', 'Maja', 'Villads', 'Ulla', 'Oskar', 'Signe', 'Jonas', 'Karla', 'Lasse'];
const WANDER_ROLE = ['Landsbyboer', 'Skovvogter', 'Bjergbestiger', 'Karavanefører', 'Isfisker', 'Mosekone', 'Perledykker', 'Grottekender', 'Skypilot', 'Stjernekigger', 'Biavler', 'Svampesamler', 'Møllersvend', 'Lyngvandrer', 'Strandfoged', 'Ruinforsker', 'Junglevejviser', 'Askevogter', 'Isskøjteløber', 'Gøgler', 'Minearbejder', 'Natvandrer', 'Slikbager', 'Bjergfører', 'Naturforsker', 'Mekaniker', 'Polarforsker', 'Dykker', 'Regnbuemaler', 'Tindevogter'];
const RUNE_BITS = ['et hjørne', 'en kant', 'en lille stjerne', 'en bølgelinje', 'en cirkel', 'en spids', 'en snørklet streg', 'en prik'];
const WANDER_HELLO = [(z, m) => `Hjælp! ${m} har gjort stien her i ${z} helt utryg.`, (z, m) => `Åh, endelig en helt! ${m} render rundt overalt i ${z}.`, (z, m) => `Jeg har prøvet at kortlægge ${z}, men ${m} jager mig væk hele tiden.`];
function zoneQuest(Z) {
  const i = Z.num - 1, a = Z.num <= 10, r = a ? Z.num - 1 : Z.num - 11, mon = MONSTERS[Z.enemies[0]].name, boss = MONSTERS[Z.boss].name;
  const kills = a ? 4 + Math.floor(r / 3) : 6 + Math.floor(r / 4), nChest = Z.num === 3 ? 1 : 2, gold = a ? 40 + Z.num * 30 : 120 + Z.num * 45;
  return {
    name: `${WANDER_ROLE[i]} ${WANDER_FIRST[i]}`, chapters: [
      { title: 'Kapitel 1: Trygge stier', kind: 'kills', target: kills, intro: `${WANDER_HELLO[r % 3](Z.name, mon)} Kan du besejre <b>${kills} monstre</b> her i området? Så skal du få en belønning!`, done: `Du klarede det! ${Z.name} er meget tryggere nu. Men jeg har fundet et mærkeligt spor… noget gemmer sig i zonens skattekister.`, reward: { gold, potions: 1, mat: 1 } },
      { title: 'Kapitel 2: Kisternes hemmelighed', kind: 'chests', target: nChest, intro: `Jeg tror, at Regne-Rex har spredt stumper af sin knuste Regne-Rune rundt i riget. Åbn <b>${nChest === 1 ? 'skattekisten' : nChest + ' af skattekisterne'}</b> her i ${Z.name} og se, om du kan finde ledetråde!`, done: `Se! I kisterne lå ${RUNE_BITS[r % RUNE_BITS.length]} fra Regne-Runen. Runestumpen peger mod ${boss}. Den må vogte resten!`, reward: { gold: Math.round(gold * 1.5), potions: 1, mat: 2 } },
      { title: 'Kapitel 3: Vogteren', kind: 'boss', target: 1, intro: `${boss} vogter resten af Runen, og den er sej! Gå mod enden af stien og besejr den.`, done: `Du gjorde det! ${boss} er besejret, og Runen lyser stærkt. Hele ${Z.name} takker dig — du er nu en sand Zone-Helt her!`, reward: { gold: gold * 3, potions: 2, mat: 3 } }
    ]
  };
}
