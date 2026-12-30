import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import react from '@astrojs/react';
import tailwind from '@tailwindcss/vite';
import { checkAssets, parseConfig } from './lib/config.mjs';
export { readSite } from './lib/config.mjs';
import { reservedRoutes } from './lib/paths.mjs';
import { markdown } from './dist/markdown.mjs';

/**
 * @param {import('zod').input<typeof import('./lib/config.mjs').schema>} [options]
 * @returns {import('astro').AstroIntegration}
 */
export default function hermit(options = {}) {
  const theme = parseConfig(options);
  let site = theme;
  let trailingSlash = true;
  return {
    name: 'astro-hermit',
    hooks: {
      'astro:config:setup'({ config, injectRoute, updateConfig, addWatchFile }) {
        addWatchFile(new URL('_config.yaml', config.root));
        checkAssets(theme, config.publicDir);
        site = { ...theme, base: config.base, site_url: config.site ?? theme.site_url };
        trailingSlash =
          config.trailingSlash === 'always' ||
          (config.trailingSlash === 'ignore' && config.build.format === 'directory');
        const customRedirect = existsSync(new URL('pages/3xx.astro', config.srcDir));
        const redirectPage = Boolean(config.experimental.redirectPage || customRedirect);
        const reserved = reservedRoutes(redirectPage);
        for (const [from, to] of Object.entries(theme.redirects ?? {})) {
          for (const path of [from, to]) {
            const owner = reserved.get(path.slice(1, -1));
            if (owner)
              throw new Error(
                '_config.yaml: redirects.' +
                  from +
                  ' cannot use ' +
                  path +
                  ' reserved for ' +
                  owner +
                  '.',
              );
          }
        }
        const hasTailwind = config.vite.plugins
          ?.flat()
          .some(
            (plugin) => plugin && 'name' in plugin && plugin.name.startsWith('@tailwindcss/vite:'),
          );
        // For an out-of-tree --root, Astro stages static prerenders in the caller's
        // .astro directory. That directory cannot resolve the site's node_modules.
        const outside = !config.outDir.href.startsWith(pathToFileURL(process.cwd() + '/').href);
        const prerender = config.vite.environments?.prerender;
        const bundlePrerender =
          config.output === 'static' && outside && prerender?.resolve?.noExternal === undefined;
        updateConfig({
          integrations: config.integrations.some((item) => item.name === '@astrojs/react')
            ? []
            : [react()],
          markdown: markdown(config.base, config.markdown.processor, {
            publicDir: config.publicDir,
            docsDir: new URL('docs/', config.root),
            articles: theme.nav?.flatMap(({ items }) => items),
            redirects: Object.keys(theme.redirects ?? {}),
            glossary: theme.glossary,
          }),
          vite: {
            // These two paths are used only by the server-side licence and Git lookups.
            define: {
              __HERMIT_PROJECT_ROOT__: JSON.stringify(fileURLToPath(config.root)),
              __HERMIT_MODULE_URL__: JSON.stringify(import.meta.url),
              __HERMIT_OPTIONS__: JSON.stringify({ ...theme, trailingSlash, redirectPage }),
            },
            plugins: hasTailwind ? [] : [tailwind()],
            resolve: { dedupe: ['react', 'react-dom'] },
            optimizeDeps: {
              include: [
                '@dogitect/astro-hermit > @base-ui/react/input',
                '@dogitect/astro-hermit > @base-ui/react/menu',
                '@dogitect/astro-hermit > @base-ui/react/radio',
                '@dogitect/astro-hermit > @base-ui/react/radio-group',
              ],
            },
            ssr: { noExternal: ['@dogitect/astro-hermit'] },
            ...(bundlePrerender && {
              environments: { prerender: { resolve: { noExternal: true } } },
            }),
          },
        });

        /** @param {string} pattern @param {string} file */
        function page(pattern, file) {
          injectRoute({
            pattern,
            entrypoint: new URL('./pages/' + file, import.meta.url),
            prerender: true,
          });
        }
        page('/[...slug]', '[...slug].astro');
        page('/404', '404.astro');
        // Alpha.1 and existing sites can supply their own Astro redirect page.
        if (redirectPage && !customRedirect) {
          page('/3xx', '3xx.astro');
        }
        if (theme.search) page('/search.json', 'search.json.ts');
        page('/third-party-notices.txt', 'third-party-notices.txt.ts');
      },
      async 'astro:build:done'({ dir }) {
        if (!theme.check_links) return;
        const { checkLinks } = await import('./lib/links.mjs');
        checkLinks(dir, site, trailingSlash);
      },
    },
  };
}
