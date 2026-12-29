import type { AstroIntegration } from 'astro';
import type { z } from 'zod';
import type { schema } from './lib/config.mjs';
export { readSite } from './lib/config.mjs';
export type HermitOptions = z.input<typeof schema>;
export default function hermit(options?: HermitOptions): AstroIntegration;
