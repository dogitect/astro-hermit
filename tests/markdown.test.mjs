import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { svgoOptimizer } from 'astro/config';
import { markdown } from '../theme/lib/markdown.mjs';

async function renderer(base) {
  const { processor, ...options } = markdown(base);
  return processor.createRenderer(options);
}

const site = await renderer('/handbook/');

test('Markdown maths resolves the same KaTeX installation as the theme', () => {
  // A previously installed nested copy can still shadow the fixed version in the lockfile.
  const theme = createRequire(import.meta.resolve('@dogitect/astro-hermit'));
  const remark = createRequire(theme.resolve('remark-math'));
  const maths = createRequire(remark.resolve('micromark-extension-math'));
  assert.equal(maths.resolve('katex'), theme.resolve('katex'));
});

test('Astro’s SVG optimiser applies stylesheet selectors only to matching elements', async () => {
  // Ordinary builds load this dependency lazily. Exercise SVGO's selector adapter directly.
  const optimiser = svgoOptimizer({ plugins: ['inlineStyles', 'convertStyleToAttrs'] });
  const result = await optimiser.optimize(
    '<svg xmlns="http://www.w3.org/2000/svg">' +
      '<style>g > .dot{fill:red}circle[data-role="point"]{stroke:blue}</style>' +
      '<g><circle class="dot" data-role="point" r="5"/><circle r="2"/></g></svg>',
    'points.svg',
  );
  const circles = result.match(/<circle\b[^>]*>/g);
  assert.equal(circles?.length, 2);
  assert.match(circles[0], /fill="red"/);
  assert.match(circles[0], /stroke="blue"/);
  assert.doesNotMatch(circles[1], /fill=|stroke=/);
});

test('root and project builds resolve the same Markdown routes and public images', async () => {
  const source = [
    '[Guide](/guide/?tab=setup#start) [Here](#start) [Nearby](../guide/)',
    '[Already prefixed](/handbook/install/) [External](https://example.org/guide/)',
    '![Build stages](/images/stages.svg "An overview of the build")',
  ].join('\n\n');
  const root = await renderer('/');
  const { code: rootHtml } = await root.render(source);
  assert.match(rootHtml, /href="\/guide\/\?tab=setup#start"/);
  assert.match(rootHtml, /src="\/images\/stages.svg"/);

  const { code } = await site.render(source);
  assert.match(code, /href="\/handbook\/guide\/\?tab=setup#start"/);
  assert.match(code, /href="#start"/);
  assert.match(code, /href="\.\.\/guide\/"/);
  assert.match(code, /href="\/handbook\/install\/"/);
  assert.match(code, /href="https:\/\/example\.org\/guide\/"/);
  assert.match(code, /<figure>.*src="\/handbook\/images\/stages.svg".*alt="Build stages"/);
  assert.match(code, /<figcaption>An overview of the build<\/figcaption>/);
});

test('Astro generates the same IDs for outline metadata and repeated formatted headings', async () => {
  const { code, metadata } = await site.render('## Run `astro`\n\n### Run **astro**');
  assert.deepEqual(
    metadata.headings.map(({ depth, slug }) => [depth, slug]),
    [
      [2, 'run-astro'],
      [3, 'run-astro-1'],
    ],
  );
  assert.match(code, /<h2 id="run-astro">/);
  assert.match(code, /<h3 id="run-astro-1">/);
});

test('notices preserve inline Markdown, links and subsequent paragraphs without changing quotes', async () => {
  const { code } = await site.render(
    [
      '> [!NOTE]\n> Use a [guide](/guide/).',
      '> [!TIP] Try `astro`\n> **Build** first.\n>\n> Now preview.',
      '> [!WARNING] Check the path\n> Use the deployment URL.',
      '> [!UNKNOWN] A literal quote',
      '> A regular quote',
    ].join('\n\n'),
  );
  assert.match(code, /<aside[^>]*aria-label="Note"[^>]*>.*?>Note<\/div>/s);
  assert.match(code, /href="\/handbook\/guide\/"/);
  assert.match(code, /Try <code>astro<\/code>.*<strong>Build<\/strong> first.*Now preview\./s);
  assert.match(code, /<aside[^>]*aria-label="Warning"[^>]*>.*Check the path/s);
  assert.match(code, /<blockquote>\s*<p>\[!UNKNOWN\] A literal quote/);
  assert.match(code, /<blockquote>\s*<p>A regular quote/);
});

