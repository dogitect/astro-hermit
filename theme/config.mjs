import react from '@astrojs/react';
import tailwind from '@tailwindcss/vite';
import { checkAssets, parseConfig } from './lib/config.mjs';
export { readSite } from './lib/config.mjs';
import { markdown } from './lib/markdown.mjs';

/**
 * @param {import('zod').input<typeof import('./lib/config.mjs').schema>} [options]
 * @returns {import('astro').AstroIntegration}
 */
export default function hermit(options = {}) {
  const theme = parseConfig(options);
  return {
    name: 'astro-hermit',
    hooks: {
      'astro:config:setup'({ config, injectRoute, updateConfig, addWatchFile }) {
        addWatchFile(new URL('_config.yaml', config.root));
        checkAssets(theme, config.publicDir);
        const trailingSlash =
          config.trailingSlash === 'always' ||
          (config.trailingSlash === 'ignore' && config.build.format === 'directory');
        const hasTailwind = config.vite.plugins
          ?.flat()
          .some(
            (plugin) => plugin && 'name' in plugin && plugin.name.startsWith('@tailwindcss/vite:'),
          );
        updateConfig({
          integrations: config.integrations.some((item) => item.name === '@astrojs/react')
            ? []
            : [react()],
          markdown: markdown(config.base, config.markdown.processor, {
            publicDir: config.publicDir,
            glossary: theme.glossary,
          }),
          vite: {
            define: { __HERMIT_OPTIONS__: JSON.stringify({ ...theme, trailingSlash }) },
            plugins: hasTailwind ? [] : [tailwind()],
            resolve: { dedupe: ['react', 'react-dom'] },
            optimizeDeps: {
              include: [
                '@base-ui/react/input',
                '@base-ui/react/menu',
                '@base-ui/react/radio',
                '@base-ui/react/radio-group',
              ],
            },
            ssr: { noExternal: ['astro-hermit'] },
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
        if (theme.search) page('/search.json', 'search.json.ts');
        page('/third-party-notices.txt', 'third-party-notices.txt.ts');
      },
    },
  };
}
