/* PawPixl: WuWa Build Lab (Beta) at /wuwa/buildlab.
   Pick a Resonator. The build starts from My Roster (level, Forte levels, stat nodes, weapon, Echoes and their sub-stats)
   and every part can be changed here to try things out; My Roster itself is never changed by this page.
   Output: the stat sheet and the damage or healing of every skill line, from PPWuwaBuildLab (wuwa-buildlab-core.js) and
   the game tables in db/lab-stats.json and db/lab/<id>.json.
   Not built in yet: Sonata set bonuses, weapon passives, Inherent Skills, Resonance Chain and team buffs. The player adds
   those in "Extra bonuses". The page says so, and says the enemy DEF and RES formulas are the community-documented ones.
   WuWa only: reads no Genshin data and uses none of the Genshin Build Lab's code or formulas. */
(function () {
'use strict';
const RC = window.PPWuwaRoster, BL = window.PPWuwaBuildLab, KEY = 'pp.wuwa.roster', LKEY = 'pp.wuwa.lab';
let C = null, D = null, ST = null, X = null, SK = {};
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const KIND = { basic: 'Basic Attack', skill: 'Resonance Skill', liberation: 'Resonance Liberation', intro: 'Intro Skill', circuit: 'Forte Circuit', outro: 'Outro Skill' };
const TYPE = { basic: 'Basic', heavy: 'Heavy', skill: 'Skill', liberation: 'Liberation', intro: 'Intro', outro: 'Outro', echo: 'Echo', other: '' };
const CAPS = [20, 40, 50, 60, 70, 80, 90];
const ELB = { Glacio: 'glacio_damage_bonus', Fusion: 'fusion_damage_bonus', Electro: 'electro_damage_bonus', Aero: 'aero_damage_bonus', Spectro: 'spectro_damage_bonus', Havoc: 'havoc_damage_bonus' };
const tools = () => '<nav class="pp-tools" aria-label="Your tools"><a href="/wuwa/roster" data-link>My Roster</a><a href="/wuwa/teams" data-link>My Teams</a><a href="/wuwa/create" data-link>Graphics</a><a href="/wuwa/planner" data-link>Planner</a><a href="/wuwa/buildlab" data-link aria-current="page">Build Lab</a></nav>';
const load = () => { try { const j = JSON.parse(localStorage.getItem(LKEY) || 'null'); return j && typeof j === 'object' && j.o && typeof j.o === 'object' ? j : { c: '', o: {} }; } catch (e) { return { c: '', o: {} }; } };
const save = () => { try { const ks = Object.keys(ST.o); if (ks.length > 80) ks.slice(0, ks.length - 80).forEach(k => delete ST.o[k]); localStorage.setItem(LKEY, JSON.stringify(ST)); } catch (e) {} };
const doc = () => { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); return j ? RC.clean(j, X) : RC.blank(); } catch (e) { return RC.blank(); } };
const head = id => { const u = C.headSrc(id, D.A); return u ? '<img src="' + esc(u) + '" alt="" loading="lazy">' : '<span class="wp-ph">' + esc((D.RX[id] || { n: '?' }).n[0]) + '</span>'; };
const num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };

