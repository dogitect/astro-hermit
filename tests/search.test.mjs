import assert from 'node:assert/strict';
import test from 'node:test';
import { searchIndex } from '../theme/lib/indexer.ts';
import { loadIndex, prepareIndex, search, suggestSpelling } from '../theme/lib/search.ts';

const guide = {
  title: 'Deploy to GitHub Pages',
  group: 'Setup',
  url: '/handbook/setup/deploy/',
  text: 'Host your site on a project path.',
};

const section = {
  ...guide,
  section: 'Custom domains',
  text: 'Set the CNAME record in DNS.',
  url: guide.url + '#custom-domains',
};

const overview = {
  title: 'Quick start',
  group: 'Getting started',
  url: '/handbook/',
  text: 'Install the theme. Deploy to GitHub Pages when you are ready.',
};

const rows = [overview, guide, section];
const index = prepareIndex(rows);

test('suggestions retain page order and skip section duplicates', () => {
  assert.deepEqual(search(index, '   '), [overview, guide]);
});

test('title matches rank above body mentions without listing every section', () => {
  assert.deepEqual(search(index, 'GitHub   PAGES'), [guide, overview]);
  assert.deepEqual(search(index, 'Setup'), [guide]);
});

test('mixed heading and body terms resolve directly to the base-aware anchor', () => {
  assert.deepEqual(search(index, 'domains dns'), [section]);
  assert.deepEqual(search(index, 'Github cname'), [section]);
  assert.deepEqual(search(index, 'CNAME missing'), []);
});

test('queries match normalised literal text and never evaluate query syntax', () => {
  const entry = { ...guide, title: 'Install the theme', text: 'Run bun install' };
  assert.deepEqual(search(prepareIndex([entry]), 'INSTALL\u00a0BUN'), [entry]);
  assert.deepEqual(search(index, '[.*'), []);
});

test('spelling suggestions use real words in the same page title or heading', () => {
  assert.equal(suggestSpelling(index, 'githbu pgaes'), 'GitHub Pages');
  assert.equal(suggestSpelling(index, 'custom domans'), 'Custom domains');
  assert.equal(suggestSpelling(index, 'unknown topic'), undefined);
});

test('search rejects malformed data and URLs that could leave the site', async () => {
  function read(value) {
    const json = encodeURIComponent(JSON.stringify(value));
    return loadIndex('data:application/json,' + json, new AbortController().signal);
  }
  assert.deepEqual(await read(rows), rows);
  for (const url of ['javascript:alert(1)', '//example.org', '/\\example.org', '/\n/example.org']) {
    await assert.rejects(read([{ ...guide, url }]), /Invalid search index/);
  }
  await assert.rejects(read([{ ...guide, text: null }]), /Invalid search index/);
  await assert.rejects(read({ error: 'Not found' }), /Invalid search index/);
});

test('search keeps full sections, nested destinations and note text at each marker', () => {
  const html = `<h2 id="intro">Intro</h2>
    <p>${'a'.repeat(4100)} finalword <button class="annotation-marker" popovertarget="n"></button></p>
    <details><summary>More</summary><h3 id="nested">Nested</h3><p>Inside</p></details>
    <p>Outside</p><h2 id="next">Next</h2>
    <div class="code-toolbar"><span class="code-title">sample.ts</span><button>Copy</button></div>
    <p><button class="annotation-marker" popovertarget="shared"></button></p>
    <div class="annotation" popover id="n">Keep the same URL
      <button class="annotation-marker" popovertarget="shared"></button></div>
    <div class="annotation" popover id="shared">Shared text
      <button class="annotation-marker" popovertarget="shared"></button></div>`;
  const entry = { data: { title: guide.title }, rendered: { html } };
  const rows = searchIndex([{ label: guide.group, pages: [{ entry, url: guide.url }] }]);
  const prepared = prepareIndex(rows);
  const links = (term) => search(prepared, term).map((match) => match.url);
  assert.deepEqual(links('Keep the same URL'), [guide.url + '#intro']);
  assert.deepEqual(links('finalword'), [guide.url + '#intro']);
  assert.deepEqual(links('Inside'), [guide.url + '#nested']);
  assert.deepEqual(links('Outside'), [guide.url + '#intro']);
  assert.deepEqual(links('sample.ts'), [guide.url + '#next']);
  assert.deepEqual(links('Copy'), []);
  assert.deepEqual(links('Shared text'), [guide.url + '#intro', guide.url + '#next']);
});

test('a prepared index reuses normalised fields and keeps the complete result order', () => {
  let reads = 0;
  const entries = Array.from({ length: 2500 }, (_, i) => ({
    ...guide,
    url: '/guide/' + i + '/',
    get text() {
      reads++;
      return 'Ｆｉｅｌｄ notes';
    },
  }));
  const prepared = prepareIndex(entries);
  const before = reads;
  const matches = search(prepared, 'field');
  assert.equal(matches.length, entries.length);
  assert.equal(matches.at(-1), entries.at(-1));
  assert.equal(search(prepared, 'field notes')[0], entries[0]);
  assert.equal(search(prepared, 'unknown').length, 0);
  assert.equal(reads, before);
});

test('search sends unheaded matches to the innermost tab or notice and restores the parent section', () => {
  const html = `<h2 id="install">Installation</h2>
    <div class="content-tabs"><div class="tab-strip"><a>Mac</a><a>Linux</a></div>
      <div class="tab-panel" id="tabs-os-mac"><p class="tab-caption">Mac</p>Applications</div>
      <div class="tab-panel" id="tabs-os-linux"><p class="tab-caption">Linux</p>
        <p>Penguinsetup</p>
        <details class="notice"><summary>Recovery</summary><div id="notice-1">
          <p>Sunrise</p><h3 id="nested">Nested</h3><p>Override</p>
        </div></details>
        <p>Restart</p>
      </div>
    </div><p>Finish</p>`;
  const entry = { data: { title: guide.title }, rendered: { html } };
  const index = prepareIndex(
    searchIndex([{ label: guide.group, pages: [{ entry, url: guide.url }] }]),
  );
  for (const [query, target] of [
    ['Penguinsetup', 'tabs-os-linux'],
    ['Linux', 'tabs-os-linux'],
    ['Sunrise', 'notice-1'],
    ['Installation Linux Sunrise', 'notice-1'],
    ['Override', 'nested'],
    ['Restart', 'tabs-os-linux'],
    ['Finish', 'install'],
  ]) {
    assert.deepEqual(
      search(index, query).map((row) => row.url),
      [guide.url + '#' + target],
    );
  }
  assert.deepEqual(
    search(index, '').map((row) => row.url),
    [guide.url],
  );
});
