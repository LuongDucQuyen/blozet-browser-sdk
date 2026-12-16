import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';

const name = '@luongducquyen/blozet-live-sdk';
const expected = '0.5.40';
const sdk = join('node_modules', name);
const manifest = JSON.parse(await readFile(join(sdk, 'dist/manifest.json')));
const pkg = JSON.parse(await readFile(join(sdk, 'package.json')));
if (pkg.name !== name || pkg.version !== expected || manifest.version !== expected) {
  throw new Error('Unexpected SDK version');
}

await rm('dist', { recursive: true, force: true });
await mkdir('dist');
await cp('index.html', 'dist/index.html');
await cp('app.mjs', 'dist/app.mjs');
await cp(join(sdk, 'dist'), 'dist/sdk', { recursive: true });

const assets = manifest.files.filter(file => file.path.startsWith('assets/'));
for (const required of ['index.js', 'assets/Service/service-worker.js', 'assets/ffmpeg/core/ffmpeg-core.wasm']) {
  if (!manifest.files.some(file => file.path === required)) throw new Error('Missing ' + required);
}
for (const file of manifest.files) {
  const bytes = await readFile(join('dist/sdk', file.path));
  const hash = createHash('sha256').update(bytes).digest('hex');
  if (bytes.length !== file.bytes || hash !== file.sha256) throw new Error('Checksum mismatch: ' + file.path);
  if (file.path === 'index.js') console.log('Bundle SHA-256 ' + hash);
}
console.log(name + '@' + pkg.version + ': verified ' + manifest.files.length + ' files, including ' + assets.length + ' assets');
