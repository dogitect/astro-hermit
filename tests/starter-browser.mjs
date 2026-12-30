import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile, mkdir, rm, cp, stat, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer as httpServer } from 'node:http';
import { promisify } from 'node:util';
import { packStarter } from './starter.mjs';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { parse, stringify } from 'yaml';

const project = JSON.parse(await readFile('package.json', 'utf8'));
const creator = (template) => [
  'create',
  'astro@latest',
  'handbook',
  '--template',
  template,
  '--yes',
  '--no-git',
  '--no-ai',
];
const temp = await mkdtemp(join(await realpath(tmpdir()), 'hermit-new-'));
const site = join(temp, 'handbook');
const yaml = join(site, '_config.yaml');
const home = join(site, 'docs/index.md');
const pageFile = join(site, 'docs/guides/preview.md');
const internal = ['astro.config.mjs', 'src/content.config.ts'];
const connections = () => Promise.all(internal.map((name) => readFile(join(site, name), 'utf8')));
const failures = [];
let context;
let localOrigin;
function bun(args, cwd = site) {
  return execFileSync('bun', args, {
    cwd,
    timeout: 120000,
    encoding: 'utf8',
    stdio: 'pipe',
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', XDG_CACHE_HOME: join(temp, 'cache') },
  });
}

// Astro can create the background process file before it accepts HTTP requests.
async function ready(url) {
  const deadline = AbortSignal.timeout(15000);
  for (;;) {
    try {
      const response = await fetch(url, { signal: deadline });
      await response.body?.cancel();
      assert.equal(response.status, 200, url);
      return;
    } catch (error) {
      if (deadline.aborted || error.cause?.code !== 'ECONNREFUSED') throw error;
      await wait(100, undefined, { signal: deadline });
    }
  }
}

async function withServer(command, fn, base = '/') {
  const lock = join(site, '.astro', command + '.json');
  await assert.rejects(stat(lock), { code: 'ENOENT' });
  bun(['run', command, '--host', '127.0.0.1', '--background']);
  const server = JSON.parse(await readFile(lock, 'utf8'));
  const origin = 'http://127.0.0.1:' + server.port;
  localOrigin = origin;
  try {
    assert.ok(server.port > 0);
    assert.equal(new URL(server.url).origin, origin);
    assert.ok(server.pid > 0);
    await ready(origin + base);
    await fn(origin);
  } finally {
    const active = JSON.parse(await readFile(lock, 'utf8'));
    assert.equal(active.pid, server.pid);
    bun(['run', 'astro', command, 'stop']);
    await assert.rejects(stat(lock), { code: 'ENOENT' });
    await assert.rejects(fetch(origin, { signal: AbortSignal.timeout(2000) }), {
      name: 'TypeError',
    });
  }
}

