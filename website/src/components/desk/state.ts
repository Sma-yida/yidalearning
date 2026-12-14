import { useSyncExternalStore } from 'react';
import type { Bookmarks } from '../../lib/briefs';

export type Progress = { section: string; at: number; finished: boolean };
export type Clip = { id: string; article: string; section: string; quote: string; thought: string; at: number };
export type Note = { article: string; title: string; body: string; clips: string[]; at: number };
export type SiteLink = { title: string; url: string };
const initialSites: SiteLink[] = [
  { title: '深入理解 AI Agent', url: 'https://bojieli.github.io/ai-agent-book/' },
  { title: '乔木博客', url: 'https://blog.qiaomu.ai/' },
  { title: 'QMReader · 乔木阅读器', url: 'https://rss.qiaomu.ai/' },
];
export type DeskState = {
  savedStories: Bookmarks;
  progress: Record<string, Progress>; clips: Clip[]; drafts: Record<string, Note>; notes: Record<string, Note>;
  subscribed: boolean; feedArticle: string; sites: SiteLink[];
};

const key = 'yida-notes.learning-desk.demo.v1';
const empty: DeskState = { savedStories: {}, progress: {}, clips: [], drafts: {}, notes: {}, subscribed: true, feedArticle: 'rss', sites: initialSites };
let snapshot = empty;
let previous: string | null = null;
let memoryOnly = false;
const changed = new EventTarget();

function read() {
  if (memoryOnly) return snapshot;
  try {
    const raw = localStorage.getItem(key);
    if (raw !== previous) {
      const value = raw ? JSON.parse(raw) : empty;
      snapshot = { ...empty, ...value };
      previous = raw;
    }
  } catch { memoryOnly = true; }
  return snapshot;
}

function subscribe(listener: () => void) {
  changed.addEventListener('change', listener);
  window.addEventListener('storage', listener);
  return () => {
    changed.removeEventListener('change', listener);
    window.removeEventListener('storage', listener);
  };
}

export function useDeskState() {
  return useSyncExternalStore(subscribe, read, () => empty);
}

export function changeDesk(apply: (current: DeskState) => DeskState) {
  snapshot = apply(read());
  try {
    previous = JSON.stringify(snapshot);
    localStorage.setItem(key, previous);
    memoryOnly = false;
  } catch { memoryOnly = true; }
  changed.dispatchEvent(new Event('change'));
}
export function isSessionOnly() { return memoryOnly; }

export function visit(id: string, section: string, feed: boolean) {
  changeDesk((state) => ({
    ...state, feedArticle: feed ? id : state.feedArticle,
    progress: { ...state.progress, [id]: { section, at: Date.now(), finished: state.progress[id]?.finished ?? false } },
  }));
}

export function setFinished(id: string, finished: boolean) {
  changeDesk((state) => {
    const progress = state.progress[id];
    if (!progress) return state;
    return { ...state, progress: { ...state.progress, [id]: { ...progress, at: Date.now(), finished } } };
  });
}
