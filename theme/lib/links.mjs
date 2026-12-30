import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromHtml } from 'hast-util-from-html';
import { visit } from 'unist-util-visit';

/** @param {string} value */
function decode(value) {
  try {
    return decodeURIComponent(value);
  } catch (error) {
    if (error instanceof URIError) return value;
    throw error;
  }
}

/** @typedef {{ redirect: string | undefined, ids: Set<string>, selectable: Set<string> }} Page */

/** @param {Page} page @param {string} fragment */
function hasFragment({ ids, selectable }, fragment) {
  if (!fragment || fragment.toLowerCase() === 'top' || ids.has(fragment)) return true;
  // The reader encodes a selection as two endpoints, not a single HTML ID.
  const range = /^(code-\d+)-L(\d+)-L(\d+)$/.exec(fragment);
  if (!range) return false;
  const [, block, first, last] = range;
  return (
    selectable.has(block) &&
    Number(first) <= Number(last) &&
    ids.has(block + '-L' + first) &&
    ids.has(block + '-L' + last)
  );
}

/**
 * Index the static output once. Never use a link as a filesystem path or fetch it.
 * @param {URL} dir
 * @param {ReturnType<typeof import('./config.mjs').parseConfig>} site
 * @param {boolean} trailingSlash
 */
export function checkLinks(dir, site, trailingSlash) {
  const root = fileURLToPath(dir);
  const origin = new URL(site.site_url ?? 'https://hermit.invalid').origin;
  const base = site.base.replace(/\/?$/, '/');
  /** @type {Map<string, Page | null>} */
  const targets = new Map();
  /** @type {Map<string, Set<string>>} */
  const sources = new Map();
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    const file = base + relative(root, path).split(sep).join('/');
    if (!file.endsWith('.html')) {
      targets.set(file, null);
      continue;
    }
    const ids = new Set();
    const links = new Set();
    const selectable = new Set();
    const tree = fromHtml(readFileSync(path, 'utf8'));
    visit(tree, 'element', (node) => {
      if (typeof node.properties.id === 'string') ids.add(node.properties.id);
      const classes = node.properties.className;
      if (Array.isArray(classes) && classes.includes('code-block')) {
        let enabled = false;
        visit(node, 'element', ({ properties }) => {
          if (Array.isArray(properties.className) && properties.className.includes('code-select'))
            enabled = true;
          const line = typeof properties.id === 'string' && /^(code-\d+)-L\d+$/.exec(properties.id);
          if (enabled && line) selectable.add(line[1]);
        });
      }
      if (node.tagName === 'article') {
        visit(node, 'element', ({ tagName, properties }) => {
          const href =
            tagName === 'a' ? properties.href : tagName === 'img' ? properties.src : null;
          if (typeof href === 'string') links.add(href);
        });
      }
    });
    const route = file.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
    // Every alias of this file follows the same redirect, including /old/index.html.
    const from = route.slice(base.length - 1).replace(/\/?$/, '/');
    const target = { ids, selectable, redirect: site.redirects?.[from] };
    targets.set(file, target);
    targets.set(route, target);
    if (route.endsWith('/') && route !== base) targets.set(route.slice(0, -1), target);
    const source = trailingSlash || route === base ? route : route.replace(/\/$/, '');
    if (links.size) sources.set(source, links);
  }

  const errors = [];
  for (const [source, links] of sources) {
    const page = new URL(source, origin);
    for (const href of links) {
      const url = URL.parse(href, page);
      if (url && url.origin !== origin) continue;
      const path = url && decode(url.pathname);
      if (path && !path.startsWith(base) && path !== base.slice(0, -1)) continue;
      const local = path === base.slice(0, -1) ? base : path;
      let target = local ? targets.get(local) : undefined;
      if (target?.redirect) {
        const destination = base + target.redirect.slice(1);
        target = targets.get(destination) ?? targets.get(destination.slice(0, -1));
      }
      const fragment = decode(url?.hash.slice(1).split(':~:', 1)[0] ?? '');
      if (!url || target === undefined || (target && !hasFragment(target, fragment)))
        errors.push(source + ' → ' + href);
    }
  }
  if (errors.length) throw new Error('Broken internal links\n' + errors.join('\n'));
}
