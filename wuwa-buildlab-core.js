/* PawPixl: WuWa Build Lab, stage 1: the stat sheet (private dev; not on the website yet).
   What a Resonator's own stats come to from the things that are always on: level and rank, the 8 stat nodes, the weapon's
   two stats, and each Echo's main stat, fixed second stat and sub-stats. Every number comes from data/stats.json, which is
   made from the game's own tables by import/stats.py. WuWa's own rules, written from WuWa's data:
     base stat at a level   = level-1 stat x the growth ratio for that level and rank
     weapon stat at a level = level-1 value x its curve for that level and rank
     Echo main stat at +N   = level-0 value x the Echo growth for +N
     ATK (and HP, DEF)      = (Resonator base + weapon base ATK) x (1 + every % bonus) + every flat bonus
   NOT counted, on purpose: Sonata set bonuses, weapon passives, Inherent Skills, Chain nodes and anything that only applies
   in combat. Those are conditional and are stage 2. No damage is calculated here. Nothing from Genshin is used. */
(function (root, f) { const api = f(); if (typeof module === 'object' && module.exports) module.exports = api; else root.PPWuwaBuildLab = api; })(this, function () {
'use strict';
const CAPS = [20, 40, 50, 60, 70, 80, 90];
const BASE3 = ['hp', 'attack', 'def'];
/* the rank a Resonator or weapon has at a level when nothing else is known: not yet ascended at the cap */
const rankFor = lv => Math.max(0, CAPS.findIndex(c => lv <= c));
const row = (T, lv, rank) => T.find(r => r[0] === lv && r[1] === rank) || null;
function baseAt(D, id, lv, rank) { const r = D.resonators[id]; if (!r) return null; if (rank == null) rank = rankFor(lv); const g = row(D.growth, lv, rank); if (!g) return null;
  return { hp: r.hp * g[2] / 10000, attack: r.attack * g[3] / 10000, def: r.def * g[4] / 10000, crit_rate: r.crit_rate, crit_damage: r.crit_damage, energy_regen: r.energy_regen, energy: r.energy, lv, rank }; }
function weaponAt(D, id, lv, rank) { const w = D.weapons[id]; if (!w) return null; if (rank == null) rank = rankFor(lv);
  const one = s => { const g = row(D.weaponCurves[s.curve] || [], lv, rank); return g ? { stat: s.stat, v: s.v1 * g[2] / 10000, pct: s.pct } : null; }, a = one(w.main), b = one(w.sub); return a && b ? { main: a, sub: b, lv, rank } : null; }
function echoMain(D, cost, stat, lv) { const m = (D.echo.main['cost' + cost] || {})[stat]; if (!m) return null; const g = (D.echoGrowth[m.growth] || []).find(x => x[0] === lv); return g ? { stat, v: m.v0 * g[1] / 10000, pct: m.pct } : null; }
function echoFixed(D, cost, lv) { const m = D.echo.fixed['cost' + cost]; if (!m) return null; const g = (D.echoGrowth[m.growth] || []).find(x => x[0] === lv); return g ? { stat: m.stat, v: m.v0 * g[1] / 10000, pct: m.pct } : null; }
/* the stat nodes a build has: all 8, the first tier (4), or none; lowest tier first like the Farming Planner */
/* Task 16: or exactly the nodes chosen (sel = game node ids 9-16), when the player chose them one by one */
function treeBonus(D, id, n, sel) { const T = D.tree[id] || [], L = Array.isArray(sel) ? T.filter(x => sel.includes(x.node)) : T.slice().sort((a, b) => a.v - b.v || a.node - b.node).slice(0, Math.max(0, Math.min(8, n == null ? 8 : n))), o = {}; L.forEach(x => { o[x.stat] = (o[x.stat] || 0) + x.v; }); return o; }
/* build = { id, lv, rank?, nodes?, weapon?: { id, lv, rank? }, echoes?: [{ cost, lv, main, subs: [{ stat, value }] }] } */
function sheet(D, b) {
  const base = baseAt(D, b.id, b.lv, b.rank); if (!base) return { ok: false, why: 'No stat data for this Resonator at that level and rank.' };
  const add = {}, parts = [], put = (src, stat, v) => { if (!stat || v == null || !isFinite(v)) return; add[stat] = (add[stat] || 0) + v; parts.push({ src, stat, v }); }, miss = [];
  const tb = treeBonus(D, b.id, b.nodes, b.nodeSel); Object.keys(tb).forEach(k => put('Stat nodes', k, tb[k]));
  let wAtk = 0; if (b.weapon && b.weapon.id) { const w = weaponAt(D, b.weapon.id, b.weapon.lv, b.weapon.rank); if (!w) miss.push('weapon'); else { if (w.main.stat === 'attack') wAtk = w.main.v; else put('Weapon', w.main.stat, w.main.v); put('Weapon', w.sub.stat, w.sub.v); } }
  (b.echoes || []).forEach((e, i) => { const n = 'Echo ' + (i + 1); if (e.main) { const m = echoMain(D, e.cost, e.main, e.lv || 0); if (m) put(n + ' main', m.stat, m.v); else miss.push(n + ' main stat'); } const f = echoFixed(D, e.cost, e.lv || 0); if (f) put(n + ' fixed', f.stat, f.v); (e.subs || []).forEach(s => put(n + ' sub', s.stat, +s.value)); });
  (b.extraParts || []).forEach(x => { const v = +x.v; if (v && isFinite(v) && x.stat) { add[x.stat] = (add[x.stat] || 0) + v; parts.push({ src: x.src, ref: x.ref || '', stat: x.stat, v, combat: !!x.combat, team: !!x.team }); } });
  Object.keys(b.extra || {}).forEach(k => { const v = +b.extra[k]; if (v) put('Your extra bonuses', k, v); });
  /* the game drops the decimals of each base number before adding the % bonuses (checked against in-game stat lists) */
  const baseAtk = Math.floor(base.attack + 1e-6) + Math.floor(wAtk + 1e-6), bHp = Math.floor(base.hp + 1e-6), bDef = Math.floor(base.def + 1e-6), tot = { hp: bHp * (1 + (add.hp_percent || 0) / 100) + (add.hp || 0), attack: baseAtk * (1 + (add.attack_percent || 0) / 100) + (add.attack || 0), def: bDef * (1 + (add.def_percent || 0) / 100) + (add.def || 0),
    crit_rate: base.crit_rate + (add.crit_rate || 0), crit_damage: base.crit_damage + (add.crit_damage || 0), energy_regen: base.energy_regen + (add.energy_regen || 0) };
  Object.keys(add).forEach(k => { if (!(k in tot) && !/_percent$/.test(k) && !BASE3.includes(k)) tot[k] = add[k]; });   /* includes amp_*, defig_* and resig_* from passives */
  return { ok: true, base: { hp: base.hp, attack: base.attack, def: base.def, weaponAttack: wAtk, baseAttack: baseAtk }, total: tot, parts, missing: miss, notCounted: ['Sonata set bonuses', 'Weapon passive', 'Inherent Skills', 'Resonance Chain', 'Buffs that only apply in combat'] };
}
/* ---------- stage 2: damage and healing for one hit ----------
   Damage = scaling stat x skill rate x (1 + DMG Bonus) x (1 + DMG Amplify) x Crit x DEF multiplier x RES multiplier
     DMG Bonus    = the attribute's bonus + the attack type's bonus + any "all damage" bonus, added together
     Enemy DEF    = 792 + 8 x enemy level           (the game's own monster tables give exactly this: 800 at level 1, 1512 at 90)
     DEF mult.    = (800 + 8 x your level) / (800 + 8 x your level + enemy DEF x (1 - DEF ignored))
     RES mult.    = 1 - RES/2 below 0;  1 - RES from 0 to 80%;  1 / (1 + 5 x RES) from 80% up
   The DEF and RES multipliers are the community-documented WuWa formulas (Wuthering Waves Wiki, Damage and DMG RES pages).
   PawPixl has not yet checked them against numbers read off the game screen, so the page that uses this says Beta.
   Healing = (flat part + scaling stat x rate) x (1 + Healing Bonus). */
const ELKEY = { Glacio: 'glacio_damage_bonus', Fusion: 'fusion_damage_bonus', Electro: 'electro_damage_bonus', Aero: 'aero_damage_bonus', Spectro: 'spectro_damage_bonus', Havoc: 'havoc_damage_bonus' };
const TYPEKEY = { basic: 'basic_attack_damage_bonus', heavy: 'heavy_attack_damage_bonus', skill: 'resonance_skill_damage_bonus', liberation: 'resonance_liberation_damage_bonus', echo: 'echo_skill_damage_bonus', outro: 'outro_skill_damage_bonus' };
const enemyDef = lv => 792 + 8 * lv;
const defMult = (lv, enemyLv, ignorePct) => { const k = 800 + 8 * lv, d = Math.max(0, enemyDef(enemyLv) * (1 - Math.min(100, Math.max(0, ignorePct || 0)) / 100)); return k / (k + d); };
const resMult = resPct => { const r = (resPct || 0) / 100; return r < 0 ? 1 - r / 2 : r < 0.8 ? 1 - r : 1 / (1 + 5 * r); };
/* which level of a skill a line uses: the roster's Forte levels; lines have 20 levels in the data, Resonators reach 10 */
const skillLevel = (levels, kind) => Math.max(1, Math.min(10, +((levels || {})[kind === 'circuit' ? 'forte' : kind]) || 1));
/* ---------- Negative Status and Tune / Hack damage ----------
   Neither uses ATK, Crit or DMG Bonus.
   Negative Status = the game's own value for the Resonator's level (ABN, 3,674 at Lv 90) x the status's rate for its stacks
                     x (1 + Amplify aimed at that status or at all damage) x DEF multiplier x RES multiplier
     The per-stack rates are the community's measured tables (four public calculators agree to the digit).
   Tune Break, Tune Rupture, Tune Concord and Hack = 10,027 (Lv 90 Resonator against a boss) x the skill's rate
                     x (1 + Tune Break Boost / 100) x DEF multiplier x RES multiplier; Tune Concord ignores DEF.
     Checked against a published Aemeath Starburst of 29,682: this gives 29,681. Only the Lv 90 value is known, so below
     Lv 90 these lines stay "not calculated". */
const ABN = [11,11,12,12,13,14,14,15,15,16,17,17,18,19,20,20,21,22,23,24,27,31,35,38,42,45,49,53,56,60,63,65,68,70,73,75,78,80,83,85,99,114,128,143,157,172,186,200,215,229,245,259,275,290,305,320,335,350,365,380,443,505,568,630,693,755,818,880,943,1005,1105,1205,1305,1405,1505,1605,1705,1805,1905,2005,2171,2338,2505,2672,2839,3006,3173,3340,3507,3674,3715,3755,3796,3837,3878,3919,3959,4000,4041,4082], TUNE90 = 10027;
const STATUS = {
  frazzle: { n: 'Spectro Frazzle', el: 'Spectro', r: [3000, 5439, 7878, 10317, 12756, 15195, 17634, 20073, 22512, 24951, 33268, 41585, 49902] },
  erosion: { n: 'Aero Erosion', el: 'Aero', r: [4500, 11250, 22500, 33750, 45000, 56250, 67500, 78750, 90000] },
  burst: { n: 'Fusion Burst', el: 'Fusion', r: [8400, 15229, 22058, 28888, 35717, 42546, 49375, 56204, 63034, 69863, 93150, 116438, 139726] },
  flare: { n: 'Electro Flare', el: 'Electro', r: [5000, 9065, 13130, 17195, 21260, 25325, 29390, 33455, 37520, 41585, 55447, 69308, 83170] },
  chafe: { n: 'Glacio Chafe', el: 'Glacio', r: [2450, 4442, 6434, 8426, 10417, 12409, 14401, 16393, 18385, 20377, 27169, 33961, 40753] } };
/* tot = sheet().total; opt = { lv, enemyLv, res, defIgnore, amplify, allBonus } ; returns every line of every skill */
function damage(S, tot, levels, opt) {
  opt = opt || {}; const lv = opt.lv || 90, eLv = opt.enemyLv == null ? 90 : opt.enemyLv, res0 = opt.res == null ? 10 : opt.res, cr = Math.max(0, Math.min(100, tot.crit_rate || 0)) / 100, cd = (tot.crit_damage || 150) / 100;
  const dmOf = t => defMult(lv, eLv, (opt.defIgnore || 0) + (tot.defig_all || 0) + (tot['defig_' + t.t] || 0)), rmOf = t => resMult(res0 - (tot['resig_' + String(t.el).toLowerCase()] || 0)), ampOf = (t, la) => 1 + ((opt.amplify || 0) + (tot.amp_all || 0) + (tot['amp_' + t.t] || 0) + (tot['amp_' + String(t.el).toLowerCase()] || 0) + la) / 100;
  return (S || []).map(sk => { const L = sk.max > 1 ? skillLevel(levels, sk.kind) : 1;
    return { id: sk.id, n: sk.n, kind: sk.kind, level: L, rows: sk.rows.map(r => { const own = r.terms[0] && (r.terms[0].t === 'other' ? 'tune' : r.terms[0].t === 'status' ? 'status' : ''); if (own === 'tune' && lv !== 90) return { n: r.n, tune: true }; let non = 0, heal = 0, isHeal = false, hits = 0, unclear = false; const types = new Set();
      const lm = 1 + (((opt.lineMult || {})[sk.id + '|' + r.n]) || 0) / 100, la = (opt.lineAmp || {})[sk.id + '|' + r.n] || 0, lcd = ((opt.lineCd || {})[sk.id + '|' + r.n] || 0) / 100, lb = (opt.lineBonus || {})[sk.id + '|' + r.n] || 0, all = 1 + (tot.total_damage || 0) / 100;
      if (own) { let v = 0; r.terms.forEach(t => { const rate = (t.rate[L - 1] || 0) / 10000 * lm * t.x; hits += t.x;
          v += own === 'tune' ? TUNE90 * rate * (1 + (tot.tbb || 0) / 100) * (/Concord/.test(r.n) ? 1 : dmOf(t)) * rmOf(t) : (ABN[lv - 1] || 0) * rate * (1 + ((opt.amplify || 0) + (tot.amp_all || 0) + (tot['amp_' + t.s] || 0)) / 100) * dmOf(t) * rmOf(t); });
        v *= all; return { n: r.n, own, non: v, crit: v, avg: v, hits, type: own }; }
      r.terms.forEach(t => { const stat = tot[t.stat] || 0, rate = (t.rate[L - 1] || 0) / 10000 * (t.heal ? 1 : lm);
        if (t.heal) { isHeal = true; heal += ((t.flat ? t.flat[L - 1] : 0) + stat * rate) * (1 + (tot.healing_bonus || 0) / 100) * t.x; return; }
        const bonus = 1 + ((tot[ELKEY[t.el]] || 0) + (tot[TYPEKEY[t.t]] || 0) + (tot.all_damage_bonus || 0) + (opt.allBonus || 0) + lb) / 100; non += stat * rate * bonus * all * ampOf(t, la + (t.also ? tot['amp_' + t.also] || 0 : 0)) * dmOf(t) * rmOf(t) * t.x; hits += t.x; types.add(t.t); if (t.t === 'unclear') unclear = true; });
      return isHeal ? { n: r.n, heal } : { n: r.n, non, crit: non * (cd + lcd), avg: non * (1 + cr * (cd + lcd - 1)), hits, type: [...types].join('/'), unclear }; }) }; });
}
/* ---------- Sonata sets ----------
   sets = [{ id, n }] (pieces worn); sw = { 'setId:index': stacks switched on }. Returns what the sets add for the wearer and
   the list of effects for the page. The 2-piece bonus and "always" parts are on by themselves; a "when" effect switches itself
   on from the build's own stats; everything else is a switch the player sets. "next" effects go to another Resonator. */
function setEffects(SON, sets, sw, tot) {
  const add = {}, list = [], put = (m, k) => Object.keys(m).forEach(s => { add[s] = (add[s] || 0) + m[s] * k; });
  (sets || []).forEach(x => { const S = SON && SON.sets[x.id]; if (!S) return;
    if (S.two && x.n >= S.two.pieces) { put(S.two.mods, 1); list.push({ key: x.id + ':two', set: x.id, pieces: S.two.pieces, label: 'Always', mods: S.two.mods, state: 'on', fixed: true }); }
    if (S.cond && x.n >= S.cond.pieces) { S.cond.effects.forEach((e, i) => { const key = x.id + ':' + i, o = { key, set: x.id, pieces: S.cond.pieces, label: e.label, mods: e.mods, stacks: e.stacks, scope: e.scope };
        if (e.scope === 'next') { o.state = 'other'; o.fixed = true; }
        else if (e.always) { put(e.mods, 1); o.state = 'on'; o.fixed = true; }
        else if (e.when) { const on = !!tot && (tot[e.when.stat] || 0) >= e.when.min; if (on) put(e.mods, 1); o.state = on ? 'on' : 'off'; o.fixed = true; o.auto = e.when; }
        else { const n = Math.max(0, Math.min(e.stacks || 1, +((sw || {})[key]) || 0)); o.on = n;
          if (e.per) { const v = n && tot ? Math.min(e.per.max, (tot[e.per.stat] || 0) * e.per.rate) : 0; if (v) put({ [e.per.to]: v }, 1); o.value = v; o.per = e.per; } else if (n) put(e.mods, n); o.state = n ? 'on' : 'off'; }
        list.push(o); }); if (S.cond.note) list.push({ key: x.id + ':note', set: x.id, note: S.cond.note }); } });
  return { add, list };
}
/* ---------- weapon passive ----------
   WP.weapons[id].effects hold one value per rank (1 to 5). Same switches as the sets; keys are 'w:<index>'. */
function weaponEffects(WP, id, rank, sw) {
  const add = {}, list = [], W = WP && WP.weapons && WP.weapons[id]; if (!W) return { add, list, known: false };
  const r = Math.max(1, Math.min(5, rank || 1)) - 1;
  W.effects.forEach((e, i) => { const key = 'w:' + i, mods = {}; Object.keys(e.mods).forEach(k => { mods[k] = e.mods[k][r]; }); const o = { key, weapon: id, label: e.label, mods, stacks: e.stacks, scope: e.scope };
    if (e.scope === 'next') { o.state = 'other'; o.fixed = true; }
    else if (e.always) { Object.keys(mods).forEach(k => { add[k] = (add[k] || 0) + mods[k]; }); o.state = 'on'; o.fixed = true; }
    else { const n = Math.max(0, Math.min(e.stacks || 1, +((sw || {})[key]) || 0)); o.on = n; if (n) Object.keys(mods).forEach(k => { add[k] = (add[k] || 0) + mods[k] * n; }); o.state = n ? 'on' : 'off'; }
    list.push(o); });
  return { add, list, known: true, partial: !!W.partial, none: !!W.none, nostat: !!W.nostat, why: W.why || [] };
}
/* ---------- Inherent Skills and Resonance Chain ----------
   KIT = lab-kit.json. chain = nodes unlocked (0-6), inh = Inherent Skills unlocked (0-2); sw = { 'k:c4:0': stacks }.
   Only the parts the data could be read with certainty are in KIT; a node says so when part (or all) of it is not counted.
   "lines" effects raise the DMG Multiplier of named skill lines; they come back in lineMult for damage(). */
function kitEffects(KIT, id, chain, inh, sw) {
  const add = {}, list = [], lineMult = {}, K = KIT && KIT.resonators && KIT.resonators[id]; if (!K) return { add, list, lineMult, known: false };
  const N = []; for (let i = 1; i <= Math.min(2, inh || 0); i++) if (K.inherent[i]) N.push(['i' + i, 'Inherent Skill', K.inherent[i]]); for (let i = 1; i <= Math.min(6, chain || 0); i++) if (K.chain[i]) N.push(['c' + i, 'S' + i, K.chain[i]]);
  N.forEach(([src, tag, nd]) => { const head = { src, tag, node: nd.n };
    if (!nd.effects.length) { list.push(Object.assign({ note: nd.none ? 'none' : 'nostat', why: nd.why || [] }, head)); return; }
    nd.effects.forEach((e, j) => { const key = 'k:' + src + ':' + j, o = Object.assign({ key, label: e.label, mods: e.mods || null, lines: e.lines || null, pct: e.pct || 0, stacks: e.stacks, scope: e.scope }, head);
      const put = n => { if (e.mods) Object.keys(e.mods).forEach(k => { add[k] = (add[k] || 0) + e.mods[k] * n; }); if (e.lines) e.lines.forEach(L => { const k = L[0] + '|' + L[1]; lineMult[k] = (lineMult[k] || 0) + e.pct * n; }); };
      if (e.scope === 'other') { o.state = 'other'; o.fixed = true; }
      else if (e.always) { put(1); o.state = 'on'; o.fixed = true; }
      else { const n = Math.max(0, Math.min(e.stacks || 1, +((sw || {})[key]) || 0)); o.on = n; if (n) put(n); o.state = n ? 'on' : 'off'; }
      list.push(o); });
    if (nd.partial) list.push(Object.assign({ note: 'partial', why: nd.why || [] }, head)); });
  return { add, list, lineMult, known: true };
}
/* what each applied effect adds, with where it comes from: the stat breakdown lists these. combat = only because a switch is on */
function partsOf(list, srcOf) { const P = []; (list || []).forEach(e => { if (e.note || e.state !== 'on') return; const n = e.fixed ? 1 : (e.on || 0), m = e.per ? (e.value ? { [e.per.to]: e.value } : {}) : e.mods || {};
    Object.keys(m).forEach(k => { const v = e.per ? m[k] : m[k] * n; if (v) P.push({ src: srcOf(e), ref: e.set || '', stat: k, v, combat: !e.fixed, team: e.scope === 'team' }); }); }); return P; }
/* the sheet with the sets in: worked out twice, because two effects depend on the build's own Energy Regen.
   b.extraParts: build parts that are not one of the five Echoes (Echo totals read from the game, sub-stats without Echoes).
   b.extra: bonuses typed in by the player (combat buffs). out.perm: the same build with every switch off and nothing typed in,
   i.e. the character sheet (stats that are always on), so the page can show permanent stats apart from combat ones. */
function sheetWithSets(D, SON, b, WP, KIT, noPerm) {
  const wf = b.weapon && b.weapon.id ? weaponEffects(WP, b.weapon.id, b.weapon.r, b.sw) : { add: {}, list: [], known: false }, kf = kitEffects(KIT, b.id, b.chain, b.inh, b.sw);
  const base = (b.extraParts || []).concat(partsOf(wf.list, e => 'Weapon passive · ' + e.label), partsOf(kf.list, e => e.tag + ' ' + e.node + ' · ' + e.label));
  const first = sheet(D, Object.assign({}, b, { extraParts: base.concat(partsOf(setEffects(SON, b.sets, b.sw, null).list, e => e.pieces + '-piece set · ' + e.label)) })); if (!first.ok) return first;
  const fx = setEffects(SON, b.sets, b.sw, first.total), out = sheet(D, Object.assign({}, b, { extraParts: base.concat(partsOf(fx.list, e => e.pieces + '-piece set · ' + e.label)) })); out.sets = fx.list; out.weapon = wf; out.kit = kf;
  if (!noPerm) { const p = sheetWithSets(D, SON, Object.assign({}, b, { sw: {}, extra: {}, extraParts: (b.extraParts || []).filter(x => !x.combat) }), WP, KIT, true); out.perm = p.ok ? p.total : null; }
  return out;
}
/* how the game shows a stat: whole numbers and one-decimal percentages, rounded down */
const show = (stat, v) => BASE3.includes(stat) || stat === 'tbb' ? String(Math.floor(v + 1e-6)) : (Math.floor(v * 10 + 1e-6) / 10).toFixed(1) + '%';
return { partsOf, CAPS, rankFor, baseAt, weaponAt, echoMain, echoFixed, treeBonus, sheet, setEffects, weaponEffects, kitEffects, sheetWithSets, show, enemyDef, defMult, resMult, skillLevel, damage, STATUS, ELKEY, TYPEKEY };
});
