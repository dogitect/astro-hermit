import type { z } from 'astro/zod';
import type { HermitOptions } from './config.mjs';

export const docsSchema: z.ZodType<{
  title: string;
  description?: string;
  icon?: string;
  copyright?: string | null;
  licence?: HermitOptions['licence'] | null;
  updated?: string;
}>;
