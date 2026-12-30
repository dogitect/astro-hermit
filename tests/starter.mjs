import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Keep both archives outside the checkout, including the site's dist directory.
export function packStarter(directory, origin) {
  const [pkg] = JSON.parse(
    execFileSync('npm', ['pack', './theme', '--json', '--pack-destination', directory], {
      encoding: 'utf8',
      timeout: 60000,
    }),
  );
  const paths = pkg.files.map((file) => file.path);
  for (const file of [
    'config.mjs',
    'lib/links.mjs',
    'config.d.mts',
    'content.mjs',
    'content.d.mts',
    'dist/config.d.mts',
    'dist/markdown.mjs',
    'pages/[...slug].astro',
    'pages/search.json.ts',
    'pages/3xx.astro',
    'styles/base.css',
    'LICENSE',
    'icons/LICENSE',
    'THIRD_PARTY_NOTICES.md',
  ])
    assert.ok(paths.includes(file), file);
  for (const path of paths) {
    assert.doesNotMatch(
      path,
      /(^|\/)(?:\.\.?[^/]+|node_modules|docs|tests|starter|public|bun\.lock|.*\.(?:tgz|png|zip|map|pem))(\/|$)/,
    );
  }
  assert.ok(!paths.includes('dist/config.mjs'));
  assert.equal(pkg.name, '@dogitect/astro-hermit');
  assert.deepEqual(readFileSync('theme/LICENSE'), readFileSync('LICENSE'));
  // CI publishes the exact archive installed by this test, without repacking it.
  if (process.env.HERMIT_TESTED_ARCHIVE) {
    cpSync(join(directory, pkg.filename), process.env.HERMIT_TESTED_ARCHIVE);
  }
  const starter = join(directory, 'starter');
  for (const file of [
    '.gitignore',
    'README.md',
    '_config.yaml',
    'docs/index.md',
    'public/images/publishing.svg',
    'astro.config.mjs',
    'src/content.config.ts',
    'tsconfig.json',
  ])
    cpSync(join('starter', file), join(starter, file));
  const manifest = JSON.parse(readFileSync('starter/package.json', 'utf8'));
  assert.equal(manifest.dependencies[pkg.name], pkg.version);
  // Use the local archive so this test exercises the current checkout.
  manifest.dependencies[pkg.name] = origin + '/' + pkg.filename;
  writeFileSync(join(starter, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
  const archive = 'starter.tgz';
  execFileSync('tar', ['-czf', archive, 'starter'], {
    cwd: directory,
    env: { ...process.env, COPYFILE_DISABLE: '1' },
  });
  return { archive, pkg };
}
