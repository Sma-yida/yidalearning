import { sitePath } from '../lib/site-path';
import { Check, ChevronRight, Lightbulb } from 'lucide-react';
import { useState } from 'react';
import { articleUrl, type Article, type Library } from '../lib/library';
import Markdown from './Markdown';

export default function ReviewSession({ library, requested, topic, collection, onReviewed }: {
  library: Library;
  requested: string | null;
  topic: string | null;
  collection: string | null;
  onReviewed: (id: string, date: string) => void;
}) {
  const route = library.collections.find(({ id }) => id === collection);
  const queue = library.articles.filter((article) => article.review
    && (!topic || article.topic === topic)
    && (!route || route.steps.some(({ id }) => id === article.id)));
  queue.sort((a, b) => {
    if (!a.reviewed && !b.reviewed) return b.updated.localeCompare(a.updated);
    if (!a.reviewed) return -1;
    if (!b.reviewed) return 1;
    return a.reviewed.localeCompare(b.reviewed);
  });

  const [cardId, setCardId] = useState(requested || queue[0]?.id);
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [completion, setCompletion] = useState('');
  const [finished, setFinished] = useState<string[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [error, setError] = useState('');
  const article = queue.find(({ id }) => id === cardId);
  const next = queue.find(({ id }) => id !== cardId && !finished.includes(id) && !skipped.includes(id));

  async function complete(current: Article) {
    if (!revealed || saving || completion) return;
    setSaving(true);
    setError('');
    try {
      let reviewed: string;
      if (import.meta.env.PUBLIC_LOCAL_DESK) {
        const response = await fetch('/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: current.id }),
        });
        const result = await response.json() as { reviewed?: string; error?: string };
        if (!response.ok || !result.reviewed) throw new Error(result.error ?? '暂时无法保存，请重试。');
        reviewed = result.reviewed;
      } else {
        reviewed = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
        localStorage.setItem('yida.review.' + current.id, reviewed);
      }
      setCompletion(reviewed);
      setFinished((items) => [...items, current.id]);
      onReviewed(current.id, reviewed);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '暂时无法保存，请重试。');
    } finally {
      setSaving(false);
    }
  }

  function advance(id: string) {
    if (!completion && cardId) setSkipped((items) => [...items, cardId]);
    setCardId(id);
    setRevealed(false);
    setCompletion('');
    setError('');
  }

  return (
    <div className="review-page">
      <nav className="topic-nav review-scope" aria-label="复习范围">
        <a href={sitePath('/learn/?view=review')} aria-current={!topic && !route ? 'page' : undefined}>全库</a>
        {library.collections.map((item) => (
          <a key={item.id} href={sitePath('/learn/?view=review&collection=' + item.id)} aria-current={item.id === route?.id ? 'page' : undefined}>{item.title}</a>
        ))}
        {topic && <a href={sitePath('/learn/?view=review&topic=' + encodeURIComponent(topic))} aria-current="page">{topic}</a>}
      </nav>
      {article?.review ? (
        <div className="review-card">
          <div className="review-card-meta">
            <span className="section-label"><Lightbulb size={17} aria-hidden="true" />{completion ? '已完成' : article.reviewed ? '再次回顾' : '首次自测'}</span>
            <span>{finished.length} / {queue.length} 已完成</span>
          </div>
          <h2>{article.title}</h2>
          <Markdown className="review-question" text={article.review.question} />
          {!revealed ? (
            <button className="primary-action" type="button" onClick={() => setRevealed(true)}>显示参考答案</button>
          ) : (
            <>
              <div className="review-answer">
                <h3>参考答案</h3>
                {article.review.answers.map(({ markdown }, index) => <Markdown key={index} text={markdown} />)}
              </div>
              <div className="review-actions">
                {completion
                  ? <span className="review-success" role="status"><Check size={18} aria-hidden="true" /> 已记录于 {completion}</span>
                  : <button className="primary-action" type="button" disabled={saving} onClick={() => complete(article)}>{saving ? '正在保存…' : '完成本卡'}</button>}
                {completion && next && <button className="secondary-action" type="button" onClick={() => advance(next.id)}>下一张 <ChevronRight size={16} aria-hidden="true" /></button>}
              </div>
              {error && <p className="error-message" role="alert">{error}</p>}
            </>
          )}
          <div className="review-footer">
            <a href={articleUrl(article.id, true)}>回到文章</a>
            {!completion && next && <button className="plain-button" type="button" onClick={() => advance(next.id)}>跳过</button>}
            {!next && <a href={sitePath('/learn/')}>返回我的学习</a>}
          </div>
        </div>
      ) : (
        <p className="empty-state">{requested ? '这张卡暂时没有可复习的自测。' : '这里还没有可复习的自测题。'} <a href={sitePath('/learn/')}>返回我的学习</a></p>
      )}
    </div>
  );
}
