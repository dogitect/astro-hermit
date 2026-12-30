import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import hermit from '../theme/config.mjs';

test('link checking is optional and checks local HTML fragments, redirects and assets offline', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'hermit-links-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = pathToFileURL(root + '/');
  mkdirSync(join(root, 'guide'));
  writeFileSync(
    join(root, 'guide/index.html'),
    '<article id="setup"><div class="code-block"><button class="code-select"></button><span id="code-1-L9"></span><span id="code-1-L10"></span></div><a href="../#intro">Start</a></article>',
  );
  writeFileSync(join(root, 'sample.txt'), 'example');
  mkdirSync(join(root, 'old'));
  writeFileSync(join(root, 'old/index.html'), '<a href="/book/guide/">Moved</a>');
  const home = (links) =>
    writeFileSync(
      join(root, 'index.html'),
      '<article id="intro">' +
        links.map((h) => '<a href="' + h + '">Link</a>').join('') +
        '</article>',
    );
  const check = async (check_links) => {
    const integration = hermit({
      base: '/book/',
      site_url: 'https://example.org',
      redirects: { '/old/': '/guide/' },
      check_links,
    });
    await integration.hooks['astro:build:done']?.({ dir });
  };
  home([
    '/book/hidden/',
    'guide/#missing',
    '/book/old/#gone',
    'https://example.org/book/gone/',
    'bad%ZZ',
    'missing.png',
  ]);
  await check(undefined);
  await check(false);
  await assert.rejects(check(true), (e) => {
    for (const link of [
      'hidden/',
      'guide/#missing',
      'old/#gone',
      'book/gone/',
      'bad%ZZ',
      'missing.png',
    ])
      assert.ok(e.message.includes(link), e.message);
    assert.match(e.message, /\/book\/ /);
    return true;
  });
  home([
    '#intro',
    'guide/?view=1#%73etup',
    'old/#setup',
    'old/index.html#setup',
    'guide/#code-1-L9-L10',
    'sample.txt',
    'https://other.example/unknown/',
    'mailto:docs@example.org',
    '//cdn.example.org/',
  ]);
  await check(true);
  home(['old/index.html#gone']);
  await assert.rejects(check(true), /old\/index\.html#gone/);
  home(['guide/#code-1-L9-L11', 'guide/#code-1-L10-L9']);
  await assert.rejects(check(true), /L9-L11[\s\S]*L10-L9/);
});
