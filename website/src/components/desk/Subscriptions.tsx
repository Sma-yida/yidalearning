import { useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, List, Plus, Rss } from 'lucide-react';
import { byId, feedSamples, readingLink } from './samples';
import { changeDesk, type DeskState } from './state';
import Reader from './Reader';

let listPosition = 0;
export default function Subscriptions({ state, path }: { state: DeskState; path: string[] }) {
  const article = feedSamples.find((item) => item.id === path[1]);
  const showingList = path[1] === 'list';
  const active = article ?? feedSamples.find((item) => item.id === state.feedArticle) ?? feedSamples[0];
  const section = active.passages.find((item) => item.id === path[2]) ?? active.passages.find((item) => item.id === state.progress[active.id]?.section) ?? active.passages[0];
  const [managing, setManaging] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!list.current) return;
    list.current.scrollTop = listPosition;
    if (showingList && matchMedia('(max-width: 760px)').matches)
      list.current.querySelector('.picked')?.scrollIntoView({ block: 'nearest' });
  }, [showingList]);
  function toggle() {
    changeDesk((current) => ({ ...current, subscribed: !current.subscribed }));
    setManaging(false); location.hash = '#feed/example';
  }
  const pane = !state.subscribed || (!article && !showingList) ? 'sources' : article ? 'reading' : 'listing';
  return <div className={'feeds pane-' + pane}>
    <section className="feed-sources"><div className="pane-header"><h2>订阅源</h2><button className="icon-button" aria-expanded={managing} aria-label="管理订阅源" onClick={() => setManaging(!managing)}><Plus size={18} /></button></div>
      {(managing || !state.subscribed) && <div className="source-picker"><strong>学习资料 · 示例源</strong><small>2 篇示例导读</small><button className="outlined" onClick={toggle}>{state.subscribed ? '取消订阅' : '添加示例订阅'}</button></div>}
      {state.subscribed && <a className="source-row" href="#feed/list"><Rss size={17} /><span>学习资料<small>示例源</small></span><ChevronRight size={15} /></a>}
    </section>
    <section className="feed-list"><a className="mobile-back" href="#feed/example"><ChevronLeft size={15} />订阅源</a>
      <div className="pane-header"><h2>文章</h2><small>{state.subscribed ? 2 : 0} 篇</small></div>
      <div className="feed-scroll" ref={list} onScroll={(event) => { if (event.currentTarget.clientHeight) listPosition = event.currentTarget.scrollTop; }}>
      {state.subscribed && feedSamples.map((item) => <a key={item.id} className={'feed-item' + ((article?.id || state.feedArticle) === item.id ? ' picked' : '')}
        href={readingLink(item, state.progress[item.id]?.section, true)}><small>{item.category} · 示例 {state.progress[item.id]?.finished && <Check size={13} />}</small>
        <h3>{item.title}</h3><p>{item.intro}</p></a>)}</div>
    </section>
    <section className="feed-content"><a className="mobile-back" href="#feed/list"><ChevronLeft size={15} />文章列表</a>
      {state.subscribed && article && byId.has(article.id) ? <Reader key={active.id + '/' + section.id} article={active} section={section} feed state={state} />
        : <div className="feed-empty"><List size={24} /><p>{state.subscribed ? '选一篇文章，开始阅读。' : '添加示例订阅后，在这里阅读。'}</p></div>}
    </section>
  </div>;
}
