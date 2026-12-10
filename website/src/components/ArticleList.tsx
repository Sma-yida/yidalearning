import { articleUrl, categoryUrl, shortDate, type ArticleSummary } from '../lib/library';

export default function ArticleList({ articles, local = false }: { articles: ArticleSummary[]; local?: boolean }) {
  if (!articles.length) return <p className="empty-state">这个分类还没有文章。</p>;

  return (
    <div className="article-list">
      {articles.map((article) => (
        <article className="article-row" key={article.id}>
          <div className="article-date">
            <time dateTime={article.updated}>{shortDate(article.updated)} <small>{article.updated.slice(0, 4)}</small></time>
          </div>
          <div className="article-row-main">
            <div className="article-row-meta">
              <a className="category-label" href={categoryUrl(article.topic, local)}>{article.topic}</a>
              {local && article.reviewed && <span className="reviewed-meta">复习于 {article.reviewed}</span>}
            </div>
            <h2><a href={articleUrl(article.id, local)}>{article.title}</a></h2>
            {article.summary && <p>{article.summary}</p>}
          </div>
        </article>
      ))}
    </div>
  );
}
