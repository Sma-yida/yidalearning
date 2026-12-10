import type { APIRoute } from 'astro';
import { getCatalog } from '../../lib/catalog';

export const GET: APIRoute = () => Response.json(getCatalog());
