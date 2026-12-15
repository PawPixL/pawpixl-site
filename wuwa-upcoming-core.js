/* PawPixl: upcoming Wuthering Waves Resonators and weapons (shared by the Studio and the website).
   The game database only holds what is released. This is a small, owner-written list that sits beside it:
     { v:1, resonators:[{id,n,r,el,wt,ver,status,notes,mats:{boss,weekly,specialty,enemy:[4],forgery:[4]}}],
       weapons:[{id,n,r,wt,ver}], aliases:{ "<upcoming id>": "<released id>" } }
   - An upcoming entry never replaces a released one: if the game database has the same id, the database wins.
   - Materials that are not announced yet point at "to be determined" placeholders (ids start with "tbd-"). The costs
     (how many of each) are the same for every Resonator, so they come from a released Resonator used as a pattern;
     only WHICH material is unknown. Nothing here invents a material, a number or a skill.
   - On release, link(doc, upcomingId, releasedId) drops the upcoming entry and records an alias, so old addresses and
     saved builds follow to the released id. No game text is stored here. */
(function (root) {
'use strict';
const ELS = ['Aero', 'Electro', 'Fusion', 'Glacio', 'Havoc', 'Spectro'], WTS = ['Broadblade', 'Sword', 'Pistols', 'Gauntlets', 'Rectifier'];
const STATUS = { upcoming: 'Upcoming', released: 'Released: ready to link' };
/* placeholders: one per kind of material a Resonator needs. q is the rarity colour. */
const TBD = [
  { id: 'tbd-boss-material', n: 'Boss material (not announced)', group: 'boss', q: 4, role: 'boss' },
  { id: 'tbd-weekly-material', n: 'Weekly boss material (not announced)', group: 'weekly', q: 5, role: 'weekly' },
  { id: 'tbd-specialty', n: 'Specialty to gather (not announced)', group: 'collectible', q: 1, role: 'specialty' },
  { id: 'tbd-enemy-drop-1', n: 'Enemy drop, tier 1 (not announced)', group: 'enemy', q: 2, role: 'enemy', tier: 0 },
  { id: 'tbd-enemy-drop-2', n: 'Enemy drop, tier 2 (not announced)', group: 'enemy', q: 3, role: 'enemy', tier: 1 },
  { id: 'tbd-enemy-drop-3', n: 'Enemy drop, tier 3 (not announced)', group: 'enemy', q: 4, role: 'enemy', tier: 2 },
  { id: 'tbd-enemy-drop-4', n: 'Enemy drop, tier 4 (not announced)', group: 'enemy', q: 5, role: 'enemy', tier: 3 },
  { id: 'tbd-forgery-1', n: 'Forgery material, tier 1 (not announced)', group: 'forte', q: 2, role: 'forgery', tier: 0 },
  { id: 'tbd-forgery-2', n: 'Forgery material, tier 2 (not announced)', group: 'forte', q: 3, role: 'forgery', tier: 1 },
  { id: 'tbd-forgery-3', n: 'Forgery material, tier 3 (not announced)', group: 'forte', q: 4, role: 'forgery', tier: 2 },
  { id: 'tbd-forgery-4', n: 'Forgery material, tier 4 (not announced)', group: 'forte', q: 5, role: 'forgery', tier: 3 }
].map(x => Object.assign(x, { tbd: 1, up: 1 }));
const TBDID = Object.fromEntries(TBD.map(x => [x.id, x]));
const tbdOf = (role, tier) => (TBD.find(x => x.role === role && (x.tier == null || x.tier === tier)) || {}).id;
const isTBD = id => /^tbd-/.test(String(id || ''));
const slug = n => String(n || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
const str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n) : '';
const okId = id => typeof id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && id.length <= 48 && !isTBD(id);
const blank = () => ({ v: 1, resonators: [], weapons: [], materials: [], enemies: [], aliases: {} });
/* Task 19: upcoming materials and enemies (public fields only; the Studio keeps the private ones) */
const MGROUPS = ['boss', 'weekly', 'collectible', 'enemy', 'forte', 'echo-upgrade', 'exp', 'other'], ECLS = ['Standard', 'Elite', 'Overlord', 'Calamity'];

/* keep only what is well formed; never throws */
function clean(d) {
  const out = blank(); if (!d || typeof d !== 'object') return out; const seen = new Set();
  for (const x of Array.isArray(d.resonators) ? d.resonators : []) {
    if (!x || !okId(x.id) || seen.has(x.id) || !str(x.n, 40)) continue; seen.add(x.id);
    const m = x.mats && typeof x.mats === 'object' ? x.mats : {}, one = v => okId(v) ? v : null, four = a => Array.isArray(a) && a.length === 4 && a.every(okId) ? a.slice() : null;
    out.resonators.push({ id: x.id, n: str(x.n, 40), r: x.r === 4 ? 4 : 5, el: ELS.includes(x.el) ? x.el : '', wt: WTS.includes(x.wt) ? x.wt : '', ver: /^\d+\.\d+$/.test(x.ver || '') ? x.ver : '', status: x.status === 'released' ? 'released' : 'upcoming', notes: str(x.notes, 400),
      mats: { boss: one(m.boss), weekly: one(m.weekly), specialty: one(m.specialty), enemy: four(m.enemy), forgery: four(m.forgery) }, at: typeof x.at === 'number' ? x.at : 0, up: 1 });
  }
  const ws = new Set();
  for (const x of Array.isArray(d.weapons) ? d.weapons : []) { if (!x || !okId(x.id) || ws.has(x.id) || !str(x.n, 60)) continue; ws.add(x.id); out.weapons.push({ id: x.id, n: str(x.n, 60), r: [3, 4, 5].includes(x.r) ? x.r : 5, wt: WTS.includes(x.wt) ? x.wt : '', ver: /^\d+\.\d+$/.test(x.ver || '') ? x.ver : '', notes: str(x.notes, 400), up: 1 }); }
  const ms = new Set(), es = new Set();
  for (const x of Array.isArray(d.materials) ? d.materials : []) { if (!x || !okId(x.id) || ms.has(x.id) || !str(x.n, 60)) continue; ms.add(x.id); out.materials.push({ id: x.id, n: str(x.n, 60), group: MGROUPS.includes(x.group) ? x.group : 'other', q: [1, 2, 3, 4, 5].includes(x.q) ? x.q : 4, ver: /^\d+\.\d+$/.test(x.ver || '') ? x.ver : '', from: okId(x.from) ? x.from : '', up: 1 }); }
  for (const x of Array.isArray(d.enemies) ? d.enemies : []) { if (!x || !okId(x.id) || es.has(x.id) || !str(x.n, 60)) continue; es.add(x.id); out.enemies.push({ id: x.id, n: str(x.n, 60), cls: ECLS.includes(x.cls) ? x.cls : 'Overlord', ver: /^\d+\.\d+$/.test(x.ver || '') ? x.ver : '', drops: Array.isArray(x.drops) ? x.drops.filter(okId).slice(0, 12) : [], up: 1 }); }
  if (d.aliases && typeof d.aliases === 'object') for (const k of Object.keys(d.aliases)) { const pre = (k.match(/^([wme]):/) || [])[1], k2 = pre ? k.slice(2) : k, own = { w: ws, m: ms, e: es }[pre] || seen; if (okId(k2) && okId(d.aliases[k]) && k2 !== d.aliases[k] && !own.has(k2)) out.aliases[k] = d.aliases[k]; }
  return out;
}
/* the game database list plus the upcoming entries it does not already have */
function merge(kind, list, doc) {
  const L = (list || []).slice(), have = new Set(L.map(x => x.id)), D = doc || blank();
  if (kind === 'resonators') D.resonators.forEach(x => { if (!have.has(x.id)) L.push({ id: x.id, n: x.n, r: x.r, el: x.el, wt: x.wt, ver: x.ver, up: 1 }); });
  else if (kind === 'weapons') D.weapons.forEach(x => { if (!have.has(x.id)) L.push({ id: x.id, n: x.n, r: x.r, wt: x.wt, ver: x.ver, up: 1 }); });
  else if (kind === 'materials') { TBD.forEach(x => { if (!have.has(x.id)) L.push({ id: x.id, n: x.n, group: x.group, q: x.q, tbd: 1, up: 1 }); }); (D.materials || []).forEach(x => { if (!have.has(x.id)) { have.add(x.id); L.push({ id: x.id, n: x.n, group: x.group, q: x.q, ver: x.ver, up: 1 }); } }); }
  else if (kind === 'enemies') (D.enemies || []).forEach(x => { if (!have.has(x.id)) L.push({ id: x.id, n: x.n, cls: x.cls, ver: x.ver, drops: x.drops.slice(), up: 1 }); });
  return L;
}
const find = (doc, id) => ((doc || {}).resonators || []).find(x => x.id === id) || null;
const isUp = (doc, id, officialIds) => !!find(doc, id) && !(officialIds && officialIds.has(id));
/* follow an alias (at most a few hops, never a loop) */
function resolve(doc, id) { const A = (doc || {}).aliases || {}; let k = id, n = 0; while (A[k] && n++ < 5) k = A[k]; return k; }

/* The material page of an upcoming Resonator. `pattern` is a released Resonator's detail file and `matIndex` maps
   material id -> {group,q,n}. Every amount comes from the pattern; each material is swapped for the one chosen for this
   Resonator, or for its placeholder. Skills and chain names are left empty: they are not known. */
function detail(doc, id, pattern, matIndex) {
  const u = find(doc, id); if (!u || !pattern || !pattern.mats) return null;
  const G = i => (matIndex && (matIndex.get ? matIndex.get(i) : matIndex[i])) || TBDID[i] || {};
  const ids = []; ['ascension', 'forte', 'inherent'].forEach(k => (Array.isArray(pattern.mats[k]) ? pattern.mats[k] : []).forEach(x => { if (!ids.includes(x.id)) ids.push(x.id); }));
  const tiers = g => ids.filter(i => G(i).group === g).sort((a, b) => (G(a).q || 0) - (G(b).q || 0));
  const E = tiers('enemy'), F = tiers('forte'); if (E.length !== 4 || F.length !== 4 || tiers('boss').length !== 1 || tiers('weekly').length !== 1 || tiers('collectible').length !== 1) return null;   /* the pattern must have the usual shape */
  const swap = {}; swap[tiers('boss')[0]] = u.mats.boss || tbdOf('boss'); swap[tiers('weekly')[0]] = u.mats.weekly || tbdOf('weekly'); swap[tiers('collectible')[0]] = u.mats.specialty || tbdOf('specialty');
  E.forEach((i, t) => { swap[i] = (u.mats.enemy || [])[t] || tbdOf('enemy', t); }); F.forEach((i, t) => { swap[i] = (u.mats.forgery || [])[t] || tbdOf('forgery', t); });
  const sw = L => (L || []).map(x => ({ id: swap[x.id] || x.id, q: x.q })), nm = i => String(G(i).n || i).replace(/^"|"$/g, '');
  const byName = L => { const o = {}; sw(L).forEach(x => { if (G(x.id).group !== 'currency') o[nm(x.id)] = x.q; }); return o; };
  const mats = { ascension: sw(pattern.mats.ascension), forte: sw(pattern.mats.forte), inherent: sw(pattern.mats.inherent), note: 'Amounts are the same for every Resonator. Materials marked "not announced" are placeholders until the game confirms them.' };
  const walk = v => Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).map(k => [k, k === 'items' && Array.isArray(v[k]) ? sw(v[k]) : walk(v[k])])) : v, levels = walk(pattern.levels || {});
  const pending = Object.values(swap).filter(isTBD);
  return { v: 1, game: 'wuwa', id: u.id, n: u.n, r: u.r, el: u.el, wt: u.wt, ver: u.ver, up: 1, status: u.status, skills: [], chain: [1, 2, 3, 4, 5, 6].map(i => ({ i, n: 'Sequence Node ' + i })), ascension: byName(pattern.mats.ascension), forte: byName(pattern.mats.forte), forteNote: '', mats, levels, src: [], inherentSrc: {}, pending };
}
/* add or change one upcoming Resonator; returns {ok, doc, why} */
function put(doc, x, officialIds) {
  const D = clean(doc), id = okId(x && x.id) ? x.id : slug(x && x.n);
  if (!okId(id)) return { ok: false, why: 'Give it a name made of letters or numbers.' };
  if (officialIds && officialIds.has(id)) return { ok: false, why: 'A released Resonator already has the id “' + id + '”. Use Link instead.' };
  if (!ELS.includes(x.el)) return { ok: false, why: 'Choose the Attribute.' }; if (!WTS.includes(x.wt)) return { ok: false, why: 'Choose the weapon type.' };
  const i = D.resonators.findIndex(r => r.id === id), row = Object.assign({}, i >= 0 ? D.resonators[i] : { at: Date.now() }, x, { id });
  if (i >= 0) D.resonators[i] = row; else D.resonators.push(row); delete D.aliases[id];
  const C = clean(D); return C.resonators.some(r => r.id === id) ? { ok: true, doc: C, id } : { ok: false, why: 'That entry is not valid.' };
}
/* upcoming weapons: name, rarity and type only. A weapon card shows no stats until release. */
function putWeapon(doc, x, officialIds) {
  const D = clean(doc), id = slug(x && x.n);
  if (!okId(id) || !str(x.n, 60)) return { ok: false, why: 'Give the weapon a name.' };
  if (officialIds && officialIds.has(id)) return { ok: false, why: 'A released weapon already has the id “' + id + '”.' };
  if (!WTS.includes(x.wt)) return { ok: false, why: 'Choose the weapon type.' };
  if (D.weapons.some(w => w.id === id)) return { ok: false, why: 'That weapon is already in the list.' };
  D.weapons.push({ id, n: x.n, r: x.r, wt: x.wt, ver: x.ver, notes: x.notes }); return { ok: true, doc: clean(D), id };
}
function removeWeapon(doc, id) { const D = clean(doc); D.weapons = D.weapons.filter(w => w.id !== id); return D; }
function linkWeapon(doc, upId, releasedId, officialIds) {
  const D = clean(doc); if (!D.weapons.some(w => w.id === upId)) return { ok: false, why: 'That upcoming weapon is not in the list.' };
  if (!officialIds || !officialIds.has(releasedId)) return { ok: false, why: 'Choose a weapon that is in the game database.' };
  D.weapons = D.weapons.filter(w => w.id !== upId); if (upId !== releasedId) D.aliases['w:' + upId] = releasedId; return { ok: true, doc: clean(D) };
}
function moveWeapon(g, upId, releasedId) { let ch = false; for (const b of (g && g.builds) || []) for (const w of (b && b.weapons) || []) if (w && w.weaponId === upId) { w.weaponId = releasedId; ch = true; } return ch; }
function remove(doc, id) { const D = clean(doc); D.resonators = D.resonators.filter(r => r.id !== id); return D; }
/* release: the upcoming entry goes, an alias stays. releasedId must be in the game database. */
function link(doc, upId, releasedId, officialIds) {
  const D = clean(doc); if (!find(D, upId)) return { ok: false, why: 'That upcoming Resonator is not in the list.' };
  if (!officialIds || !officialIds.has(releasedId)) return { ok: false, why: 'Choose a Resonator that is in the game database.' };
  D.resonators = D.resonators.filter(r => r.id !== upId); if (upId !== releasedId) D.aliases[upId] = releasedId;
  Object.keys(D.aliases).forEach(k => { if (D.aliases[k] === upId) D.aliases[k] = releasedId; });
  return { ok: true, doc: clean(D) };
}
/* move a saved guide to the released id (the guide object is changed in place); returns true when it changed */
function moveGuide(g, upId, releasedId) {
  if (!g || typeof g !== 'object') return false; let ch = false;
  if (g.resonatorId === upId) { g.resonatorId = releasedId; if (g.slug === upId) g.slug = releasedId; if (g.id === upId) g.id = releasedId; ch = true; }
  for (const t of g.recommendedTeams || []) for (const m of (t && t.teammates) || []) if (m && m.resonatorId === upId) { m.resonatorId = releasedId; ch = true; }
  for (const t of g.recommendedTeams || []) for (const m of (t && t.teammates) || []) for (const s of (m && m.substitutes) || []) if (s && s.resonatorId === upId) { s.resonatorId = releasedId; ch = true; }
  return ch;
}
const api = { ELS, WTS, STATUS, TBD, isTBD, tbdOf, slug, okId, blank, clean, merge, find, isUp, resolve, detail, put, remove, link, moveGuide, putWeapon, removeWeapon, linkWeapon, moveWeapon, PATTERN: 'calcharo', FILE: 'content/wuwa/upcoming.json' };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PPWuwaUp = api;
})(typeof window !== 'undefined' ? window : globalThis);
