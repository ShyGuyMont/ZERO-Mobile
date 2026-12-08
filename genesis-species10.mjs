import {species,getSpecies} from './dex.mjs';
import {moveDex} from './profiles.mjs';
import {generateDiscoveryBuilds} from './discovery10.mjs';
export const speciesStrategies10={open:'Joint species and role search, including Discovery',catalog:'Joint search with catalog sets only',archive:'Previous catalog search'};
export const limits10=depth=>depth==='deep'?{slate:152,forms:60,extend:24000,swap:3400}:depth==='quick'?{slate:72,forms:30,extend:9600,swap:1200}:{slate:104,forms:42,extend:15000,swap:2000};
const roleIDs=['physical','special','bulky','speed-control','support','room'],control=['Tailwind','Trick Room','Icy Wind','Electroweb','Thunder Wave'],support=['Follow Me','Rage Powder','Helping Hand','Wide Guard','Reflect','Light Screen','Aurora Veil','Parting Shot','Fake Out'],conditions={rain:['Drizzle','Swift Swim','Rain Dance'],sun:['Drought','Chlorophyll','Sunny Day'],sand:['Sand Stream','Sand Rush','Sandstorm'],room:['Trick Room'],wind:['Tailwind'],psychic:['Psychic Surge','Psychic Terrain'],grassy:['Grassy Surge','Grassy Terrain'],electric:['Electric Surge','Electric Terrain']};
const has=(a,b)=>a.some(x=>b.includes(x)),tag=(d,r)=>r==='physical'?d.baseStats.atk:r==='special'?d.baseStats.spa:r==='bulky'?Math.sqrt(d.baseStats.hp*(d.baseStats.def+d.baseStats.spd)/2):r==='room'?d.learnset.includes('Trick Room')?110:Math.max(0,100-d.baseStats.spe):r==='speed-control'?d.learnset.filter(m=>control.includes(m)).length*27+(d.abilities.includes('Prankster')?32:0)+d.baseStats.spe*.3:d.learnset.filter(m=>support.includes(m)).length*17+(d.abilities.some(a=>['Intimidate','Friend Guard','Prankster'].includes(a))?30:0);
const namekey=p=>JSON.stringify([p.name,p.item,p.ability,p.nature,[...p.moves].sort(),p.sp]);
const planOpts=o=>o.weather==='dedicated snow'?['Snow Warning','Slush Rush','Snowscape','Blizzard','Aurora Veil']:(conditions[o.plan]||[]);
export function discoverySeeds10(core,available,o,valid){let budget=limits10(o.comparisonDepth),catalogFamilies=new Set(available.map(p=>getSpecies(p.set.name)?.num)),used=new Set(core.map(p=>getSpecies(p.name)?.num)),roleNeeds=roleIDs.filter(r=>r!=='room'||o.plan==='room'||core.some(p=>p.moves.includes('Trick Room'))),pos=planOpts(o),records=species.filter(d=>!d.battleOnly&&!used.has(d.num)),coreTypes=core.flatMap(p=>getSpecies(p.name)?.types||[]),focus=getSpecies(o.challengeName||''),priority=d=>(focus?.id===d.id?999:0)+(has([...d.abilities,...d.learnset],pos)?18:0)+Math.min(2,d.types.filter(t=>!coreTypes.includes(t)).length)*3;
 // Each round proposes one form in each potential job. Generated sets still need measured pressure, survival, or a real support job to compete for the numeric shortlist.
 let builds=records.flatMap(d=>generateDiscoveryBuilds(d.showdownName,{limit:12}).map(b=>({d,b}))),keys=new Set(available.map(p=>namekey(p.set))),viable=builds.filter(({b})=>valid(b.set)&&!keys.has(namekey(b.set))),bins=roleNeeds.map(role=>viable.filter(({b})=>b.role===role)),groupedTypes=[...new Set(records.flatMap(d=>d.types))].map(type=>viable.filter(({d,b})=>d.types.includes(type)&&['physical','special'].includes(b.role)));
 let score=({d,b})=>tag(d,b.role)+priority(d)+(b.set.moves.some(m=>control.includes(m))&&!core.some(p=>p.moves.some(m=>control.includes(m)))?12:0);
 const order=(a,b)=>score(b)-score(a)||a.b.id.localeCompare(b.b.id);for(let g of [...bins,...groupedTypes])g.sort(order);
 let chosen=new Map();function take(z){if(z&&!chosen.has(z.d.id)&&chosen.size<budget.forms)chosen.set(z.d.id,z)}
 if(focus)take(viable.find(z=>z.d.id===focus.id));for(let g of bins)take(g[0]);for(let g of groupedTypes)take(g[0]);for(let i=1;i<viable.length&&chosen.size<budget.forms;i++){let any=false;for(let g of bins)if(g[i]){take(g[i]);any=true}if(!any)break}
 let sets=[],outside=new Set();for(let {d,b} of chosen.values()){let other=viable.filter(x=>x.d.id===d.id&&x.b.role!==b.role).sort(order)[0]?.b,distinct=viable.find(x=>x.d.id===d.id&&x.b.role===b.role&&x.b.set.item!==b.set.item)?.b;
 for(let x of [b,other,distinct].filter(Boolean)){let k=namekey(x.set);if(keys.has(k))continue;keys.add(k);sets.push({set:x.set,role:x.role,discovery:true,source:'Discovery / '+x.role+' / legal modeled set, no observed usage'});if(!catalogFamilies.has(d.num))outside.add(d.num)}}
 return {sets,scanned:records.length,forms:chosen.size,externalFamilies:outside.size,roles:roleNeeds,attempted:builds.length,eligible:viable.length};

}
const roleSet=x=>[...(x.physical?['physical']:[]),...(x.special?['special']:[]),...x.style,...(x.setter?['snow setter']:[]),...(x.independent?['independent damage']:[])];
const RC=new WeakMap();const jobs=x=>{if(!RC.has(x))RC.set(x,roleSet(x));return RC.get(x)};
function context(a){let have=new Map(),ak=[],sv=[],pr=[];for(let z of a){for(let j of jobs(z))have.set(j,(have.get(j)||0)+1);for(let [i,h] of z.hits.entries()){ak[i]=(ak[i]||0)+Number(h.ko);sv[i]=(sv[i]||0)+Number(h.survive);pr[i]=(pr[i]||0)+Number(h.pressure)}}return {have,ak,sv,pr}}
function marginal(x,c,o,lane){let value=0;let target=planOpts(o);for(let j of jobs(x)){let count=c.have.get(j)||0,b=o.required.includes(j)?4:j==='physical'||j==='special'?2:1;value+=b*(count===0?2:count===1?.35:0)}
 if(target.length&&has([...x.p.moves,x.p.ability],target))value+=3;if(o.weather==='dedicated snow'&&(x.setter||x.hits.some(h=>h.snowSpeed||h.snowDefense||h.snowAccuracy)))value+=3;
 for(let [i,h] of x.hits.entries()){value+=h.ko*(c.ak[i]?1:3)+(h.pressure?1:0)*(c.pr[i]?.15:1)+(h.survive?1:0)*(c.sv[i]?.2:lane===2?2:1)+(h.complete?.25:0)}
 return value}
