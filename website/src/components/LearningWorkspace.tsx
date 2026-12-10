import { sitePath } from '../lib/site-path';
import { ArrowUpRight, BookOpen, ChevronRight, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  articleConnections, articleSummary, articleUrl, nextInCollection, readPosition, topicCounts,
  type Library, type ReadingPosition,
} from '../lib/library';
import ArticleList from './ArticleList';
import ArticleReader from './ArticleReader';
import ReviewSession from './ReviewSession';
import TopicNav from './TopicNav';

export default function LearningWorkspace() {
  const [library, setLibrary] = useState<Library | null>(null);
  const [problem, setProblem] = useState('');
  const [position, setPosition] = useState<ReadingPosition | null>(null);
  const [params, setParams] = useState<URLSearchParams | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setParams(new URLSearchParams(location.search));
    setPosition(readPosition());
    let controller: AbortController | undefined;

    async function load() {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      setProblem('');
      try {
        const response = await fetch(import.meta.env.PUBLIC_LOCAL_DESK ? '/api/library' : sitePath('/data/library.json'), { signal: request.signal });
        const result = await response.json() as Library & { error?: string };
        if (!response.ok) throw new Error(result.error ?? '暂时无法打开知识库。');
        if (!import.meta.env.PUBLIC_LOCAL_DESK) {
          for (const article of result.articles) {
            try { article.reviewed = localStorage.getItem('yida.review.' + article.id); } catch { /* Reading works without storage. */ }
          }
        }
        setLibrary(result);
      } catch (error) {
        if (!request.signal.aborted) setProblem(error instanceof Error ? error.message : '暂时无法打开知识库。');
      }
    }

    function resume() {
      if (document.visibilityState === 'visible') {
        setPosition(readPosition());
        void load();
      }
    }
    void load();
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', resume);
    return () => {
      controller?.abort();
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', resume);
    };
  }, [attempt]);

  if (problem && !library) return (
    <section className="page-shell workspace-state">
      <h1>我的学习</h1>
      <p role="alert">{problem}</p>
      <button className="secondary-action" type="button" onClick={() => setAttempt(attempt + 1)}>重新加载</button>
    </section>
  );
  if (!library || !params) return (
    <section className="page-shell workspace-state">
      <h1>我的学习</h1><p role="status">正在打开知识库…</p>
    </section>
  );

  const topic = params.get('topic');
  const cardId = params.get('card');
  const reviews = params.get('view') === 'review';
  const articles = library.articles;

  if (cardId && !reviews) {
    const article = articles.find(({ id }) => id === cardId);
    if (!article) return <section className="page-shell workspace-state"><h1>找不到这张卡</h1><a href={sitePath('/learn/')}>返回我的学习</a></section>;
    return (
      <div className="page-shell">
        <ArticleReader article={article} local {...articleConnections(article, articles)} next={nextInCollection(article, library)} />
      </div>
    );
  }

  function recordReview(id: string, date: string) {
    setLibrary((current) => current && ({
      ...current,
      articles: current.articles.map((article) => article.id === id ? { ...article, reviewed: date } : article),
    }));
  }

  const resume = position && articles.find(({ id }) => id === position.id);
  const chapter = resume && resume.sections.find(({ id }) => id === position.section);
  const starter = articles.find(({ id }) => id === library.collections[0]?.steps[0]?.id) ?? articles[0];
  const unread = articles.filter((article) => article.review && !article.reviewed).length;
  const shown = topic ? articles.filter((article) => article.topic === topic) : articles;

  return (
    <div className="page-shell workspace">
      <div className="workspace-header">
        <div>
          <a className="subtle-link" href={sitePath('/')}>学习首页 <ArrowUpRight size={14} aria-hidden="true" /></a>
          <h1>{reviews ? '复习' : '我的学习'}</h1>
        </div>
        {reviews
          ? <a className="secondary-action" href={sitePath('/learn/')}><BookOpen size={17} aria-hidden="true" /> 知识库</a>
          : <a className="secondary-action" href={sitePath('/learn/?view=review')}><RotateCcw size={17} aria-hidden="true" /> 复习</a>}
      </div>
      {problem && <p className="error-message" role="alert">刷新知识库时遇到问题。{problem}</p>}
      {reviews ? (
        <ReviewSession library={library} requested={cardId} topic={topic} collection={params.get('collection')} onReviewed={recordReview} />
      ) : (
        <>
          {(resume || starter) && (
            <section className="resume-card">
              <div>
                <span className="section-label"><BookOpen size={16} aria-hidden="true" />{resume ? '上次读到' : '从专题开始'}</span>
                <h2>{(resume || starter).title}</h2>
                {chapter && <p>{[chapter.time, chapter.title].filter(Boolean).join('　')}</p>}
              </div>
              <a className="primary-action" href={articleUrl((resume || starter).id, true, resume ? chapter?.id : undefined)}>{resume ? '继续读' : '开始阅读'} <ChevronRight size={18} aria-hidden="true" /></a>
            </section>
          )}
          <div className="section-heading">
            <h2>{topic || '知识库'}</h2>
            <p>{topic ? shown.length + ' 篇文章' : articles.length + ' 篇文章 · ' + topicCounts(articles).length + ' 个主题 · ' + unread + ' 篇待首次自测'}</p>
          </div>
          <TopicNav articles={articles} active={topic ?? undefined} local />
          <ArticleList articles={shown.map(articleSummary)} local />
        </>
      )}
    </div>
  );
}
