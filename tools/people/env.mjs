// THREE and the character files in plain Node, for tests of geometry: nothing is drawn, a canvas is a stand-in that remembers nothing.
import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import vm from 'node:vm';
const root = new URL('../../', import.meta.url), text = f => readFileSync(fileURLToPath(new URL(f, root)), 'utf8'), G = globalThis;
export async function env() {
  if (!G.CH) {
    const ctx = () => new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'getImageData' || k === 'createImageData' ? (a, b, c, d) => { const [w, h] = k === 'getImageData' ? [c, d] : [a, b]; return { data: new Uint8ClampedArray(4 * w * h), width: w, height: h }; } : k === 'measureText' ? () => ({ width: 10 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}, set: (o, k, v) => (o[k] = v, true) });
    const el = () => { const c = { width: 300, height: 150, style: {}, getContext: () => c.x || (c.x = Object.assign(ctx(), { canvas: c })), toDataURL: () => '' }; return c; }, put = (k, v) => Object.defineProperty(G, k, { value: v, writable: true, configurable: true });
    put('window', G); put('self', G); put('document', { baseURI: 'http://x/', createElement: el, createElementNS: el, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, documentElement: { classList: { add() {} } }, body: {} }); put('location', { search: '', href: 'http://x/', pathname: '/' }); put('matchMedia', () => ({ matches: false, addEventListener() {} })); put('innerWidth', 1400); put('innerHeight', 900); put('devicePixelRatio', 1); put('addEventListener', () => {}); put('requestAnimationFrame', () => 0);
    put('fetch', async u => new Response(readFileSync(fileURLToPath(new URL(new URL(u, 'http://x/').pathname.slice(1), root)))));
    const m = { exports: {} }; vm.runInThisContext(`(function(exports,module,define){${text('vendor/three-0.147.0/three.min.js')}\n})`)(m.exports, m); put('THREE', m.exports);
    for (const f of ['lib', 'fx', 'surfaces', 'effects', 'people', 'people-faces', 'people-skin', 'people-hair', 'characters', 'glb', 'rigged']) vm.runInThisContext(text(`core/${f}.js`), { filename: `core/${f}.js` }); await G.PEOPLE.ready; if (!G.PEOPLE.on) throw new Error('data/people/human.bin did not load');
  }
  return { THREE: G.THREE, PEOPLE: G.PEOPLE, CH: G.CH, GLB: G.GLB, RIGGED: G.RIGGED, stage: () => Object.assign(new G.THREE.Group(), { ups: [], up(f) { this.ups.push(f); } }) };
}
