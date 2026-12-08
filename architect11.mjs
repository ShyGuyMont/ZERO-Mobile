import {getSpecies} from './dex.mjs';
import {generateDiscoveryBuilds} from './discovery10.mjs';
import {audit} from './team.mjs';
export const identity11=s=>JSON.stringify([s.name,s.item,s.ability,s.nature,s.sp,s.moves]);
export const teamID11=t=>JSON.stringify(t.slots.map(identity11));
export function locked11(base,candidate,scope='exact'){
 if(!candidate||candidate.name!==base.name)return false;
 if(scope==='exact'||base.locks?.includes('all'))return identity11(base)===identity11(candidate);
 for(const k of base.locks||[]){if(/^move[0-3]$/.test(k)){if(base.moves[+k.slice(4)]!==candidate.moves[+k.slice(4)])return false}else if(/^sp[0-5]$/.test(k)){if(base.sp[+k.slice(2)]!==candidate.sp[+k.slice(2)])return false}else if(JSON.stringify(base[k])!==JSON.stringify(candidate[k]))return false}return true
}
const families=[['Tailwind','Electroweb','Icy Wind','Thunder Wave'],['Trick Room'],['Rage Powder','Follow Me','Helping Hand'],['Wide Guard','Reflect','Light Screen','Aurora Veil'],['Swords Dance','Nasty Plot','Dragon Dance','Quiver Dance']];
export function teamIdentity11(t){let m=t.slots.flatMap(p=>p.moves),ab=t.slots.map(p=>p.ability),res=families.flatMap((moves,i)=>moves.some(x=>m.includes(x))?[['fast speed control','Trick Room','partner support','team protection','setup'][i]]:[]);res.push(...ab.filter(x=>['Sand Stream','Snow Warning','Drought','Drizzle','Grassy Surge','Psychic Surge','Electric Surge'].includes(x)));res.push(...t.slots.filter(p=>getSpecies(p.name)?.requiredItem).map(p=>'Mega '+p.name.replace(/-Mega.*/,'')));return [...new Set(res)].sort()}
export function architectSelect11(candidates,incumbents,{team,fix,scope,depth,validate,evaluate,makeRoster,alternatives,trade=(_before,_after)=>({blocked:false,notes:[]})}){
 const limit=depth==='deep'?18:depth==='standard'?12:7, rows=new Map(),log=[],family=new Set();let evaluated=0,refused=0,paired=0,roleBlocked=0;
 function add(t,kind,label,independent=kind==='search',parent=null){if(!t||!Array.isArray(t.slots)||t.slots.length!==6||t.slots.some(p=>!p?.name))return;const reason=validate(t);if(reason){refused++;if(kind==='incumbent')log.push({label,reason});return}const change=parent?trade(parent,t):{blocked:false,notes:[]};if(change.blocked){roleBlocked++;return}const key=teamID11(t);let r=rows.get(key);if(!r){const data=evaluate(t);if(!data)return;r={...data,roster11:t,trade11:change.notes,kind11:kind,label11:label,identity11:teamIdentity11(t)};rows.set(key,r);evaluated++}if(kind==='incumbent'){r.inc11=true;log.push({label,score:r.value11,team:t})}else r.fresh11=true;if(independent)r.independent11=true;return r}
 const initial=candidates.slice(0,limit).map(r=>add(makeRoster(r),'search','Whole-team search')).filter(Boolean);
 // Allow one additional screen for a different plan just beyond the depth cutoff.
 const known=new Set(initial.map(r=>r.identity11.join('|')));let extraPlan=0;
 for(const candidate of candidates.slice(limit,limit*2)){const t=makeRoster(candidate);if(t?.slots.every(p=>p?.name)&&!known.has(teamIdentity11(t).join('|'))){const x=add(t,'search','Different plan beyond the shortlist');if(x){initial.push(x);extraPlan=1;break}}}
 for(const [i,t] of incumbents.entries())add(t,'incumbent',t.title||'Previous result '+(i+1));
 const seeds=[...new Set([...initial.slice(0,3),...[...rows.values()].filter(r=>r.inc11).sort((a,b)=>b.value11-a.value11).slice(0,2)])];
 for(const r of seeds){let t=r.roster11,versions=[];for(const [i,p] of t.slots.entries()){if(fix[i]&&scope[i]!=='species'||p.locks?.includes('all'))continue;
 let opts=alternatives(p,i,t),checked=0;for(const raw of opts){const s=fix[i]&&scope[i]==='species'?projectLocks11(p,raw):raw;if(checked>=(depth==='deep'?5:depth==='standard'?3:2))break;if(!locked11(p,s,'species')||identity11(s)===identity11(p))continue;let next={...t,slots:t.slots.map((q,j)=>i===j?{...q,item:s.item,nature:s.nature,ability:s.ability,sp:s.sp,moves:s.moves}:q)};let v=add(next,'joint','Alternative '+p.name+' role',!!r.independent11,t);if(v){checked++;versions.push({i,p:next.slots[i],v})}}
 } versions.sort((a,b)=>b.v.value11-a.v.value11);for(let i=0;i<Math.min(4,versions.length);i++)for(let j=i+1;j<Math.min(7,versions.length);j++){let a=versions[i],b=versions[j];if(a.i===b.i)continue;let next={...t,slots:t.slots.map((p,k)=>k===a.i?a.p:k===b.i?b.p:p)};if(add(next,'joint','Coordinated role changes',!!r.independent11,t))paired++}
 }
 const sorted=[...rows.values()].sort((a,b)=>b.value11-a.value11||Number(b.inc11||false)-Number(a.inc11||false)||teamID11(a.roster11).localeCompare(teamID11(b.roster11)));
 let selected=[];for(const r of sorted){let k=r.identity11.join('|');if(!family.has(k)){family.add(k);selected.push(r)}if(selected.length===3)break}for(const r of sorted){if(selected.length===3)break;if(!selected.includes(r))selected.push(r)}
 return {selected,trace:{evaluated,refused,paired,roleBlocked,baseline:log,independent:sorted.find(r=>r.independent11)?.value11??null,baselineOnly:sorted.find(r=>r.inc11)?.value11??null,fresh:sorted.find(r=>r.fresh11&&!r.inc11)?.value11??null,retained:sorted[0]?.value11??null,identities:family.size,extraPlan,shortlist:initial.length},sorted}
}
export function projectLocks11(base,proposal){
 if(base.name!==proposal.name||base.locks?.includes('all'))return base;let p={...proposal,moves:[...proposal.moves],sp:[...proposal.sp]},locked=new Set(base.locks||[]);
 for(const k of ['ability','item','nature'])if(locked.has(k))p[k]=base[k];
 const pins=Array.from({length:4},(_,i)=>locked.has('move'+i)?base.moves[i]:null),queue=[...new Set([...proposal.moves,...base.moves].filter(m=>m&&!pins.includes(m)))];p.moves=pins.map(m=>m===null?(queue.shift()||''):m);
 for(let i=0;i<6;i++)if(locked.has('sp'+i))p.sp[i]=base.sp[i];
 let excess=p.sp.reduce((a,b)=>a+b,0)-66;for(const i of [0,1,2,3,4,5].filter(i=>!locked.has('sp'+i)).sort((a,b)=>p.sp[a]-p.sp[b]||a-b)){if(excess<=0)break;let n=Math.min(excess,p.sp[i]);p.sp[i]-=n;excess-=n}
 return p
}
export function possibleBuilds11(p,team){let r=generateDiscoveryBuilds(p.name,{limit:12}),want=team.slots.some(s=>s.moves.includes('Trick Room'))?'room':!team.slots.some(s=>s.moves.includes('Tailwind'))?'speed-control':p.sp[1]>=p.sp[3]?'special':'physical';return [...r].sort((a,b)=>Number(b.role===want)-Number(a.role===want)).map(x=>x.set)}

