import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronRight, Globe2, Newspaper, Plus, Rss } from 'lucide-react';
import { changeDesk, type SiteLink } from './state';

export function SubscriptionNav({ sites, active }: { sites: SiteLink[]; active: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const narrow = matchMedia('(max-width: 760px)');
    const reset = () => setExpanded(!narrow.matches);
    reset();
    const dismiss = (event: PointerEvent) => {
      if (narrow.matches && !group.current?.contains(event.target as Node)) setExpanded(false);
    };
    narrow.addEventListener('change', reset);
    document.addEventListener('pointerdown', dismiss);
    return () => { narrow.removeEventListener('change', reset); document.removeEventListener('pointerdown', dismiss); };
  }, []);
  return <div className="subs-nav" ref={group} onKeyDown={(event) => {
    if (event.key === 'Escape' && expanded) { setExpanded(false); group.current?.querySelector('button')?.focus(); }
  }}>
    <div className="subs-parent"><a href="#feed" aria-current={active ? 'page' : undefined}
      onClick={() => setExpanded(true)}><Rss size={18} strokeWidth={1.75} />订阅</a>
      <button aria-label={expanded ? '收起订阅目录' : '展开订阅目录'} aria-expanded={expanded} aria-controls="subs-menu" onClick={() => setExpanded(!expanded)}>
        {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</button></div>
    {expanded && <div className="subs-menu" id="subs-menu" onClick={() => { if (matchMedia('(max-width: 760px)').matches) setExpanded(false); }}>
      {sites.map((site) => <a key={site.url} href={site.url} target="_blank" rel="noreferrer" title={site.title}><Globe2 size={14} /><span>{site.title}</span></a>)}
      <a href="#feed/daily"><Newspaper size={14} /><span>AI 热点</span></a>
      <a className="add-site" href="#feed/add"><Plus size={14} /><span>添加订阅</span></a>
    </div>}
  </div>;
}

function normalUrl(input: string) {
  const value = input.trim();
  const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : 'https://' + value);
  if (!['https:', 'http:'].includes(url.protocol) || !url.hostname || url.username || url.password) throw Error();
  return url;
}

export function SiteSubscriptions({ sites, adding }: { sites: SiteLink[]; adding: boolean }) {
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  function save() {
    let address: URL;
    try { address = normalUrl(url); } catch { setError('请输入有效的 http 或 https 网站地址。'); return; }
    let duplicate = false;
    changeDesk((current) => {
      duplicate = current.sites.some((site) => site.url === address.href);
      return duplicate ? current : { ...current, sites: [...current.sites, { title: name.trim() || address.hostname, url: address.href }] };
    });
    if (duplicate) { setError('这个网站已经在订阅里了。'); return; }
    setNotice('已添加 ' + (name.trim() || address.hostname)); setUrl(''); setName(''); setError(''); location.hash = '#feed';
  }
  return <div className="page subscriptions-page"><div className="page-title"><h1>订阅</h1>{!adding && <a className="outlined" href="#feed/add"><Plus size={15} />添加订阅</a>}</div>
    {adding && <form className="subscribe-form" onSubmit={(event) => { event.preventDefault(); save(); }}>
      <label>网站链接<input autoFocus required placeholder="https://…" value={url} onChange={(event) => { setUrl(event.target.value); setError(''); }} /></label>
      <label>名称（可选）<input value={name} onChange={(event) => setName(event.target.value)} /></label>
      {error && <p role="alert">{error}</p>}<div className="actions"><a href="#feed">取消</a><button className="primary">保存订阅</button></div></form>}
    {notice && !adding && <p className="success" role="status">{notice}</p>}
    <a className="digest-channel" href="#feed/daily"><Newspaper size={20} /><div><h2>AI 热点</h2><small>{import.meta.env.PUBLIC_LOCAL_DESK ? '本机每日精选 · 周日读周报' : '每周日更新周报和当周各期'}</small></div><ChevronRight size={17} /></a>
    <h2 className="sub-heading">学习网站</h2>
    {sites.map((site) => <div className="saved-site" key={site.url}><a href={site.url} target="_blank" rel="noreferrer"><Globe2 size={17} /><div><strong>{site.title}</strong><small>{new URL(site.url).hostname}</small></div><ArrowUpRight size={15} /></a>
      <button className="plain" aria-label={'移除 ' + site.title} onClick={() => { changeDesk((current) => ({ ...current, sites: current.sites.filter((s) => s.url !== site.url) })); setNotice('已移除 ' + site.title); }}>移除</button></div>)}
    <a className="archive-link" href="#feed/example">打开示例阅读器 <ChevronRight size={14} /></a>
  </div>;
}
