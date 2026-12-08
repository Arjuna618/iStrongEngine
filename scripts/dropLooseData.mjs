import fs from 'fs';
import path from 'path';

const dist = path.resolve(process.argv[2] || 'dist');
const off = (process.env.ISTRONG_OLD_FIX || '').split(',').map((s) => s.trim());
if (off.includes('R359') || off.includes('all')) {
  console.log('[dropLooseData] ISTRONG_OLD_FIX names R359: the single data files are kept in ' + dist);
  process.exit(0);
}
if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error(`[dropLooseData] ${dist} holds no built game (no index.html)`);
if (!fs.existsSync(path.join(dist, 'data-packs.json'))) throw new Error(`[dropLooseData] ${dist} holds no data-packs.json: the single data files are the only copy, so they stay`);
let files = 0;
const count = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) count(path.join(d, e.name)); else files++; } };
const dir = path.join(dist, 'data');
if (fs.existsSync(dir)) { count(dir); fs.rmSync(dir, { recursive: true, force: true }); }
const manifest = path.join(dist, 'data-manifest.json');
if (fs.existsSync(manifest)) { files++; fs.rmSync(manifest, { force: true }); }
console.log(`[dropLooseData] ${files} single data file(s) taken out of ${dist} (the game loads the data packs)`);
