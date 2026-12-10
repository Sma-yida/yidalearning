import { ArrowUpRight, Network } from 'lucide-react';
import { atlas } from '../../lib/model-atlas';
import { sitePath } from '../../lib/site-path';

export default function AtlasEntry() {
  return <a className="atlas-entry" href={sitePath('/models/')}>
    <div className="atlas-entry-icon"><Network size={25} strokeWidth={1.4} /></div>
    <div className="atlas-entry-copy"><span>常用参考 <i /> MODEL ATLAS</span><h2>模型图鉴</h2>
      <p>从公司、模型到使用场景，把层出不穷的名字连起来。</p></div>
    <div className="atlas-entry-map" aria-hidden="true"><span>公司</span><i /><span>模型</span><i /><span>场景</span></div>
    <div className="atlas-entry-action"><ArrowUpRight size={23} /><small>{atlas.companies.length} 家机构 · {atlas.models.length} 个型号</small></div>
  </a>;
}
