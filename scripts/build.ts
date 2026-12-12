import { mkdir, cp, writeFile, rm } from 'node:fs/promises';
import { existsSync, realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import * as sass from 'sass';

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
// material 3.18 dropped the ocean stylesheet. The site still sets data-theme="ocean".
const oceanOut = resolve(materialOut, 'themes/ocean.css');
if (!existsSync(oceanOut)) await cp(resolve(root, 'styles/themes/ocean.css'), oceanOut);

console.log('Built talkyai.io site assets.');
