import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { preview } from 'astro';
import { chromium } from 'playwright-core';
import { outlineWidths, staticNavigation } from './reader-navigation.mjs';
import { contentChecks } from './content-browser.mjs';
import { stringify } from 'yaml';
import { parseYaml, readSite } from '../theme/lib/config.mjs';
import { contrast, palette, previewAccents } from '../theme/lib/palette.mjs';

const example = readSite(new URL('../_config.yaml', import.meta.url));
const repository = { url: 'https://github.com/dogitect/astro-hermit' };
const profile = await mkdtemp(join(tmpdir(), 'hermit-chrome-'));
// An optional clean starter installation exercises the tarball with the full article suite.
const consumer = resolve(process.argv[2] ?? '.');
const problems = [];
let context;

// Build in a disposable site so no test changes the live configuration or preview.
async function verifySite(options, run, files) {
  await mkdir(join(consumer, '.astro'), { recursive: true });
  const root = await mkdtemp(join(consumer, '.astro', 'reader-'));
  let server;
  try {
    for (const name of ['src', 'public', 'package.json', 'astro.config.mjs', 'tsconfig.json']) {
      const source = name === 'public' ? name : join(consumer, name);
      await cp(source, join(root, name), { recursive: true });
    }
    if (files) {
      for (const [name, content] of Object.entries(files)) {
        const path = join(root, 'docs', name);
        await mkdir(resolve(path, '..'), { recursive: true });
        await writeFile(path, content);
      }
    } else await cp('docs', join(root, 'docs'), { recursive: true });
    const settings =
      options === example ? await readFile('_config.yaml', 'utf8') : stringify(options);
    await writeFile(join(root, '_config.yaml'), settings);
    execFileSync(
      process.execPath,
      [
        ...(options.repo_url === 'https://github.com/example/preview'
          ? ['--import', new URL('./preview-repository.mjs', import.meta.url).href]
          : []),
        resolve(consumer, 'node_modules/astro/bin/astro.mjs'),
        'build',
      ],
      {
        cwd: root,
        timeout: 90000,
        env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
      },
    );
    const projectConfig = await readFile(join(root, 'astro.config.mjs'), 'utf8');
    server = await preview({
      root,
      configFile: false,
      base: options.base,
      logLevel: 'silent',
      server: { host: '127.0.0.1', port: 0 },
    });
    const address = 'http://127.0.0.1:' + server.port + options.base;
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('requestfailed', (request) => {
      const error = request.failure()?.errorText;
      if (error !== 'net::ERR_ABORTED') problems.push([request.url(), error]);
    });
    page.on('response', (r) => {
      if (r.status() >= 400 && !r.url().includes('/missing-page'))
        problems.push([r.url(), r.status()]);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('Failed to load resource'))
        problems.push(msg.text());
    });
    await page.goto(address);
    await page.evaluate(() => document.fonts.ready);
    console.log('Checking', address, options.theme?.accent ?? 'default');
    try {
      assert.equal(await page.locator('astro-island').count(), 0);
      await run(page, address);
      assert.equal(await readFile(join(root, 'astro.config.mjs'), 'utf8'), projectConfig);
      assert.equal(await readFile(join(root, '_config.yaml'), 'utf8'), settings);
      assert.deepEqual(problems, []);
    } finally {
      await page.close();
    }
  } finally {
    await server?.stop();
    await rm(root, { recursive: true, force: true });
  }
}

async function accessible(page) {
  await page.addScriptTag({ path: resolve('node_modules/axe-core/axe.min.js') });
  const violations = await page.evaluate(async () => {
    const report = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return report.violations.map((rule) => [
      rule.id,
      rule.nodes.map((n) => [n.target, n.failureSummary]),
    ]);
  });
  assert.deepEqual(violations, []);
}

async function visitArticles(page, address, width) {
  const targets = new Set();
  const ids = new Map();
  await page.setViewportSize({ width, height: 840 });
  const response = await page.request.get(address + 'search.json');
  assert.equal(response.status(), 200);
  const entries = await response.json();
  const pages = entries.filter((row) => !row.section);
  assert.equal(pages.length, 29);
  assert.equal(pages[3].title, 'Writing documentation');
  assert.equal(pages[3].group, 'Getting started');
  assert.equal(pages[3].url, new URL('getting-started/writing-documentation/', address).pathname);
  for (const row of entries) targets.add(new URL(row.url, address).href);
  for (const { url } of pages) {
    const location = new URL(url, address);
    assert.ok(location.href.startsWith(address));
    assert.equal((await page.goto(location.href)).status(), 200, url);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(async () => {
      await Promise.all(
        [...document.images].map((img) => {
          img.loading = 'eager';
          return img.decode();
        }),
      );
    });
    const state = await page.evaluate(() => ({
      ids: Array.from(document.querySelectorAll('[id]'), (node) => node.id),
      links: Array.from(document.links)
        .filter((a) => a.origin === location.origin)
        .map((a) => a.href),
      broken: Array.from(document.images)
        .filter((img) => !img.naturalWidth)
        .map((img) => img.src),
      width: document.documentElement.scrollWidth,
      language: document.documentElement.lang.toLowerCase(),
      active: document.querySelector('#hermit-tree [aria-current=page]')?.pathname,
      canonical: document.querySelector('link[rel=canonical]')?.href,
      titles: document.querySelectorAll('h1').length,
    }));
    assert.equal(state.language, 'en-gb', url);
    assert.equal(state.width, width, url);
    assert.equal(state.titles, 1, url);
    assert.equal(state.active, url, url);
    assert.equal(state.canonical, example.site_url + url, url);
    assert.deepEqual(state.broken, [], url);
    assert.equal(new Set(state.ids).size, state.ids.length, url);
    ids.set(url, new Set(state.ids));
    for (const link of state.links) targets.add(link);
  }
  assert.equal(ids.size, 29);
  for (const link of targets) {
    const { pathname, hash } = new URL(link);
    if (!ids.has(pathname)) {
      assert.ok(/\.(txt|csv|js|svg)$/.test(pathname), link);
      assert.equal((await page.request.get(link)).status(), 200, link);
      continue;
    }
    if (hash) assert.ok(ids.get(pathname).has(decodeURIComponent(hash.slice(1))), link);
  }
  for (const [from, to] of Object.entries(example.redirects)) {
    const source = address + from.slice(1),
      target = address + to.slice(1);
    const current = await page.request.get(source);
    assert.equal(current.status(), 200);
    assert.ok((await current.text()).includes('url=' + new URL(target).pathname), source);
    await page.goto(source);
    await page.waitForURL(target);
  }
  for (const [oldPath, section] of [
    ['/reference/writing-great-documentation/', 'make-the-sentence-do-useful-work'],
    ['/getting-started/architecture/', 'content-and-routes'],
  ]) {
    const target = address + example.redirects[oldPath].slice(1) + '#' + section;
    await page.goto(address + oldPath.slice(1) + '#' + section);
    await page.waitForURL(target);
    await page.locator(`.page-outline a[href="#${section}"][aria-current="location"]`).waitFor({
      state: 'attached',
    });
  }
  console.log(ids.size, 'articles and', targets.size, 'local targets checked at', width);
}

