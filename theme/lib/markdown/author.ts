import type { Root, PhrasingContent } from 'mdast';
import type {} from 'remark-directive';
import { findAndReplace } from 'mdast-util-find-and-replace';
import { visit, SKIP } from 'unist-util-visit';
import { icons } from '../icons.mjs';
import { localImage, readExample } from './files.ts';
import { attributes, safeLink, type ReaderOptions } from './tree.ts';

type File = { path?: string; value: unknown };
const directives = new Set([
  'note',
  'ref',
  'abbr',
  'tip',
  'icon',
  'button',
  'annotation',
  'notice',
  'tabs',
  'tab',
  'cards',
  'card',
  'grid',
  'table',
  'accent-preview',
  'symbol-search',
  'mark',
  'ins',
  'del',
]);
const attrs = [
  'id',
  'title',
  'type',
  'collapse',
  'align',
  'classic',
  'icon',
  'sync',
  'src',
  'sort',
  'wide',
  'tone',
  'pulse',
  'primary',
  'disabled',
  'href',
];

// Convert only known directives. User attributes never become arbitrary HTML properties.
function token(tag: string, value: string, title?: string): PhrasingContent {
  return {
    type: 'textDirective',
    name: tag,
    children: [{ type: 'text', value }],
    data: { hName: tag, hProperties: title ? { title } : {} },
  };
}

function format(root: Root, glossary: Map<string, string>) {
  const ignore = ['link', 'linkReference', 'textDirective', 'leafDirective', 'heading'];
  findAndReplace(
    root,
    [
      [/\{--([^\n]+?)--\}/g, (_, s: string) => token('del', s)],
      [/\{\+\+([^\n]+?)\+\+\}/g, (_, s: string) => token('ins', s)],
      [/\{~~(.+?)~>(.+?)~~\}/g, (_, a: string, b: string) => [token('del', a), token('ins', b)]],
      [/\{==(.+?)==\}|==([^=\n]+?)==/g, (_, a: string, b: string) => token('mark', a || b)],
      [/\{>>(.+?)<<\}/g, (_, s: string) => token('small', s)],
      [/\^\^([^^\n]+)\^\^/g, (_, s: string) => token('ins', s)],
      [/\^([^\s^]+)\^/g, (_, s: string) => token('sup', s)],
      [
        /\+\+([a-zA-Z0-9 -]+(?:\+[a-zA-Z0-9 -]+)*)\+\+/g,
        (_, s: string) =>
          s
            .split('+')
            .flatMap((key, i) => [
              ...(i ? [{ type: 'text' as const, value: ' + ' }] : []),
              token(
                'kbd',
                key.length === 1 ? key.toUpperCase() : key[0].toUpperCase() + key.slice(1),
              ),
            ]),
      ],
    ],
    { ignore },
  );
  if (glossary.size)
    findAndReplace(
      root,
      [
        /\b[A-Za-z][\w-]*\b/g,
        (word: string) => {
          const value = glossary.get(word);
          return value ? token('abbr', word, value) : false;
        },
      ],
      { ignore },
    );
}

