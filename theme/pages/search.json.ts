import type { APIRoute } from 'astro';
import { library } from '../lib/library';
import { searchIndex } from '../lib/indexer';

export const GET: APIRoute = async () => Response.json(searchIndex(await library()));