const rgb = (value) =>
  'rgb(' +
  value
    .match(/../g)
    .map((pair) => parseInt(pair, 16))
    .join(', ') +
  ')';
async function checkAccent(page, color) {
  const actual = await page.evaluate(() => {
    const style = (selector) => getComputedStyle(document.querySelector(selector));
    return [
      style('#hermit-tree a[aria-current]').color,
      style('.outline-rule').borderLeftColor,
      style('#hermit-outline a[aria-current]').color,
      style('.prose a').color,
    ];
  });
  assert.deepEqual(actual, Array(4).fill(rgb(color)));
}

async function delayedAppearance(page) {
  const trigger = page.locator('.appearance:enabled');
  await trigger.waitFor();
  const chunk = /\/dropdown-menu\.[^/]+\.js$/;
  const initial = await page.evaluate(() =>
    performance.getEntriesByType('resource').map((entry) => entry.name),
  );
  assert.ok(!initial.some((url) => chunk.test(url)));
  const held = Promise.withResolvers();
  await page.route(
    chunk,
    async (route) => {
      await held.promise;
      await route.continue();
    },
    { times: 1 },
  );
  try {
    const request = page.waitForRequest(chunk);
    await trigger.press('Enter');
    await request;
    await page.keyboard.press('Escape');
    await trigger.press('ArrowUp');
  } finally {
    held.resolve();
  }
  await page.getByRole('menuitemradio', { name: 'System' }).and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.appearance:focus').waitFor();
}

async function appearance(page, light, dark) {
  const trigger = page.locator('.appearance');
  const popup = page.getByRole('menu', { name: 'Appearance' });
  async function set(mode) {
    await trigger.click();
    await popup.getByRole('menuitemradio', { name: mode, exact: false }).click();
    await popup.waitFor({ state: 'hidden' });
    assert.equal(await trigger.innerText(), mode[0].toUpperCase() + mode.slice(1));
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
  }
  await set('light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await checkAccent(page, light);
  await set('dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await checkAccent(page, dark);
  await page.reload();
  await checkAccent(page, dark);
  await set('system');
  await checkAccent(page, light);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.locator('html[data-theme=dark]').waitFor();
  assert.ok(await trigger.locator('.icon-moon').isVisible());
  assert.equal(await trigger.innerText(), 'System');
  await checkAccent(page, dark);
  await trigger.press('Enter');
  await popup.locator('[role=menuitemradio]:focus').waitFor();
  assert.equal(await popup.getByRole('menuitemradio').count(), 3);
  assert.equal(await popup.locator('.icon:visible').count(), 1);
  assert.equal(await popup.locator('[aria-checked=true]').innerText(), 'System');
  assert.ok((await popup.boundingBox()).width <= 140);
  await accessible(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await popup.waitFor({ state: 'hidden' });
  await page.locator('.appearance:focus').waitFor();
  await trigger.press('Enter');
  await popup.locator('[role=menuitemradio]:focus').waitFor();
  await page.keyboard.press('Tab');
  await page.locator('.tree-toggle:focus').waitFor();
  await popup.waitFor({ state: 'hidden' });
  await trigger.press('Enter');
  await popup.locator('[role=menuitemradio]:focus').waitFor();
  await page.keyboard.press('Shift+Tab');
  await page.locator('.appearance:focus').waitFor();
  await popup.waitFor({ state: 'hidden' });
  await trigger.press('ArrowDown');
  await popup.locator('[role=menuitemradio]:focus').waitFor();
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await page.locator('html[data-mode=light][data-theme=light]').waitFor();
  await set('system');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.locator('html[data-theme=light]').waitFor();
  assert.ok(await trigger.locator('.icon-sun').isVisible());
  await checkAccent(page, light);
}

async function previewAccentsOnPage(page, address, configured) {
  const url = address + 'setup/configuration/#themeaccent';
  await page.goto(url);
  const widget = page.locator('[data-hermit-accent-preview]');
  const choices = widget.getByRole('radio');
  const code = widget.locator('pre code');
  const trigger = page.locator('.appearance');
  const reset = widget.getByRole('button', { name: /^Reset to/ });
  await widget.getByRole('radiogroup', { name: 'Preview accent' }).waitFor();
  assert.equal(await choices.count(), previewAccents.length);
  const initial = await code.innerText();
  assert.equal(initial, "theme:\n  accent: '" + configured + "'");
  const semantic = () =>
    page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return ['--success', '--warning', '--danger', '--review'].map((name) =>
        style.getPropertyValue(name),
      );
    });
  const box = await page.locator('.outline-rule').boundingBox();
  // Observe the clipboard call without changing the user's clipboard.
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (source) => {
          window.copied = source;
        },
      },
    }),
  );
  const chooseMode = async (mode) => {
    await trigger.click();
    await page.getByRole('menuitemradio', { name: mode, exact: true }).click();
    await page.getByRole('menu').waitFor({ state: 'hidden' });
  };
  for (const [mode, device, expected] of [
    ['Light', 'dark', 'light'],
    ['Dark', 'light', 'dark'],
    ['System', 'dark', 'dark'],
    ['System', 'light', 'light'],
  ]) {
    await chooseMode(mode);
    await page.emulateMedia({ colorScheme: device });
    await page.locator('html[data-theme=' + expected + ']').waitFor();
    const fixed = await semantic();
    for (const { label, value } of previewAccents) {
      const option = widget.getByRole('radio', { name: label, exact: true });
      await option.click();
      assert.equal(await option.getAttribute('aria-checked'), 'true');
      assert.equal(await widget.locator('[role=radio][aria-checked=true]').count(), 1);
      const [ink] = palette(value)[expected];
      await checkAccent(page, ink.slice(1));
      assert.deepEqual(await semantic(), fixed);
      const styles = await page.evaluate(() => {
        const style = (selector) => getComputedStyle(document.querySelector(selector));
        return [
          style('[data-hermit-accent-preview] > button').color,
          style('[role=radio][aria-checked=true]').borderColor,
          style('#hermit-tree [aria-current]').backgroundColor,
          style('.controls .appearance').color,
        ];
      });
      assert.equal(styles[0], rgb(ink.slice(1)));
      assert.equal(styles[1], styles[0]);
      const bg =
        '#' +
        styles[2]
          .match(/\d+/g)
          .map((n) => Number(n).toString(16).padStart(2, '0'))
          .join('');
      assert.ok(contrast(ink, bg) >= 4.5);
      assert.deepEqual(await page.locator('.outline-rule').boundingBox(), box);
      const snippet = await code.textContent();
      assert.equal(snippet, "theme:\n  accent: '" + value + "'");
      assert.equal(parseYaml(snippet).theme.accent, value);
    }
    await accessible(page);
  }

  const blue = widget.getByRole('radio', { name: 'Blue', exact: true });
  const crimson = widget.getByRole('radio', { name: 'Crimson', exact: true });
  await crimson.click();
  await blue.focus();
  for (const key of ['Home', 'End', 'Enter']) {
    await blue.press(key);
    assert.equal(await crimson.getAttribute('aria-checked'), 'true', key);
  }
  for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
    const allowed = await blue.evaluate(
      (option, key) =>
        option.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'ArrowLeft',
            [key]: true,
            cancelable: true,
            bubbles: true,
          }),
        ),
      modifier,
    );
    assert.ok(allowed, modifier + ' + ArrowLeft should reach the browser');
  }
  await blue.press('Space');
  assert.equal(await blue.getAttribute('aria-checked'), 'true');
  await page.keyboard.press('ArrowRight');
  const focused = widget.locator('[role=radio]:focus');
  assert.equal(await focused.innerText(), 'Indigo');
  assert.equal(
    await focused.evaluate((e) => getComputedStyle(e).outlineColor),
    rgb(palette('#5145CD').light[0].slice(1)),
  );
  await widget.getByRole('radio', { name: 'Evergreen', exact: true }).click();
  await widget.locator('.code-copy').click();
  await widget.getByText('Copied', { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => window.copied), "theme:\n  accent: 'evergreen'");
  await page.locator('#hermit-tree a').filter({ hasText: 'Deployment' }).click();
  await page.waitForURL(address + 'setup/deployment/');
  await checkAccent(page, '067057');
  await page.goto(url);
  await widget.getByRole('radio', { name: 'Evergreen', checked: true }).waitFor();
  await reset.click();
  await checkAccent(page, palette(configured).light[0].slice(1));
  assert.equal(await code.innerText(), initial);
  assert.equal(
    await page.evaluate(() => sessionStorage.getItem(document.documentElement.dataset.previewKey)),
    null,
  );
  await page.reload();
  await checkAccent(page, palette(configured).light[0].slice(1));
  await page.setViewportSize({ width: 320, height: 720 });
  await widget.getByRole('radio', { name: 'Crimson' }).click();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  assert.ok((await blue.boundingBox()).height >= 44);
  await blue.click();
  await reset.click();
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto(address);
  console.log('Verified interactive accents, appearance, copy and restore for', configured);
}

