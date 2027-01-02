import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { parse } from 'yaml';
import hermit from '../theme/config.mjs';
import { checkAssets, parseConfig, parseYaml, readSite } from '../theme/lib/config.mjs';
import { gitDate, gitDates, repositoryInfo } from '../theme/lib/metadata.mjs';
import { contrast, palette, previewAccents } from '../theme/lib/palette.mjs';
import { routeFor, withBase } from '../theme/lib/paths.mjs';

test('the site, packaged reader and starter do not require React', () => {
  const removed = [
    'react',
    'react-dom',
    '@astrojs/react',
    '@base-ui/react',
    '@types/react',
    '@types/react-dom',
  ];
  for (const file of ['package.json', 'theme/package.json', 'starter/package.json']) {
    const manifest = JSON.parse(readFileSync(file, 'utf8'));
    for (const field of ['dependencies', 'devDependencies', 'peerDependencies']) {
      for (const name of removed)
        assert.equal(manifest[field]?.[name], undefined, file + ' still requires ' + name);
    }
  }
});

test('one validated YAML document supplies the defaults and the native Astro integration', () => {
  const defaults = {
    site_name: 'Documentation',
    base: '/',
    search: true,
    last_updated: true,
    theme: { language: 'en-GB', font: { text: 'Inter', code: 'IBM Plex Mono' }, accent: 'blue' },
  };
  assert.deepEqual(parseConfig({}), defaults);
  assert.deepEqual(parseYaml('# All defaults\n'), defaults);
  const integration = hermit();
  assert.equal(integration.name, 'astro-hermit');
  assert.equal(typeof integration.hooks['astro:config:setup'], 'function');
  const site = readSite(new URL('../_config.yaml', import.meta.url));
  assert.deepEqual(
    site.nav.map((g) => [g.label, g.items.length]),
    [
      ['Getting started', 4],
      ['Setup', 5],
      ['Reference', 15],
      ['Community', 5],
    ],
  );
  assert.deepEqual(site.nav[0].items, [
    'index.md',
    'getting-started/why-hermit.md',
    'getting-started/quick-start.md',
    'getting-started/writing-documentation.md',
  ]);
  for (const slug of [
    'writing-great-documentation',
    'writing-markdown',
    'typography-and-structure',
  ]) {
    assert.equal(
      site.redirects['/reference/' + slug + '/'],
      '/getting-started/writing-documentation/',
    );
  }
  assert.equal(site.redirects['/getting-started/architecture/'], '/community/contributing/');
  assert.deepEqual(site.nav[1].items, [
    'setup/installation.md',
    'setup/configuration.md',
    'setup/organising-your-files.md',
    'setup/deployment.md',
    'setup/migration-guide.md',
  ]);
  assert.deepEqual(site.nav[3].items, [
    'community/contributing.md',
    'community/report-a-bug.md',
    'community/feedback-and-discussions.md',
    'community/releases-and-licence.md',
    'community/acknowledgements.md',
  ]);
  assert.equal(site.theme.accent, 'blue');
  assert.equal(site.theme.language, 'en-GB');
  assert.ok(!site.licence);
  const starter = readSite(new URL('../starter/_config.yaml', import.meta.url));
  assert.equal(starter.site_name, 'Team handbook');
  assert.equal(starter.nav, undefined);
});

