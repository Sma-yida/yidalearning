import { ArrowUpRight, Network } from 'lucide-react';
import { atlas } from '../../lib/model-atlas';
import { sitePath } from '../../lib/site-path';
export default function AtlasEntry() {
  return <a className="atlas-entry" href={sitePath('/models/')}>
    <div className="atlas-entry-icon"><Network size={25} strokeWidth={1.4}/></div>
    <div className="atlas-entry-copy"><span>MODEL ATLAS</span><h2>模型图鉴</h2><p>{atlas.companies.length} 家机构 · {atlas.models.length} 个型号 · 独立评测</p></div>
    <div className="atlas-entry-action"><ArrowUpRight size={23}/><small>{atlas.checkedAt} 更新</small></div>
  </a>;
}