/* the build My Roster holds for this Resonator, in the Lab's shape. Anything not saved starts at a full build's value and is listed. */
function fromRoster(id) {
  const DOC = doc(), r = DOC.resonators[id] || {}, owned = r.own === 'own', w = r.weapon ? DOC.weapons.find(y => y.uid === r.weapon) : null, E = (r.echoes || []).map(u => DOC.echoes.find(y => y.uid === u)).filter(Boolean), assumed = [];
  const lv = r.lv != null ? r.lv : (assumed.push('level 90'), 90), rank = r.lv != null && r.asc != null ? r.asc : BL.rankFor(lv), forte = {};
  RC.FORTE.forEach(k => { forte[k] = (r.forte || {})[k] || 0; }); if (!RC.FORTE.some(k => forte[k])) { RC.FORTE.forEach(k => { forte[k] = 10; }); assumed.push('Forte 10'); } else RC.FORTE.forEach(k => { if (!forte[k]) forte[k] = 1; });
  const nd = r.nodes && r.nodes.stat != null ? r.nodes.stat : null, nodes = nd == null ? (assumed.push('all 8 stat nodes'), 8) : Math.min(8, nd);
  const subs = {}; E.forEach(e => (e.subs || []).forEach(s => { if (s.value != null) subs[s.stat] = Math.round(((subs[s.stat] || 0) + s.value) * 100) / 100; }));
  const echoes = [0, 1, 2, 3, 4].map(i => { const e = E[i]; return e ? { cost: e.cost, main: e.main ? e.main.stat : '', lv: e.rarity === 5 ? e.lv : Math.min(25, e.lv) } : { cost: 0, main: '', lv: 25 }; });
  const sets = RC.sonataActive(r, DOC, X).filter(x => D.SON && D.SON.sets[x.set]).sort((a, c) => c.n - a.n).slice(0, 2).map(x => ({ id: x.set, n: Math.max.apply(null, x.pieces) }));
  return { owned, assumed, lv, rank, nodes, forte, sets, sw: {}, weapon: w && D.S.weapons[w.id] ? { id: w.id, lv: w.lv || 1, rank: w.asc != null ? w.asc : BL.rankFor(w.lv || 1), r: w.rank || 1 } : { id: '', lv: 90, rank: 6, r: 1 }, echoes, subs, extra: {}, enemy: { lv: 90, res: 10 }, hadWeapon: !!w, hadEchoes: E.length };
}
const cur = () => { const id = ST.c; if (!id || !D.RX[id]) return null; if (!ST.o[id]) ST.o[id] = fromRoster(id); const b = ST.o[id]; if (!Array.isArray(b.sets)) b.sets = []; if (!b.weapon.r) b.weapon.r = 1; if (!b.sw || typeof b.sw !== 'object') b.sw = {}; return b; };
const pcs = id => { const S = D.SON && D.SON.sets[id]; return S ? [S.two && S.two.pieces, S.cond && S.cond.pieces].filter(Boolean) : []; };
const modText = m => Object.keys(m || {}).map(k => (STATN[k] || RC.LABEL[k] || k) + ' ' + (/^(defig|resig)_/.test(k) ? '' : '+') + m[k] + '%').join(', ');

async function page(ctx) {
  C = ctx; const [R, W, A, S, ER, E, SO, SON, WPX] = await Promise.all([C.db('resonators'), C.db('weapons'), C.art(), C.get('db/lab-stats.json').catch(() => null), C.get('db/echo-rules.json').catch(() => null), C.db('echoes'), C.db('sonata'), C.get('db/lab-sonata.json').catch(() => null), C.get('db/lab-weapons.json').catch(() => null)]);
  if (!S || !S.resonators) { C.theme(); C.nav('roster'); C.meta('WuWa Build Lab (Beta)', 'Stats and skill damage for your Wuthering Waves build.'); D = null; return tools() + '<section class="ww-plan ww-lab"><div class="shead"><div><div class="eyebrow">Wuthering Waves</div><h1 class="disp" style="font-size:clamp(40px,6vw,64px)">Build Lab <span class="wl-beta">Beta</span></h1><p class="muted" style="margin:6px 0 0">The Build Lab’s data isn’t on the site yet. Please check back soon.</p></div></div></section>'; }
  X = RC.index({ resonators: R, weapons: W, echoes: E, sonata: SO, rules: ER || {} });
  D = { R: R.slice().sort((a, b) => a.n.localeCompare(b.n)), RX: Object.fromEntries(R.map(r => [r.id, r])), W: W || [], WX: Object.fromEntries((W || []).map(w => [w.id, w])), A, S, WP: WPX && WPX.weapons ? WPX : null, SON: SON && SON.sets ? SON : null, SO: (SO || []).slice().sort((a, b) => a.n.localeCompare(b.n)), SOX: Object.fromEntries((SO || []).map(x => [x.id, x])) };
  ST = load(); if (ST.c && !D.RX[ST.c]) ST.c = '';
  { let c = ''; try { c = new URLSearchParams(location.search).get('c') || ''; } catch (e) {} if (/^[a-z0-9-]{1,60}$/.test(c) && D.RX[c]) { ST.c = c; save(); } }
  if (ST.c) await skills(ST.c);
  C.theme(); C.nav('roster'); C.meta('WuWa Build Lab (Beta) · stats and skill damage for your Resonators', 'See what your Wuthering Waves build adds up to: final stats and the damage of every skill, from the game data. Starts from My Roster. Free.');
  return tools() + '<section class="ww-plan ww-lab"><div class="shead"><div><div class="eyebrow">Wuthering Waves</div><h1 class="disp" style="font-size:clamp(40px,6vw,64px)">Build Lab <span class="wl-beta">Beta</span></h1><p class="muted" style="margin:6px 0 0">See what a build adds up to: final stats and the damage of every skill. It starts from My Roster, and you can change anything to try it out.</p></div></div><div id="wlb"></div></section>';
}
async function skills(id) { if (SK[id] === undefined) { try { SK[id] = (await C.get('db/lab/' + id + '.json')).skills || []; } catch (e) { SK[id] = null; } } return SK[id]; }

