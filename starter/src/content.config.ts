import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsSchema } from '@dogitect/astro-hermit/content';

export const collections = {
  docs: defineCollection({
    loader: glob({
      base: './docs',
      pattern: '**/*.md',
      // Preserve both guide.md and guide/index.md until route validation can report the conflict.
      generateId: ({ entry }) => entry.replace(/\.md$/, ''),
    }),
    schema: docsSchema,
  }),
};
