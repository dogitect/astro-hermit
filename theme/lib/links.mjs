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
  /** @type {Map<string, Set<string> | null>} */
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
    const tree = fromHtml(readFileSync(path, 'utf8'));
    visit(tree, 'element', (node) => {
      if (typeof node.properties.id === 'string') ids.add(node.properties.id);
      if (node.tagName === 'article') {
        visit(node, 'element', ({ tagName, properties }) => {
          const href =
            tagName === 'a' ? properties.href : tagName === 'img' ? properties.src : null;
          if (typeof href === 'string') links.add(href);
        });
      }
    });
    const route = file.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
    targets.set(file, ids);
    targets.set(route, ids);
    if (route.endsWith('/') && route !== base) targets.set(route.slice(0, -1), ids);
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
      let ids = local && targets.get(local);
      if (local && ids && site.redirects) {
        const from = local.slice(base.length - 1).replace(/\/?$/, '/');
        const to = site.redirects[from];
        if (to) ids = targets.get(base + to.slice(1));
      }
      const fragment = decode(url?.hash.slice(1).split(':~:', 1)[0] ?? '');
      if (
        !url ||
        ids === undefined ||
        (ids && fragment && fragment.toLowerCase() !== 'top' && !ids.has(fragment))
      )
        errors.push(source + ' → ' + href);
    }
  }
  if (errors.length) throw new Error('Broken internal links\n' + errors.join('\n'));
}
