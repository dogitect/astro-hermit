import { z } from 'astro/zod';
import { icons } from './lib/icons.mjs';
import { licence } from './lib/config.mjs';

const text = z.string().trim().min(1);

export const docsSchema = z.strictObject({
  title: text,
  description: text.optional(),
  icon: text
    .refine((name) => icons.includes(name), 'Choose a documented Lucide icon name.')
    .optional(),
  copyright: text.nullable().optional(),
  licence: licence.nullable().optional(),
  updated: z
    .union([z.iso.date(), z.date().transform((d) => d.toISOString().slice(0, 10))])
    .optional(),
});
