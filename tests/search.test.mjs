import assert from 'node:assert/strict';
import test from 'node:test';
import { loadIndex, search, suggestSpelling } from '../theme/lib/search.ts';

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

const index = [overview, guide, section];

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
  assert.deepEqual(search([entry], 'INSTALL\u00a0BUN'), [entry]);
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
  assert.deepEqual(await read(index), index);
  for (const url of ['javascript:alert(1)', '//example.org', '/\\example.org', '/\n/example.org']) {
    await assert.rejects(read([{ ...guide, url }]), /Invalid search index/);
  }
  await assert.rejects(read([{ ...guide, text: null }]), /Invalid search index/);
  await assert.rejects(read({ error: 'Not found' }), /Invalid search index/);
});
