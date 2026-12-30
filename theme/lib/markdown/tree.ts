import type { Element, ElementContent, Properties, Text } from 'hast';
import { icons } from '../icons.mjs';

export function el(
  tagName: string,
  properties: Properties = {},
  children: (ElementContent | string)[] = [],
): Element {
  return {
    type: 'element',
    tagName,
    properties,
    children: children.map((child) => (typeof child === 'string' ? text(child) : child)),
  };
}

export const text = (value: string): Text => ({ type: 'text', value });
export const icon = (name: string) =>
  el('span', {
    className: ['icon', 'icon-' + (icons.includes(name) ? name : 'info')],
    ariaHidden: 'true',
  });
export const has = (node: Element, cls: string) =>
  Array.isArray(node.properties.className) && node.properties.className.includes(cls);
export const elements = (node: Element) => node.children.filter((c) => c.type === 'element');
export function plain(node: ElementContent): string {
  if (node.type === 'text') return node.value;
  return node.type === 'element' ? node.children.map(plain).join('') : '';
}
export function attributes(value: string) {
  const result = new Map<string, string>();
  for (const m of value.matchAll(
    /(?:^|[\s{])\.?([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s}]+)))?(?=$|[\s}])/g,
  ))
    result.set(m[1], m[2] ?? m[3] ?? m[4] ?? '');
  return result;
}

export function safeLink(url: string) {
  if (!url || /[\x00-\x20\\\x7f]/.test(url) || url.startsWith('//')) return false;
  const target = URL.parse(url, 'https://example.org/');
  return (
    !!target &&
    ['http:', 'https:', 'mailto:', 'tel:'].includes(target.protocol) &&
    !target.username &&
    !target.password
  );
}

export type ReaderOptions = {
  publicDir?: URL;
  docsDir?: URL;
  articles?: string[];
  redirects?: string[];
  glossary?: Record<string, string>;
};
