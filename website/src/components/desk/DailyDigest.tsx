import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { channel, editionDate, favoriteUpdates, featured, headings, isDay, issueLink,
  latestStories, monday, monthlyPicks, shortDay, storyLink, updates,
  type Edition, type Entry, type Events } from '../../lib/briefs';
import { sitePath } from '../../lib/site-path';
import Markdown from '../Markdown';
import { changeDesk, useDeskState } from './state';
import { BriefNav, StarButton, StoryRow, useBriefs } from './BriefPanel';

function Original({ day }: { day: string }) {
  const [text, setText] = useState('');
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const path = import.meta.env.PUBLIC_LOCAL_DESK
      ? '/api/x-digests?date=' + day : sitePath('/data/digests/' + day + '.json');
    setError(false);
    fetch(path, { signal: controller.signal, cache: 'no-cache' })
      .then(response => {
        if (!response.ok) throw Error();
        return response.json();
      })
      .then(data => setText(data.issue.markdown))
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [day, attempt]);
  if (error) return <p role="alert">原文暂时无法读取。<button onClick={() => retry(attempt + 1)}>重试</button></p>;
  return text ? <Markdown className="digest-prose" text={text} /> : <p role="status">正在读取原文…</p>;
}

function Editions({ issues }: { issues: Edition[] }) {
  return <div className="brief-editions">
    {issues.map(issue => <a key={issueLink(issue)} href={issueLink(issue)}>
      <time dateTime={issue.date}>{shortDay(issue.date)}</time>
      <span>{issue.kind === 'weekly' ? '周报 · ' : ''}{featured(issue)[0]?.story.title || '简报原文'}</span>
      <ChevronRight size={14} />
    </a>)}
  </div>;
}

function IssueView({ issue, issues }: { issue: Edition; issues: Edition[] }) {
  const [original, setOriginal] = useState(false);
  const items = featured(issue);
  const weekly = issue.kind === 'weekly';
  const days = weekly ? issues.filter(i => isDay(i) && i.date >= monday(issue.date) && i.date < issue.date) : [];
  return <>
    <div className="brief-select-row">
      <h1>{headings[issue.kind]}</h1>
      <select aria-label="选择简报日期" value={issueLink(issue)} onChange={e => { location.hash = e.target.value; }}>
        {issues.filter(i => i.kind !== 'monthly').map(i =>
          <option key={issueLink(i)} value={issueLink(i)}>{i.date} · {headings[i.kind]}</option>)}
      </select>
    </div>
    {weekly && <p className="brief-caption">{editionDate(issue)}</p>}
    {items.map((entry, index) => <StoryRow entry={entry} key={entry.story.id} lead={index === 0} meta={entry.story.label} />)}
    {weekly && days.length > 0 && <details className="brief-fold">
      <summary>本周各期 · {days.length}</summary>
      <Editions issues={days} />
    </details>}
    {issue.legacy && (items.length ? <details className="brief-fold" onToggle={e => setOriginal(e.currentTarget.open)}>
      <summary>查看当期完整原文</summary>
      {original && <Original day={issue.date} />}
    </details> : <Original day={issue.date} />)}
  </>;
}

function StoryView({ entry, events }: { entry: Entry; events: Events }) {
  const { story, issue } = entry;
  const mark = useDeskState().savedStories[story.id];
  useEffect(() => {
    if (!mark || mark.seen >= issue.date) return;
    changeDesk(state => ({
      ...state, savedStories: { ...state.savedStories, [story.id]: { ...mark, seen: issue.date } },
    }));
  }, [story.id, issue.date, mark]);
  const history = (events.get(story.id) ?? []).filter(item =>
    item.story !== story && (!item.story.repeat || item.issue.date === mark?.date));
  const related = (story.related ?? []).flatMap(id =>
    (events.get(id) ?? []).filter(item => item.issue.date <= issue.date && isDay(item.issue)).slice(0, 1));
  return <article className="brief-story">
    <a className="brief-issue-link" href={issueLink(issue)}>{headings[issue.kind]} · {issue.date}</a>
    <div className="brief-select-row"><h1>{story.title}</h1><StarButton entry={entry} /></div>
    {story.label && <small>{story.label}</small>}
    {story.summary && !story.detail.startsWith(story.summary) && <p className="brief-intro">{story.summary}</p>}
    <Markdown text={story.detail} className="digest-prose" />
    {history.length > 0 && <section><h2>这件事的进展</h2>
      {history.map(item => <a className="brief-history" href={storyLink(item)} key={storyLink(item)}>
        <span>{item.issue.date} · {item.issue.kind === mark?.kind && mark.date === item.issue.date ? '收藏原文' : headings[item.issue.kind]}</span>
        <strong>{item.story.title}</strong>
      </a>)}
    </section>}
    {related.length > 0 && <section><h2>相关报道</h2>
      {related.map(item => <StoryRow entry={item} key={item.story.id} meta={item.issue.date} />)}
    </section>}
  </article>;
}

