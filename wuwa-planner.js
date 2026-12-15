/* PawPixl: WuWa Farming Planner (/wuwa/planner).
   Pick Resonators and a goal; see every material still needed to get there and where it comes from.
   Where they are now comes from My WuWa Roster (pp.wuwa.roster). Costs come only from the published game data files
   (content/wuwa/db/resonators/<id>.json: ascension stages, skill levels, stat nodes, Inherent Skills, EXP per level).
   Nothing is invented. Three things are stated on the page because they are not exact:
     - a Resonator with nothing saved in the roster is counted from level 1;
     - stat nodes are counted lowest tier first (the roster stores how many are unlocked, not which);
     - Shell Credits spent on levelling are not in the game files; that part is an estimate and is shown apart.
   A weapon and a set of Echoes can be added per Resonator. Both are counted new (weapon level 1 to 90, five 5-star Echoes
   level 0 to 25 with every sub-stat tuned), with the same game tables and sums the build guide uses (db/weapons.json,
   db/echo-rules.json). Energy Cores and Sealed Tubes are shown as 'about', because fodder gives EXP back.
   WuWa only: reads no Genshin data. "What I have" is kept on this device (pp.wuwa.planner). */
(function (root, f) { const api = f(); if (typeof module === 'object' && module.exports) module.exports = api; else root.PPWuwaPlanner = api; })(this, function () {
'use strict';
const KEY = 'pp.wuwa.roster', PKEY = 'pp.wuwa.planner';
const CAPS = [20, 40, 50, 60, 70, 80, 90];
const FKEY = { basic: 'Basic Attack', skill: 'Resonance Skill', forte: 'Forte Circuit', liberation: 'Resonance Liberation', intro: 'Intro Skill' };
const FLAB = { basic: 'Basic', skill: 'Skill', forte: 'Forte', liberation: 'Liberation', intro: 'Intro' };
const COIN_PER_EXP = 0.35;   /* the same estimate the build card uses; not in the game files */
const GROUPS = [['boss', 'Boss drops'], ['weekly', 'Weekly boss drops'], ['collectible', 'Collectibles'], ['enemy', 'Enemy drops'], ['forte', 'Forte and weapon materials'], ['gear', 'Weapon and Echo upgrades'], ['other', 'Other']];
const ECHO_N = 5;

/* ---------- the sums (pure, tested without a browser) ---------- */
const add = (T, items, who) => { (items || []).forEach(it => { const x = T[it.id] = T[it.id] || { id: it.id, q: 0, who: {} }; x.q += it.q; if (who) x.who[who] = (x.who[who] || 0) + it.q; }); };
/* where a Resonator is now, from the roster entry (missing parts start from the beginning) */
function nowOf(r) { r = r || {}; const lv = r.lv == null ? 1 : r.lv, asc = r.asc == null ? Math.max(0, CAPS.findIndex(c => lv <= c)) : r.asc, forte = {}; Object.keys(FKEY).forEach(k => { forte[k] = (r.forte && r.forte[k]) || 1; });
  return { lv, asc, forte, stat: (r.nodes && r.nodes.stat) || 0, inherent: (r.nodes && r.nodes.inherent) || 0, known: { lv: r.lv != null, forte: !!(r.forte && Object.keys(r.forte).length), nodes: !!(r.nodes && (r.nodes.stat != null || r.nodes.inherent != null)) } }; }
/* what is still needed to take one Resonator from `now` to `goal` = { level, forte, nodes } */
function need(F, now, goal) {
  const L = (F && F.levels) || null, T = {}, out = { items: T, exp: 0, ok: !!L, done: false };
  if (!L) return out;
  (L.ascension || []).forEach(s => { if (s.stage > now.asc && s.fromCap < goal.level) add(T, s.items); });
  (L.exp || []).forEach(x => { if (x.level > now.lv && x.level <= goal.level) out.exp += x.exp; });
  Object.keys(FKEY).forEach(k => { ((L.skills || {})[FKEY[k]] || []).forEach(st => { if (st.level > now.forte[k] && st.level <= goal.forte) add(T, st.items); }); });
  if (goal.nodes) { const N = (L.statNodes || []).slice().sort((a, b) => a.tier - b.tier); N.slice(Math.min(now.stat, N.length)).forEach(n => add(T, n.items)); (L.inherent || []).slice().sort((a, b) => a.n - b.n).slice(Math.min(now.inherent, (L.inherent || []).length)).forEach(n => add(T, n.items)); }
  out.done = !Object.keys(T).length && !out.exp; return out;
}
/* a new weapon, level 1 to 90: its own ascension list, EXP as Premium Energy Cores, and the Shell Credits for levelling */
function weaponNeed(W, U) { if (!W || !U) return []; const out = (W.asc || []).map(x => ({ id: x.id, q: x.q })), exp = (U.weaponExpToMaxByLevelId || {})[String(W.levelId)] || (U.weaponExpToMax || {})[String(W.r)] || 0, per = (U.weaponExpItems || {})['premium-energy-core'];
  if (exp && per) out.push({ id: 'premium-energy-core', q: Math.ceil(exp / per) }); const coin = Math.round(exp * (U.weaponLevelCoinPer1000Exp || 0) / 1000); if (coin) out.push({ id: 'shell-credit', q: coin }); return out; }
/* n new 5-star Echoes, level 0 to 25, every sub-stat tuned */
function echoNeed(U, n) { if (!U || !n) return []; const E = (U.echoExpToMax || {})['5'], Tn = (U.echoTuning || {})['5'], per = (U.echoExpItems || {})['premium-sealed-tube'], out = [];
  if (E && per) out.push({ id: 'premium-sealed-tube', q: Math.ceil(n * E.exp / per) }); if (Tn) out.push({ id: Tn.item || 'premium-tuner', q: n * Tn.slots * Tn.perSlot });
  const coin = (E ? Math.round(n * E.exp * (U.echoLevelCoinPer1000Exp || 0) / 1000) : 0) + (Tn ? n * Tn.slots * (((U.echoTuneCoin || {})['5']) || 0) : 0); if (coin) out.push({ id: 'shell-credit', q: coin }); return out; }
/* several Resonators together: one list, with who needs how much */
function total(list) { const T = {}; let exp = 0; list.forEach(x => { Object.values(x.need.items).forEach(it => { const t = T[it.id] = T[it.id] || { id: it.id, q: 0, who: {} }; t.q += it.q; t.who[x.id] = it.q; }); exp += x.need.exp; }); return { items: T, exp }; }

/* ---------- the page ---------- */
let C = null, D = null, ST = null, FACTS = {};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const $ = id => document.getElementById(id);
const num = n => Math.round(n).toLocaleString('en-US');
const clean = n => String(n || '').replace(/^"|"$/g, '');
function roster() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); return (j && j.resonators) || {}; } catch (e) { return {}; } }
function load() { let s = {}; try { s = JSON.parse(localStorage.getItem(PKEY) || '{}') || {}; } catch (e) {} return { sel: s.sel && typeof s.sel === 'object' ? s.sel : {}, have: s.have && typeof s.have === 'object' ? s.have : {} }; }
function save() { (window.PPEv||function(){})('plan:edit'); try { localStorage.setItem(PKEY, JSON.stringify(ST)); } catch (e) {} }
const tools = () => '<nav class="pp-tools" aria-label="Your tools"><a href="/wuwa/roster" data-link>My Roster</a><a href="/wuwa/teams" data-link>My Teams</a><a href="/wuwa/create" data-link>Graphics</a><a href="/wuwa/planner" data-link aria-current="page">Planner</a>' + (window.PPWuwaLabOn && window.PPWuwaLabOn() ? '<a href="/wuwa/buildlab" data-link>Build Lab <small class=\"pp-tag\">Beta</small></a>' + '<a href=\"/wuwa/teamlab\" data-link class=\"pp-soon\">Team Lab <small class=\"pp-tag\">Soon</small></a>' : '') + '</nav>';
const head = id => { const u = C.headSrc(id, D.A); return u ? '<img src="' + esc(u) + '" alt="" loading="lazy">' : '<span class="wp-ph">' + esc((D.RX[id] || { n: '?' }).n[0]) + '</span>'; };
const mpic = id => D.A['mats/' + id] ? '<img src="' + esc(C.B + 'art/mats/' + id + '.webp') + '" alt="" loading="lazy">' : '<span class="wp-ph">' + esc(clean((D.MX[id] || { n: '?' }).n)[0]) + '</span>';
const goalOf = id => Object.assign({ level: 90, forte: 10, nodes: true, weapon: '', echoes: false }, ST.sel[id] || {});

