import type { APIRoute } from 'astro';
import { getCatalog } from '../lib/catalog';
import { buildSearchIndex } from '../lib/search';

export const GET: APIRoute = () => new Response(JSON.stringify(buildSearchIndex(getCatalog().articles)), {
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
});
