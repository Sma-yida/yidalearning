import type { APIRoute } from 'astro';

export function getStaticPaths() {
  const files = import.meta.glob<string>('../../../../../briefs/x/*.md', { query: '?raw', import: 'default', eager: true });
  const issues = new Map(Object.entries(files).flatMap(([path, markdown]) => {
    const date = path.match(/\/(\d{4}-\d{2}-\d{2})\.md$/)?.[1];
    return date ? [[date, { date, markdown }] as const] : [];
  }));
  const dates = [...issues.keys()].sort().reverse();
  return ['latest', ...dates].map((edition) => ({
    params: { edition }, props: { dates, issue: issues.get(edition === 'latest' ? dates[0] : edition) ?? null },
  }));
}

export const GET: APIRoute = ({ props }) => Response.json(props);
