import type { RehypePlugin } from '@astrojs/markdown-remark';
import type { Element, ElementContent, Root } from 'hast';
import { visit } from 'unist-util-visit';
import { withBase } from '../paths.mjs';
import { icons } from '../icons.mjs';
import { codeBlock, inlineCode, type Marker } from './code.ts';
import { csvTable, sitePath } from './files.ts';
import { notice, quoteNotice } from './notices.ts';
import { el, elements, has, icon, plain, safeLink, type ReaderOptions } from './tree.ts';

function clean(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function tabSet(node: Element, unique: (id: string) => string) {
  const { dataOptId, dataOptSync } = node.properties;
  const group = unique('tabs-' + (clean(String(dataOptId ?? '')) || 'group'));
  const tabs: Element[] = [];
  const panels: Element[] = [];
  const before: ElementContent[] = [];
  for (const child of node.children) {
    if (child.type === 'element' && child.properties.dataComponent === 'tab') {
      const name = plain(child).trim() || 'Tab ' + (tabs.length + 1);
      const id = unique(group + '-' + (clean(name) || 'item'));
      tabs.push(el('a', { href: '#' + id, id: unique(id + '-label') }, [name]));
      panels.push(
        el('div', { id, className: ['tab-panel'] }, [
          el('p', { className: ['tab-caption'] }, [name]),
        ]),
      );
    } else (panels.at(-1)?.children ?? before).push(child);
  }
  if (!tabs.length) return el('div', {}, before);
  return el('div', { className: ['content-tabs'], id: group, dataSync: dataOptSync }, [
    ...before,
    el('div', { className: ['tab-strip'] }, tabs),
    ...panels,
  ]);
}

// A list card can share one native link across its surface. Never cover another control.
function markCardLinks(cards: Element) {
  for (const list of elements(cards)) {
    if (list.tagName !== 'ul') continue;
    for (const item of elements(list)) {
      const actions: Element[] = [];
      visit(item, 'element', (child) => {
        if (
          ['a', 'button', 'input', 'summary'].includes(child.tagName) ||
          child.properties.tabIndex !== undefined ||
          has(child, 'zoomable')
        )
          actions.push(child);
      });
      const [link] = actions;
      if (actions.length === 1 && link.tagName === 'a' && !has(link, 'article-button'))
        link.properties.dataCardLink = '';
    }
  }
}

function tableRegion(node: Element) {
  return el(
    'div',
    { className: ['table-scroll'], role: 'region', tabIndex: 0, ariaLabel: 'Table' },
    [node],
  );
}

function table(node: Element, publicDir?: URL) {
  const src = node.properties.dataOptSrc;
  const box =
    typeof src === 'string'
      ? tableRegion(csvTable(publicDir, src))
      : elements(node).find((n) => has(n, 'table-scroll'));
  if (!box) return el('div', {}, node.children);
  const body = elements(box)[0];
  if (body.tagName !== 'table') return body;
  if (node.properties.dataOptSort !== undefined) body.properties.dataSort = '';
  const label = src ? plain(node) : elements(node).find((n) => n.properties.dataLabel === 'title');
  const caption = typeof label === 'string' ? label : label && plain(label);
  if (caption) {
    box.properties.ariaLabel = caption;
    body.children.unshift(el('caption', {}, [caption]));
  }
  if (src) return box;
  return el(
    'div',
    { className: ['table-group'] },
    node.children.filter((n) => n !== label),
  );
}

function figure(node: Element) {
  if (node.children.length !== 1) return node;
  const first = elements(node)[0];
  if (!first) return node;
  const img = first.tagName === 'a' && first.children.length === 1 ? elements(first)[0] : first;
  if (img?.tagName !== 'img') return node;
  const caption = img.properties.title;
  const align = ['left', 'right'].find((side) => has(img, 'align-' + side));
  const mode = ['light', 'dark'].find((name) => has(img, 'only-' + name));
  const classes = [...(align ? ['float-' + align] : []), ...(mode ? ['only-' + mode] : [])];
  delete img.properties.title;
  return el('figure', classes.length ? { className: classes } : {}, [
    first,
    ...(caption ? [el('figcaption', {}, [String(caption)])] : []),
  ]);
}

// One instance per document. Keep state local even when Astro renders entries in parallel.
export function readerMarkup(options: ReaderOptions & { base: string }) {
  const { base, publicDir } = options;
  const resolveLink = (href: string) => withBase(base, href, (path) => sitePath(path, options));
  return async (root: Root) => {
    let block = 0;
    const ids = new Set<string>();
    function unique(prefix: string) {
      let id = prefix;
      for (let i = 2; ids.has(id); i++) id = prefix + '-' + i;
      ids.add(id);
      return id;
    }
    const notes = new Map<string, Element>();
    const popovers: Element[] = [];
    visit(root, 'element', (node) => {
      const key = String(node.properties.dataOptId ?? '');
      if (node.properties.dataComponent === 'annotation' && /^[\w-]+$/.test(key) && !notes.has(key))
        notes.set(key, node);
    });
    const marker: Marker = (key, symbol) => {
      if (!notes.has(key)) return;
      const id = 'annotation-' + key;
      return el(
        'button',
        {
          type: 'button',
          className: ['annotation-marker'],
          popoverTarget: id,
          ariaControls: [id],
          ariaLabel: 'Show note ' + key,
          dataMarker: key,
        },
        symbol ? [icon(symbol)] : [],
      );
    };
    function popover(id: string, body: ElementContent[], wide: boolean) {
      // Headings in a closed popover are not destinations in the article outline.
      for (const child of body) {
        visit(child, 'element', (item) => {
          if (!/^h[1-6]$/.test(item.tagName)) return;
          item.properties.role = 'heading';
          item.properties.ariaLevel = Number(item.tagName[1]);
          item.tagName = 'div';
        });
      }
      return el(
        'div',
        {
          popover: 'auto',
          id,
          role: 'group',
          ariaLabel: 'Annotation',
          className: wide ? ['annotation', 'wide'] : ['annotation'],
        },
        [
          ...body,
          el(
            'button',
            {
              type: 'button',
              className: ['annotation-close'],
              ariaLabel: 'Close note',
              popoverTarget: id,
              popoverTargetAction: 'hide',
            },
            [icon('x')],
          ),
        ],
      );
    }

    function component(node: Element): Element {
      const p = node.properties;
      const { dataComponent: name, dataOptIcon: symbol } = p;
      const title = typeof p.dataOptTitle === 'string' ? p.dataOptTitle : undefined;
      const label = elements(node).find((n) => n.properties.dataLabel === 'title');
      const body = node.children.filter((c) => c !== label);
      const value = plain(node).trim();
      const heading =
        label?.children ?? (title ? [{ type: 'text' as const, value: String(title) }] : []);
      switch (name) {
        case 'notice': {
          const type = String(p.dataOptType || 'note').toLowerCase();
          return notice(/^[a-z][a-z-]{0,30}$/.test(type) ? type : 'note', heading, body, p);
        }
        case 'tabs':
          return tabSet(node, unique);
        case 'table':
          return table(node, publicDir);
        case 'card':
          return el('div', { className: ['content-card'] }, [
            ...(heading.length ? [el('div', { className: ['card-title'] }, heading)] : []),
            ...body,
          ]);
        case 'cards':
          markCardLinks(node);
          return el('div', { className: ['content-cards'] }, body);
        case 'grid':
          return el('div', { className: ['content-grid'] }, body);
        case 'symbol-search':
          return el('div', { dataHermitSymbolSearch: '' });
        case 'accent-preview':
          return el('div', { className: ['accent-options'] }, [
            el('div', { dataHermitAccentPreview: '' }),
            ...body,
          ]);
        case 'button': {
          const href = String(p.dataOptHref ?? '');
          const valid = safeLink(href) && p.dataOptDisabled === undefined && value.length;
          return el(
            valid ? 'a' : 'span',
            {
              className: ['article-button', ...(p.dataOptPrimary !== undefined ? ['primary'] : [])],
              ...(valid ? { href: resolveLink(href) } : { role: 'link', ariaDisabled: 'true' }),
            },
            [...(symbol ? [icon(String(symbol))] : []), value || 'Unavailable'],
          );
        }
        case 'ref':
          return (
            marker(value, symbol ? String(symbol) : undefined) ??
            el('span', {}, ['(' + value + ')'])
          );
        case 'note': {
          const id = unique('inline-note');
          popovers.push(popover(id, body, p.dataOptWide !== undefined));
          return el(
            'button',
            {
              type: 'button',
              className: ['annotation-marker'],
              ariaLabel: 'Show note',
              ariaControls: [id],
              popoverTarget: id,
            },
            [icon(String(symbol || 'info'))],
          );
        }
        case 'annotation': {
          const key = String(p.dataOptId);
          if (notes.get(key) !== node)
            return el('aside', { className: ['content-error'] }, [
              'Use a unique note ID.',
              ...body,
            ]);
          popovers.push(popover('annotation-' + key, body, p.dataOptWide !== undefined));
          return el('span', { hidden: true });
        }
        case 'icon': {
          if (!icons.includes(value)) return el('span', {}, [value]);
          const tone = String(p.dataOptTone || '');
          const classes = ['inline-icon'];
          if (['accent', 'success', 'warning', 'danger'].includes(tone))
            classes.push('tone-' + tone);
          if (p.dataOptPulse !== undefined) classes.push('pulse');
          return el(
            'span',
            {
              className: classes,
              ...(title
                ? { role: 'img', title, ariaLabel: title, tabIndex: 0 }
                : { ariaHidden: 'true' }),
            },
            [icon(value)],
          );
        }
        case 'tip':
        case 'abbr':
          return el(
            name === 'abbr' ? 'abbr' : 'span',
            title ? { title, tabIndex: 0, className: ['hint'] } : {},
            body,
          );
        case 'mark':
          return node.tagName === 'div'
            ? el('div', { className: ['review-mark'] }, body)
            : el('mark', {}, body);
        case 'del':
        case 'ins':
          return el(name, {}, body);
        default:
          return node;
      }
    }

    async function decorate(node: Element): Promise<Element> {
      if (node.tagName === 'pre') return codeBlock(node, ++block, marker);
      if (node.tagName === 'code') return inlineCode(node);
      await walk(node);
      const p = node.properties;
      if (p.dataComponent) return component(node);
      if (node.tagName === 'a') {
        if (typeof p.href !== 'string' || !safeLink(p.href)) return el('span', {}, node.children);
        p.href = resolveLink(p.href);
      }
      if (node.tagName === 'img' && typeof p.src === 'string') p.src = resolveLink(p.src);
      if (node.tagName === 'abbr' && p.title) {
        p.tabIndex = 0;
        p.className = ['hint'];
      }
      if (node.tagName === 'li' && has(node, 'task-list-item')) {
        const container = elements(node)[0]?.tagName === 'p' ? elements(node)[0] : node;
        const checkbox = elements(container)[0];
        if (checkbox?.tagName === 'input' && checkbox.properties.type === 'checkbox') {
          const label = container.children
            .filter((n) => n.type !== 'element' || !['ol', 'ul'].includes(n.tagName))
            .map(plain)
            .join('')
            .trim();
          checkbox.properties.ariaLabel = label || 'Task';
        }
      }
      if (node.tagName === 'table') return tableRegion(node);
      if (node.tagName === 'blockquote') return quoteNotice(node);
      if (node.tagName === 'p') return figure(node);
      if (p.id === 'footnote-label') delete p.className;
      return node;
    }
    async function walk(parent: Element | Root) {
      for (const [i, child] of parent.children.entries()) {
        if (child.type === 'element') parent.children[i] = await decorate(child);
      }
    }
    await walk(root);
    root.children.push(...popovers);
  };
}

// Astro assigns slugs after decoration. Keep those bookmarks and move only conflicting controls.
export function componentIds(): ReturnType<RehypePlugin> {
  return (root, file) => {
    const reserved = new Set<string>();
    const unnamed: Element[] = [];
    const noticeBodies: Element[] = [];
    const footnotes: Element[] = [];
    const references = new Map<string, Element[]>();
    const generated = new Set<string>();
    const controls = new Map<string, Element>();
    const links: Element[] = [];
    visit(root, 'element', (node, _, parent) => {
      // A fragment inside details lets the browser open the notice even without scripts.
      if (node.tagName === 'details' && has(node, 'notice')) {
        const body = elements(node).find((child) => child.tagName === 'div');
        if (body) noticeBodies.push(body);
      }
      const { id, popoverTarget } = node.properties;
      const tab = parent?.type === 'element' && has(parent, 'tab-strip');
      if (tab || popoverTarget) links.push(node);
      if (typeof id !== 'string') return;
      if (node.properties.dataFootnoteRef !== undefined) {
        const target = String(node.properties.href);
        const refs = references.get(target) ?? [];
        refs.push(node);
        references.set(target, refs);
        generated.add(id);
        return;
      }
      if (
        (id === 'footnote-label' && parent?.type === 'element' && has(parent, 'footnotes')) ||
        (node.tagName === 'li' && id.startsWith('user-content-fn-'))
      ) {
        footnotes.push(node);
        generated.add(id);
        return;
      }
      if (!id && /^h[1-6]$/.test(node.tagName)) unnamed.push(node);
      if (tab || has(node, 'content-tabs') || has(node, 'tab-panel') || has(node, 'annotation'))
        controls.set(id, node);
      else reserved.add(id);
    });
    // Astro has already recorded the outline in document order.
    if (unnamed.length) {
      const headings = file.data.astro?.headings?.filter((heading) => !heading.slug);
      let suffix = 1;
      for (const [index, node] of unnamed.entries()) {
        const heading = headings?.[index];
        if (!heading) throw new Error('Missing metadata for a heading without a slug.');
        let id = 'section';
        while (reserved.has(id) || controls.has(id)) id = 'section-' + ++suffix;
        node.properties.id = id;
        heading.slug = id;
        reserved.add(id);
      }
    }
    for (const [id, node] of controls) {
      if (!reserved.has(id)) continue;
      let suffix = 2;
      while (reserved.has(id + '-' + suffix) || controls.has(id + '-' + suffix)) suffix++;
      node.properties.id = id + '-' + suffix;
      reserved.add(node.properties.id);
    }
    // Keep the original ID of each unambiguous note or citation. A repeated
    // citation of 'red' can otherwise take the first citation ID for 'red-2'.
    function allocate(node: Element) {
      const base = String(node.properties.id);
      let id = base;
      if (reserved.has(id) || controls.has(id)) {
        let suffix = 2;
        do id = base + '-' + suffix++;
        while (reserved.has(id) || controls.has(id) || generated.has(id));
      }
      reserved.add(id);
      node.properties.id = id;
      return id;
    }
    let label = 'footnote-label';
    for (const node of footnotes) {
      const original = String(node.properties.id);
      const id = allocate(node);
      if (original === 'footnote-label') {
        label = id;
        // The generated Footnotes heading follows the author's headings.
        const heading = file.data.astro?.headings?.findLast((h) => h.slug === original);
        if (heading) heading.slug = id;
        continue;
      }
      const returns = new Map<string, string>();
      for (const ref of references.get('#' + original) ?? []) {
        const previous = '#' + ref.properties.id;
        returns.set(previous, '#' + allocate(ref));
        ref.properties.href = '#' + id;
        ref.properties.ariaDescribedBy = [label];
      }
      visit(node, 'element', ({ properties }) => {
        if (properties.dataFootnoteBackref === undefined) return;
        const destination = returns.get(String(properties.href));
        if (destination) properties.href = destination;
      });
    }
    let noticeNumber = 0;
    for (const body of noticeBodies) {
      let id: string;
      do id = 'notice-' + ++noticeNumber;
      while (reserved.has(id) || controls.has(id));
      body.properties.id = id;
    }
    for (const { properties: p } of links) {
      if (typeof p.popoverTarget === 'string') {
        const id = controls.get(p.popoverTarget)?.properties.id;
        if (typeof id !== 'string') continue;
        p.popoverTarget = id;
        if (p.ariaControls) p.ariaControls = [id];
      } else if (typeof p.href === 'string') {
        const panel = controls.get(p.href.slice(1));
        if (panel) p.href = '#' + panel.properties.id;
      }
    }
  };
}
