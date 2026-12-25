/* PawPixl: Genshin Farming Planner (/genshin/planner), in My Companion.
   Pick characters and a goal; see every material still needed to get there, added together, and where it comes from.
   Where they are now comes from My Roster (ascension from the saved level, the three talent levels).
   Costs come only from the published game data files (content/genshin/db/c/<id>.json: cost.a = the six ascensions,
   cost.t = each talent level), added up the same way the Farming page's material calculator adds them. Nothing is invented.
   Stated on the page because they are not counted: character EXP books, weapons (the site has no weapon cost data),
   and the Traveler (their talents use different books per element).
   Genshin only: reads no WuWa data and changes nothing in My Roster. "What I have" is kept on this device (pp.genshin.planner). */
(function (root, f) { const api = f(); if (typeof module === 'object' && module.exports) module.exports = api; else root.PPGenshinPlanner = api; })(this, function () {
'use strict';
const PKEY = 'pp.genshin.planner';
const CAPS = [20, 40, 50, 60, 70, 80, 90];           /* the level cap of ascension phase 0..6 */
const TAL = ['Normal Attack', 'Elemental Skill', 'Elemental Burst'], TALS = ['Attack', 'Skill', 'Burst'];
const GROUPS = [['talent', 'Talent books'], ['weekly', 'Weekly boss drops'], ['boss', 'Boss drops'], ['gem', 'Ascension gems'], ['local', 'Local specialties'], ['other', 'Enemy drops and other']];

/* ---------- the sums (pure, tested without a browser) ---------- */
/* ascension phase (0-6) from a roster level like '70' or '70+'; an exact phase saved by an import wins */
function phaseOf(lv, exact) { if (exact != null && exact >= 0 && exact <= 6) return exact; const s = String(lv == null ? '' : lv), n = parseInt(s, 10); if (!isFinite(n)) return 0; if (n >= 90) return 6; const i = CAPS.findIndex(c => n <= c); return Math.max(0, Math.min(6, (i < 0 ? 6 : i) + (/\+$/.test(s) ? 1 : 0))); }
function nowOf(r) { r = r || {}; const t = Array.isArray(r.t) ? r.t : []; return { asc: phaseOf(r.lv, r.x && r.x.a), t: [0, 1, 2].map(i => Math.max(1, Math.min(10, +t[i] || 1))), known: { lv: r.lv != null || !!(r.x && r.x.a != null), t: t.some(x => x != null) } }; }
/* what one character still needs to go from `now` to `goal` = { asc: 0-6, t: [1-10 x3] }; cost = the character file's cost */
function need(cost, now, goal) { const T = {}, out = { items: T, mora: 0, ok: !!(cost && cost.a && cost.t), done: false }; if (!out.ok) return out;
  const add = L => (L || []).forEach(([k, n]) => { if (k === 'mora') out.mora += n; else T[k] = (T[k] || 0) + n; });
  for (let i = now.asc; i < goal.asc; i++) add(cost.a[i]);
  [0, 1, 2].forEach(k => { for (let l = now.t[k]; l < goal.t[k]; l++) add(cost.t[l - 1]); });
  out.done = !out.mora && !Object.keys(T).length; return out; }
function total(rows) { const T = {}; let mora = 0; rows.forEach(x => { mora += x.need.mora; Object.keys(x.need.items).forEach(id => { const t = T[id] = T[id] || { id, q: 0, who: {} }; t.q += x.need.items[id]; t.who[x.id] = x.need.items[id]; }); }); return { items: T, mora }; }

/* ---------- the page ---------- */
let C = null, D = null, ST = null, COST = {};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en-US');
function load() { let s = {}; try { s = JSON.parse(localStorage.getItem(PKEY) || '{}') || {}; } catch (e) {} return { sel: s.sel && typeof s.sel === 'object' ? s.sel : {}, have: s.have && typeof s.have === 'object' ? s.have : {} }; }
function save() { try { localStorage.setItem(PKEY, JSON.stringify(ST)); } catch (e) {} }
const DEF = () => ({ asc: 6, t: [8, 8, 8] }); /* level 8 is the site's talent goal; anyone can pick higher */
const goalOf = id => { const g = ST.sel[id] || {}, d = DEF(); return { asc: g.asc >= 0 && g.asc <= 6 ? g.asc : d.asc, t: [0, 1, 2].map(i => Array.isArray(g.t) && g.t[i] >= 1 && g.t[i] <= 10 ? g.t[i] : d.t[i]) }; };
const mine = id => C.roster()[C.rosKey(id)] || null;
const face = c => C.face(c.n, c.el, 'sm');
async function cost(id) { if (COST[id] === undefined) { try { COST[id] = (await C.get('db/c/' + encodeURIComponent(id) + '.json')).cost || null; } catch (e) { COST[id] = null; } } return COST[id]; }

async function page(ctx) {
  C = ctx; const [X, CH] = await Promise.all([C.all(), C.chars()]);
  D = { M: X.M.list, MX: Object.fromEntries(X.M.list.map(m => [m.id, m])), DOM: X.D.list, B: X.B.list, WK: new Set(X.B.list.filter(b => b.k === 'weekly').map(b => b.id)), C: CH.list.slice().sort((a, b) => C.N(a).localeCompare(C.N(b))), CX: Object.fromEntries(CH.list.map(c => [c.id, c])) };
  ST = load(); Object.keys(ST.sel).forEach(id => { if (!D.CX[id]) delete ST.sel[id]; });
  /* arriving with ?c=<character>: they join the plan */
  { let c = ''; try { c = new URLSearchParams(location.search).get('c') || ''; } catch (e) {} if (/^[a-z0-9-]{1,60}$/.test(c) && D.CX[c] && !ST.sel[c]) { ST.sel[c] = DEF(); save(); } }
  await Promise.all(Object.keys(ST.sel).map(cost));
  C.meta('Genshin Farming Planner · what to farm for your characters', 'Pick your Genshin Impact characters and a goal. See every ascension and talent material you still need, added together, and where to get it. Free, from the game data.');
  return '<section class="ww-plan gp-plan"><div class="shead"><div><div class="eyebrow">Genshin Impact</div><h1 class="disp" style="font-size:clamp(40px,6vw,64px)">Farming Planner</h1><p class="muted" style="margin:6px 0 0">Pick who you’re building and how far. See exactly what is left to farm.</p></div></div><div id="gpl"></div></section>';
}
function src(m, today) {
  if (m.dom && m.dom.length) { const d0 = D.DOM.find(x => x.id === m.dom[0]), on = !m.days.length || m.days.includes(today); return (d0 ? '<a href="/genshin/domains/' + esc(d0.id) + '" data-link data-nt>' + esc(C.N(d0)) + '</a> · ' : '') + '<span style="white-space:nowrap">' + (m.days.length ? m.days.map(x => C.tt(x).slice(0, 3)).join(' / ') : C.tt('Every day')) + '</span>' + (on ? ' <b class="ftoday">' + C.tt('Open today') + '</b>' : ''); }
  if (m.boss && m.boss.length) { const first = m.boss.find(id => !D.WK.has(id)) || m.boss[0], b = D.B.find(x => x.id === first); return b ? '<a href="/genshin/bosses/' + esc(b.id) + '" data-link data-nt>' + esc(C.N(b)) + '</a>' + (m.boss.length > 1 ? ' <span>+' + (m.boss.length - 1) + '</span>' : '') : ''; }
  const s = ((m._t && m._t.src) || m.src || [])[0]; return s ? '<span data-nt>' + esc(s) + '</span>' : ''; }
/* ascension gems drop from many bosses, so they get their own group; a drop is 'weekly' only when every boss that gives it is a weekly boss */
const grp = m => /Talent/.test(m.ty || '') && (m.dom || []).length ? 'talent' : /Ascension Material/.test(m.ty || '') ? 'gem' : (m.boss || []).length ? ((m.boss || []).every(b => D.WK.has(b)) ? 'weekly' : 'boss') : /Local/.test(m.ty || '') ? 'local' : 'other';
function card(it, many, today) { const m = D.MX[it.id] || {}, have = Math.max(0, +ST.have[it.id] || 0), left = Math.max(0, it.q - have), who = Object.keys(it.who);
  return '<div class="citem wp-item' + (left ? '' : ' ok') + '" data-wp-row="' + esc(it.id) + '"><a href="/genshin/materials/' + esc(it.id) + '" data-link>' + C.ic(m.ic, m.r, '') + '</a><div><b><span class="cn">' + (left ? '×' + num(left) : '✓') + '</span> <a href="/genshin/materials/' + esc(it.id) + '" data-link data-nt>' + esc(C.N(m) || it.id) + '</a></b>'
    + '<small>' + src(m, today) + (many ? '<span class="wp-whos" title="' + esc(who.map(w => C.N(D.CX[w]) + ' ' + num(it.who[w])).join(', ')) + '">' + who.slice(0, 4).map(w => face(D.CX[w])).join('') + '</span>' : '') + '</small></div>'
    + '<label class="wp-have" title="Type how many you already have"><span>Have</span><input type="number" min="0" inputmode="numeric" data-wp-h="' + esc(it.id) + '" value="' + (have || '') + '" placeholder="0" aria-label="How many ' + esc(C.N(m)) + ' you have"></label></div>'; }
function draw() {
  const el = $('gpl'); if (!el) return; const sel = Object.keys(ST.sel).filter(id => D.CX[id]).sort((a, b) => C.N(D.CX[a]).localeCompare(C.N(D.CX[b]))), today = C.day();
  const rows = sel.map(id => { const now = nowOf(mine(id)), g = goalOf(id); return { id, now, g, need: need(COST[id], now, g) }; });
  const ascSel = (id, v) => '<select data-wp-g="' + esc(id) + ':asc">' + CAPS.map((c, i) => '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>Level ' + c + (i ? '' : ' (no ascension)') + '</option>').join('') + '</select>';
  const tSel = (id, i, v) => '<select data-wp-g="' + esc(id) + ':t' + i + '">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => '<option value="' + n + '"' + (n === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>';
  let h = '<div class="panel" style="padding:18px"><div class="eyebrow" style="margin-bottom:4px">Who are you building?</div><p class="muted" style="font-size:12.5px;margin:0 0 4px">' + (sel.length ? 'Click a portrait to change the character. Where they are now comes from My Roster.' : 'Choose a character to start. Where they are now comes from My Roster.') + '</p>'
    + rows.map(x => { const c = D.CX[x.id], k = x.now.known, trav = /traveler/i.test(c.n);
      const nowT = [k.lv ? 'Level cap ' + CAPS[x.now.asc] : 'level not saved', k.t ? 'Talents ' + x.now.t.join(' / ') : 'talents not saved'].join(' · ');
      return '<div class="wp-res"><button type="button" class="wp-port" data-wp-pick="' + esc(x.id) + '" title="Change the character" aria-label="Change the character, now ' + esc(C.N(c)) + '">' + face(c) + '<span>Change</span></button>'
        + '<div class="wp-body"><div class="wp-who"><div><b data-nt>' + esc(C.N(c)) + '</b><small class="muted">Now: ' + esc(nowT) + ' · <a href="/genshin/roster?c=' + esc(x.id) + '" data-link>Edit in My Roster</a></small>' + (k.lv && k.t ? '' : '<small class="wp-warn">Anything not saved is counted from the start.</small>') + (x.need.ok ? (x.need.done ? '<small class="wp-done">Already at this goal ✓</small>' : '') : '<small class="wp-warn">' + (trav ? 'The Traveler isn’t supported yet: their talents use different books for each element.' : 'No cost data for this character yet.') + '</small>') + '</div><button type="button" class="wp-x" data-wp-t="' + esc(x.id) + '" aria-label="Remove ' + esc(C.N(c)) + '">Remove</button></div>'
        + '<div class="cform"><label><span>Level goal</span>' + ascSel(x.id, x.g.asc) + '</label>' + TAL.map((t, i) => '<label><span>' + esc(C.tt(t)) + ' goal</span>' + tSel(x.id, i, x.g.t[i]) + '</label>').join('') + '</div></div></div>'; }).join('')
    + '<button type="button" class="wp-addb" data-wp-pick=""><span class="wp-plus" aria-hidden="true">+</span><span>' + (sel.length ? 'Add another character' : 'Choose a character') + '</span></button>'
    + (sel.length > 1 ? '<div class="wp-short"><span class="muted">Set everyone to</span><button type="button" class="btn" data-wp-all="6,10">Level 90 · talents 10</button><button type="button" class="btn" data-wp-all="6,9">Level 90 · talents 9</button><button type="button" class="btn" data-wp-all="5,8">Level 80 · talents 8</button><button type="button" class="btn" data-wp-all="5,6">Level 80 · talents 6</button></div>' : '') + '</div>';
  if (!sel.length) { el.innerHTML = h; el._rows = []; el._T = { items: {}, mora: 0 }; return; }
  const T = total(rows.filter(x => x.need.ok)), mats = Object.values(T.items).filter(it => D.MX[it.id]), many = sel.length > 1;
  let list = ''; GROUPS.forEach(([g, title]) => { const L = mats.filter(x => grp(D.MX[x.id]) === g).sort((a, b) => ((D.MX[b.id].r || 0) - (D.MX[a.id].r || 0)) || C.N(D.MX[a.id]).localeCompare(C.N(D.MX[b.id]))); if (L.length) list += '<h3 class="wp-g">' + title + '</h3><div class="cgrid">' + L.map(it => card(it, many, today)).join('') + '</div>'; });
  const leftN = mats.filter(it => it.q > (+ST.have[it.id] || 0)).length;
  h += '<div class="panel" id="wp-out" style="padding:18px;margin-top:14px"><div class="eyebrow" style="margin-bottom:4px">What you still need</div><p class="muted" style="font-size:12.5px;margin:0">Exact totals from the game data for ascension and talents. Character EXP books and weapons aren’t counted.</p>'
    + (mats.length || T.mora ? '<div class="ctot"><span class="cmora">' + C.ic('UI_ItemIcon_202', 3, 'xs') + '<b>' + num(T.mora) + '</b> <span>Mora</span></span><span class="muted" id="wp-sum">' + (leftN ? leftN + ' material' + (leftN === 1 ? '' : 's') + ' to farm' : 'You have everything ✓') + '</span></div>' + list
      : '<p class="wp-done" style="margin:14px 0 0">Everyone you picked is already at their goal ✓</p>')
    + '<div class="wp-acts"><button type="button" class="btn" id="wp-copy">Copy as a list</button><button type="button" class="btn" id="wp-clear">Clear what I have</button><a class="btn" href="/genshin/farm" data-link>What’s open today</a><span class="muted" id="wp-msg" role="status" aria-live="polite"></span></div>'
    + '<p class="muted wp-note">Type what you already have on any card and it’s remembered on this device. Nothing here changes My Roster.</p></div>';
  el.innerHTML = h; el._rows = rows; el._T = T;
}
let PICK = null;
function picker(forId) {
  PICK = forId || ''; let d = $('wp-dlg'); if (!d) { d = document.createElement('dialog'); d.id = 'wp-dlg'; d.className = 'wp-dlg'; document.body.appendChild(d); }
  const q = (d._q || '').trim().toLowerCase(), ok = c => !q || C.N(c).toLowerCase().includes(q) || c.n.toLowerCase().includes(q), own = c => (mine(c.id) || {}).o === 1, A = D.C.filter(c => own(c) && ok(c)), R = D.C.filter(c => !own(c) && ok(c));
  const it = c => '<button type="button" class="wp-opt" data-wp-set="' + esc(c.id) + '"' + (ST.sel[c.id] && c.id !== PICK ? ' disabled title="Already in your plan"' : '') + (c.id === PICK ? ' aria-current="true"' : '') + '>' + face(c) + '<span data-nt>' + esc(C.N(c)) + '</span></button>';
  const grid = (A.length ? '<h3 class="wp-g" style="margin-top:6px">Your characters</h3><div class="wp-opts">' + A.map(it).join('') + '</div>' : '') + (R.length ? '<h3 class="wp-g">' + (A.length ? 'Everyone else' : 'All characters') + '</h3><div class="wp-opts">' + R.map(it).join('') + '</div>' : '') || '<p class="muted">Nothing matches.</p>';
  if (d.open && $('wp-dlg-g')) { $('wp-dlg-g').innerHTML = grid; return; }
  d.innerHTML = '<div class="wp-dlg-h"><b>' + (PICK ? 'Change the character' : 'Choose a character') + '</b><input type="search" id="wp-dlg-q" placeholder="Search" aria-label="Search characters" value="' + esc(d._q || '') + '"><button type="button" class="btn" id="wp-dlg-x">Close</button></div><div id="wp-dlg-g">' + grid + '</div>';
  if (!d.open) d.showModal(); const qi = $('wp-dlg-q'); qi.oninput = () => { d._q = qi.value; picker(PICK); }; $('wp-dlg-x').onclick = () => d.close();
  d.onclick = async e => { if (e.target === d) return d.close(); const b = e.target.closest('[data-wp-set]'); if (!b || b.disabled) return; const id = b.dataset.wpSet; if (PICK && PICK !== id) { ST.sel[id] = Object.assign({}, ST.sel[PICK] || DEF()); delete ST.sel[PICK]; } else if (!ST.sel[id]) ST.sel[id] = DEF(); d._q = ''; d.close(); await cost(id); save(); draw(); };
}
function after() {
  const el = $('gpl'); if (!el || !D) return; draw();
  el.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.wpPick != null) return picker(b.dataset.wpPick);
    if (b.dataset.wpT) { delete ST.sel[b.dataset.wpT]; save(); return draw(); }
    if (b.dataset.wpAll) { const [a, t] = b.dataset.wpAll.split(',').map(Number); Object.keys(ST.sel).forEach(id => { ST.sel[id] = { asc: a, t: [t, t, t] }; }); save(); return draw(); }
    if (b.id === 'wp-clear') { ST.have = {}; save(); return draw(); }
    if (b.id === 'wp-copy') { const T = el._T, L = Object.values(T.items).filter(it => D.MX[it.id]).map(it => { const left = Math.max(0, it.q - (+ST.have[it.id] || 0)); return left ? left.toLocaleString('en-US') + ' × ' + D.MX[it.id].n : ''; }).filter(Boolean);
      const txt = 'Genshin farming list (' + (el._rows || []).map(x => D.CX[x.id].n).join(', ') + ')\n' + (T.mora ? T.mora.toLocaleString('en-US') + ' Mora\n' : '') + (L.join('\n') || 'Nothing left to farm.') + '\npawpixl.com/genshin/planner';
      try { await navigator.clipboard.writeText(txt); $('wp-msg').textContent = 'Copied. Paste it anywhere.'; } catch (x) { $('wp-msg').textContent = 'Copying is blocked in this browser.'; } } });
  el.addEventListener('change', e => { const t = e.target; if (!t.dataset.wpG) return; const [id, k] = t.dataset.wpG.split(':'), g = goalOf(id); if (k === 'asc') g.asc = +t.value; else g.t[+k.slice(1)] = +t.value; ST.sel[id] = g; save(); draw(); });
  /* typing what you have updates that card in place, so the box keeps its focus */
  el.addEventListener('input', e => { const t = e.target; if (!t.dataset.wpH) return; const id = t.dataset.wpH, v = Math.max(0, Math.floor(+t.value || 0)); if (v) ST.have[id] = v; else delete ST.have[id]; save();
    const T = el._T, row = t.closest('.wp-item'), it = T.items[id], left = Math.max(0, (it ? it.q : 0) - v); if (row) { row.classList.toggle('ok', !left); const b = row.querySelector('.cn'); if (b) b.textContent = left ? '×' + num(left) : '✓'; }
    const n = Object.values(T.items).filter(x => D.MX[x.id] && x.q > (+ST.have[x.id] || 0)).length, sm = $('wp-sum'); if (sm) sm.textContent = n ? n + ' material' + (n === 1 ? '' : 's') + ' to farm' : 'You have everything ✓'; });
}
return { page, after, need, nowOf, phaseOf, total, CAPS };
});
