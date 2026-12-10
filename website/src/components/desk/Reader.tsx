import { useEffect, useRef, useState } from 'react';
import { Bookmark, Check, ChevronLeft, ChevronRight, ExternalLink, MessageSquareText, PenLine } from 'lucide-react';
import { byId, readingLink, type Passage, type Sample } from './samples';
import { changeDesk, setFinished, visit, type DeskState } from './state';

export default function Reader({ article, section, feed, state }: {
  article: Sample; section: Passage; feed: boolean; state: DeskState;
}) {
  const index = article.passages.indexOf(section);
  const paragraph = useRef<HTMLParagraphElement>(null);
  const [quote, setQuote] = useState('');
  const [editing, setEditing] = useState(false);
  const [thought, setThought] = useState('');
  const [feedback, setFeedback] = useState('');
  const noteKey = article.id + '/' + section.id;
  const clips = state.clips.filter((clip) => clip.article === article.id && clip.section === section.id);
  const finished = state.progress[article.id]?.finished;
  const editor = useRef<HTMLTextAreaElement>(null);
  const jotButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    visit(article.id, section.id, feed);
    // Keep unfinished, unsubmitted text when following a different section.
    try {
      const saved = JSON.parse(sessionStorage.getItem('yida-jot:' + noteKey) || 'null');
      if (saved) { setQuote(saved.quote); setThought(saved.thought); setEditing(true); }
    } catch { /* The saved clips remain accessible. */ }
  }, [article.id, section.id, feed, noteKey]);

  useEffect(() => {
    if (editing) { editor.current?.focus({ preventScroll: true }); return; }
    function selected() {
      const selection = window.getSelection();
      if (selection && paragraph.current?.contains(selection.anchorNode) && paragraph.current?.contains(selection.focusNode)) {
        setQuote(selection.toString().trim());
      }
    }
    document.addEventListener('selectionchange', selected);
    return () => document.removeEventListener('selectionchange', selected);
  }, [editing]);

  function jot(text: string) {
    setThought(text);
    try { sessionStorage.setItem('yida-jot:' + noteKey, JSON.stringify({ quote, thought: text })); } catch { /* Optional scratch buffer. */ }
  }
  function closeEditor() {
    try { sessionStorage.removeItem('yida-jot:' + noteKey); } catch { /* Optional scratch buffer. */ }
    setEditing(false); setThought(''); setQuote('');
    requestAnimationFrame(() => jotButton.current?.focus({ preventScroll: true }));
  }
  function save() {
    if (!thought.trim()) return;
    const clip = { id: crypto.randomUUID(), article: article.id, section: section.id, quote: quote || section.text, thought: thought.trim(), at: Date.now() };
    changeDesk((current) => ({ ...current, clips: [clip, ...current.clips] }));
    closeEditor();
    setFeedback('随记已保存');
  }
  return <article className={'reader' + (feed ? ' feed-reader' : '')}>
    {!feed && <a className="back-text" href={article.inLibrary ? '#library' : '#home'}><ChevronLeft size={15} />{article.inLibrary ? '我的知识库' : '首页'}</a>}
    <div className="reading-label"><span className="category-dot" />{article.category}<span className="meta-divider">/</span>示例</div>
    <h1>{article.title}</h1>
    {article.source && <a className="original" href={article.source.url} target="_blank" rel="noreferrer">原文 · {article.source.name}<ExternalLink size={13} /></a>}
    <div className="chapter-select"><span>篇内目录</span><select aria-label="跳到小节" value={section.id}
      onChange={(event) => { location.hash = readingLink(article, event.target.value, feed); }}>
      {article.passages.map((part, i) => <option key={part.id} value={part.id}>{i + 1}. {part.title}</option>)}
    </select></div>
    <section className="passage" id={'passage-' + section.id}>
      <div className="chapter-number">第 {index + 1} 节 <span>/ {article.passages.length}</span></div>
      <h2>{section.title}</h2><p ref={paragraph} onPointerUp={() => {
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed && paragraph.current?.contains(selection.anchorNode) && paragraph.current.contains(selection.focusNode)) {
          setQuote(selection.toString().trim()); setFeedback(''); setEditing(true);
        }
      }}>{section.text}</p>
      {!editing && <button ref={jotButton} className="jot-trigger" onPointerDown={(event) => event.preventDefault()} onClick={() => {
        setQuote(quote || section.text); setFeedback(''); setEditing(true);
      }}><PenLine size={16} />{quote ? '给选句记一句' : '随手记一句'}</button>}
      {editing && <form className="jot-editor" onSubmit={(event) => { event.preventDefault(); save(); }}>
        <label htmlFor="jot-thought">随手记一句</label><blockquote>{quote || section.text}</blockquote>
        <textarea ref={editor} id="jot-thought" value={thought} onChange={(event) => jot(event.target.value)} placeholder="读到这里，你想到了什么？" rows={3} />
        <div className="actions"><button type="button" className="plain" onClick={closeEditor}>取消</button><button className="primary" disabled={!thought.trim()}>保存随记</button></div>
      </form>}
      {feedback && <p className="success" role="status"><Check size={14} />{feedback}</p>}
      {clips.map((clip) => <div className="inline-clip" key={clip.id}><MessageSquareText size={15} /><div><small>我的随记</small><p>{clip.thought}</p></div></div>)}
    </section>
    <div className="reader-turn">
      {index > 0 ? <a href={readingLink(article, article.passages[index - 1].id, feed)}><ChevronLeft size={15} />上一节</a> : <span />}
      {index + 1 < article.passages.length
        ? <a href={readingLink(article, article.passages[index + 1].id, feed)}>下一节<ChevronRight size={15} /></a>
        : <button onClick={() => setFinished(article.id, !finished)}>{finished ? <Check size={15} /> : <Bookmark size={15} />}{finished ? '已读完 · 重新打开' : '标记读完'}</button>}
    </div>
    <div className="reader-bottom"><a className="outlined" href={'#compose/' + article.id}><PenLine size={15} />整理成手记</a></div>
    {index === article.passages.length - 1 && <section className="related"><h3>接着读</h3>
      {article.related.slice(0, 2).map(({ id, reason }) => {
        const target = byId.get(id)!;
        return <a key={id} href={readingLink(target, state.progress[id]?.section)}><strong>{target.title}</strong><span>{reason}</span></a>;
      })}</section>}
  </article>;
}
