import { sitePath } from '../lib/site-path';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { buildSearchIndex, searchArticles, type SearchEntry } from '../lib/search';
import type { Library } from '../lib/library';

function Highlight({ text, query }: { text: string; query: string }) {
  const words = query.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return text;
  const pattern = words.map((word) => word.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&')).join('|');
  const parts = text.split(new RegExp('(' + pattern + ')', 'gi'));
  return <>{parts.map((part, index) => index % 2 ? <mark key={index}>{part}</mark> : part)}</>;
}

export default function SearchDialog({ local = false }: { local?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const loading = useRef(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');

  const show = useCallback(() => {
    const modal = dialog.current;
    if (!modal) return;
    const wasOpen = modal.open;
    if (!wasOpen) modal.showModal();
    input.current?.focus();
    if (wasOpen || loading.current || (!local && index !== null)) return;

    loading.current = true;
    setStatus('loading');
    fetch(local && import.meta.env.PUBLIC_LOCAL_DESK ? '/api/library' : sitePath('/search-index.json'))
      .then((response) => {
        if (!response.ok) throw new Error('Search index unavailable');
        return response.json() as Promise<SearchEntry[] | Library>;
      })
      .then((data) => {
        setIndex(Array.isArray(data) ? data : buildSearchIndex(data.articles, true));
        setStatus('idle');
      })
      .catch(() => setStatus('error'))
      .finally(() => { loading.current = false; });
  }, [index, local]);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        show();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [show]);

  const results = searchArticles(index ?? [], query);

  return (
    <>
      <button className="search-trigger" type="button" onClick={show} aria-haspopup="dialog" aria-label="搜索文章">
        <Search size={17} aria-hidden="true" /> <span>搜索</span> <kbd>⌘ K</kbd>
      </button>
      <dialog
        className="search-dialog"
        ref={dialog}
        aria-label="搜索文章"
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      >
        <div className="search-surface">
          <div className="search-field">
            <Search size={21} aria-hidden="true" />
            <input
              ref={input}
              value={query}
              type="search"
              aria-label="搜索标题和正文"
              placeholder="搜索标题、概念或正文…"
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing || !results.length) return;
                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  dialog.current?.querySelector<HTMLAnchorElement>('.search-result')?.focus();
                } else if (event.key === 'Enter') {
                  event.preventDefault();
                  location.href = results[0].href;
                  dialog.current?.close();
                }
              }}
            />
            <button className="icon-button" type="button" aria-label="关闭搜索" onClick={() => dialog.current?.close()}><X size={20} /></button>
          </div>
          <div className="search-results" aria-live="polite">
            {status === 'loading' && <p className="search-hint">正在载入文章…</p>}
            {status === 'error' && <p className="search-hint" role="alert">暂时无法载入搜索，关闭后可再试。</p>}
            {status === 'idle' && !query.trim() && <p className="search-hint">输入想继续了解的概念，例如 RSI。</p>}
            {status === 'idle' && query.trim() && !results.length && <p className="search-hint">没有找到相关内容。试试更短的关键词。</p>}
            {results.map((result) => (
              <a className="search-result" href={result.href} key={result.href} onClick={() => dialog.current?.close()}>
                <div>
                  <span className="category-label">{result.topic}</span>
                  <strong><Highlight text={result.title} query={query} /></strong>
                  {result.heading && <span className="result-heading"><Highlight text={result.heading} query={query} /></span>}
                  {result.snippet && <span className="result-snippet"><Highlight text={result.snippet} query={query} /></span>}
                </div>
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
