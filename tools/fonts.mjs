#!/usr/bin/env node
// Downloads the site's fonts from Google Fonts into vendor/fonts/ (the files as Google serves them, one per face) and
// writes the FACES table in pages/fonts.js. Each name carries its file's hash, as the folder is cached for a year.
//   node tools/fonts.mjs
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, mkdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..'), dir = join(root, 'vendor/fonts'), js = join(root, 'pages/fonts.js');
const ASCII = String.fromCharCode(...Array.from({ length: 95 }, (_, i) => 32 + i));
// [family, weight as the page declares it, Google's axes, letters]. No letters: the whole Latin set, for the page's own text.
const PAGE = [
  ['Anton', '400'], ['Bebas Neue', '400'], ['Cinzel', '500 700', 'wght@500..700'], ['Spectral', '400'],
  ['Roboto', '400 500', 'wght@400..500'], ['Roboto Condensed', '400 700', 'wght@400..700'],
];
const FILM = [
  ['Archivo', '900', 'wdth,wght@125,900', ASCII], ['Bangers', '400', '', ASCII], ['Jost', '400 500', 'wght@400..500', ASCII],
  ['Caveat', '600', 'wght@600', ' FHNWacegimnory'],   // its joined letters are heavy: only those the badges use (ui.js, f: 'caveat')
  ['Krona One', '400', '', ASCII], ['League Gothic', '400', '', ASCII], ['Michroma', '400', '', ASCII],
  ['Saira Condensed', '700', 'wght@700', ASCII], ['Saira Condensed', '900', 'wght@900', ASCII],
  ['Teko', '600', 'wght@600', ASCII], ['Unbounded', '900', 'wght@900', ASCII],
];
// Google sends woff2 only to a browser it knows.
const UA = { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' };
const get = async u => { const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(`${r.status} ${u}`); return Buffer.from(await r.arrayBuffer()); };

async function face([family, weight, axes, text]) {
  const css = (await get(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}${axes ? ':' + axes : ''}${text ? '&text=' + encodeURIComponent(text) : ''}`)).toString();
  const block = text ? css : css.split('/* latin */')[1], url = block?.match(/url\((.*?)\)/)?.[1];
  if (!url) throw new Error('No file for ' + family);
  const data = await get(url); if (data.toString('latin1', 0, 4) !== 'wOF2') throw new Error(family + ' is not woff2');
  const name = `${family.toLowerCase().replace(/ /g, '-')}-${weight.replace(' ', '-')}.${createHash('sha1').update(data).digest('hex').slice(0, 10)}.woff2`;
  return { family, weight, name, data };
}
const [page, film] = await Promise.all([PAGE, FILM].map(l => Promise.all(l.map(face))));   // all of them, before anything is replaced
mkdirSync(dir, { recursive: true });
for (const f of readdirSync(dir)) if (f.endsWith('.woff2')) unlinkSync(join(dir, f));
for (const f of [...page, ...film]) { writeFileSync(join(dir, f.name), f.data); console.log(String(f.data.length).padStart(6), f.name); }
const rows = l => l.map(f => `      ['${f.family}', '${f.weight}', '${f.name}'],\n`).join('');
const src = readFileSync(js, 'utf8'), out = src.replace(/const FACES = \{[^]*?\n  \};/, `const FACES = {\n    page: [\n${rows(page)}    ],\n    film: [\n${rows(film)}    ],\n  };`);
if (!out.includes(page[0].name)) throw new Error('pages/fonts.js: no FACES table');
writeFileSync(js, out);
