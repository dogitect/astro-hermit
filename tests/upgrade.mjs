import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const temp = mkdtempSync(join(tmpdir(), 'hermit-upgrade-'));
const site = join(temp, 'handbook');
const source = 'v0.1.0-alpha.1';
const name = '@dogitect/astro-hermit';
const read = (file) => readFileSync(join(site, file), 'utf8');
const write = (file, value) => writeFileSync(join(site, file), value);
const run = (cmd, args, cwd = site) =>
  execFileSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    stdio: 'pipe',
    timeout: 120000,
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  }).trim();
const git = (...args) => run('git', args);
const bun = (...args) => run('bun', args);
const frozen = () => bun('install', '--frozen-lockfile', '--ignore-scripts');
const version = (pkg) => JSON.parse(read('node_modules/' + pkg + '/package.json')).version;
const files = ['package.json', 'bun.lock', 'astro.config.mjs', 'src/content.config.ts'];
const backup = () => Object.fromEntries(files.map((file) => [file, read(file)]));

function protectedFiles() {
  // Include untracked work as well as modified files in the original Git tree.
  const paths = git('ls-files', '-co', '--exclude-standard', '-z').split('\0').filter(Boolean);
  const hashes = paths
    .filter((p) => !files.includes(p))
    .sort()
    .map((p) => [
      p,
      createHash('sha256')
        .update(readFileSync(join(site, p)))
        .digest('hex'),
    ]);
  return { head: git('rev-parse', 'HEAD'), hashes };
}

function pack(dir, ...flags) {
  const [result] = JSON.parse(
    run('npm', ['pack', dir, '--json', '--pack-destination', temp, ...flags], temp),
  );
  assert.equal(result.name, name);
  return '../' + result.filename;
}

