// Re-seal one game's manifest from the files as they are now. Use only after you have looked at the changes:
// it tells the deploy check "these files, as they are, are approved for <game>".
//   node .pawpixl/seal.mjs <game> "<reason>" [root]
// Prints what changed since the previous manifest, writes content/<game>/manifest.json and appends to content/<game>/seal-log.json.
// The Studio's own publishes do this automatically; this is for emergency edits and legitimate non-Studio updates.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const [game, reason, ROOT = '.'] = process.argv.slice(2); const GAMES = ['genshin', 'wuwa', 'silverpalace'];
if (!GAMES.includes(game) || !reason || reason.trim().length < 4) { console.log('Usage: node .pawpixl/seal.mjs <' + GAMES.join('|') + '> "<reason, at least 4 characters>"'); process.exit(2) }
const walk = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];
const rel = f => path.relative(ROOT, f).split(path.sep).join('/'); const mp = `content/${game}/manifest.json`, lp = `content/${game}/seal-log.json`;
const blob = b => crypto.createHash('sha1').update(Buffer.concat([Buffer.from('blob ' + b.length + '\0'), b])).digest('hex');
const files = Object.fromEntries(walk(path.join(ROOT, 'content', game)).concat(walk(path.join(ROOT, game))).filter(f => ![mp, lp].includes(rel(f))).map(f => [rel(f), blob(fs.readFileSync(f))]).sort());
// a file in this game's folder that names another game is never sealed
const wrong = Object.keys(files).filter(p => p.endsWith('.json')).filter(p => { try { const j = JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8')); return j && typeof j.game === 'string' && j.game !== game } catch { return false } });
if (wrong.length) { console.log('Not sealed: these files name another game:\n  ' + wrong.join('\n  ')); process.exit(1) }
let old = {}; try { old = JSON.parse(fs.readFileSync(path.join(ROOT, mp), 'utf8')).files || {} } catch { }
const added = Object.keys(files).filter(k => !(k in old)), removed = Object.keys(old).filter(k => !(k in files)), changed = Object.keys(files).filter(k => k in old && old[k] !== files[k]);
console.log(`${game}: ${changed.length} changed, ${added.length} added, ${removed.length} removed since the last seal`);
[['changed', changed], ['added', added], ['removed', removed]].forEach(([t, L]) => L.slice(0, 50).forEach(p => console.log(`  ${t}: ${p}`)));
const at = new Date().toISOString();
fs.mkdirSync(path.join(ROOT, 'content', game), { recursive: true });
// the seal log is part of the game's own folder but is not itself sealed, so it never blocks a deploy
fs.writeFileSync(path.join(ROOT, mp), JSON.stringify({ v: 1, game, at, sealedBy: 'seal.mjs', reason, files }, null, 1));
let log = []; try { log = JSON.parse(fs.readFileSync(path.join(ROOT, lp), 'utf8')) } catch { }
log.push({ at, reason, changed, added, removed, by: process.env.GITHUB_ACTOR || process.env.USER || 'local' }); fs.writeFileSync(path.join(ROOT, lp), JSON.stringify(log.slice(-200), null, 1));
console.log(`Sealed ${Object.keys(files).length} files for ${game}.`);
