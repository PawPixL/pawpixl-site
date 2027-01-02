/* PawPixl: My WuWa Roster and My WuWa Teams pages (/wuwa/roster, /wuwa/teams).
   Same markup, classes and behaviour as My Genshin Roster (pp-tools, ros-h, rv tabs, ros-f filters, rc cards with the
   ownership circle, the cv character view, wp-c weapon tiles), with WuWa data only. Saved on this device under its own key
   (pp.wuwa.roster); account sync is a later checkpoint. Rules and the file format live in wuwa-roster-core.js. No damage maths. */
(function () {
'use strict';
const RC = window.PPWuwaRoster, KEY = 'pp.wuwa.roster', UNDO = 'pp.wuwa.roster.undo';
let C = null, X = null, DOC = null, D = null, TAB = 'res', F = { q: '', el: '', wt: '', show: 'all', rar: '' }, WT = 'Broadblade', WF = { q: '', rar: '', show: 'all' }, ECOST = 4, EF = { q: '', show: 'all' }, OPENW = '', OPENE = '', ED = null, PENDING = null;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const $ = id => document.getElementById(id);
const RAR = { 5: ['#a8692f', '#e0a54e'], 4: ['#6b4f9e', '#a681d6'], 3: ['#3d6c99', '#6aa6d6'], 2: ['#3f7a5b', '#6fb48d'], 1: ['#5c636e', '#8b939e'] };
const EL2 = { Glacio: ['#3aa8ff', '#a9dcff'], Fusion: ['#ff6a3d', '#ffb08a'], Electro: ['#a066ff', '#d3b6ff'], Aero: ['#2fd3a8', '#9ff0d8'], Spectro: ['#e7c13c', '#fff0a8'], Havoc: ['#d0457f', '#f2a0c4'] };
const WTS = ['Broadblade', 'Sword', 'Pistols', 'Gauntlets', 'Rectifier'];
const OWNL = { own: 'Owned', not: 'Not owned', unk: 'Not marked' }, OWNI = { own: '✓', not: '✕', unk: '?' };
function load() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); return j ? RC.clean(j, X) : RC.blank(); } catch (e) { return RC.blank(); } }
let SAVET = 0;
function save(msg) { DOC = RC.clean(DOC, X); DOC.updated = new Date().toISOString(); try { localStorage.setItem(KEY, JSON.stringify(DOC)); said(msg || 'Saved on this device ✓'); } catch (e) { said('Couldn’t save on this device (storage full or blocked).', true); }
  if (SYNC === 'on') { const m = mark(); setMark(m && m.u === UID ? m.at : '', true); clearTimeout(UPT); UPT = setTimeout(push, 1500); } }
/* ---------- account sync: the roster is always saved on this device first; when the player is signed in it is also kept in
   their PawPixl account (table wuwa_roster, their own row only). Nothing is ever replaced without the player choosing:
   if the device and the account hold different rosters and it isn't clear which is newer, both are kept until they pick. ---------- */
const SYNCK = 'pp.wuwa.roster.sync';
let ACC = null, UID = null, SYNC = 'off', UPT = 0, REMOTE = null, REDRAW = null;
const bare = d => { const o = RC.clean(d, X); delete o.updated; return JSON.stringify(o); };
const isEmpty = d => !Object.keys(d.resonators).length && !d.weapons.length && !d.echoes.length && !d.teams.length && !d.builds.length;
const mark = () => { try { return JSON.parse(localStorage.getItem(SYNCK) || 'null'); } catch (e) { return null; } };
const setMark = (at, dirty) => { try { localStorage.setItem(SYNCK, JSON.stringify({ u: UID, at: at || '', dirty: !!dirty })); } catch (e) {} };
const counts = d => { const o = Object.keys(d.resonators).filter(id => d.resonators[id].own === 'own').length; return o + ' Resonator' + (o === 1 ? '' : 's') + ' owned, ' + d.weapons.length + ' weapon' + (d.weapons.length === 1 ? '' : 's') + ', ' + d.echoes.length + ' Echo' + (d.echoes.length === 1 ? '' : 'es') + ', ' + d.teams.length + ' team' + (d.teams.length === 1 ? '' : 's'); };
function note(k) {
  const n = $('rosNote'); if (!n) return;
  n.innerHTML = SYNC === 'on' ? 'Signed in: your WuWa roster is kept in your PawPixl account and on this device. It stays separate from your Genshin roster.'
    : k === 'err' ? 'Couldn’t reach your account just now, so changes are saved on this device only. Use <b>Download my data</b> to keep a copy.'
    : SYNC === 'conflict' ? 'Changes are saved on this device only until you choose below.'
    : 'Your WuWa roster is kept on this device, separate from your Genshin roster. Free and optional: <a href="/account" data-link>sign in</a> to keep it in your PawPixl account on every device. Use <b>Download my data</b> to keep a copy.';
  const e = document.querySelector('.ww-ros .ros-h .eyebrow, .ww-teams .ros-h .eyebrow'); if (e) e.textContent = SYNC === 'on' ? 'Saved in your account' : 'Saved on this device';
}
async function push() {
  if (SYNC !== 'on' || !ACC) return;
  try { const at = await ACC.save(RC.clean(DOC, X)); setMark(at, false); said('Saved to your account ✓'); }
  catch (e) { said('Saved on this device. Couldn’t reach your account; it will try again on your next change.', true); }
}
function adopt(doc, at, msg) {
  if (!isEmpty(DOC)) { try { localStorage.setItem(UNDO, JSON.stringify({ at: Date.now(), doc: DOC })); } catch (e) {} }
  DOC = RC.clean(doc, X); try { localStorage.setItem(KEY, JSON.stringify(DOC)); } catch (e) {} SYNC = 'on'; setMark(at, false); REMOTE = null; const b = $('rosSync'); if (b) b.innerHTML = ''; note(); if (REDRAW) REDRAW(); said(msg || 'Loaded from your account ✓');
}
function conflictUI() {
  const b = $('rosSync'); if (!b || !REMOTE) return; let when = ''; try { when = new Date(REMOTE.at).toLocaleString(); } catch (e) {}
  b.innerHTML = '<div class="panel ros-imp" role="alert"><h3 style="margin:0 0 6px">Two different rosters</h3><p class="muted">This device and your account hold different WuWa rosters. Nothing has been changed. Choose which to keep.</p>'
    + '<p style="margin:6px 0"><b>This device:</b> ' + esc(counts(DOC)) + '<br><b>Your account:</b> ' + esc(counts(REMOTE.doc)) + (when ? ' <small class="muted">(saved ' + esc(when) + ')</small>' : '') + '</p>'
    + '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn go" data-wsync="merge">Combine them</button><button type="button" class="btn" data-wsync="local">Keep this device’s roster</button><button type="button" class="btn" data-wsync="remote">Use my account’s roster</button></div>'
    + '<p class="muted" style="font-size:12.5px;margin:8px 0 0">Combine keeps everything on this device and adds whatever is only in your account. Whichever you pick, the other copy can be put back with Undo on this device.</p></div>';
}
async function resolve(how) {
  if (SYNC !== 'conflict' || !REMOTE) return; const R = REMOTE;
  if (how === 'remote') return adopt(R.doc, R.at, 'Now using your account’s roster ✓');
  try { localStorage.setItem(UNDO, JSON.stringify({ at: Date.now(), doc: how === 'merge' ? DOC : R.doc })); } catch (e) {}
  if (how === 'merge') DOC = RC.apply(DOC, R.doc, 'add', null, X);
  SYNC = 'on'; REMOTE = null; $('rosSync').innerHTML = ''; DOC = RC.clean(DOC, X); try { localStorage.setItem(KEY, JSON.stringify(DOC)); } catch (e) {} note(); if (REDRAW) REDRAW(); await push();
}
async function syncStart(redraw) {
  REDRAW = redraw; ACC = (C && C.account) || null; SYNC = 'off'; REMOTE = null; note(); if (!ACC) return;
  try { UID = await ACC.user(); } catch (e) { UID = null; } if (!UID) return;
  let row; try { row = await ACC.load(); } catch (e) { return note('err'); }
  if (!$('rosNote')) return; const m = mark(), mine = !!m && m.u === UID;
  if (!row) { SYNC = 'on'; note(); if (!isEmpty(DOC)) await push(); else setMark('', false); return; }
  const rem = RC.clean(row.data, X);
  if (bare(rem) === bare(DOC)) { SYNC = 'on'; setMark(row.updated_at, false); return note(); }
  if (isEmpty(DOC) && !(mine && m.dirty)) return adopt(rem, row.updated_at);
  if (mine && m.at === row.updated_at) { SYNC = 'on'; note(); return push(); }       /* the account has not changed since this device last saved to it */
  if (mine && !m.dirty) return adopt(rem, row.updated_at);                              /* changed on another device, nothing unsaved here */
  SYNC = 'conflict'; REMOTE = { doc: rem, at: row.updated_at }; note(); conflictUI();
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-wsync]'); if (b) resolve(b.dataset.wsync); });
function said(t, bad) { const s = $('rosSaved'); if (!s) return; s.textContent = t; s.classList.toggle('bad', !!bad); clearTimeout(SAVET); SAVET = setTimeout(() => { if ($('rosSaved')) $('rosSaved').textContent = ''; }, 2600); }
const art = (p, cls, alt) => D.A[p] ? '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + C.B + 'art/' + p + '.webp" alt="' + esc(alt || '') + '" loading="lazy" onerror="this.remove()">' : '';
const head = id => C.headSrc(id, D.A) || (D.A['res/' + id + '-art'] ? C.B + 'art/res/' + id + '-art.webp' : '');
const rv = id => DOC.resonators[id] || {};
const own = id => rv(id).own || 'unk';
const wName = w => (X.W[w.id] || {}).n || w.id, eName = e => (X.E[e.id] || {}).n || e.id, sName = s => (X.S[s] || {}).n || s;
async function setup(ctx) {
  C = ctx; const [R, W, E, S, rules, G, A, REL] = await Promise.all([C.db('resonators'), C.db('weapons'), C.db('echoes'), C.db('sonata'), C.get('db/echo-rules.json').catch(() => ({})), C.guides(), C.art(), C.get('db/relations.json').catch(() => ({}))]);
  X = RC.index({ resonators: R, weapons: W, echoes: E, sonata: S, rules }); D = { R: R.slice().sort((a, b) => a.n.localeCompare(b.n)), W, E, S, G, A, REL }; DOC = load();
}