const fixedKey=x=>x.k;
export function rankedSlate10(core,pool,o){let c=context(core),b=limits10(o.comparisonDepth),rows=pool.map(x=>({x,value:marginal(x,c,o,0)})).sort((a,b)=>b.value-a.value||fixedKey(a.x).localeCompare(fixedKey(b.x)));let out=[],seen=new Set(),counts=new Map();
 function take(x,max){if(!x||seen.has(x.k)||(counts.get(x.num)||0)>=max||out.length>=b.slate)return;out.push(x);seen.add(x.k);counts.set(x.num,(counts.get(x.num)||0)+1)}
 if(o.architect11&&o.order11!=='legacy'){
 // Reserve a fraction of the same slate for complementary sets. No credit in the final score.
 const leads=rows.slice(0,Math.max(3,Math.floor(b.slate/12)));for(let lead of leads){let x=lead.x;take(x,2);let next=context([...core,x]);let best=rows.filter(r=>r.x.num!==x.num&&(!x.p.item||r.x.p.item!==x.p.item)).map(r=>({x:r.x,n:marginal(r.x,next,o,2)+(x.p.moves.includes('Earthquake')&&(r.x.types.includes('Flying')||r.x.p.ability==='Levitate')?2:0)+(r.x.p.moves.includes('Tailwind')&&x.hits.some(h=>h.pressure)?1:0)})).sort((a,b)=>b.n-a.n||a.x.k.localeCompare(b.x.k))[0];take(best?.x,2)}
 }
 for(let f of rows.slice(0,Math.floor(b.slate*.25)))take(f.x,2);
 let labels=[...new Set([...o.required,'physical','special','speed control','redirection','priority','disruption','pivot','protection','setup','independent damage','snow setter'])],by=labels.map(j=>rows.filter(r=>jobs(r.x).includes(j)));
 let focus=getSpecies(o.challengeName||'');if(focus)for(let r of rows.filter(r=>r.x.num===focus.num).slice(0,2))take(r.x,2);
 for(let i=0;i<rows.length&&out.length<Math.floor(b.slate*.75);i++)for(let list of by)if(list[i])take(list[i].x,2);
 for(let cap of [2,3,8])for(let r of rows)take(r.x,cap);return out}