async function page(ctx) {
  C = ctx; const [R, M, A, SRC, W, ER] = await Promise.all([C.db('resonators'), C.db('materials'), C.art(), C.get('db/material-sources.json').catch(() => ({ list: [] })), C.db('weapons'), C.get('db/echo-rules.json').catch(() => null)]);
  D = { R: R.slice().sort((a, b) => a.n.localeCompare(b.n)), RX: Object.fromEntries(R.map(r => [r.id, r])), MX: Object.fromEntries(M.map(m => [m.id, m])), A, SX: Object.fromEntries((SRC.list || []).map(x => [x.id, x.sources || []])), W: W || [], WX: Object.fromEntries((W || []).map(w => [w.id, w])), U: (ER && ER.upgrade) || null };
  ST = load(); Object.keys(ST.sel).forEach(id => { if (!D.RX[id]) delete ST.sel[id]; });
  /* arriving from a guide (/wuwa/planner?c=lily): that Resonator joins the plan */
  { let c = ''; try { c = new URLSearchParams(location.search).get('c') || ''; } catch (e) {} if (/^[a-z0-9-]{1,60}$/.test(c) && D.RX[c] && !ST.sel[c]) { ST.sel[c] = { level: 90, forte: 10, nodes: true }; save(); } }
  await Promise.all(Object.keys(ST.sel).map(facts));
  C.theme(); C.nav('roster'); C.meta('WuWa Farming Planner · what to farm for your Resonators', 'Pick your Wuthering Waves Resonators and a goal. See every material you still need and where to get it. Free, from the game data.');
  return tools() + '<section class="ww-plan"><div class="shead"><div><div class="eyebrow">Wuthering Waves</div><h1 class="disp" style="font-size:clamp(40px,6vw,64px)">Farming Planner</h1><p class="muted" style="margin:6px 0 0">Pick who you’re building and how far. See exactly what is left to farm.</p></div></div><div id="wpl"></div></section>';
}
async function facts(id) { if (FACTS[id] === undefined) { try { FACTS[id] = await C.get('db/resonators/' + id + '.json'); } catch (e) { FACTS[id] = null; } } return FACTS[id]; }

