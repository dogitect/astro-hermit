import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, symlinkSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { nameToEmoji } from 'gemoji';
import { fromHtml } from 'hast-util-from-html';
import { visit } from 'unist-util-visit';
import { parse } from 'yaml';
import { markdown } from '../theme/lib/markdown.mjs';
import { parseYaml, readSite } from '../theme/lib/config.mjs';
import { icons } from '../theme/lib/icons.mjs';
import { readExample, csvTable } from '../theme/lib/markdown/files.ts';
import { plain } from '../theme/lib/markdown/tree.ts';

const config = readSite(new URL('../_config.yaml', import.meta.url));
const publicDir = new URL('../public/', import.meta.url);
const { processor, ...settings } = markdown('/book/', undefined, {
  publicDir,
  glossary: config.glossary,
});
const renderer = await processor.createRenderer(settings);
async function render(source, fileURL) {
  const { code, metadata } = await renderer.render(source, { fileURL });
  const nodes = [];
  visit(fromHtml(code, { fragment: true }), 'element', (n) => {
    nodes.push(n);
  });
  const tags = (name) => nodes.filter((n) => n.tagName === name);
  const find = (name) => nodes.filter((n) => n.properties.className?.includes(name));
  return { code, metadata, nodes, tags, find };
}
const fence = (lang, content) => '```' + lang + '\n' + content + '\n```';
async function article(file) {
  const url = new URL('../docs/' + file, import.meta.url);
  const source = readFileSync(url, 'utf8').replace(/^---\n[\s\S]+?\n---\n/, '');
  return render(source, url);
}
const page = (slug) => article('reference/' + slug + '.md');

test('the first Markdown example highlights its YAML frontmatter on a cold build', async () => {
  const { tags } = await render(fence('markdown', '---\ntitle: Review a guide\n---\n\n## Check'));
  const token = (text) => tags('span').find((span) => plain(span) === text)?.properties.style;
  assert.ok(token('title') && token('Review a guide'));
  assert.notEqual(token('title'), token('Review a guide'));
});

