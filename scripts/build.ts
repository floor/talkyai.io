import { mkdir, cp, readFile, rename, writeFile, rm } from 'node:fs/promises';
import { existsSync, realpathSync } from 'node:fs';
import { dirname, parse, resolve } from 'node:path';
import * as sass from 'sass';
import { PAGE_ASSETS } from '../src/server/assets';

const root = resolve(import.meta.dir, '..');
const outdir = resolve(root, 'dist');
await mkdir(outdir, { recursive: true });

const compiled = sass.compile(resolve(root, 'styles/main.scss'), { style: 'compressed' });
const cssDir = resolve(outdir, 'css');
await mkdir(cssDir, { recursive: true });
await writeFile(resolve(cssDir, 'main.css'), compiled.css);

const result = await Bun.build({
  entrypoints: [resolve(root, 'src/client/site.ts')],
  outdir,
  target: 'browser',
  splitting: true,
  minify: true,
  sourcemap: 'external',
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

// Bun links node_modules/material file by file; copy from the real checkout so cp never
// has to recreate those links over files already in dist.
const mtrlDist = resolve(dirname(realpathSync(resolve(root, 'node_modules/material/package.json'))), 'dist');
const materialOut = resolve(outdir, 'material');
// Replace the copied package assets so a newer material does not leave stale themes behind.
await rm(materialOut, { recursive: true, force: true });
await cp(resolve(mtrlDist, 'styles'), resolve(materialOut, 'styles'), { recursive: true });
await cp(resolve(mtrlDist, 'themes'), resolve(materialOut, 'themes'), { recursive: true });
await mkdir(resolve(materialOut, 'elements'), { recursive: true });
await cp(resolve(mtrlDist, 'elements/preupgrade.css'), resolve(materialOut, 'elements/preupgrade.css'));
// Keep the site's ocean theme when the material package omits it.
const oceanOut = resolve(materialOut, 'themes/ocean.css');
if (!existsSync(oceanOut)) await cp(resolve(root, 'styles/themes/ocean.css'), oceanOut);

async function writeAtomically(path: string, content: string | Uint8Array) {
  const pending = `${path}.${process.pid}.tmp`;
  await writeFile(pending, content);
  await rename(pending, path);
}

// Keep fingerprinted copies in dist so site.js can still import the adjacent chunks
// and a rebuild can replace the material tree without removing previously served URLs.
const assets = { ...PAGE_ASSETS };
for (const key of Object.keys(assets) as (keyof typeof assets)[]) {
  const source = resolve(root, `.${PAGE_ASSETS[key]}`);
  const bytes = await readFile(source);
  const hash = Bun.CryptoHasher.hash('sha256', bytes, 'hex').slice(0, 16);
  const { name, ext } = parse(source);
  const filename = `${name}.${hash}${ext}`;
  const target = resolve(outdir, filename);
  if (!existsSync(target)) await writeAtomically(target, bytes);
  assets[key] = `/dist/${filename}`;
}

await writeAtomically(resolve(outdir, 'asset-manifest.json'), JSON.stringify(assets));

console.log('Built talkyai.io site assets.');
