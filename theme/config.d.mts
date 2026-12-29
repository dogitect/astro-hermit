import type { AstroIntegration } from 'astro';
import type { z } from 'zod';
import type { schema } from './dist/config.mjs';
export { readSite } from './dist/config.mjs';
export type HermitOptions = z.input<typeof schema>;
export default function hermit(options?: HermitOptions): AstroIntegration;
