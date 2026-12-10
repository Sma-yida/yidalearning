import { sitePath } from '../../lib/site-path';
import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { BookOpen, ChevronRight, Home as HomeIcon, LibraryBig, Monitor, Network, Rss, Search, X } from 'lucide-react';
import { byId, readingLink, samples } from './samples';
import { isSessionOnly, useDeskState, type DeskState } from './state';
import Reader from './Reader';
import { Composer, NotePage } from './Notes';
import { Home, LibraryPage, type DeskCatalog } from './Shelves';
import { articleUrl, type ArticleSummary } from '../../lib/library';
import { searchArticles, type SearchEntry } from '../../lib/search';
import Subscriptions from './Subscriptions';
import { SiteSubscriptions, SubscriptionNav } from './SiteSubscriptions';
const DailyDigest = lazy(() => import('./DailyDigest'));
const ModelAtlas = lazy(() => import('../atlas/ModelAtlas'));

function listen(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}
const nav = [{ id: 'home', label: '首页', icon: HomeIcon }, { id: 'models', label: '模型图鉴', icon: Network }, { id: 'library', label: '我的知识库', icon: LibraryBig }, { id: 'feed', label: '订阅', icon: Rss }];

function DeskSearch({ state, articles }: { state: DeskState; articles: ArticleSummary[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [term, setTerm] = useState('');
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const indexRequested = useRef(false);
  const open = useCallback(() => {
    setTerm('');
    if (!dialog.current?.open) dialog.current?.showModal();
    if (indexRequested.current) return;
    indexRequested.current = true;
    fetch(sitePath('/search-index.json'))
      .then((response) => {
        if (!response.ok) throw new Error('Search index unavailable');
        return response.json() as Promise<SearchEntry[]>;
      })
      .then(setIndex)
      .catch(() => { indexRequested.current = false; });
  }, []);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); if (dialog.current?.open) dialog.current.close(); else open();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [open]);
  const query = term.trim().toLocaleLowerCase();
  const results = index && query
    ? searchArticles(index, query).map((entry) => ({ label: entry.title, hint: entry.heading || entry.topic, href: entry.href }))
    : articles.filter((article) => (article.title + article.topic + article.summary).toLocaleLowerCase().includes(query))
      .map((article) => ({ label: article.title, hint: article.topic, href: articleUrl(article.id) }));
  results.push(...samples.flatMap((sample) => {
    const part = query ? sample.passages.find((p) => (p.title + p.text).toLocaleLowerCase().includes(query)) : undefined;
    if (query && !part && !(sample.title + sample.category + sample.tags.join('')).toLocaleLowerCase().includes(query)) return [];
    return [{ label: sample.title, hint: part?.title || sample.category + ' · 示例', href: readingLink(sample, part?.id || state.progress[sample.id]?.section) }];
  }));
  for (const note of Object.values(state.notes)) {
    if ((note.title + note.body).toLocaleLowerCase().includes(query)) results.unshift({ label: note.title, hint: '我的手记', href: '#note/' + note.article });
  }
  for (const clip of state.clips) {
    if (query && (clip.thought + clip.quote).toLocaleLowerCase().includes(query)) results.push({ label: clip.thought, hint: '我的随记', href: readingLink(byId.get(clip.article)!, clip.section) });
  }
  return <><button className="search-open" aria-label="搜索手记和文章" onClick={open}><Search size={16} /><span>搜索手记和文章</span><kbd>⌘ K</kbd></button>
    <dialog className="desk-search" ref={dialog} onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div><div className="search-field"><Search size={19} /><input type="search" aria-label="搜索关键词" placeholder="搜索手记、文章或随记" autoFocus value={term}
        onChange={(event) => setTerm(event.target.value)} onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Enter' && results[0]) { event.preventDefault(); dialog.current?.close(); location.assign(results[0].href); }
          if (event.key === 'ArrowDown') { event.preventDefault(); dialog.current?.querySelector('a')?.focus(); }
        }} /><button className="icon-button" aria-label="关闭搜索" onClick={() => dialog.current?.close()}><X size={18} /></button></div>
        <div className="search-list">{results.length ? results.map((item, i) => <a key={item.href + i} href={item.href} onClick={() => dialog.current?.close()}><strong>{item.label}</strong><small>{item.hint}</small></a>) : <p>没有找到匹配的内容。</p>}</div>
      </div></dialog></>;
}

