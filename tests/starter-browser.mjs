import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile, mkdir, rm, cp, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { parse, stringify } from 'yaml';

const project = JSON.parse(await readFile('package.json', 'utf8'));
const port = Number(process.argv[2] ?? 4321);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, 'Expected a local preview port');
const fixture = `http://127.0.0.1:${port}/astro-hermit-starter.tgz`;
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
const install = ['bun', ...creator('dogitect/astro-hermit#v' + project.version)].join(' ');
for (const name of [
  'docs/setup/installation.md',
  'docs/getting-started/quick-start.md',
  'README.md',
]) {
  const doc = await readFile(name, 'utf8');
  const commands = doc.replace(/\\\n[ \t]*/g, '').split('\n');
  assert.ok(
    commands
      .join('\n')
      .includes(install + '\ncd handbook\nmv docs docs-example\ncp -R tests/fixtures/starter/. .'),
    'Check the documented installation steps for ' + name,
  );
}
const response = await fetch(fixture, { signal: AbortSignal.timeout(5000), redirect: 'error' });
assert.equal(
  response.status,
  200,
  'Prepare the local starter fixture and start the review preview.',
);
assert.ok(
  Buffer.from(await response.arrayBuffer()).equals(await readFile('dist/astro-hermit-starter.tgz')),
  'Unexpected template at the local URL',
);
const temp = await mkdtemp(join(tmpdir(), 'hermit-new-'));
const site = join(temp, 'handbook');
const yaml = join(site, '_config.yaml');
const home = join(site, 'docs/index.md');
const pageFile = join(site, 'docs/guides/preview.md');
const internal = [
  'astro.config.mjs',
  'src/content.config.ts',
  'theme/config.mjs',
  'theme/content.mjs',
];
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
  const probe = createServer();
  await new Promise((resolve, reject) =>
    probe.once('error', reject).listen(0, '127.0.0.1', resolve),
  );
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  const lock = join(site, '.astro', command + '.json');
  bun(['run', command, '--host', '127.0.0.1', '--port', String(port), '--background']);
  const server = JSON.parse(await readFile(lock, 'utf8'));
  const origin = 'http://127.0.0.1:' + server.port;
  localOrigin = origin;
  try {
    assert.equal(server.port, port);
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
  bun(creator(fixture), temp);
  const initial = await connections();
  bun(['install', '--frozen-lockfile']);
  const manifest = JSON.parse(await readFile(join(site, 'package.json'), 'utf8'));
  assert.equal(manifest.name, 'handbook');
  assert.ok(manifest.dependencies.astro);
  assert.ok(!manifest.dependencies['astro-hermit']);
  assert.deepEqual(manifest.overrides, project.overrides);
  assert.deepEqual(Object.keys(manifest.scripts), ['dev', 'build', 'preview']);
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
      'Check the DNS record. [Home](/)',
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
  settings.glossary = { DNS: 'Domain Name System' };
  settings.copyright = 'Field notes team';
  settings.licence = { label: 'Reuse terms', url: 'https://example.org/terms/' };
  for (const [site_url, base] of [
    ['https://example.github.io', '/'],
    ['https://example.github.io', '/handbook/'],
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
        await page.goto(address + 'previous/');
        await page.waitForURL(nested);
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
