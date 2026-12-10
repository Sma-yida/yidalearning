import { ChevronLeft, Link2, PenLine } from 'lucide-react';
import { byId, readingLink, type Sample } from './samples';
import { changeDesk, type DeskState, type Note } from './state';

function initialNote(article: Sample, state: DeskState): Note {
  const base = state.drafts[article.id] || state.notes[article.id];
  const added = state.clips.filter((clip) => clip.article === article.id && !base?.clips.includes(clip.id)).reverse();
  const body = [base?.body, ...added.map((clip) => clip.thought)].filter(Boolean).join('\n\n');
  return { article: article.id, title: base?.title ?? article.title, body,
    clips: [...(base?.clips || []), ...added.map((clip) => clip.id)], at: base?.at ?? 0 };
}

function Citations({ article, state, note }: { article: Sample; state: DeskState; note: Note }) {
  const clips = note.clips.flatMap((id) => state.clips.find((clip) => clip.id === id) ?? []);
  return <section className="citations"><h3><Link2 size={17} />回到出处</h3><p>{article.title}</p>
    {clips.length ? clips.map((clip) => <a key={clip.id} href={readingLink(article, clip.section)}>
      <strong>{article.passages.find((part) => part.id === clip.section)?.title}</strong><span>“{clip.quote}”</span></a>)
      : <a href={readingLink(article)}>回到来源文章</a>}</section>;
}

export function Composer({ article, state }: { article: Sample; state: DeskState }) {
  const note = initialNote(article, state);
  function draft(field: 'title' | 'body', value: string) {
    changeDesk((current) => ({ ...current, drafts: { ...current.drafts, [article.id]: { ...initialNote(article, current), [field]: value } } }));
  }
  function save() {
    changeDesk((current) => {
      const { [article.id]: oldDraft, ...rest } = current.drafts;
      const entry = initialNote(article, current);
      return { ...current, drafts: rest, notes: { ...current.notes, [article.id]: { ...entry, title: entry.title.trim(), body: entry.body.trim(), at: Date.now() } } };
    });
    location.hash = '#note/' + article.id;
  }
  return <div className="page prose-page"><a className="back-text" href={readingLink(article, state.progress[article.id]?.section)}><ChevronLeft size={15} />返回阅读</a>
    <h1>整理成手记</h1><form className="compose-form" onSubmit={(event) => { event.preventDefault(); save(); }}>
      <label htmlFor="note-title">标题</label><input id="note-title" value={note.title} onChange={(event) => draft('title', event.target.value)} />
      <label htmlFor="note-body">我的理解</label><textarea id="note-body" rows={7} placeholder="用自己的话写下结论、例子或下一次想追问的问题。" value={note.body} onChange={(event) => draft('body', event.target.value)} />
      <div className="actions"><small>草稿保存在本浏览器</small><button className="primary" disabled={!note.title.trim() || !note.body.trim()}>保存到我的知识库</button></div>
    </form><Citations article={article} state={state} note={note} /></div>;
}

export function NotePage({ state, note }: { state: DeskState; note: Note }) {
  const article = byId.get(note.article)!;
  return <div className="page prose-page"><a className="back-text" href="#library"><ChevronLeft size={15} />我的知识库</a>
    <div className="reading-label"><span className="category-dot" />我的手记</div><h1>{note.title}</h1>
    <p className="note-body">{note.body}</p><a className="outlined" href={'#compose/' + article.id}><PenLine size={15} />编辑手记</a>
    <Citations article={article} state={state} note={note} /></div>;
}
