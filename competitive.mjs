import {calcHit,exactSpeed as effectiveSpeed,effectiveSpeedRange,compareSpeedRanges} from './general.mjs';
import {boardHit} from './board.mjs';
import {getSpecies,natures,items} from './dex.mjs';
import {stat} from './engine.mjs';
import {moveDex,threats} from './profiles.mjs';
import {points} from './team.mjs';
const keys=['hp','atk','def','spa','spd','spe'], order=[1,2,5,3,4],grid='Hardy Lonely Brave Adamant Naughty Bold Docile Relaxed Impish Lax Timid Hasty Serious Jolly Naive Modest Mild Quiet Bashful Rash Calm Gentle Sassy Careful Quirky'.split(' ');
export function finalStats(p){let n=grid.indexOf(p.nature),a=order[Math.floor(n/5)],b=order[n%5],d=getSpecies(p.name);return keys.map((k,i)=>stat(d.baseStats[k],p.sp[i],a===b?1:i===a?1.1:i===b?.9:1,i===0))}
export function investigate(team,slot,foe,move,field){return structuredClone({member:team.slots[slot],slot,foe,move,field})}
export function speedComparison(p,g){
 const o=g.foe,f=g.field||{},speedField=[p.ability,o.ability].some(a=>['Cloud Nine','Air Lock'].includes(a))?{...f,weather:'None'}:f;
 const a=effectiveSpeedRange(p,{...speedField,speedStage:g.speedStage??speedField.speedStage??0,tailwind:!!g.wind,paralyzed:!!g.paralysis});
 const b=effectiveSpeedRange(o,{...speedField,speedStage:g.foeSpeedStage??speedField.speedStage??0,tailwind:!!g.foeWind,paralyzed:!!g.foeParalysis});
 return {a,b,order:compareSpeedRanges(a,b,g.kind==='slow')};
}
export function measure(p,g){
 let o=g.foe,f=g.field||{},kind=g.kind,stats=finalStats(p),v,target=g.target??1,unit='';
 if(g.afterOrb){if(!['live','survival'].includes(kind)||p.item!=='Life Orb'||['Magic Guard','Klutz','Sheer Force'].includes(p.ability))throw Error('This benchmark requires a prior confirmed Life Orb recoil on this build.');f={...f,chip:(f.chip||0)+Math.max(1,Math.floor(stats[0]/10))}}
 if(['physical','special','mixed'].includes(kind)){v=stats[0]*(kind==='physical'?stats[2]:kind==='special'?stats[4]:Math.min(stats[2],stats[4]));unit=' HP × defense';target=null}
 else if(kind==='speed'||kind==='slow'){let {a,b}=speedComparison(p,g);if(a==null||b==null)throw Error('Speed is unsupported for this set.');v=kind==='slow'?-a.max:a.min;target=kind==='slow'?1-b.min:b.max+1;unit=(kind==='slow'?' (negative Speed for lower-is-better)':' Speed')+(a.uncertain||b.uncertain?' (conservative threshold; yours '+a.min+'–'+a.max+', foe '+b.min+'–'+b.max+'; cartridge rounding unresolved)':'')}
 else if(kind==='double'){let r=boardHit(o,g.partner,p,g.move,g.second,f);if(!r.ok)throw Error(r.reason);v=r.survival;target=100;unit='% surviving roll pairs'}
 else {let attack=['ko','damage','keepDamage'].includes(kind);let m=g.move;if(!(attack?p:o).moves.includes(m))throw Error('Equip '+m+' before testing this goal.');let r=attack?calcHit(p,o,m,f):calcHit(o,p,m,f);if(!r.ok)throw Error(r.reason);if(kind==='live'){v=Math.max(r.survival===100?1:0,r.hp-r.max);unit=' HP left'}else if(kind==='survival'){v=r.survival;unit='% survival on hit'}else if(kind==='ko'){v=r.ko;unit='% KO on hit'}else{v=r.min;unit=' minimum damage';target=kind==='keepDamage'?g.target:null}}
 return {v,target,unit,met:target===null?null:v>=target}
}
const titles=['HP','Attack','Defense','Sp. Atk','Sp. Def','Speed'];
const total=a=>a.reduce((s,x)=>s+x,0);
const locked=(p,k)=>p.locks?.includes('all')||p.locks?.includes(k);
const eqNature=['Hardy','Serious','Docile','Bashful','Quirky'];
function allowedNatures(p,any){return any&&!locked(p,'nature')?[...new Set([p.nature,...(eqNature.includes(p.nature)?[]:['Hardy']),...natures.filter(n=>!eqNature.includes(n))])]:[p.nature]}
export const trainingPresets=['Balanced attacker','Maximize offensive pressure','Bulky attacker','Physical tank','Special tank','Speed-control support','Trick Room attacker','Custom competitive benchmarks'];
export function attackRole(p){let m=p.moves.map(x=>moveDex[x]).filter(x=>x&&x.category!=='Status'&&x.power>0),values=finalStats(p),physical=m.filter(x=>x.category==='Physical').length,special=m.length-physical;return !m.length?null:physical*values[1]>=special*values[3]?1:3}
export function defaultFloors(p){let f=keys.map(()=>0),i=attackRole(p);if(i!=null&&p.sp[i]>=16)f[i]=finalStats(p)[i];return f}
const qualified=h=>h.ok&&h.rolls.length===16;
const neutral={spread:true,terrain:'None',weather:'None'};
function display(p){return getSpecies(p.name)?.name||p.name}
export function suggestBenchmarks(p,catalog=threats){
 let out=[],pb=finalStats(p),pick=(kind,a)=>{a.sort((x,y)=>x.distance-y.distance||x.label.localeCompare(y.label));let uniq=new Set();for(let x of a)if(!uniq.has(x.foe.name)){uniq.add(x.foe.name);out.push(x);if(uniq.size===2)break}};
 let offense=[],survival=[],speed=[],slow=[],guardOff=[],guardDef=[],opStat=attackRole(p);
 for(let t of catalog){for(let b of t.builds){let o=b.set,fp=display(o)+' · '+b.label,base={foe:o,field:neutral,mandatory:false,priority:2,profile:b.label};
 const a=effectiveSpeed(p,neutral),z=effectiveSpeed(o,neutral);if(a!=null&&z!=null){for(let {k,arr,v} of [{k:'speed',arr:speed,v:z+1-a},{k:'slow',arr:slow,v:a-(z-1)}])if(v>0&&v<=35)arr.push({...base,kind:k,distance:v,label:(k==='speed'?'Outspeed ':'Move before ')+fp+(k==='slow'?' under Trick Room':'')})}
 for(let m of p.moves){if(!moveDex[m]?.power)continue;let h=calcHit(p,o,m,neutral);if(!qualified(h)||!h.min)continue;let step=Math.abs(h.hp-h.min)/h.hp,role=moveDex[m].category===(opStat===1?'Physical':'Special')?0:1;
 if(h.ko<100&&h.max/h.hp>=.7&&!['Focus Sash'].includes(o.item)&&o.ability!=='Sturdy')offense.push({...base,kind:'ko',target:100,move:m,distance:step+role,label:'Guarantee '+m+' KO into '+fp});
 if(!role&&h.min/h.hp>=.35)guardOff.push({...base,kind:'keepDamage',target:h.min,mandatory:true,move:m,distance:step,label:'Preserve '+m+' into '+fp+' (at least '+h.min+' HP)'})}
 for(let m of o.moves){if(!moveDex[m]?.power)continue;let h=calcHit(o,p,m,neutral);if(!qualified(h)||!h.max)continue;
 let gap=Math.abs(h.hp-h.max)/h.hp;if(h.survival<100&&h.max/h.hp<1.75)survival.push({...base,kind:'live',move:m,target:1,distance:gap,label:'Survive '+fp+' using '+m});
 if(h.survival===100&&h.max/h.hp>=.55)guardDef.push({...base,kind:'live',move:m,target:1,mandatory:true,distance:gap,label:'Keep surviving '+fp+' using '+m})}
 }}
 for(let [k,a] of [['keepDamage',guardOff],['survive',survival],['ko',offense],['speed',speed],['slow',slow],['keepLive',guardDef]])pick(k,a);
 return out
}
export function presetGoals(p,preset,suggestions){let goals=[],used=new Set();function use(fn){let x=suggestions.find(g=>fn(g)&&!used.has(g));if(x){used.add(x);goals.push(structuredClone(x))}}
 const bulk=k=>goals.push({kind:k,foe:p,field:{},priority:2,label:'Improve '+(k==='mixed'?'mixed':k)+' bulk'});
 if(preset==='Custom competitive benchmarks')return goals;
 if(['Balanced attacker','Maximize offensive pressure','Bulky attacker','Trick Room attacker'].includes(preset))use(g=>g.kind==='keepDamage');
 if(['Balanced attacker','Bulky attacker','Speed-control support','Physical tank','Special tank','Trick Room attacker'].includes(preset))use(g=>g.kind==='live'&&!g.mandatory&&(preset==='Physical tank'?moveDex[g.move]?.category==='Physical':preset==='Special tank'?moveDex[g.move]?.category==='Special':true));
 if(['Maximize offensive pressure','Balanced attacker'].includes(preset))use(g=>g.kind==='ko');
 if(['Speed-control support','Balanced attacker','Maximize offensive pressure'].includes(preset))use(g=>g.kind==='speed');
 if(preset==='Trick Room attacker')use(g=>g.kind==='slow');
 if(['Bulky attacker','Physical tank','Special tank','Speed-control support'].includes(preset))use(g=>g.kind==='live'&&g.mandatory);
 if(['Physical tank','Special tank','Bulky attacker','Speed-control support'].includes(preset))bulk(preset==='Physical tank'?'physical':preset==='Special tank'?'special':'mixed');
 if(preset==='Maximize offensive pressure'){let g=goals.find(g=>g.kind==='keepDamage');if(g)goals.push({...g,kind:'damage',mandatory:false,priority:3,label:'Maximize '+g.move+' into '+display(g.foe)})}
 return goals
}
// Exact minimum investments for independent stat floors and mandatory speed comparisons,
// evaluated over every permitted nature and per-stat point value. A locked stat never moves.
export function floorDomain(p,goals,any=false,floors=[0,0,0,0,0,0]){
 if(floors.length!==6||floors.some(n=>!Number.isInteger(n)||n<0))throw Error('Final-stat floors must be nonnegative whole numbers.');
 let ns=allowedNatures(p,any),domains=[],budget=Infinity,conflicts=new Set();let speedGoals=goals.filter(g=>g.mandatory&&['speed','slow'].includes(g.kind));
 for(let nature of ns){let base=p.sp.map((x,i)=>locked(p,'sp'+i)?x:0),high=p.sp.map((x,i)=>locked(p,'sp'+i)?x:32),low=[],maxes=[],failed=false;
 for(let i=0;i<6;i++){let ok=[];for(let n=base[i];n<=high[i];n++){let sp=[...base];sp[i]=n;let q={...p,sp,nature};if(finalStats(q)[i]<floors[i])continue;
 // effectiveSpeed checks legal budget. Values beyond the budget can never participate.
 if(i===5&&speedGoals.length&&(total(sp)>66||speedGoals.some(g=>measure(q,g).met!==true)))continue;ok.push(n)}
 if(!ok.length){failed=true;conflicts.add(i===5&&speedGoals.length?'Speed goal or Speed floor':titles[i]+' floor');break}low[i]=ok[0];maxes[i]=ok.at(-1)}
 if(!failed){let spent=total(low);budget=Math.min(budget,spent);if(spent<=66)domains.push({nature,low,high:maxes})}}
 return {domains,reason:domains.length?'':Number.isFinite(budget)?'The protected stat and Speed requirements need at least '+budget+' points across permitted natures. The budget is 66.':'No permitted nature and allocation satisfies the protected floors, locks and required Speed goals ('+[...conflicts].join(', ')+').',minPoints:Number.isFinite(budget)?budget:null}
}
// Projection is exact only for these reviewed incoming moves: with the opponent, item,
// field and nature held fixed, the hit reads the defender’s HP and one defensive stat.
const hpOnlyHits=new Set(['Make It Rain','Thunderbolt','Moonblast','Flash Cannon','Glaive Rush','High Horsepower','Earthquake','Heat Wave','Earth Power','Psychic','Psyshock','Dragon Claw','Ice Shard','Ice Beam','Shadow Ball','Rock Slide','Iron Head','Hydro Pump','Flamethrower','Hyper Voice']);
function projectionBound(p,g,domains){let isSpeed=['speed','slow'].includes(g.kind),isHit=['live','survival'].includes(g.kind)&&hpOnlyHits.has(g.move);
 if(!isSpeed&&!isHit)return null;
 let axes=isSpeed?[5]:[0,g.move==='Psyshock'||moveDex[g.move]?.category==='Physical'?2:4],best=-Infinity,target=null,visited=0;
 for(let d of domains){let sp=[...d.low];function walk(k,spent){if(k===axes.length){try{let r=measure({...p,sp,nature:d.nature},g);best=Math.max(best,r.v);target=r.target;visited++}catch{}return}
 let i=axes[k],start=d.low[i];for(let v=start;v<=d.high[i]&&spent+v-start<=66;v++){sp[i]=v;walk(k+1,spent+v-start)}sp[i]=start}walk(0,total(d.low))}
 return visited?{best,target,possible:best>=Number(target),checked:visited}:null
}
function warnings(p,c){let a=finalStats(p),b=finalStats(c.set),k=attackRole(p),w=[];if(k!=null&&b[k]<a[k]){let loss=(1-b[k]/a[k])*100;w.push((loss>=10?'Major offensive trade-off. ':'')+titles[k]+' falls '+a[k]+' → '+b[k]+' ('+loss.toFixed(1)+'% lower). Check an equipped attack against a real target before applying.')};return w}
// Count only allocations that fit the shared 66-point budget. Each vector is counted once per nature.
export function countLegalSpreads(domains){
 let total=0;for(let d of domains){let bins=Array(67).fill(0);bins[0]=1;for(let i=0;i<6;i++){let next=Array(67).fill(0);for(let j=0;j<67;j++)if(bins[j])for(let v=d.low[i];v<=d.high[i]&&j+v<=66;v++)next[j+v]+=bins[j];bins=next}total+=bins.reduce((a,b)=>a+b,0)}return total
}
export function planSpreads(p,goals,tryNature=false,options={}){
 if(!goals.length)throw Error('Add at least one benchmark.');points(p.sp);
 const floors=options.floors||keys.map(()=>0),baseline=goals.map(g=>measure(p,g)),domain=floorDomain(p,goals,tryNature,floors),seen=new Map(),baseStats=finalStats(p),important=attackRole(p),expensive=goals.some(g=>g.kind==='double'),limit=Math.min(expensive?460:8500,Math.max(1,options.searchBudget||Infinity));
 if(!domain.domains.length)return {baseline,candidates:[],legalSpace:0,skipped:0,examined:0,exact:true,reason:domain.reason};
 const bounds=goals.map((g,i)=>i<6&&baseline[i].met===false?projectionBound(p,g,domain.domains):null),noSolo=bounds.map(x=>x?.possible===false);
 const notes=bounds.flatMap((b,i)=>b&&!b.possible?[(goals[i].label||goals[i].kind)+' is unreachable with the selected floors, locks, nature options and mandatory Speed constraints. Best '+(goals[i].kind==='slow'?Math.abs(b.best):b.best)+baseline[i].unit+'; needs '+(goals[i].kind==='slow'?Math.abs(b.target):b.target)+'. The calculation checked '+b.checked+' relevant allocations.']:[]);

 const rank=(a,b)=>a.requiredMiss-b.requiredMiss||a.requiredGap-b.requiredGap||a.missWeight-b.missWeight||a.loss-b.loss||a.regret-b.regret||a.edit-b.edit||a.cost-b.cost;
 const norm=(v,n)=>v/Math.max(1,Math.abs(n));let count=0,skipped=0;
 function add(sp,d){if(count>=limit)return;let key=d.nature+'/'+sp.join('/');if(seen.has(key)||total(sp)>66||sp.some((v,i)=>v<d.low[i]||v>d.high[i]))return;count++;let set={...p,nature:d.nature,sp},results;try{results=goals.map(g=>measure(set,g))}catch{seen.set(key,null);skipped++;return}
 let missed=0,requiredMiss=0,requiredGap=0,loss=0,missWeight=0;for(let i=0;i<goals.length;i++){let g=goals[i],w=g.priority||2,r=results[i],gap=r.target===null?-norm(r.v-baseline[i].v,baseline[i].v):norm(Math.max(0,r.target-r.v),r.target);if(r.met===false){missed++;if(g.mandatory){requiredMiss++;requiredGap+=gap*w}else missWeight+=w}if(!noSolo[i])loss+=gap*w}
 let s=finalStats(set),regret=s.reduce((a,v,i)=>a+Math.max(0,baseStats[i]-v)/baseStats[i]*(i===important?3:1+p.sp[i]/32),0),cost=total(sp),edit=sp.reduce((a,v,i)=>a+Math.abs(v-p.sp[i]),p.nature===d.nature?0:1);
 seen.set(key,{set,results,requiredMiss,requiredGap,missWeight,missed,loss,regret,cost,edit})}
 let ns=domain.domains,legalSpace=countLegalSpreads(ns),exact=legalSpace<=limit;
 if(exact){for(let d of ns){function rec(i,sp,used){if(i===6){add(sp,d);return}for(let v=d.low[i];v<=Math.min(d.high[i],66-used);v++)rec(i+1,[...sp,v],used+v)}rec(0,[],0)}}
 else {let rng=5919;const next=()=>((rng=(Math.imul(1664525,rng)+1013904223)>>>0)/4294967296);for(let d of ns){let low=d.low,indices=keys.map((_,i)=>i).filter(i=>d.high[i]>low[i]);add([...low],d);let orig=p.sp.map((x,i)=>Math.min(d.high[i],Math.max(x,low[i])));for(let i of [...indices].sort((a,b)=>p.sp[a]-p.sp[b]))orig[i]-=Math.min(orig[i]-low[i],Math.max(0,total(orig)-66));add(orig,d);
 const batches=expensive?4:100;for(let j=0;j<batches;j++){let sp=[...low],order=indices.map(i=>[next(),i]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);for(let [k,i] of order.entries()){let room=Math.min(d.high[i]-sp[i],66-total(sp));sp[i]+=j%3===0||k===order.length-1?room:Math.floor(next()*(room+1))}add(sp,d)}}
 for(let step of [8,4,2,1]){let ranked=[...seen.values()].filter(Boolean).sort(rank),front=ranked.slice(0,expensive?2:10);
 // Seed from individual goal leaders as well, so incompatible goals each get a search foothold.
 for(let i=0;i<goals.length&&!expensive;i++){let candidate=ranked.reduce((best,x)=>!best||x.results[i].v>best.results[i].v?x:best,null);if(candidate&&!front.includes(candidate))front.push(candidate)}
 for(let c of front){let d=ns.find(x=>x.nature===c.set.nature);for(let i=0;i<6;i++)for(let j=-1;j<6;j++){if(i===j)continue;for(let sign of [-1,1]){let s=[...c.set.sp];s[i]+=sign*step;if(j>=0)s[j]-=sign*step;add(s,d)}}}}}
 let ranked=[...seen.values()].filter(Boolean).sort(rank);if(!ranked.length)return {baseline,legalSpace,skipped,examined:0,candidates:[],exact:false,reason:'No candidate had supported calculations for every benchmark.'};
 // Dominance uses uncapped measured outcomes, original-stat preservation and spent points.
 const dominates=(a,b)=>a.regret<=b.regret&&a.cost<=b.cost&&a.results.every((r,i)=>r.v>=b.results[i].v)&&(a.regret<b.regret||a.cost<b.cost||a.results.some((r,i)=>r.v>b.results[i].v));
 const valid=ranked.filter(x=>!x.requiredMiss),pool=valid.length?valid:ranked,optionsOut=[];
 function addFront(c){if(!c||optionsOut.some(x=>x.results.every((r,i)=>r.v===c.results[i].v)&&x.regret===c.regret))return;let better=pool.find(a=>dominates(a,c));while(better){c=better;better=pool.find(a=>dominates(a,c))}if(!optionsOut.includes(c))optionsOut.push(c)}
 addFront(pool[0]);addFront([...pool].sort((a,b)=>a.regret-b.regret||rank(a,b))[0]);for(let i=0;i<goals.length&&optionsOut.length<4;i++)addFront([...pool].sort((a,b)=>b.results[i].v-a.results[i].v||rank(a,b))[0]);
 if(exact&&!skipped&&!valid.length&&goals.every((g,i)=>!g.mandatory||ranked.some(x=>x.results[i].met===true)))notes.push('Each mandatory benchmark can be met separately. No single legal spread meets them together.');
 for(let c of optionsOut){c.warnings=warnings(p,c);if(c.edit&&!c.results.some((r,i)=>r.met===true&&baseline[i].met===false)&&!c.results.some((r,i)=>r.target===null&&r.v>baseline[i].v))c.benchmarkNote='This change clears no additional requested benchmark compared with the original. Review what you would give up before applying.'}return {baseline,legalSpace,skipped,bounds,notes,candidates:optionsOut,examined:ranked.length,exact:exact&&!skipped,reason:valid.length?'':exact&&!skipped?'Every permitted allocation was checked. None met all mandatory goals. The nearest results are diagnostic only.':'No tested spread met all mandatory goals. The nearest results are diagnostic only. A different spread may work.'}
}


