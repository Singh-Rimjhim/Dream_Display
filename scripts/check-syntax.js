import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) out.push(full);
  }
  return out;
}

const files = [
  ...walk(path.join(ROOT, 'server')),
  ...walk(path.join(ROOT, 'client', 'src', 'core')),
  ...walk(path.join(ROOT, 'client', 'src', 'api')),
  ...walk(path.join(ROOT, 'client', 'src', 'ui')),
  ...walk(path.join(ROOT, 'scripts')),
  ...walk(path.join(ROOT, 'tests'))
];

let failed = 0;
for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    failed += 1;
    console.error(`SYNTAX ERROR: ${path.relative(ROOT, file)}\n${err.stderr?.toString() || err.message}`);
  }
}

if (failed > 0) {
  console.error(`Syntax check failed for ${failed} file(s).`);
  process.exit(1);
}
console.log(`Syntax check passed for ${files.length} JS file(s).`);