async function typography(page) {
  const style = (selector, properties) =>
    page
      .locator(selector)
      .first()
      .evaluate((node, keys) => {
        const computed = getComputedStyle(node);
        return keys.map((key) => computed[key]);
      }, properties);
  const type = ['fontSize', 'fontWeight', 'lineHeight', 'textWrap'];
  assert.deepEqual(await style('.prose > p:first-child', type), ['17px', '380', '27.2px', 'wrap']);
  assert.deepEqual(await style('.prose > p + p', [...type, 'marginTop', 'color']), [
    '16px',
    '380',
    '27px',
    'wrap',
    '16px',
    'rgb(54, 64, 78)',
  ]);
  for (const selector of ['article h1', '.prose h2']) {
    assert.deepEqual(await style(selector, ['textWrap']), ['balance']);
  }
  assert.deepEqual(await style('.prose > p > code', ['fontWeight', 'borderRadius']), [
    '400',
    '3px',
  ]);
}

async function outline(page) {
  const rail = page.locator('.outline-rule');
  const bounds = await rail.boundingBox();
  const header = await page.locator('.site-header').boundingBox();
  const sidebar = await page.locator('.sidebar').boundingBox();
  const controls = await page.locator('.controls').boundingBox();
  assert.equal(await rail.evaluate((e) => getComputedStyle(e).borderLeftWidth), '3px');
  assert.equal(header.y, 0);
  assert.equal(controls.y + controls.height, page.viewportSize().height);
  const current = page.locator('#hermit-outline a[aria-current=location]');
  const check = async (id) => {
    await page.locator('#hermit-outline a[aria-current][href="#' + id + '"]').waitFor();
    assert.equal(await current.count(), 1);
    assert.deepEqual(await rail.boundingBox(), bounds);
    assert.deepEqual(await page.locator('.site-header').boundingBox(), header);
    assert.deepEqual(await page.locator('.sidebar').boundingBox(), sidebar);
    assert.deepEqual(await page.locator('.controls').boundingBox(), controls);
  };
  await check('configure-the-base-path');
  for (const [delta, id] of [
    [3, 'custom-domain'],
    [-3, 'build-the-site'],
    [3, 'custom-domain'],
  ]) {
    await page.evaluate((offset) => {
      const mid =
        (document.querySelector('header').getBoundingClientRect().bottom + innerHeight) / 2;
      window.scrollBy(
        0,
        document.getElementById('build-the-site').getBoundingClientRect().top - mid - offset,
      );
    }, delta);
    await check(id);
  }
  const link = page.locator('#hermit-outline a[href="#troubleshooting"]');
  const heading = page.locator('h2#troubleshooting');
  await link.click();
  assert.ok(page.url().endsWith('#troubleshooting'));
  assert.ok(await link.evaluate((node) => node === document.activeElement));
  assert.equal(await heading.getAttribute('tabindex'), null);
  await check('troubleshooting');
  await link.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'troubleshooting');
  assert.equal(await heading.getAttribute('tabindex'), '-1');
  await link.focus();
  assert.equal(await heading.getAttribute('tabindex'), null);
  await heading.evaluate((node) => node.setAttribute('tabindex', '0'));
  await link.press('Enter');
  await heading.evaluate((node) => node.blur());
  assert.equal(await heading.getAttribute('tabindex'), '0');
  await check('troubleshooting');
  await page.evaluate(() => {
    const mid = (document.querySelector('header').getBoundingClientRect().bottom + innerHeight) / 2;
    window.scrollBy(
      0,
      document.getElementById('troubleshooting').getBoundingClientRect().top - mid - 3,
    );
  });
  await check('verify-the-deployment');

  // The URL still names the clicked section. Reload must respect the new reading position.
  const readingY = await page.evaluate(() => scrollY);
  assert.ok(readingY > 0 && page.url().endsWith('#troubleshooting'));
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction((y) => Math.abs(scrollY - y) < 2, readingY);
  await check('verify-the-deployment');
  assert.equal(await page.locator('.prose :is(h2,h3):focus').count(), 0);
  await page.evaluate(() => scrollTo(0, 0));
  await check('configure-the-base-path');
}