test('invalid fields include a YAML path and fail before the site builds', () => {
  for (const [input, message] of [
    [{ site_name: ' ' }, /site_name/],
    [{ check_links: 'true' }, /check_links/],
    [{ title: 'Example' }, /title/],
    [{ site_url: 'https://example.org/project/' }, /site_url/],
    [{ site_url: 'https://user:pw@example.org' }, /site_url/],
    [{ site_url: 'ftp://example.org' }, /site_url/],
    [{ base: 'handbook' }, /base/],
    [{ base: '/../private/' }, /base/],
    [{ output: 'server' }, /output/],
    [{ theme: { logo: '/../private.svg' } }, /theme.logo/],
    [{ theme: { favicon: 'https://example.org/file.ico' } }, /theme.favicon/],
    [{ theme: { mode: 'dark' } }, /theme.mode/],
    [{ theme: { language: 'not valid' } }, /theme.language/],
    [{ theme: { font: { text: 'External' } } }, /theme.font.text/],
    [{ theme: { accent: 'red;display:none' } }, /theme.accent/],
    [{ theme: { accent: '#123' } }, /theme.accent/],
    [{ theme: { accent: 'constructor' } }, /theme.accent/],
    [{ search: 'false' }, /search/],
    [{ last_updated: 0 }, /last_updated/],
    [{ other: 1 }, /other/],
    [{ repo_url: 'https://github.com.evil.invalid/user/name' }, /repo_url/],
    [{ repo_url: 'https://github.com/user/..' }, /repo_url/],
    [{ licence: { label: 'Terms', url: 'javascript:alert(0)' } }, /licence.url/],
    [{ licence: { url: 'https://example.org' } }, /licence.label/],
    [{ nav: [{ label: { title: 'A' }, items: ['index.md'] }] }, /nav\.0\.label/],
    [{ nav: [{ label: 'A', items: ['../guide.md'] }] }, /nav\.0\.items\.0/],
    [{ nav: [{ label: 'A', items: ['index'] }] }, /nav\.0\.items\.0/],
    [{ nav: [{ label: 'A', items: ['guide.md'] }] }, /Include index.md/],
    [
      {
        nav: [
          { label: 'A', items: ['index.md'] },
          { label: 'B', items: ['index.md'] },
        ],
      },
      /Duplicate navigation/,
    ],
    [{ glossary: { 'invalid key': 'term' } }, /glossary/],
    [{ redirects: { '/': '/guide/' } }, /redirects/],
    [{ redirects: { '/a/': '/b/', '/b/': '/a/' } }, /redirects/],
    [{ redirects: { '/a/': 'https://example.org/' } }, /redirects/],
  ])
    assert.throws(() => hermit(input), message);
  for (const yaml of [
    'site_name: A\nsite_name: B',
    'site_name: [missing',
    'site_name: &a Test\ncopyright: *a',
    '!!unknown ""',
    '- 1\n- 2',
  ]) {
    assert.throws(() => parseYaml(yaml), /_config\.yaml/);
  }
});

test('logo and favicon validation resolves against the project public directory', () => {
  const dir = new URL('../public/', import.meta.url);
  checkAssets(parseConfig({ theme: { logo: '/images/publishing.svg', favicon: 'layers' } }), dir);
  assert.throws(
    () => checkAssets(parseConfig({ theme: { logo: '/missing.svg' } }), dir),
    /logo.*missing/,
  );
});

test('the confirmed palette holds in light and dark, including custom hex values', () => {
  for (const [name, light, dark] of [
    ['blue', '#145BC6', '#8BB9FF'],
    ['crimson', '#B62538', '#FF9CA6'],
    ['evergreen', '#067057', '#74DCB9'],
  ]) {
    assert.equal(palette(name).light[0], light);
    assert.equal(palette(name).dark[0], dark);
    assert.deepEqual(palette(light.toLowerCase()), palette(name));
  }
  for (const name of [
    ...previewAccents.map(({ value }) => parseConfig({ theme: { accent: value } }).theme.accent),
    '#ffffff',
    '#FFFF00',
    '#00FF00',
    '#000000',
    '#ff0000',
    '#227793',
    '#888888',
  ]) {
    const { light, dark } = palette(name);
    for (const [mode, bg, wash] of [
      [light, '#ffffff', '#f5f7fa'],
      [dark, '#14171c', '#1d222a'],
    ]) {
      const [ink, tint, note] = mode;
      for (const surface of [bg, wash, tint, note]) {
        assert.ok(contrast(ink, surface) >= 4.5, [name, ink, surface].join(' '));
      }
    }
  }
});

test('index pages preserve directory routes and URL prefixes respect path boundaries', () => {
  assert.equal(routeFor('index'), '');
  assert.equal(routeFor('guide'), 'guide');
  assert.equal(routeFor('guide/index'), 'guide');
  assert.equal(routeFor('guides/config_1'), 'guides/config_1');
  assert.equal(routeFor('guide/reindex'), 'guide/reindex');
  assert.throws(() => routeFor('../outside'));
  assert.equal(withBase('/docs/', '/docs-api/?page=1#examples'), '/docs/docs-api/?page=1#examples');
  for (const url of [
    '//cdn.example.org/a',
    '/docs/guide/',
    'https://example.org/',
    '#intro',
    '../guide/',
  ]) {
    assert.equal(withBase('/docs/', url), url);
  }
});