function build() {
  bun('run', 'build');
  const html = read('dist/guide/index.html');
  assert.match(html, /<title>Signal routes · Field manual<\/title>/);
  assert.match(html, /--accent:#067057/i);
  assert.match(html, /src="\/field\/signal.svg"/);
  assert.match(html, /aria-label="Note"/);
  const styles = [...html.matchAll(/href="\/field\/([^"]+\.css)"/g)].map((m) =>
    read('dist/' + m[1]),
  );
  assert.ok(/--team-edition:\s*17/.test(html + styles.join('')), 'Missing team stylesheet');
  assert.equal(read('dist/signal.svg'), read('public/signal.svg'));
  const redirect = read('dist/old/index.html');
  assert.match(redirect, /\/field\/guide\//);
  const search = JSON.parse(read('dist/search.json'));
  assert.ok(search.some((row) => row.url === '/field/guide/#check-the-signal'));
  return {
    routes: readdirSync(join(site, 'dist'), { recursive: true })
      .filter((p) => p.endsWith('.html'))
      .sort(),
    articles: [read('dist/index.html'), html].map((s) => s.match(/<article>.*?<\/article>/s)[0]),
    redirect,
    search,
  };
}

try {
  run(
    'git',
    ['clone', '--no-hardlinks', '--single-branch', '--branch', source, process.cwd(), site],
    temp,
  );
  // Rehearse a handbook with local edits, a site-specific style and an old bookmark.
  git('archive', '-o', join(temp, 'source.tar'), source, 'theme');
  const baseCss = 'theme/styles/base.css';
  const pristine = run('tar', ['-xOf', join(temp, 'source.tar'), baseCss]);
  write(baseCss, "@import '../../src/team.css';\n" + read(baseCss));
  write('src/team.css', ':root { --team-edition: 17; }\n');
  write('src/pages/print.astro', '<h1>Print edition</h1>\n');
  write('public/signal.svg', '<svg xmlns="http://www.w3.org/2000/svg"><circle r="8"/></svg>');
  write('docs/index.md', '---\ntitle: Home\n---\n[Guide](/guide/#check-the-signal)\n');
  write(
    'docs/guide.md',
    `---
title: Signal routes
updated: 2025-03-10
---
## Check the signal

> [!NOTE]
> Inspect the relay. [Home](/)

![Relay](/signal.svg)
`,
  );
  write(
    '_config.yaml',
    `site_name: Field manual
site_url: https://example.org
base: /field/
theme: { accent: evergreen, logo: /signal.svg }
nav: [{ label: Manual, items: [index.md, guide.md] }]
redirects: { /old/: /guide/ }
`,
  );
  frozen();
  const original = backup();
  const protectedState = protectedFiles();
  const changes = git('diff', '--binary');
  const astro = version('astro');
  const baseline = build();
  assert.match(read('dist/print/index.html'), /<h1>Print edition<\/h1>/);
  assert.notEqual(read(baseCss).trim(), pristine, 'Review custom styles before replacing imports');
  assert.equal(git('diff', '--name-only', '--', 'theme'), baseCss);
  console.log(
    'Alpha.1 source and custom style found. Astro',
    astro,
    'with',
    protectedState.hashes.length,
    'protected files',
  );

  const candidate = pack(resolve('theme'));
  run('tar', ['-xzf', candidate, '-C', temp]);
  const manifest = join(temp, 'package/package.json');
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
  // Bun can warn rather than reject an incompatible peer. Check it before installing.
  const compatible = (peer, range) =>
    bun('--print', 'Bun.semver.satisfies(process.argv[1], process.argv[2])', version(peer), range);
  assert.equal(compatible('astro', '^0.0.1'), 'false');
  const peers = () => Object.keys(pkg.peerDependencies).map((peer) => [peer, version(peer)]);
  const originalPeers = peers();
  for (const [peer, range] of Object.entries(pkg.peerDependencies))
    assert.equal(compatible(peer, range), 'true', peer);
  assert.equal(
    JSON.parse(readFileSync('starter/package.json', 'utf8')).dependencies[name],
    pkg.version,
  );
  assert.deepEqual(backup(), original);
  bun('add', candidate, '--exact', '--ignore-scripts');
  assert.equal(version(name), pkg.version);
  // Keep the old source. Recheck the version-specific stylesheet path when upgrading.
  write(
    'astro.config.mjs',
    original['astro.config.mjs'].replace('./theme/config.mjs', name).replace(
      'integrations:',
      `vite: { plugins: [{
      name: 'team-css',
      enforce: 'pre',
      transform(css, id) {
        if (id.endsWith('/@dogitect/astro-hermit/styles/reader.css')) return "@import '/src/team.css';\\n" + css;
      },
    }] },
    integrations:`,
    ),
  );
  write(
    'src/content.config.ts',
    original['src/content.config.ts'].replace('../theme/content.mjs', name + '/content'),
  );
  frozen();
  function verify() {
    assert.deepEqual(peers(), originalPeers);
    assert.deepEqual(build(), baseline);
    assert.deepEqual(protectedFiles(), protectedState);
  }
  verify();
  bun('run', 'astro', 'check');
  const migrated = backup();
  console.log(
    'Packaged migration preserved site files, routes, articles, search, redirect and custom CSS',
  );

  const settings = read('_config.yaml');
  write('_config.yaml', settings.replace('evergreen', 'unknown-accent'));
  assert.throws(
    () => bun('run', 'build'),
    (e) => /theme\.accent/.test(e.stdout + e.stderr),
  );
  write('_config.yaml', settings);
  writeFileSync(join(temp, 'broken.tgz'), 'Incomplete archive');
  assert.throws(
    () => bun('add', '../broken.tgz', '--exact', '--ignore-scripts'),
    (e) => /extracting tarball/i.test(e.stdout + e.stderr),
  );
  assert.deepEqual(backup(), migrated);
  assert.throws(
    () => bun('add', name + '@http://127.0.0.1:1/unreachable.tgz', '--exact', '--ignore-scripts'),
    (e) => /ConnectionRefused|ECONNREFUSED/.test(e.stdout + e.stderr),
  );
  assert.deepEqual(backup(), migrated);
  assert.deepEqual(protectedFiles(), protectedState);
  console.log('Peer preflight, invalid configuration, damaged and unreachable tarballs passed');

  // A local version-only rehearsal, never a claim that a second package was published.
  const candidateVersion = pkg.version;
  const [major, minor, patch] = candidateVersion.split('-')[0].split('.');
  pkg.version = `${major}.${minor}.${Number(patch) + 1}-rehearsal.0`;
  writeFileSync(manifest, JSON.stringify(pkg));
  bun('add', pack('./package', '--ignore-scripts'), '--exact', '--ignore-scripts');
  assert.equal(version(name), pkg.version);
  assert.equal(read('astro.config.mjs'), migrated['astro.config.mjs']);
  assert.equal(read('src/content.config.ts'), migrated['src/content.config.ts']);
  verify();
  for (const file of ['package.json', 'bun.lock']) write(file, migrated[file]);
  renameSync(join(site, 'node_modules'), join(temp, 'deps-b'));
  frozen();
  assert.equal(version(name), candidateVersion);
  assert.deepEqual(backup(), migrated);
  verify();
  console.log('Local A to B upgrade and frozen A rollback passed');

  for (const [file, value] of Object.entries(original)) write(file, value);
  renameSync(join(site, 'node_modules'), join(temp, 'deps-a'));
  frozen();
  assert.ok(!existsSync(join(site, 'node_modules', name)));
  assert.deepEqual(backup(), original);
  assert.equal(git('diff', '--binary'), changes);
  verify();
  console.log('Frozen rollback restored Alpha.1, its original Git diff and the verified build');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