export function supportAlternatives(p,goals,team){
 let species=getSpecies(p.name),teamSlots=(team?.slots||[]).filter(x=>x.name),out=[];
 const mates=teamSlots.filter(x=>{let d=getSpecies(x.name);return !!(d&&species&&d.num!==species.num&&(!d.requiredItem||d.requiredItem===x.item)&&!(d.requiredItem&&species.requiredItem)&&(!x.item||x.item==='None'||items.includes(x.item))&&(!x.item||x.item==='None'||x.item!==p.item)&&d.abilities.includes(x.ability)&&Array.isArray(x.moves)&&!x.extra?.length&&teamSlots.every(y=>y===x||(getSpecies(y.name)?.num!==d.num&&(!x.item||x.item==='None'||x.item!==y.item))))});
 function canUse(q,m){return q.item!=='Assault Vest'&&q.moves.includes(m)&&getSpecies(q.name)?.learnset.includes(m)&&moveDex[m]?.category==='Status'}
 function partnerField(q,g){let f={...g.field},weather={Drought:'Sun',Drizzle:'Rain','Sand Stream':'Sand','Snow Warning':'Snow'}[q.ability],terrain={'Grassy Surge':'Grassy','Electric Surge':'Electric','Psychic Surge':'Psychic','Misty Surge':'Misty'}[q.ability],suppress=[q.ability,p.ability,g.foe.ability].some(x=>['Cloud Nine','Air Lock'].includes(x));if(weather)f.weather=weather;if(terrain)f.terrain=terrain;if(suppress)f.weather='None';
 let text=(weather?' '+display(q)+' is the last weather setter ('+weather+').':'')+(terrain?' '+display(q)+' is the last terrain setter ('+terrain+').':'')+(suppress?' Weather is suppressed.':'');return {f,text}}
 for(let g of goals){if(!g.foe||!['live','survival','double','speed','ko'].includes(g.kind))continue;let prev=measure(p,g);if(prev.met)continue;
 function check(label,set,next,detail){try{let z=measure(set,next);if(z.v>prev.v)out.push(label+' improves '+g.label+' from '+prev.v+' to '+z.v+z.unit+'. '+detail+(z.met?' Meets this benchmark.':' Still misses this benchmark.'))}catch{}}
 if(g.kind==='speed'&&!g.wind){for(let q of mates.filter(x=>canUse(x,'Tailwind'))){let {f,text}=partnerField(q,g);check(display(q)+' setting Tailwind',p,{...g,field:f,wind:true},'Requires the partner and an established Tailwind at equal priority.'+text)}}
 if(g.kind==='ko'&&!g.field?.helpingHand){for(let q of mates.filter(x=>canUse(x,'Helping Hand'))){let {f,text}=partnerField(q,g);check(display(q)+' using Helping Hand',p,{...g,field:{...f,helpingHand:true}},'Consumes the partner’s move this turn.'+text)}}
 if(['live','survival'].includes(g.kind)){let h=calcHit(g.foe,p,g.move,g.field);if(!h.ok)continue;
 if(h.survival>0&&h.survival<100)out.push('With the original set, accepting a damage roll instead of requiring guaranteed survival gives '+h.survival+'% survival if '+g.move+' lands. No SP change.');
 if(!g.field?.chip&&p.item!=='Focus Sash'&&!getSpecies(p.name)?.requiredItem&&!locked(p,'item')&&!(team?.slots||[]).some(x=>getSpecies(x.name)?.num!==getSpecies(p.name)?.num&&x.item==='Focus Sash'))check('Equipping Focus Sash',{...p,item:'Focus Sash'},g,'Requires full HP and replaces '+(p.item||'the empty item slot')+'. A second hit can still KO.');
 for(let [move,key] of [['Aurora Veil','veil'],[moveDex[g.move]?.category==='Physical'?'Reflect':'Light Screen',moveDex[g.move]?.category==='Physical'?'reflect':'lightScreen']]){for(let q of mates.filter(x=>canUse(x,move)&&!g.field?.[key])){let {f,text}=partnerField(q,g);if(move!=='Aurora Veil'||f.weather==='Snow')check(display(q)+' setting '+move,p,{...g,field:{...f,[key]:true}},'Assumes the screen is already active'+(move==='Aurora Veil'?' after successful setup in snow':'')+'.'+text)}}
 let guard=mates.find(x=>canUse(x,'Wide Guard'));if(guard&&['spread-all','spread-foes'].includes(moveDex[g.move]?.targets))out.push(display(guard)+' can use Wide Guard against '+g.move+'. If Wide Guard succeeds, that spread attack deals zero damage. This spends the partner’s action and does not stop a single-target follow-up.');
 }}if(out.length&&goals.length>1)out.push('These are separate benchmark comparisons. One partner has one action per turn. To combine Tailwind and a guard, establish Tailwind on an earlier turn and keep the partner available.');return [...new Set(out)]
}