test('distinguish a public repository without a stable release from a failed lookup', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.endsWith('/releases/latest')) return new Response('', { status: 404 });
    return Response.json({ stargazers_count: 0, forks_count: 5 });
  });
  const url = 'https://github.com/dogitect/astro-hermit';
  assert.deepEqual(await repositoryInfo(url), {
    url,
    name: 'dogitect/astro-hermit',
    stars: 0,
    forks: 5,
    version: null,
  });
  for (const [status, body, expected] of [
    [200, { tag_name: 'v1.0.0', prerelease: false }, 'v1.0.0'],
    [200, { tag_name: 'v1.1.0-beta.1', prerelease: true }, undefined],
    [200, null, undefined],
    [403, {}, undefined],
    [503, {}, undefined],
  ]) {
    globalThis.fetch.mock.mockImplementation(async (url) =>
      url.endsWith('/releases/latest')
        ? Response.json(body, { status })
        : Response.json({ stargazers_count: 0, forks_count: 0 }),
    );
    const result = await repositoryInfo(url);
    assert.equal(result.version, expected);
    assert.equal(result.forks, 0);
  }
  globalThis.fetch.mock.mockImplementation(async () => new Response('', { status: 404 }));
  assert.equal((await repositoryInfo(url)).version, undefined);
  globalThis.fetch.mock.mockImplementation(async () => {
    throw new Error('offline');
  });
  const offline = await repositoryInfo(url);
  assert.equal(offline.name, 'dogitect/astro-hermit');
  assert.equal(offline.stars, undefined);
  assert.equal(offline.version, undefined);
});

test('the modification date uses a tracked file, never the build clock', (t) => {
  assert.equal(gitDate('never-created.md'), undefined);
  if (
    !existsSync('.git') ||
    execFileSync('git', ['rev-parse', '--is-shallow-repository'], { encoding: 'utf8' }).trim() ===
      'true'
  ) {
    t.skip('Requires a full Git checkout for the historical date assertion.');
    return;
  }
  const committed = execFileSync('git', ['log', '-1', '--format=%cI', '--', 'LICENSE'], {
    encoding: 'utf8',
  });
  assert.equal(gitDate('LICENSE'), committed.slice(0, 10));
});

