import type { Element, ElementContent } from 'hast';
import { el, elements, icon, plain } from './tree.ts';

const symbols = new Map([
  ['note', 'info'],
  ['abstract', 'file-text'],
  ['info', 'info'],
  ['tip', 'circle-check'],
  ['success', 'circle-check'],
  ['question', 'circle-question-mark'],
  ['warning', 'triangle-alert'],
  ['failure', 'x'],
  ['danger', 'triangle-alert'],
  ['bug', 'bug'],
  ['example', 'file-code'],
  ['quote', 'quote'],
]);

export function notice(
  kind: string,
  title: ElementContent[],
  body: ElementContent[],
  options: Element['properties'] = {},
) {
  const label = kind.charAt(0).toUpperCase() + kind.slice(1);
  const type = symbols.has(kind) ? kind : 'custom';
  const classes = ['notice', 'notice-' + type];
  if (options.dataOptClassic !== undefined) classes.push('notice-classic');
  if (options.dataOptAlign === 'start' || options.dataOptAlign === 'end')
    classes.push('float-' + options.dataOptAlign);
  const symbol = icon(String(options.dataOptIcon || symbols.get(kind) || 'info'));
  const caption = title.length ? title : [label];
  const hidden = options.dataOptTitle === '' || (title.length === 1 && plain(title[0]) === '""');
  const collapse = options.dataOptCollapse;
  if (collapse === 'open' || collapse === 'closed') {
    return el('details', { className: classes, open: collapse === 'open' }, [
      el('summary', { className: ['notice-title'] }, [
        symbol,
        ...(hidden ? [label] : caption),
        icon('chevron-down'),
      ]),
      el('div', {}, body),
    ]);
  }
  return el('aside', { className: classes, ariaLabel: label }, [
    symbol,
    el('div', {}, [
      ...(hidden ? [] : [el('div', { className: ['notice-title'] }, caption)]),
      ...body,
    ]),
  ]);
}

export function quoteNotice(quote: Element) {
  const paragraph = elements(quote)[0];
  if (paragraph?.tagName !== 'p') return quote;
  const first = paragraph.children[0];
  if (first?.type !== 'text') return quote;
  const marker = /^\[!(\w+)\]([+-]?)(?=\s|$)[ \t]*/.exec(first.value);
  const kind = marker?.[1].toLowerCase();
  if (!marker || !kind || !symbols.has(kind)) return quote;
  first.value = first.value.slice(marker[0].length);
  const title: ElementContent[] = [];
  while (paragraph.children.length) {
    const child = paragraph.children[0];
    if (child.type === 'text' && child.value.includes('\n')) {
      const end = child.value.indexOf('\n');
      if (end) title.push({ type: 'text', value: child.value.slice(0, end) });
      child.value = child.value.slice(end + 1);
      if (!child.value) paragraph.children.shift();
      break;
    }
    paragraph.children.shift();
    if (child.type === 'element' && child.tagName === 'br') break;
    if (child.type !== 'text' || child.value) title.push(child);
  }
  const body = quote.children.filter((child) => child !== paragraph || paragraph.children.length);
  return notice(kind, title, body, {
    dataOptCollapse: marker[2] === '+' ? 'open' : marker[2] === '-' ? 'closed' : undefined,
  });
}
