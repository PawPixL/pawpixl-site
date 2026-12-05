/* PawPixl: Create a Graphic for Wuthering Waves (/wuwa/create).
   Makes a shareable picture from what a player saved in My WuWa Roster and My WuWa Teams: a build card, a team card and
   a roster showcase, in the same three sizes and with the same page layout (cg classes) as the Genshin creator.
   WuWa data only. It reads the WuWa roster (pp.wuwa.roster) through wuwa-roster-core.js and never touches the Genshin
   roster, the Genshin creator (create.js) or any account. Everything is drawn in this browser on a canvas; nothing is
   uploaded. Only what the player saved is drawn. Anything not saved is shown as not saved, never filled in.
   No damage numbers and no calculated stats: the stat panel shows exactly what the player typed. */
(function () {
'use strict';
const RC = window.PPWuwaRoster, KEY = 'pp.wuwa.roster', SKEY = 'pp.wuwa.create';
const FMT = { v: [1080, 1920, 'Vertical', '1080 × 1920'], s: [1080, 1080, 'Square', '1080 × 1080'], l: [1920, 1080, 'Landscape', '1920 × 1080'] };
const KINDS = [['build', 'Build card'], ['team', 'Team card'], ['roster', 'Roster showcase']];
const TEAL = '#19d3b5', GOLD = '#f2c45a', INK = '#f3f5fb', MUT = 'rgba(232,236,248,.66)', DIM = 'rgba(232,236,248,.42)';
const BODY = 'Poppins, "Noto Sans", system-ui, -apple-system, "Segoe UI", sans-serif', DISP = 'Anton, Poppins, system-ui, sans-serif';
const EL2 = { Glacio: ['#3aa8ff', '#a9dcff'], Fusion: ['#ff6a3d', '#ffb08a'], Electro: ['#a066ff', '#d3b6ff'], Aero: ['#2fd3a8', '#9ff0d8'], Spectro: ['#e7c13c', '#fff0a8'], Havoc: ['#d0457f', '#f2a0c4'] };
const NEUT = ['#19d3b5', '#f2c45a'];
const RARC = { 5: ['#a8692f', '#e0a54e'], 4: ['#6b4f9e', '#a681d6'], 3: ['#3d6c99', '#6aa6d6'], 2: ['#3f7a5b', '#6fb48d'], 1: ['#5c636e', '#8b939e'] };
const FLAT = new Set(['hp', 'attack', 'def']);
const FSHORT = { basic: 'Basic', skill: 'Skill', forte: 'Forte', liberation: 'Liberation', intro: 'Intro' };
const DEF = { subs: true, panel: true, note: false, forte: true, el: '', rar: '' };
let C = null, X = null, D = null, DOC = null, st = null, TOKEN = 0, LAST = null;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const $ = id => document.getElementById(id);
const IMG = new Map();
function loadImg(src) { if (!src) return Promise.resolve(null); if (IMG.has(src)) return IMG.get(src); const p = new Promise(res => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); IMG.set(src, p); return p; }
const artSrc = p => D.A[p] ? C.B + 'art/' + p + '.webp' : '';
const headSrc = id => C.headSrc(id, D.A) || artSrc('res/' + id + '-head');
const fmtV = (stat, v) => v == null ? '' : FLAT.has(stat) ? String(Math.round(v)) : (Math.round(v * 10) / 10) + '%';

/* ---------- drawing helpers (the same look as the Genshin creator: dark backdrop, colour glow, PAWPIXL mark) ---------- */
const F = (c, w, px, fam) => { c.font = w + ' ' + Math.max(8, Math.round(px)) + 'px ' + (fam || BODY); };
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function ell(c, t, maxW) { t = String(t == null ? '' : t); if (c.measureText(t).width <= maxW) return t; let lo = 0, hi = t.length; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c.measureText(t.slice(0, m).trimEnd() + '…').width <= maxW) lo = m; else hi = m - 1; } return lo ? t.slice(0, lo).trimEnd() + '…' : '…'; }
function fit(c, t, maxW, max, min, w, fam) { let px = max; for (; px > min; px -= 2) { F(c, w, px, fam); if (c.measureText(t).width <= maxW) return { px, t }; } F(c, w, min, fam); return { px: min, t: ell(c, t, maxW) }; }
function wrap(c, t, maxW, maxLines) {
  const out = []; String(t || '').split(/\n/).forEach(par => { let line = ''; par.split(/\s+/).filter(Boolean).forEach(w => { const tr = line ? line + ' ' + w : w; if (c.measureText(tr).width <= maxW) { line = tr; return; } if (line) out.push(line); line = c.measureText(w).width <= maxW ? w : ell(c, w, maxW); }); if (line) out.push(line); });
  if (maxLines && out.length > maxLines) { const cut = out.slice(0, maxLines); cut[maxLines - 1] = ell(c, cut[maxLines - 1] + ' …', maxW); CUT.push(t); return cut; } return out;
}
let CUT = [];
function hex(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function mix(a, b, t) { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }
const rgba = (h, a) => 'rgba(' + hex(h).join(',') + ',' + a + ')';
function backdrop(c, W, H, cols) {
  c.fillStyle = '#090c17'; c.fillRect(0, 0, W, H); const R = Math.max(W, H);
  let g = c.createRadialGradient(W * .12, H * .02, 0, W * .12, H * .02, R * .75); g.addColorStop(0, rgba(cols[0], .36)); g.addColorStop(1, rgba(cols[0], 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  g = c.createRadialGradient(W * .95, H * .98, 0, W * .95, H * .98, R * .7); g.addColorStop(0, rgba(cols[1], .2)); g.addColorStop(1, rgba(cols[1], 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.strokeStyle = rgba(cols[1], .09); c.lineWidth = 2; [.32, .46, .6].forEach(k => { c.beginPath(); c.arc(W * .92, H * .06, R * k, 0, Math.PI * 2); c.stroke(); }); c.restore();
  g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, R * .85); g.addColorStop(0, 'rgba(5,7,14,0)'); g.addColorStop(1, 'rgba(5,7,14,.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]); c.fillStyle = g; c.fillRect(0, 0, W, 10); c.fillRect(0, H - 6, W, 6);
}
function brand(c, W, H, M, tag) {
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; F(c, 400, 34, DISP); const g = c.createLinearGradient(M, 0, M + 190, 0); g.addColorStop(0, TEAL); g.addColorStop(1, GOLD); c.fillStyle = g; c.save(); try { c.letterSpacing = '3px'; } catch (e) {} c.fillText('PAWPIXL', M, M + 30); c.restore();
  if (tag) { F(c, 600, 22, BODY); c.fillStyle = MUT; c.textAlign = 'right'; c.fillText(ell(c, tag, W - 2 * M - 230), W - M, M + 27); }
  const hl = c.createLinearGradient(M, 0, W - M, 0); hl.addColorStop(0, 'rgba(255,255,255,.22)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = hl; c.fillRect(M, M + 46, W - 2 * M, 1.5);
  F(c, 700, 22, BODY); c.fillStyle = 'rgba(232,236,248,.72)'; c.textAlign = 'center'; c.save(); try { c.letterSpacing = '1.5px'; } catch (e) {} c.fillText('pawpixl.com', W / 2, H - M + 18); c.restore();
}
function tile(c, img, x, y, sz, cols, letter) {
  rr(c, x, y, sz, sz, sz * .2); const g = c.createLinearGradient(x, y, x + sz, y + sz); g.addColorStop(0, mix(cols[0], '#0b0e1a', .25)); g.addColorStop(1, mix(cols[1], '#0b0e1a', .5)); c.fillStyle = g; c.fill(); c.lineWidth = Math.max(1.5, sz * .02); c.strokeStyle = rgba(cols[1], .75); c.stroke();
  if (img) { c.save(); rr(c, x, y, sz, sz, sz * .2); c.clip(); const k = Math.max(sz / img.width, sz / img.height), w = img.width * k, h = img.height * k; c.imageSmoothingQuality = 'high'; c.drawImage(img, x + (sz - w) / 2, y + (sz - h) / 2, w, h); c.restore(); }
  else { F(c, 400, sz * .46, DISP); c.fillStyle = 'rgba(255,255,255,.8)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(letter || '?').slice(0, 1).toUpperCase(), x + sz / 2, y + sz / 2 + sz * .03); }
}
/* a picture that fills a rounded box (cover), keeping the top of the art in view */
function cover(c, img, x, y, w, h, r, cols, letter) {
  c.save(); rr(c, x, y, w, h, r); const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, mix(cols[0], '#0b0e1a', .5)); g.addColorStop(1, mix(cols[1], '#0b0e1a', .72)); c.fillStyle = g; c.fill(); c.clip();
  if (img) { const k = Math.max(w / img.width, h / img.height), iw = img.width * k, ih = img.height * k; c.imageSmoothingQuality = 'high'; c.drawImage(img, x + (w - iw) / 2, y + (h - ih) * .12, iw, ih); }
  else { F(c, 400, Math.min(w, h) * .5, DISP); c.fillStyle = 'rgba(255,255,255,.8)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(letter || '?').slice(0, 1).toUpperCase(), x + w / 2, y + h / 2); }
  const f = c.createLinearGradient(0, y + h * .62, 0, y + h); f.addColorStop(0, 'rgba(9,12,23,0)'); f.addColorStop(1, 'rgba(9,12,23,.78)'); c.fillStyle = f; c.fillRect(x, y + h * .62, w, h * .38);
  c.restore(); c.save(); rr(c, x + 1.5, y + 1.5, w - 3, h - 3, r); c.lineWidth = 3; const b = c.createLinearGradient(x, y, x + w, y + h); b.addColorStop(0, cols[1]); b.addColorStop(1, cols[0]); c.strokeStyle = b; c.globalAlpha = .85; c.stroke(); c.restore();
}
function chips(c, list, x, y, w, s, cols, align) {
  F(c, 700, 20 * s, BODY); const W2 = list.map(t => c.measureText(t).width + 28 * s), tot = W2.reduce((a, b) => a + b, 0) + 10 * s * (list.length - 1); let cx = align === 'center' ? x + (w - Math.min(tot, w)) / 2 : x;
  list.forEach((t, i) => { if (cx + W2[i] > x + w + 1) return; rr(c, cx, y, W2[i], 36 * s, 18 * s); c.fillStyle = i === 0 ? rgba(cols[0], .3) : 'rgba(255,255,255,.08)'; c.fill(); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, cx + W2[i] / 2, y + 19 * s); cx += W2[i] + 10 * s; }); c.textAlign = 'left'; c.textBaseline = 'top';
}
/* a titled panel around a block. A block is (w, s) => { h, draw(x, y) } */
function panel(c, title, inner, accent) {
  return (w, s) => { const th = 44 * s, pad = 18 * s, body = inner(w - 2 * pad, s); return { h: th + body.h + 2 * pad - 6 * s, draw(x, y) {
    rr(c, x, y, w, th + body.h + 2 * pad - 6 * s, 20 * s); c.fillStyle = 'rgba(10,14,26,.62)'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.09)'; c.stroke();
    rr(c, x + pad, y + pad + 1 * s, 5 * s, 20 * s, 2.5 * s); c.fillStyle = accent; c.fill(); F(c, 800, 18 * s, BODY); c.fillStyle = accent; c.textAlign = 'left'; c.textBaseline = 'top'; c.save(); try { c.letterSpacing = (2.4 * s) + 'px'; } catch (e) {} c.fillText(title.toUpperCase(), x + pad + 16 * s, y + pad); c.restore();
    body.draw(x + pad, y + pad + th - 6 * s); } }; };
}
const line = (c, text, color) => (w, s) => ({ h: 30 * s, draw(x, y) { F(c, 600, 21 * s, BODY); c.fillStyle = color || DIM; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(ell(c, text, w), x, y + 2 * s); } });

/* ---------- what the player saved, read once per picture ---------- */
function loadDoc() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); return j ? RC.clean(j, X) : RC.blank(); } catch (e) { return RC.blank(); } }
const rv = id => DOC.resonators[id] || {};
const own = id => rv(id).own === 'own';
const owned = () => D.R.filter(r => own(r.id));
function build(id) {
  const R = X.R[id], x = rv(id), w = x.weapon ? DOC.weapons.find(y => y.uid === x.weapon) : null, E = (x.echoes || []).map(u => DOC.echoes.find(y => y.uid === u)).filter(Boolean);
  return { id, R, x, w, W: w ? X.W[w.id] : null, E, son: RC.sonataActive(x, DOC, X), cols: EL2[R.el] || NEUT, cost: E.reduce((a, e) => a + e.cost, 0) };
}

/* ---------- blocks ---------- */
function weaponBlock(c, B, IM) {
  return (w, s) => { const sz = 104 * s; if (!B.w) return line(c, 'No weapon saved in My Roster')(w, s);
    return { h: sz, draw(x, y) { tile(c, IM.get(artSrc('weapons/' + B.w.id)), x, y, sz, RARC[B.W.r] || RARC[4], B.W.n); const tx = x + sz + 18 * s, tw = w - sz - 18 * s; const f = fit(c, B.W.n, tw, 30 * s, 20 * s, 700);
      F(c, 700, f.px, BODY); c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(f.t, tx, y + 8 * s); F(c, 600, 21 * s, BODY); c.fillStyle = MUT; c.fillText('Lv ' + B.w.lv + ' · Rank ' + B.w.rank, tx, y + 48 * s);
      F(c, 700, 18 * s, BODY); c.fillStyle = GOLD; c.fillText('★'.repeat(B.W.r || 0), tx, y + 78 * s); } }; };
}
function forteBlock(c, B) {
  return (w, s) => { const f = B.x.forte; if (!f) return line(c, 'Forte levels not saved')(w, s); const n = RC.FORTE.length, gap = 10 * s, cw = (w - gap * (n - 1)) / n, h = 78 * s;
    return { h, draw(x, y) { RC.FORTE.forEach((k, i) => { const cx = x + i * (cw + gap); rr(c, cx, y, cw, h, 14 * s); c.fillStyle = 'rgba(255,255,255,.06)'; c.fill(); const v = f[k];
      F(c, 800, 30 * s, BODY); c.fillStyle = v ? INK : DIM; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(v ? String(v) : '–', cx + cw / 2, y + 8 * s); const lf = fit(c, FSHORT[k], cw - 8 * s, 15 * s, 10 * s, 600); F(c, 600, lf.px, BODY); c.fillStyle = MUT; c.fillText(lf.t, cx + cw / 2, y + 50 * s); }); } }; };
}
function echoBlock(c, B, IM, opt) {
  return (w, s) => { if (!B.E.length) return line(c, 'No Echoes saved in My Roster')(w, s);
    const sz = 92 * s, gap = 12 * s, rows = B.E.map(e => { const subs = opt.subs && e.subs ? e.subs.map(q => RC.LABEL[q.stat] + (q.value != null ? ' ' + fmtV(q.stat, q.value) : '')) : []; F(c, 500, 17 * s, BODY); const L = subs.length ? wrap(c, subs.join('  ·  '), w - sz - 18 * s, 2) : []; return { e, L, h: Math.max(sz, 62 * s + L.length * 24 * s) }; });
    return { h: rows.reduce((a, r) => a + r.h, 0) + gap * (rows.length - 1), draw(x, y) { let yy = y; rows.forEach(r => { const e = r.e, ED = X.E[e.id] || {}, tx = x + sz + 18 * s, tw = w - sz - 18 * s, main = B.x.mainEcho === e.uid;
      tile(c, IM.get(artSrc('echoes/' + e.id)), x, yy, sz, RARC[e.rarity] || RARC[5], ED.n);
      F(c, 800, 16 * s, BODY); const cb = e.cost + ''; rr(c, x + sz - 30 * s, yy + sz - 30 * s, 26 * s, 26 * s, 8 * s); c.fillStyle = 'rgba(8,10,20,.88)'; c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(cb, x + sz - 17 * s, yy + sz - 16 * s);
      const mv = e.main ? RC.LABEL[e.main.stat] + (e.main.value != null ? ' ' + fmtV(e.main.stat, e.main.value) : '') : ''; F(c, 700, 20 * s, BODY); const mw = mv ? Math.min(c.measureText(mv).width, tw * .5) : 0;
      const nf = fit(c, (main ? '◆ ' : '') + (ED.n || e.id), tw - mw - (mv ? 14 * s : 0), 24 * s, 17 * s, 700); F(c, 700, nf.px, BODY); c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(nf.t, tx, yy + 2 * s);
      if (mv) { F(c, 700, 20 * s, BODY); c.fillStyle = GOLD; c.textAlign = 'right'; c.fillText(ell(c, mv, tw * .5), x + w, yy + 4 * s); }
      F(c, 600, 17 * s, BODY); c.fillStyle = MUT; c.textAlign = 'left'; c.fillText(ell(c, e.cost + '-cost · +' + e.lv + (e.set ? ' · ' + ((X.S[e.set] || {}).n || e.set) : ' · no Sonata saved') + (mv ? '' : ' · main stat not saved'), tw), tx, yy + 32 * s);
      F(c, 500, 17 * s, BODY); c.fillStyle = 'rgba(232,236,248,.8)'; r.L.forEach((l, i) => c.fillText(l, tx, yy + 60 * s + i * 24 * s)); yy += r.h + gap; }); } }; };
}
function sonataBlock(c, B, IM) {
  return (w, s) => { if (!B.son.length) return line(c, B.E.length ? 'No Sonata bonus active' : 'No Echoes saved, so no Sonata bonus')(w, s); const sz = 52 * s, gap = 10 * s;
    return { h: B.son.length * sz + gap * (B.son.length - 1), draw(x, y) { B.son.forEach((q, i) => { const yy = y + i * (sz + gap), img = IM.get(artSrc('sonata/' + q.set)); rr(c, x, yy, sz, sz, sz / 2); c.fillStyle = rgba(B.cols[0], .22); c.fill(); if (img) c.drawImage(img, x + 6 * s, yy + 6 * s, sz - 12 * s, sz - 12 * s);
      const pc = q.pieces[q.pieces.length - 1] + '-piece'; F(c, 700, 20 * s, BODY); const pw = c.measureText(pc).width; c.fillStyle = GOLD; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(pc, x + w, yy + sz / 2 + 1);
      F(c, 700, 22 * s, BODY); c.fillStyle = INK; c.textAlign = 'left'; c.fillText(ell(c, (X.S[q.set] || {}).n || q.set, w - sz - 26 * s - pw), x + sz + 14 * s, yy + sz / 2 + 1); }); } }; };
}
function statBlock(c, B) {
  return (w, s) => { const P = B.x.panel || {}, K = RC.PANEL.filter(k => P[k] != null), cols = w > 700 * s ? 3 : 2, rh = 40 * s, rows = Math.ceil(K.length / cols), cw = w / cols;
    return { h: rows * rh + 26 * s, draw(x, y) { K.forEach((k, i) => { const cx = x + (i % cols) * cw, cy = y + Math.floor(i / cols) * rh; c.textBaseline = 'top'; F(c, 700, 21 * s, BODY); const vt = fmtV(k, P[k]), vw = c.measureText(vt).width; c.fillStyle = INK; c.textAlign = 'right'; c.fillText(vt, cx + cw - 22 * s, cy + 3 * s); F(c, 600, 19 * s, BODY); c.fillStyle = MUT; c.textAlign = 'left'; c.fillText(ell(c, RC.LABEL[k], cw - 34 * s - vw), cx, cy + 4 * s); });
      F(c, 500, 15 * s, BODY); c.fillStyle = DIM; c.textAlign = 'left'; c.fillText('As typed in My Roster. PawPixl does not calculate these.', x, y + rows * rh + 4 * s); } }; };
}
function noteBlock(c, text) { return (w, s) => { F(c, 500, 20 * s, BODY); const L = wrap(c, text, w, 4); return { h: L.length * 29 * s, draw(x, y) { F(c, 500, 20 * s, BODY); c.fillStyle = 'rgba(232,236,248,.86)'; c.textAlign = 'left'; c.textBaseline = 'top'; L.forEach((l, i) => c.fillText(l, x, y + i * 29 * s)); } }; }; }
function idText(c, B, align) {
  return (w, s) => { const nm = fit(c, B.R.n, w, 96 * s, 40 * s, 400, DISP), list = ['Lv ' + (B.x.lv || '?'), 'S' + (B.x.chain || 0)].concat(B.E.length ? ['Echo cost ' + B.cost + ' of 12'] : []);
    return { h: 34 * s + nm.px * 1.1 + 34 * s + 48 * s, draw(x, y) { const ax = align === 'center' ? x + w / 2 : x; F(c, 700, 24 * s, BODY); c.fillStyle = GOLD; c.textAlign = align || 'left'; c.textBaseline = 'top'; c.save(); try { c.letterSpacing = (5 * s) + 'px'; } catch (e) {} c.fillText('★'.repeat(B.R.r || 0), ax, y); c.restore();
      F(c, 400, nm.px, DISP); c.fillStyle = INK; c.fillText(nm.t, ax, y + 34 * s); F(c, 600, 23 * s, BODY); c.fillStyle = B.cols[1]; c.fillText(B.R.el + ' · ' + B.R.wt, ax, y + 34 * s + nm.px * 1.1); chips(c, list, x, y + 34 * s + nm.px * 1.1 + 40 * s, w, s, B.cols, align); } }; };
}
const artBlock = (c, B, IM, ratio) => (w, s) => ({ h: w * ratio, draw(x, y) { cover(c, IM.get(artSrc('res/' + B.id + '-art')) || IM.get(headSrc(B.id)), x, y, w, w * ratio, 26 * s, B.cols, B.R.n); } });
/* art on the left, name and chips on the right */
function heroRow(c, B, IM) { return (w, s) => { const aw = w * .4, ah = aw * 1.18, t = idText(c, B)(w - aw - 30 * s, s); return { h: Math.max(ah, t.h), draw(x, y) { cover(c, IM.get(artSrc('res/' + B.id + '-art')) || IM.get(headSrc(B.id)), x, y, aw, ah, 26 * s, B.cols, B.R.n); t.draw(x + aw + 30 * s, y + Math.max(0, (ah - t.h) / 2)); } }; }; }
const side = (a, b, ratio) => (w, s) => { const g = 20 * s, wa = (w - g) * (ratio || .5), A = a(wa, s), Bk = b(w - g - wa, s); return { h: Math.max(A.h, Bk.h), draw(x, y) { A.draw(x, y); Bk.draw(x + wa + g, y); } }; };

/* columns of blocks, shrunk together until every column fits its height */
function compose(cols, area, max) {
  let s = max || 1, made = null; const gap = () => 20 * s;
  for (; s >= .46; s -= .02) { made = cols.map(col => col.blocks.map(b => b(col.w, s))); if (made.every((M, i) => M.reduce((a, m) => a + m.h, 0) + gap() * (M.length - 1) <= area.h)) break; }
  const fitOk = s >= .46; cols.forEach((col, i) => { const M = made[i], tot = M.reduce((a, m) => a + m.h, 0), spare = area.h - tot - gap() * (M.length - 1), extra = M.length > 1 ? Math.min(gap() * 1.2, Math.max(0, spare) / (M.length - 1)) : 0; let y = area.y; M.forEach(m => { m.draw(col.x, y); y += m.h + gap() + extra; }); });
  return { scale: Math.round(s * 100) / 100, fit: fitOk };
}

/* ---------- the three pictures ---------- */
function imgsOf(B) { return [artSrc('res/' + B.id + '-art'), headSrc(B.id), B.w ? artSrc('weapons/' + B.w.id) : ''].concat(B.E.map(e => artSrc('echoes/' + e.id)), B.son.map(q => artSrc('sonata/' + q.set))); }
function drawBuild(c, W, H, IM) {
  const B = build(st.c), M = 56, A = B.cols[1], o = st.opt; backdrop(c, W, H, B.cols); brand(c, W, H, M, 'My build · Wuthering Waves');
  const area = { y: M + 72, h: H - 2 * M - 72 - 26 }, P = (t, b) => panel(c, t, b, A);
  const pWeapon = P('Weapon', weaponBlock(c, B, IM)), pForte = P('Forte', forteBlock(c, B)), pEcho = P('Echoes', echoBlock(c, B, IM, o)), pSon = P('Sonata', sonataBlock(c, B, IM));
  const pStat = o.panel && B.x.panel ? P('Stat panel', statBlock(c, B)) : null, pNote = o.note && B.x.note ? P('Note', noteBlock(c, B.x.note)) : null, more = [pStat, pNote].filter(Boolean);
  if (st.fmt === 'v') return compose([{ x: M, w: W - 2 * M, blocks: [heroRow(c, B, IM), o.forte ? side(pWeapon, pForte, .5) : pWeapon, pEcho, pSon].concat(more) }], area);
  if (st.fmt === 's') { const lw = 400, g = 28; return compose([{ x: M, w: lw, blocks: [artBlock(c, B, IM, .78), idText(c, B), pWeapon].concat(o.forte ? [pForte] : []) }, { x: M + lw + g, w: W - 2 * M - lw - g, blocks: [pEcho, pSon].concat(more) }], area); }
  const g = 30, w1 = 500, w3 = 700, w2 = W - 2 * M - w1 - w3 - 2 * g;
  return compose([{ x: M, w: w1, blocks: [artBlock(c, B, IM, 1.12), idText(c, B)] }, { x: M + w1 + g, w: w2, blocks: [pWeapon].concat(o.forte ? [pForte] : [], [pSon], more) }, { x: M + w1 + g + w2 + g, w: w3, blocks: [pEcho] }], area, 1.12);
}
function curTeam() { return DOC.teams.find(t => t.uid === st.team) || null; }
function memberBlock(c, B, IM, tall) {
  return (w, s) => { const ok = own(B.id), aw = tall ? w : 190 * s, ah = tall ? Math.min(w * .92, 360 * s) : 230 * s, tw = tall ? w : w - aw - 24 * s;
    const lines = ok ? [['Weapon', B.w ? B.W.n + ' · Lv ' + B.w.lv + ' · R' + B.w.rank : 'Not saved'], ['Sonata', B.son.length ? B.son.map(q => ((X.S[q.set] || {}).n || q.set) + ' ' + q.pieces[q.pieces.length - 1] + 'pc').join(', ') : B.E.length ? 'No bonus active' : 'No Echoes saved'], ['Main Echo', B.x.mainEcho ? ((X.E[(DOC.echoes.find(e => e.uid === B.x.mainEcho) || {}).id] || {}).n || 'Not saved') : 'Not saved']] : [];
    const nm = fit(c, B.R.n, tw, 58 * s, 30 * s, 400, DISP), th = nm.px * 1.12 + 32 * s + 48 * s + lines.length * 56 * s;
    return { h: tall ? ah + 20 * s + th : Math.max(ah, th), draw(x, y) { cover(c, IM.get(artSrc('res/' + B.id + '-art')) || IM.get(headSrc(B.id)), x, y, aw, ah, 22 * s, B.cols, B.R.n); const tx = tall ? x : x + aw + 24 * s; let yy = tall ? y + ah + 20 * s : y + Math.max(0, (ah - th) / 2);
      F(c, 400, nm.px, DISP); c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(nm.t, tx, yy); yy += nm.px * 1.12; F(c, 600, 21 * s, BODY); c.fillStyle = B.cols[1]; c.fillText(B.R.el + ' · ' + B.R.wt, tx, yy); yy += 32 * s;
      if (ok) chips(c, ['Lv ' + (B.x.lv || '?'), 'S' + (B.x.chain || 0)], tx, yy, tw, s, B.cols); else { const nf = fit(c, 'Not marked as owned', tw, 20 * s, 13 * s, 600); F(c, 600, nf.px, BODY); c.fillStyle = DIM; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(nf.t, tx, yy + 6 * s); } yy += 48 * s;
      lines.forEach(([k, v]) => { c.textAlign = 'left'; c.textBaseline = 'top'; F(c, 800, 14 * s, BODY); c.fillStyle = MUT; c.save(); try { c.letterSpacing = (1.6 * s) + 'px'; } catch (e) {} c.fillText(k.toUpperCase(), tx, yy); c.restore(); const vf = fit(c, v, tw, 20 * s, 14 * s, 600); F(c, 600, vf.px, BODY); c.fillStyle = /^(Not saved|No )/.test(v) ? DIM : INK; c.fillText(vf.t, tx, yy + 20 * s); yy += 56 * s; }); } }; };
}
function titleBlock(c, title, sub, accent) { return (w, s) => { const f = fit(c, title, w, 84 * s, 36 * s, 400, DISP); return { h: f.px * 1.1 + (sub ? 36 * s : 0), draw(x, y) { F(c, 400, f.px, DISP); c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(f.t, x, y); if (sub) { F(c, 600, 23 * s, BODY); c.fillStyle = accent || MUT; c.fillText(ell(c, sub, w), x, y + f.px * 1.1 + 4 * s); } } }; }; }
function drawTeam(c, W, H, IM) {
  const t = curTeam(), Bs = t.members.map(build), cols = Bs[0].cols, M = 56, o = st.opt; backdrop(c, W, H, [Bs[0].cols[0], Bs[2].cols[1]]); brand(c, W, H, M, 'My team · Wuthering Waves');
  const head = titleBlock(c, t.name, [...new Set(Bs.map(b => b.R.el))].join(' · '), cols[1]), note = o.note && t.notes ? panel(c, 'Notes', noteBlock(c, t.notes), cols[1]) : null;
  if (st.fmt !== 'v') { const hd = head(W - 2 * M, st.fmt === 's' ? .8 : 1); hd.draw(M, M + 72); const top = M + 72 + hd.h + 22, g = st.fmt === 's' ? 16 : 26, cw = (W - 2 * M - 2 * g) / 3, nh = note ? 150 : 0;
    const r = compose(Bs.map((b, i) => ({ x: M + i * (cw + g), w: cw, blocks: [panel(c, 'Resonator ' + (i + 1), memberBlock(c, b, IM, true), b.cols[1])] })), { y: top, h: H - M - 26 - top - nh }, 1.3); if (note) { const n = note(W - 2 * M, .8); n.draw(M, H - M - 26 - n.h); } return r; }
  return compose([{ x: M, w: W - 2 * M, blocks: [head].concat(Bs.map((b, i) => panel(c, 'Resonator ' + (i + 1), memberBlock(c, b, IM, false), b.cols[1])), note ? [note] : []) }], { y: M + 72, h: H - 2 * M - 72 - 26 }, 1.6);
}
function rosterList() { const o = st.opt; return owned().filter(r => (!o.el || r.el === o.el) && (!o.rar || String(r.r) === o.rar)).sort((a, b) => (b.r - a.r) || ((rv(b.id).lv || 0) - (rv(a.id).lv || 0)) || a.n.localeCompare(b.n)); }
/* the largest tile at which the page holds as many Resonators as possible; more than a page full goes onto further pages */
function gridPlan(n, w, h) { const MIN = 132, MAX = 230, G = 16, LAB = 44; let best = null; for (let cols = 2; cols <= 14; cols++) { const sz = Math.min(MAX, (w - G * (cols - 1)) / cols); if (sz < MIN) break; const rows = Math.max(1, Math.floor((h + G) / (sz + LAB + G))), cap = cols * rows; if (!best || (cap >= n && (best.cap < n || sz > best.sz)) || (best.cap < n && cap > best.cap)) best = { cols, rows, sz, cap, G, LAB }; } return best; }
function drawRoster(c, W, H, IM, L) {
  const M = 56, o = st.opt; backdrop(c, W, H, o.el && EL2[o.el] ? EL2[o.el] : NEUT); brand(c, W, H, M, 'My roster · Wuthering Waves');
  const hd = titleBlock(c, 'My Resonators', L.length + ' of ' + D.R.length + ' owned' + (o.el ? ' · ' + o.el : '') + (o.rar ? ' · ' + o.rar + '★' : ''), GOLD)(W - 2 * M, 1); hd.draw(M, M + 72);
  const top = M + 72 + hd.h + 24, ah = H - M - 30 - top, P = gridPlan(L.length, W - 2 * M, ah), pages = Math.max(1, Math.ceil(L.length / P.cap)); st.page = Math.min(st.page, pages - 1); const part = L.slice(st.page * P.cap, (st.page + 1) * P.cap);
  const gw = P.cols * P.sz + P.G * (P.cols - 1), x0 = M + (W - 2 * M - gw) / 2;
  part.forEach((r, i) => { const x = x0 + (i % P.cols) * (P.sz + P.G), y = top + Math.floor(i / P.cols) * (P.sz + P.LAB + P.G), v = rv(r.id); tile(c, IM.get(headSrc(r.id)), x, y, P.sz, RARC[r.r] || RARC[4], r.n);
    const bd = (t, right) => { F(c, 800, P.sz * .12, BODY); const bw = c.measureText(t).width + P.sz * .1, bh = P.sz * .18, bx = right ? x + P.sz - bw - P.sz * .05 : x + P.sz * .05, by = y + P.sz - bh - P.sz * .05; rr(c, bx, by, bw, bh, bh * .35); c.fillStyle = 'rgba(8,10,20,.86)'; c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, bx + bw / 2, by + bh / 2 + 1); };
    if (v.lv) bd('Lv ' + v.lv, false); bd('S' + (v.chain || 0), true); F(c, 600, 19, BODY); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(ell(c, r.n, P.sz + 8), x + P.sz / 2, y + P.sz + 8); });
  if (pages > 1) { F(c, 600, 20, BODY); c.fillStyle = MUT; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillText('Page ' + (st.page + 1) + ' of ' + pages, W - M, H - M + 18); }
  return { scale: 1, fit: true, pages };
}
function empty(c, W, H, text) { backdrop(c, W, H, NEUT); brand(c, W, H, 56, 'Wuthering Waves'); F(c, 600, 30, BODY); c.fillStyle = MUT; c.textAlign = 'center'; c.textBaseline = 'middle'; wrap(c, text, W - 200).forEach((l, i) => c.fillText(l, W / 2, H / 2 + i * 44)); return { empty: true }; }

async function render(cv) {
  const tk = ++TOKEN, [W, H] = FMT[st.fmt] || FMT.v; DOC = loadDoc(); CUT = [];
  let need = [], kind = st.kind, L = [];
  if (kind === 'build') { if (!st.c || !own(st.c)) kind = 'none-b'; else need = imgsOf(build(st.c)); }
  else if (kind === 'team') { const t = curTeam(); if (!t) kind = 'none-t'; else t.members.forEach(id => { need = need.concat(imgsOf(build(id))); }); }
  else { L = rosterList(); if (!L.length) kind = 'none-r'; else need = L.map(r => headSrc(r.id)); }
  try { if (document.fonts && document.fonts.load) await Promise.all([document.fonts.load('400 40px Anton'), document.fonts.load('600 20px Poppins'), document.fonts.load('700 20px Poppins'), document.fonts.load('800 20px Poppins')]); } catch (e) {}
  need = [...new Set(need.filter(Boolean))]; const got = await Promise.all(need.map(loadImg)); if (tk !== TOKEN) return null; const IM = new Map(need.map((s, i) => [s, got[i]]));
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  let rep;
  if (kind === 'build') rep = drawBuild(c, W, H, IM); else if (kind === 'team') rep = drawTeam(c, W, H, IM); else if (kind === 'roster') rep = drawRoster(c, W, H, IM, L);
  else rep = empty(c, W, H, kind === 'none-b' ? 'Choose a Resonator you own.' : kind === 'none-t' ? 'Choose one of your saved teams.' : 'Mark the Resonators you own in My Roster first.');
  rep.kind = kind; rep.cut = CUT.slice(); rep.missing = need.filter((s, i) => !got[i]).length; return (LAST = rep);
}

/* ---------- the page ---------- */
const tools = () => '<nav class="pp-tools" aria-label="Your tools"><a href="/wuwa/roster" data-link>My Roster</a><a href="/wuwa/teams" data-link>My Teams</a><a href="/wuwa/create" data-link aria-current="page">Graphics</a></nav>';
async function page(ctx) {
  C = ctx; const [R, W, E, S, rules, A] = await Promise.all([C.db('resonators'), C.db('weapons'), C.db('echoes'), C.db('sonata'), C.get('db/echo-rules.json').catch(() => ({})), C.art()]);
  X = RC.index({ resonators: R, weapons: W, echoes: E, sonata: S, rules }); D = { R: R.slice().sort((a, b) => a.n.localeCompare(b.n)), A }; DOC = loadDoc();
  C.theme(); C.nav('roster'); C.meta('Create a WuWa graphic · build cards, team cards and roster showcases', 'Turn your saved Wuthering Waves Resonators and teams into a shareable picture. Free, made in your browser.');
  return tools() + '<section class="ros ww-ros ww-cg"><div class="ros-h"><div><div class="eyebrow">My Roster</div><h1 class="disp" style="font-size:40px;margin:8px 0 4px">Create a Graphic</h1><p class="muted">A picture of your own build, team or roster to share. It uses what you saved in My Roster, so there is nothing to type again.</p></div>'
    + '<div class="ros-tools"><a class="btn" href="/wuwa/roster" data-link>My Roster</a><a class="btn" href="/wuwa/teams" data-link>My Teams</a></div></div><div id="wcgroot"></div></section>';
}
function readState() { let sv = {}; try { sv = JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) {} const q = new URLSearchParams(location.search), k = q.get('kind');
  return { kind: KINDS.some(x => x[0] === k) ? k : KINDS.some(x => x[0] === sv.kind) ? sv.kind : 'build', fmt: FMT[q.get('fmt')] ? q.get('fmt') : FMT[sv.fmt] ? sv.fmt : 'v', c: q.get('c') || sv.c || '', team: q.get('team') || sv.team || '', page: 0, opt: Object.assign({}, DEF, sv.opt || {}) }; }
function saveState() { try { localStorage.setItem(SKEY, JSON.stringify({ kind: st.kind, fmt: st.fmt, c: st.c, team: st.team, opt: st.opt })); } catch (e) {} }
function after(m) {
  const root = $('wcgroot'); if (!root) return; st = readState(); const O = owned(); if (!X.R[st.c] || !own(st.c)) st.c = (O[0] || {}).id || ''; if (!curTeam()) st.team = (DOC.teams[0] || {}).uid || '';
  root.innerHTML = '<div class="cg"><div class="cg-side"><div class="ros-seg cg-kinds" role="tablist" aria-label="What to make">' + KINDS.map(([k, t]) => '<button type="button" role="tab" data-wcg-kind="' + k + '">' + t + '</button>').join('') + '</div><div id="wcg-pick"></div>'
    + '<div class="eyebrow cg-e">Size</div><div class="ros-seg cg-fmt">' + Object.keys(FMT).map(k => '<button type="button" data-wcg-fmt="' + k + '"><b>' + FMT[k][2] + '</b><small>' + FMT[k][3] + '</small></button>').join('') + '</div>'
    + '<details class="cg-more" id="wcg-more"><summary>Choose what to show</summary><div id="wcg-tog" class="cg-tog"></div></details>'
    + '<div class="cg-act"><button type="button" class="btn primary" id="wcg-dl">Download PNG</button><button type="button" class="btn" id="wcg-copy" hidden>Copy image</button></div><p class="muted cg-note" id="wcg-msg" role="status" aria-live="polite"></p>'
    + '<p class="muted cg-note">Made in your browser from My WuWa Roster. Nothing is uploaded. Anything you have not saved is shown as not saved, never filled in.</p></div>'
    + '<div class="cg-stage"><div class="cg-frame" id="wcg-frame"><canvas id="wcg-canvas" width="1080" height="1920" role="img" aria-label="Preview of your graphic"></canvas></div><div class="cg-pager" id="wcg-pager" hidden></div></div></div>';
  const cv = $('wcg-canvas'), say = t => { $('wcg-msg').textContent = t || ''; }; if (navigator.clipboard && window.ClipboardItem) $('wcg-copy').hidden = false;
  const sel = (id, label, opts, val) => '<label class="cg-l">' + label + '<select id="' + id + '">' + opts.map(([v, t]) => '<option value="' + esc(v) + '"' + (v === val ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>';
  function drawPick() {
    root.querySelectorAll('[data-wcg-kind]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.wcgKind === st.kind))); root.querySelectorAll('[data-wcg-fmt]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.wcgFmt === st.fmt))); $('wcg-frame').dataset.fmt = st.fmt;
    let h = '', tg = [];
    if (st.kind === 'build') { h = O.length ? '<div class="eyebrow cg-e">Resonator</div>' + sel('wcg-c', 'Resonator to show', O.map(r => [r.id, r.n]), st.c) : '<p class="panel" style="padding:14px">Mark the Resonators you own in <a href="/wuwa/roster" data-link>My Roster</a> first.</p>'; tg = [['forte', 'Forte levels'], ['subs', 'Echo substats'], ['panel', 'Stat panel (what you typed)'], ['note', 'Your note']]; }
    else if (st.kind === 'team') { h = DOC.teams.length ? '<div class="eyebrow cg-e">Team</div>' + sel('wcg-t', 'Team to show', DOC.teams.map(t => [t.uid, t.name]), st.team) : '<p class="panel" style="padding:14px">Save a team in <a href="/wuwa/teams" data-link>My Teams</a> first.</p>'; tg = [['note', 'Team notes']]; }
    else { h = '<div class="eyebrow cg-e">Who to include</div>' + sel('wcg-el', 'Attribute', [['', 'Every attribute']].concat(Object.keys(EL2).map(e => [e, e])), st.opt.el) + sel('wcg-rar', 'Rarity', [['', 'Every rarity'], ['5', '5★ only'], ['4', '4★ only']], st.opt.rar); }
    $('wcg-pick').innerHTML = h; $('wcg-tog').innerHTML = tg.map(([k, t]) => '<label class="cg-ck"><input type="checkbox" data-wcg-opt="' + k + '"' + (st.opt[k] ? ' checked' : '') + '> ' + t + '</label>').join(''); $('wcg-more').hidden = !tg.length;
  }
  async function paint() {
    const r = await render(cv); if (!r) return; const pg = $('wcg-pager');
    if (r.pages > 1) { pg.hidden = false; pg.innerHTML = '<button type="button" class="btn" data-wcg-pg="-1"' + (st.page ? '' : ' disabled') + '>Previous</button><span>Page ' + (st.page + 1) + ' of ' + r.pages + '</span><button type="button" class="btn" data-wcg-pg="1"' + (st.page < r.pages - 1 ? '' : ' disabled') + '>Next</button>'; } else { pg.hidden = true; pg.innerHTML = ''; }
    say(r.empty ? '' : r.fit === false ? 'There is a lot here, so the text is at its smallest. Untick something under “Choose what to show” for a roomier picture.' : r.cut.length ? 'A long note was shortened to fit.' : r.missing ? r.missing + ' picture' + (r.missing > 1 ? 's' : '') + ' could not be loaded. A letter is shown instead.' : '');
    $('wcg-dl').disabled = !!r.empty; cv.setAttribute('aria-label', r.empty ? 'Nothing to show yet' : 'Preview of your ' + st.kind + ' graphic');
  }
  const blob = () => new Promise(res => cv.toBlob(res, 'image/png'));
  const fname = () => 'PawPixl-WuWa-' + (st.kind === 'build' ? st.c : st.kind === 'team' ? 'team' : 'roster' + (LAST && LAST.pages > 1 ? '-' + (st.page + 1) : '')) + '-' + st.fmt + '.png';
  root.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.wcgKind) { st.kind = b.dataset.wcgKind; st.page = 0; saveState(); drawPick(); return paint(); }
    if (b.dataset.wcgFmt) { st.fmt = b.dataset.wcgFmt; st.page = 0; saveState(); drawPick(); return paint(); }
    if (b.dataset.wcgPg) { st.page = Math.max(0, st.page + (+b.dataset.wcgPg)); return paint(); }
    if (b.id === 'wcg-dl') { if (LAST && LAST.empty) return; const bl = await blob(); if (!bl) return say('The picture could not be made. Try again.'); const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = fname(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return say('Saved as ' + fname()); }
    if (b.id === 'wcg-copy') { try { const bl = await blob(); await navigator.clipboard.write([new ClipboardItem({ 'image/png': bl })]); say('Copied. Paste it wherever you like.'); } catch (x) { say('Copying is blocked in this browser. Use Download PNG.'); } } });
  root.addEventListener('change', e => { const t = e.target; if (t.dataset.wcgOpt) st.opt[t.dataset.wcgOpt] = t.checked; else if (t.id === 'wcg-c') st.c = t.value; else if (t.id === 'wcg-t') st.team = t.value; else if (t.id === 'wcg-el') { st.opt.el = t.value; st.page = 0; } else if (t.id === 'wcg-rar') { st.opt.rar = t.value; st.page = 0; } else return; saveState(); paint(); });
  drawPick(); paint(); window.__wcg = { state: st, paint, render: () => render(cv), get last() { return LAST; } };
}
window.PPWuwaCreate = { page, after, FMT, _gridPlan: gridPlan, _fmtV: fmtV };
})();
