import { sitePath } from '../lib/site-path';
import { categoryUrl, topicCounts, type ArticleSummary } from '../lib/library';

export default function TopicNav({ articles, active, local = false }: {
  articles: ArticleSummary[];
  active?: string;
  local?: boolean;
}) {
  return (
    <nav className="topic-nav" aria-label="文章分类">
      <a href={local ? sitePath('/learn/') : sitePath('/#articles')} aria-current={active ? undefined : 'page'}>全部</a>
      {topicCounts(articles).map(([topic]) => (
        <a key={topic} href={categoryUrl(topic, local)} aria-current={topic === active ? 'page' : undefined}>{topic}</a>
      ))}
    </nav>
  );
}
