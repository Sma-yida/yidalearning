import { articleUrl, type Article } from './library';

export type SearchEntry = {
  href: string;
  title: string;
  heading: string;
  topic: string;
  text: string;
};

function plainText(markdown: string) {
  return markdown
    .replace(/!?\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^[\s#>*+-]+/gm, '')
    .replace(/[\x60*_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildSearchIndex(articles: Article[], local = false): SearchEntry[] {
  return articles.flatMap((article) => {
    const base = { title: article.title, topic: article.topic };
    return [
      { ...base, href: articleUrl(article.id, local), heading: '', text: plainText(article.intro) },
      ...article.sections.map((section) => ({
        ...base,
        href: articleUrl(article.id, local, section.id),
        heading: [section.time, section.title].filter(Boolean).join(' '),
        text: plainText(section.markdown),
      })),
    ];
  });
}

function normalize(value: string) {
  return value.normalize('NFKC').toLowerCase();
}

export function searchArticles(entries: SearchEntry[], query: string) {
  const words = normalize(query.trim()).split(/\s+/).filter(Boolean);
  if (!words.length) return [];

  return entries.flatMap((entry) => {
    const heading = normalize(entry.heading);
    const title = normalize(entry.title);
    const topic = normalize(entry.topic);
    const body = normalize(entry.text);
    const primary = entry.heading ? heading : title + ' ' + topic;
    if (!words.every((word) => (primary + ' ' + title + ' ' + body).includes(word))) return [];
    if (entry.heading && !words.some((word) => (heading + ' ' + body).includes(word))) return [];
    const score = words.reduce((total, word) => total + (primary.includes(word) ? 8 : 0) + (body.includes(word) ? 3 : 0), 0);
    const match = words.map((word) => body.indexOf(word)).filter((index) => index >= 0);
    const start = match.length ? Math.max(0, Math.min(...match) - 32) : 0;
    const end = start + 108;
    const snippet = (start ? '…' : '') + entry.text.slice(start, end) + (entry.text.length > end ? '…' : '');
    return [{ ...entry, score, snippet }];
  }).sort((first, second) => second.score - first.score).slice(0, 16);
}