const opt = (v, t, selv) => '<option value="' + esc(v) + '"' + (String(v) === String(selv) ? ' selected' : '') + '>' + esc(t) + '</option>';
/* level choices: each cap before and after ascending, plus the exact level if it sits between caps */
function levelOpts(lv, rank) { const L = [['1:0', 'Level 1']]; CAPS.forEach((c, i) => { L.push([c + ':' + i, 'Level ' + c]); if (i < 6) L.push([c + ':' + (i + 1), 'Level ' + c + ', ascended']); }); const v = lv + ':' + rank; if (!L.some(x => x[0] === v)) L.push([v, 'Level ' + lv]); return L.sort((a, b) => (+a[0].split(':')[0] - +b[0].split(':')[0]) || (+a[0].split(':')[1] - +b[0].split(':')[1])).map(x => opt(x[0], x[1], v)).join(''); }
const numIn = (path, v, step, max, ph) => '<input type="number" inputmode="decimal" data-wl="' + esc(path) + '" value="' + (v || v === 0 ? esc(v) : '') + '" step="' + (step || 0.1) + '" min="' + (path.indexOf('enemy.res') === 0 ? -100 : 0) + '" max="' + (max || 999) + '" placeholder="' + esc(ph == null ? '0' : ph) + '">';

function form() {
  const el = $('wlb'); if (!el) return; const id = ST.c, b = cur();
  let h = '<div class="panel" style="padding:18px"><div class="eyebrow" style="margin-bottom:4px">Who are you building?</div>';
  if (!b) { el.innerHTML = h + '<p class="muted" style="font-size:12.5px;margin:0 0 4px">Choose a Resonator to start.</p><button type="button" class="wp-addb" data-wl-pick><span class="wp-plus" aria-hidden="true">+</span><span>Choose a Resonator</span></button></div>' + notes(); return; }
  const r = D.RX[id], wl = D.W.filter(w => w.wt === r.wt && D.S.weapons[w.id]).sort((a, c) => (c.r - a.r) || a.n.localeCompare(c.n));
  h += '<div class="wp-res"><button type="button" class="wp-port" data-wl-pick title="Change the Resonator" aria-label="Change the Resonator, now ' + esc(r.n) + '">' + head(id) + '<span>Change</span></button><div class="wp-body"><div class="wp-who"><div><b data-nt>' + esc(r.n) + '</b><small class="muted">' + esc(r.el) + ' · ' + esc(r.wt) + ' · ' + (b.owned ? 'started from your saved build in My Roster' : 'not marked as owned in My Roster, so this starts as a level 90 build') + '</small>'
    + (b.assumed && b.assumed.length ? '<small class="wp-warn">Not saved in My Roster, so assumed: ' + esc(b.assumed.join(', ')) + '.</small>' : '') + (b.owned && !b.hadWeapon ? '<small class="wp-warn">No weapon saved for this Resonator. Pick one below.</small>' : '') + (b.owned && !b.hadEchoes ? '<small class="wp-warn">No Echoes saved for this Resonator. Add them below.</small>' : '')
    + '</div><button type="button" class="wp-x" data-wl-reset>Start again from My Roster</button></div>'
    + '<div class="cform"><label><span>Level</span><select data-wl="lvrank">' + levelOpts(b.lv, b.rank) + '</select></label><label><span>Stat nodes unlocked</span><select data-wl="nodes">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => opt(n, n + ' of 8', b.nodes)).join('') + '</select></label>'
    + '<label><span>Weapon</span><select data-wl="weapon.id"><option value="">None</option>' + wl.map(w => opt(w.id, w.n + ' (' + w.r + '★)', b.weapon.id)).join('') + '</select></label><label><span>Weapon level</span><select data-wl="wlvrank">' + levelOpts(b.weapon.lv, b.weapon.rank) + '</select></label><label><span>Weapon rank</span><select data-wl="weapon.r">' + [1, 2, 3, 4, 5].map(n => opt(n, 'Rank ' + n, b.weapon.r)).join('') + '</select></label></div><div id="wl-wfx"></div></div></div></div>';
  h += '<div class="panel" style="padding:18px;margin-top:14px"><div class="eyebrow" style="margin-bottom:8px">Forte levels</div><div class="cform wl-5">' + RC.FORTE.map(k => '<label><span>' + esc(RC.FORTE_N[k]) + '</span><select data-wl="forte.' + k + '">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => opt(n, 'Level ' + n, b.forte[k])).join('') + '</select></label>').join('') + '</div></div>';
  h += '<div class="panel" style="padding:18px;margin-top:14px"><div class="eyebrow" style="margin-bottom:4px">Echoes</div><p class="muted" style="font-size:12.5px;margin:0 0 8px">Main stats use the game’s values for a gold Echo at that level. The fixed second stat of each Echo is added for you.</p>'
    + b.echoes.map((e, i) => { const mains = e.cost ? Object.keys((D.S.echo.main['cost' + e.cost]) || {}) : []; return '<div class="wl-echo"><b>Echo ' + (i + 1) + '</b><label><span>Cost</span><select data-wl="echoes.' + i + '.cost">' + opt(0, 'Empty', e.cost) + [4, 3, 1].map(c => opt(c, c + '-cost', e.cost)).join('') + '</select></label><label><span>Main stat</span><select data-wl="echoes.' + i + '.main"' + (e.cost ? '' : ' disabled') + '>' + opt('', e.cost ? 'Choose' : '·', e.main) + mains.map(m => opt(m, RC.LABEL[m] || m, e.main)).join('') + '</select></label><label><span>Level</span><select data-wl="echoes.' + i + '.lv"' + (e.cost ? '' : ' disabled') + '>' + [0, 5, 10, 15, 20, 25].concat([0, 5, 10, 15, 20, 25].includes(e.lv) ? [] : [e.lv]).sort((a, c) => a - c).map(n => opt(n, '+' + n, e.lv)).join('') + '</select></label></div>'; }).join('')
    + '<div class="eyebrow" style="margin:16px 0 4px">Sub-stats, all five Echoes added together</div><p class="muted" style="font-size:12.5px;margin:0 0 8px">Filled in from the sub-stats you saved in My Roster. Type the totals to try other rolls.</p><div class="cform wl-n">' + RC.SUBS.map(k => '<label><span>' + esc(RC.LABEL[k] || k) + '</span>' + numIn('subs.' + k, b.subs[k], /_percent$|crit|bonus|regen/.test(k) ? 0.1 : 1, 9999) + '</label>').join('') + '</div></div>';
  if (D.SON) h += '<div class="panel" style="padding:18px;margin-top:14px"><div class="eyebrow" style="margin-bottom:4px">Sonata sets</div><p class="muted" style="font-size:12.5px;margin:0 0 8px">' + (b.owned && b.sets.length ? 'Read from the Echoes saved in My Roster.' : 'Choose the sets this build wears.') + ' The always-on bonus is added for you. Effects that need something to happen in a fight are switches: turn on the ones you keep up.</p>'
    + [0, 1].map(i => { const x = b.sets[i] || { id: '', n: 0 }, P = pcs(x.id); return '<div class="wl-echo wl-set"><b>Set ' + (i + 1) + '</b><label><span>Sonata set</span><select data-wl="sets.' + i + '.id">' + opt('', 'None', x.id) + D.SO.filter(q => D.SON.sets[q.id]).map(q => opt(q.id, q.n, x.id)).join('') + '</select></label><label><span>Pieces worn</span><select data-wl="sets.' + i + '.n"' + (x.id ? '' : ' disabled') + '>' + (x.id ? P.map(n => opt(n, n + (n === 1 ? ' piece' : ' pieces'), x.n)).join('') : opt(0, '·', 0)) + '</select></label></div>'; }).join('') + '<div id="wl-sets"></div></div>';
  const xk = [['attack_percent', 'ATK %'], ['hp_percent', 'HP %'], ['def_percent', 'DEF %'], ['attack', 'Flat ATK'], ['crit_rate', 'Crit. Rate %'], ['crit_damage', 'Crit. DMG %'], ['energy_regen', 'Energy Regen %'], [ELB[r.el], r.el + ' DMG Bonus %'], ['basic_attack_damage_bonus', 'Basic Attack DMG %'], ['heavy_attack_damage_bonus', 'Heavy Attack DMG %'], ['resonance_skill_damage_bonus', 'Resonance Skill DMG %'], ['resonance_liberation_damage_bonus', 'Liberation DMG %'], ['healing_bonus', 'Healing Bonus %'], ['_all', 'All DMG Bonus %'], ['_amp', 'DMG Amplify %'], ['_ign', 'Enemy DEF ignored %']];
  h += '<div class="panel" style="padding:18px;margin-top:14px"><div class="eyebrow" style="margin-bottom:4px">Extra bonuses</div><p class="muted" style="font-size:12.5px;margin:0 0 8px">Inherent Skills, Resonance Chain and buffs from teammates are <b>not added for you yet</b> (and a few weapon passives are only partly built in; those say so). Type the ones that are active here and they go through the same sums.</p><div class="cform wl-n">' + xk.filter(x => x[0]).map(x => '<label><span>' + esc(x[1]) + '</span>' + numIn('extra.' + x[0], b.extra[x[0]], 0.1, 9999) + '</label>').join('') + '</div></div>';
  h += '<div class="panel" style="padding:18px;margin-top:14px"><div class="eyebrow" style="margin-bottom:8px">The enemy</div><div class="cform wl-n"><label><span>Enemy level</span><select data-wl="enemy.lv">' + [1, 20, 40, 50, 60, 70, 80, 90, 100, 110, 120].map(n => opt(n, 'Level ' + n, b.enemy.lv)).join('') + '</select></label><label><span>Resistance to ' + esc(r.el) + ' %</span>' + numIn('enemy.res', b.enemy.res, 1, 200, '10') + '</label></div><p class="muted" style="font-size:12.5px;margin:8px 0 0">Most enemies have 10% resistance. Bosses that resist their own attribute have 40%.</p></div>';
  el.innerHTML = h + '<div id="wl-out"></div>' + notes(); out();
}
const notes = () => '<div class="panel wl-notes" style="padding:16px 18px;margin-top:14px"><div class="eyebrow" style="margin-bottom:6px">How to read this (Beta)</div><ul><li><b>From the game data:</b> base stats, stat nodes, weapon stats, Echo main stats and every skill’s damage rates.</li><li><b>Sonata sets:</b> the always-on bonus is added for you. Effects that depend on the fight are switches you turn on.</li><li><b>Weapon passives:</b> always-on parts are added for you at your weapon’s rank; the rest are switches. 23 complicated passives are only partly built in and are marked.</li><li><b>Not added for you yet:</b> Inherent Skills, Resonance Chain and buffs from teammates. Add active ones under Extra bonuses.</li><li><b>Enemy defence and resistance</b> use the formulas documented by the Wuthering Waves community. PawPixl has not yet checked them against numbers read off the game screen, so treat damage as a close estimate, best used to compare one build with another.</li><li>A few skill lines that the data could not be matched to are left out rather than guessed. A line marked “type unclear” gets its attribute bonus but no attack-type bonus.</li><li>Nothing here changes My Roster.</li></ul></div>';

const fmt = n => Math.floor(n + 1e-6).toLocaleString('en-US');
function out() {
  const el = $('wl-out'); if (!el) return; const id = ST.c, b = cur(); if (!b) { el.innerHTML = ''; return; }
  const extra = Object.assign({}, b.extra); delete extra._all; delete extra._amp; delete extra._ign;
  const echoes = b.echoes.filter(e => e.cost).map(e => ({ cost: e.cost, lv: e.lv, main: e.main || null, subs: [] })); if (echoes.length) echoes[0].subs = Object.keys(b.subs).filter(k => +b.subs[k]).map(k => ({ stat: k, value: +b.subs[k] }));
  else Object.keys(b.subs).forEach(k => { if (+b.subs[k]) extra[k] = (extra[k] || 0) + +b.subs[k]; });
  const sh = BL.sheetWithSets(D.S, D.SON, { id, lv: b.lv, rank: b.rank, nodes: b.nodes, weapon: b.weapon.id ? b.weapon : null, echoes, extra, sets: b.sets.filter(x => x && x.id), sw: b.sw }, D.WP);
  setsOut(sh.ok ? sh.sets || [] : [], b); weaponOut(sh.ok ? sh.weapon : null, b);
  if (!sh.ok) { el.innerHTML = '<div class="panel" style="padding:18px;margin-top:14px"><p class="muted">' + esc(sh.why) + '</p></div>'; return; }
  const T = sh.total, cost = b.echoes.reduce((a, e) => a + (e.cost || 0), 0), core = [['hp', 'HP'], ['attack', 'ATK'], ['def', 'DEF'], ['crit_rate', 'Crit. Rate'], ['crit_damage', 'Crit. DMG'], ['energy_regen', 'Energy Regen']], more = Object.keys(T).filter(k => !core.some(c => c[0] === k) && T[k]);
  let h = '<div class="panel" style="padding:18px;margin-top:14px"><div class="eyebrow" style="margin-bottom:8px">Final stats</div><div class="wl-stats">' + core.map(c => '<div class="wl-stat"><span>' + c[1] + '</span><b data-wl-stat="' + c[0] + '">' + esc(BL.show(c[0], T[c[0]])) + '</b>' + (c[0] === 'attack' ? '<small>base ' + fmt(sh.base.baseAttack) + '</small>' : c[0] === 'hp' ? '<small>base ' + fmt(sh.base.hp) + '</small>' : c[0] === 'def' ? '<small>base ' + fmt(sh.base.def) + '</small>' : '') + '</div>').join('') + more.map(k => '<div class="wl-stat"><span>' + esc(STATN[k] || RC.LABEL[k] || k) + '</span><b data-wl-stat="' + esc(k) + '">' + esc(BL.show(k, T[k])) + '</b></div>').join('') + '</div>'
    + (cost > 12 ? '<p class="wp-warn" style="display:block;margin:10px 0 0">These Echoes cost ' + cost + '. The game allows 12.</p>' : '') + (T.crit_rate > 100 ? '<p class="wp-warn" style="display:block;margin:10px 0 0">Crit. Rate is over 100%. The part above 100% does nothing.</p>' : '') + (sh.missing.length ? '<p class="wp-warn" style="display:block;margin:10px 0 0">Not counted: ' + esc(sh.missing.join(', ')) + '.</p>' : '') + '</div>';
  const S = SK[id];
  if (!S) h += '<div class="panel" style="padding:18px;margin-top:14px"><p class="muted">Skill data for this Resonator could not be loaded.</p></div>';
  else { const R = BL.damage(S, T, b.forte, { lv: b.lv, enemyLv: b.enemy.lv, res: b.enemy.res, defIgnore: +b.extra._ign || 0, amplify: +b.extra._amp || 0, allBonus: +b.extra._all || 0 });
    h += '<div class="panel" style="padding:18px;margin-top:14px"><div class="eyebrow" style="margin-bottom:4px">Skill damage</div><p class="muted" style="font-size:12.5px;margin:0 0 6px">Against a level ' + b.enemy.lv + ' enemy with ' + esc(b.enemy.res) + '% resistance. Average uses your Crit. Rate.</p>'
      + R.map(s => '<div class="wl-skill"><h3><span data-nt>' + esc(s.n) + '</span><small>' + esc(KIND[s.kind] || '') + (s.kind === 'outro' ? '' : ' · Level ' + s.level) + '</small></h3><div class="wl-rows"><div class="wl-row wl-hd"><span>Line</span><span>No crit</span><span>Crit</span><span>Average</span></div>'
        + s.rows.map(r => r.heal !== undefined ? '<div class="wl-row wl-heal"><span data-nt>' + esc(r.n) + '</span><span class="wl-span">Heals ' + fmt(r.heal) + '</span></div>' : '<div class="wl-row"><span><span data-nt>' + esc(r.n) + '</span>' + (r.hits > 1 ? ' <i>' + r.hits + ' hits, total</i>' : '') + (r.unclear ? ' <em title="The game data does not say which attack type this line is, so no attack-type bonus is added to it.">type unclear</em>' : TYPE[r.type] ? ' <em>' + esc(TYPE[r.type]) + '</em>' : '') + '</span><span>' + fmt(r.non) + '</span><span>' + fmt(r.crit) + '</span><span><b>' + fmt(r.avg) + '</b></span></div>').join('') + '</div></div>').join('') + '</div>'; }
  el.innerHTML = h;
}

const STATN = { all_damage_bonus: 'All Attribute DMG', echo_skill_damage_bonus: 'Echo Skill DMG', outro_skill_damage_bonus: 'Outro Skill DMG', amp_all: 'DMG Amplify', amp_basic: 'Basic Attack DMG Amplify', amp_heavy: 'Heavy Attack DMG Amplify', amp_skill: 'Resonance Skill DMG Amplify', amp_liberation: 'Liberation DMG Amplify', amp_echo: 'Echo Skill DMG Amplify', amp_glacio: 'Glacio DMG Amplify', amp_aero: 'Aero DMG Amplify', defig_all: 'Enemy DEF ignored', defig_heavy: 'Enemy DEF ignored by Heavy Attacks', defig_liberation: 'Enemy DEF ignored by Liberation', defig_basic: 'Enemy DEF ignored by Basic Attacks', resig_aero: 'Enemy Aero RES lowered' };
const fxRow = e => { const what = e.per ? 'ATK +' + (e.value ? (Math.floor(e.value * 10) / 10) + '% now' : 'up to ' + e.per.max + '%') : modText(e.mods) + (e.stacks > 1 ? ' each' : '');
  const ctl = e.state === 'other' ? '<span class="wl-tag">goes to the next Resonator</span>' : e.fixed ? '<span class="wl-tag' + (e.state === 'on' ? ' on' : '') + '">' + (e.auto ? (e.state === 'on' ? 'on (you have it)' : 'off (not reached)') : 'always on') + '</span>'
    : e.stacks > 1 ? '<select data-wl="sw.' + esc(e.key) + '" aria-label="Stacks">' + Array.from({ length: e.stacks + 1 }, (_, n) => opt(n, n ? n + (n === 1 ? ' stack' : ' stacks') : 'Off', e.on)).join('') + '</select>' : '<label class="wl-sw"><input type="checkbox" data-wl="sw.' + esc(e.key) + '"' + (e.on ? ' checked' : '') + '><span>' + (e.on ? 'On' : 'Off') + '</span></label>';
  return '<div class="wl-fx' + (e.state === 'other' ? ' wl-fxo' : '') + '"><span>' + (e.pieces ? '<b>' + e.pieces + (e.pieces === 1 ? ' piece' : ' pieces') + '</b> · ' : '') + esc(e.label) + (e.scope === 'team' ? ' <i>whole team</i>' : '') + '<small>' + esc(what) + '</small></span>' + ctl + '</div>'; };
function weaponOut(wf, b) { const el = $('wl-wfx'); if (!el) return; if (!b.weapon.id || !wf) { el.innerHTML = ''; return; }
  el.innerHTML = '<div class="wl-seth">Weapon passive · rank ' + b.weapon.r + '</div>' + (!wf.known ? '<div class="wl-fx wl-fxn"><span class="muted">This weapon’s passive isn’t built in yet. Add what it gives under Extra bonuses.</span></div>' : (wf.list.map(fxRow).join('') || '<div class="wl-fx wl-fxn"><span class="muted">This passive gives energy or healing, not damage stats, so nothing is added.</span></div>') + (wf.partial ? '<div class="wl-fx wl-fxn"><span class="muted">Only part of this passive is built in. Add the rest under Extra bonuses if you keep it active.</span></div>' : '')); }
/* the list of what each worn set is doing, with its switches */
function setsOut(L, b) { const el = $('wl-sets'); if (!el) return; if (!L.length) { el.innerHTML = ''; return; } const worn = b.sets.reduce((a, x) => a + (x && x.id ? x.n : 0), 0); let last = '';
  el.innerHTML = (worn > 5 ? '<p class="wp-warn" style="display:block;margin:8px 0 0">That is ' + worn + ' pieces. A build has 5 Echoes.</p>' : '') + L.map(e => { const hd = e.set !== last ? '<div class="wl-seth" data-nt>' + esc((D.SOX[e.set] || {}).n || e.set) + '</div>' : ''; last = e.set;
    if (e.note) return hd + '<div class="wl-fx wl-fxn"><span class="muted">' + esc(e.note) + '</span></div>';
    return hd + fxRow(e); }).join(''); }
let PICKQ = '';
function picker() {
  let d = $('wl-dlg'); if (!d) { d = document.createElement('dialog'); d.id = 'wl-dlg'; d.className = 'wp-dlg'; document.body.appendChild(d); }
  const RO = doc().resonators, q = PICKQ.trim().toLowerCase(), okq = r => !q || r.n.toLowerCase().includes(q), mine = D.R.filter(r => (RO[r.id] || {}).own === 'own' && okq(r)), rest = D.R.filter(r => (RO[r.id] || {}).own !== 'own' && okq(r));
  const it = r => '<button type="button" class="wp-opt" data-wl-set="' + esc(r.id) + '"' + (r.id === ST.c ? ' aria-current="true"' : '') + '>' + head(r.id) + '<span data-nt>' + esc(r.n) + '</span></button>';
  const grid = (mine.length ? '<h3 class="wp-g" style="margin-top:6px">Your Resonators</h3><div class="wp-opts">' + mine.map(it).join('') + '</div>' : '') + (rest.length ? '<h3 class="wp-g">' + (mine.length ? 'Everyone else' : 'All Resonators') + '</h3><div class="wp-opts">' + rest.map(it).join('') + '</div>' : '') || '<p class="muted">Nothing matches.</p>';
  if (d.open && $('wl-dlg-g')) { $('wl-dlg-g').innerHTML = grid; return; }
  d.innerHTML = '<div class="wp-dlg-h"><b>Choose a Resonator</b><input type="search" id="wl-dlg-q" placeholder="Search" aria-label="Search Resonators" value="' + esc(PICKQ) + '"><button type="button" class="btn" id="wl-dlg-x">Close</button></div><div id="wl-dlg-g">' + grid + '</div>';
  if (!d.open) d.showModal(); const qi = $('wl-dlg-q'); qi.oninput = () => { PICKQ = qi.value; picker(); }; $('wl-dlg-x').onclick = () => d.close();
  d.onclick = async e => { if (e.target === d) return d.close(); const b = e.target.closest('[data-wl-set]'); if (!b) return; ST.c = b.dataset.wlSet; PICKQ = ''; d.close(); await skills(ST.c); save(); form(); };
}

function after() {
  const el = $('wlb'); if (!el || !D) return; form();
  el.addEventListener('click', e => { const t = e.target.closest('[data-wl-pick],[data-wl-reset]'); if (!t) return; if (t.dataset.wlPick != null) return picker(); if (t.dataset.wlReset != null && ST.c) { delete ST.o[ST.c]; save(); form(); } });
  const change = e => { const t = e.target; if (!t.dataset || !t.dataset.wl) return; const b = cur(); if (!b) return; const p = t.dataset.wl; let redo = false;
    if (p === 'lvrank') { const a = t.value.split(':'); b.lv = +a[0]; b.rank = +a[1]; }
    else if (p === 'wlvrank') { const a = t.value.split(':'); b.weapon.lv = +a[0]; b.weapon.rank = +a[1]; }
    else if (p === 'nodes') b.nodes = num(t.value, 0, 8, 8);
    else if (p === 'weapon.id') { b.weapon.id = D.S.weapons[t.value] ? t.value : ''; Object.keys(b.sw).forEach(k => { if (k.indexOf('w:') === 0) delete b.sw[k]; }); }
    else if (p === 'weapon.r') b.weapon.r = num(t.value, 1, 5, 1);
    else if (p.indexOf('forte.') === 0) { const k = p.slice(6); if (RC.FORTE.includes(k)) b.forte[k] = num(t.value, 1, 10, 1); }
    else if (p.indexOf('echoes.') === 0) { const a = p.split('.'), e = b.echoes[+a[1]]; if (!e) return; if (a[2] === 'cost') { e.cost = [1, 3, 4].includes(+t.value) ? +t.value : 0; if (!e.cost || !((D.S.echo.main['cost' + e.cost] || {})[e.main])) e.main = ''; redo = true; } else if (a[2] === 'main') e.main = e.cost && (D.S.echo.main['cost' + e.cost] || {})[t.value] ? t.value : ''; else if (a[2] === 'lv') e.lv = num(t.value, 0, 25, 25); }
    else if (p.indexOf('subs.') === 0) { const k = p.slice(5); if (RC.SUBS.includes(k)) { const v = num(t.value, 0, 99999, 0); if (v) b.subs[k] = v; else delete b.subs[k]; } }
    else if (p.indexOf('extra.') === 0) { const k = p.slice(6); if (/^[a-z_]{2,40}$/.test(k)) { const v = num(t.value, 0, 99999, 0); if (v) b.extra[k] = v; else delete b.extra[k]; } }
    else if (p.indexOf('sets.') === 0) { const a = p.split('.'), i = +a[1]; if (i !== 0 && i !== 1) return; while (b.sets.length <= i) b.sets.push({ id: '', n: 0 }); const x = b.sets[i];
      if (a[2] === 'id') { x.id = D.SON && D.SON.sets[t.value] ? t.value : ''; const P = pcs(x.id); x.n = x.id ? (i === 0 ? P[P.length - 1] : P[0]) : 0; Object.keys(b.sw).forEach(k => { if (!b.sets.some(q => q.id && k.indexOf(q.id + ':') === 0)) delete b.sw[k]; }); } else if (a[2] === 'n') { const P = pcs(x.id); x.n = P.includes(+t.value) ? +t.value : (P[0] || 0); } redo = true; }
    else if (p.indexOf('sw.') === 0) { const k = p.slice(3); if (!/^[a-z0-9-]{1,60}:\d{1,2}$/.test(k) && !/^w:\d{1,2}$/.test(k)) return; const v = t.type === 'checkbox' ? (t.checked ? 1 : 0) : num(t.value, 0, 9, 0); if (v) b.sw[k] = v; else delete b.sw[k]; }
    else if (p === 'enemy.lv') b.enemy.lv = num(t.value, 1, 120, 90);
    else if (p === 'enemy.res') b.enemy.res = t.value === '' ? 10 : num(t.value, -100, 200, 10);
    save(); if (redo) form(); else out(); };
  el.addEventListener('change', change); el.addEventListener('input', e => { if (e.target.tagName === 'INPUT') change(e); });
}
window.PPWuwaBuildLabUI = { page, after, _fromRoster: fromRoster };
})();