/* ---------- My Roster ---------- */
async function page(ctx) {
  await setup(ctx); C.theme(); C.nav('roster'); C.meta('My WuWa Roster', 'The Resonators, weapons and Echoes you own, so PawPixl guides and teams fit your account.');
  const und = (() => { try { return !!localStorage.getItem(UNDO); } catch (e) { return false; } })();
  return tools('roster') + '<section class="ros ww-ros" id="ros" data-mode="edit"><div class="ros-h"><div><div class="eyebrow">Saved on this device</div><h1 class="disp" style="font-size:40px;margin:8px 0 4px">My Roster</h1><p class="muted" id="rosSum"></p></div>'
    + '<div class="ros-tools"><span class="ros-saved" id="rosSaved" role="status" aria-live="polite"></span><a class="btn" href="/wuwa/teams" data-link>My Teams</a><a class="btn" href="/wuwa/create" data-link>Make a card</a><button class="btn" type="button" data-wr="imp" title="A PawPixl WuWa roster file">Import</button><button class="btn" type="button" data-wr="help">Help me get my file</button><button class="btn" type="button" data-wr="export">Download my data</button>' + (und ? '<button class="btn" type="button" data-wr="undo" title="Put the roster back the way it was before the last import">Undo last import</button>' : '') + '<input type="file" id="wrFile" accept=".json,application/json" hidden></div></div>'
    + '<div id="rosSync"></div><div id="rosImp"></div><p class="ros-note" id="rosNote"></p>'
    + '<div class="ros-steps" id="rosSteps"></div>'
    + '<div class="rv" role="tablist" aria-label="Your collection">' + [['res', 'Resonators', 'wrN1'], ['weap', 'Weapons', 'wrN2'], ['echo', 'Echoes', 'wrN3']].map(([k, t, n]) => '<button type="button" role="tab" data-wrv="' + k + '" id="wrv-' + k + '" aria-selected="' + (TAB === k) + '" tabindex="' + (TAB === k ? 0 : -1) + '">' + t + '<b id="' + n + '">0</b></button>').join('') + '</div>'
    + '<div id="wrPanel" role="tabpanel"></div></section><div id="rosEdHost"></div>';
}
const tools = cur => '<nav class="pp-tools" aria-label="Your tools"><a href="/wuwa/roster" data-link' + (cur === 'roster' ? ' aria-current="page"' : '') + '>My Roster</a><a href="/wuwa/teams" data-link' + (cur === 'teams' ? ' aria-current="page"' : '') + '>My Teams</a>' + (window.PPWuwaLabOn && window.PPWuwaLabOn() ? '<a href="/wuwa/buildlab" data-link>Build Lab <small class=\"pp-tag\">Beta</small></a>' + '<a href=\"/wuwa/teamlab\" data-link>Team Lab <small class=\"pp-tag\">Beta</small></a>' : '') + '<a href="/wuwa/planner" data-link>Planner</a><a href="/wuwa/create" data-link>Cards</a></nav>';
function summary() {
  const ids = Object.keys(DOC.resonators), o = ids.filter(id => own(id) === 'own'), ch = o.filter(id => rv(id).chain > 0).length, built = o.filter(id => rv(id).weapon || (rv(id).echoes || []).length).length;
  if ($('rosSum')) $('rosSum').textContent = o.length + ' of ' + D.R.length + ' Resonators owned' + (ch ? ' · ' + ch + ' with Resonance Chains' : '') + (o.length ? ' · ' + built + ' with gear saved' : '');
  if ($('wrN1')) { $('wrN1').textContent = o.length; $('wrN2').textContent = DOC.weapons.length; $('wrN3').textContent = DOC.echoes.length; }
  if ($('rosSteps')) $('rosSteps').innerHTML = '<ol><li class="' + (o.length ? 'ok' : '') + '">Mark the Resonators you own</li><li class="' + (built ? 'ok' : '') + '">Add their weapons and Echoes (“edit details”)</li><li class="' + (DOC.teams.length ? 'ok' : '') + '"><a href="/wuwa/teams" data-link>Save a team</a></li></ol>';
}
function panel() {
  const P = $('wrPanel'); if (!P) return; summary();
  document.querySelectorAll('[data-wrv]').forEach(b => { const on = b.dataset.wrv === TAB; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  if (TAB === 'res') P.innerHTML = resPanel(); else if (TAB === 'weap') P.innerHTML = weapPanel(); else P.innerHTML = echoPanel();
  wirePanel(P);
}
function resPanel() {
  return '<div class="ros-f"><input type="search" id="wrQ" placeholder="Search Resonators" aria-label="Search Resonators" value="' + esc(F.q) + '"><div class="ros-el" role="group" aria-label="Attribute">' + C.ELS.map(e => '<button data-wrel="' + e + '" aria-pressed="' + (F.el === e) + '" title="' + e + '" style="--c:' + C.WEL[e] + '">' + e + '</button>').join('') + '</div>'
    + '<select id="wrWt" aria-label="Weapon"><option value="">All weapons</option>' + WTS.map(w => '<option' + (F.wt === w ? ' selected' : '') + '>' + w + '</option>').join('') + '</select>'
    + '<select id="wrRar" aria-label="Rarity"><option value="">All rarities</option><option value="5"' + (F.rar === '5' ? ' selected' : '') + '>5★</option><option value="4"' + (F.rar === '4' ? ' selected' : '') + '>4★</option></select>'
    + '<select id="wrShow" aria-label="Show">' + [['all', 'Everyone'], ['own', 'Owned'], ['not', 'Not owned'], ['unk', 'Not sure yet'], ['fav', 'Favorites'], ['wish', 'Wishlist']].map(([v, t]) => '<option value="' + v + '"' + (F.show === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>'
    + '<p class="ros-hint muted">Tap a Resonator to open their build and details. Use the small circle on a card to mark whether you own them.</p><div class="ros-g" id="rosG">' + grid() + '</div>';
}
function grid() {
  const q = F.q.trim().toLowerCase();
  const L = D.R.filter(r => (!F.el || r.el === F.el) && (!F.wt || r.wt === F.wt) && (!F.rar || String(r.r) === F.rar) && (!q || r.n.toLowerCase().includes(q))
    && (F.show === 'all' || (F.show === 'fav' ? rv(r.id).fav : F.show === 'wish' ? rv(r.id).wish : own(r.id) === F.show)));
  const mine = L.filter(r => own(r.id) === 'own').sort((a, b) => (rv(b.id).fav ? 1 : 0) - (rv(a.id).fav ? 1 : 0) || a.n.localeCompare(b.n)), rest = L.filter(r => own(r.id) !== 'own');
  return L.length ? (mine.length ? '<div class="rc-big" id="rosMine">' + mine.map(cell).join('') + '</div>' : '') + (rest.length ? (mine.length ? '<h3 class="rc-h">Everyone else <small>Tap to open</small></h3>' : '') + '<div class="rc-sm">' + rest.map(cell).join('') + '</div>' : '') : '<p class="muted">No Resonators match.</p>';
}
function cell(r) {
  const x = rv(r.id), o = own(r.id), c = EL2[r.el] || ['#556', '#99a'], rr = RAR[r.r] || RAR[4], src = head(r.id), built = x.weapon || (x.echoes || []).length;
  return '<div class="rc-cell" data-cell="' + esc(r.id) + '"><button class="rc ' + o + '" data-wid="' + esc(r.id) + '" style="--r0:' + rr[0] + ';--r1:' + rr[1] + ';--e0:' + c[0] + ';--e1:' + c[1] + '" aria-label="' + esc(r.n + ', ' + OWNL[o].toLowerCase() + (o === 'own' ? ', S' + (x.chain || 0) + (x.lv ? ', level ' + x.lv : '') : '')) + '">'
    + '<span class="rc-ic" data-i="' + esc(r.n[0]) + '">' + (src ? '<img src="' + src + '" alt="" loading="lazy" width="96" height="96" onerror="this.remove()"' + (C.headSrc(r.id, D.A) ? '' : ' class="ww-art"') + '>' : '') + '</span>' + (o === 'own' ? '<span class="rc-el" title="' + r.el + '" aria-hidden="true"></span>' : '')
    + '<span class="rc-n">' + esc(r.n) + '</span>' + (o === 'own' ? '<span class="rc-m">' + (x.lv ? '<i>Lv ' + x.lv + '</i>' : '') + (built ? '' : '<i class="todo">No build yet</i>') + '</span><span class="rc-b">S' + (x.chain || 0) + '</span>' : '') + (x.fav ? '<span class="rc-fav" aria-hidden="true">★</span>' : '') + '</button>'
    + '<button type="button" class="rc-own ' + o + '" data-wown="' + esc(r.id) + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(r.n + ': ' + OWNL[o] + '. Change') + '" title="' + OWNL[o] + ' (tap to change)"><span aria-hidden="true">' + OWNI[o] + '</span></button></div>';
}
function setRes(id, patch) {
  const r = Object.assign({}, DOC.resonators[id] || {}, patch, { at: Date.now() });
  if (RC.roverShared(id) && ('own' in patch || 'lv' in patch || 'asc' in patch)) Object.keys(X.R).filter(RC.roverShared).forEach(k => { if (k === id) return; const o = Object.assign({}, DOC.resonators[k] || {}); ['own', 'lv', 'asc'].forEach(f => { if (f in patch) o[f] = patch[f]; }); DOC.resonators[k] = o; });
  DOC.resonators[id] = r; save();
}

/* ---------- Weapons: the Genshin weapon catalogue, with copies (level, ascension, rank) ---------- */
function weapPanel() {
  const q = WF.q.trim().toLowerCase(), count = id => DOC.weapons.filter(w => w.id === id).length;
  const L = D.W.filter(w => w.wt === WT && (!WF.rar || (WF.rar === '3' ? w.r <= 3 : String(w.r) === WF.rar)) && (!q || w.n.toLowerCase().includes(q)) && (WF.show === 'all' || (WF.show === 'own' ? count(w.id) : !count(w.id)))).sort((a, b) => b.r - a.r || a.n.localeCompare(b.n));
  return '<div class="wp-cats" role="tablist" aria-label="Weapon type">' + WTS.map(t => '<button type="button" role="tab" data-wwt="' + t + '" aria-selected="' + (WT === t) + '"><span>' + t + '</span><b>' + DOC.weapons.filter(w => (X.W[w.id] || {}).wt === t).length + '</b></button>').join('') + '</div>'
    + '<div class="wp-f"><input type="search" id="wwQ" placeholder="Search ' + WT.toLowerCase() + 's" aria-label="Search weapons" value="' + esc(WF.q) + '"><div class="wp-rar" role="group" aria-label="Rarity">' + [['5', '5★'], ['4', '4★'], ['3', '3★ and under']].map(([v, t]) => '<button type="button" data-wwr="' + v + '" aria-pressed="' + (WF.rar === v) + '">' + t + '</button>').join('') + '</div><div class="wp-seg" role="group" aria-label="Show">' + [['own', 'Owned'], ['all', 'All'], ['unk', 'Not added']].map(([v, t]) => '<button type="button" data-wws="' + v + '" aria-pressed="' + (WF.show === v) + '">' + t + '</button>').join('') + '</div></div>'
    + '<p class="wp-hint"><span>Tap a weapon you own to add a copy, then set its level and rank. Add another copy if you have more than one.</span></p>'
    + '<div class="wp-g" id="wpG">' + L.map(w => { const n = count(w.id), rr = RAR[w.r] || RAR[3]; return '<div class="wp-c ' + (n ? 'own' : 'unk') + (OPENW === w.id ? ' open' : '') + '" data-w="' + esc(w.id) + '" style="--r0:' + rr[0] + ';--r1:' + rr[1] + '"><button type="button" class="wp-t" data-wwp="' + esc(w.id) + '" aria-label="' + esc(w.n + ', ' + w.r + '-star' + (n ? ', ' + n + ' cop' + (n === 1 ? 'y' : 'ies') + ' added' : ', not added') + '. Tap to ' + (n ? 'open' : 'add a copy')) + '"><span class="wp-ic">' + art('weapons/' + w.id, '', '') + '<span class="wp-mk" aria-hidden="true"></span><span class="wp-rr" aria-hidden="true">' + '★'.repeat(w.r) + '</span>' + (n > 1 ? '<span class="ww-cnt">×' + n + '</span>' : '') + '</span><span class="wp-n">' + esc(w.n) + '</span></button></div>'; }).join('') + (L.length ? '' : '<p class="muted">No weapons match.</p>') + '</div>'
    + (OPENW ? weapCopies(OPENW) : '');
}
function weapCopies(id) {
  const W = X.W[id], L = DOC.weapons.filter(w => w.id === id);
  return '<div class="panel ww-copies" id="wpEd"><div class="row" style="gap:10px;align-items:center">' + art('weapons/' + id, 'ww-ci', '') + '<div style="flex:1"><b>' + esc(W.n) + '</b><br><small class="muted">' + W.r + '★ ' + esc(W.wt) + ' · ' + L.length + ' cop' + (L.length === 1 ? 'y' : 'ies') + '</small></div><button type="button" class="ibtn" data-wwx="1" aria-label="Close">✕</button></div>'
    + L.map(w => { const h = RC.holder(DOC, 'w', w.uid); return '<div class="ww-copy" data-wu="' + esc(w.uid) + '"><label>Level <input type="number" min="1" max="90" data-wk="lv" value="' + w.lv + '"></label><label>Ascension <select data-wk="asc">' + [0, 1, 2, 3, 4, 5, 6].map(a => '<option value="' + a + '"' + (w.asc === a ? ' selected' : '') + '>' + a + ' (to Lv ' + RC.ASC_CAP[a] + ')</option>').join('') + '</select></label><label>Rank <select data-wk="rank">' + [1, 2, 3, 4, 5].map(r => '<option value="' + r + '"' + (w.rank === r ? ' selected' : '') + '>R' + r + '</option>').join('') + '</select></label><label class="ros-fav"><input type="checkbox" data-wk="planned"' + (w.planned ? ' checked' : '') + '> Planned (not owned yet)</label><small class="muted">' + (h ? 'Equipped by ' + esc((X.R[h] || {}).n) : 'Not equipped') + '</small><button type="button" class="mini del" data-wdel="' + esc(w.uid) + '">Remove this copy</button></div>'; }).join('')
    + '<button type="button" class="btn" data-wadd="' + esc(id) + '">Add another copy</button></div>';
}

/* ---------- Echoes: catalogue by cost, each copy with rarity, level, Sonata set, main stat and substats ---------- */
function echoPanel() {
  const q = EF.q.trim().toLowerCase(), count = id => DOC.echoes.filter(e => e.id === id).length;
  const L = D.E.filter(e => e.cost === ECOST && (!q || e.n.toLowerCase().includes(q)) && (EF.show === 'all' || (EF.show === 'own' ? count(e.id) : !count(e.id)))).sort((a, b) => a.n.localeCompare(b.n));
  return '<div class="wp-cats" role="tablist" aria-label="Echo cost">' + [4, 3, 1].map(c => '<button type="button" role="tab" data-wec="' + c + '" aria-selected="' + (ECOST === c) + '"><span>' + c + '-cost</span><b>' + DOC.echoes.filter(e => e.cost === c).length + '</b></button>').join('') + '</div>'
    + '<div class="wp-f"><input type="search" id="weQ" placeholder="Search ' + ECOST + '-cost Echoes" aria-label="Search Echoes" value="' + esc(EF.q) + '"><div class="wp-seg" role="group" aria-label="Show">' + [['own', 'Owned'], ['all', 'All'], ['unk', 'Not added']].map(([v, t]) => '<button type="button" data-wes="' + v + '" aria-pressed="' + (EF.show === v) + '">' + t + '</button>').join('') + '</div></div>'
    + '<p class="wp-hint"><span>Tap an Echo you own to add it, then set its Sonata set, main stat and substats. Each copy is its own Echo, even when two look the same.</span></p>'
    + '<div class="wp-g" id="weG">' + L.map(e => { const n = count(e.id); return '<div class="wp-c ' + (n ? 'own' : 'unk') + (OPENE === e.id ? ' open' : '') + '" data-e="' + esc(e.id) + '" style="--r0:' + RAR[5][0] + ';--r1:' + RAR[5][1] + '"><button type="button" class="wp-t" data-wep="' + esc(e.id) + '" aria-label="' + esc(e.n + ', ' + e.cost + '-cost' + (n ? ', ' + n + ' added' : ', not added')) + '"><span class="wp-ic">' + art('echoes/' + e.id, '', '') + '<span class="wp-mk" aria-hidden="true"></span>' + (n > 1 ? '<span class="ww-cnt">×' + n + '</span>' : '') + '</span><span class="wp-n">' + esc(e.n) + '</span></button></div>'; }).join('') + (L.length ? '' : '<p class="muted">No Echoes match.</p>') + '</div>'
    + (OPENE ? echoCopies(OPENE) : '');
}
const statSel = (opts, v, k, none) => '<select data-ek="' + k + '">' + (none ? '<option value="">' + none + '</option>' : '') + opts.map(s => '<option value="' + s + '"' + (v === s ? ' selected' : '') + '>' + esc(RC.LABEL[s] || s) + '</option>').join('') + '</select>';
function echoCopies(id) {
  const E = X.E[id], L = DOC.echoes.filter(e => e.id === id), mains = X.main['cost' + E.cost] || [];
  return '<div class="panel ww-copies" id="weEd"><div class="row" style="gap:10px;align-items:center">' + art('echoes/' + id, 'ww-ci', '') + '<div style="flex:1"><b>' + esc(E.n) + '</b><br><small class="muted">' + E.cost + '-cost · can roll ' + E.sets.map(sName).map(esc).join(', ') + '</small></div><button type="button" class="ibtn" data-wex="1" aria-label="Close">✕</button></div>'
    + L.map(e => { const h = RC.holder(DOC, 'e', e.uid), P = RC.checkEcho(e, X), slots = RC.ECHO_SUB_SLOTS[e.rarity], subs = (e.subs || []).slice();
      while (subs.length < slots) subs.push({ stat: '' });
      return '<div class="ww-copy" data-eu="' + esc(e.uid) + '"><label>Rarity <select data-ek="rarity">' + [5, 4, 3, 2].map(r => '<option value="' + r + '"' + (e.rarity === r ? ' selected' : '') + '>' + r + '★</option>').join('') + '</select></label><label>Level <input type="number" min="0" max="' + RC.ECHO_MAX_LV[e.rarity] + '" data-ek="lv" value="' + e.lv + '"></label>'
        + '<label>Sonata set <select data-ek="set"><option value="">Choose…</option>' + E.sets.map(s => '<option value="' + s + '"' + (e.set === s ? ' selected' : '') + '>' + esc(sName(s)) + '</option>').join('') + '</select></label>'
        + '<label>Main stat ' + statSel(mains, (e.main || {}).stat, 'main', 'Choose…') + '</label><label>Value (as shown) <input type="number" step="0.1" min="0" data-ek="mainv" value="' + ((e.main || {}).value == null ? '' : e.main.value) + '"></label>'
        + '<div class="ww-subs"><small class="muted">Substats (' + slots + ' at ' + e.rarity + '★; values as shown in game)</small>' + subs.map((s, i) => '<div class="ww-subr">' + statSel(RC.SUBS, s.stat, 'sub' + i, '—') + '<input type="number" step="0.1" min="0" data-ek="subv' + i + '" value="' + (s.value == null ? '' : s.value) + '" aria-label="Substat value"></div>').join('') + '</div>'
        + '<label class="ros-fav"><input type="checkbox" data-ek="planned"' + (e.planned ? ' checked' : '') + '> Planned (not owned yet)</label><small class="muted">' + (h ? 'Equipped by ' + esc((X.R[h] || {}).n) : 'Not equipped') + '</small>' + (P.length ? '<small class="ros-bad">' + esc(P.join(' ')) + '</small>' : '') + '<button type="button" class="mini del" data-edel="' + esc(e.uid) + '">Remove this Echo</button></div>'; }).join('')
    + '<button type="button" class="btn" data-eadd="' + esc(id) + '">Add another ' + esc(E.n) + '</button></div>';
}

/* ---------- the character view (Genshin cv layout, with the same Quick / Standard / Advanced tabs) ---------- */
const LVS = ['1', '20', '20+', '40', '40+', '50', '50+', '60', '60+', '70', '70+', '80', '80+', '90'];
const lvOf = v => { if (!v) return {}; const n = parseInt(v, 10), plus = /\+$/.test(v), base = RC.ASC_CAP.indexOf(n); return { lv: n, asc: n === 1 ? 0 : plus ? base + 1 : base }; };
const lvStr = (lv, asc) => { if (!lv) return ''; if (lv === 1) return '1'; const k = RC.ASC_CAP.indexOf(lv); if (k >= 0) return lv + (asc > k ? '+' : ''); return String(RC.ASC_CAP.find(c => lv <= c) || 90); };
const lvSel = (r, cur) => '<select data-' + r + '="1"><option value="">–</option>' + LVS.map(v => '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + v + '</option>').join('') + '</select>';
let EDTAB = 'quick';
function openEd(id) { ED = id; drawEd(); }
function drawEd() {
  const host = $('rosEdHost'); if (!host) return; if (!ED) { host.innerHTML = ''; document.body.classList.remove('ros-open'); return; }
  const R = X.R[ED], x = rv(ED), c = EL2[R.el] || ['#556', '#99a'], g = D.G.find(q => q.id === ED), o = own(ED);
  const w = x.weapon ? DOC.weapons.find(y => y.uid === x.weapon) : null, E = (x.echoes || []).map(u => DOC.echoes.find(y => y.uid === u)).filter(Boolean), son = RC.sonataActive(x, DOC, X), P = RC.checkLoadout(x, DOC, X, ED);
  const wOpts = DOC.weapons.filter(y => (X.W[y.id] || {}).wt === R.wt && (!RC.holder(DOC, 'w', y.uid) || RC.holder(DOC, 'w', y.uid) === ED));
  const eOpts = slot => DOC.echoes.filter(y => (!RC.holder(DOC, 'e', y.uid) || RC.holder(DOC, 'e', y.uid) === ED) && (!(x.echoes || []).includes(y.uid) || (x.echoes || [])[slot] === y.uid));
  const cost = E.reduce((a, e) => a + e.cost, 0), seg = (k, v, cur, t) => '<button data-' + k + '="' + v + '" aria-pressed="' + (cur === v) + '">' + t + '</button>';
  const quick = '<div class="ros-seg">' + seg('wo', 'own', o, 'Owned') + seg('wo', 'not', o, 'Not owned') + seg('wo', 'unk', o, 'Not sure') + '</div>'
    + (RC.roverShared(ED) ? '<p class="muted" style="font-size:12.5px;margin:8px 0 0">Rover’s ownership and level are shared by every attribute. Resonance Chain, Forte and gear are set per attribute.</p>' : '')
    + (o === 'own' ? '<div class="eyebrow" style="margin:14px 0 6px">Resonance Chain</div><div class="ros-seg c">' + [0, 1, 2, 3, 4, 5, 6].map(v => seg('wch', String(v), String(x.chain || 0), 'S' + v)).join('') + '</div>' : '')
    + '<label class="ros-fav"><input type="checkbox" data-wf="fav"' + (x.fav ? ' checked' : '') + '> ★ Favorite</label><div class="ros-wish"><label class="ros-fav"><input type="checkbox" data-wf="wish"' + (x.wish ? ' checked' : '') + '> ♡ On my wishlist</label><p class="muted" style="font-size:12.5px;margin:4px 0 0">Your wishlist is separate from what you own. It’s only for planning.</p></div>';
  const std = '<div class="ros-std"><label>Level' + lvSel('wlv', lvStr(x.lv, x.asc)) + '</label>'
    + '<div class="ros-tal ww-forte">' + RC.FORTE.map(k => '<label>' + RC.FORTE_N[k] + '<select data-wfo="' + k + '"><option value="">–</option>' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => '<option' + ((x.forte || {})[k] === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>').join('') + '</div>'
    + '<label>Weapon<select data-wweap="1"><option value="">–</option>' + wOpts.map(y => '<option value="' + esc(y.uid) + '"' + (x.weapon === y.uid ? ' selected' : '') + '>' + esc(wName(y) + ' · Lv ' + y.lv + ' · R' + y.rank) + '</option>').join('') + '</select></label>' + (wOpts.length ? '' : '<p class="muted" style="font-size:12.5px;margin:-4px 0 0">No ' + esc(R.wt) + ' added yet. Add yours in the Weapons tab first.</p>')
    + '<label>Notes<textarea data-wnote="1" maxlength="500" rows="3" placeholder="Anything you want to remember">' + esc(x.note || '') + '</textarea></label></div>';
  const adv = '<div class="ros-std"><div class="ros-tal"><label>Inherent Skills<select data-wnd="inherent">' + [0, 1, 2].map(v => '<option' + (((x.nodes || {}).inherent || 0) === v ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label><label>Stat bonus nodes<select data-wnd="stat">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(v => '<option' + (((x.nodes || {}).stat || 0) === v ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label></div>'
    + '<div class="eyebrow" style="margin:6px 0 0">Echoes · cost ' + cost + ' of 12</div>' + [0, 1, 2, 3, 4].map(i => { const cur = (x.echoes || [])[i] || ''; return '<span class="row"><select data-wecho="' + i + '" style="flex:1" aria-label="Echo slot ' + (i + 1) + '"><option value="">Slot ' + (i + 1) + ': empty</option>' + eOpts(i).map(y => '<option value="' + esc(y.uid) + '"' + (cur === y.uid ? ' selected' : '') + '>' + esc(eName(y) + ' · ' + y.cost + '-cost' + (y.set ? ' · ' + sName(y.set) : '') + (y.main ? ' · ' + RC.LABEL[y.main.stat] : '')) + '</option>').join('') + '</select>' + (cur ? '<label class="ros-fav" title="Main Echo"><input type="radio" name="wmain" data-wmain="' + esc(cur) + '"' + (x.mainEcho === cur ? ' checked' : '') + '> Main</label>' : '') + '</span>'; }).join('') + (DOC.echoes.length ? '' : '<p class="muted" style="font-size:12.5px;margin:0">No Echoes added yet. Add yours in the Echoes tab first.</p>')
    + '<div class="eyebrow" style="margin:6px 0 0">Stat panel (optional, copied from the game)</div><div class="ros-tal">' + RC.PANEL.map(k => '<label>' + RC.LABEL[k] + '<input type="number" step="0.1" min="0" data-wpn="' + k + '" value="' + ((x.panel || {})[k] == null ? '' : x.panel[k]) + '"></label>').join('') + '</div><p class="muted" id="wrExploreNote" style="font-size:12.5px;margin:4px 0 0">The game’s stat screen can include exploration buffs, such as the Expedition Motorbike’s Aerial Tactics module (Enhanced Resonance: +15% or +30% Energy Regen). PawPixl doesn’t count them, so Energy Regen copied from the game may be higher than PawPixl’s.</p>'
    + (x.echoSum ? '<div class="eyebrow" style="margin:10px 0 0">Echo totals (from the Reader)</div><p class="muted" id="wrEsum" style="font-size:13px;margin:4px 0 0">' + esc(Object.keys(x.echoSum.stats || {}).filter(k => x.echoSum.stats[k]).map(k => (RC.LABEL[k] || k) + ' ' + x.echoSum.stats[k] + (/^(hp|attack|def)$/.test(k) ? '' : '%')).concat((x.echoSum.sets || []).map(s => ((X.S && X.S[s.id]) || {}).n ? X.S[s.id].n + ' (' + s.n + ')' : s.id + ' (' + s.n + ')')).join(' · ')) + '. The Build Lab uses these until you save your Echoes one by one.</p>' : '') + '</div>';
  host.innerHTML = '<div class="ros-ed cvw" id="rosEd" data-k="' + esc(ED) + '" role="dialog" aria-label="' + esc(R.n) + '"><div class="cv" id="cv" data-el="' + R.el.toLowerCase() + '" style="--e0:' + c[0] + ';--e1:' + c[1] + ';--e2:#fff3c8">'
    + '<div class="cv-stage">' + (D.A['res/' + ED + '-art'] ? '<img class="cv-art" src="' + C.B + 'art/res/' + esc(ED) + '-art.webp" alt="' + esc(R.n) + '" onerror="this.closest(\'.cv-stage\').classList.add(\'noart\');this.remove()">' : '') + (C.headSrc(ED, D.A) ? '<span class="cv-face" aria-hidden="true"><img src="' + C.headSrc(ED, D.A) + '" alt="" width="160" height="160"></span>' : '')
    + '<div class="cv-id"><h2>' + esc(R.n) + '</h2><p>' + esc(R.el + ' · ' + R.wt + ' · ' + R.r + '★') + '</p><div class="cv-tags">' + (o === 'own' ? (x.lv ? '<span>Lv ' + x.lv + '</span>' : '') + '<span>S' + (x.chain || 0) + '</span>' + (w && E.length ? '' : '<span>Details incomplete</span>') : '<span>' + (o === 'not' ? 'Not owned' : 'Not marked yet') + '</span>') + '</div></div><button class="ibtn cv-x" data-wrc="1" aria-label="Close">✕</button></div>'
    + '<div class="cv-body"><section class="cv-kit" aria-label="Current build"><h3>Your build <span class="srcb src-my" title="What you saved.">' + (x.src ? 'Imported' : 'My Build') + '</span></h3>' + (P.length ? '<p class="cv-miss">' + esc(P.join(' ')) + '</p>' : '')
    + '<div class="cv-eq"><div class="cv-it' + (w ? '' : ' none') + '"><span class="cv-ic">' + (w ? art('weapons/' + w.id, '', '') : '') + '</span><div><b>' + (w ? esc(wName(w)) : 'No weapon saved') + '</b><small>' + (w ? 'Lv ' + w.lv + ' · R' + w.rank : 'Pick one under Standard') + '</small></div></div>'
    + (!E.length && x.echoSum ? '<div class="cv-it cv-esum" id="wrEsumCard"><span class="cv-ic"></span><div><b>Echo totals imported</b><small>' + (x.echoSum.sets || []).filter(s => s && s.id).map(s => esc(sName(s.id)) + ' ' + esc(s.n) + 'pc').concat(['Individual Echoes not saved yet']).join(' · ') + '</small></div></div></div>' : '<div class="cv-it' + (E.length ? '' : ' none') + '"><span class="cv-ic">' + (E[0] ? art('echoes/' + E[0].id, '', '') : '') + '</span><div><b>' + (E.length ? E.length + ' Echo' + (E.length > 1 ? 'es' : '') + ' · cost ' + cost + ' of 12' : 'No Echoes saved') + '</b><small>' + (son.length ? son.map(s => esc(sName(s.set)) + ' ' + s.pieces[s.pieces.length - 1] + 'pc').join(' · ') : E.length ? 'No Sonata bonus active yet' : 'Pick them under Advanced') + '</small></div></div></div>')
    + (x.forte ? '<div class="cv-tal" aria-label="Forte levels">' + RC.FORTE.map(k => '<span title="' + RC.FORTE_N[k] + '"><i>' + RC.FORTE_N[k].replace('Resonance ', '').replace(' Circuit', '') + '</i><b>' + (x.forte[k] || 1) + '</b></span>').join('') + '</div>' : '') + '</section>'
    + '<nav class="cv-go" aria-label="Where next">' + (g ? '<a class="btn pri" href="/wuwa/builds/' + esc(ED) + '" data-link>Read the guide</a>' : '') + '<a class="btn" href="/wuwa/teams?with=' + esc(ED) + '" data-link>Build a team</a></nav>'
    + (o === 'own' ? '' : '<p class="muted" style="font-size:13px">' + (o === 'not' ? 'Marked as not owned.' : 'Not marked yet. Nothing here is treated as yours until you mark ' + esc(R.n) + ' as owned.') + '</p>') + '</div></div>'
    + '<div class="cv-edit" id="cv-edit"><h3 class="cv-edh">Edit details</h3><div class="ros-tabs" role="tablist">' + [['quick', 'Quick'], ['std', 'Standard'], ['adv', 'Advanced']].map(([v, t]) => '<button role="tab" data-wtab="' + v + '" aria-selected="' + (EDTAB === v) + '">' + t + '</button>').join('') + '</div>'
    + (EDTAB === 'quick' ? quick : EDTAB === 'std' ? std : adv) + '<p class="muted" style="font-size:13px">Forte levels are the levels you upgraded. PawPixl doesn’t calculate stats; the stat panel shows exactly what you type.</p></div></div>';
  document.body.classList.add('ros-open'); wireEd($('rosEd'));
}

/* the ownership circle opens the same small menu as on My Genshin Roster */
function ownClose(keep) { const m = $('rcOwnMenu'); if (m) m.remove(); document.querySelectorAll('.rc-own[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false')); }
function ownMenu(btn) {
  const id = btn.dataset.wown, R = X.R[id]; if (!R) return; ownClose(); const cur = own(id), x = rv(id), has = !!(x.lv || x.weapon || (x.echoes || []).length || x.forte), m = document.createElement('div');
  m.className = 'rc-om'; m.id = 'rcOwnMenu'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', 'Do you own ' + R.n + '?');
  m.innerHTML = '<b class="rc-omh">' + esc(R.n) + '</b>' + [['own', 'Owned', '✓'], ['not', 'Not owned', '✕'], ['unk', 'Not marked yet', '?']].map(([v, t, i]) => '<button type="button" role="menuitemradio" aria-checked="' + (cur === v) + '" data-ov="' + v + '"><span aria-hidden="true">' + i + '</span>' + t + '</button>').join('')
    + (has ? '<p class="rc-omn">Changing this keeps ' + esc(R.n) + '’s saved level, Forte, weapon and Echoes.</p>' : '');
  document.body.appendChild(m); const r = btn.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight; let y = r.bottom + 6; if (y + mh > innerHeight - 8) y = Math.max(8, r.top - mh - 6);
  m.style.left = Math.min(Math.max(8, r.left), innerWidth - mw - 8) + 'px'; m.style.top = y + 'px'; btn.setAttribute('aria-expanded', 'true');
  const L = [...m.querySelectorAll('[data-ov]')]; (L.find(b => b.getAttribute('aria-checked') === 'true') || L[0]).focus();
  m.addEventListener('click', e => { const b = e.target.closest('[data-ov]'); if (!b) return; setRes(id, { own: b.dataset.ov }); ownClose(); panel(); if (ED === id) drawEd(); const n = document.querySelector('[data-wown="' + id + '"]'); if (n) n.focus(); });
  m.addEventListener('keydown', e => { const i = L.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); L[(i + 1) % L.length].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); L[(i + L.length - 1) % L.length].focus(); } else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); ownClose(); btn.focus(); } });
  setTimeout(() => document.addEventListener('pointerdown', function f(e) { if (!m.contains(e.target)) { ownClose(); document.removeEventListener('pointerdown', f, true); } }, true), 0);
}

/* ---------- import / export ---------- */
function download() {
  const blob = new Blob([RC.toFile(DOC, X)], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'PawPixl-WuWa-roster-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function showImport(res) {
  const box = $('rosImp'); if (!box) return;
  if (!res.ok) { PENDING = null; box.innerHTML = '<div class="panel ros-imp bad" role="alert"><b>Nothing was changed.</b> ' + esc(res.why) + ' <button type="button" class="mini" data-wimpx="1">OK</button></div>'; return; }
  PENDING = res; const P = RC.plan(DOC, res.doc), n = k => P[k].filter(p => p.act !== 'same').length, nm = id => (X.R[id] || {}).n || id;
  const rows = P.resonators.filter(p => p.act !== 'same').map(p => '<label class="ros-fav"><input type="checkbox" data-wsel="resonators:' + esc(p.id) + '" checked> ' + esc(nm(p.id)) + ' <small class="muted">' + (p.act === 'add' ? 'new' : 'changes: ' + p.fields.join(', ')) + '</small></label>').join('');
  const un = res.unknown || {}, warn = [(un.resonators || []).length ? (un.resonators.length + ' unknown Resonator' + (un.resonators.length > 1 ? 's' : '') + ' skipped') : '', un.weapons ? un.weapons + ' unknown weapon' + (un.weapons > 1 ? 's' : '') + ' skipped' : '', un.echoes ? un.echoes + ' unknown Echo' + (un.echoes > 1 ? 'es' : '') + ' skipped' : ''].filter(Boolean);
  box.innerHTML = '<div class="panel ros-imp" id="wrPrev"><h3 style="margin:0 0 6px">Check before anything changes</h3><p class="muted">PawPixl WuWa roster file · ' + n('resonators') + ' Resonator' + (n('resonators') === 1 ? '' : 's') + ', ' + n('weapons') + ' weapon' + (n('weapons') === 1 ? '' : 's') + ', ' + n('echoes') + ' Echo' + (n('echoes') === 1 ? '' : 'es') + ', ' + n('teams') + ' team' + (n('teams') === 1 ? '' : 's') + ' are new or different. Resonators missing from the file are left as they are.</p>'
    + (warn.length ? '<p class="ros-bad">' + esc(warn.join(' · ')) + '</p>' : '') + (rows ? '<div class="ww-imp-rows">' + rows + '</div>' : '<p class="muted">The Resonators in this file match your roster already.</p>')
    + '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn go" data-wimp="update">Add and update the ticked</button><button type="button" class="btn" data-wimp="add">Only add what’s missing</button><button type="button" class="btn" data-wimp="replace">Replace with the file’s version</button><button type="button" class="btn" data-wimpx="1">Cancel</button></div></div>';
}
function doImport(choice) {
  if (!PENDING) return; if (choice === 'replace' && !confirm('Use the file’s version for every record that is in the file? Records only in your roster are kept. You can undo this.')) return;
  const sel = new Set([...document.querySelectorAll('[data-wsel]')].filter(i => i.checked).map(i => i.dataset.wsel));
  const all = new Set(sel); ['weapons', 'echoes', 'builds', 'teams'].forEach(k => PENDING.doc[k].forEach(x => all.add(k + ':' + x.uid)));
  try { localStorage.setItem(UNDO, JSON.stringify({ at: Date.now(), doc: DOC })); } catch (e) {}
  DOC = RC.apply(DOC, PENDING.doc, choice, all, X); save('Imported ✓ (you can undo it)'); PENDING = null;
  const box = $('rosImp'); if (box) box.innerHTML = '<div class="panel ros-imp ok" role="status"><b>Done.</b> Your roster is updated. <button type="button" class="mini" data-wr="undo">Undo this import</button></div>'; panel();
}
function undo() { let u = null; try { u = JSON.parse(localStorage.getItem(UNDO) || 'null'); } catch (e) {} if (!u || !u.doc) return; DOC = RC.clean(u.doc, X); try { localStorage.removeItem(UNDO); } catch (e) {} save('Import undone ✓'); const box = $('rosImp'); if (box) box.innerHTML = '<div class="panel ros-imp" role="status">The roster is back the way it was before the import.</div>'; panel(); }
/* The PawPixl WuWa Reader's address (its own web page on GitHub Pages, not hosted on pawpixl.com). Empty until the owner approves it after a real-phone test: the link and walkthrough stay hidden until then. */
const READER_URL = '';
function help() {
  const box = $('rosImp'); if (!box) return;
  const reader = /^https:\/\//.test(READER_URL) ? '<h3 style="margin:14px 0 6px">From screenshots, with the PawPixl WuWa Reader</h3><p>The Reader runs on your own device. It reads screenshots you take yourself and saves a roster file. Your pictures are never uploaded.</p><ol><li>Open the <a href="' + esc(READER_URL) + '" target="_blank" rel="noopener">PawPixl WuWa Reader</a>. It is a web page: there is nothing to install.</li><li>In the game, open the Resonator menu and pick a Resonator. Take one screenshot of each tab: <b>Overview</b>, <b>Weapon</b>, <b>Echo</b>, <b>Forte</b> and <b>Resonance Chain</b>. On the Overview tab also open the full stat list and screenshot it.</li><li>In the Reader, choose those screenshots and press <b>Read these screenshots</b>.</li><li>Check what it read. Gold boxes are the ones it was not sure about. Fix anything wrong, then press <b>Add to my roster file</b>.</li><li>Repeat for each Resonator, then press <b>Save roster file</b>.</li><li>Back here, press <b>Import</b>, choose the file, tick what to add and confirm.</li></ol><p class="muted" style="font-size:13px">The Echo screen only shows the totals of your five Echoes, so the Reader saves those totals and your Sonata sets, not each Echo one by one.</p>' : '';
  box.innerHTML = '<div class="panel ros-imp ww-help"><h3 style="margin:0 0 6px">Your WuWa roster file</h3><p><b>What you can import today:</b> a PawPixl WuWa roster file, made with <b>Download my data</b> on this page (on any device or browser).</p><ol><li>On the device that has your roster, open My WuWa Roster and press <b>Download my data</b>.</li><li>Move the file to this device (email, cloud drive or USB).</li><li>Press <b>Import</b> and choose the file.</li><li>Check the list: tick what to add or update, then confirm. Nothing changes before that, and you can undo it.</li></ol>' + reader
    + '<p class="muted" style="font-size:13px">More import options are being tested and will be listed here only once they work end to end. PawPixl never asks for your Kuro password or account, never reads the game, and never asks you to run anything that controls your computer or the game.</p><button type="button" class="mini" data-wimpx="1">Close</button></div>';
}

/* ---------- wiring ---------- */
function wirePanel(P) {
  const q = $('wrQ'); if (q) q.oninput = () => { F.q = q.value; $('rosG').innerHTML = grid(); };
  P.querySelectorAll('[data-wrel]').forEach(b => b.onclick = () => { F.el = F.el === b.dataset.wrel ? '' : b.dataset.wrel; panel(); });
  [['wrWt', 'wt'], ['wrRar', 'rar'], ['wrShow', 'show']].forEach(([id, k]) => { const s = $(id); if (s) s.onchange = () => { F[k] = s.value; panel(); }; });
  P.querySelectorAll('[data-wwt]').forEach(b => b.onclick = () => { WT = b.dataset.wwt; OPENW = ''; panel(); });
  P.querySelectorAll('[data-wwr]').forEach(b => b.onclick = () => { WF.rar = WF.rar === b.dataset.wwr ? '' : b.dataset.wwr; panel(); });
  P.querySelectorAll('[data-wws]').forEach(b => b.onclick = () => { WF.show = b.dataset.wws; panel(); });
  const wq = $('wwQ'); if (wq) wq.oninput = () => { WF.q = wq.value; panel(); const n = $('wwQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  P.querySelectorAll('[data-wwp]').forEach(b => b.onclick = () => { const id = b.dataset.wwp; if (!DOC.weapons.some(w => w.id === id)) { DOC.weapons.push({ uid: RC.uid('w'), id, lv: 1, asc: 0, rank: 1 }); save(); } OPENW = id; panel(); const e = $('wpEd'); if (e) e.scrollIntoView({ block: 'nearest' }); });
  P.querySelectorAll('[data-wwx]').forEach(b => b.onclick = () => { OPENW = ''; panel(); });
  P.querySelectorAll('[data-wadd]').forEach(b => b.onclick = () => { DOC.weapons.push({ uid: RC.uid('w'), id: b.dataset.wadd, lv: 1, asc: 0, rank: 1 }); save(); panel(); });
  P.querySelectorAll('[data-wdel]').forEach(b => b.onclick = () => { const h = RC.holder(DOC, 'w', b.dataset.wdel); if (h && !confirm('This copy is equipped by ' + X.R[h].n + '. Remove it anyway?')) return; DOC.weapons = DOC.weapons.filter(w => w.uid !== b.dataset.wdel); if (!DOC.weapons.some(w => w.id === OPENW)) OPENW = ''; save(); panel(); });
  P.querySelectorAll('[data-wu] [data-wk]').forEach(i => i.onchange = () => { const w = DOC.weapons.find(y => y.uid === i.closest('[data-wu]').dataset.wu), k = i.dataset.wk; if (!w) return; if (k === 'planned') w.planned = i.checked || undefined; else { w[k] = Number(i.value); if (k === 'lv') w.asc = RC.ASC_CAP.findIndex(c => w.lv <= c); } save(); panel(); });
  P.querySelectorAll('[data-wec]').forEach(b => b.onclick = () => { ECOST = Number(b.dataset.wec); OPENE = ''; panel(); });
  P.querySelectorAll('[data-wes]').forEach(b => b.onclick = () => { EF.show = b.dataset.wes; panel(); });
  const eq = $('weQ'); if (eq) eq.oninput = () => { EF.q = eq.value; panel(); const n = $('weQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  P.querySelectorAll('[data-wep]').forEach(b => b.onclick = () => { const id = b.dataset.wep; if (!DOC.echoes.some(e => e.id === id)) { DOC.echoes.push({ uid: RC.uid('e'), id, rarity: 5, lv: 0 }); save(); } OPENE = id; panel(); const e = $('weEd'); if (e) e.scrollIntoView({ block: 'nearest' }); });
  P.querySelectorAll('[data-wex]').forEach(b => b.onclick = () => { OPENE = ''; panel(); });
  P.querySelectorAll('[data-eadd]').forEach(b => b.onclick = () => { DOC.echoes.push({ uid: RC.uid('e'), id: b.dataset.eadd, rarity: 5, lv: 0 }); save(); panel(); });
  P.querySelectorAll('[data-edel]').forEach(b => b.onclick = () => { const h = RC.holder(DOC, 'e', b.dataset.edel); if (h && !confirm('This Echo is equipped by ' + X.R[h].n + '. Remove it anyway?')) return; DOC.echoes = DOC.echoes.filter(e => e.uid !== b.dataset.edel); if (!DOC.echoes.some(e => e.id === OPENE)) OPENE = ''; save(); panel(); });
  P.querySelectorAll('[data-eu] [data-ek]').forEach(i => i.onchange = () => { const e = DOC.echoes.find(y => y.uid === i.closest('[data-eu]').dataset.eu), k = i.dataset.ek; if (!e) return;
    if (k === 'rarity' || k === 'lv') e[k] = Number(i.value); else if (k === 'set') e.set = i.value || undefined; else if (k === 'main') e.main = i.value ? { stat: i.value, value: (e.main || {}).value } : undefined; else if (k === 'mainv') { if (e.main) e.main.value = i.value === '' ? undefined : Number(i.value); } else if (k === 'planned') e.planned = i.checked || undefined;
    else { const row = i.closest('[data-eu]'), subs = []; for (let n = 0; n < 5; n++) { const s = row.querySelector('[data-ek="sub' + n + '"]'), v = row.querySelector('[data-ek="subv' + n + '"]'); if (s && s.value) subs.push({ stat: s.value, value: v && v.value !== '' ? Number(v.value) : undefined }); } e.subs = subs; }
    save(); panel(); });
}
function wireEd(ed) {
  if (!ed) return; const id = ED, x = () => DOC.resonators[id] || {};
  ed.querySelectorAll('[data-wrc]').forEach(b => b.onclick = () => { ED = null; drawEd(); panel(); });
  ed.querySelectorAll('[data-wtab]').forEach(b => b.onclick = () => { EDTAB = b.dataset.wtab; drawEd(); const t = document.querySelector('[data-wtab="' + EDTAB + '"]'); if (t) t.focus(); });
  ed.querySelectorAll('[data-wo]').forEach(b => b.onclick = () => { setRes(id, { own: b.dataset.wo }); drawEd(); panel(); });
  ed.querySelectorAll('[data-wch]').forEach(b => b.onclick = () => { setRes(id, { chain: Number(b.dataset.wch) }); drawEd(); panel(); });
  ed.querySelectorAll('[data-wf]').forEach(i => i.onchange = () => { setRes(id, { [i.dataset.wf]: i.checked || undefined }); panel(); });
  ed.querySelectorAll('[data-wlv]').forEach(s => s.onchange = () => { const v = lvOf(s.value); setRes(id, { lv: v.lv, asc: v.asc }); drawEd(); panel(); });
  ed.querySelectorAll('[data-wfo]').forEach(i => i.onchange = () => { const f = Object.assign({}, x().forte || {}); if (i.value === '') delete f[i.dataset.wfo]; else f[i.dataset.wfo] = Number(i.value); setRes(id, { forte: Object.keys(f).length ? f : undefined }); drawEd(); });
  ed.querySelectorAll('[data-wnote]').forEach(t => t.onchange = () => { setRes(id, { note: t.value.trim() || undefined }); });
  ed.querySelectorAll('[data-wnd]').forEach(i => i.onchange = () => { const n = Object.assign({}, x().nodes || {}); n[i.dataset.wnd] = Number(i.value); setRes(id, { nodes: n }); });
  ed.querySelectorAll('[data-wweap]').forEach(s => s.onchange = () => { setRes(id, { weapon: s.value || undefined }); drawEd(); panel(); });
  ed.querySelectorAll('[data-wecho]').forEach(s => s.onchange = () => { const L = (x().echoes || []).slice(), i = Number(s.dataset.wecho); while (L.length <= i) L.push(''); L[i] = s.value; const E = L.filter(Boolean); setRes(id, { echoes: E, mainEcho: E.includes(x().mainEcho) ? x().mainEcho : E[0] }); drawEd(); panel(); });
  ed.querySelectorAll('[data-wmain]').forEach(r => r.onchange = () => { setRes(id, { mainEcho: r.dataset.wmain }); drawEd(); });
  ed.querySelectorAll('[data-wpn]').forEach(i => i.onchange = () => { const p = Object.assign({}, x().panel || {}); if (i.value === '') delete p[i.dataset.wpn]; else p[i.dataset.wpn] = Number(i.value); setRes(id, { panel: p }); });
  ed.addEventListener('keydown', e => { if (e.key === 'Escape') { ED = null; drawEd(); panel(); } });
  const f = ed.querySelector('.cv-x'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {}
}
function after(m) {
  if (!$('ros')) return; panel();
  const focus=new URLSearchParams(location.search).get('c');
  let pendingFocus=focus; const openFocus=()=>{if(pendingFocus&&X.R[focus]&&own(focus)==='own'){pendingFocus=null;openEd(focus);}};
  openFocus(); syncStart(() => { panel(); openFocus(); });
  m.addEventListener('click', e => {
    const t = e.target.closest('[data-wrv],[data-wid],[data-wown],[data-wr],[data-wimp],[data-wimpx]'); if (!t) return;
    if (t.dataset.wrv) { TAB = t.dataset.wrv; panel(); return; }
    if (t.dataset.wown) { if ($('rcOwnMenu') && t.getAttribute('aria-expanded') === 'true') return ownClose(); return ownMenu(t); }
    if (t.dataset.wid) { openEd(t.dataset.wid); return; }
    if (t.dataset.wr === 'export') return download(); if (t.dataset.wr === 'imp') return $('wrFile').click(); if (t.dataset.wr === 'help') return help(); if (t.dataset.wr === 'undo') return undo();
    if (t.dataset.wimp) return doImport(t.dataset.wimp); if (t.dataset.wimpx) { PENDING = null; $('rosImp').innerHTML = ''; }
  });
  const fi = $('wrFile'); if (fi) fi.onchange = async () => { const fl = fi.files[0]; fi.value = ''; if (!fl) return; if (fl.size > 5e6) return showImport({ ok: false, why: 'That file is too large to be a roster file.' }); showImport(RC.readFile(await fl.text(), X)); };
}

/* ---------- My Teams: three-person teams, saved on this device ---------- */
async function teams(ctx) {
  await setup(ctx); C.theme(); C.nav('roster'); C.meta('My WuWa Teams', 'Your saved three-Resonator teams, with PawPixl’s reviewed teams to start from.');
  const rec = await recTeams();
  return tools('teams') + '<section class="ros ww-teams" id="wwTeams"><div class="ros-h"><div><div class="eyebrow">Saved on this device</div><h1 class="disp" style="font-size:40px;margin:8px 0 4px">My Teams</h1></div><div class="ros-tools"><span class="ros-saved" id="rosSaved" role="status" aria-live="polite"></span>' + (labOn() ? '<a class="btn" href="/wuwa/teamlab" data-link>Make a team in Team Lab</a>' : '') + '</div></div>'
    + '<div id="rosSync"></div><div id="wtList"></div><div id="wtForm"></div>' + (rec.length ? '<div class="wt-rech"><h2 class="ww-h2">From PawPixl guides</h2><label><span>Show teams with</span><select id="wtFor"></select></label></div><div id="wtRec"></div>' : '') + '<p class="ros-note" id="rosNote" style="margin-top:24px"></p></section>';
}
let REC = [], RECF = '', RECN = 6; const labOn = () => !!(window.PPWuwaLabOn && window.PPWuwaLabOn()), labHas = t => labOn() && t.members.every(id => window.PPWuwaLabHas(id));
async function recTeams() {
  REC = []; const ALL = await Promise.all(D.G.map(g => C.get('guides/' + g.id + '.json').catch(() => null))); for (const [gi, g] of D.G.entries()) { try { const j = ALL[gi]; const G = j.guide || j; (G.recommendedTeams || []).forEach((t, i) => { if (t && t.reviewed) REC.push({ uid: 'rec-' + g.id + '-' + (t.id || i), name: t.title || ('Team ' + (i + 1)), members: (() => { const m = [[t.featuredResonatorId, t.featuredRole]].concat((t.teammates || []).map(x => [x.resonatorId, x.role])), k = m.findIndex(x => /main dps|on field/i.test(x[1] || '')); if (k > 0) m.unshift(m.splice(k, 1)[0]); return m.map(x => x[0]); })(), notes: t.description || '', from: 'guide:' + g.id + ':' + (t.id || 'team-' + (i + 1)) }); }); } catch (e) {} }
  return REC;
}
function portrait(id) { const R = X.R[id] || {}, c = EL2[R.el] || ['#556', '#99a'], o = own(id) === 'own', src = head(id); return '<span class="ww-tp' + (o || !Object.keys(DOC.resonators).some(x => own(x) === 'own') ? '' : ' off') + '" style="--e0:' + c[0] + ';--e1:' + c[1] + '" title="' + esc((R.n || id) + (o ? ' · owned' : ' · not marked as owned')) + '">' + (src ? '<img src="' + src + '" alt=""' + (C.headSrc(id, D.A) ? '' : ' class="ww-art"') + '>' : '') + '<b>' + esc(R.n || id) + '</b></span>'; }
/* one row per team: faces, name, one main button; the rest sits behind More */
function tcard(t, rec) {
  const missing = t.members.filter(id => own(id) !== 'own').length, anyOwn = Object.keys(DOC.resonators).some(id => own(id) === 'own'), dup = rec && DOC.teams.some(x => x.from === t.from), names = t.members.map(id => (X.R[id] || {}).n || id).join(' · ');
  return '<div class="panel ww-tcard" data-tu="' + esc(t.uid) + '"><div class="wt-row"><div class="ww-tps">' + t.members.map(portrait).join('') + '</div><div class="wt-tx"><b>' + (t.fav ? '★ ' : '') + esc(t.name) + '</b><small class="muted" data-nt>' + esc(names) + '</small>' + (anyOwn ? '<small class="' + (missing ? 'muted' : 'wt-ok') + '">' + (missing ? missing + ' of 3 not marked as owned' : 'You own all three') + '</small>' : '') + '</div></div>'
    + '<div class="wt-act">' + (labHas(t) ? '<a class="mini" href="/wuwa/teamlab?t=' + t.members.map(encodeURIComponent).join('_') + '&n=' + encodeURIComponent(t.name) + '" data-link>Open in Team Lab</a>' : '') + (rec ? '<button type="button" class="mini" data-trec="' + esc(t.uid) + '"' + (dup ? ' disabled' : '') + '>' + (dup ? 'Saved ✓' : 'Save') + '</button>' : '')
    + (rec && !t.notes ? '' : '<details class="wt-dt"><summary class="mini">' + (rec ? 'About' : 'More') + '</summary><div>' + (t.notes ? '<p class="muted">' + esc(t.notes) + '</p>' : '') + (rec ? '' : '<button type="button" class="mini" data-ted="' + esc(t.uid) + '">Edit</button><button type="button" class="mini" data-tfav="' + esc(t.uid) + '">' + (t.fav ? 'Unfavorite' : '★ Favorite') + '</button><button type="button" class="mini" data-tdup="' + esc(t.uid) + '">Duplicate</button><button type="button" class="mini del" data-tdel="' + esc(t.uid) + '">Delete</button>') + '</div></details>') + '</div></div>';
}
/* guide teams: the ones the player owns come first, six at a time, and one Resonator can be picked */
function rdraw() { const el = $('wtRec'), f = $('wtFor'); if (!el) return; const seen = {}, miss = t => t.members.filter(id => own(id) !== 'own').length, key = t => t.members[0] + '|' + t.members.slice(1).sort().join(), Z = REC.filter(t => !RECF || t.members.includes(RECF)).filter(t => seen[key(t)] ? 0 : (seen[key(t)] = 1)).map((t, i) => [t, i]).sort((a, b) => (RECF ? (b[0].members[0] === RECF) - (a[0].members[0] === RECF) : 0) || miss(a[0]) - miss(b[0]) || a[1] - b[1]).map(x => x[0]);
  if (f && !f.options.length) { const has = new Set([].concat(...REC.map(t => t.members))); f.innerHTML = '<option value="">Any Resonator</option>' + D.R.filter(r => has.has(r.id)).map(r => '<option value="' + r.id + '">' + esc(r.n) + '</option>').join(''); f.value = RECF; f.onchange = () => { RECF = f.value; RECN = 6; rdraw(); }; }
  el.innerHTML = '<div class="ww-tgrid">' + Z.slice(0, RECN).map(t => tcard(t, true)).join('') + '</div>' + (Z.length > RECN ? '<button type="button" class="btn wt-more" data-tmore="1">Show ' + Math.min(6, Z.length - RECN) + ' more of ' + Z.length + '</button>' : ''); }
let TED = null;
function tform(t) {
  const opts = v => '<option value="">Choose a Resonator…</option>' + D.R.map(r => '<option value="' + r.id + '"' + (v === r.id ? ' selected' : '') + '>' + esc(r.n) + (own(r.id) === 'own' ? ' ✓' : '') + '</option>').join('');
  return '<details class="panel wt-newt"' + (TED || (t.members || [])[0] ? ' open' : '') + '><summary>' + (TED ? 'Edit team' : 'Add a team by hand') + '</summary><form class="ww-tform" id="wtF" novalidate><label>Team name <input type="text" maxlength="60" id="wtName" value="' + esc(t.name || '') + '" placeholder="e.g. Lily healing team"></label><div class="ww-ed-grid">' + [0, 1, 2].map(i => '<label>Resonator ' + (i + 1) + ' <select data-tm="' + i + '">' + opts(t.members[i]) + '</select></label>').join('') + '</div><label>Notes (optional) <textarea id="wtNotes" rows="2" maxlength="500">' + esc(t.notes || '') + '</textarea></label><p class="ros-bad" id="wtErr" hidden></p><div class="row" style="gap:8px"><button class="btn go" type="submit">Save team</button>' + (TED ? '<button class="btn" type="button" data-tcancel="1">Cancel</button>' : '') + '</div></form></details>';
}
function tdraw() {
  const f = $('wtForm'), l = $('wtList'); if (!f || !l) return; const t = TED ? DOC.teams.find(x => x.uid === TED) : { name: '', members: [(new URLSearchParams(location.search).get('with')) || ''] };
  f.innerHTML = tform(t || { name: '', members: [] }); l.innerHTML = DOC.teams.length ? '<div class="ww-tgrid">' + DOC.teams.slice().sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0)).map(x => tcard(x, false)).join('') + '</div>' : '<p class="muted">No saved teams yet. Save one from the guides below' + (labOn() ? ', or make your own in Team Lab' : '') + '.</p>'; rdraw();
  $('wtF').onsubmit = e => { e.preventDefault(); const m = [0, 1, 2].map(i => document.querySelector('[data-tm="' + i + '"]').value), name = $('wtName').value.trim(), err = $('wtErr');
    const c = RC.cleanTeam({ uid: TED || undefined, name, members: m, notes: $('wtNotes').value, fav: t && t.fav, from: t && t.from }, X);
    if (!c) { err.hidden = false; err.textContent = 'Choose three different Resonators (Rover counts once).'; return; }
    if (TED) DOC.teams = DOC.teams.map(x => x.uid === TED ? c : x); else DOC.teams.push(c); TED = null; save('Team saved ✓'); tdraw(); };
}
function afterTeams(m) {
  if (!$('wtList')) return; RECF = (new URLSearchParams(location.search).get('with')) || ''; if (!D.R.some(r => r.id === RECF)) RECF = ''; RECN = 6; tdraw(); syncStart(() => { tdraw(); });
  m.addEventListener('click', e => { const b = e.target.closest('[data-ted],[data-tfav],[data-tdup],[data-tdel],[data-trec],[data-tcancel],[data-tmore]'); if (!b) return;
    if (b.dataset.tmore) { RECN += 6; return rdraw(); }
    if (b.dataset.tcancel) { TED = null; return tdraw(); }
    if (b.dataset.ted) { TED = b.dataset.ted; tdraw(); $('wtF').scrollIntoView({ block: 'nearest' }); return; }
    if (b.dataset.tfav) { const t = DOC.teams.find(x => x.uid === b.dataset.tfav); if (t) t.fav = !t.fav || undefined; save(); return tdraw(); }
    if (b.dataset.tdup) { const t = DOC.teams.find(x => x.uid === b.dataset.tdup); if (t) DOC.teams.push(Object.assign({}, t, { uid: RC.uid('t'), name: (t.name + ' (copy)').slice(0, 60), fav: undefined })); save('Team copied ✓'); return tdraw(); }
    if (b.dataset.tdel) { const t = DOC.teams.find(x => x.uid === b.dataset.tdel); if (t && confirm('Delete “' + t.name + '”?')) { DOC.teams = DOC.teams.filter(x => x !== t); save('Team deleted'); tdraw(); } return; }
    if (b.dataset.trec) { const t = REC.find(x => x.uid === b.dataset.trec); if (!t) return; if (DOC.teams.some(x => x.from === t.from)) { said('Already in My Teams'); return; } const c = RC.cleanTeam(Object.assign({}, t, { uid: RC.uid('t') }), X); if (c) { DOC.teams.push(c); save('Saved to My Teams ✓'); tdraw(); } }
  });
}
async function upgrades(ctx) {
  await setup(ctx); C.theme(); C.nav('roster'); C.meta('WuWa Upgrades', 'Compare saved Resonators with PawPixl guides.');
  let doc = DOC;
  if (C.account) {
    // Read the same snapshot the roster would adopt, without syncing from this view.
    try {
      const uid=await C.account.user(), m=mark(), mine=uid && m?.u===uid;
      if (uid && (isEmpty(doc)||mine) && !(mine&&m.dirty)) {
        const row=await C.account.load();
        if(row && (isEmpty(doc)||row.updated_at!==m?.at)) doc=RC.clean(row.data,X);
      }
    } catch (_) {}
  }
  const owned = id => doc.resonators[id]?.own === 'own', list = D.R.filter(r => owned(r.id));
  const pic = p => D.A[p] ? C.B + 'art/' + p + '.webp' : '';
  const face = r => ({k:r.id, n:r.n, el:r.el, ic:head(r.id), tone:EL2[r.el] || ['#456','#9df'], owned:owned(r.id)});
  const guides = new Map(), pending = list.filter(r => D.G.some(g => g.id === r.id));
  await Promise.all(Array.from({length:Math.min(6,pending.length)}, async () => {
    while (pending.length) {
      const id = pending.shift().id;
      try { const g = await ctx.get('guides/'+id+'.json'); if (g.resonatorId === id) guides.set(id,g); } catch (_) {}
    }
  }));
  const teams = [], q = new URLSearchParams(location.search);
  const people = list.map(r => {
    const k=r.id, x=doc.resonators[k], g=guides.get(k), guide=g?'/wuwa/builds/'+k:'', variants=g?.builds || [];
    const b=(q.get('c')===k && variants.find(v=>v.id===q.get('b'))) || variants.find(v=>v.default) || variants[0];
    const T=[], add=(priority,t,why,pic='',src='guide')=>T.push({priority,t,why,pic,src});
    const w=doc.weapons.find(y=>y.uid===x.weapon), echoes=(x.echoes||[]).map(u=>doc.echoes.find(y=>y.uid===u)).filter(Boolean);
    const main=echoes.find(e=>e.uid===x.mainEcho) || echoes[0], counts=new Map();
    for(const e of echoes) if(e.set) { if(!counts.has(e.set)) counts.set(e.set,new Set()); counts.get(e.set).add(e.id); }
    const sets=echoes.length ? [...counts].map(([id,s])=>({id,n:s.size})) : x.echoSum?.sets||[];
    for(const problem of RC.checkLoadout(x,doc,X,k)) add(10,'Check your loadout',problem,'','tip');
    const weapons=b?.weapons || [], rank=weapons.findIndex(v=>v.weaponId===w?.id);
    const opt=weapons.find((v,i)=>(rank<0||i<rank)&&X.W[v.weaponId]?.wt===r.wt&&doc.weapons.some(a=>a.id===v.weaponId&&!RC.holder(doc,'w',a.uid)));
    if(opt) add(9,(w?'Compare ':'Try ')+X.W[opt.weaponId].n,'You have a spare copy. Other characters may suggest the same weapon. '+(w?'Currently using '+wName(w)+'. ':'')+(opt.note||''),pic('weapons/'+opt.weaponId));
    else if(!w) add(7,'Save your weapon','Select the weapon you use in My Roster to compare your options.','','tip');
    else if(w.lv && w.lv<90) add(3,'Level '+wName(w)+' · Lv '+w.lv,'Check the next ascension in the planner before spending materials.',pic('weapons/'+w.id),'tip');
    const options=(b?.echoBuilds||[]).filter(v=>v.sonataSets?.length);
    const fits=v=>v.sonataSets.every(s=>sets.some(y=>y.id===s.sonataId&&y.n>=s.pieces));
    const matches=v=>[v.mainEchoId,...(v.altMainEchoIds||[])].includes(main?.id);
    const target=options.find(v=>fits(v)&&matches(v))||options.find(fits)||options.find(matches)||options[0];
    if(!echoes.length&&!x.echoSum) add(6,'Add your Echoes','Save individual Echoes or import totals to check your Sonata bonuses.','','tip');
    if(target&&!fits(target)&&(!x.echoSum||echoes.length||sets.length)) add(5,target.sonataSets.map(s=>sName(s.sonataId)+' ×'+s.pieces).join(' + '),target.notes||'Compare this combination with the sets on your saved build. Different Echoes count toward each bonus.');
    if(target&&main&&!matches(target)&&X.E[target.mainEchoId]) add(5,'Try '+X.E[target.mainEchoId].n,'Main Echo now · '+eName(main)+'. '+(target.mainEchoNote||''),pic('echoes/'+target.mainEchoId));
    if(x.lv && x.lv<90) add(2,'Level '+r.n+' · Lv '+x.lv,'Check the next ascension and its materials in the planner.','','tip');
    for(const [key,id,name] of [['basic_attack','basic','Basic Attack'],['resonance_skill','skill','Resonance Skill'],['forte_circuit','forte','Forte Circuit'],['resonance_liberation','liberation','Resonance Liberation'],['intro_skill','intro','Intro Skill']]){
      const p=g?.fortePriority?.[key],lv=x.forte?.[id];
      if(p?.priority==='primary'&&lv&&lv<(p.targetLevel||10)) add(4,name+' · Lv '+lv,p.note||'A priority talent in the guide. Check the next level before investing in lower priorities.');
    }
    for(const t of g?.recommendedTeams||[]){
      const members=[k,...(t.teammates||[]).map(y=>y.resonatorId)];
      if(members.length===3&&members.every(id=>X.R[id]))teams.push({m:members.map(id=>face(X.R[id])),title:t.title||r.n,url:guide});
    }
    return {...face(r),lv:x.lv,rank:x.chain==null?'':'S'+x.chain,art:pic('res/'+k+'-art')||head(k),T:T.sort((a,b)=>b.priority-a.priority),variants,variant:b?.id,
      guide,plan:'/wuwa/planner?c='+k,planTitle:'Planner',lab:window.PPWuwaLabOn?.()?'/wuwa/buildlab?c='+k:'',
      note:!g?'Guide unavailable.':!echoes.length?'Echo totals only. Add individual pieces for a fuller check.':'No further suggestions from these checks.',
      gear:[['Weapon',w?wName(w)+' · Lv '+w.lv:'',w&&pic('weapons/'+w.id)],['Main Echo',main?eName(main):x.echoSum?'Totals only':'',main&&pic('echoes/'+main.id)],['Sonata',sets.map(s=>sName(s.id)+' ×'+s.n).join(' + ')],...echoes.filter(e=>e!==main).map(e=>['Echo · '+e.cost+' cost',eName(e),pic('echoes/'+e.id)])]};
  });
  return tools('foryou')+window.PPUpgrades('wuwa',people,teams);
}

window.PPWuwaRosterUI = { upgrades, page, after, teams, afterTeams, _doc: () => DOC };
})();
