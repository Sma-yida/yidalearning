import { useEffect, useMemo, useState } from 'react';
import { Star } from 'lucide-react';
import { buildIndex, channel, editionDate, featured, headings, storyLink, issueLink, updates,
  type Edition, type Entry, type Events, type Review } from '../../lib/briefs';
import { sitePath } from '../../lib/site-path';
import { changeDesk, useDeskState } from './state';

const local = import.meta.env.PUBLIC_LOCAL_DESK;
const endpoint = local ? '/api/briefs' : sitePath('/data/briefs.json');
let cachedIssues: Edition[] | undefined;

export function useBriefs() {
  const [issues, setIssues] = useState(cachedIssues);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let loading = false;
    const controller = new AbortController();
    async function load() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: 'no-cache' });
        if (!response.ok) throw Error('读取失败');
        const data: Edition[] = await response.json();
        if (!Array.isArray(data) || controller.signal.aborted) return;
        cachedIssues = data;
        setIssues(data);
        setError(false);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        loading = false;
      }
    }
    void load();
    const timer = local ? window.setInterval(load, 60_000) : undefined;
    document.addEventListener('visibilitychange', load);
    window.addEventListener('focus', load);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
      document.removeEventListener('visibilitychange', load);
    };
  }, [retry]);
  const events = useMemo(() => buildIndex(issues ?? []), [issues]);
  const latest = issues?.find(issue => local ? issue.kind !== 'monthly' : issue.kind === 'weekly')
    ?? issues?.find(issue => issue.kind !== 'monthly');
  const notice = error
    ? <p className="brief-notice" role="alert">简报暂时无法更新。 <button onClick={() => setRetry(retry + 1)}>重试</button></p>
    : !issues ? <p className="brief-notice" role="status">正在读取 AI 热点…</p> : null;
  const week = issues?.find(i => i.kind === 'weekly');
  return { issues, events, latest, week, notice };
}

export function StarButton({ entry }: { entry: Entry }) {
  const { issue, story } = entry;
  const saved = Boolean(useDeskState().savedStories[story.id]);
  const label = (saved ? '取消收藏' : '收藏并追踪') + ' · ' + story.title;
  function toggle() {
    changeDesk(state => {
      const savedStories = { ...state.savedStories };
      if (savedStories[story.id]) delete savedStories[story.id];
      else savedStories[story.id] = { date: issue.date, kind: issue.kind, seen: issue.date };
      return { ...state, savedStories };
    });
  }
  return <button type="button" className="brief-star" aria-label={label} title={label}
    aria-pressed={saved} onClick={toggle}>
    <Star size={18} strokeWidth={1.65} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
  </button>;
}

export function BriefNav({ events, active, week }: { events: Events; active?: string; week?: Edition }) {
  const saved = useDeskState().savedStories;
  const count = Object.entries(saved).filter(([id, mark]) =>
    updates(events.get(id) ?? []).some(entry => entry.issue.date > mark.seen)).length;
  return <nav className="brief-nav" aria-label="AI 热点导航">
    {active && (!week || local) && <a href={channel} aria-current={active === 'latest' ? 'page' : undefined}>最新</a>}
    {week && <a href={issueLink(week)} aria-current={active === 'weekly' ? 'page' : undefined}>
      {local ? '一周观察' : '周报与各期'}
    </a>}
    <a href={channel + '/saved'} aria-current={active === 'saved' ? 'page' : undefined}>我的收藏
      {count > 0 && <span className="brief-unread"> · {count} 条新进展</span>}</a>
    <a href={channel + '/month'} aria-current={active === 'month' ? 'page' : undefined}>月度回顾</a>
    <a href={channel + '/archive'} aria-current={active === 'archive' ? 'page' : undefined}>往期</a>
  </nav>;
}

export function StoryRow({ entry, lead = false, meta, compact }: {entry: Entry; lead?: boolean; meta?: string; compact?: boolean}) {
  const { story } = entry;
  return <article className={'brief-row' + (lead ? ' brief-lead' : '')}>
    <div className="brief-text">
      {meta && <small>{meta}</small>}
      <h3><a href={storyLink(entry)}>{story.title}</a></h3>
      {!compact && story.summary && <p>{story.summary}</p>}
    </div>
    <StarButton entry={entry} />
  </article>;
}

export function ReviewText({ review, compact = false }: { review: Review; compact?: boolean }) {
  const [first, ...rest] = review.overview.trim().split(/\n\s*\n/);
  const body = <>
    {rest.map((part, i) => <p key={i}>{part}</p>)}
    <p className="brief-outlook"><b>我的预测</b>{review.outlook}</p>
  </>;
  return <section className="brief-review">
    <h2>{review.title}</h2>
    <p>{first}</p>
    {compact ? <details>
      <summary><span>展开本周分析与预测</span><span>收起周报</span></summary>
      {body}
    </details> : body}
  </section>;
}

export default function BriefPanel() {
  const { latest, events, notice, week } = useBriefs();
  const stories = latest ? featured(latest) : [];
  if (!latest || !stories.length) return notice;
  const review = latest.kind === 'weekly' ? latest.review : undefined;
  const side = stories.slice(review ? 0 : 1, review ? 3 : 4);
  const rest = stories.slice(review ? 3 : 4);
  const title = headings[latest.kind];
  return <section className="brief-panel" aria-label={title}>
    {notice}
    <div className="brief-bar">
      <h2>{title}<time dateTime={latest.date}>{editionDate(latest)} · {stories.length} 条</time></h2>
      <BriefNav events={events} week={week} />
    </div>
    <div className={'brief-hero' + (side.length ? '' : ' brief-single')}>
      {review ? <ReviewText key={latest.date} review={review} compact /> : <StoryRow entry={stories[0]} lead />}
      {side.length > 0 && <div className="brief-support">
        {side.map(entry => <StoryRow key={entry.story.id} entry={entry} />)}
      </div>}
    </div>
    {rest.length > 0 && <div className="brief-headlines">
      {rest.map(entry => <StoryRow key={entry.story.id} entry={entry} compact />)}
    </div>}
  </section>;
}