async function wrappedOutline(page, address) {
  await page.goto(address + 'getting-started/writing-documentation/');
  await page.evaluate(() => document.fonts.ready);
  const links = page.locator('#hermit-outline a');
  const metrics = () =>
    links.evaluateAll((items) =>
      items.map((link) => {
        const label = document.createRange();
        label.selectNodeContents(link.querySelector('span') ?? link);
        const { paddingTop, paddingBottom, lineHeight } = getComputedStyle(link);
        const lines = label.getClientRects().length;
        const { top, height } = link.getBoundingClientRect();
        return {
          lines,
          top,
          height,
          spare:
            height -
            parseFloat(paddingTop) -
            parseFloat(paddingBottom) -
            lines * parseFloat(lineHeight),
        };
      }),
    );
  const original = await metrics();
  assert.equal(await links.first().evaluate((link) => getComputedStyle(link).textWrap), 'balance');
  assert.ok(original.some((item) => item.lines > 1));
  assert.ok(
    original.every((item) => Math.abs(item.spare) < 1),
    JSON.stringify(original),
  );
  for (const id of ['write-a-procedure-someone-can-test', 'make-the-sentence-do-useful-work']) {
    const link = page.locator('#hermit-outline a[href="#' + id + '"]');
    await link.click();
    assert.equal(await link.getAttribute('aria-current'), 'location');
    assert.ok(await link.evaluate((node) => node === document.activeElement));
    assert.deepEqual(await metrics(), original);
  }
}

async function navigation(page) {
  const controls = page.locator('.controls');
  const toggle = page.locator('.tree-toggle');
  const title = page.locator('h1');
  const article = await title.boundingBox();
  assert.equal(article.x, 348);
  assert.equal(article.width, 752);
  await page.setViewportSize({ width: 1440, height: 520 });
  const before = await controls.boundingBox();
  const group = page.locator('.nav-group summary').last();
  await group.press('Space');
  await page.locator('#hermit-tree').evaluate((el) => (el.scrollTop = el.scrollHeight));
  assert.ok(await page.locator('#hermit-tree').evaluate((el) => el.scrollTop > 0));
  assert.deepEqual(await controls.boundingBox(), before);
  await toggle.press('Enter');
  assert.ok(await page.locator('#hermit-tree').isHidden());
  assert.equal((await title.boundingBox()).width, 800);
  const box = await toggle.boundingBox();
  assert.ok(box.x <= 24 && box.y + box.height <= 520 && box.y > 460);
  assert.equal(await page.locator('.appearance').isVisible(), false);
  assert.equal(await page.locator('.site-header .tree-toggle').count(), 0);
  assert.equal(await controls.getByRole('button').count(), 1);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  assert.deepEqual(await toggle.boundingBox(), box);
  await page.evaluate(() => scrollTo(0, 0));
  await page.setViewportSize({ width: 1200, height: 630 });
  const collapsed = await page.locator('.sidebar').boundingBox();
  assert.ok(
    collapsed.x + collapsed.width <= (await title.boundingBox()).x,
    'Controls clear the reading column',
  );
  await page.reload();
  assert.ok(await page.locator('#hermit-tree').isHidden());
  assert.ok(await page.locator('.appearance').isHidden());
  await toggle.press('Space');
  await page.locator('.appearance:enabled').waitFor();
  assert.equal(await page.locator('.appearance').innerText(), 'System');
  await page.setViewportSize({ width: 1440, height: 960 });
  assert.ok(await page.locator('#hermit-tree').isVisible());
}

async function delayedSearch(page) {
  const chunk = /\/search\.[^/]+\.js$/;
  const held = Promise.withResolvers();
  const request = page.waitForRequest(chunk);
  await page.route(
    chunk,
    async (route) => {
      await held.promise;
      await route.continue();
    },
    { times: 1 },
  );
  try {
    await page.reload({ waitUntil: 'commit' });
    await request;
    await page.locator('.search-trigger').waitFor();
    assert.ok(
      await page.locator('.search-trigger').isDisabled(),
      'Search should wait for its script',
    );
    assert.ok(await page.locator('article h1').isVisible());
    await page.setViewportSize({ width: 1024, height: 844 });
    await page.locator('.tree-toggle').click();
    await page.locator('#hermit-drawer[open] nav').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.reader .tree-toggle').waitFor();
    await page.locator('.outline-open').click();
    await page.locator('#hermit-sheet[open] a').first().waitFor();
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1440, height: 960 });
  } finally {
    held.resolve();
  }
  await page.locator('.search-trigger:enabled').waitFor();
  // Closing and reopening during the first download should reuse it and honour the latest query.
  const index = '**/search.json';
  const release = Promise.withResolvers();
  let downloads = 0;
  const hold = async (route) => {
    downloads++;
    await release.promise;
    await route.continue();
  };
  await page.route(index, hold);
  const input = page.getByRole('combobox');
  try {
    await Promise.all([page.waitForRequest(index), page.keyboard.press('/')]);
    await input.fill('obsolete query');
    await page.keyboard.press('Escape');
    await page.locator('.search-trigger').click();
    assert.equal(await input.inputValue(), '');
    await input.fill('configuration');
  } finally {
    release.resolve();
  }
  await page.locator('[role=option][aria-selected=true][href$="/setup/configuration/"]').waitFor();
  assert.equal(downloads, 1);
  assert.ok(await input.evaluate((el) => document.activeElement === el));
  await page.unroute(index, hold);
  await page.keyboard.press('Escape');
}

