import { sitePath } from '../../lib/site-path';
import { useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import Markdown from '../Markdown';

type Edition = { dates: string[]; issue: { date: string; markdown: string } | null };
export default function DailyDigest({ date }: { date?: string }) {
  const [data, setData] = useState<Edition | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let fetching = false;
    async function load() {
      if (fetching || document.hidden) return;
      fetching = true;
      try {
        const url = import.meta.env.PUBLIC_LOCAL_DESK
          ? '/api/x-digests' + (date ? '?date=' + encodeURIComponent(date) : '')
          : sitePath('/data/digests/' + encodeURIComponent(date || 'latest') + '.json');
        const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw Error();
        const result = await response.json() as Edition;
        if (!controller.signal.aborted) { setData(result); setError(false); }
      } catch { if (!controller.signal.aborted) setError(true); }
      finally { fetching = false; }
    }
    void load();
    const timer = window.setInterval(load, 60_000);
    document.addEventListener('visibilitychange', load);
    window.addEventListener('focus', load);
    return () => { controller.abort(); clearInterval(timer); document.removeEventListener('visibilitychange', load); window.removeEventListener('focus', load); };
  }, [date, attempt]);
  return <div className="page daily-page"><a className="back-text" href="#feed"><ChevronLeft size={15} />订阅</a>
    <div className="page-title"><h1>每日 X 热点</h1></div>
    {error && <p role="alert">暂时无法读取简报。 <button onClick={() => setAttempt(attempt + 1)}>重试</button></p>}
    {!error && !data && <p role="status">正在读取简报…</p>}
    {data && <><div className="editions"><label>期数 <select aria-label="选择简报日期" value={date || ''} onChange={(event) => { location.hash = '#feed/daily' + (event.target.value ? '/' + event.target.value : ''); }}>
      <option value="">最新一期</option>{data.dates.map((day) => <option key={day} value={day}>{day}</option>)}</select></label></div>
      {data.issue ? <Markdown className="digest-prose" text={data.issue.markdown} /> : <p className="empty-line">{date ? '没有找到这一天的简报。' : '第一期简报同步后会出现在这里。'}</p>}</>}
  </div>;
}
