// PawPixl deploy check: run before the website goes live (Cloudflare build command) and on every push (GitHub Action).
// Fails, so the previous version stays live, if any game's files were changed outside that game's own publish:
//  1. every JSON file under content/<game>/ that names a game must name that game;
//  2. for a game with content/<game>/manifest.json (written by its publish), its folders content/<game>/ and <game>/ must
//     match the manifest exactly: same files, same git file ids. A file changed, added or removed by anything other than that game's publish is caught.
// Reads files only. No network, no secrets.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const ROOT = process.argv[2] || '.'; const GAMES = ['genshin', 'wuwa', 'silverpalace']; const errs = []; const notes = [];
const walk = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];
for (const g of GAMES) {
  const dir = path.join(ROOT, 'content', g); const files = walk(dir); let named = 0;
  for (const f of files.filter(f => f.endsWith('.json') && !f.endsWith('manifest.json') && !f.endsWith('seal-log.json'))) {
    let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')) } catch (e) { errs.push(`${f}: not valid JSON`); continue }
    if (j && typeof j === 'object' && !Array.isArray(j) && typeof j.game === 'string') { named++; if (j.game !== g) errs.push(`${f}: says game "${j.game}" but sits in ${g}`) }
  }
  const mf = path.join(dir, 'manifest.json'), lg = path.join(dir, 'seal-log.json');
  if (fs.existsSync(mf)) {
    const m = JSON.parse(fs.readFileSync(mf, 'utf8')); if (m.game !== g) errs.push(`${mf}: manifest is for "${m.game}"`);
    const rel = f => path.relative(ROOT, f).split(path.sep).join('/'), mp = rel(mf);
    const all = files.concat(walk(path.join(ROOT, g))).filter(f => rel(f) !== mp && f !== lg);
    const blob = b => crypto.createHash('sha1').update(Buffer.concat([Buffer.from('blob ' + b.length + '\0'), b])).digest('hex');
    const want = m.files || {}; const have = Object.fromEntries(all.map(f => [rel(f), blob(fs.readFileSync(f))]));
    for (const k of Object.keys(want)) if (!(k in have)) errs.push(`${g}: ${k} is in the manifest but missing`); else if (have[k] !== want[k]) errs.push(`${g}: ${k} changed outside a ${g} publish`);
    for (const k of Object.keys(have)) if (!(k in want)) errs.push(`${g}: ${k} was added outside a ${g} publish`);
    notes.push(`${g}: ${Object.keys(have).length} files match its manifest`);
  } else notes.push(`${g}: ${files.length} files, ${named} name their game (no manifest yet)`);
}
notes.forEach(n => console.log('ok   ' + n)); errs.forEach(e => console.log('FAIL ' + e));
if (errs.length) { console.log(`\nDeploy stopped: ${errs.length} problem(s). The website keeps its current version.\nIf these changes are intended (an emergency edit or an update made outside the Studio), approve them for that game:\n  GitHub > Actions > "Approve changes to a game's files" > Run workflow   (or: node .pawpixl/seal.mjs <game> "<reason>")\nOtherwise publish that game again from the Studio, which restores its files.`); process.exit(1) }
console.log('All games verified.');