async function largeSearch(page, address) {
  const rows = Array.from({ length: 2500 }, (_, i) => ({
    title: 'Handbook ' + i,
    group: 'Examples',
    text: i === 75 ? 'distinctive' : '',
    url: new URL('setup/configuration/', address).pathname + '?example=' + i,
  }));
  await page.route('**/search.json', (route) => route.fulfill({ json: rows }), { times: 1 });
  await page.goto(address);
  await page.locator('.search-trigger').click();
  const input = page.getByRole('combobox');
  const options = page.getByRole('option');
  const active = page.locator('[role=option][aria-selected=true]');
  async function selected(number) {
    await page
      .locator('[role=option][aria-selected=true][aria-posinset="' + number + '"]')
      .waitFor();
    assert.equal(
      await active.getAttribute('id'),
      await input.getAttribute('aria-activedescendant'),
    );
    assert.equal(await active.getAttribute('aria-setsize'), String(rows.length));
    assert.ok((await options.count()) < rows.length);
  }
  await input.fill('handbook');
  await page.getByRole('status').filter({ hasText: '2500 results' }).waitFor();
  await selected(1);
  await input.press('ArrowUp');
  await selected(rows.length);
  const body = page.locator('.search-body');
  await body.evaluate((node) => (node.scrollTop = 0));
  await page.locator('[role=option][aria-posinset="2425"]').waitFor();
  await selected(rows.length);
  await input.press('ArrowDown');
  await selected(1);
  await body.evaluate((node) => (node.scrollTop = node.scrollHeight));
  await options.nth(75).hover();
  await selected(76);
  await input.fill('distinctive');
  await page.getByRole('status').filter({ hasText: '1 result' }).waitFor();
  assert.equal(await options.count(), 1);
  await page.keyboard.press('Escape');
  await page.locator('.search-trigger').click();
  assert.equal(await input.inputValue(), '');
  assert.equal(await options.count(), 3);
  await input.fill('handbook');
  await input.press('ArrowUp');
  await selected(rows.length);
  await input.press('Enter');
  await page.waitForURL(address + 'setup/configuration/?example=2499');
}

async function search(page, address) {
  const trigger = page.locator('.search-trigger');
  const input = page.getByRole('combobox');
  const dialog = page.locator('.search-dialog');
  assert.equal(
    await page.evaluate(
      () =>
        performance.getEntriesByType('resource').filter((e) => e.name.endsWith('/search.json'))
          .length,
    ),
    0,
  );
  await trigger.focus();
  await page.keyboard.press('/');
  await input.fill('configuration');
  await page.getByRole('option').first().waitFor();
  await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  assert.ok(
    await dialog.isVisible(),
    'Accepting an IME candidate must not follow the active result',
  );
  await accessible(page);
  assert.equal(
    await page.locator('[role=option][aria-selected=true]').getAttribute('href'),
    new URL('setup/configuration/', address).pathname,
  );
  await page.keyboard.press('Escape');
  assert.ok(await dialog.isHidden());
  assert.ok(await trigger.evaluate((el) => document.activeElement === el));
  const appearance = page.locator('.appearance');
  for (const shortcut of ['Control+k', 'Meta+k']) {
    await appearance.press('Enter');
    await page.locator('[role=menuitemradio]:focus').waitFor();
    await page.keyboard.press('/');
    assert.ok(await dialog.isHidden(), 'Unmodified keys belong to the open menu');
    await page.keyboard.press(shortcut);
    await input.waitFor();
    assert.ok(await page.getByRole('menu').isHidden());
    await page.keyboard.press('Escape');
    await page.locator('.appearance:focus').waitFor();
  }
  await page.keyboard.press('Control+k');
  await input.fill('<b>No results here</b>');
  await page.getByRole('status').filter({ hasText: 'No results' }).waitFor();
  assert.equal(await dialog.locator('b').count(), 0);
  await input.fill('Architecutre');
  await dialog.getByRole('button', { name: /Search for.*Architecture/ }).click();
  assert.equal(await input.inputValue(), 'Architecture');
  const architecture = new URL('community/contributing/#architecture', address);
  assert.equal(
    await page.getByRole('option').first().getAttribute('href'),
    architecture.pathname + architecture.hash,
  );
  await input.fill('build');
  await input.press('ArrowUp');
  assert.equal(await page.getByRole('option').last().getAttribute('aria-selected'), 'true');
  await input.press('ArrowDown');
  assert.equal(await page.getByRole('option').first().getAttribute('aria-selected'), 'true');
  await input.fill('configure the base path');
  const result = page.locator('[role=option][aria-selected=true]');
  const target = new URL('setup/deployment/#configure-the-base-path', address);
  await page
    .locator('[role=option][aria-selected=true][href="' + target.pathname + target.hash + '"]')
    .waitFor();
  assert.equal(await result.getAttribute('href'), target.pathname + target.hash);
  await input.press('Enter');
  await page.waitForURL(target.href);
  assert.ok(await dialog.isHidden());
}

async function technical(page, address) {
  await page.goto(address + 'reference/images/');
  const img = page.locator('.prose figure img').first();
  await img.evaluate((el) => el.decode());
  assert.ok(await img.evaluate((el) => el.complete && el.naturalWidth > 0));
  assert.equal(await img.getAttribute('src'), new URL('images/publishing.svg', address).pathname);
  await page.goto(address + 'reference/admonitions/');
  assert.ok((await page.locator('.notice').count()) >= 12);
  await page.goto(address + 'reference/code-blocks/');
  await accessible(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.locator('html[data-theme=dark]').waitFor();
  await accessible(page);
  await page.emulateMedia({ colorScheme: 'light' });

  assert.ok((await page.locator('pre code span[style]').count()) > 0);
  const copy = page.locator('.code-copy').first();
  // Capture the browser boundary without overwriting the workstation clipboard.
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText(value) {
          window.copied = value;
        },
      },
      configurable: true,
    }),
  );
  await copy.click();
  await copy.getByText('Copied', { exact: true }).waitFor();
  assert.equal(
    await page.evaluate(() => window.copied),
    await page.locator('pre code').first().textContent(),
  );
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }),
  );
  await copy.click();
  await copy.getByText('Copy failed', { exact: true }).waitFor();
}