try {
  // No symlinks, copied node_modules or pre-existing site. Exercise the user-facing creator.
  const archives = new Map();
  const server = httpServer((req, res) => {
    const body = archives.get(req.url);
    res.writeHead(body ? 200 : 404, { 'Content-Type': 'application/gzip' });
    res.end(body);
  });
  await new Promise((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve),
  );
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    const { archive, pkg } = packStarter(temp, origin);
    for (const file of [archive, pkg.filename])
      archives.set('/' + file, await readFile(join(temp, file)));
    const install = ['bun', ...creator('dogitect/astro-hermit/starter#v' + pkg.version)].join(' ');
    for (const file of [
      'README.md',
      'docs/setup/installation.md',
      'docs/getting-started/quick-start.md',
    ]) {
      const doc = await readFile(file, 'utf8');
      assert.ok(doc.includes(install + '\ncd handbook\nbun run dev'), file);
    }
    await promisify(execFile)('bun', creator(origin + '/' + archive), {
      cwd: temp,
      timeout: 120000,
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
    });
    assert.equal(
      JSON.parse(await readFile(join(site, 'node_modules', pkg.name, 'package.json'), 'utf8'))
        .version,
      pkg.version,
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  const initial = await connections();
  bun(['install', '--frozen-lockfile']);
  const manifest = JSON.parse(await readFile(join(site, 'package.json'), 'utf8'));
  assert.equal(manifest.name, 'handbook');
  assert.ok(manifest.dependencies.astro);
  assert.ok(manifest.dependencies['@dogitect/astro-hermit']);
  for (const path of ['theme', 'tests', '.github', '.git', 'docs-example', 'bunfig.toml']) {
    await assert.rejects(stat(join(site, path)), { code: 'ENOENT' });
  }
  const diagnostics = bun(['run', 'check']);
  assert.doesNotMatch(diagnostics, /Failed to resolve dependency|More than one JSX renderer/);
  assert.deepEqual(manifest.overrides, project.overrides);
  assert.deepEqual(Object.keys(manifest.scripts), ['dev', 'build', 'preview', 'check']);
  // Resolve every reader dependency from the generated site, without a workspace fallback.
  execFileSync(process.execPath, ['tests/browser.mjs', site], {
    timeout: 240000,
    stdio: 'inherit',
  });
  const settings = parse(await readFile(yaml, 'utf8'));
  context = await chromium.launchPersistentContext(join(temp, 'chrome'), {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1440, height: 960 },
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  const page = context.pages()[0];
  page.setDefaultTimeout(15000);
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('Failed to load resource'))
      failures.push(message.text());
  });
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('request', (r) => {
    const request = new URL(r.url());
    // A blob URL created by the dev server has the same origin as the local page.
    if (request.protocol !== 'data:' && request.origin !== localOrigin) failures.push(r.url());
  });
  page.on('websocket', (socket) => {
    if (new URL(socket.url()).origin !== localOrigin.replace('http:', 'ws:'))
      failures.push(socket.url());
  });
  await withServer('dev', async (origin) => {
    assert.equal((await page.goto(origin)).status(), 200);
    assert.equal(await page.locator('h1').innerText(), 'Team handbook');
    await page.locator('article img').evaluate((el) => el.decode());
    await page.locator('.appearance:enabled').click();
    await page.getByRole('menuitemradio', { name: 'Dark' }).click();
    await page.locator('html[data-theme=dark]').waitFor();
    await page.locator('.appearance:enabled').click();
    await page.getByRole('menuitemradio', { name: 'System' }).click();
    await page.locator('html[data-theme=light]').waitFor();
    await writeFile(
      home,
      (await readFile(home, 'utf8')) + '\n## Check the draft\n\nOne small edit.\n',
    );
    await page.getByRole('heading', { name: 'Check the draft' }).waitFor();
    settings.site_name = 'Field notes';
    settings.theme.accent = 'evergreen';
    await writeFile(yaml, stringify(settings));
    // The Markdown refresh and the Astro config restart can trigger separate navigations.
    // Check the article, name and accent together on the same fully loaded document.
    await page.waitForFunction(() => {
      const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent');
      return (
        document.readyState === 'complete' &&
        document.querySelector('.identity')?.textContent.includes('Field notes') &&
        document.getElementById('check-the-draft')?.textContent === 'Check the draft' &&
        document.querySelector('.appearance:enabled') &&
        accent.trim() === '#067057'
      );
    });
    await page.goto('about:blank');
    console.log('Fresh installation, Markdown refresh and YAML restart passed');
  });

  await mkdir(join(site, 'docs/guides'));
  await cp(join(site, 'public/images/publishing.svg'), join(site, 'docs/guides/publishing.svg'));
  await writeFile(
    pageFile,
    [
      '---',
      'title: Preview a change',
      '---',
      '',
      '## Verify the route',
      '',
      'Check the DNS record. [Home](/) [Moved](/previous/index.html#verify-the-route)',
      '',
      '![A local copy](./publishing.svg)',
      '',
      '![A shared image](/images/publishing.svg)',
      '',
      '```sh',
      'bun run preview',
      '```',
      '',
    ].join('\n'),
  );
  settings.redirects = { '/previous/': '/guides/preview/' };
  settings.check_links = true;
  settings.glossary = { DNS: 'Domain Name System' };
  settings.copyright = 'Field notes team';
  settings.licence = { label: 'Reuse terms', url: 'https://example.org/terms/' };
  for (const [site_url, base] of [
    ['https://example.github.io', '/'],
    ['https://example.github.io', '/astro-hermit/'],
    ['https://docs.example.org', '/'],
  ]) {
    await writeFile(yaml, stringify({ ...settings, site_url, base }));
    bun(['run', 'build']);
    const dist = join(site, 'dist');
    for (const file of [
      'index.html',
      'guides/preview/index.html',
      '404.html',
      'search.json',
      'images/publishing.svg',
      'third-party-notices.txt',
    ])
      assert.ok((await stat(join(dist, file))).size > 0);
    await withServer(
      'preview',
      async (origin) => {
        const address = origin + base;
        assert.equal((await page.goto(address)).status(), 200);
        assert.equal(await page.title(), 'Team handbook · Field notes');
        await page.evaluate(() => document.fonts.ready);
        assert.ok(
          await page.evaluate(() =>
            [...document.fonts].some((f) => f.family === 'Inter' && f.status === 'loaded'),
          ),
        );
        await page.locator('.appearance:enabled').waitFor({ state: 'visible' });
        assert.equal(await page.locator('#hermit-tree a').count(), 2);
        assert.equal(await page.locator('.repository').count(), 0);
        assert.equal(
          await page.locator('link[rel=canonical]').getAttribute('href'),
          site_url + base,
        );
        assert.equal(
          await page.locator('.attribution a').getAttribute('href'),
          settings.licence.url,
        );
        assert.equal(await page.locator('.attribution time').count(), 0);
        await page.locator('.search-trigger:enabled').click();
        const input = page.getByRole('combobox');
        await input.fill('Preview a change');
        await page.getByRole('option').first().waitFor();
        await input.press('Enter');
        const nested = address + 'guides/preview/';
        await page.waitForURL(nested);
        assert.equal((await page.reload()).status(), 200);
        assert.equal(
          await page.locator('link[rel=canonical]').getAttribute('href'),
          site_url + base + 'guides/preview/',
        );
        assert.equal(await page.locator('article img').count(), 2);
        for (const img of await page.locator('article img').all()) {
          await img.evaluate((el) => el.decode());
          assert.ok((await img.getAttribute('src')).startsWith(base));
        }
        const term = page.locator('.prose abbr');
        await term.focus();
        await page.locator('#hermit-tooltip:popover-open').waitFor();
        assert.equal(await page.locator('#hermit-tooltip').textContent(), settings.glossary.DNS);
        assert.equal(await page.locator('.prose a').first().getAttribute('href'), base);
        await page.goto(address + 'previous/#verify-the-route');
        await page.waitForURL(nested + '#verify-the-route');
        assert.equal((await page.goto(address + 'missing/')).status(), 404);
        await page.getByRole('link', { name: 'Back to documentation' }).click();
        await page.waitForURL(address);
        await page.goto('about:blank');
        console.log('Astro build and preview passed for', site_url + base);
      },
      base,
    );
  }
  assert.deepEqual(
    await connections(),
    initial,
    'Authors should not have to change the integration',
  );
  assert.deepEqual(failures, []);
  // Run from a checkout with a tracked file of the same name. An archive has no Git dates.
  await mkdir(join(site, 'docs/reference'));
  await writeFile(join(site, 'docs/reference/lists.md'), '---\ntitle: Standalone\n---\n');
  execFileSync(
    process.execPath,
    [join(site, 'node_modules/astro/bin/astro.mjs'), 'build', '--root', site, '--force'],
    {
      timeout: 120000,
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
    },
  );
  assert.doesNotMatch(
    await readFile(join(site, 'dist/reference/lists/index.html'), 'utf8'),
    /<time datetime=/,
  );
  const originalHome = await readFile(home, 'utf8');
  const originalConfig = await readFile(yaml, 'utf8');
  const nav = [{ label: 'Docs', items: ['index.md', 'guides/preview.md'] }];
  await writeFile(yaml, stringify({ ...settings, nav, base: '/book/' }));
  await writeFile(
    home,
    originalHome + '\n[Hidden](/reference/lists/)\n\n[Missing](/guides/preview/#gone)\n',
  );
  assert.throws(
    () => bun(['run', 'build']),
    (error) => {
      const report = error.stdout + error.stderr;
      assert.match(report, /\/book\/ → \/book\/reference\/lists\//);
      assert.match(report, /\/book\/ → \/book\/guides\/preview\/#gone/);
      return true;
    },
  );
  await writeFile(home, originalHome);
  await writeFile(yaml, originalConfig);
  for (const name of ['3xx.md', '404/index.md']) {
    const file = join(site, 'docs', name);
    if (name.includes('/')) await mkdir(join(site, 'docs/404'));
    await writeFile(file, '---\ntitle: Reserved\n---\n');
    assert.throws(
      () => bun(['run', 'build']),
      (error) => {
        const report = error.stdout + error.stderr;
        assert.ok(report.includes('docs/' + name) && report.includes('conflicts between'), report);
        return true;
      },
    );
    await rm(file);
  }
  await writeFile(join(site, 'docs/guides.md'), '---\ntitle: Overview\n---\n');
  await writeFile(join(site, 'docs/guides/index.md'), '---\ntitle: Duplicate\n---\n');
  assert.throws(
    () => bun(['run', 'build']),
    (error) => {
      const report = error.stdout + error.stderr;
      assert.match(report, /Route \/guides\/ conflicts/);
      assert.match(report, /docs\/guides\.md/);
      assert.match(report, /docs\/guides\/index\.md/);
      return true;
    },
  );
  console.log('Starter acceptance checks passed, including rejection of duplicate article routes');
} finally {
  await context?.close();
  await rm(temp, { recursive: true, force: true });
}
