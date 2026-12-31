#!/usr/bin/env node
// Writes pages/film-logos.js, the film wordmarks the badges draw (pages/ui.js), from the SVG files in assets/films/.
//   node tools/film-logos.mjs           write it
//   node tools/film-logos.mjs --check   exit 1 if it is not up to date
// Each file is one shape: a viewBox that starts at 0 0 and a single <path>, without colour. Where every one of them comes
// from, and on what terms, is in assets/films/SOURCES.md; a file that is not named there is refused.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..'), dir = join(root, 'assets/films'), js = join(root, 'pages/film-logos.js');
const sources = readFileSync(join(dir, 'SOURCES.md'), 'utf8');
const rows = readdirSync(dir).filter(f => f.endsWith('.svg')).sort().map(f => {
  const s = readFileSync(join(dir, f), 'utf8'), box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(s), paths = [...s.matchAll(/<path\b[^>]*?\sd="([^"]+)"/g)];
  if (!box || paths.length !== 1) throw new Error(`${f}: needs a viewBox from 0 0 and exactly one path`);
  if (!sources.includes('`' + f + '`')) throw new Error(`${f}: not in assets/films/SOURCES.md`);
  return `  '${f.slice(0, -4)}': [${+box[1]}, ${+box[2]}, '${paths[0][1].replace(/\s+/g, ' ')}'],\n`;
});
const out = `// Film wordmarks: name -> [width, height, path]. Written by tools/film-logos.mjs. Sources and terms: assets/films/SOURCES.md.\nwindow.FILM_LOGOS = {\n${rows.join('')}};\n`;
if (process.argv[2] === '--check') {
  if (readFileSync(js, 'utf8').replace(/\r\n/g, '\n') !== out) { console.error('pages/film-logos.js is out of date: node tools/film-logos.mjs'); process.exit(1); }
} else writeFileSync(js, out);
console.log(`${rows.length} wordmarks, ${out.length} bytes`);