async function responsive(page, address) {
  await page.goto(address + 'setup/deployment/');
  for (const [width, height, measure] of [
    [940, 900, 752],
    [390, 844, 350],
    [320, 720, 280],
  ]) {
    await page.setViewportSize({ width, height });
    assert.equal((await page.locator('h1').boundingBox()).width, measure);
    assert.ok(await page.locator('#hermit-tree').isHidden());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const toggle = page.locator('.tree-toggle');
    const appearance = page.locator('.appearance');
    assert.ok(await appearance.isHidden());
    const closed = await toggle.boundingBox();
    assert.ok(closed.x <= 24 && closed.y + closed.height >= height - 12);
    assert.ok(closed.width >= 44 && closed.height >= 44);
    await toggle.click();
    await page.locator('#hermit-drawer[open]').waitFor();
    assert.ok(await page.locator('#hermit-tree').isVisible());
    assert.ok(await appearance.isVisible());
    if (width === 390) {
      await accessible(page);
      const beforeMenu = await appearance.boundingBox();
      await appearance.press('Enter');
      await page.locator('[role=menuitemradio]:focus').waitFor();
      assert.deepEqual(await appearance.boundingBox(), beforeMenu);
      await accessible(page);
      await page.keyboard.press('Escape');
      await page.locator('#hermit-drawer[open] .appearance:focus').waitFor();
      assert.ok(await page.getByRole('menu').isHidden());
      await appearance.click();
      const choice = page.getByRole('menuitemradio', { name: 'Dark' });
      await choice.waitFor();
      assert.ok((await choice.boundingBox()).height >= 44);
      await choice.click();
      await page.locator('html[data-theme=dark]').waitFor();
      await toggle.click();
      await page.locator('.reader .tree-toggle').waitFor();
      assert.ok(await appearance.isHidden());
      assert.deepEqual(await toggle.boundingBox(), closed);
      await toggle.click();
      assert.equal(await appearance.innerText(), 'Dark');
      await appearance.click();
      await page.getByRole('menuitemradio', { name: 'System' }).click();
      await page.locator('html[data-theme=light]').waitFor();
      assert.ok(await page.locator('#hermit-drawer[open]').isVisible());
    }
    await page.keyboard.press('Escape');
    await page.locator('.reader .tree-toggle').waitFor();
    assert.ok(await appearance.isHidden());
    assert.deepEqual(await toggle.boundingBox(), closed);
    if (width < 900) {
      await page.locator('.outline-open').click();
      if (width === 390) await accessible(page);
      await page.locator('#hermit-sheet[open] a[href="#build-the-site"]').click();
      await page.locator('#hermit-sheet').waitFor({ state: 'hidden' });
      assert.equal(await page.locator('#build-the-site:focus').count(), 0);
      await page.locator('.outline-open:focus').waitFor();
      assert.equal(
        await page.locator('#hermit-outline a[aria-current]').getAttribute('href'),
        '#build-the-site',
      );
      const pre = page.locator('.code-block pre').last();
      assert.ok(await pre.evaluate((el) => el.tabIndex === 0 && el.scrollWidth > el.clientWidth));
      await page.goto(address + 'reference/data-tables/');
      const wide = page.locator('.table-scroll').last();
      assert.ok(await wide.evaluate((el) => el.tabIndex === 0 && el.scrollWidth > el.clientWidth));
      await wide.press('ArrowRight');
      await page.waitForFunction((el) => el.scrollLeft > 0, await wide.elementHandle());
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await page.goto(address + 'setup/deployment/');
    }
  }
  await page.setViewportSize({ width: 1440, height: 960 });
}

async function missing(page, address) {
  assert.equal((await page.goto(address + 'missing-page')).status(), 404);
  assert.equal(await page.locator('h1').innerText(), 'Page not found');
  const response = await page.goto(address + 'missing-page/');
  assert.equal(response.status(), 404);
  await page.getByRole('link', { name: 'Back to documentation' }).click();
  await page.waitForURL(address);
}

async function hiddenMatches(page, address) {
  const article = address + 'hidden/';
  for (const [term, target] of [
    ['Penguinsetup', 'tabs-os-linux'],
    ['Sunriserecovery', 'notice-2'],
    ['Standalonecheck', 'notice-3'],
  ]) {
    await page.goto(address);
    await page.locator('.search-trigger').click();
    const input = page.getByRole('combobox');
    await input.fill(term);
    const option = page.getByRole('option');
    const url = article + '#' + target;
    assert.equal(new URL(await option.getAttribute('href'), address).href, url);
    await input.press('Enter');
    await page.waitForURL(url);
    const text = page.locator('article p').filter({ hasText: term });
    await text.waitFor();
    await page.reload();
    await text.waitFor();
    if (term === 'Sunriserecovery') {
      await page.getByRole('tab', { name: 'Mac' }).click();
      await text.waitFor({ state: 'hidden' });
      await page.goBack();
      await text.waitFor();
      await page.goForward();
      await text.waitFor({ state: 'hidden' });
    }
  }
  await page.goto(address + 'notice/#notice-1');
  const plain = page.getByText('Plain notice body');
  await plain.waitFor();
  await page.reload();
  await plain.waitFor();
  await page.goto(address + 'citations/');
  const ref = page.locator('[data-footnote-ref]').nth(1);
  await ref.focus();
  await page.locator('#hermit-tooltip:popover-open').waitFor();
  assert.match(await page.locator('#hermit-tooltip').innerText(), /Crimson/);
  await ref.press('Enter');
  await page.locator('li:target').filter({ hasText: 'Crimson' }).waitFor();
  await page.locator('[data-footnote-backref]').nth(1).press('Enter');
  assert.equal(await ref.evaluate((node) => node.matches(':target')), true);
  await page.goto(article + '#notice-1');
  await page.locator('h2#notice-1:target').waitFor();
  assert.equal(await page.locator('h2#notice-1:focus').count(), 0);
}

