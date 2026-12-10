import { sitePath } from '../../lib/site-path';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, BookOpen, Bookmark, CalendarDays, ChevronDown, Clock3, FolderOpen, LibraryBig, List, MessageSquareText } from 'lucide-react';
import { byId, categories, readingLink, samples, tags, type Sample } from './samples';
import { type DeskState } from './state';
import { articleUrl, shortDate as articleDate, type ArticleSummary, type Section } from '../../lib/library';
import AtlasEntry from '../atlas/AtlasEntry';

export type DeskCatalog = {
  articles: ArticleSummary[];
  leadSections: Pick<Section, 'id' | 'title'>[];
};

function shortDate(time: number) {
  const date = new Date(time);
  return [date.getMonth() + 1, date.getDate()].map((value) => String(value).padStart(2, '0')).join('.');
}
const calendar = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long', timeZone: 'Asia/Shanghai' });
function watchDay(notify: () => void) {
  window.addEventListener('focus', notify);
  return () => window.removeEventListener('focus', notify);
}
function Rows({ state, articles, items, notes = [] }: { state: DeskState; articles: ArticleSummary[]; items: Sample[]; notes?: typeof state.notes[string][] }) {
  return <div className="library-rows">
    {articles.map((article) => <a className="library-row" key={'card-' + article.id} href={articleUrl(article.id)}>
      <time dateTime={article.updated}>{articleDate(article.updated)}</time><div><small className="reading-label"><span className="category-dot" />{article.topic}</small>
      <h3>{article.title}</h3><p>{article.summary}</p></div></a>)}
    {notes.map((note) => <a className="library-row" key={'note-' + note.article} href={'#note/' + note.article}>
      <time>{shortDate(note.at)}</time><div><small className="reading-label"><span className="category-dot" />我的手记</small><h3>{note.title}</h3><p>{note.body}</p></div></a>)}
    {items.map((sample) => <a className="library-row" key={sample.id} href={readingLink(sample, state.progress[sample.id]?.section)}>
      <time>{sample.date}</time><div><small className="reading-label"><span className="category-dot" />{sample.category}{sample.tags[0] && <span className="sample-label">{sample.tags[0]}</span>}<span className="sample-label">示例</span></small>
      <h3>{sample.title}</h3><p>{sample.intro}</p></div></a>)}
  </div>;
}
export function LibraryPage({ state, articles }: { state: DeskState; articles: ArticleSummary[] }) {
  const [filter, setFilter] = useState('全部');
  const [menu, setMenu] = useState<'closed' | 'hover' | 'pinned'>('closed');
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (menu === 'closed') return;
    const dismiss = (event: PointerEvent) => { if (!picker.current?.contains(event.target as Node)) setMenu('closed'); };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [menu]);
  const match = (article: Sample) => filter === '全部' || article.category === filter || article.tags.includes(filter);
  const items = samples.filter((sample) => sample.inLibrary && match(sample));
  const listed = articles.filter((article) => filter === '全部' || article.topic === filter);
  const topics = new Set([...categories, ...articles.map((article) => article.topic), ...tags]);
  const notes = Object.values(state.notes).filter((note) => match(byId.get(note.article)!)).sort((a, b) => b.at - a.at);
  return <div className="page"><div className="page-title"><h1>我的知识库</h1></div>
    <div className="library-bar"><div className="category-picker" ref={picker}
      onPointerEnter={(event) => { if (event.pointerType === 'mouse' && menu === 'closed') setMenu('hover'); }}
      onPointerLeave={() => { if (menu === 'hover') setMenu('closed'); }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setMenu('closed'); }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') { setMenu('closed'); trigger.current?.focus(); }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault(); setMenu('pinned');
          const target = event.target;
          requestAnimationFrame(() => {
            const options = Array.from(picker.current?.querySelectorAll<HTMLButtonElement>('.category-options button') || []);
            const at = options.findIndex((item) => item === target);
            options[at < 0 ? (event.key === 'ArrowDown' ? 0 : options.length - 1) : (at + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length]?.focus();
          });
        }
      }}>
      <button className="category-trigger" ref={trigger} aria-expanded={menu !== 'closed'} aria-controls="library-options"
        onClick={() => setMenu(menu === 'pinned' ? 'closed' : 'pinned')}>{filter}<ChevronDown size={14} /></button>
      {menu !== 'closed' && <div className="category-options" id="library-options" role="group" aria-label="分类与标签">
        {['全部', ...topics].map((item) => <button key={item} type="button" aria-pressed={filter === item}
          className={item === tags[0] ? 'start-tags' : undefined} onClick={() => { setFilter(item); setMenu('closed'); trigger.current?.focus(); }}>{item}</button>)}</div>}
    </div></div>
    <Rows state={state} articles={listed} items={items} notes={notes} />{!listed.length && !items.length && !notes.length && <p className="empty-line">这个分类下还没有手记。</p>}
    <a className="archive-link" href={sitePath('/learn/')}><FolderOpen size={16} />打开完整知识库</a></div>;
}
export function Home({ state, catalog }: { state: DeskState; catalog: DeskCatalog }) {
  const ongoing = Object.entries(state.progress).filter(([id, item]) => byId.has(id) && !item.finished).sort((a, b) => b[1].at - a[1].at);
  const starter = samples.find((entry) => !state.progress[entry.id]?.finished);
  const sample = ongoing.length ? byId.get(ongoing[0][0]) : starter;
  const current = sample && state.progress[sample.id];
  const active = sample?.passages.find((section) => section.id === current?.section) || sample?.passages[0];
  const latest = catalog.articles[0];
  const feature = latest && !ongoing.length ? {
    label: '最新文章', title: latest.title, description: latest.summary, category: latest.topic,
    href: articleUrl(latest.id), action: '阅读全文', outline: '开篇目录',
    sections: catalog.leadSections.map((section) => ({ title: section.title, href: articleUrl(latest.id, false, section.id) })),
  } : sample && active ? {
    label: current ? '继续阅读' : '示例导读', title: sample.title, description: current ? '上次读到「' + active.title + '」' : sample.intro,
    category: sample.category + (current ? ' · 示例' : ''), href: readingLink(sample, active.id),
    action: current ? '继续读' : '开始阅读', outline: '篇内目录',
    sections: sample.passages.map((section) => ({ title: section.title, href: readingLink(sample, section.id) })),
  } : null;
  const notes = Object.values(state.notes).sort((a, b) => b.at - a.at);
  const recent = state.clips.slice(0, 3);
  const date = useSyncExternalStore(watchDay, () => calendar.format(new Date()), () => '');
  return <div className="page home-page">
    <div className="page-title"><h1>学习首页</h1><time className="today"><CalendarDays size={15} />{date}</time></div>
    <AtlasEntry />
    {feature ? <section className="feature-reading">
      <div className="feature-copy"><div className="feature-label"><Bookmark size={15} strokeWidth={1.9} />{feature.label}</div>
        <h2><a href={feature.href}>{feature.title}</a></h2><p>{feature.description}</p>
        <div className="feature-actions"><a className="primary" href={feature.href}>{feature.action}<ArrowRight size={16} /></a>
        <small>{feature.category}</small></div></div>
      {feature.sections.length > 0 && <div className="feature-outline"><h3><List size={15} />{feature.outline}</h3>
        <ol>{feature.sections.map((section, i) => <li key={section.href}><a className={feature.href === section.href ? 'at-section' : undefined} href={section.href}>
        <span>{String(i + 1).padStart(2, '0')}</span>{section.title}</a></li>)}</ol></div>}
    </section> : <p className="empty-line"><BookOpen size={18} />三篇示例都读完了。<a href="#library">回顾我的知识库</a></p>}
    <section className="queue"><div className="section-title"><h2><Clock3 />还没读完</h2></div>
      {ongoing.length > 1 ? ongoing.slice(1).map(([id, pos]) => {
        const sample = byId.get(id)!;
        return <a className="queue-row" key={id} href={readingLink(sample, pos.section)}><span>{sample.title}</span><small>第 {sample.passages.findIndex((p) => p.id === pos.section) + 1} 节 <span aria-hidden="true">›</span></small></a>;
      }) : <p className="empty-line">{current ? '其余文章暂时没有阅读进度。' : '打开过、还没读完的文章会留在这里。'}</p>}
    </section>
    <div className="home-columns"><section><div className="section-title"><h2><LibraryBig />我的知识库</h2><a href="#library">查看全部 <ArrowRight size={14} /></a></div>
      <Rows state={state} articles={catalog.articles.slice(0, 1)} notes={notes.slice(0, 3)}
        items={samples.filter((s) => s.inLibrary).slice(0, Math.max(0, 3 - notes.length - (latest ? 1 : 0)))} />
    </section><section className="recent"><div className="section-title"><h2><MessageSquareText />最近随记</h2></div>
      {recent.length ? recent.map((clip) => {
        const article = byId.get(clip.article)!;
        return <a className="recent-entry" key={clip.id} href={readingLink(article, clip.section)}><p>{clip.thought}</p><small>摘自《{article.title}》</small></a>;
      }) : <div className="recent-empty"><p>还没有随记</p><small>阅读时选中一句话，就能在原段旁写下想法。</small></div>}
    </section></div>
  </div>;
}
