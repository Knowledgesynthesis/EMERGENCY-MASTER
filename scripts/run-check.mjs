import { build } from 'esbuild';
import path from 'path';
// "?raw" imports (the author's notes) are read as text, as Vite does
const raw = { name: 'raw', setup(b) { b.onResolve({ filter: /\?raw$/ }, (a) => ({ path: path.resolve(a.resolveDir, a.path.replace('?raw', '')) })); } };
await build({ entryPoints: ['scripts/check-content.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'node_modules/.cache/check-content.mjs', alias: { '@': path.resolve('src') }, loader: { '.md': 'text' }, plugins: [raw], logLevel: 'error' });
