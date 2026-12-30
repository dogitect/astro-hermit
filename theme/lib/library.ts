import { repositoryInfo } from './metadata.mjs';
import { getCollection, type CollectionEntry } from 'astro:content';
import type { parseConfig } from './config.mjs';
import { reservedRoutes, routeFor } from './paths.mjs';

// Only the validated, public theme options cross from the Astro hook to the page module.
declare const __HERMIT_OPTIONS__: ReturnType<typeof parseConfig> & {
  trailingSlash: boolean;
  redirectPage: boolean;
};
export const config = {
  ...__HERMIT_OPTIONS__,
  base: import.meta.env.BASE_URL.replace(/\/?$/, '/'),
};
type Entry = CollectionEntry<'docs'>;
export type DocumentPage = {
  entry: Entry;
  slug: string;
  url: string;
  hasAccentPreview: boolean;
};

export type Group = { label: string; collapsed: boolean; pages: DocumentPage[] };

function autoGroups(files: string[]) {
  const groups = new Map<string, string[]>();
  for (const file of files.sort(
    (a, b) => Number(b === 'index.md') - Number(a === 'index.md') || a.localeCompare(b, 'en'),
  )) {
    const folder = file.includes('/') ? file.split('/')[0] : 'Guides';
    const label = folder.replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase());
    const items = groups.get(label) ?? [];
    items.push(file);
    groups.set(label, items);
  }
  return Array.from(groups, ([label, items]) => ({ label, items, collapsed: false }));
}

export async function library() {
  const entries = await getCollection('docs');
  const routes = reservedRoutes(config.redirectPage);
  const documents = new Map<string, DocumentPage>();

  for (const entry of entries) {
    const slug = routeFor(entry.id);
    const name = entry.id + '.md';
    const existing = routes.get(slug);
    if (existing) {
      throw new Error(
        'Route /' + slug + '/ conflicts between ' + existing + ' and docs/' + name + '.',
      );
    }
    routes.set(slug, 'docs/' + name);
    documents.set(name, {
      entry,
      slug,
      hasAccentPreview: entry.rendered?.html?.includes('<div data-hermit-accent-preview') ?? false,
      url: config.base + (slug ? slug + (config.trailingSlash ? '/' : '') : ''),
    });
  }

  if (![...documents.values()].some((page) => !page.slug))
    throw new Error('Add docs/index.md to give your site a home page.');
  const navigation = config.nav ?? autoGroups([...documents.keys()]);
  const groups: Group[] = navigation.map(({ label, collapsed, items }) => ({
    label,
    collapsed,
    pages: items.map((id) => {
      const page = documents.get(id);
      if (!page)
        throw new Error('_config.yaml: nav refers to a missing Markdown file in docs/: ' + id);
      return page;
    }),
  }));
  if (config.redirects) {
    const urls = new Set(
      groups.flatMap((g) => g.pages.map(({ slug }) => (slug ? '/' + slug + '/' : '/'))),
    );
    for (const [from, to] of Object.entries(config.redirects)) {
      if (urls.has(from) || !urls.has(to))
        throw new Error(
          '_config.yaml: redirects.' +
            from +
            ' must point from an unused path to a published article.',
        );
    }
  }
  return groups;
}

export const repository = config.repo_url && repositoryInfo(config.repo_url);
