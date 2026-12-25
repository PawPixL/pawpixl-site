/* PawPixl: Silver Palace damage maths. No page code in here, so it can be checked on its own (see tools/rc104/spcore.test.js).
   Written from the formula the community has published for the launch version. Stats, skill numbers and effect sizes are in silverpalace-lab.json.
   Damage = ATK × defence × skill % × (1 + DMG bonuses) × (1 + deepening) × resistance × CRIT, plus Break DMG on a target that isn't stunned. */
(function (root) {
'use strict';
const t4 = v => Math.trunc(v * 1e4 + (v < 0 ? -1e-6 : 1e-6)) / 1e4, up = v => Math.ceil(v - 1e-9), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ENEMY = { lv: 75, def: 950, res: .1, rres: .5 };                 /* the Thought Experiment training enemy */
const EL = ['Ignis', 'Glacies', 'Fulmen', 'Gravitas', 'Alba', 'Radiatio', 'Ferrugo'];
const blank = () => { const s = { h: 0, a: 0, d: 0, fh: 0, fa: 0, fd: 0, cr: .05, cd: .5, rr: .05, rm: .5, uc: 1, br: 0, bx: 100, dm: 0, b: 0, c: 0, s: 0, u: 0, t: 0, dp: 0, di: 0, rp: 0, rpen: 0, fin: 0, tk: 0, mul: 0, xc: 0, heal: 0 }; EL.forEach(e => { s[e] = 0; s['dp' + e] = 0; }); return s; };
const DERIVED = { '*atk': s => clamp(Math.floor(s.ATK / 100) * .01, 0, .12), '*cr': s => clamp(s.cr, 0, .16), '*bx1': s => clamp((s.bx - 180) * .0012, 0, .096), '*bx2': s => clamp((s.bx - 300) * .0024, 0, .192) };
/* every effect a build brings, with where it comes from. "id" is what the on/off switches use. Effects with a note need a special moment, so they start off. */
function effects(D, b, el) {
  const c = D.char[b.c], out = [], add = (src, id, L, k) => (L || []).forEach((e, i) => { if (e.e && e.e !== el) return; if (EL.includes(e.k) && e.k !== el) return; out.push({ id: id + i, src, k: e.k, v: typeof e.v === 'number' ? e.v * (k || 1) : e.v, m: e.m, g: e.g, n: e.n || '', always: !!e.s }); });
  add('Passive', 'p', c.pas); for (let i = 0; i < b.psy; i++) add('Psyche ' + (i + 1), 'y' + (i + 1) + '.', c.psy[i]);
  const M = D.motive[b.mot]; if (M) add('Motive', 'm', M.fx, 1 + .25 * (b.mr - 1));
  if (D.set[b.set]) add('Implement set', 's', D.set[b.set].fx); if (D.epi[b.epi]) add('Epiphany', 'e', D.epi[b.epi].fx);
  (b.cat || []).forEach(k => { if (k === 'green-vitriol' && !b.cat.includes('wolframite') || k === 'lotus-agate' && !b.cat.includes('wolframite')) return; add('Catalyst', 'c.' + k, D.cat[k]); });
  return out;
}
const isOn = (b, e) => { const o = b.fx || {}; return e.always || (b.fight !== false && (o[e.id] === undefined ? !e.n : !!o[e.id])); };
function stats(D, b, el) {
  const c = D.char[b.c], g = D.grow[b.lv], M = D.motive[b.mot], mg = D.mgrow[b.lv], s = blank(); s.bx = c.bx;
  const B = { hp: t4(c.b[0] * g[0]) + (M ? t4(M.b[0] * mg[0]) : 0), atk: t4(c.b[1] * g[1]) + (M ? t4(M.b[1] * mg[1]) : 0), def: t4(c.b[2] * g[2]) };
  const put = (k, v) => { if (k in s) s[k] += v; };
  c.nodes.forEach(([lv, k, v]) => { if (lv <= b.lv) put(k, v); });
  if (M) put(M.sub[0], M.sub[1][b.mr - 1]);
  const S = D.set[b.set]; if (S) { S.main.forEach(([k, v]) => put(k, v)); S.sub.forEach(([k, v]) => put(k, v[b.su])); }
  const E = D.epi[b.epi]; if (E) { put(E.main[0], E.main[1]); put(E.sub[0], E.sub[1][b.su]); [...new Set(b.add || [])].slice(0, 4).forEach(k => { if (D.add[k]) put(k, D.add[k][b.al]); }); }
  const F = effects(D, b, el).filter(e => isOn(b, e)), move = {}, met = {};
  const val = () => { s.ATK = t4(B.atk * (1 + s.a) + s.fa); s.HP = t4(B.hp * (1 + s.h) + s.fh); s.DEF = t4(B.def * (1 + s.d) + s.fd); };
  F.filter(e => !e.m && !e.g && typeof e.v === 'number').forEach(e => put(e.k, e.v)); val();
  F.filter(e => typeof e.v === 'string').forEach(e => put(e.k, DERIVED[e.v](s))); val();
  F.filter(e => e.g).forEach(e => { const ok = e.g[1] ? s[e.g[0]] > e.g[2] + 1e-9 : s[e.g[0]] >= e.g[2] - 1e-9; met[e.id] = ok; if (ok) put(e.k, e.v); }); val();
  F.filter(e => e.m).forEach(e => { (move[e.m] = move[e.m] || {})[e.k] = ((move[e.m] || {})[e.k] || 0) + e.v; });
  s.base = B; s.move = move; s.met = met; return s;
}
/* one hit. "o" lets the tests pass exact numbers */
function hit(o) {
  const def = t4((o.lv * 10 + 200) / (o.lv * 10 + 200 + o.def * (1 - clamp(o.di || 0, 0, 1)))), base = t4(t4(o.atk * def) * t4(o.scale * (1 + (o.mul || 0))));
  const run = extra => t4(t4(t4(base * (1 + o.bonus + extra)) * (1 + (o.deep || 0))) * (1 + Math.max((o.pen || 0) - o.res, -1)));
  const n = run(0), c = o.xc ? run(o.xc) : n, brk = t4(n * t4((o.co || 0) * (o.br || 0))), f = 1 + (o.fin || 0), cr = clamp(o.cr, 0, 1);
  return { non: up((n + brk) * f), crit: up((c * (1 + o.cd) + brk) * f), avg: up((n * (1 - cr) + c * (1 + o.cd) * cr + brk) * f) };
}
function moves(D, b, el, S) {
  const c = D.char[b.c]; return c.mv.map(m => { const s = Object.assign({}, S); [S.move[m.t], m.tag && S.move[m.tag]].forEach(x => { if (x) Object.keys(x).forEach(k => { s[k] = (s[k] || 0) + x[k]; }); });
    const atk = t4(S.base.atk * (1 + s.a) + s.fa);
    return Object.assign({ n: m.n, t: m.t, core: !!m.c }, hit({ lv: b.lv, atk, def: ENEMY.def, di: s.di, scale: m.s[b.sk - 1], mul: s.mul, bonus: s.dm + s[m.t] + s[el] + s.tk, deep: s.dp + s['dp' + el], pen: s.rpen, res: ENEMY.res, cr: s.cr, cd: s.cd, xc: s.xc, co: c.co, br: s.br, fin: s.fin })); });
}
function burst(D, b, el, S) { const n = S.ATK * D.res[el] * (1 + S.dm + S[el] + S.tk) * (1 + S.dp + S['dp' + el]) * (1 + Math.max(S.rpen - ENEMY.res, -1)) * Math.max(0, 1 + (S.rp - ENEMY.rres) / 2) * (1 + S.fin), r = clamp(S.rr, 0, 1); return { non: up(n), avg: up(n * (1 + r * S.rm)), crit: up(n * (1 + S.rm)) }; }
/* "score" only ranks gear: every main hit once, plus the share of a Resonance those hits build up */
function calc(D, b, ch) { const S = stats(D, b, ch.el), M = moves(D, b, ch.el, S), R = burst(D, b, ch.el, S), res = /^Resonance/.test(ch.st), c = D.char[b.c], bars = c.mv.filter(m => m.c).reduce((a, m) => a + m.g[b.sk - 1], 0) * (c.re || 1) / D.bar; return { S, M, R, res, score: M.filter(m => m.core).reduce((a, m) => a + m.avg, 0) + R.avg * bars }; }
root.PPSilverCore = { calc, stats, effects, isOn, hit, ENEMY, EL };
if (typeof module !== 'undefined') module.exports = root.PPSilverCore;
})(typeof window !== 'undefined' ? window : globalThis);