export function authors(options: ReaderOptions) {
  return (root: Root, file: File) => {
    const source = String(file.value);
    const glossary = new Map(Object.entries(options.glossary ?? {}));
    const definitions = new Map<string, string>();
    visit(root, 'definition', (node) => {
      definitions.set(node.identifier, node.url);
    });
    visit(root, (node, index, parent) => {
      if (index === undefined || !parent) return;
      if (
        node.type === 'paragraph' &&
        node.children.length === 1 &&
        node.children[0].type === 'text'
      ) {
        const local = /^\*\[([A-Za-z][\w-]{0,39})\]:[ \t]+(.+)$/.exec(node.children[0].value);
        if (local) {
          glossary.set(local[1], local[2]);
          parent.children.splice(index, 1);
          return [SKIP, index];
        }
      }
      if (node.type === 'html') {
        parent.children[index] = { type: 'text', value: node.value };
        return SKIP;
      }
      if ((node.type === 'link' || node.type === 'definition') && !safeLink(node.url))
        node.url = '';
      // GFM has already parsed the middle of a CriticMarkup substitution as a deletion.
      if (
        node.type === 'delete' &&
        node.children.length === 1 &&
        node.children[0].type === 'text'
      ) {
        const before = parent.children[index - 1],
          after = parent.children[index + 1];
        const change = /^(.+?)~>(.+)$/.exec(node.children[0].value);
        if (
          change &&
          before?.type === 'text' &&
          before.value.endsWith('{') &&
          after?.type === 'text' &&
          after.value.startsWith('}')
        ) {
          before.value = before.value.slice(0, -1);
          after.value = after.value.slice(1);
          parent.children.splice(index, 1, token('del', change[1]), token('ins', change[2]));
          return [SKIP, index + 2];
        }
      }
      if (
        node.type === 'delete' &&
        node.position &&
        source[node.position.start.offset ?? 0] === '~' &&
        source[(node.position.start.offset ?? 0) + 1] !== '~'
      )
        node.data = { ...node.data, hName: 'sub' };
      if (node.type === 'image' || node.type === 'imageReference') {
        const href = node.type === 'image' ? node.url : (definitions.get(node.identifier) ?? '');
        if (!localImage(href, file.path)) {
          parent.children[index] = { type: 'text', value: node.alt || 'Image unavailable' };
          return SKIP;
        }
        const next = parent.children[index + 1];
        const match = next?.type === 'text' ? /^\{([^{}\n]*)\}/.exec(next.value) : null;
        const opts = attributes(match?.[1] ?? '');
        if (next?.type === 'text' && match) {
          next.value = next.value.slice(match[0].length);
          if (!next.value) parent.children.splice(index + 1, 1);
        }
        const classes = [];
        const variant = /#only-(light|dark)$/.exec(href);
        if (variant) {
          classes.push('only-' + variant[1]);
          if (node.type === 'image') node.url = href.slice(0, -variant[0].length);
        }
        const align = opts.get('align');
        if (align === 'left' || align === 'right') classes.push('align-' + align);
        if (opts.has('zoom')) classes.push('zoomable');
        const width = Number(opts.get('width'));
        const height = Number(opts.get('height'));
        node.data = {
          ...node.data,
          hProperties: {
            className: classes,
            loading: opts.get('loading') === 'eager' ? 'eager' : 'lazy',
            ...(Number.isInteger(width) && width > 0 && width <= 8192 ? { width } : {}),
            ...(Number.isInteger(height) && height > 0 && height <= 8192 ? { height } : {}),
          },
        };
      }
      if (node.type === 'code') {
        const opts = attributes(node.meta ?? '');
        const name = opts.get('file');
        if (name !== undefined && !node.value.trim()) {
          try {
            node.value = readExample(options.publicDir, name);
          } catch {
            node.lang = 'text';
            node.value = 'Example unavailable. Check the file in public/examples/ and its size.';
          }
        }
      }
      if (
        node.type !== 'leafDirective' &&
        node.type !== 'containerDirective' &&
        node.type !== 'textDirective'
      )
        return;
      if (!directives.has(node.name)) {
        parent.children[index] = {
          type: 'text',
          value: source.slice(node.position?.start.offset, node.position?.end.offset),
        };
        return SKIP;
      }
      const meta = node.attributes ?? {};
      const properties: Record<string, string> = { dataComponent: node.name };
      for (const key of attrs)
        if (typeof meta[key] === 'string')
          properties['dataOpt' + key[0].toUpperCase() + key.slice(1)] = meta[key];
      if (
        node.name === 'icon' &&
        node.children[0]?.type === 'text' &&
        !icons.includes(node.children[0].value)
      ) {
        parent.children[index] = { type: 'text', value: node.children[0].value };
        return SKIP;
      }
      node.data = {
        ...node.data,
        hName: node.type === 'textDirective' ? 'span' : 'div',
        hProperties: properties,
      };
      if (node.type === 'containerDirective') {
        const first = node.children[0];
        if (first?.type === 'paragraph' && first.data?.directiveLabel)
          first.data = { ...first.data, hName: 'span', hProperties: { dataLabel: 'title' } };
      }
    });
    format(root, glossary);
  };
}
