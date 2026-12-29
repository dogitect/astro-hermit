import { defineConfig } from 'astro/config';
import hermit, { readSite } from '@dogitect/astro-hermit';

const site = readSite(new URL('./_config.yaml', import.meta.url));

export default defineConfig({
  site: site.site_url,
  base: site.base,
  prerenderConflictBehavior: 'error',
  // Preserve section bookmarks when Astro redirects a moved article on a static host.
  experimental: { redirectPage: true },
  // Astro writes redirect destinations verbatim into static refresh pages.
  redirects: Object.fromEntries(
    Object.entries(site.redirects ?? {}).map(([from, to]) => [from, site.base + to.slice(1)]),
  ),
  devToolbar: { enabled: false },
  integrations: [hermit(site)],
});
