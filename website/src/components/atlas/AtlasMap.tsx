import { memo, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ArrowLeft, ArrowUpRight, Focus, Minus, Plus } from 'lucide-react';
import { atlas, companies, type Company, type Model } from '../../lib/model-atlas';

const WIDTH = 1000, HEIGHT = 650;
type Point = { x: number; y: number };
const curve = (a: Point, b: Point) => `M${a.x},${a.y} C${(a.x+b.x)/2},${a.y} ${(a.x+b.x)/2},${b.y} ${b.x},${b.y}`;
const positions = new Map<string, Point>();
for (const region of ['global', 'china']) {
  const members = atlas.companies.filter(c => c.region === region);
  members.forEach((c,i) => {
    const progress=i/(members.length-1);
    positions.set(c.id, {x:500 + (region==='china'?1:-1) * (228 + Math.sin(progress*Math.PI)*115), y:65 + progress*520});
  });
}

function Graph({ company, matching, choose, openModel }: { company?: Company; matching: Model[]; choose: (id:string)=>void; openModel:(id:string)=>void }) {
  const matchingIds = new Set(matching.map(m=>m.id));
  const companyIds = new Set(matching.map(m=>m.companyId));
  if (company) {
    const families = company.profile.series;
    const rows = families.flatMap(f=>f.modelIds.map(id=>({family:f,id})));
    const rowY = (id:string) => 325 + (rows.findIndex(row=>row.id===id)-(rows.length-1)/2) * Math.min(86, 440/Math.max(rows.length-1,1));
    const root = {x:145,y:325};
    const roots = families.map(f=>({family:f,x:430,y:f.modelIds.reduce((n,id)=>n+rowY(id),0)/f.modelIds.length}));
    return <>
      <svg className="atlas-map-lines" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
        <text className="map-column-label" x="145" y="62" textAnchor="middle">研发机构</text><text className="map-column-label" x="430" y="62" textAnchor="middle">模型系列</text><text className="map-column-label" x="760" y="62" textAnchor="middle">具体型号</text>
        {roots.map(r=><g key={r.family.name}><path className="map-branch" d={curve(root,r)} style={{stroke:company.color}}/>{r.family.modelIds.map(id=><path key={id} className={'map-branch '+(!matchingIds.has(id)?'muted':'')} d={curve(r,{x:690,y:rowY(id)})} style={{stroke:company.color}}/>)}</g>)}
      </svg>
      <div className="map-company-root" style={{left:root.x,top:root.y,'--brand':company.color} as CSSProperties}><span>{company.mark}</span><strong>{company.name}</strong><small>{company.english}</small></div>
      {roots.map(r=><div key={r.family.name} className="map-family-node" style={{left:r.x,top:r.y}}><i style={{background:company.color}}/><strong>{r.family.name}</strong><small>{r.family.role}</small></div>)}
      {rows.map(row=>{const model=atlas.models.find(m=>m.id===row.id)!;return <button key={row.id} className={'map-model-node '+(!matchingIds.has(row.id)?'muted':'')} disabled={!matchingIds.has(row.id)} onClick={()=>openModel(row.id)} style={{left:690,top:rowY(row.id),'--brand':company.color} as CSSProperties}><i/><span><strong>{model.name}</strong><small>{model.tagline}</small></span><ArrowUpRight size={14}/></button>;})}
    </>;
  }
  return <>
    <svg className="atlas-map-lines" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
      <ellipse className="map-orbit" cx="500" cy="325" rx="350" ry="280"/>
      <ellipse className="map-orbit inner" cx="500" cy="325" rx="275" ry="210"/>
      <path className="map-root-line" d="M400 325H600"/>
      {atlas.companies.map(c=>{const p=positions.get(c.id)!;return <path key={c.id} className={'map-branch '+(!companyIds.has(c.id)?'muted':'')} d={curve({x:c.region==='china'?590:410,y:325},p)} style={{stroke:c.region==='china'?'#6b8e78':'#8e93b8'}}/>;})}
    </svg>
    <div className="map-center"><span>AI</span><strong>模型生态</strong><small>{matching.length} 个型号</small></div>
    <span className="map-region-label overseas">海外机构</span><span className="map-region-label domestic">中国团队</span>
    {atlas.companies.map(c=>{const pos=positions.get(c.id)!;const count=matching.filter(m=>m.companyId===c.id).length;return <button key={c.id} className={'map-company-node '+(c.region==='china'?'right':'left')+(!count?' muted':'')} style={{left:pos.x,top:pos.y,'--brand':c.color} as CSSProperties} onClick={()=>choose(c.id)} disabled={!count} aria-label={`${c.name}，${count} 个型号，展开谱系`}><span className="map-node-dot">{c.mark}</span><span className="map-node-label"><strong>{c.id==='xai'?'xAI':c.name}<ArrowUpRight size={12}/></strong><small>{c.family} <em>· {count}</em></small></span></button>;})}
  </>;
}
const MemoGraph=memo(Graph);
function MobileMap({company,matching,choose,openModel}:{company?:Company;matching:Model[];choose:(id:string)=>void;openModel:(id:string)=>void}){
 const matches=new Set(matching.map(m=>m.id));
 if(company)return <div className="atlas-mobile-map"><div className="mobile-map-root"><span style={{color:company.color}}>{company.mark}</span><strong>{company.name}</strong></div><div className="mobile-family-tree">{company.profile.series.map(f=><section key={f.name}><h3><i/>{f.name}<small>{f.role}</small></h3><div>{f.modelIds.map(id=>{const m=atlas.models.find(m=>m.id===id)!;return <button key={id} disabled={!matches.has(id)} onClick={()=>openModel(id)}><span><strong>{m.name}</strong><small>{m.tagline}</small></span><ArrowUpRight size={14}/></button>;})}</div></section>)}</div></div>;
 return <div className="atlas-mobile-map"><div className="mobile-map-root"><span>AI</span><strong>模型生态</strong></div><div className="mobile-map-groups">{['global','china'].map(region=><section key={region}><h3>{region==='global'?'海外机构':'中国团队'}</h3><div>{atlas.companies.filter(c=>c.region===region).map(c=>{const count=matching.filter(m=>m.companyId===c.id).length;return <button key={c.id} disabled={!count} onClick={()=>choose(c.id)} aria-label={`${c.name}，${count} 个型号，展开谱系`}><i style={{color:c.color}}>{c.mark}</i><span><strong>{c.id==='xai'?'xAI':c.name}</strong><small>{c.family} · {count}</small></span></button>;})}</div></section>)}</div></div>;
}


