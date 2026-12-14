import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { channel, editionDate, favoriteUpdates, featured, headings, isDay, issueLink,
  latestStories, monday, monthlyPicks, shortDay, storyLink, updates,
  type Edition, type Entry, type Events } from '../../lib/briefs';
import Markdown from '../Markdown';
import { changeDesk, useDeskState } from './state';
import { BriefNav, ReviewText, StarButton, StoryRow, useBriefs } from './BriefPanel';

function Editions({ issues }: { issues: Edition[] }) {
  return <div className="brief-editions">
    {issues.map(issue => <a key={issueLink(issue)} href={issueLink(issue)}>
      <time dateTime={issue.date}>{shortDay(issue.date)}</time>
      <span>{issue.kind === 'weekly' ? '周报 · ' : ''}{issue.review?.title ?? featured(issue)[0]?.story.title}</span>
      <ChevronRight size={14} />
    </a>)}
  </div>;
}

function IssueView({ issue, issues }: { issue: Edition; issues: Edition[] }) {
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
    {issue.review && <ReviewText review={issue.review} />}
    {weekly && <h2 className="brief-subtitle">本周事件详读</h2>}
    {items.map((entry, index) => <StoryRow entry={entry} key={entry.story.id} lead={!weekly && index === 0} />)}
    {weekly && days.length > 0 && <details className="brief-fold">
      <summary>本周各期 · {days.length}</summary>
      <Editions issues={days} />
    </details>}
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
  const related = (story.related ?? []).flatMap(id => {
    const entries = (events.get(id) ?? []).filter(item => item.issue.date <= issue.date);
    const best = entries.find(item => item.story.judgment) ?? entries[0];
    return best ? [best] : [];
  });
  return <article className="brief-story">
    <a className="brief-issue-link" href={issueLink(issue)}>{headings[issue.kind]} · {issue.date}</a>
    <div className="brief-select-row"><h1>{story.title}</h1><StarButton entry={entry} /></div>
    {story.summary && !story.detail.startsWith(story.summary) && <p className="brief-intro">{story.summary}</p>}
    <Markdown text={story.detail} className="digest-prose" />
    {story.judgment && <section className="brief-verdict">
      <h2>我的判断</h2>
      <p>{story.judgment}</p>
      {story.watch && <p><b>接着看</b>{story.watch}</p>}
    </section>}
    {story.sources && <footer className="brief-sources" aria-label="原始资料">
      {story.sources.map(({ name, url }) =>
        <a key={url} href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a>)}
    </footer>}
    {history.length > 0 && <section><h2>这件事的来龙去脉</h2>
      {history.map(item => <a className="brief-history" href={storyLink(item)} key={storyLink(item)}>
        <span>{item.issue.date} · {item.issue.kind === mark?.kind && mark.date === item.issue.date ? '收藏时的报道' : headings[item.issue.kind]}</span>
        <strong>{item.story.title}</strong>
        <p>{item.story.summary}</p>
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
      {original && latest !== original && <a href={storyLink(original)}>回看 {original.issue.date} 收藏的报道 →</a>}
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
  const final = dates.find(i => i.kind === 'monthly');
  const asOf = final ?? dates.find(i => i.month);
  const review = final?.review ?? asOf?.month;
  const items = archive ? latestStories(events, month) : monthlyPicks(issues, month);
  const followups = favoriteUpdates(saved, events, month).map(latest =>
    final ? items.find(item => item.story.id === latest.story.id) ?? latest : latest);
  const tracked = new Set(followups.map(entry => entry.story.id));
  const picks = archive ? items : items.filter(entry => !tracked.has(entry.story.id));
  const editions = dates.filter(i => i.kind !== 'monthly');
  return <>
    <div className="brief-select-row">
      <h1>{archive ? '往期热点' : '月度回顾'}</h1><MonthPicker issues={issues} month={month} view={view} />
    </div>
    {archive && <details className="brief-fold"><summary>按日期回看 · {editions.length} 期</summary>
      <Editions issues={editions} /></details>}
    {!archive && review && asOf && <>
      <p className="brief-caption">{final ? '全月回顾' : '截至 ' + shortDay(asOf.date)}</p>
      <ReviewText review={review} />
    </>}
    {picks.length > 0 && <h2 className="brief-subtitle">{archive ? '按事件回看' : '本月值得记住的事'}</h2>}
    {picks.slice(0, archive ? limit : picks.length).map(entry => <StoryRow entry={entry} key={entry.story.id}
      meta={archive ? entry.issue.date + (updates(events.get(entry.story.id) ?? []).length > 1 ? ' · 有历史进展' : '') : undefined} />)}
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
  const { latest, issues, events, notice, week } = useBriefs();
  const [view, key, day, kind] = route;
  const active = !view ? 'latest' : view;
  function content() {
    if (!issues) return null;
    if (!latest) return <p>第一期简报同步后会出现在这里。</p>;
    if (view === 'saved') return <Favorites events={events} />;
    if (view === 'month' || view === 'archive') {
      const month = key ?? latest.date.slice(0, 7);
      if (issues.some(i => i.date.startsWith(month) && month.length === 7))
        return <MonthView key={month + view} issues={issues} events={events} month={month} view={view} />;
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
      <BriefNav events={events} week={week} active={active} />
    </div>
    {notice}{content()}
  </div>;
}
