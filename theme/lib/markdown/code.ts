import type { Element, ElementContent } from 'hast';
import { attributes, el, elements, has, icon, plain, text } from './tree.ts';
import { diagram, equation } from './visuals.ts';

export const themes = { light: 'github-light', dark: 'github-dark' } as const;
export type Marker = (key: string, symbol?: string) => Element | undefined;

export async function inlineCode(code: Element) {
  if (has(code, 'math-inline')) return equation(plain(code), false);
  const match = /^#!([\w+-]+)\s+(.+)$/.exec(plain(code));
  if (!match) return code;
  const { codeToHast, bundledLanguages } = await import('shiki');
  const [, lang, source] = match;
  if (!Object.hasOwn(bundledLanguages, lang)) return code;
  const pre = (await codeToHast(source, { lang, themes })).children[0];
  if (pre?.type === 'element') {
    const line = elements(elements(pre)[0])[0];
    if (line)
      return el('code', { className: ['inline-highlight'], dataLanguage: lang }, line.children);
  }
  return code;
}

function highlight(spec: string | undefined, number: number) {
  return spec?.split(/[\s,]+/).some((part) => {
    const span = /^(\d+)(?:-(\d+))?$/.exec(part);
    return span && number >= Number(span[1]) && number <= Number(span[2] ?? span[1]);
  });
}

// Shiki can split a marker between several tokens. Work in source offsets so
// that highlighting never changes the code or puts line numbers on the clipboard.
function decorateLine(line: Element, mark: string | undefined, annotate?: Marker) {
  if (!mark && !annotate) return;
  const source = plain(line);
  const changes: { start: number; end: number; item: Element }[] = [];
  if (annotate) {
    for (const match of source.matchAll(
      /(?:(?:\/\/|#|--|\/\*)[ \t]*)?\(([\w-]+)\)(!?)(?:[ \t]*\*\/)?/g,
    )) {
      const button = annotate(match[1]);
      if (!button) continue;
      const start = match.index + (match[2] ? 0 : match[0].indexOf('('));
      const end = match[2] ? match.index + match[0].length : start + match[1].length + 2;
      changes.push({ start, end, item: button });
    }
  }
  if (mark) {
    for (let i = source.indexOf(mark); i !== -1; i = source.indexOf(mark, i + mark.length)) {
      if (changes.some((c) => i < c.end && i + mark.length > c.start)) continue;
      changes.push({ start: i, end: i + mark.length, item: el('mark', {}, [mark]) });
    }
    changes.sort((a, b) => a.start - b.start);
  }
  if (!changes.length) return;
  let offset = 0;
  function walk(parent: Element) {
    const children: ElementContent[] = [];
    for (const node of parent.children) {
      if (node.type !== 'text') {
        if (node.type === 'element') walk(node);
        children.push(node);
        continue;
      }
      const end = offset + node.value.length;
      let cursor = offset;
      for (const edit of changes) {
        if (edit.start >= end) break;
        if (edit.end <= offset) continue;
        if (edit.start > cursor)
          children.push(text(node.value.slice(cursor - offset, edit.start - offset)));
        if (edit.start >= offset) children.push(edit.item);
        cursor = edit.end;
      }
      if (end > cursor) children.push(text(node.value.slice(cursor - offset)));
      offset = end;
    }
    parent.children = children;
  }
  walk(line);
}

export async function codeBlock(pre: Element, index: number, marker: Marker) {
  const code = elements(pre)[0];
  if (!code) return pre;
  if (has(code, 'math-display')) return equation(plain(code), true);
  const opts = attributes(String(pre.properties.dataMeta ?? ''));
  const lang = String(pre.properties.dataLanguage ?? 'plaintext');
  const shell = /^(sh|bash|shell|shellscript|zsh|console)$/.test(lang);
  const language = shell
    ? 'Shell'
    : /^(plaintext|text|txt)$/.test(lang)
      ? 'Text'
      : lang.toUpperCase();
  const title = opts.get('title') || (shell ? 'Terminal' : 'Code');
  const showLanguage = title.toLowerCase() !== language.toLowerCase();
  delete pre.properties.dataMeta;
  delete pre.properties.tabindex;
  Object.assign(pre.properties, {
    tabIndex: 0,
    role: 'region',
    ariaLabel: showLanguage ? title + ' (' + language + ')' : title,
  });
  const selectable = opts.has('select') && !opts.has('no-select');
  const numbered = opts.has('linenums') || selectable;
  const start = Number(opts.get('linenums'));
  const first = Number.isInteger(start) && start > 0 && start < 1000000 ? start : 1;
  const rows = elements(code);
  for (const [i, row] of rows.entries()) {
    decorateLine(row, opts.get('mark'), opts.has('annotate') ? marker : undefined);
    if (highlight(opts.get('hl_lines'), i + 1)) row.properties.dataHighlight = '';
    if (numbered) {
      const number = String(i + first);
      const id = 'code-' + index + '-L' + number;
      row.properties.id = id;
      row.children.unshift(
        el('a', {
          className: ['line-number'],
          href: '#' + id,
          ariaLabel: 'Line ' + number,
          dataLine: number,
          style: '--digits:' + String(String(first + rows.length - 1).length),
        }),
      );
    }
  }

  const controls: Element[] = [];
  if (selectable)
    controls.push(
      el(
        'button',
        { className: ['code-select'], type: 'button', hidden: true, ariaPressed: 'false' },
        ['Select lines'],
      ),
    );
  if (!opts.has('no-copy'))
    controls.push(
      el('button', { type: 'button', className: ['code-copy'], hidden: true }, [
        icon('copy'),
        el('span', { ariaLive: 'polite' }, ['Copy']),
      ]),
    );
  const block = el('div', { className: ['code-block'] }, [
    el('div', { className: ['code-toolbar'] }, [
      icon(shell ? 'terminal' : 'file-code'),
      el('span', { className: ['code-title'] }, [title]),
      ...(showLanguage ? [el('span', { className: ['code-language'] }, [language])] : []),
      ...controls,
    ]),
    pre,
  ]);
  return lang === 'mermaid' ? diagram(plain(code), block, opts.get('title')) : block;
}