export function branch10(a,pool,o,lane,limit){let c=context(a),rank=pool.map(x=>{let s=marginal(x,c,o,lane);if(o.architect11&&o.order11!=='legacy'){
 if(lane===1)s+=x.hits.reduce((v,h,i)=>v+(c.ak[i]===0&&c.sv[i]===0?(h.ko?6:h.survive?3:0):0),0);
 if(lane===2){s+=a.some(v=>o.publicPairs11?.has(v.p.name+'|'+x.p.name))?1.5:0;const allySpread=a.some(z=>z.p.moves.includes('Earthquake'));if(allySpread&&(x.types.includes('Flying')||x.p.ability==='Levitate'))s+=3;const wantSlow=a.some(z=>z.p.moves.includes('Trick Room'));if(wantSlow&&getSpecies(x.p.name).baseStats.spe<=65&&x.hits.some(z=>z.pressure))s+=2}
 if(lane===3&&x.hits.some((z,i)=>z.ko&&c.ak[i]===0)&&!a.some(v=>v.special&&x.special||v.physical&&x.physical))s+=3
 }return {x,s}}).sort((a,b)=>b.s-a.s||fixedKey(a.x).localeCompare(fixedKey(b.x)));let result=[],used=new Set(),ids=new Map(),take=(x,max)=>{if(!x||used.has(x.k)||(ids.get(x.num)||0)>=max||result.length>=limit)return;used.add(x.k);ids.set(x.num,(ids.get(x.num)||0)+1);result.push(x)};for(let r of rank.slice(0,Math.ceil(limit/2)))take(r.x,2);for(let j of ['speed control','special','physical','pivot','priority','redirection','setup','snow setter'])take(rank.find(r=>!used.has(r.x.k)&&jobs(r.x).includes(j))?.x,2);for(let cap of [2,3,8])for(let r of rank)take(r.x,cap);return result}
export function usedJobs10(roster){return roster.map(x=>({name:x.p.name,jobs:jobs(x),damageCases:x.hits.filter(h=>h.ko).length,survivalCases:x.hits.filter(h=>h.survive).length,covered:x.hits.filter(h=>h.complete).length}))}