function Favorites({ events }: { events: Events }) {
  const saved = useDeskState().savedStories;
  const rows = Object.entries(saved).flatMap(([id, bookmark]) => {
    const history = events.get(id) ?? [];
    const original = history.find(item => item.issue.date === bookmark.date && item.issue.kind === bookmark.kind);
    const latest = updates(history).find(item => item.issue.date > bookmark.date) ?? original ?? history[0];
    if (!latest) return [];
    return [{ latest, original, unread: latest.issue.date > bookmark.seen }];
  }).sort((a, b) => b.latest.issue.date.localeCompare(a.latest.issue.date));
  return <>
    <h1>我的收藏</h1>
    <p className="brief-caption">保存在当前浏览器。新报道会接在同一件事下。</p>
    {!rows.length && <p className="brief-notice">点亮新闻旁的星标，在这里跟进后续。<a href={channel}>去看精选 →</a></p>}
    {rows.map(({ latest, original, unread }) => <div className="brief-saved" key={latest.story.id}>
      <StoryRow entry={latest} meta={(unread ? '有进展 · ' : '') + latest.issue.date} />
      {original && latest !== original && <a href={storyLink(original)}>回看 {original.issue.date} 收藏的原文 →</a>}
    </div>)}
  </>;
}

function MonthPicker({ issues, month, view }: { issues: Edition[]; month: string; view: string }) {
  const months = [...new Set(issues.map(i => i.date.slice(0, 7)))];
  return <select aria-label="选择月份" value={month} onChange={e => { location.hash = channel + '/' + view + '/' + e.target.value; }}>
    {months.map(m => <option key={m} value={m}>{m.slice(0, 4)} 年 {Number(m.slice(5))} 月</option>)}
  </select>;
}

function MonthView({ issues, events, month, view }: { issues: Edition[]; events: Events; month: string; view: string }) {
  const saved = useDeskState().savedStories;
  const [limit, setLimit] = useState(8);
  const dates = issues.filter(i => i.date.startsWith(month));
  const archive = view === 'archive';
  const final = dates.some(i => i.kind === 'monthly');
  const items = archive ? latestStories(events, month) : monthlyPicks(issues, month);
  const included = new Set(items.map(item => item.story.id));
  const followups = favoriteUpdates(saved, events, month).filter(item => !included.has(item.story.id));
  const editions = dates.filter(i => i.kind !== 'monthly');
  return <>
    <div className="brief-select-row">
      <h1>{archive ? '往期热点' : '月度回顾'}</h1><MonthPicker issues={issues} month={month} view={view} />
    </div>
    {archive && <details className="brief-fold"><summary>按日期找原文 · {editions.length} 期</summary>
      <Editions issues={editions} /></details>}
    <h2 className="brief-subtitle">{archive ? '按事件回看' : final ? '这个月，哪些事值得记住？' : '本月精选速览'}</h2>
    {items.slice(0, archive ? limit : items.length).map(entry => <StoryRow entry={entry} key={entry.story.id}
      meta={archive ? entry.issue.date + (updates(events.get(entry.story.id) ?? []).length > 1 ? ' · 有历史进展' : '') : entry.story.label} />)}
    {archive && items.length > limit &&
      <button className="brief-all" onClick={() => setLimit(limit + 8)}>再看 {Math.min(8, items.length - limit)} 件旧闻</button>}
    {!archive && followups.length > 0 && <>
      <h2 className="brief-subtitle">我的收藏进展</h2>
      {followups.map(entry => <StoryRow entry={entry} key={entry.story.id} meta={entry.issue.date} />)}
    </>}
    {!archive && <a className="brief-all" href={channel + '/archive/' + month}>回看当月各期 →</a>}
  </>;
}

export default function DailyDigest({ route }: { route: string[] }) {
  const { latest, issues, events, notice } = useBriefs();
  const [view, key, day, kind] = route;
  const active = ['saved', 'archive', 'month'].includes(view) ? view : 'latest';
  function content() {
    if (!issues) return null;
    if (!latest) return <p>第一期简报同步后会出现在这里。</p>;
    if (view === 'saved') return <Favorites events={events} />;
    if (view === 'month' || view === 'archive') {
      const month = key ?? latest.date.slice(0, 7);
      if (issues.some(i => i.date.startsWith(month) && month.length === 7))
        return <MonthView issues={issues} events={events} month={month} view={view} />;
    } else if (view === 'story') {
      const entry = events.get(key)?.find(item => item.issue.date === day && item.issue.kind === kind);
      if (entry) return <StoryView entry={entry} events={events} />;
    } else {
      const issue = !view ? latest : issues.find(i =>
        view === 'weekly' ? i.kind === 'weekly' && i.date === key : isDay(i) && i.date === view);
      if (issue) return <IssueView issue={issue} issues={issues} />;
    }
    return <p className="brief-notice">找不到这份简报。<a href={channel + '/archive'}>查看往期 →</a></p>;
  }
  return <div className="page daily-page">
    <div className="brief-bar">
      <a className="back-text" href="#home"><ArrowLeft size={15} /> 学习首页</a>
      <BriefNav events={events} active={active} />
    </div>
    {notice}{content()}
  </div>;
}