async function bookmarks(page, address) {
  const article = address + 'images/intro/';
  await page.goto(address);
  // Let the initial jump finish before the tabs hide their inactive panels.
  const held = Promise.withResolvers();
  await page.route(
    '**/tabs.*.js',
    async (route) => {
      await held.promise;
      await route.continue();
    },
    { times: 1 },
  );
  const current = page.locator('.page-outline a[href="#hidden-heading"][aria-current]');
  try {
    await page.goto(article + '#%68idden-heading');
    await current.waitFor({ state: 'attached' });
  } finally {
    held.resolve();
  }
  await page.locator('.content-tabs[data-ready]').waitFor();
  const heading = page.locator('#hidden-heading');
  assert.ok(await heading.isVisible());
  // Check after the outline has processed the resulting resize and scroll events.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  assert.equal(await current.count(), 1);
  assert.equal(await page.locator('#hidden-heading:focus').count(), 0);
  await page.getByRole('tab', { name: 'One' }).click();
  await page.goBack();
  await heading.waitFor();
  await page.goForward();
  await heading.waitFor({ state: 'hidden' });
  for (const hash of ['#%ZZ', '#%2568idden-heading']) {
    await page.evaluate(
      (value) =>
        new Promise((resolve) => {
          window.addEventListener('hashchange', () => resolve(), { once: true });
          location.hash = value;
        }),
      hash,
    );
    assert.ok(await heading.isHidden());
  }

  await page.goto(address);
  await page.locator('.search-trigger').click();
  await page.getByRole('combobox').fill('Breakfast specials');
  await page.getByRole('option').filter({ hasText: 'Café menu' }).click();
  await page.waitForURL(article + '#caf%C3%A9-menu');
  await page.locator('.content-tabs[data-ready] #café-menu').waitFor();

  await page.goto(address + 'preview/');
  const ids = await page.locator('[id]').evaluateAll((nodes) => nodes.map((n) => n.id));
  assert.equal(ids.length, new Set(ids).size);
  for (const [control, target] of [
    ['.tree-toggle', '.sidebar nav'],
    ['.outline-open', '.page-outline'],
    ['.search-dialog input', '.search-dialog [role=listbox]'],
  ]) {
    assert.equal(
      await page.locator(control).getAttribute('aria-controls'),
      await page.locator(target).getAttribute('id'),
    );
  }
  await page.locator('.skip').press('Enter');
  await page.locator('main:focus').waitFor();
  await page.locator('.page-outline a[href="#hermit-main"]').press('Enter');
  await page.locator('h2#hermit-main:focus').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.tree-toggle').click();
  await page.locator('dialog:modal .sidebar').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.reader .tree-toggle:focus').waitFor();
  await page.locator('.outline-open').click();
  await page.locator('dialog:modal a[href="#hermit-drawer"]').press('Enter');
  await page.locator('h2#hermit-drawer:focus').waitFor();

  const symbol = await page.locator('h2').filter({ hasText: '🚀' }).getAttribute('id');
  assert.ok(symbol);
  assert.equal(
    await page.locator('.page-outline a').filter({ hasText: '🚀' }).getAttribute('href'),
    '#' + symbol,
  );
  await page.locator('.search-trigger').click();
  await page.getByRole('combobox').fill('Launchpad');
  const match = page.getByRole('option').filter({ hasText: '🚀' });
  await match.waitFor();
  const resultIds = await page.locator('[id]').evaluateAll((nodes) => nodes.map((n) => n.id));
  assert.equal(resultIds.length, new Set(resultIds).size);
  await match.click();
  await page.waitForURL(address + 'preview/#' + symbol);
  await page.locator('h2:target').filter({ hasText: '🚀' }).waitFor();
  assert.equal(await page.locator('h2:focus').count(), 0);
}

async function customSite(page, address) {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.locator('html[data-mode=system][data-theme=dark]').waitFor();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  assert.equal(await page.locator('.attribution').count(), 0);
  assert.equal(await page.locator('html').getAttribute('lang'), 'en-GB');
  assert.equal(await page.locator('meta[name=author]').getAttribute('content'), 'Site authors');
  assert.match(
    await page.locator('.prose').evaluate((el) => getComputedStyle(el).fontFamily),
    /Georgia/,
  );
  assert.match(
    await page.locator('code').evaluate((el) => getComputedStyle(el).fontFamily),
    /^ui-monospace/,
  );
  await checkAccent(page, 'A575C8');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.locator('html[data-theme=light]').waitFor();
  await checkAccent(page, '8644B4');
  const imagePath = new URL('images/publishing.svg', address).pathname;
  assert.equal(await page.locator('.identity img').getAttribute('src'), imagePath);
  assert.equal(await page.locator('link[rel=icon]').getAttribute('href'), imagePath);
  assert.ok(await page.locator('.identity img').evaluate((img) => img.naturalWidth > 0));
  await page.route('**/search.json', (route) => route.fulfill({ json: { invalid: true } }), {
    times: 1,
  });
  await page.locator('.search-trigger').click();
  await page.getByRole('status').filter({ hasText: 'Could not load' }).waitFor();
  await page.getByRole('button', { name: 'Retry' }).click();
  await page.getByRole('option').first().waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#hermit-tree a').filter({ hasText: 'Preview' }).click();
  await page.waitForURL(address + 'preview/');
  await page.locator('nav.page-outline a[href="#astro"]').click();
  await page.waitForURL(address + 'preview/#astro');
  assert.deepEqual(await page.locator('.attribution p').allInnerTexts(), [
    'Site authors',
    'Powered by Astro Hermit',
    'Custom terms',
  ]);
  await page.goto(address);
  assert.equal(await page.locator('.prose img').getAttribute('src'), imagePath);
  await page.locator('.prose a').filter({ hasText: 'Examples' }).click();
  await page.waitForURL(address + 'images/intro/?test=1#inline-note');
  await page.locator('.annotation-marker').click();
  await page.locator('.annotation:popover-open').waitFor();
  await page.locator('.annotation-close').click();
  await page.getByRole('tab', { name: 'Two' }).click();
  await page.locator('#hidden-heading').waitFor();
  await page.getByRole('tab', { name: 'One' }).click();
  assert.ok(await page.locator('#hidden-heading').isHidden());
  await page.locator('.search-trigger').click();
  await page.getByRole('combobox').fill('Nested destination');
  await page.getByRole('option').filter({ hasText: 'Hidden heading' }).click();
  await page.waitForURL(address + 'images/intro/#hidden-heading');
  await page.locator('#hidden-heading').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.search-trigger').click();
  await page.getByRole('option').first().waitFor();
  await accessible(page);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.ok(await page.locator('.search-dialog').isHidden());
  await page.setViewportSize({ width: 1440, height: 960 });
  await bookmarks(page, address);
  await hiddenMatches(page, address);
  await page.goto(address);
  await page.setViewportSize({ width: 768, height: 960 });
  const paragraph = page.locator('article .prose p').first();
  const size = () => paragraph.evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
  const normal = await size();
  const enlarged = await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  assert.ok((await size()) >= 2 * normal);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  const trigger = page.locator('.search-trigger:enabled');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('combobox').fill('Penguinsetup');
  await page.getByRole('option').waitFor();
  await page.keyboard.press('Escape');
  assert.ok(await trigger.evaluate((node) => document.activeElement === node));
  await enlarged.evaluate((node) => node.remove());
  await page.setViewportSize({ width: 1440, height: 960 });
}