/* The look is the Genshin Farming page's: a big page title, panels with small eyebrow titles, labelled selects (cform),
   a totals line (ctot) and a grid of material cards (cgrid / citem) with rarity-coloured icon tiles. */
const mtile = (id, cls) => C.dbic ? C.dbic(D.A, 'mats/' + id, (D.MX[id] || {}).q || 3, cls || 'sm') : mpic(id);
function card(it, T) {
  const m = D.MX[it.id] || {}, have = Math.max(0, +ST.have[it.id] || 0), left = Math.max(0, it.q - have), src = (D.SX[it.id] || []).slice().sort((a, b) => (/synth/.test(a.k) ? 1 : 0) - (/synth/.test(b.k) ? 1 : 0))[0], who = Object.keys(it.who), many = Object.keys(ST.sel).length > 1;
  return '<div class="citem wp-item' + (left ? '' : ' ok') + '" data-wp-row="' + esc(it.id) + '" data-q="' + it.q + '"><a href="/wuwa/materials/' + esc(it.id) + '" data-link>' + mtile(it.id) + '</a><div><b><span class="cn">' + (left ? '×' + num(left) : '✓') + '</span> <a href="/wuwa/materials/' + esc(it.id) + '" data-link data-nt>' + esc(clean(m.n) || it.id) + '</a></b>'
    + '<small>' + (src ? '<span data-nt>' + esc(src.n) + '</span>' : '') + (many ? '<span class="wp-whos" title="' + esc(who.map(w => D.RX[w].n + ' ' + num(it.who[w])).join(', ')) + '">' + who.slice(0, 4).map(head).join('') + '</span>' : '') + '</small></div>'
    + '<label class="wp-have" title="Type how many you already have"><span>Have</span><input type="number" min="0" inputmode="numeric" data-wp-h="' + esc(it.id) + '" value="' + (have || '') + '" placeholder="0" aria-label="How many ' + esc(clean(m.n)) + ' you have"></label></div>';
}
function draw() {
  const el = $('wpl'); if (!el) return; const RO = roster(), sel = Object.keys(ST.sel).filter(id => D.RX[id]).sort((a, b) => D.RX[a].n.localeCompare(D.RX[b].n));
  const rows = sel.map(id => { const now = nowOf(RO[id]), g = goalOf(id), F = FACTS[id], nd = need(F, now, g); if (g.weapon && !D.WX[g.weapon]) g.weapon = '';
    if (nd.ok && D.U) { const ex = (g.weapon ? weaponNeed(D.WX[g.weapon], D.U) : []).concat(g.echoes ? echoNeed(D.U, ECHO_N) : []); if (ex.length) { add(nd.items, ex); nd.done = false; nd.gear = true; } }
    return { id, now, g, need: nd, F }; });
  const wpSel = (id, v) => { const r = D.RX[id], mine = (RO[id] || {}).weapon, L = D.W.filter(w => w.wt === r.wt && (w.asc || []).length).sort((a, b) => (b.r - a.r) || a.n.localeCompare(b.n)); return '<select data-wp-g="' + esc(id) + ':weapon"><option value="">Leave out</option>' + L.map(w => '<option value="' + esc(w.id) + '"' + (w.id === v ? ' selected' : '') + '>' + esc(w.n) + ' (' + w.r + '★)' + (w.id === mine ? ' · yours' : '') + '</option>').join('') + '</select>'; };
  const ecSel = (id, v) => '<select data-wp-g="' + esc(id) + ':echoes"><option value="0"' + (v ? '' : ' selected') + '>Leave out</option><option value="1"' + (v ? ' selected' : '') + '>' + ECHO_N + ' new Echoes, maxed</option></select>';
  const lvSel = (id, v) => '<select data-wp-g="' + esc(id) + ':level">' + CAPS.slice(1).map(c => '<option value="' + c + '"' + (c === v ? ' selected' : '') + '>Level ' + c + '</option>').join('') + '</select>', ftSel = (id, v) => '<select data-wp-g="' + esc(id) + ':forte">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(c => '<option value="' + c + '"' + (c === v ? ' selected' : '') + '>' + c + '</option>').join('') + '</select>', ndSel = (id, v) => '<select data-wp-g="' + esc(id) + ':nodes"><option value="1"' + (v ? ' selected' : '') + '>All of them</option><option value="0"' + (v ? '' : ' selected') + '>Leave out</option></select>';
  /* one portrait per Resonator: click it to change who it is; one button adds another */
  let h = '<div class="panel" style="padding:18px"><div class="eyebrow" style="margin-bottom:4px">Who are you building?</div><p class="muted" style="font-size:12.5px;margin:0 0 4px">' + (sel.length ? 'Click a portrait to change the Resonator. Where they are now comes from My Roster.' : 'Choose a Resonator to start. Where they are now comes from My Roster.') + '</p>'
    + rows.map(x => { const r = D.RX[x.id], k = x.now.known, f = x.now.forte;
      const nowT = [k.lv ? 'Level ' + x.now.lv : 'level not saved', k.forte ? 'Forte ' + Object.keys(FKEY).map(q => f[q]).join(' / ') : 'Forte not saved', k.nodes ? x.now.stat + ' of 8 nodes, ' + x.now.inherent + ' of 2 Inherent' : 'nodes not saved'].join(' · ');
      return '<div class="wp-res"><button type="button" class="wp-port" data-wp-pick="' + esc(x.id) + '" title="Change the Resonator" aria-label="Change the Resonator, now ' + esc(r.n) + '">' + head(x.id) + '<span>Change</span></button>'
        + '<div class="wp-body"><div class="wp-who"><div><b data-nt>' + esc(r.n) + '</b><small class="muted">Now: ' + esc(nowT) + ' · <a href="/wuwa/roster" data-link>Edit in My Roster</a></small>' + (k.lv && k.forte && k.nodes ? '' : '<small class="wp-warn">Anything not saved is counted from the start.</small>') + (x.need.ok ? (x.need.done ? '<small class="wp-done">Already at this goal ✓</small>' : '') : '<small class="wp-warn">No cost data for this Resonator yet.</small>') + '</div><button type="button" class="wp-x" data-wp-t="' + esc(x.id) + '" aria-label="Remove ' + esc(r.n) + '">Remove</button></div>'
        + '<div class="cform"><label><span>Level goal</span>' + lvSel(x.id, x.g.level) + '</label><label><span>Forte goal</span>' + ftSel(x.id, x.g.forte) + '</label><label><span>Stat nodes and Inherent Skills</span>' + ndSel(x.id, x.g.nodes) + '</label>' + (D.U ? '<label><span>Weapon (new, to level 90)</span>' + wpSel(x.id, x.g.weapon) + '</label><label><span>Echoes (level 25, tuned)</span>' + ecSel(x.id, x.g.echoes) + '</label>' : '') + '</div></div></div>'; }).join('')
    + '<button type="button" class="wp-addb" data-wp-pick=""><span class="wp-plus" aria-hidden="true">+</span><span>' + (sel.length ? 'Add another Resonator' : 'Choose a Resonator') + '</span></button>'
    + (sel.length > 1 ? '<div class="wp-short"><span class="muted">Set everyone to</span><button type="button" class="btn" data-wp-all="90,10,1">Level 90 · Forte 10 · all nodes</button><button type="button" class="btn" data-wp-all="80,8,1">Level 80 · Forte 8</button><button type="button" class="btn" data-wp-all="70,6,0">Level 70 · Forte 6 · no nodes</button></div>' : '') + '</div>';
  if (!sel.length) { el.innerHTML = h; el._rows = []; el._T = { items: {}, exp: 0 }; return; }
  const T = total(rows.filter(x => x.need.ok)), items = Object.values(T.items), credit = items.find(x => x.id === 'shell-credit'), mats = items.filter(x => x.id !== 'shell-credit');
  const pot = Object.values(D.MX).filter(m => m.group === 'exp' && m.exp).sort((a, b) => b.exp - a.exp)[0], lvCoin = Math.round(T.exp * COIN_PER_EXP), cq = credit ? credit.q : 0;
  const ORD = { boss: 0, weekly: 1, collectible: 2, enemy: 3, forte: 4, gear: 5 }, grp = id => { let g = (D.MX[id] || {}).group; if (g === 'weapon-exp' || g === 'echo-upgrade') g = 'gear'; return ORD[g] != null ? g : 'other'; };
  const gear = rows.some(x => x.need.gear);
  let list = '';
  GROUPS.forEach(([g, title]) => { const L = mats.filter(x => grp(x.id) === g).sort((a, b) => (((D.MX[b.id] || {}).q || 0) - ((D.MX[a.id] || {}).q || 0)) || clean((D.MX[a.id] || {}).n).localeCompare(clean((D.MX[b.id] || {}).n))); if (L.length) list += '<h3 class="wp-g">' + title + '</h3><div class="cgrid">' + L.map(it => card(it, T)).join('') + '</div>'; });
  const leftN = mats.filter(it => it.q > (+ST.have[it.id] || 0)).length;
  h += '<div class="panel" id="wp-out" style="padding:18px;margin-top:14px"><div class="eyebrow" style="margin-bottom:4px">What you still need</div><p class="muted" style="font-size:12.5px;margin:0">Exact totals from the game data for ascension, Forte levels, stat nodes and Inherent Skills.' + (gear ? ' A weapon or Echoes you add are counted as new. Energy Cores and Sealed Tubes are “about”: feeding spare weapons and Echoes gives EXP back.' : ' Add a weapon or Echoes on any Resonator to count those too.') + '</p>'
    + (mats.length || cq || T.exp ? '<div class="ctot"><span class="cmora">' + mtile('shell-credit', 'xs') + '<b>' + num(cq) + '</b> <span>Shell Credits</span></span>'
      + (T.exp && pot ? '<span class="cmora">' + mtile(pot.id, 'xs') + '<b>' + num(Math.ceil(T.exp / pot.exp)) + '</b> <span data-nt>' + esc(clean(pot.n)) + '</span></span>' : '')
      + '<span class="muted" id="wp-sum">' + (leftN ? leftN + ' material' + (leftN === 1 ? '' : 's') + ' to farm' : 'You have everything ✓') + '</span></div>'
      + (lvCoin ? '<p class="muted" style="font-size:12.5px;margin:-4px 0 10px">Levelling also costs about ' + num(lvCoin) + ' Shell Credits. That part is an estimate: the game files don’t list it.</p>' : '') + list
      : '<p class="wp-done" style="margin:14px 0 0">Everyone you picked is already at their goal ✓</p>')
    + '<div class="wp-acts"><button type="button" class="btn" id="wp-copy">Copy as a list</button><button type="button" class="btn" id="wp-clear">Clear what I have</button><span class="muted" id="wp-msg" role="status" aria-live="polite"></span></div>'
    + '<p class="muted wp-note">Type what you already have on any card and it’s remembered on this device. Stat nodes are counted lowest tier first, because My Roster saves how many are unlocked, not which.</p></div>';
  el.innerHTML = h; el._rows = rows; el._T = T;
}
/* the Resonator picker: yours first, then everyone else, with a search box */
let PICK = null;
function picker(forId) {
  PICK = forId || ''; let d = $('wp-dlg'); if (!d) { d = document.createElement('dialog'); d.id = 'wp-dlg'; d.className = 'wp-dlg'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
  const RO = roster(), q = (d._q || '').trim().toLowerCase(), ok = r => !q || r.n.toLowerCase().includes(q), mine = D.R.filter(r => (RO[r.id] || {}).own === 'own' && ok(r)), rest = D.R.filter(r => (RO[r.id] || {}).own !== 'own' && ok(r));
  const it = r => '<button type="button" class="wp-opt" data-wp-set="' + esc(r.id) + '"' + (ST.sel[r.id] && r.id !== PICK ? ' disabled title="Already in your plan"' : '') + (r.id === PICK ? ' aria-current="true"' : '') + '>' + head(r.id) + '<span data-nt>' + esc(r.n) + '</span></button>';
  const grid = (mine.length ? '<h3 class="wp-g" style="margin-top:6px">Your Resonators</h3><div class="wp-opts">' + mine.map(it).join('') + '</div>' : '') + (rest.length ? '<h3 class="wp-g">' + (mine.length ? 'Everyone else' : 'All Resonators') + '</h3><div class="wp-opts">' + rest.map(it).join('') + '</div>' : '') || '<p class="muted">Nothing matches.</p>';
  if (d.open && $('wp-dlg-g')) { $('wp-dlg-g').innerHTML = grid; return; }
  d.innerHTML = '<div class="wp-dlg-h"><b>' + (PICK ? 'Change the Resonator' : 'Choose a Resonator') + '</b><input type="search" id="wp-dlg-q" placeholder="Search" aria-label="Search Resonators" value="' + esc(d._q || '') + '"><button type="button" class="btn" id="wp-dlg-x">Close</button></div><div id="wp-dlg-g">' + grid + '</div>';
  if (!d.open) d.showModal(); const qi = $('wp-dlg-q'); qi.oninput = () => { d._q = qi.value; picker(PICK); }; $('wp-dlg-x').onclick = () => d.close();
  d.onclick = async e => { if (e.target === d) return d.close(); const b = e.target.closest('[data-wp-set]'); if (!b || b.disabled) return; const id = b.dataset.wpSet; if (PICK && PICK !== id) { ST.sel[id] = Object.assign({}, ST.sel[PICK] || { level: 90, forte: 10, nodes: true }, { weapon: '' }); delete ST.sel[PICK]; } else if (!ST.sel[id]) ST.sel[id] = { level: 90, forte: 10, nodes: true }; d._q = ''; d.close(); await facts(id); save(); draw(); };
}
function after() {
  const el = $('wpl'); if (!el) return; draw();
  el.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.wpPick != null) return picker(b.dataset.wpPick);
    if (b.dataset.wpT) { const id = b.dataset.wpT; if (ST.sel[id]) delete ST.sel[id]; else { ST.sel[id] = { level: 90, forte: 10, nodes: true }; await facts(id); } save(); return draw(); }
    if (b.dataset.wpAll) { const [l, f, n] = b.dataset.wpAll.split(',').map(Number); Object.keys(ST.sel).forEach(id => { ST.sel[id] = Object.assign(goalOf(id), { level: l, forte: f, nodes: !!n }); }); save(); return draw(); }
    if (b.id === 'wp-clear') { ST.have = {}; save(); return draw(); }
    if (b.id === 'wp-copy') { const T = el._T, L = Object.values(T.items).filter(it => it.id !== 'shell-credit').map(it => { const left = Math.max(0, it.q - (+ST.have[it.id] || 0)); return left ? left.toLocaleString('en-US') + ' × ' + clean((D.MX[it.id] || {}).n || it.id) : ''; }).filter(Boolean);
      const txt = 'WuWa farming list (' + (el._rows || []).map(x => D.RX[x.id].n).join(', ') + ')\n' + (L.join('\n') || 'Nothing left to farm.') + '\npawpixl.com/wuwa/planner';
      try { await navigator.clipboard.writeText(txt); $('wp-msg').textContent = 'Copied. Paste it anywhere.'; } catch (x) { $('wp-msg').textContent = 'Copying is blocked in this browser.'; } } });
  el.addEventListener('change', async e => { const t = e.target;
    if (t.dataset.wpG) { const [id, k] = t.dataset.wpG.split(':'); ST.sel[id] = goalOf(id); ST.sel[id][k] = k === 'nodes' || k === 'echoes' ? t.value === '1' : k === 'weapon' ? t.value : +t.value; save(); return draw(); } });
  /* typing what you have updates that card in place, so the box keeps its focus */
  el.addEventListener('input', e => { const t = e.target; if (!t.dataset.wpH) return; const id = t.dataset.wpH, v = Math.max(0, Math.floor(+t.value || 0)); if (v) ST.have[id] = v; else delete ST.have[id]; save();
    const T = el._T, row = t.closest('.wp-item'), it = T.items[id], left = Math.max(0, (it ? it.q : 0) - v); if (row) { row.classList.toggle('ok', !left); const b = row.querySelector('.cn'); if (b) b.textContent = left ? '×' + num(left) : '✓'; }
    const n = Object.values(T.items).filter(x => x.id !== 'shell-credit' && x.q > (+ST.have[x.id] || 0)).length, sm = $('wp-sum'); if (sm) sm.textContent = n ? n + ' material' + (n === 1 ? '' : 's') + ' to farm' : 'You have everything ✓'; });
}
return { page, after, need, nowOf, total, weaponNeed, echoNeed, CAPS, COIN_PER_EXP };
});