export default function Desk({ catalog, initialView = 'home' }: { catalog: DeskCatalog; initialView?: string }) {
  const state = useDeskState();
  const hash = useSyncExternalStore(listen, () => location.hash, () => '');
  const path = hash.slice(1).split('/');
  const view = path[0] || initialView;
  const article = byId.get(path[1]);
  const section = article?.passages.find((item) => item.id === path[2]) ?? article?.passages[0];
  const tab = view === 'models' ? 'models' : view === 'feed' ? 'feed' : ['library','read','note','compose'].includes(view) ? 'library' : 'home';
  const label = nav.find((item) => item.id === tab)!.label;
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    document.title = (view === 'note' && article ? state.notes[article.id]?.title : article?.title) || label;
    document.title += ' · Yida 手记';
    window.scrollTo(0, 0);
    if (hash) main.current?.focus({ preventScroll: true });
  }, [hash, article, label, view]); // Typing in an editor must not steal focus.
  let content;
  if (view === 'models') content = <Suspense fallback={<p className="page">正在展开模型图鉴…</p>}><ModelAtlas /></Suspense>;
  else if (view === 'feed' && path[1] === 'daily') content = <Suspense fallback={<p className="page">正在读取简报…</p>}><DailyDigest key={path[2] || 'latest'} date={path[2]} /></Suspense>;
  else if (view === 'feed' && (!path[1] || path[1] === 'add')) content = <SiteSubscriptions sites={state.sites} adding={path[1] === 'add'} />;
  else if (view === 'feed') content = <Subscriptions state={state} path={path} />;
  else if (view === 'library') content = <LibraryPage state={state} articles={catalog.articles} />;
  else if (view === 'compose' && article) content = <Composer state={state} article={article} />;
  else if (view === 'note' && article && state.notes[article.id]) content = <NotePage state={state} note={state.notes[article.id]} />;
  else if (view === 'read' && article && section) content = <div className="page prose-page"><Reader key={article.id + '/' + section.id} article={article} section={section} feed={false} state={state} /></div>;
  else content = <Home state={state} catalog={catalog} />;

  return <div className="desk"><a className="skip" href="#desk-main" onClick={(event) => { event.preventDefault(); main.current?.focus(); }}>跳到正文</a>
    <aside className="sidebar"><a className="brand" href={sitePath('/#home')} aria-label="Yida 手记首页"><span className="brand-icon"><BookOpen size={22} strokeWidth={1.7} /></span><b>Yida <em>手记</em></b></a>
      <nav aria-label="主导航">{nav.map(({ id, label: title, icon: Icon }) => id === 'feed' ? <SubscriptionNav key={id} active={tab === id} sites={state.sites} /> : <a key={id} href={id === 'models' ? sitePath('/models/') : initialView === 'models' ? sitePath('/#' + id) : '#' + id} aria-current={tab === id ? 'page' : undefined}>
        <Icon size={18} strokeWidth={1.75} /><span>{title}</span></a>)}</nav>
      <div className="sidebar-foot"><span className="avatar">Y</span><div><strong>Yida</strong><small><i />{import.meta.env.PUBLIC_LOCAL_DESK ? '本机预览' : '公开学习站'}</small></div></div>
    </aside><div className="workspace"><header className="topbar"><div className="breadcrumbs"><Monitor size={15} /><span>个人空间</span><ChevronRight size={12} /><strong>{label}</strong></div><DeskSearch state={state} articles={catalog.articles} /></header>
      <main id="desk-main" tabIndex={-1} ref={main}>{isSessionOnly() && <p role="status">当前浏览器无法使用本地存储，本次编辑暂存在此页面。</p>}{content}</main>
    </div>
  </div>;
}
