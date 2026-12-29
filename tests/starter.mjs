import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// A local create-astro test fixture. Never include this archive in the Pages build.
const root = fileURLToPath(new URL('../', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'hermit-template-'));
const starter = join(scratch, 'starter');
const output = resolve(root, 'dist/astro-hermit-starter.tgz');
try {
  cpSync(join(root, 'tests/fixtures/starter'), starter, { recursive: true });
  for (const path of [
    '.gitignore',
    'bun.lock',
    'LICENSE',
    'THIRD_PARTY_NOTICES.md',
    'astro.config.mjs',
    'tsconfig.json',
    'src',
    'theme',
    'public/images/publishing.svg',
  ]) {
    cpSync(join(root, path), join(starter, path), { recursive: true });
  }
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const { name, version, engines, packageManager, dependencies, devDependencies, scripts } = pkg;
  const { dev, build, preview } = scripts;
  const manifest = {
    name,
    version,
    private: true,
    type: 'module',
    engines,
    packageManager,
    overrides: pkg.overrides,
    scripts: { dev, build, preview },
    dependencies: { ...dependencies, astro: devDependencies.astro },
    devDependencies: Object.fromEntries(
      Object.entries(devDependencies).filter(
        ([key]) => key.startsWith('@types/') || key === 'typescript',
      ),
    ),
  };
  writeFileSync(join(starter, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
  const run = (command, args, cwd) =>
    execFileSync(command, args, {
      cwd,
      encoding: 'utf8',
      timeout: 60000,
      env: { ...process.env, COPYFILE_DISABLE: '1' },
    });
  run('bun', ['install', '--lockfile-only', '--offline', '--ignore-scripts'], starter);
  run('tar', ['-czf', output, 'starter'], scratch);
  const files = run('tar', ['-tzf', output], root).split('\n').filter(Boolean);
  for (const item of [
    '_config.yaml',
    'docs/index.md',
    'src/content.config.ts',
    'astro.config.mjs',
    'theme/config.mjs',
    'package.json',
    'bun.lock',
    'public/images/publishing.svg',
  ]) {
    assert.ok(files.includes('starter/' + item), item);
  }
  assert.ok(
    files.every(
      (f) =>
        f.startsWith('starter/') &&
        !/(?:^|\/)(?:node_modules|\.git|\.astro|\.env[^/]*|dist|tests|\.DS_Store|(\._.*))(?:\/|$)/.test(
          f,
        ),
    ),
  );
  console.log('Local create-astro fixture ready at', output);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