test('GFM table retains column alignment inside a named keyboard scroll region', async () => {
  const { code } = await site.render('| Command | Count |\n| --- | ---: |\n| build | 2 |');
  const wrapper = code.slice(0, code.indexOf('<table>'));
  assert.match(wrapper, /role="region"/);
  assert.match(wrapper, /tabindex="0"/);
  assert.match(wrapper, /aria-label="Table"/);
  assert.match(code, /<td align="right">2<\/td>/);
});

test('Shiki keeps raw code indentation and newlines separate from the labelled toolbar', async () => {
  const source = 'jobs:\n  build:  \n\n    runs-on: ubuntu-latest';
  const { code } = await site.render('```yaml title="pages.yml"\n' + source + '\n```');
  const pre = code.match(/<pre [^>]+>/)?.[0];
  assert.ok(pre);
  assert.match(pre, /role="region"/);
  assert.match(pre, /aria-label="pages.yml \(YAML\)"/);
  assert.match(pre, /tabindex="0"/);
  assert.ok(code.indexOf('Copy') >= 0 && code.indexOf('Copy') < code.indexOf('<pre'));
  assert.match(code, /github-light github-dark/);
  assert.match(code, /color:#[\da-f]+;--shiki-dark:#[\da-f]+/i);
  assert.ok(
    new Set([...code.matchAll(/color:(#[a-f0-9]{6});--shiki-dark:/gi)].map((m) => m[1])).size >= 2,
  );
  const contents = code.match(/<code>(.*?)<\/code>/s)?.[1];
  assert.equal(contents?.replace(/<[^>]+>/g, ''), source);
});

test('fence title is displayed as text, never inserted as HTML', async () => {
  const { code } = await site.render('```bash title="<img src=x>"\nbun run dev\n```');
  const toolbar = code.slice(0, code.indexOf('<pre'));
  assert.doesNotMatch(toolbar, /<img/);
  assert.match(toolbar, /(?:&#x3C;|&lt;|&#60;)img src=x/);
});

test('site paths take precedence over a matching project prefix', async () => {
  const { processor, ...options } = markdown('/reference/', undefined, {
    docsDir: new URL('../docs/', import.meta.url),
    publicDir: new URL('../public/', import.meta.url),
  });
  const project = await processor.createRenderer(options);
  const { code } = await project.render(
    [
      '[Notes](/reference/annotations/?mode=all#add-an-inline-note)',
      ':button[Notes]{href="/reference/annotations/"}',
      '[Already prefixed](/reference/setup/installation/)',
    ].join('\n\n'),
  );
  assert.ok(code.includes('href="/reference/reference/annotations/?mode=all#add-an-inline-note"'));
  assert.ok(code.includes('href="/reference/reference/annotations/"'));
  assert.ok(code.includes('href="/reference/setup/installation/"'));
});

test('the packaged Markdown entry point matches source rendering and headings', async () => {
  const { markdown: compiled } = await import('../theme/dist/markdown.mjs');
  const { processor, ...options } = compiled('/handbook/');
  const built = await processor.createRenderer(options);
  const article =
    '## Inline note\n\n:note[Check the output]\n\n[Setup](/setup/)\n\n### Run `astro`';
  const expected = await site.render(article);
  const actual = await built.render(article);
  assert.equal(actual.code, expected.code);
  assert.deepEqual(actual.metadata.headings, expected.metadata.headings);
});
