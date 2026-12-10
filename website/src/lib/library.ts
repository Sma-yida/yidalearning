import { sitePath } from './site-path';
export type Section = {
  id: string;
  title: string;
  time: string | null;
  markdown: string;
};

export type Review = {
  question: string;
  answers: { label: string; markdown: string }[];
};

export type Relation = { id: string; reason: string };

export type Article = {
  id: string;
  title: string;
  topic: string;
  updated: string;
  summary: string;
  intro: string;
  sections: Section[];
  related: Relation[];
  review: Review | null;
  reviewed?: string | null;
};

export type ArticleSummary = Pick<Article, 'id' | 'title' | 'topic' | 'updated' | 'summary' | 'reviewed'>;
export type Collection = {
  id: string;
  title: string;
  description: string;
  cover: string;
  coverAlt: string;
  steps: { id: string; label: string; reason: string }[];
};

export type Library = { articles: Article[]; collections: Collection[] };
export type ReadingPosition = { id: string; section: string };
export type LinkedArticle = { id: string; title: string; reason: string };

export function articleConnections(article: Article, articles: Article[]) {
  const titles = new Map(articles.map((entry) => [entry.id, entry.title]));
  const outgoing = article.related.flatMap(({ id, reason }) => {
    const title = titles.get(id);
    return title ? [{ id, title, reason }] : [];
  });
  const incoming = articles.flatMap((entry) => {
    const link = entry.related.find(({ id }) => id === article.id);
    return link ? [{ id: entry.id, title: entry.title, reason: link.reason }] : [];
  });
  return { outgoing, incoming };
}

export function nextInCollection(article: Article, library: Library): LinkedArticle | null {
  for (const route of library.collections) {
    const index = route.steps.findIndex(({ id }) => id === article.id);
    if (index < 0) continue;
    const next = route.steps[index + 1];
    const title = next && library.articles.find(({ id }) => id === next.id)?.title;
    if (title) return { id: next.id, title, reason: next.reason };
  }
  return null;
}

export function articleUrl(id: string, local = false, section = '') {
  const path = local ? sitePath('/learn/?card=' + id) : sitePath('/articles/' + id + '/');
  return section ? path + '#' + encodeURIComponent(section) : path;
}

export function categoryUrl(topic: string, local = false) {
  return local ? sitePath('/learn/?topic=' + encodeURIComponent(topic)) : sitePath('/categories/' + encodeURIComponent(topic) + '/');
}

export function collectionUrl(id: string) {
  return sitePath('/collections/' + id + '/');
}

export function topicCounts(articles: ArticleSummary[]) {
  const counts = new Map<string, number>();
  for (const article of articles) counts.set(article.topic, (counts.get(article.topic) ?? 0) + 1);
  return [...counts].sort(([, countA], [, countB]) => countB - countA);
}

export function shortDate(date: string) {
  return date.slice(5).replace('-', '.');
}

export function articleSummary(article: Article): ArticleSummary {
  const { id, title, topic, updated, summary, reviewed } = article;
  return { id, title, topic, updated, summary, reviewed };
}

const POSITION_KEY = 'yida-notes.resume.v1';

export function readPosition(): ReadingPosition | null {
  try {
    const saved = JSON.parse(localStorage.getItem(POSITION_KEY) ?? 'null');
    return saved && typeof saved.id === 'string' && typeof saved.section === 'string' ? saved : null;
  } catch {
    return null;
  }
}

export function savePosition(position: ReadingPosition) {
  try {
    localStorage.setItem(POSITION_KEY, JSON.stringify(position));
  } catch {
    // Reading remains available in browsers that block persistent storage.
  }
}
