// Menyalin kontrak bersama ke repo lain (letakkan keempat repo dalam satu folder induk).
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const targets = [
  ['supabase/functions/_shared', ['config.js']],
  ['../invitation-viewer/src/shared', ['config.js', 'ornaments.js']],
  ['../invitation-editor/src/shared', ['config.js', 'ornaments.js']],
];
for (const [dir, files] of targets) {
  const dest = join(root, dir);
  if (dir.startsWith('..') && !existsSync(join(dest, '../..'))) { console.log('lewati', dir); continue; }
  mkdirSync(dest, { recursive: true });
  for (const f of files) copyFileSync(join(root, 'shared', f), join(dest, f));
  console.log('ok', dir);
}