try {
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1440, height: 960 },
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  console.log('Google Chrome', context.browser()?.version());
  await verifySite(example, async (page, address) => {
    assert.equal(await page.title(), 'Introduction · Astro Hermit');
    await typography(page);
    assert.equal(await page.locator('.nav-group').count(), 4);
    assert.equal(await page.locator('.tree-title').count(), 0);
    assert.deepEqual(
      (await page.locator('.nav-group summary').allTextContents()).map((v) => v.trim()),
      ['Getting started', 'Setup', 'Reference', 'Community'],
    );
    const gettingStarted = page.locator('.nav-group').first().locator('a');
    assert.deepEqual(await gettingStarted.allInnerTexts(), [
      'Introduction',
      'Why Hermit',
      'Quick start',
      'Writing documentation',
    ]);
    assert.equal(
      (await gettingStarted.last().boundingBox()).height,
      (await gettingStarted.first().boundingBox()).height,
    );
    assert.equal(await page.locator('.nav-group').nth(2).locator('a .icon').count(), 15);
    assert.equal(await page.locator('.nav-group a').count(), 29);
    assert.equal(await page.locator('.bar .repository').getAttribute('href'), repository.url);
    assert.ok(
      await page.locator('.bar').evaluate((bar) => {
        const repo = bar.querySelector('.repository');
        const space =
          repo.querySelector('.icon-github').getBoundingClientRect().left -
          bar.querySelector('.search-trigger').getBoundingClientRect().right;
        return (
          getComputedStyle(repo, '::before').borderLeftWidth === '0px' &&
          Math.abs(space - parseFloat(getComputedStyle(bar).columnGap)) < 1
        );
      }),
    );
    await accessible(page);
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('.skip').evaluate((el) => document.activeElement === el));
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'hermit-main');
    await delayedAppearance(page);
    await appearance(page, '145BC6', '8BB9FF');
    await previewAccentsOnPage(page, address, 'blue');
    await search(page, address);
    await delayedSearch(page);
    await page.goto(address + 'setup/deployment/');
    assert.equal(await page.locator('.attribution time').getAttribute('datetime'), '2026-12-29');
    assert.equal(await page.locator('.attribution a').count(), 0);
    assert.equal(await page.locator('.attribution p').first().innerText(), '© 2026 Leon Xia');
    assert.equal(
      await page.locator('.attribution p').nth(1).innerText(),
      'Powered by Astro Hermit',
    );
    await outline(page);
    await navigation(page);
    await wrappedOutline(page, address);
    await technical(page, address);
    await responsive(page, address);
    await outlineWidths(page, address);
    await staticNavigation(address, true);
    await staticNavigation(address, false);
    await missing(page, address);
    await visitArticles(page, address, 1440);
    await contentChecks(page, address, accessible);
  });
  const red = {
    ...example,
    base: '/handbook/',
    repo_url: undefined,
    theme: { ...example.theme, accent: 'crimson' },
  };
  await verifySite(red, async (page, address) => {
    assert.equal(await page.locator('.repository').count(), 0);
    await appearance(page, 'B62538', 'FF9CA6');
    await previewAccentsOnPage(page, address, 'crimson');
    await search(page, address);
    await technical(page, address);
    await missing(page, address);
    await outlineWidths(page, address);
    await staticNavigation(address, false);
    await visitArticles(page, address, 320);
    await contentChecks(page, address, accessible);
  });
  const green = {
    ...example,
    repo_url: 'https://github.com/example/preview',
    base: '/astro-hermit/',
    theme: { ...example.theme, accent: 'evergreen' },
  };
  await verifySite(green, async (page, address) => {
    assert.equal(await page.locator('.bar details, link[rel=alternate]').count(), 0);
    assert.ok(await page.locator('.bar .repository').isVisible());
    for (const selector of ['.bar .repository', '.reader-tree .repository']) {
      const repo = page.locator(selector);
      assert.equal(await repo.getAttribute('href'), green.repo_url);
      assert.deepEqual(
        await repo.locator('.stat').evaluateAll((stats) => stats.map((stat) => stat.title)),
        ['Stars · 0', 'Forks · 5'],
      );
    }
    await appearance(page, '067057', '74DCB9');
    await search(page, address);
    await largeSearch(page, address);
  });
  await verifySite(
    { base: '/', search: false },
    async (page, address) => {
      assert.equal((await page.request.get(address + 'search.json')).status(), 404);
      assert.equal(await page.locator('.appearance').count(), 1);
      assert.ok(
        !(await page.evaluate(() =>
          performance
            .getEntriesByType('resource')
            .some((entry) => /\/search\.[^/]+\.js$/.test(entry.name)),
        )),
      );
      await page.locator('.appearance:enabled').waitFor();
      assert.equal(
        await page
          .locator('.search-trigger,.repository,#hermit-outline,.outline-open,.attribution')
          .count(),
        0,
      );
      assert.equal(await page.locator('h1').innerText(), 'Hello');
      await accessible(page);
    },
    { 'index.md': '---\ntitle: Hello\n---\n\nA short guide.\n' },
  );
  await verifySite(
    {
      base: '/images/',
      site_author: 'Site authors',
      site_url: 'https://docs.example.org',
      theme: {
        logo: '/images/publishing.svg',
        favicon: '/images/publishing.svg',
        accent: '#8644B4',
        font: { text: 'serif', code: 'system' },
      },
      copyright: 'Site authors',
      licence: { label: 'Default terms' },
      last_updated: false,
    },
    customSite,
    {
      'index.md':
        "---\ntitle: Hello\nupdated: '2025-01-01'\ncopyright: null\nlicence: null\n---\n## Welcome\n\n[See the site](/) and read `index.md`.\n\n[Examples](/images/intro/?test=1#inline-note)\n\n![Stages](/images/publishing.svg)",
      'citations.md':
        '---\ntitle: Citations\n---\n## Footnote label\n\n## User content fn red\n\n## User content fnref red\n\nA[^red], B[^red], C[^red-2].\n\n[^red]: Crimson\n\n[^red-2]: Rose',
      'notice.md': '---\ntitle: Plain notice\n---\n\n> [!NOTE]- A note\n> Plain notice body',
      'hidden.md': [
        '---\ntitle: Platform guide\n---',
        '## Notice 1',
        '::::tabs{#os}\n::tab[Mac]\nApplications\n\n::tab[Linux]\nPenguinsetup',
        ':::notice[Recovery]{type=tip collapse=closed}\nSunriserecovery\n:::\n::::',
        '> [!NOTE]- Other steps\n> Standalonecheck',
      ].join('\n\n'),
      'images/intro.md': [
        '---\ntitle: Examples\n---',
        '## Inline note',
        ':note[Read this first]',
        '## Tabs set two',
        ':::tabs{#set}\n::tab[One]\nFirst\n\n::tab[Two]\n### Hidden heading\n\nNested destination\n\n### Café menu\n\nBreakfast specials\n:::',
      ].join('\n\n'),
      'preview.md': [
        '---\ntitle: Preview\nlicence: {label: Custom terms}\n---\n## Astro',
        'Build and preview.',
        '## Hermit drawer',
        '## Hermit drawer 2',
        '## Hermit sidebar',
        '## Hermit tree',
        '## Hermit outline',
        '## Hermit main',
        '## Hermit sheet',
        '## Hermit search results',
        '## Hermit search results 2 0',
        '## 🚀',
        'Launchpad',
      ].join('\n\n'),
    },
  );
  console.log('Reader checks passed');
} finally {
  await context?.close();
  await rm(profile, { recursive: true, force: true });
}
