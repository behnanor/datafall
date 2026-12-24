// Renders the pre-rendered UI art to client/src/assets/art. Usage: node script/art/render.mjs [icons|machines|ships|actors ...]
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const here = import.meta.dirname;
const root = path.resolve(here, '../..');
const { chromium } = createRequire(import.meta.url)('playwright');
const { outputFiles } = await build({
  entryPoints: [path.join(here, 'page.ts')], bundle: true, write: false, format: 'iife', target: 'es2022',
  alias: { '@': path.join(root, 'client/src') }, define: { 'import.meta.env.VITE_TEST_BUILD': '"true"' },
});
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('console', m => console.log('[page]', m.text().slice(0, 300)));
page.on('pageerror', e => console.log('[error]', e.message));
await page.setContent('<!doctype html><body></body>');
await page.addScriptTag({ content: outputFiles[0].text });
const wanted = process.argv.slice(2);
const sets = wanted.length ? wanted : await page.evaluate(() => Object.keys(window.art));
for (const set of sets) {
  const files = await page.evaluate(name => window.art[name](), set);
  const dir = path.join(root, 'client/src/assets/art', set);
  mkdirSync(dir, { recursive: true });
  let bytes = 0;
  for (const [id, url] of Object.entries(files)) {
    const data = Buffer.from(url.split(',')[1], 'base64');
    bytes += data.length;
    writeFileSync(path.join(dir, `${id}.webp`), data);
  }
  console.log(set, Object.keys(files).length, 'files', Math.round(bytes / 1024), 'KB');
}
await browser.close();