export default function AtlasMap({ companyId, matching, choose, openModel, openCompany }: { companyId:string; matching:Model[]; choose:(id:string)=>void; openModel:(id:string)=>void; openCompany:(id:string)=>void }) {
  const company=companies.get(companyId);
  const viewport=useRef<HTMLDivElement>(null), plane=useRef<HTMLDivElement>(null);
  const camera=useRef({x:0,y:0,scale:1});
  const gesture=useRef<{x:number;y:number;startX:number;startY:number;id:number}|null>(null);
  const frame=useRef(0);
  const [zoom,setZoom]=useState(100);
  function paint(){const c=camera.current;if(plane.current)plane.current.style.transform=`translate(${c.x}px,${c.y}px) scale(${c.scale})`;}
  function fit(){if(!viewport.current)return;const {width,height}=viewport.current.getBoundingClientRect();const scale=Math.min(width/WIDTH,height/HEIGHT);camera.current={scale:Math.max(.58,scale),x:(width-WIDTH*Math.max(.58,scale))/2,y:(height-HEIGHT*Math.max(.58,scale))/2};paint();setZoom(Math.round(camera.current.scale*100));}
  useEffect(()=>{const observer=new ResizeObserver(fit);observer.observe(viewport.current!);return()=>{observer.disconnect();cancelAnimationFrame(frame.current);};},[companyId]);
  function zoomBy(factor:number){const el=viewport.current!;const next=Math.min(1.7,Math.max(.4,camera.current.scale*factor));const ratio=next/camera.current.scale;camera.current={scale:next,x:el.clientWidth/2-(el.clientWidth/2-camera.current.x)*ratio,y:el.clientHeight/2-(el.clientHeight/2-camera.current.y)*ratio};paint();setZoom(Math.round(next*100));}
  function down(event:PointerEvent<HTMLDivElement>){if((event.target as Element).closest('button')||event.button!==0)return;gesture.current={x:event.clientX,y:event.clientY,startX:camera.current.x,startY:camera.current.y,id:event.pointerId};event.currentTarget.setPointerCapture(event.pointerId);event.currentTarget.classList.add('dragging');}
  function move(event:PointerEvent<HTMLDivElement>){const g=gesture.current;if(!g||g.id!==event.pointerId)return;camera.current={...camera.current,x:g.startX+event.clientX-g.x,y:g.startY+event.clientY-g.y};cancelAnimationFrame(frame.current);frame.current=requestAnimationFrame(paint);}
  function up(event:PointerEvent<HTMLDivElement>){gesture.current=null;event.currentTarget.classList.remove('dragging');if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}
  return <section className={'atlas-map-layout '+(company?'has-inspector':'')} aria-label="公司与模型关系地图">
    <div className="atlas-map-board"><div className="map-board-head"><div>{company?<><button onClick={()=>choose('all')}><ArrowLeft size={14}/>全部机构</button><span>/</span><strong>{company.name}</strong></>:<strong>机构版图</strong>}</div><span>{company?'模型谱系':atlas.companies.length+' 家机构'}<i/>关系布局</span></div>
      <MobileMap company={company} matching={matching} choose={choose} openModel={openModel}/><div className="atlas-map-viewport" ref={viewport} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={()=>{gesture.current=null;viewport.current?.classList.remove('dragging');}}>
        <div className="atlas-map-plane" ref={plane}><MemoGraph company={company} matching={matching} choose={choose} openModel={openModel}/></div>
      </div>
      <div className="map-board-foot"><span><i className="map-legend-dot"/>机构{company?' → 系列 → 型号':' · 点击展开'}<small>拖动平移</small></span><div className="map-controls"><button onClick={()=>zoomBy(.8)} aria-label="缩小地图"><Minus size={15}/></button><output aria-label="地图缩放">{zoom}%</output><button onClick={()=>zoomBy(1.25)} aria-label="放大地图"><Plus size={15}/></button><button onClick={fit} aria-label="复位地图"><Focus size={16}/></button></div></div>
    </div>
    {company&&<aside className="atlas-company-peek"><div className="peek-company-mark" style={{'--brand':company.color} as CSSProperties}>{company.mark}</div><span className="atlas-eyebrow">{company.profile.type}</span><h2>{company.name}</h2><p className="peek-english">{company.english}</p><p>{company.profile.intro}</p><div className="peek-assessment"><h3>当前观察</h3><p>{company.profile.assessment}</p></div><div className="peek-products"><h3>主要产品</h3><p>{company.products.map(p=>p.name).join(' · ')}</p></div><button className="atlas-primary" onClick={()=>openCompany(company.id)}>公司档案<ArrowUpRight size={15}/></button><small>核对于 {company.profile.checkedAt}</small></aside>}
  </section>;
}