test('every YAML site example passes the actual reader and integration', async () => {
  const site = readSite(new URL('../_config.yaml', import.meta.url));
  const { default: astro } = await import('../astro.config.mjs');
  assert.equal(astro.site, site.site_url);
  assert.equal(astro.base, site.base);
  assert.deepEqual(astro.redirects, site.redirects);
  assert.equal(astro.integrations[0].name, 'astro-hermit');
  const examples = [];
  for (const path of site.nav.flatMap((g) => g.items)) {
    const doc = readFileSync('docs/' + path, 'utf8');
    const entries = [
      ...doc.matchAll(/^\x60{3}yaml title="_config\.yaml"[^\n]*\n([\s\S]*?)^\x60{3}$/gm),
    ];
    assert.doesNotMatch(doc, /hermit\(\{|hermit\.config\.yaml|\.tgz\s*\n.*bun add/);
    for (const [, src] of entries) {
      const parsed = parseYaml(src);
      checkAssets(parsed, new URL('../public/', import.meta.url));
      assert.equal(hermit(parsed).name, 'astro-hermit', path);
      examples.push([path, src]);
    }
  }
  const config = examples.filter(([name]) => name === 'setup/configuration.md');
  assert.deepEqual(parse(config[0][1]), parse(readFileSync('starter/_config.yaml', 'utf8')));
  const keys = new Set(config.slice(1).flatMap(([, src]) => Object.keys(parse(src))));
  assert.deepEqual(
    [...keys],
    [
      'site_name',
      'site_description',
      'site_author',
      'site_url',
      'base',
      'copyright',
      'licence',
      'last_updated',
      'theme',
      'nav',
      'check_links',
      'search',
      'repo_url',
      'glossary',
      'redirects',
    ],
  );
  const pages = examples
    .filter(([path]) => path === 'setup/deployment.md')
    .map(([, src]) => parse(src));
  assert.deepEqual(pages, [
    { site_url: 'https://example.github.io', base: '/handbook/' },
    { site_url: 'https://example.github.io', base: '/' },
    { site_url: 'https://docs.example.org', base: '/' },
  ]);
});

test('the GitHub Pages example separates build and deploy permissions', () => {
  const guide = readFileSync('docs/setup/deployment.md', 'utf8');
  const source = guide.match(
    /^\x60{3}yaml title="\.github\/workflows\/deploy.yml"\n([\s\S]*?)^\x60{3}$/m,
  );
  assert.ok(source);
  const workflow = parse(source[1]);
  assert.equal(workflow.jobs.deploy.needs, 'build');
  assert.deepEqual(workflow.permissions, { contents: 'read' });
  assert.equal(workflow.jobs.deploy.permissions.pages, 'write');
  assert.equal(workflow.jobs.deploy.permissions['id-token'], 'write');
  assert.equal(workflow.jobs.build.steps[0].with['fetch-depth'], 0);
  assert.equal(workflow.jobs.build.steps[0].with['persist-credentials'], false);
  assert.equal(workflow.jobs.build.steps[1].uses, 'withastro/action@v6');
});

test('article dates share checkout checks and follow each clean file once per build', () => {
  const calls = [];
  const files = [
    'docs/clean.md',
    'docs/new.md',
    'docs/edited.md',
    'docs/staged.md',
    'docs/clean.md',
  ];
  const run = (args) => {
    calls.push(args);
    if (args[0] === 'rev-parse') return 'false\nsite/\n';
    if (args[0] === 'status')
      return '?? site/docs/new.md\0 M site/docs/edited.md\0M  site/docs/staged.md\0';
    return '2026-12-02\n';
  };
  const dates = gitDates(files, '.', run);
  assert.deepEqual([...dates], [['docs/clean.md', '2026-12-02']]);
  assert.deepEqual(
    calls.map(([name]) => name),
    ['rev-parse', 'status', 'log'],
  );
  assert.ok(calls[1].includes('-z') && calls[1].includes('--no-renames'));
  assert.ok(calls[2].includes('--follow'));
  assert.equal(calls[2].at(-1), files[0]);
  assert.equal(gitDates(files, '.', () => 'true\n\n').size, 0);
  assert.equal(
    gitDates(files, '.', () => {
      throw new Error('Not a checkout');
    }).size,
    0,
  );
  assert.equal(gitDates([], '.', run).size, 0);
  assert.equal(calls.length, 3);
  assert.equal(
    gitDates(files, '.', (args) =>
      args[0] === 'status' ? ' M site/docs/clean.md\0' : run(args),
    ).has(files[0]),
    false,
  );
});

test('only active templates reserve top-level article and redirect routes', () => {
  function setup(redirectPage, redirects) {
    const root = new URL('../starter/', import.meta.url);
    const routes = [];
    hermit({ redirects }).hooks['astro:config:setup']({
      config: {
        root,
        srcDir: new URL('src/', root),
        publicDir: new URL('public/', root),
        outDir: new URL('dist/', root),
        base: '/',
        experimental: { redirectPage },
        build: { format: 'directory' },
        vite: {},
        markdown: {},
        integrations: [],
      },
      addWatchFile() {},
      updateConfig() {},
      injectRoute({ pattern }) {
        routes.push(pattern);
      },
    });
    return routes;
  }
  for (const path of ['/404/', '/3xx/']) {
    assert.throws(
      () => setup(true, { [path]: '/guide/' }),
      (e) =>
        e.message.includes('_config.yaml: redirects.' + path) && e.message.includes('reserved'),
    );
    assert.throws(() => setup(true, { '/old/': path }), /redirects.*reserved/);
  }
  assert.ok(!setup(false, { '/3xx/': '/guide/' }).includes('/3xx'));
  assert.ok(setup(true, { '/guides/404/': '/guides/3xx/' }).includes('/3xx'));
});