test('the writing guide and every Reference article pair copyable Markdown with real content', async () => {
  const files = config.nav[2].items;
  assert.deepEqual(
    files.map((s) => s.slice(10, -3)),
    [
      'admonitions',
      'annotations',
      'buttons',
      'code-blocks',
      'content-tabs',
      'data-tables',
      'diagrams',
      'footnotes',
      'formatting',
      'grids',
      'icons-emojis',
      'images',
      'lists',
      'math',
      'tooltips',
    ],
  );
  const writing = 'getting-started/writing-documentation.md';
  for (const file of [writing, ...files]) {
    const src = readFileSync('docs/' + file, 'utf8');
    const samples = [...src.matchAll(/^(`{3,})markdown title="[^"]+"\n([\s\S]*?)^\1$/gm)];
    assert.ok(samples.length, file);
    const rendered = await article(file);
    const printed = new Set(rendered.tags('pre').map(plain));
    for (const [match, , sample] of samples) {
      assert.ok(
        printed.has(sample.trimEnd()),
        'Source changed in the rendered code block in ' + file + ': ' + sample.slice(0, 54),
      );
      if (match.includes('title="docs/')) continue;
      assert.ok(
        src
          .slice(src.indexOf(match) + match.length)
          .trimStart()
          .startsWith(sample.trim()),
        'Live example matches the printed Markdown in ' + file + ': ' + sample.slice(0, 48),
      );
    }
    const front = parse(src.split('---')[1]);
    if (file === writing) assert.equal(front.title, 'Writing documentation');
    else assert.ok(icons.includes(front.icon));
  }
});

test('callouts support twelve meanings, author labels, details and nesting', async () => {
  const { find, tags } = await page('admonitions');
  for (const type of [
    'note',
    'abstract',
    'info',
    'tip',
    'success',
    'question',
    'warning',
    'failure',
    'danger',
    'bug',
    'example',
    'quote',
  ])
    assert.ok(find('notice-' + type).length, type);
  assert.equal(find('notice-classic').length, 1);
  assert.ok(find('notice-custom').some((n) => plain(n).includes('Review checkpoint')));
  assert.ok(find('notice-note').some((n) => !n.children.some((c) => plain(c).includes('Note'))));
  assert.equal(tags('details').filter((n) => n.properties.open).length, 2);
  assert.equal(tags('details').filter((n) => !n.properties.open).length, 1);
  assert.ok(find('float-end').length);
  const { code } = await render(
    ':::notice[Left]{align=start icon=bad}\n> [!NOTE] Child\n> **Nested**\n:::',
  );
  assert.match(code, /float-start[\s\S]+notice-note[\s\S]+<strong>Nested/);
});

test('inline, block and nested annotations have unique targets and visible fallbacks', async () => {
  const { find, nodes } = await page('annotations');
  const ids = nodes.flatMap((n) => n.properties.id ?? []);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(find('annotation').length >= 7);
  for (const n of find('annotation-marker')) assert.ok(ids.includes(n.properties.popoverTarget));
  const { code } = await render(
    ':ref[missing]\n\n:::annotation{#n}\nFirst :note[Inner]\n:::\n\n:::annotation{#n}\nSecond\n:::',
  );
  assert.match(code, /\(missing\)/);
  assert.match(code, /unique note ID/);
  assert.match(code, /Inner/);
  const section = await render(
    ':ref[help]\n\n:::annotation{#help}\n## Detail\n\nThe original note.\n:::',
  );
  assert.equal(section.tags('h2').length, 0);
  assert.ok(section.nodes.some((n) => n.properties.role === 'heading' && plain(n) === 'Detail'));
  assert.ok(!section.metadata.headings.some((h) => h.text === 'Detail'));
});

test('button links use the base and allow only safe destinations', async () => {
  const { find } = await render(
    ':button[Open]{href="/page/" primary icon=check} :button[No]{href="javascript:foo"} :button[Later]{disabled href="/"}',
  );
  assert.equal(find('primary')[0].properties.href, '/book/page/');
  assert.equal(find('icon-check').length, 1);
  const disabled = find('article-button').slice(1);
  assert.equal(disabled.length, 2);
  for (const n of disabled) {
    assert.equal(n.tagName, 'span');
    assert.equal(n.properties.href, undefined);
  }
});

test('fences preserve whitespace, mark tokens and ranges, and keep annotations opt-in', async () => {
  const source = 'const x = 2; // (1)!\nconst y = x;\n\nreturn x + y;';
  const { tags, find } = await render(
    fence('js linenums="9" hl_lines="1 3-4" mark="x" select annotate', source) +
      '\n\n:::annotation{#1}\nInput\n:::',
  );
  assert.equal(find('line-number').length, 4);
  assert.equal(find('line')[0].properties.id, 'code-1-L9');
  assert.deepEqual(
    find('line').map((n) => Object.hasOwn(n.properties, 'dataHighlight')),
    [true, false, true, true],
  );
  assert.equal(tags('mark').length, 3);
  assert.equal(find('code-select').length, 1);
  assert.equal(find('annotation-marker').length, 1);
  assert.equal(plain(tags('code')[0]), source.replace('// (1)!', ''));
  const raw = await render(fence('text no-copy select no-select linenums="-4"', source));
  assert.equal(raw.find('code-copy').length, 0);
  assert.equal(raw.find('code-select').length, 0);
  assert.equal(plain(raw.tags('code')[0]), source);
  assert.equal(raw.find('line')[0].properties.id, 'code-1-L1');
  const inline = await render('`#!js true` and `#!not-a-language true`');
  assert.equal(inline.find('inline-highlight').length, 1);
  assert.equal(plain(inline.tags('code')[1]), '#!not-a-language true');
  const file = await render(fence('js file="/examples/slug.js"', ''));
  assert.equal(
    plain(file.tags('pre')[0]),
    readFileSync('public/examples/slug.js', 'utf8').trimEnd(),
  );
  const missing = await render(fence('js file="/examples/not-here.js"', ''));
  assert.match(plain(missing.tags('pre')[0]), /Example unavailable/);
});

test('file includes have size, type, traversal and symlink boundaries', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'hermit-files-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const folder = join(root, 'examples');
  mkdirSync(folder);
  writeFileSync(join(root, 'secret.txt'), 'private');
  symlinkSync(join(root, 'secret.txt'), join(folder, 'linked.txt'));
  writeFileSync(join(folder, 'large.txt'), 'a'.repeat(65537));
  writeFileSync(join(folder, 'limit.txt'), 'a'.repeat(65536));
  for (const name of [
    '../secret.txt',
    '/examples/../secret.txt',
    '/examples/linked.txt',
    '/examples/test.bin',
    '/examples/large.txt',
    'https://example.org/ex.txt',
    '/examples/%2e%2e/secret.txt',
  ]) {
    assert.throws(() => readExample(pathToFileURL(root), name), undefined, name);
  }
  assert.equal(readExample(pathToFileURL(root), '/examples/limit.txt').length, 65536);
});

test('content tab panels render without scripting, survive duplicate labels and nested sets', async () => {
  const { find } = await page('content-tabs');
  assert.equal(find('content-tabs').length, 4);
  assert.equal(find('tab-panel').length, 8);
  assert.equal(find('content-tabs').filter((n) => n.properties.dataSync === 'language').length, 2);
  assert.ok(find('tab-panel').every((n) => !n.properties.hidden));
  const dup = await render(
    ':::tabs{#set}\n::tab[One]\nA\n\n::tab[One]\nB\n:::\n\n:::tabs\nUnlabelled content\n:::',
  );
  assert.deepEqual(
    dup.find('tab-panel').map((n) => n.properties.id),
    ['tabs-set-one', 'tabs-set-one-2'],
  );
  assert.match(dup.code, /Unlabelled content/);
  const edge = await render(':::tabs{#set}\n::tab[One]\nA\n\n::tab[One-label]\nB\n:::');
  const ids = edge.nodes.flatMap((n) => n.properties.id ?? []);
  assert.equal(new Set(ids).size, ids.length);
});

test('tables retain alignment, captions and CSV data and reject absent or malformed files', async () => {
  const { tags, find } = await page('data-tables');
  assert.equal(find('table-scroll').length, 4);
  assert.equal(tags('table').filter((t) => Object.hasOwn(t.properties, 'dataSort')).length, 2);
  assert.equal(tags('caption').length, 2);
  assert.ok(tags('td').some((n) => plain(n) === 'Roles | permissions'));
  assert.ok(tags('td').some((n) => n.properties.align === 'right'));
  assert.ok(tags('td').some((n) => plain(n) === 'Configuration'));
  const bad = await render('::table{src="/examples/missing.csv"}');
  assert.equal(bad.find('content-error').length, 1);
});

test('public CSV includes honour row and column limits and keep file contents as text', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'hermit-csv-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'examples'));
  const table = (body, name = 'notes.csv') => {
    writeFileSync(join(root, 'examples', name), body);
    return csvTable(pathToFileURL(root), '/examples/' + name);
  };
  const valid = table('ID,Name\n1,"<img>, icon"\n');
  assert.equal(valid.tagName, 'table');
  assert.ok(plain(valid).includes('<img>, icon'));
  assert.equal(table('ID,Name\n1').tagName, 'p');
  assert.equal(table('ID\n"missing').tagName, 'p');
  assert.equal(table('ID\n1', 'notes.js').tagName, 'p');
  for (const limit of [30, 31])
    assert.equal(table(Array(limit).fill('title').join(',')).tagName, limit === 30 ? 'table' : 'p');
  for (const limit of [500, 501])
    assert.equal(table('Key\n' + 'a\n'.repeat(limit)).tagName, limit === 500 ? 'table' : 'p');
});

test('Mermaid renders ten examples as isolated static images plus readable failure source', async () => {
  const { tags, find } = await page('diagrams');
  assert.equal(find('diagram').length, 10);
  assert.equal(find('diagram-fallback').length, 1);
  assert.equal(find('only-light').length, 10);
  assert.equal(find('only-dark').length, 10);
  assert.equal(tags('details').length, 10);
  for (const img of tags('img')) {
    assert.match(img.properties.src, /^data:image\/svg\+xml;base64,/);
    const svg = Buffer.from(img.properties.src.split(',')[1], 'base64').toString();
    assert.match(svg, /<svg\b/);
    assert.doesNotMatch(svg, /<(?:a|image|script|foreignObject)\b| onload=|javascript:/i);
    assert.ok(img.properties.alt);
  }
  for (const body of [
    'flowchart TD\n A-->B\nclick B callback',
    'flowchart LR\n A-->B\nclick A "https://example.org/"',
    '%%{init: {}}%%\nflowchart TD\nA-->B',
    'flowchart LR\nA[<script>evil</script>]',
    'flowchart LR\nA[unfinished',
  ]) {
    const bad = await render(fence('mermaid', body));
    assert.equal(bad.find('diagram-fallback').length, 1);
    assert.equal(bad.tags('img').length, 0);
    assert.equal(plain(bad.tags('pre')[0]), body);
  }
});

test('repeated footnotes return to unique references and missing notes stay readable', async () => {
  const { nodes, find } = await page('footnotes');
  const refs = nodes.filter((n) => n.properties.dataFootnoteRef !== undefined);
  const back = nodes.filter((n) => n.properties.dataFootnoteBackref !== undefined);
  assert.equal(refs.length, 4);
  assert.equal(back.length, 4);
  assert.deepEqual(
    back.map((n) => n.properties.href),
    refs.map((n) => '#' + n.properties.id),
  );
  assert.ok(plain(find('footnotes')[0]).includes('observed result'));
  assert.match((await render('See [^missing].')).code, /\[\^missing\]/);
});

test('review edits and formatting respect code spans and separate GFM deletion from subscripts', async () => {
  const { code } = await render(
    '{~~blue~>green~~} {--old--} {++new++} ^^yes^^ ==flag== {>>why<<} H~2~O m^2^ ~~gone~~ ++ctrl+k++ `H~2~O ==literal==`',
  );
  for (const part of [
    '<del>blue</del><ins>green</ins>',
    '<del>old</del>',
    '<ins>new</ins>',
    '<ins>yes</ins>',
    '<mark>flag</mark>',
    '<small>why</small>',
    'H<sub>2</sub>O',
    'm<sup>2</sup>',
    '<del>gone</del>',
    '<kbd>Ctrl</kbd> + <kbd>K</kbd>',
    '<code>H~2~O ==literal==</code>',
  ])
    assert.ok(code.includes(part), part);
  assert.match((await render('==open')).code, /==open/);
});

test('card lists, titled cards and generic grids retain their nested Markdown', async () => {
  const { find } = await page('grids');
  assert.equal(find('content-cards').length, 2);
  assert.equal(find('content-card').length, 2);
  assert.equal(find('card-title').length, 2);
  assert.equal(find('content-grid').length, 1);
  assert.ok(plain(find('content-grid')[0]).includes('bun run preview'));
  const fallback = await render(':::grid\nA lone cell.\n:::');
  assert.match(fallback.code, /A lone cell/);
});

test('only single-destination list cards extend a link across their surface', async () => {
  const { tags } = await render(
    ':::cards\n\n- [Start](/start/)\n- [One](/one/) or [Two](/two/)\n' +
      '- [Help](/help/) :note[Details]\n- :button[Next]{href="/next/"}\n\n:::',
  );
  assert.equal(tags('a').length, 5);
  assert.deepEqual(
    tags('a')
      .filter((n) => n.properties.dataCardLink !== undefined)
      .map(plain),
    ['Start'],
  );
});

test('published icon list maps to local masks, emoji use Unicode and unknown icons remain text', async () => {
  const css = readFileSync('theme/styles/icons.css', 'utf8');
  for (const name of icons) {
    assert.ok(css.includes('.icon-' + name + ' {'));
    const src = readFileSync('theme/icons/' + name + '.svg', 'utf8');
    assert.doesNotMatch(src, /<script|\sonload=|href=/i);
  }
  const dictionary = Object.entries(nameToEmoji);
  const rendered = await render(dictionary.map(([key]) => ':' + key + ':').join(' '));
  assert.equal(plain(rendered.tags('p')[0]), dictionary.map(([, value]) => value).join(' '));
  const { code } = await render(
    ':icon[star]{title="Saved" tone=accent pulse} :smile: :icon[unknown] `:smile:`',
  );
  assert.match(code, /tone-accent pulse/);
  assert.match(code, /aria-label="Saved"/);
  assert.match(code, /😄 unknown <code>:smile:<\/code>/);
});

test('local and linked figures retain dimensions, mode, caption, and lazy loading', async () => {
  const { tags, find } = await page('images');
  assert.equal(tags('img').length, 7);
  assert.equal(find('zoomable').length, 1);
  assert.equal(find('float-right').length, 1);
  assert.equal(find('only-light').length, 2);
  assert.ok(
    tags('a').some((n) => n.properties.href === '/book/setup/deployment/#configure-the-base-path'),
  );
  const extras = await render(
    '![Figure](/images/a.svg "A label"){width=140 align=left}\n\n![Other](/test.png){width=-1}',
  );
  assert.equal(extras.tags('img')[0].properties.width, 140);
  assert.equal(extras.tags('img')[0].properties.loading, 'lazy');
  assert.equal(extras.tags('img')[1].properties.width, undefined);
  assert.equal(extras.find('float-left').length, 1);
  assert.equal(plain(extras.tags('figcaption')[0]), 'A label');
});

test('lists preserve start values, nesting, labelled task states and multiple definitions', async () => {
  const { tags } = await page('lists');
  assert.equal(tags('ol')[0].properties.start, 3);
  assert.equal(tags('dt').length, 2);
  assert.equal(tags('dd').length, 3);
  const boxes = tags('input');
  assert.equal(boxes.length, 4);
  assert.equal(boxes.filter((n) => n.properties.checked).length, 2);
  assert.ok(boxes.every((n) => n.properties.disabled && n.properties.ariaLabel));
  const invalid = await render('- [y] No status');
  assert.equal(invalid.tags('input').length, 0);
  assert.match(invalid.code, /\[y\]/);
});

test('math is semantic, preserves the original TeX and rejects unsafe commands', async () => {
  const { tags, find } = await page('math');
  assert.ok(tags('math').length >= 5);
  assert.equal(find('math-block').length, 2);
  assert.equal(tags('annotation').length, tags('math').length);
  assert.equal(find('content-error').length, 1);
  for (const source of [
    '$\\href{https://example.org}{a}$',
    '$\\includegraphics{outside}$',
    '$\\frac{1}{$',
  ]) {
    const invalid = await render(source);
    assert.equal(invalid.find('content-error').length, 1);
    assert.equal(invalid.tags('a').length + invalid.tags('img').length, 0);
  }
});

test('glossary uses whole words and page overrides outside links and code', async () => {
  const { tags } = await render(
    'DNS DNSSEC dns `DNS` [DNS](/dns/ "A hint") TOC\n\n*[DNS]: Display name service',
  );
  assert.deepEqual(
    tags('abbr').map((n) => n.properties.title),
    ['Display name service', 'Table of contents'],
  );
  assert.equal(tags('a')[0].properties.title, 'A hint');
  const { find } = await page('tooltips');
  assert.ok(find('hint').length >= 6);
  assert.throws(() => parseYaml('glossary:\n  "": empty'));
});

test('untrusted Markdown cannot inject HTML, remote images, event attributes or active links', async () => {
  const source = [
    '<script>bad()</script>',
    '<svg onload="bad()"><a href="javascript:bad()">link</a></svg>',
    '<iframe src="//outside.example"></iframe>',
    '![offsite](https://outside.example/a.png)',
    '![protocol](//example.org/test.png)',
    '![secret](../../other.png)',
    '![encoded](/%2e%2e/image.png)',
    '[bad](javascript:alert%281%29)',
    '[bad](data:text/html,hi)',
    '[bad][unsafe]\n\n[unsafe]: javascript:bad',
    ':icon[star]{onclick="alert(1)" style="color:red"}',
    ':::notice[Check]{style="background:url(https://outside.example)"}\nBody\n:::',
    ':unknown[Keep this text]{onclick="no"}',
    fence('html', '<script>literal()</script>'),
  ].join('\n\n');
  const { tags, nodes, code } = await render(source);
  for (const tag of ['img', 'svg', 'script', 'iframe', 'a', 'style'])
    assert.equal(tags(tag).length, 0, tag);
  for (const n of nodes) assert.ok(Object.keys(n.properties).every((name) => !/^on/i.test(name)));
  assert.match(code, /Keep this text/);
  assert.equal(plain(tags('pre')[0]), '<script>literal()</script>');
});

test('headings keep their slugs when notes, tab panels and labels share them', async () => {
  const { metadata, nodes, find } = await render(
    [
      '## Inline *note*',
      ':note[First] :note[Second]',
      '## Inline note',
      '## Annotation 1',
      ':ref[1]',
      ':::annotation{#1}\nExample\n:::',
      '## Tabs set',
      '## Tabs set one',
      '## Tabs set one label',
      ':::tabs{#set}\n::tab[One]\nA\n:::',
    ].join('\n\n'),
  );
  const ids = nodes.map((n) => n.properties.id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(
    metadata.headings.map((h) => h.slug),
    [
      'inline-note',
      'inline-note-1',
      'annotation-1',
      'tabs-set',
      'tabs-set-one',
      'tabs-set-one-label',
    ],
  );
  const notes = find('annotation').map((n) => n.properties.id);
  for (const { properties: p } of find('annotation-marker')) {
    assert.ok(notes.includes(p.popoverTarget));
    assert.deepEqual(p.ariaControls, [p.popoverTarget]);
  }
  assert.deepEqual(
    find('annotation-close').map((n) => n.properties.popoverTarget),
    notes,
  );
  assert.equal(
    find('tab-strip')[0].children[0].properties.href,
    '#' + find('tab-panel')[0].properties.id,
  );
});

test('symbol headings use stable bookmarks without taking existing slugs', async () => {
  for (const title of ['🚀', '!!!']) {
    const source = ['## ' + title, '## Section', '## Section 2', '### ' + title].join('\n\n');
    const { metadata, nodes } = await render(source);
    const ids = nodes
      .filter((node) => /^h[23]$/.test(node.tagName))
      .map((node) => node.properties.id);
    assert.ok(ids.every(Boolean));
    assert.equal(new Set(ids).size, 4);
    assert.deepEqual(ids.slice(1, 3), ['section', 'section-2']);
    assert.deepEqual(
      metadata.headings.map((heading) => heading.slug),
      ids,
    );
    assert.deepEqual((await render(source)).metadata.headings, metadata.headings);
  }
});

test('footnotes preserve headings, distinct citations and their return destinations', async () => {
  const { nodes, tags, metadata } = await render(
    '## Footnote label\n\n## User content fn red\n\n## User content fnref red\n\n## Footnote label 2\n\nOne[^red] two[^red] three[^red-2].\n\n[^red]: Crimson\n\n[^red-2]: Rose',
  );
  const ids = nodes.map((n) => n.properties.id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length);
  const headings = tags('h2').map((n) => n.properties.id);
  assert.deepEqual(headings.slice(0, 4), [
    'footnote-label',
    'user-content-fn-red',
    'user-content-fnref-red',
    'footnote-label-2',
  ]);
  assert.deepEqual(
    metadata.headings.map((h) => h.slug),
    headings,
  );
  const refs = nodes.filter((n) => n.properties.dataFootnoteRef !== undefined);
  const back = nodes.filter((n) => n.properties.dataFootnoteBackref !== undefined);
  assert.deepEqual(
    back.map((n) => n.properties.href),
    refs.map((n) => '#' + n.properties.id),
  );
  for (const [i, n] of refs.entries()) {
    assert.deepEqual(n.properties.ariaDescribedBy, [headings.at(-1)]);
    assert.equal(n.properties.href, '#' + tags('li')[i === 2 ? 1 : 0].properties.id);
  }
});
