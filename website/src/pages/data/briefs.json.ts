import type { APIRoute } from 'astro';
import { publishedBriefs } from '../../lib/published-briefs';

export const GET: APIRoute = () => Response.json(publishedBriefs());
