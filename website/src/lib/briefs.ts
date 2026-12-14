export type Story = {
  id: string;
  title: string;
  summary: string;
  detail: string;
  judgment?: string;
  watch?: string;
  sources?: { name: string; url: string }[];
  related?: string[];
  pick?: number;
  repeat?: boolean;
};
export type Review = { title: string; overview: string; outlook: string };
export type Edition = {
  date: string;
  kind: 'daily' | 'concept' | 'weekly' | 'monthly';
  items: Story[];
  legacy?: boolean;
  review?: Review;
  month?: Review;
};
export type Entry = { issue: Edition; story: Story };
export type SavedStory = { date: string; kind: Edition['kind']; seen: string };
export type Bookmarks = Record<string, SavedStory>;

export const channel = '#feed/daily';
export const headings = { daily: 'AI 今日', concept: '一分钟懂 AI', weekly: 'AI 一周观察', monthly: '月度精华' };

export function issueLink(issue: Edition) {
  if (issue.kind === 'monthly') return channel + '/month/' + issue.date.slice(0, 7);
  return channel + (issue.kind === 'weekly' ? '/weekly/' : '/') + issue.date;
}

export function storyLink({ issue, story }: Entry) {
  return [channel, 'story', story.id, issue.date, issue.kind].join('/');
}

export function shortDay(day: string) {
  return Number(day.slice(5, 7)) + ' 月 ' + Number(day.slice(8)) + ' 日';
}

export function monday(day: string) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() - 6);
  return date.toISOString().slice(0, 10);
}

export function editionDate(issue: Edition) {
  if (issue.kind === 'weekly') return shortDay(monday(issue.date)) + ' — ' + shortDay(issue.date);
  if (issue.kind === 'monthly') return issue.date.slice(0, 4) + ' 年 ' + Number(issue.date.slice(5, 7)) + ' 月';
  return shortDay(issue.date);
}

export function isDay(issue: Edition) {
  return issue.kind === 'daily' || issue.kind === 'concept';
}

export function featured(issue: Edition): Entry[] {
  const picks = issue.items.filter(item => item.pick).sort((a, b) => a.pick! - b.pick!);
  const items = picks.length ? picks : issue.items.filter(item => !item.repeat);
  return items.map(story => ({ issue, story }));
}

export function buildIndex(issues: Edition[]) {
  const events = new Map<string, Entry[]>();
  for (const issue of issues) {
    for (const story of issue.items) {
      const entries = events.get(story.id) ?? [];
      entries.push({ issue, story });
      events.set(story.id, entries);
    }
  }
  return events;
}
export type Events = ReturnType<typeof buildIndex>;

// Round-ups and reprints are reading aids, not new developments.
export function updates(entries: Entry[]) {
  return entries.filter(entry => isDay(entry.issue) && !entry.story.repeat);
}

export function latestStories(events: Events, month: string): Entry[] {
  const rows = [];
  for (const entries of events.values()) {
    const latest = updates(entries).find(entry => entry.issue.date.startsWith(month));
    if (latest) rows.push(latest);
  }
  return rows.sort((a, b) => b.issue.date.localeCompare(a.issue.date));
}

export function monthlyPicks(issues: Edition[], month: string) {
  const current = issues.filter(issue => issue.date.startsWith(month));
  const summary = current.find(issue => issue.kind === 'monthly');
  if (summary) return featured(summary);
  // Include recent reporting first, then the themes selected in weekly reviews.
  const lastSunday = current.find(i => i.kind === 'weekly')?.date ?? '';
  const leads = current.flatMap(issue => issue.kind === 'weekly'
    ? featured(issue) : issue.date > lastSunday ? featured(issue).slice(0, 1) : []);
  return leads.filter((entry, i) => leads.findIndex(other => other.story.id === entry.story.id) === i).slice(0, 5);
}

export function favoriteUpdates(saved: Bookmarks, events: Events, month: string) {
  return latestStories(events, month).filter(({ issue, story }) => {
    const bookmark = saved[story.id];
    return bookmark && issue.date > bookmark.date;
  });
}
