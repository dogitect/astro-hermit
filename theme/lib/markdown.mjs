import { isUnifiedProcessor, rehypeHeadingIds, unified } from '@astrojs/markdown-remark';
import remarkDirective from 'remark-directive';
import remarkGemoji from 'remark-gemoji';
import remarkMath from 'remark-math';
import yamlGrammar from 'shiki/langs/yaml.mjs';
import { remarkDefinitionList, defListHastHandlers } from 'remark-definition-list';
import { authors } from './markdown/author.ts';
import { componentIds, readerMarkup } from './markdown/components.ts';
import { themes } from './markdown/code.ts';

/**
 * @param {string} base
 * @param {import('astro').AstroConfig['markdown']['processor']} [processor]
 * @param {import('./markdown/tree.ts').ReaderOptions} [options]
 * @returns {Pick<NonNullable<import('astro').AstroUserConfig['markdown']>, 'processor' | 'shikiConfig'>}
 */
export function markdown(base, processor, options = {}) {
  const existing = processor && isUnifiedProcessor(processor) ? processor.options : undefined;
  const handlers = existing?.remarkRehype?.handlers;
  return {
    processor: unified({
      ...existing,
      smartypants: false,
      remarkPlugins: [
        ...(existing?.remarkPlugins ?? []),
        remarkDirective,
        remarkGemoji,
        remarkDefinitionList,
        remarkMath,
        [authors, options],
      ],
      remarkRehype: {
        ...existing?.remarkRehype,
        allowDangerousHtml: false,
        handlers: {
          ...defListHastHandlers,
          ...(handlers && typeof handlers === 'object' ? handlers : {}),
        },
      },
      rehypePlugins: [
        ...(existing?.rehypePlugins ?? []),
        [readerMarkup, { base, ...options }],
        rehypeHeadingIds,
        componentIds,
      ],
    }),
    shikiConfig: {
      themes,
      // Markdown frontmatter needs YAML even if no YAML fence has been rendered yet.
      langs: yamlGrammar,
      transformers: [
        {
          pre(node) {
            node.properties.dataMeta = this.options.meta?.__raw;
          },
        },
      ],
    },
  };
}
