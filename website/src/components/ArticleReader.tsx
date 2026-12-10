import { sitePath } from '../lib/site-path';
import { ArrowLeft, ChevronDown, ChevronRight, Copy, List, Link2, NotebookTabs } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  articleUrl, categoryUrl, savePosition,
  type Article, type LinkedArticle,
} from '../lib/library';
import Markdown from './Markdown';

type Props = {
  article: Article;
  local?: boolean;
  outgoing: LinkedArticle[];
  incoming: LinkedArticle[];
  next: LinkedArticle | null;
};

const PANELS = ['目录', '关联', '出处'] as const;

function ReadingLinks({ links, local }: { links: LinkedArticle[]; local: boolean }) {
  return (
    <ul className="reading-links">
      {links.map((link) => (
        <li key={link.id}>
          <a href={articleUrl(link.id, local)}>{link.title}</a>
          {link.reason && <p>{link.reason}</p>}
        </li>
      ))}
    </ul>
  );
}

export default function ArticleReader({ article, local = false, outgoing, incoming, next }: Props) {
  const [panel, setPanel] = useState<(typeof PANELS)[number]>('目录');
  const [toolsOpen, setToolsOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const [selection, setSelection] = useState<{ excerpt: string; chapter: string } | null>(null);
  const [copyMessage, setCopyMessage] = useState('');
  const articleBody = useRef<HTMLDivElement>(null);
  const source = article.sections.find(({ title }) => title === '来源');

  useEffect(() => {
    let frame = 0;
    let lastSection: string | undefined;
    const content = articleBody.current;
    function measurePosition() {
      let section = '';
      for (const element of content?.querySelectorAll<HTMLElement>('[data-chapter]') ?? []) {
        if (element.getBoundingClientRect().top <= 145) section = element.id;
      }
      if (section === lastSection) return;
      lastSection = section;
      setActiveSection(section);
      if (local) savePosition({ id: article.id, section });
    }

    function onScroll() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measurePosition);
    }

    frame = requestAnimationFrame(() => {
      const hash = location.hash.slice(1);
      if (hash) {
        try {
          document.getElementById(decodeURIComponent(hash))?.scrollIntoView();
        } catch {
          // A malformed fragment still opens the article normally.
        }
      }
      measurePosition();
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('hashchange', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('hashchange', onScroll);
    };
  }, [article.id, local]);

  useEffect(() => {
    function trackSelection() {
      const selected = window.getSelection();
      const excerpt = selected?.toString().trim();
      if (!selected?.rangeCount || !excerpt || !articleBody.current?.contains(selected.anchorNode) || !articleBody.current?.contains(selected.focusNode)) {
        setSelection(null);
        return;
      }
      const start = selected.getRangeAt(0).startContainer;
      const chapter = (start instanceof Element ? start : start.parentElement)?.closest<HTMLElement>('[data-chapter]');
      setCopyMessage('');
      setSelection({ excerpt, chapter: chapter?.dataset.chapter || '开篇' });
    }
    document.addEventListener('selectionchange', trackSelection);
    return () => document.removeEventListener('selectionchange', trackSelection);
  }, []);

  useEffect(() => {
    if (!copyMessage) return;
    const timeout = window.setTimeout(() => setCopyMessage(''), 3000);
    return () => window.clearTimeout(timeout);
  }, [copyMessage]);

  async function copyContext() {
    if (!selection) return;
    const text = ['《' + article.title + '》', selection.chapter, '', selection.excerpt].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopyMessage('已复制标题、章节和选段');
    } catch {
      setCopyMessage('复制失败，请重新选中后重试。');
    }
  }

  return (
    <div className="reader">
      <div className="reader-header">
        <nav className="breadcrumb" aria-label="当前位置">
          <a href={local ? sitePath('/learn/') : sitePath('/#articles')}><ArrowLeft size={15} aria-hidden="true" />{local ? '我的学习' : '文章'}</a>
          <ChevronRight size={13} aria-hidden="true" />
          <a href={categoryUrl(article.topic, local)}>{article.topic}</a>
        </nav>
        <h1>{article.title}</h1>
        <div className="reader-byline">
          <span>Yida</span><span aria-hidden="true">·</span>
          <time dateTime={article.updated}>{article.updated} 更新</time>
          {local && article.reviewed && <><span aria-hidden="true">·</span><span>复习于 {article.reviewed}</span></>}
        </div>
      </div>

      <div className="reader-grid">
        <button type="button" className="secondary-action reader-tools-toggle" aria-expanded={toolsOpen} aria-controls="reading-tools" onClick={() => setToolsOpen(!toolsOpen)}>
          <NotebookTabs size={17} aria-hidden="true" /> 阅读工具 <ChevronDown size={15} aria-hidden="true" />
        </button>
        <div className="reader-main">
          <div className="article-content" ref={articleBody}>
            {article.intro && <Markdown className="article-intro" text={article.intro} />}
            {article.sections.map((section) => (
              <section className="article-section" id={section.id} data-chapter={[section.time, section.title].filter(Boolean).join(' ')} key={section.id}>
                <h2>{section.time && <a className="timestamp" href={'#' + encodeURIComponent(section.id)}>{section.time}</a>}{section.title}</h2>
                <Markdown text={section.markdown} />
                {section.title === '自测' && article.review?.answers.map((answer, index) => (
                  <details className="answer-fold" key={index}>
                    <summary>{answer.label || '展开参考答案'}</summary>
                    <Markdown text={answer.markdown} />
                  </details>
                ))}
              </section>
            ))}
          </div>
          {(next || outgoing.length > 0) && (
            <section className="reader-next" aria-label="接着读">
              <h2>接着读</h2>
              <ReadingLinks links={next ? [next, ...outgoing.filter(({ id }) => id !== next.id)] : outgoing} local={local} />
            </section>
          )}
          {local && article.review && <a className="secondary-action" href={sitePath('/learn/?view=review&card=' + article.id)}>复习本卡</a>}
        </div>
        <aside id="reading-tools" className={'reader-tools' + (toolsOpen ? ' is-open' : '')} aria-label="阅读工具">
          <div className="reader-tools-actions" role="group" aria-label="阅读面板">
            {PANELS.map((label) => (
              <button key={label} type="button" aria-pressed={panel === label} onClick={() => setPanel(label)}>
                {label === '目录' && <List size={15} aria-hidden="true" />}
                {label === '关联' && <Link2 size={15} aria-hidden="true" />}
                {label}
              </button>
            ))}
          </div>
          {panel === '目录' && (
            <nav className="chapter-nav" aria-label="文章目录">
              {article.sections.length === 0 && <p className="panel-empty">这篇文章没有分章。</p>}
              {article.sections.map((section) => (
                <a
                  key={section.id}
                  href={'#' + encodeURIComponent(section.id)}
                  aria-current={activeSection === section.id ? 'location' : undefined}
                  onClick={() => setToolsOpen(false)}
                >
                  {section.time && <span className="timestamp">{section.time}</span>}
                  {section.title}
                </a>
              ))}
            </nav>
          )}
          {panel === '关联' && (
            <div className="reading-relations">
              {outgoing.length > 0 && <><h2>接着读</h2><ReadingLinks links={outgoing} local={local} /></>}
              {incoming.length > 0 && <><h2>提到这篇</h2><ReadingLinks links={incoming} local={local} /></>}
              {!(outgoing.length || incoming.length) && <p className="panel-empty">这篇还没有阅读关联。</p>}
            </div>
          )}
          {panel === '出处' && (source
            ? <Markdown className="source-panel" text={source.markdown} />
            : <p className="panel-empty">这篇没有单列出处。</p>)}
        </aside>
      </div>

      <div aria-live="polite" className="selection-bar" hidden={!selection && !copyMessage}>
        {selection && <button className="primary-action" type="button" onMouseDown={(event) => event.preventDefault()} onClick={copyContext}><Copy size={17} aria-hidden="true" />复制追问素材</button>}
        {copyMessage && <span>{copyMessage}</span>}
      </div>
    </div>
  );
}
