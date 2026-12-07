/* PawPixl WuWa guide schema 1.0: enums, validation, migration, import diff, helpers.
   One file shared by the Studio editor, the website and the tests. Facts (stats, costs, set bonuses, materials, skill text)
   always come from the approved WuWa database; a guide only holds PawPixl's recommendations and refers to facts by ID.
   Nothing here reads or writes Genshin data. */
(function (root, f) { const api = f(); if (typeof module === 'object' && module.exports) module.exports = api; else root.PPWuwaGuide = api; })(this, function () {
const SCHEMA = '1.0', GAME = 'wuwa';

/* ---------- enums ---------- */
const ELEMENTS = ['glacio', 'fusion', 'electro', 'aero', 'spectro', 'havoc'];
const STATS = {
  hp: { l: 'HP', u: '' }, hp_percent: { l: 'HP%', u: '%' }, atk: { l: 'ATK', u: '' }, attack_percent: { l: 'ATK%', u: '%' },
  def: { l: 'DEF', u: '' }, def_percent: { l: 'DEF%', u: '%' }, crit_rate: { l: 'Crit Rate', u: '%' }, crit_damage: { l: 'Crit DMG', u: '%' },
  energy_regen: { l: 'Energy Regen', u: '%' }, healing_bonus: { l: 'Healing Bonus', u: '%' },
  basic_attack_damage_bonus: { l: 'Basic Attack DMG Bonus', u: '%' }, heavy_attack_damage_bonus: { l: 'Heavy Attack DMG Bonus', u: '%' },
  resonance_skill_damage_bonus: { l: 'Resonance Skill DMG Bonus', u: '%' }, resonance_liberation_damage_bonus: { l: 'Resonance Liberation DMG Bonus', u: '%' }
};
for (const e of ELEMENTS) STATS[e + '_damage_bonus'] = { l: e[0].toUpperCase() + e.slice(1) + ' DMG Bonus', u: '%' };
/* Echo main stats allowed per cost (game rule; see the field spec). */
const MAIN = {
  cost4: ['hp_percent', 'attack_percent', 'def_percent', 'crit_rate', 'crit_damage', 'healing_bonus'],
  cost3: ['hp_percent', 'attack_percent', 'def_percent', 'energy_regen'].concat(ELEMENTS.map(e => e + '_damage_bonus')),
  cost1: ['hp_percent', 'attack_percent', 'def_percent']
};
const SUBSTATS = ['crit_rate', 'crit_damage', 'attack_percent', 'atk', 'hp_percent', 'hp', 'def_percent', 'def', 'energy_regen',
  'basic_attack_damage_bonus', 'heavy_attack_damage_bonus', 'resonance_skill_damage_bonus', 'resonance_liberation_damage_bonus'];
const TARGET_STATS = Object.keys(STATS);
const FORTE = [
  { k: 'basic_attack', l: 'Basic Attack', type: 'Basic Attack' },
  { k: 'resonance_skill', l: 'Resonance Skill', type: 'Resonance Skill' },
  { k: 'forte_circuit', l: 'Forte Circuit', type: 'Forte Circuit' },
  { k: 'resonance_liberation', l: 'Resonance Liberation', type: 'Resonance Liberation' },
  { k: 'intro_skill', l: 'Intro Skill', type: 'Intro Skill' }
];
const PRIORITY = ['primary', 'secondary', 'normal'];
const TARGET_PRIORITY = ['high', 'medium', 'situational', 'low'];
const STATUS = ['draft', 'reviewed', 'published'];
const BUILD_TAGS = ['Main DPS', 'Sub DPS', 'Support', 'Healer', 'Buffer', 'Quickswap', 'Off-field', 'Accessible', 'Premium', 'Shielder'];
const NODE_GOALS = ['all', 'tier1', 'none'];
const TEAM_TAGS = ['Best overall', 'Accessible', 'Premium', 'Budget', 'Comfortable', 'Bossing', 'Fast clear'];
const TEAM_ROLES = ['Main DPS', 'Sub DPS', 'Support', 'Healer', 'Buffer', 'Amplifier', 'Shielder', 'Hybrid'];
const COSTS = [1, 3, 4], COST_CAP = 12, SLOTS = 5, TEAM_SLOTS = 3, MAT_GROUPS = ['ascension', 'forte', 'inherentSkills'];
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/, LOCAL = /^[a-z0-9][a-z0-9-]{0,31}$/;

/* ---------- small helpers ---------- */
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const str = (x, n) => typeof x === 'string' && x.length <= (n || 2000);
const optStr = (x, n) => x == null || str(x, n);
const arr = x => Array.isArray(x) ? x : [];
/* Task 04: the teams one build shows, in order. A build lists its own teams in teamIds (at most TEAM_SLOTS; a team can be shared
   by several builds). A build without teamIds (older single-build guides) shows every team, as before. */
/* Older guides (Lily included) give each build one teamId, its main team, and show all three teams on every card. A guide uses
   per-build team lists when it says so (teamsPerBuild: true, set by the Studio on any team assignment and on new guides),
   or, for files made before that flag, when it has more than three teams or any build lists more than one team. */
function perBuild(g) { return (!!g && g.teamsPerBuild === true) || arr(g && g.recommendedTeams).filter(Boolean).length > TEAM_SLOTS || arr(g && g.builds).some(b => b && arr(b.teamIds).length > 1); }
function teamsFor(g, bid) { const bs = arr(g && g.builds), b = (bid != null && bs.find(x => x && x.id === bid)) || bs.find(x => x && x.default) || bs[0] || {}, T = arr(g && g.recommendedTeams).filter(Boolean);
  return perBuild(g) && Array.isArray(b.teamIds) && b.teamIds.length ? b.teamIds.map(id => T.find(t => t.id === id)).filter(Boolean) : T; }
function index(db) {   /* db = {resonators:[...], weapons, echoes, sonata, materials} lists from content/wuwa/db */
  const m = {}; for (const k of ['resonators', 'weapons', 'echoes', 'sonata', 'materials']) { m[k] = new Map(); for (const x of arr(db && db[k])) m[k].set(x.id, x); }
  m.genshin = new Set(arr(db && db.genshinIds));
  /* Echo main stats per cost from the game's own tables (db.echoRules); the built-in list is only a fallback */
  m.main = db && db.echoRules && db.echoRules.mainStats ? db.echoRules.mainStats : null; m.upgrade = db && db.echoRules ? db.echoRules.upgrade || null : null; return m;
}
function statLabel(k) { return STATS[k] ? STATS[k].l : k; }

/* ---------- the file format (schema 1.0) ----------
   SHAPE lists every field a guide file may hold: its type, limits, allowed values and what it refers to. The validator
   uses it to refuse fields it doesn't know, and jsonSchema() turns it into the published JSON Schema, so the schema
   document and the importer can never disagree. x-ref names the database list an ID must exist in. */
const T = {
  s: (max, o) => Object.assign({ t: 'string', max }, o), d: o => Object.assign({ t: 'date' }, o), b: o => Object.assign({ t: 'boolean' }, o),
  i: (min, max, o) => Object.assign({ t: 'integer', min, max }, o), n: (min, max, o) => Object.assign({ t: 'number', min, max }, o),
  e: (vals, o) => Object.assign({ t: 'enum', vals }, o), a: (item, o) => Object.assign({ t: 'array', item }, o),
  o: (props, req, o) => Object.assign({ t: 'object', props, req: req || [] }, o), m: (key, val, o) => Object.assign({ t: 'map', key, val }, o),
  ref: (kind, o) => Object.assign({ t: 'string', max: 64, ref: kind }, o)
};
const SOURCE_KINDS = ['game-data', 'official', 'guide', 'testing', 'video', 'community', 'pawpixl'];
function shape() {
  const statE = Object.keys(STATS), main = c => T.o({ recommended: T.a(T.e(statE)), alternatives: T.a(T.e(statE)), ordered: T.b(), note: T.s(300), cardText: T.s(60, { desc: 'your own wording for this line on the card (default: built from recommended and alternatives)' }) }, [], { desc: c + '-cost Echo main stats (allowed stats per cost come from the game rules, db/echo-rules.json)' });
  const echo = full => T.o({ id: T.s(32, { pattern: LOCAL.source }), label: T.s(40), mainEchoId: T.ref('echoes'), mainEchoSlot: T.i(0, 4, { desc: 'index into costLayout (0 = first)' }), mainEchoNote: T.s(300), altMainEchoIds: T.a(T.ref('echoes')),
    sonataSets: T.a(T.o({ sonataId: T.ref('sonata'), pieces: T.i(1, 5), note: T.s(300) }, ['sonataId', 'pieces'])), costLayout: T.a(T.e(COSTS), { maxItems: SLOTS, desc: 'Echo costs in slot order; total at most 12' }),
    costLayoutAlt: T.a(T.e(COSTS), { maxItems: SLOTS, nullable: true }), notes: T.s(600) }, full ? ['id', 'mainEchoId', 'sonataSets', 'costLayout'] : []);
  const E0 = echo(true); E0.props.alternatives = T.a(echo(false), { desc: 'alternative Sonata set / main Echo setups' });
  const fb = T.o({ priority: T.e(PRIORITY, { desc: 'primary = gold star, secondary = thumbs up' }), targetLevel: T.i(1, 10, { nullable: true }), note: T.s(200) }, ['priority']);
  const fp = {}; for (const f of FORTE) fp[f.k] = fb;
  return T.o({
    schemaVersion: T.e([SCHEMA]), game: T.e([GAME]), resonatorId: T.ref('resonators'), slug: T.s(64, { pattern: ID.source }),
    gameVersion: T.s(10, { pattern: '^\\d+\\.\\d+$' }), status: T.e(STATUS, { desc: 'write draft or reviewed; "published" is set only by the Studio on the copy it publishes, and every import lands as draft' }),
    lastReviewed: T.d({ nullable: true }), author: T.s(60), role: T.s(40), summary: T.s(1200), overview: T.s(1200), rotationNote: T.s(1200),
    pros: T.a(T.s(200)), cons: T.a(T.s(200)), tags: T.a(T.s(30, { suggest: BUILD_TAGS })),
    card: T.o({ bg: T.s(12, { desc: 'background pattern on the build card: classic, motif, rings, tide, shards, rays, stars, grid, aurora, embers, bolts, rift (colours always follow the attribute)' }), tone: T.s(12, { desc: 'background tone: classic, deep, bright, warm, cool, night' }), bgAmt: T.n(0.2, 2, { desc: 'pattern strength, 1 = normal' }), name: T.s(24, { desc: 'a shorter name for the card only (default: the Resonator name)' }), summary: T.s(420), pros: T.a(T.s(90)), cons: T.a(T.s(90)), tagline: T.s(60, { desc: 'the small line above the pills (default: Build with what you have.)' }), hideTagline: T.b({ desc: 'take the small line off the card' }), art: T.o({ x: T.n(-1200, 1200), y: T.n(-1400, 1400), s: T.n(0.3, 3) }, [], { desc: 'where the Resonator art sits on the build card (pixels from its default place, and zoom)' }) }, [], { desc: 'optional shorter text and art placement for the build card only' }),
    builds: T.a(T.o({ id: T.s(32, { pattern: LOCAL.source }), name: T.s(40), role: T.s(40), tags: T.a(T.s(30)), pillsCustom: T.b({ desc: 'use the pills below on the card instead of the automatic role / build / element pills' }), pills: T.a(T.s(30), { maxItems: 3, desc: 'the card pills for this build, top to bottom (only when pillsCustom is true; empty means no pills)' }), default: T.b(), for: T.s(200), weaponNote: T.s(400),
      weapons: T.a(T.o({ weaponId: T.ref('weapons'), tag: T.s(30), note: T.s(400), refine: T.s(60) }, ['weaponId']), { maxItems: 8, desc: 'card shows 8 positions; must match the Resonator weapon type' }),
      echoBuilds: T.a(E0, { minItems: 1 }), echoMainStats: T.o({ cost4: main(4), cost3: main(3), cost1: main(1) }),
      substatPriorities: T.a(T.e(SUBSTATS)), substatText: T.s(90, { desc: 'your own wording for the SUBSTATS line on the card (default: the priorities joined with >)' }), teamIds: T.a(T.s(32)),
      statTargets: T.a(T.o({ stat: T.e(TARGET_STATS.concat(['custom'])), label: T.s(40), unit: T.e(['%', '', 'flat']), minimum: T.n(0, 1e6, { nullable: true }), maximum: T.n(0, 1e6, { nullable: true }), exact: T.n(0, 1e6, { nullable: true }), priority: T.e(TARGET_PRIORITY, { nullable: true }), enabled: T.b(), note: T.s(300) }, ['stat']))
    }, ['id', 'name']), { minItems: 1 }),
    teamsPerBuild: T.b({ desc: 'true: each build shows exactly the teams in its teamIds (set by the Studio when you assign teams). Older guides without it keep their old display.' }),
    recommendedTeams: T.a(T.o({ id: T.s(32, { pattern: LOCAL.source }), title: T.s(50), labels: T.a(T.s(24, { suggest: TEAM_TAGS })), purpose: T.s(60), featuredResonatorId: T.ref('resonators', { desc: 'must equal resonatorId' }), featuredRole: T.s(30),
      teammates: T.a(T.o({ resonatorId: T.ref('resonators', { allowEmpty: true }), role: T.s(30, { suggest: TEAM_ROLES }) }), { minItems: 2, maxItems: 2 }), description: T.s(900), rotationNotes: T.s(900),
      substitutes: T.a(T.o({ forResonatorId: T.ref('resonators'), resonatorIds: T.a(T.ref('resonators')), note: T.s(300) }, ['forResonatorId', 'resonatorIds'])),
      strengths: T.a(T.s(160)), limitations: T.a(T.s(160)), buffs: T.a(T.s(160)), reviewed: T.b({ desc: 'only reviewed teams are shown or published' }) }, ['id', 'featuredResonatorId', 'teammates']), { maxItems: TEAM_SLOTS }),
    fortePriority: T.o(fp, FORTE.map(f => f.k), { desc: 'five levelable branches; Outro Skill is not levelled' }), forteSummary: T.s(200), forteNote: T.s(400), outroNote: T.s(400),
    chain: T.o({ analysis: T.m('^[1-6]$', T.s(400)), stop: T.a(T.i(0, 6), { minItems: 1 }), sel: T.a(T.i(1, 6)), stopWhy: T.s(600) }),
    materials: T.o({ goal: T.o({ level: T.i(1, 90), forte: T.i(1, 10), nodes: T.e(NODE_GOALS), branches: T.m('^(' + FORTE.map(f => f.k).join('|') + ')$', T.i(1, 10)) }, ['level', 'forte']),
      ascension: T.o({ source: T.e(['verified-game-data']) }), forte: T.o({ source: T.e(['verified-game-data']) }), inherentSkills: T.o({ source: T.e(['verified-game-data']), complete: T.b({ desc: 'false while the game data has placeholder costs' }) }),
      overrides: T.a(T.o({ group: T.e(MAT_GROUPS), id: T.ref('materials'), q: T.i(0, 99999999), reason: T.s(300), source: T.s(300) }, ['group', 'id', 'q', 'reason', 'source'])),
      farming: T.m('^[a-z0-9-]+$', T.s(200), { keyRef: 'materials' }), notes: T.a(T.s(300)) }, [], { desc: 'quantities always come from the database; the guide holds only the goal, verified overrides and notes' }),
    editorialNotes: T.a(T.o({ section: T.s(40), text: T.s(600) }, ['text'])),
    sources: T.a(T.o({ n: T.s(160), kind: T.e(SOURCE_KINDS), url: T.s(400, { pattern: '^https://' }), checked: T.d(), usedFor: T.s(200), note: T.s(300) }, ['n']), { desc: 'where the recommendations were checked; text is never copied from them' })
  }, ['schemaVersion', 'game', 'resonatorId', 'slug', 'gameVersion', 'status', 'builds', 'fortePriority']);
}
/* fields the validator doesn't know -> errors, with the path */
function unknownFields(g, S, p, out) {
  if (S.t === 'object' && isObj(g)) { for (const k of Object.keys(g)) { if (!S.props[k]) out.push((p ? p + '.' : '') + k); else unknownFields(g[k], S.props[k], (p ? p + '.' : '') + k, out); } }
  else if (S.t === 'array' && Array.isArray(g)) g.forEach((x, i) => unknownFields(x, S.item, `${p}[${i}]`, out));
  else if (S.t === 'map' && isObj(g)) for (const k of Object.keys(g)) unknownFields(g[k], S.val, p + '.' + k, out);
  return out;
}
/* JSON Schema (draft 2020-12) generated from SHAPE */
function jsonSchema() {
  const conv = S => { const d = S.desc ? { description: S.desc } : {}; let r;
    if (S.t === 'string') { r = { type: 'string', maxLength: S.max }; if (S.pattern) r.pattern = S.pattern; if (S.ref) { r['x-ref'] = S.ref; if (!S.allowEmpty) r.minLength = 1; } if (S.suggest) r.examples = S.suggest; }
    else if (S.t === 'date') r = { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', format: 'date' };
    else if (S.t === 'boolean') r = { type: 'boolean' };
    else if (S.t === 'integer' || S.t === 'number') r = { type: S.t, minimum: S.min, maximum: S.max };
    else if (S.t === 'enum') r = { enum: S.vals.slice() };
    else if (S.t === 'array') { r = { type: 'array', items: conv(S.item) }; if (S.maxItems != null) r.maxItems = S.maxItems; if (S.minItems != null) r.minItems = S.minItems; }
    else if (S.t === 'object') { r = { type: 'object', additionalProperties: false, properties: {} }; for (const k of Object.keys(S.props)) r.properties[k] = conv(S.props[k]); if (S.req.length) r.required = S.req.slice(); }
    else if (S.t === 'map') { r = { type: 'object', propertyNames: { pattern: S.key }, additionalProperties: conv(S.val) }; if (S.keyRef) r['x-key-ref'] = S.keyRef; }
    if (S.nullable) r = S.t === 'enum' ? { enum: r.enum.concat([null]) } : Object.assign(r, { type: [r.type, 'null'] });
    return Object.assign(d, r); };
  return Object.assign({ $schema: 'https://json-schema.org/draft/2020-12/schema', $id: 'https://pawpixl.com/schemas/wuwa-guide-1.0.json', title: 'PawPixl Wuthering Waves guide, schema ' + SCHEMA,
    description: 'Generated from the Studio importer (wuwaguide.js). Structure only: the importer also checks every x-ref ID against the WuWa database, weapon type, Echo cost limits, main stats per cost, Sonata piece bonuses and team rules.' }, conv(shape()));
}

/* ---------- validation ----------
   validate(guide, db, {publish}) -> {ok, errors:[{path,msg}], warnings:[{path,msg}]}
   errors stop an import or a publish; warnings are shown but allowed in a draft. */
const BG_OK = ['classic', 'motif', 'rings', 'tide', 'shards', 'rays', 'stars', 'grid', 'aurora', 'embers', 'bolts', 'rift'], TONE_OK = ['classic', 'deep', 'bright', 'warm', 'cool', 'night'];
function validate(g, db, opt) {
  opt = opt || {}; const I = db && db.resonators instanceof Map ? db : index(db);
  const E = [], W = [], err = (p, m) => E.push({ path: p, msg: m }), warn = (p, m) => W.push({ path: p, msg: m });
  const ref = (kind, id, p, what) => {
    if (typeof id !== 'string' || !id) { err(p, what + ' is missing'); return null; }
    const x = I[kind].get(id);
    if (!x) { err(p, I.genshin.has(id) ? `"${id}" is a Genshin ID. WuWa guides can only use WuWa ${what.toLowerCase()}s.` : `${what} "${id}" is not in the WuWa database`); return null; }
    if (x.status && x.status !== 'approved') warn(p, `${what} "${x.n}" is still a draft record in the database`);
    return x;
  };
  if (!isObj(g)) { err('', 'Not a guide object'); return { ok: false, errors: E, warnings: W }; }
  for (const p of unknownFields(g, shape(), '', [])) err(p, `Unknown field "${p.split('.').pop()}". Check the spelling against the field reference (schema ${SCHEMA}).`);
  const MAINS = I.main || MAIN; if (!I.main) warn('', 'Echo main-stat rules are not from game data in this check (the built-in list was used)');
  if (g.schemaVersion !== SCHEMA) err('schemaVersion', `Schema version must be "${SCHEMA}" (got ${JSON.stringify(g.schemaVersion)})`);
  if (g.game !== GAME) { err('game', `This is a ${g.game ? JSON.stringify(g.game) : 'non-WuWa'} file. Only WuWa guides (game "wuwa") can be imported here.`); return { ok: false, errors: E, warnings: W }; }
  const me = ref('resonators', g.resonatorId, 'resonatorId', 'Resonator');
  if (!str(g.slug, 64) || !ID.test(g.slug)) err('slug', 'Slug must be lower-case letters, numbers and dashes');
  else if (me && g.slug !== g.resonatorId) warn('slug', 'Slug differs from the Resonator ID; the page address uses the slug');
  if (!/^\d+\.\d+$/.test(String(g.gameVersion || ''))) err('gameVersion', 'Game version must look like 3.8');
  if (!STATUS.includes(g.status)) err('status', 'Status must be draft or reviewed (publishing is a separate Studio action)');
  if (g.lastReviewed != null && !/^\d{4}-\d{2}-\d{2}$/.test(g.lastReviewed)) err('lastReviewed', 'Last reviewed must be a date (YYYY-MM-DD) or empty');
  for (const k of ['summary', 'overview']) if (!optStr(g[k], 1200)) err(k, 'Too long or not text');
  for (const k of ['pros', 'cons']) arr(g[k]).forEach((x, i) => { if (!str(x, 200)) err(`${k}[${i}]`, 'Must be short text'); });
  /* optional shorter text for the card only (the website keeps the full summary, pros and cons) */
  if (g.card != null) { if (typeof g.card !== 'object' || Array.isArray(g.card)) err('card', 'Card text must be an object');
    else { if (g.card.bg != null && !BG_OK.includes(g.card.bg)) err('card.bg', 'Unknown background style'); if (g.card.tone != null && !TONE_OK.includes(g.card.tone)) err('card.tone', 'Unknown background tone'); if (g.card.bgAmt != null && !(typeof g.card.bgAmt === 'number' && g.card.bgAmt >= .2 && g.card.bgAmt <= 2)) err('card.bgAmt', 'Pattern strength is 0.2 to 2'); if (!optStr(g.card.name, 24)) err('card.name', 'Card name: up to 24 characters'); if (!optStr(g.card.summary, 420)) err('card.summary', 'Card summary: up to 420 characters'); if (g.card.art != null) { const A = g.card.art, num = (v, lo, hi) => v == null || (typeof v === 'number' && isFinite(v) && v >= lo && v <= hi); if (typeof A !== 'object' || Array.isArray(A) || !num(A.x, -1200, 1200) || !num(A.y, -1400, 1400) || !num(A.s, 0.3, 3)) err('card.art', 'Art placement: x and y in pixels, zoom between 0.3 and 3'); }
      for (const k of ['pros', 'cons']) if (g.card[k] != null) { if (!Array.isArray(g.card[k])) err('card.' + k, 'Must be a list'); else { if (g.card[k].length > 5) warn('card.' + k, 'The card shows up to 5 ' + k + '; the rest are left off'); g.card[k].forEach((x, i) => { if (!str(x, 90)) err(`card.${k}[${i}]`, 'Card ' + k + ': up to 90 characters each'); }); } } } }
  arr(g.tags).forEach((t, i) => { if (!str(t, 30)) err(`tags[${i}]`, 'Tag must be short text'); else if (!BUILD_TAGS.includes(t)) warn(`tags[${i}]`, `Custom tag "${t}"`); });

  /* builds */
  const builds = arr(g.builds), bids = new Set(), teamIds = new Set(arr(g.recommendedTeams).filter(Boolean).map(t => t.id));
  if (!builds.length) err('builds', 'At least one build is needed');
  if (builds.filter(b => b && b.default).length > 1) err('builds', 'Only one build can be the default');
  builds.forEach((b, bi) => {
    const P = `builds[${bi}]`;
    if (!isObj(b)) return err(P, 'Not a build');
    if (!LOCAL.test(b.id || '')) err(P + '.id', 'Build ID must be short lower-case text'); else if (bids.has(b.id)) err(P + '.id', `Duplicate build ID "${b.id}"`); else bids.add(b.id);
    if (!str(b.name, 40) || !b.name.trim()) err(P + '.name', 'Build name is needed');
    if (!optStr(b.role, 40)) err(P + '.role', 'Role too long');
    arr(b.tags).forEach((t, i) => { if (!str(t, 30)) err(`${P}.tags[${i}]`, 'Tag must be short text'); });
    /* weapons */
    const ws = arr(b.weapons), wset = new Set();
    if (!ws.length) warn(P + '.weapons', 'No weapons listed');
    if (ws.length > 8) err(P + '.weapons', `At most 8 weapons (the card has 8 positions); got ${ws.length}`);
    ws.forEach((w, i) => {
      const Q = `${P}.weapons[${i}]`, x = ref('weapons', w && w.weaponId, Q + '.weaponId', 'Weapon');
      if (w && w.weaponId) { if (wset.has(w.weaponId)) err(Q, 'Weapon listed twice'); wset.add(w.weaponId); }
      if (x && me && x.wt && me.wt && x.wt !== me.wt) err(Q + '.weaponId', `${x.n} is a ${x.wt}; ${me.n} uses ${me.wt}`);
      if (!optStr(w && w.tag, 30) || !optStr(w && w.note, 400) || !optStr(w && w.refine, 60)) err(Q, 'Tag, note or refinement too long');
    });
    /* echo builds */
    const ebs = arr(b.echoBuilds), eids = new Set();
    if (!ebs.length) warn(P + '.echoBuilds', 'No Echo setup');
    ebs.forEach((e, ei) => {
      const Q = `${P}.echoBuilds[${ei}]`;
      if (!isObj(e)) return err(Q, 'Not an Echo setup');
      if (!LOCAL.test(e.id || '')) err(Q + '.id', 'Echo setup ID must be short lower-case text'); else if (eids.has(e.id)) err(Q + '.id', `Duplicate Echo setup ID "${e.id}"`); else eids.add(e.id);
      checkEcho(e, Q, true);
      arr(e.alternatives).forEach((a, ai) => checkEcho(a, `${Q}.alternatives[${ai}]`, false));
    });
    /* main stats */
    const ms = b.echoMainStats;
    if (!isObj(ms)) warn(P + '.echoMainStats', 'No Echo main stats');
    else for (const c of Object.keys(ms)) {
      const Q = `${P}.echoMainStats.${c}`;
      if (!MAINS[c]) { err(Q, `Unknown cost group "${c}" (use cost4, cost3, cost1)`); continue; }
      const grp = ms[c], seen = new Set();
      if (!isObj(grp)) { err(Q, 'Must be an object'); continue; }
      if (!arr(grp.recommended).length) warn(Q + '.recommended', 'No recommended main stat');
      for (const k of ['recommended', 'alternatives']) arr(grp[k]).forEach((s, i) => {
        if (!STATS[s]) err(`${Q}.${k}[${i}]`, `Unknown stat "${s}"`);
        else if (!MAINS[c].includes(s)) err(`${Q}.${k}[${i}]`, `${statLabel(s)} can't be a main stat on a ${c.slice(4)}-cost Echo`);
        if (seen.has(s)) err(`${Q}.${k}[${i}]`, `${statLabel(s)} listed twice`); seen.add(s);
      });
      if (!optStr(grp.note, 300)) err(Q + '.note', 'Note too long');
      if (!optStr(grp.cardText, 60)) err(Q + '.cardText', 'Card text: up to 60 characters');
    }
    if (!optStr(b.substatText, 90)) err(P + '.substatText', 'Substat card text: up to 90 characters');
    arr(b.substatPriorities).forEach((s, i) => { if (!SUBSTATS.includes(s)) err(`${P}.substatPriorities[${i}]`, `"${s}" isn't an Echo sub-stat`); });
    if (new Set(arr(b.substatPriorities)).size !== arr(b.substatPriorities).length) err(P + '.substatPriorities', 'A sub-stat is listed twice');
    /* stat targets */
    const tseen = new Set();
    arr(b.statTargets).forEach((t, i) => {
      const Q = `${P}.statTargets[${i}]`;
      if (!isObj(t)) return err(Q, 'Not a target');
      const custom = t.stat === 'custom';
      if (!custom && !STATS[t.stat]) err(Q + '.stat', `Unknown stat "${t.stat}"`);
      if (custom && !(str(t.label, 40) && t.label.trim())) err(Q + '.label', 'A custom target needs a label');
      const key = custom ? 'custom:' + t.label : t.stat; if (tseen.has(key)) err(Q, 'Target listed twice'); tseen.add(key);
      const pct = t.unit === '%', num = v => v == null || (typeof v === 'number' && isFinite(v));
      if (!['%', '', 'flat'].includes(t.unit || '')) err(Q + '.unit', 'Unit must be % or flat');
      for (const k of ['minimum', 'maximum', 'exact']) {
        if (!num(t[k])) err(`${Q}.${k}`, 'Must be a number or empty');
        else if (t[k] != null && (t[k] < 0 || (pct && t[k] > 1000) || (!pct && t[k] > 1e6))) err(`${Q}.${k}`, 'Value out of range');
      }
      const hasRange = t.minimum != null || t.maximum != null;
      if (t.exact != null && hasRange) err(Q, 'Use an exact target or a range, not both');
      if (t.exact == null && !hasRange && t.enabled !== false) err(Q, 'Enter an exact target or a range');
      if (t.minimum != null && t.maximum != null && t.minimum > t.maximum) err(Q, 'Minimum is above maximum');
      if (STATS[t.stat] && STATS[t.stat].u === '%' && !pct) warn(Q + '.unit', `${statLabel(t.stat)} is usually a percentage`);
      if (t.priority != null && !TARGET_PRIORITY.includes(t.priority)) err(Q + '.priority', 'Priority must be high, medium, situational or low');
      if (!optStr(t.note, 300)) err(Q + '.note', 'Note too long');
    });
    { const tl = arr(b.teamIds);
      tl.forEach((t, i) => { if (!teamIds.has(t)) err(`${P}.teamIds[${i}]`, `Team "${t}" isn't one of the recommended teams`); });
      if (tl.length > TEAM_SLOTS) err(`${P}.teamIds`, `At most ${TEAM_SLOTS} teams per build (${b.name || b.id || 'this build'} has ${tl.length})`);
      if (new Set(tl).size !== tl.length) err(`${P}.teamIds`, `The same team is listed twice for ${b.name || b.id || 'this build'}`); }
  });
  function checkEcho(e, Q, full) {
    const layout = arr(e.costLayout);
    if (full || layout.length) {
      if (!layout.length) err(Q + '.costLayout', 'Cost layout is missing');
      if (layout.length > SLOTS) err(Q + '.costLayout', `At most ${SLOTS} Echoes can be equipped`);
      if (layout.some(c => !COSTS.includes(c))) err(Q + '.costLayout', 'Echo costs are 1, 3 or 4');
      const sum = layout.reduce((a, c) => a + (+c || 0), 0); if (sum > COST_CAP) err(Q + '.costLayout', `Total cost ${sum} is over the ${COST_CAP} limit`);
      if (layout.length && layout.length < SLOTS) warn(Q + '.costLayout', `Only ${layout.length} of ${SLOTS} slots used`);
    }
    if (e.costLayoutAlt != null) { const a = arr(e.costLayoutAlt); if (a.length > SLOTS || a.some(c => !COSTS.includes(c)) || a.reduce((x, c) => x + c, 0) > COST_CAP) err(Q + '.costLayoutAlt', 'Alternative cost layout is not legal'); }
    let main = null;
    if (full || e.mainEchoId) {
      main = ref('echoes', e.mainEchoId, Q + '.mainEchoId', 'Echo');
      const slot = e.mainEchoSlot == null ? 0 : e.mainEchoSlot;
      if (!Number.isInteger(slot) || slot < 0 || slot >= Math.max(1, layout.length)) err(Q + '.mainEchoSlot', 'Main Echo slot is outside the cost layout');
      else if (main && main.cost != null && layout.length && layout[slot] !== main.cost) err(Q + '.mainEchoSlot', `${main.n} is a ${main.cost}-cost Echo but slot ${slot + 1} is ${layout[slot]}-cost`);
    }
    arr(e.altMainEchoIds).forEach((x, i) => ref('echoes', x, `${Q}.altMainEchoIds[${i}]`, 'Echo'));
    const sets = arr(e.sonataSets); let pcs = 0;
    if (full && !sets.length) err(Q + '.sonataSets', 'Choose a Sonata set');
    const sseen = new Set();
    sets.forEach((s, i) => {
      const R = `${Q}.sonataSets[${i}]`, x = ref('sonata', s && s.sonataId, R + '.sonataId', 'Sonata set');
      if (s && s.sonataId) { if (sseen.has(s.sonataId)) err(R, 'Set listed twice'); sseen.add(s.sonataId); }
      const p = s && s.pieces; pcs += +p || 0;
      if (!Number.isInteger(p) || p < 1 || p > 5) err(R + '.pieces', 'Pieces must be 1 to 5');
      else if (x && (x.pc || x.pieces)) { const pk = (x.pc || Object.keys(x.pieces)).map(String); if (!pk.includes(String(p))) err(R + '.pieces', `${x.n} has no ${p}-piece bonus (it has ${pk.join(' and ')}-piece bonuses)`); }
      if (!optStr(s && s.note, 300)) err(R + '.note', 'Note too long');
    });
    if (pcs > SLOTS) err(Q + '.sonataSets', `${pcs} set pieces need more than ${SLOTS} Echoes`);
    if (layout.length && pcs > layout.length) err(Q + '.sonataSets', `${pcs} set pieces but only ${layout.length} Echoes`);
    if (main && sets.length && main.sets && !sets.some(s => main.sets.includes(s.sonataId))) warn(Q + '.mainEchoId', `${main.n} can't roll ${sets.map(s => (I.sonata.get(s.sonataId) || {}).n || s.sonataId).join(' or ')}`);
    if (!optStr(e.notes, 600) || !optStr(e.label, 40)) err(Q, 'Label or notes too long');
  }

  /* teams: four editorial slots; each team is exactly three different Resonators, the guide's own Resonator first */
  const teams = arr(g.recommendedTeams), tids = new Set();
  /* Task 04: three teams per build, not per guide. Builds list their teams in teamIds; a build without teamIds shows every team,
     so a guide with more than three teams needs teamIds on every build. Nothing is ever cut off: too many is an error. */
  const shown = teams.filter(t => t && t.reviewed).length, BLD = builds.map((b, bi) => ({ b, bi })).filter(x => isObj(x.b)), many = BLD.length > 1;
  if (teams.length > TEAM_SLOTS) BLD.filter(x => !arr(x.b.teamIds).length).forEach(x => err(`builds[${x.bi}].teamIds`, `This guide has ${teams.length} teams, so ${x.b.name || x.b.id || 'each build'} must list its own teams in teamIds (at most ${TEAM_SLOTS} per build)`));
  if (perBuild(g) && BLD.length && BLD.every(x => arr(x.b.teamIds).length)) teams.forEach((t, i) => { if (t && t.id && !BLD.some(x => arr(x.b.teamIds).includes(t.id))) warn(`recommendedTeams[${i}]`, `Team "${t.id}" isn't assigned to any build, so it is never shown`); });
  BLD.forEach(({ b, bi }) => { const T = teamsFor(g, b.id).slice(0, TEAM_SLOTS), sh = T.filter(t => t.reviewed).length, pre = many ? (b.name || b.id) + ': ' : '', P = arr(b.teamIds).length ? `builds[${bi}].teamIds` : 'recommendedTeams';
    if (sh < TEAM_SLOTS) warn(P, `${pre}${sh} of ${TEAM_SLOTS} team slots are reviewed; only reviewed teams are shown`); });
  /* owner rule (3 Dec 2026): every guide fills all three team slots so the card is never half empty.
     Slots 1 and 2 are Premium teams, slot 3 is a free-to-play Budget team. Hard error on publish, warning on drafts. */
  /* the same rule, applied to each build's own three teams (Task 04) */
  { const R = opt.publish ? err : warn, lab = t => (t && Array.isArray(t.labels)) ? t.labels : [];
    BLD.forEach(({ b }) => { const T = teamsFor(g, b.id).slice(0, TEAM_SLOTS), sh = T.filter(t => t.reviewed).length, pre = many ? (b.name || b.id) + ': ' : '', at = t => `recommendedTeams[${teams.indexOf(t)}].labels`;
      if (T.length !== TEAM_SLOTS || sh !== TEAM_SLOTS) R(arr(b.teamIds).length ? `builds[${builds.indexOf(b)}].teamIds` : 'recommendedTeams', `${pre}Team rule: all ${TEAM_SLOTS} teams are needed (${sh} reviewed): two Premium teams, then a Budget team`);
      [0, 1].forEach(i => { if (T[i] && !lab(T[i]).includes('Premium')) R(at(T[i]), `${pre}Team rule: team ${i + 1} must be labelled Premium`); });
      if (T[2] && !lab(T[2]).includes('Budget')) R(at(T[2]), `${pre}Team rule: team 3 must be the free-to-play team, labelled Budget`);
      T.forEach((t, i) => { if (i < 2 && lab(t).includes('Budget')) R(at(t), `${pre}Team rule: the Budget team goes in slot 3`); }); }); }
  teams.forEach((t, i) => {
    const P = `recommendedTeams[${i}]`;
    if (t == null) return;
    if (!isObj(t)) return err(P, 'Not a team');
    if (!LOCAL.test(t.id || '')) err(P + '.id', 'Team ID must be short lower-case text'); else if (tids.has(t.id)) err(P + '.id', `Duplicate team ID "${t.id}"`); else tids.add(t.id);
    const mates0 = arr(t.teammates), empty = !t.reviewed && !(t.title || '').trim() && mates0.every(m => !m || !m.resonatorId);
    if (empty) { if (t.featuredResonatorId !== g.resonatorId) err(P + '.featuredResonatorId', 'The featured Resonator must be this guide\'s Resonator'); return; }   /* an empty draft slot */
    const soft = t.reviewed ? err : warn;   /* unfinished draft teams: warnings; reviewed teams: errors */
    if (!str(t.title, 50) || !t.title.trim()) soft(P + '.title', 'Team name is needed');
    if (t.featuredResonatorId !== g.resonatorId) err(P + '.featuredResonatorId', 'The featured Resonator must be this guide\'s Resonator');
    const mates = arr(t.teammates);
    if (mates.length !== 2) err(P + '.teammates', `A team is three Resonators: the featured one plus exactly two teammates (got ${mates.length})`);
    const ids = [t.featuredResonatorId].concat(mates.map(m => m && m.resonatorId)), chosen = ids.filter(Boolean);
    if (new Set(chosen).size !== chosen.length) err(P + '.teammates', 'A team can\'t have the same Resonator twice');
    mates.forEach((m, j) => { if (!(m && m.resonatorId)) soft(`${P}.teammates[${j}].resonatorId`, 'Choose a teammate'); else ref('resonators', m.resonatorId, `${P}.teammates[${j}].resonatorId`, 'Resonator'); if (!optStr(m && m.role, 30)) err(`${P}.teammates[${j}].role`, 'Role too long'); });
    if (t.featuredRole != null && !str(t.featuredRole, 30)) err(P + '.featuredRole', 'Role too long');
    arr(t.labels).forEach((l, j) => { if (!str(l, 24)) err(`${P}.labels[${j}]`, 'Label must be short'); else if (!TEAM_TAGS.includes(l)) warn(`${P}.labels[${j}]`, `Custom label "${l}"`); });
    arr(t.substitutes).forEach((s, j) => {
      const Q = `${P}.substitutes[${j}]`;
      if (!isObj(s)) return err(Q, 'Not a substitute');
      if (!ids.includes(s.forResonatorId) || s.forResonatorId === g.resonatorId) err(Q + '.forResonatorId', 'Substitute must replace one of the two teammates');
      arr(s.resonatorIds).forEach((r, k) => { ref('resonators', r, `${Q}.resonatorIds[${k}]`, 'Resonator'); if (ids.includes(r)) err(`${Q}.resonatorIds[${k}]`, 'Already in this team'); });
    });
    for (const k of ['purpose', 'description', 'rotationNotes']) if (!optStr(t[k], k === 'purpose' ? 60 : 900)) err(`${P}.${k}`, 'Too long');
    for (const k of ['strengths', 'limitations']) arr(t[k]).forEach((x, j) => { if (!str(x, 160)) err(`${P}.${k}[${j}]`, 'Must be short text'); });
    if (t.reviewed && !(t.description || '').trim()) err(P + '.description', 'A reviewed team needs a description');
  });

  /* forte priorities */
  const fp = g.fortePriority;
  if (!isObj(fp)) err('fortePriority', 'Forte priorities are missing');
  else {
    for (const k of Object.keys(fp)) if (!FORTE.some(f => f.k === k)) err('fortePriority.' + k, `"${k}" isn't a levelable Forte branch (Outro Skill isn't levelled)`);
    for (const f of FORTE) {
      const x = fp[f.k], P = 'fortePriority.' + f.k;
      if (!isObj(x)) { err(P, `${f.l} is missing`); continue; }
      if (!PRIORITY.includes(x.priority)) err(P + '.priority', 'Priority must be primary (gold star), secondary (thumbs up) or normal');
      if (x.targetLevel != null && !(Number.isInteger(x.targetLevel) && x.targetLevel >= 1 && x.targetLevel <= 10)) err(P + '.targetLevel', 'Target level must be 1 to 10 or empty');
      if (!optStr(x.note, 200)) err(P + '.note', 'Note too long');
    }
    if (!FORTE.some(f => fp[f.k] && fp[f.k].priority === 'primary')) warn('fortePriority', 'No branch is marked as the main priority');
  }
  if (!optStr(g.forteSummary, 200) || !optStr(g.forteNote, 400)) err('forteSummary', 'Too long');

  /* materials: quantities come from the database; a guide may only override with a reason and a source */
  const M = g.materials;
  if (M != null) {
    if (!isObj(M)) err('materials', 'Must be an object');
    else {
      if (M.goal != null) { const q = M.goal;
        if (!(isObj(q) && Number.isInteger(q.level) && q.level >= 1 && q.level <= 90 && Number.isInteger(q.forte) && q.forte >= 1 && q.forte <= 10)) err('materials.goal', 'Goal is a level (1–90) and a Forte level (1–10)');
        else { if (q.nodes != null && !NODE_GOALS.includes(q.nodes)) err('materials.goal.nodes', 'Stat nodes goal must be all, tier1 or none');
          for (const [k, v] of Object.entries(q.branches || {})) { if (!FORTE.some(f => f.k === k)) err('materials.goal.branches.' + k, 'Unknown Forte branch'); else if (!(Number.isInteger(v) && v >= 1 && v <= 10)) err('materials.goal.branches.' + k, 'Branch level must be 1–10'); } } }
      for (const k of MAT_GROUPS) {
        const s = M[k]; if (s == null) continue;
        if (!isObj(s)) { err('materials.' + k, 'Must be an object'); continue; }
        if (s.source != null && s.source !== 'verified-game-data') err(`materials.${k}.source`, 'Source must be verified-game-data');
        if (arr(s.items).length) err(`materials.${k}.items`, 'Quantities come from the WuWa database, not the guide. Use an override with a reason and source.');
      }
      arr(M.overrides).forEach((o, i) => {
        const P = `materials.overrides[${i}]`;
        if (!isObj(o)) return err(P, 'Not an override');
        if (!MAT_GROUPS.includes(o.group)) err(P + '.group', 'Group must be ascension, forte or inherentSkills');
        ref('materials', o.id, P + '.id', 'Material');
        if (!(Number.isInteger(o.q) && o.q >= 0 && o.q < 1e8)) err(P + '.q', 'Quantity must be a whole number');
        if (!(str(o.reason, 300) && o.reason.trim())) err(P + '.reason', 'An override needs a reason');
        if (!(str(o.source, 300) && o.source.trim())) err(P + '.source', 'An override needs a source');
      });
      for (const [id, note] of Object.entries(M.farming || {})) { ref('materials', id, 'materials.farming.' + id, 'Material'); if (!str(note, 200)) err('materials.farming.' + id, 'Note too long'); }
      arr(M.notes).forEach((n, i) => { if (!str(n, 300)) err(`materials.notes[${i}]`, 'Note too long'); });
    }
  }
  arr(g.sources).forEach((x, i) => { const P = `sources[${i}]`; if (!isObj(x) || !(str(x.n, 160) && x.n.trim())) return err(P + '.n', 'A source needs a name'); if (x.kind != null && !SOURCE_KINDS.includes(x.kind)) err(P + '.kind', 'Kind must be one of ' + SOURCE_KINDS.join(', ')); if (x.url != null && !(str(x.url, 400) && /^https:\/\//.test(x.url))) err(P + '.url', 'Link must start with https://'); if (x.checked != null && !/^\d{4}-\d{2}-\d{2}$/.test(x.checked)) err(P + '.checked', 'Checked must be a date (YYYY-MM-DD)'); if (!optStr(x.usedFor, 200) || !optStr(x.note, 300)) err(P, 'Too long'); });
  if (!optStr(g.author, 60) || !optStr(g.role, 40) || !optStr(g.rotationNote, 1200) || !optStr(g.outroNote, 400)) err('author', 'Author, role, rotation note or Outro note too long');
  arr(g.editorialNotes).forEach((n, i) => { if (!isObj(n) || !str(n.text, 600) || !optStr(n.section, 40)) err(`editorialNotes[${i}]`, 'Note needs text (and an optional section)'); });
  if (g.chain != null) {
    const c = g.chain;
    if (!isObj(c)) err('chain', 'Must be an object');
    else { if (c.analysis != null && !isObj(c.analysis)) err('chain.analysis', 'Must be an object with keys "1" to "6", one per Resonance Chain node');
      else for (const k of Object.keys(c.analysis || {})) { const v = c.analysis[k];
        if (!/^[1-6]$/.test(k)) err('chain.analysis.' + k, k === '0' ? 'There is no node 0. Analysis keys are "1" to "6", one per Resonance Chain node. Thoughts about staying at S0 go in chain.stopWhy' : 'Analysis keys are "1" to "6", one per Resonance Chain node. "' + k + '" is not one of them');
        else if (typeof v !== 'string') err('chain.analysis.' + k, 'Must be text (it is ' + (Array.isArray(v) ? 'a list' : v === null ? 'empty' : typeof v) + ')');
        else if (!str(v, 400)) err('chain.analysis.' + k, v.length > 400 ? 'Too long: ' + v.length + ' characters, the limit is 400' : 'Analysis is for nodes 1–6, as short text'); }
      if (c.stop != null && !(arr(c.stop).length && arr(c.stop).every(n => Number.isInteger(n) && n >= 0 && n <= 6))) err('chain.stop', 'Stopping points are 0–6');
      if (c.sel != null && !arr(c.sel).every(n => Number.isInteger(n) && n >= 1 && n <= 6)) err('chain.sel', 'Chosen nodes are 1–6'); }
  }
  /* canonical facts never live in a guide */
  for (const k of ['skills', 'ascension', 'forte', 'mats', 'el', 'wt', 'r', 'passive', 'pieces']) if (k in g) err(k, `"${k}" is game data. Guides refer to the database instead of copying it.`);
  if (opt.publish) {
    if (g.status !== 'reviewed') err('status', 'Only a reviewed guide can be published');
    if (!g.lastReviewed) err('lastReviewed', 'Set the review date before publishing');
    if (!shown) err('recommendedTeams', 'Publish needs at least one reviewed team');
  }
  /* duplicate local IDs across the file */
  return { ok: !E.length, errors: E, warnings: W };
}

/* ---------- blank records for the editor ---------- */
function blankForte() { const o = {}; for (const f of FORTE) o[f.k] = { priority: 'normal', targetLevel: null, note: '' }; return o; }
function blankTeam(me, n) { return { id: 'team-0' + n, title: '', labels: [], purpose: '', featuredResonatorId: me, featuredRole: '', teammates: [{ resonatorId: '', role: '' }, { resonatorId: '', role: '' }], description: '', rotationNotes: '', substitutes: [], strengths: [], limitations: [], reviewed: false }; }
function blankBuild(n) { return { id: 'build-0' + n, name: 'Build ' + n, role: '', tags: [], default: n === 1, for: '', weapons: [], weaponNote: '', echoBuilds: [{ id: 'echo-01', label: 'Recommended', mainEchoId: '', mainEchoSlot: 0, altMainEchoIds: [], sonataSets: [], costLayout: [4, 3, 3, 1, 1], notes: '', alternatives: [] }], echoMainStats: { cost4: { recommended: [], alternatives: [], ordered: false, note: '' }, cost3: { recommended: [], alternatives: [], ordered: false, note: '' }, cost1: { recommended: [], alternatives: [], ordered: false, note: '' } }, substatPriorities: [], statTargets: [], teamIds: [] }; }
function blank(res, ver) { return { schemaVersion: SCHEMA, game: GAME, resonatorId: res, slug: res, gameVersion: ver || '', teamsPerBuild: true, status: 'draft', lastReviewed: null, author: 'PawPixl', summary: '', overview: '', pros: [], cons: [], tags: [], builds: [blankBuild(1)], recommendedTeams: [1, 2, 3].map(n => blankTeam(res, n)), fortePriority: blankForte(), forteSummary: '', forteNote: '', outroNote: '', chain: { analysis: {}, stop: [0], stopWhy: '' }, materials: { goal: { level: 90, forte: 10 }, ascension: { source: 'verified-game-data' }, forte: { source: 'verified-game-data' }, inherentSkills: { source: 'verified-game-data', complete: false }, overrides: [], farming: {}, notes: [] }, editorialNotes: [], sources: [] }; }

/* ---------- materials from the database ----------
   facts.mats = {ascension:[{id,q}], forte:[{id,q}], inherent:null}. Overrides replace one item's quantity, never silently. */
const BRANCH_TYPE = { basic_attack: 'Basic Attack', resonance_skill: 'Resonance Skill', forte_circuit: 'Forte Circuit', resonance_liberation: 'Resonance Liberation', intro_skill: 'Intro Skill' };
function goalOf(g) { const q = Object.assign({ level: 90, forte: 10, nodes: 'all' }, ((g && g.materials) || {}).goal || {}); q.branches = q.branches || {}; return q; }
function sumItems(lists) { const t = {}; for (const L of lists) for (const it of L || []) t[it.id] = (t[it.id] || 0) + it.q; return Object.entries(t).map(([id, q]) => ({ id, q })).sort((a, b) => b.q - a.q); }
/* materials for a leveling goal, from the game's per-step costs (facts.levels). Without per-step data only the full
   goal (90 / Forte 10 / all nodes) can be shown, from the totals. Overrides replace one quantity and are marked. */
function materials(g, facts, I, goal) {
  const q = Object.assign({ level: 90, forte: 10, nodes: 'all', branches: {} }, goal || goalOf(g)), out = {}, M = (g && g.materials) || {}, ov = arr(M.overrides), Lv = facts && facts.levels, full = q.level >= 90 && q.forte >= 10 && !Object.keys(q.branches).length && (q.nodes || 'all') === 'all';
  const base = { ascension: null, forte: null, inherentSkills: null };
  if (Lv) {
    base.ascension = sumItems(arr(Lv.ascension).filter(s => s.fromCap < q.level).map(s => s.items));
    const sk = [];
    for (const f of FORTE) { const top = q.branches[f.k] || q.forte; for (const st of arr((Lv.skills || {})[BRANCH_TYPE[f.k]])) if (st.level <= top) sk.push(st.items); }
    for (const n of arr(Lv.statNodes)) if (q.nodes === 'all' || (q.nodes === 'tier1' && n.tier === 1)) sk.push(n.items);
    base.forte = sumItems(sk);
    base.inherentSkills = Lv.inherent ? sumItems(Lv.inherent.map(x => x.items)) : null;
  } else if (facts && facts.mats && full) { base.ascension = facts.mats.ascension; base.forte = facts.mats.forte; base.inherentSkills = facts.mats.inherent || null; }
  for (const grp of MAT_GROUPS) {
    const items = (base[grp] || []).map(x => Object.assign({}, x)), missing = base[grp] == null;
    for (const o of ov.filter(o => o.group === grp)) { const it = items.find(x => x.id === o.id); if (it) { it.q = o.q; it.override = o; } else items.push({ id: o.id, q: o.q, override: o }); }
    out[grp] = { items: items.map(x => Object.assign(x, { m: I && I.materials.get(x.id) || null, farm: (M.farming || {})[x.id] || '' })), complete: !missing || ov.some(o => o.group === grp), missing: missing && !ov.some(o => o.group === grp) };
  }
  /* character EXP for the level goal: game per-level EXP, shown as EXP and as the Premium Resonance Potions it equals */
  if (Lv && Lv.exp) { const total = Lv.exp.filter(x => x.level <= q.level).reduce((a, x) => a + x.exp, 0); const pot = I && [...I.materials.values()].filter(m => m.group === 'exp' && m.exp).sort((a, b) => b.exp - a.exp)[0];
    out.exp = { total, item: pot || null, potions: pot ? Math.ceil(total / pot.exp) : null }; } else out.exp = null;
  out.goal = q; out.supported = !!Lv || full; out.inherentVerified = !!(Lv && Lv.inherent) || ov.some(o => o.group === 'inherentSkills'); out.inherentWeb = !!(facts && facts.inherentSrc && facts.inherentSrc.kind === 'web-crosscheck');
  return out;
}
/* one flat list for the card: ascension + Forte (+ verified Inherent), merged by material, ordered like the Genshin card */
function matList(g, facts, I, goal) {
  const M = materials(g, facts, I, goal), t = {}, ORD = { boss: 1, weekly: 2, collectible: 3, enemy: 4, forte: 5, currency: 9 };
  for (const grp of MAT_GROUPS) for (const it of M[grp].items) { const x = t[it.id] = t[it.id] || { id: it.id, q: 0, m: it.m, asc: 0, forte: 0, inh: 0, ov: false }; x.q += it.q; x[grp === 'ascension' ? 'asc' : grp === 'forte' ? 'forte' : 'inh'] += it.q; if (it.override) x.ov = true; }
  return { list: Object.values(t).sort((a, b) => ((ORD[(a.m || {}).group] || 8) - (ORD[(b.m || {}).group] || 8)) || (((a.m || {}).q || 0) - ((b.m || {}).q || 0))), M };
}
/* the 16 card positions, by meaning, the same for every Resonator (two rows of eight, like the Genshin card):
   row 1: ascension enemy drops by tier (4), boss, then the three weapon / Echo upgrade items (Premium Energy Core,
   Premium Sealed Tube, Premium Tuner: shown without quantities, which depend on the player's gear); row 2: Forte materials by tier (4), regional
   collectible, weekly boss, Shell Credits, character EXP. Nothing is moved to fill a gap; a missing kind stays empty,
   and data that isn't imported yet is marked as missing rather than guessed. */
const CHAR_COIN_PER_EXP = 0.35;   /* not in the game files: from guide totals, 853,300 credits for 2,438,000 EXP */
const SLOT_KEYS = [['asc1', 'Asc. 1'], ['asc2', 'Asc. 2'], ['asc3', 'Asc. 3'], ['asc4', 'Asc. 4'], ['boss', 'Boss'], ['build1', 'Energy Core'], ['build2', 'Sealed Tube'], ['build3', 'Tuner'],
  ['forte1', 'Forte 1'], ['forte2', 'Forte 2'], ['forte3', 'Forte 3'], ['forte4', 'Forte 4'], ['region', 'Region'], ['weekly', 'Weekly'], ['credits', 'Credits'], ['exp', 'EXP']];
function slots(g, facts, I, goal) {
  const R = matList(g, facts, I, goal), by = k => R.list.filter(x => ((x.m || {}).group || 'other') === k).sort((a, b) => ((a.m || {}).q || 0) - ((b.m || {}).q || 0));
  const S = {}, extra = [], put = (k, x) => { if (x) S[k] = x; }, take = (L, n) => { const a = L.slice(0, n); L.slice(n).forEach(x => extra.push(x)); return a; };
  take(by('enemy'), 4).forEach((x, i) => put('asc' + (i + 1), x));
  take(by('forte'), 4).forEach((x, i) => put('forte' + (i + 1), x));
  put('boss', take(by('boss'), 1)[0]); put('region', take(by('collectible'), 1)[0]); put('weekly', take(by('weekly'), 1)[0]); put('credits', take(by('currency'), 1)[0]);
  by('other').forEach(x => extra.push(x));
  const BI = ['premium-energy-core', 'premium-sealed-tube', 'premium-tuner'], all = I.materials.values ? [...I.materials.values()] : [];
  /* how many: from the game's level tables, for this build (main weapon's rarity, number of Echoes in the cost layout, 5★
     Echoes to +25 with every sub-stat tuned). Energy Cores and Sealed Tubes are estimates (≈): the game also gives EXP back
     from fodder Echoes and weapons. Tuners are exact. */
  const U = I.upgrade, b = (g.builds || []).find(x => x.default) || (g.builds || [])[0] || {}, w0 = ((b.weapons || [])[0] || {}).weaponId, wr = w0 && I.weapons.get(w0) ? String(I.weapons.get(w0).r) : null, nE = (((b.echoBuilds || [])[0] || {}).costLayout || []).length;
  const need = { 'premium-energy-core': U && wr && U.weaponExpToMax[wr] ? { q: Math.ceil(U.weaponExpToMax[wr] / U.weaponExpItems['premium-energy-core']), derived: true, basis: wr + '★ weapon, level 1 to 90' } : null,
    'premium-sealed-tube': U && nE && U.echoExpToMax['5'] ? { q: Math.ceil(nE * U.echoExpToMax['5'].exp / U.echoExpItems['premium-sealed-tube']), derived: true, basis: nE + ' Echoes (5★), level 0 to 25' } : null,
    'premium-tuner': U && nE && U.echoTuning['5'] ? { q: nE * U.echoTuning['5'].slots * U.echoTuning['5'].perSlot, derived: false, basis: nE + ' Echoes × ' + U.echoTuning['5'].slots + ' sub-stats × ' + U.echoTuning['5'].perSlot } : null };
  /* Shell Credits for the whole build: the character's ascension and Forte (game data, already in the list), plus
     leveling the character with potions, leveling and ascending the main weapon, and leveling and tuning the Echoes.
     Rates: weapon 400 and Echo 100 credits per 1,000 EXP and 2,000 per Echo tune (game config); weapon ascension from
     the weapon's own table; character leveling 0.35 per EXP, which is not in the game files and comes from guide totals
     (853,300 for level 1 to 90), so the total is marked as an estimate. */
  if (S.credits && U) { const w = w0 && I.weapons.get(w0), ex = (R.M.exp && R.M.exp.total) || 0;
    const parts = [['Character ascension and Forte', S.credits.q, 'game data'],
      ['Character leveling', Math.round(ex * CHAR_COIN_PER_EXP), 'guide totals, 0.35 per EXP'],
      ['Weapon leveling', w ? Math.round((U.weaponExpToMaxByLevelId || {})[String(w.levelId)] * (U.weaponLevelCoinPer1000Exp || 0) / 1000) || 0 : 0, 'game data'],
      ['Weapon ascension', w && w.ascCredits ? w.ascCredits : 0, 'game data'],
      ['Echo leveling', nE && U.echoExpToMax['5'] ? Math.round(nE * U.echoExpToMax['5'].exp * (U.echoLevelCoinPer1000Exp || 0) / 1000) : 0, 'game data'],
      ['Echo tuning', nE && U.echoTuning['5'] ? nE * U.echoTuning['5'].slots * ((U.echoTuneCoin || {})['5'] || 0) : 0, 'game data']];
    S.credits = Object.assign({}, S.credits, { q: parts.reduce((a, p) => a + p[1], 0), derived: true, parts: parts.map(([label, q, source]) => ({ label, q, source })) }); }
  BI.forEach((id, i) => { const m = I.materials.get(id) || all.find(x => x.id === id); const n = need[id]; if (m && m.buildItem) S['build' + (i + 1)] = Object.assign({ id, q: n ? n.q : null, m, buildItem: true }, n ? { derived: n.derived, basis: n.basis } : {}); });
  const E = R.M.exp; if (E && E.item) S.exp = { id: E.item.id, q: E.potions, m: E.item, exp: E.total, derived: true };
  return { slots: SLOT_KEYS.map(([k, label]) => ({ key: k, label, item: S[k] || null, state: S[k] ? 'filled' : ((k === 'exp' && !E) || /^build/.test(k)) ? 'missing' : 'empty', group: /^build/.test(k) ? 'build' : 'character' })), overflow: extra, M: R.M };
}
/* older files: a 4-slot team list whose extra slots are empty becomes 3 slots; a filled 4th team is left for the checks to refuse */
function normalize(g) { if (g && Array.isArray(g.recommendedTeams) && g.recommendedTeams.length > TEAM_SLOTS && !arr(g.builds).some(b => b && arr(b.teamIds).length)) {   /* never touches a guide whose builds list their own teams (Task 04) */ const L = g.recommendedTeams.slice(); while (L.length > TEAM_SLOTS) { const i = L.findIndex((t, j) => j >= 0 && (!t || (!t.reviewed && !(t.title || '').trim() && arr(t.teammates).every(m => !m || !m.resonatorId)))); if (i < 0) break; L.splice(i, 1); } g.recommendedTeams = L; } return g; }

/* ---------- migration: v2 draft guide (Phase 2 A) -> schema 1.0 ---------- */
const LABEL2STAT = { 'hp': 'hp', 'hp%': 'hp_percent', 'atk': 'atk', 'atk%': 'attack_percent', 'def': 'def', 'def%': 'def_percent', 'crit rate': 'crit_rate', 'crit dmg': 'crit_damage', 'energy regen': 'energy_regen', 'healing bonus': 'healing_bonus' };
for (const e of ELEMENTS) LABEL2STAT[e + ' dmg'] = LABEL2STAT[e + ' dmg bonus'] = e + '_damage_bonus';
const s2 = l => LABEL2STAT[String(l).toLowerCase().trim()] || null;
function fromV2(v, db) {
  if (!v || v.v !== 2 || v.game !== GAME) throw new Error('Not a v2 WuWa guide');
  const g = blank(v.id, v.ver); const unknown = [];
  Object.assign(g, { status: v.status === 'reviewed' ? 'reviewed' : 'draft', lastReviewed: v.reviewed || null, author: v.author || 'PawPixl', summary: v.summary || '', overview: v.overview || '', pros: v.pros || [], cons: v.cons || [], tags: v.labels || [], role: v.role || '', rotationNote: v.rotationNote || '', sources: v.sources || [] });
  const stat = l => { const k = s2(l); if (!k) unknown.push(l); return k; };
  const byId = {}; for (const c of v.configs || []) byId[c.id] = c;
  g.builds = (v.configs || []).map((c, i) => {
    const e = c.echoes || {}, wsrc = typeof c.weapons === 'string' ? (byId[c.weapons] || {}).weapons || [] : c.weapons || [];
    const ms = {}; for (const cost of ['4', '3', '1']) { const L = (e.mains || {})[cost] || []; ms['cost' + cost] = { recommended: L.slice(0, 1).map(stat).filter(Boolean), alternatives: L.slice(1).map(stat).filter(Boolean), ordered: true, note: '' }; }
    const main = db ? (index(db).echoes.get(e.main) || {}) : {}, lay = e.cost || [];
    let slot = lay.indexOf(main.cost); if (slot < 0) slot = 0;
    return { id: c.id, name: c.label, role: v.role || '', tags: [], default: !!c.default, for: c.for || '',
      weapons: wsrc.map(w => ({ weaponId: w.id, tag: w.tag || '', note: w.why || '', refine: w.refine || '' })), weaponNote: (typeof c.weapons === 'string' ? (byId[c.weapons] || {}).weaponNote : c.weaponNote) || '',
      echoBuilds: [{ id: 'echo-01', label: 'Recommended', mainEchoId: e.main || '', mainEchoSlot: slot, mainEchoNote: e.mainWhy || '', altMainEchoIds: e.altMain || [], sonataSets: (e.sonata || []).map(s => ({ sonataId: s.set, pieces: s.pc, note: s.why || '' })), costLayout: lay, costLayoutAlt: e.costAlt || null, notes: e.note || '', alternatives: [] }],
      echoMainStats: ms, substatPriorities: (e.subs || []).map(stat).filter(Boolean),
      statTargets: (e.targets || []).map(t => { const m = /^([\d.]+)\s*(%?)$/.exec(String(t.value).trim()); return { stat: stat(t.stat) || 'custom', label: s2(t.stat) ? '' : t.stat, enabled: true, minimum: null, maximum: null, exact: m ? +m[1] : null, unit: m && m[2] ? '%' : 'flat', priority: 'high', note: t.why || '' }; }),
      teamIds: c.team ? [c.team] : [] };
  });
  const tk = Object.keys(v.teams || {});
  g.recommendedTeams = [0, 1, 2].map(i => {
    const k = tk[i]; if (!k) return blankTeam(v.id, i + 1);
    const t = v.teams[k], mates = (t.members || []).filter(m => m !== v.id);
    return { id: k, title: t.name || '', labels: [], purpose: '', featuredResonatorId: v.id, featuredRole: (t.roles || {})[v.id] || '', teammates: mates.map(m => ({ resonatorId: m, role: (t.roles || {})[m] || '' })),
      description: [t.introOutro, t.concerto, t.energy, t.note].filter(Boolean).join(' '), rotationNotes: (t.rotation || []).join('\n'),
      substitutes: Object.entries(t.subs || {}).map(([f, L]) => ({ forResonatorId: f, resonatorIds: L.map(n => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-')), note: '' })),
      strengths: t.strengths || [], limitations: t.weaknesses || [], buffs: t.buffs || [], reviewed: !!v.reviewed };
  });
  g.builds.forEach(b => { b.teamIds = b.teamIds.filter(t => g.recommendedTeams.some(x => x.id === t)); });
  const F = v.forte || {}, order = (F.order || []).map(x => x[0]);
  const keyOf = n => (FORTE.find(f => f.l.toLowerCase() === String(n).toLowerCase()) || {}).k;
  const ranked = order.map(keyOf).filter(Boolean);
  FORTE.forEach(f => { g.fortePriority[f.k] = { priority: ranked[0] === f.k ? 'primary' : ranked.slice(1, 3).includes(f.k) ? 'secondary' : 'normal', targetLevel: null, note: ((F.order || []).find(x => keyOf(x[0]) === f.k) || [])[1] || '' }; });
  g.forteSummary = order.join(' > '); g.forteNote = F.note || '';
  g.chain = { analysis: (v.chain || {}).analysis || {}, stop: (v.chain || {}).stop || [0], sel: (v.chain || {}).sel || [], stopWhy: (v.chain || {}).stopWhy || '' };
  return { guide: g, unknown };
}

/* ---------- import: parse, validate, diff against the current draft ---------- */
function diff(a, b, p, out) {
  out = out || []; p = p || '';
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  if (isObj(a) && isObj(b)) { for (const k of new Set(Object.keys(a).concat(Object.keys(b)))) diff(a[k], b[k], p ? p + '.' + k : k, out); return out; }
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every(isObj)) { a.forEach((x, i) => diff(x, b[i], `${p}[${i}]`, out)); return out; }
  out.push({ path: p, kind: a === undefined ? 'added' : b === undefined ? 'removed' : 'changed', from: a, to: b });
  return out;
}
function importText(text, db, current) {
  let g; try { g = JSON.parse(text); } catch (e) { return { ok: false, errors: [{ path: '', msg: 'Not valid JSON: ' + e.message }], warnings: [] }; }
  if (g && g.v === 2 && g.game === GAME) { try { g = fromV2(g, db).guide; } catch (e) { return { ok: false, errors: [{ path: '', msg: e.message }], warnings: [] }; } }
  g = normalize(g); const r = validate(g, db);
  /* imports always land as drafts; nothing is published */
  if (r.ok) { g = Object.assign({}, g, { status: 'draft' }); r.guide = g; r.changes = current ? diff(current, g) : null; }
  return r;
}
/* ---------- batch import (one JSON file per Resonator) ----------
   planBatch reads every file, checks it, compares it with the drafts already in the Studio and says what would happen.
   Nothing is written here: the Studio applies the plan, keeps a copy of everything it replaces, and can undo the batch.
   Imported guides always land as drafts; nothing is reviewed or published by an import. */
function cmpVer(a, b) { const A = String(a || '0').split('.').map(Number), B = String(b || '0').split('.').map(Number); for (let i = 0; i < 2; i++) { if ((A[i] || 0) !== (B[i] || 0)) return (A[i] || 0) - (B[i] || 0); } return 0; }
function missingReport(g, facts) {
  const M = [], b0 = arr(g.builds);
  if (!(g.summary || '').trim()) M.push('No summary');
  if (!arr(g.pros).length || !arr(g.cons).length) M.push('Pros or cons missing');
  b0.forEach(b => { const n = b.name || b.id;
    if (!arr(b.weapons).length) M.push(n + ': no weapons');
    if (!arr(b.statTargets).length) M.push(n + ': no stat targets');
    if (!arr(b.substatPriorities).length) M.push(n + ': no sub-stat priorities');
    for (const c of ['cost4', 'cost3', 'cost1']) if (!arr(((b.echoMainStats || {})[c] || {}).recommended).length) M.push(n + ': no ' + c.slice(4) + '-cost main stat'); });
  b0.forEach(b => { const rev = teamsFor(g, b && b.id).filter(t => t.reviewed).length; if (rev < TEAM_SLOTS) M.push((b0.length > 1 ? (b.name || b.id) + ': ' : '') + rev + ' of ' + TEAM_SLOTS + ' teams reviewed'); });
  if (!FORTE.some(f => ((g.fortePriority || {})[f.k] || {}).priority === 'primary')) M.push('No main Forte priority');
  if (!arr((g.chain || {}).stop).some(n => n > 0) && !((g.chain || {}).stopWhy || '').trim()) M.push('No Resonance Chain advice');
  if (!arr(g.sources).length) M.push('No sources listed');
  if (!g.lastReviewed) M.push('No review date');
  const inh = ((g.materials || {}).inherentSkills || {}); if (!inh.complete && !arr((g.materials || {}).overrides).some(o => o.group === 'inherentSkills')) M.push('Inherent Skill costs not verified (placeholder data in game files)');
  if (facts && !facts.levels) M.push('No per-level data in the database: only the full goal can be shown');
  return M;
}
function planBatch(files, db, existing, opt) {
  opt = opt || {}; const I = db && db.resonators instanceof Map ? db : index(db), items = [], seen = {};
  for (const f of files) {
    const it = { file: f.name, slug: null, resonatorId: null, action: 'error', errors: [], warnings: [], changes: null, missing: [], guide: null };
    const r = importText(f.text, I, null); it.errors = r.errors; it.warnings = r.warnings;
    if (r.ok) { const g = r.guide; it.slug = g.slug; it.resonatorId = g.resonatorId; it.guide = g; it.missing = missingReport(g, opt.factsOf && opt.factsOf(g.resonatorId));
      if (opt.dbVersion && cmpVer(g.gameVersion, opt.dbVersion) > 0) { it.action = 'error'; it.errors = [{ path: 'gameVersion', msg: `Written for ${g.gameVersion}, but the WuWa database is ${opt.dbVersion}. Update the database first.` }]; }
      else if (seen[g.slug]) { it.action = 'duplicate'; it.errors = [{ path: 'slug', msg: `Same guide as ${seen[g.slug]} in this batch. Only one file per guide.` }]; }
      else { seen[g.slug] = f.name; const cur = existing && existing[g.slug];
        if (!cur) it.action = 'new';
        else { const ch = diff(cur, g).filter(c => c.path !== 'status'); it.changes = ch;   /* the status change to draft is what every import does, not a content change */
          if (cmpVer(g.gameVersion, cur.gameVersion) < 0) { it.action = 'older'; it.warnings = it.warnings.concat([{ path: 'gameVersion', msg: `Older than the draft in the Studio (${g.gameVersion} vs ${cur.gameVersion}). Skipped unless you choose to replace it.` }]); }
          else it.action = ch.length ? 'update' : 'same'; }
        if (opt.dbVersion && cmpVer(g.gameVersion, opt.dbVersion) < 0) it.warnings = it.warnings.concat([{ path: 'gameVersion', msg: `Written for ${g.gameVersion}; the database is ${opt.dbVersion}. Review before marking it reviewed.` }]);
        const other = Object.entries(existing || {}).find(([k, x]) => k !== g.slug && x && x.resonatorId === g.resonatorId); if (other) it.warnings = it.warnings.concat([{ path: 'resonatorId', msg: `Another guide (${other[0]}) already covers this Resonator.` }]); } }
    items.push(it);
  }
  const count = a => items.filter(x => x.action === a).length;
  return { items, summary: { files: items.length, new: count('new'), update: count('update'), same: count('same'), older: count('older'), duplicate: count('duplicate'), error: count('error'), importable: count('new') + count('update') } };
}
function exportText(g) { return JSON.stringify(g, null, 1) + '\n'; }

return { teamsFor, perBuild, SCHEMA, GAME, STATS, MAIN, SUBSTATS, TARGET_STATS, FORTE, PRIORITY, TARGET_PRIORITY, BUILD_TAGS, TEAM_TAGS, TEAM_ROLES, COSTS, COST_CAP, SLOTS, TEAM_SLOTS, MAT_GROUPS,
  index, validate, shape, jsonSchema, unknownFields, SOURCE_KINDS, blank, blankBuild, blankTeam, blankForte, materials, matList, slots, SLOT_KEYS, goalOf, normalize, NODE_GOALS, fromV2, diff, importText, exportText, statLabel, planBatch, missingReport, cmpVer };
});
