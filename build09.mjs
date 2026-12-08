import {recoilTrial10,sashTrial10,itemAssumptions10} from './optimizer10.mjs';
import {phaseSlots} from './phase07.mjs';
import {getSpecies} from './dex.mjs';
import {threats,moveDex} from './profiles.mjs';
import {defaultFloors,finalStats,measure,suggestBenchmarks,supportAlternatives,planSpreads} from './competitive.mjs';
const copy=x=>structuredClone(x);
const closed=(p,k)=>p.locks?.includes('all')||p.locks?.includes(k);
const key=p=>JSON.stringify([p.name,p.item,p.ability,p.nature,p.moves,p.sp]);
const cache=new Map();
const read=(p,g)=>{try{let r=measure(p,g);return Number.isFinite(r.v)?r:{met:null,v:null,target:g.target??null,reason:'No supported numerical result.'}}catch(e){return {met:null,v:null,target:g.target??null,reason:e.message}}};
export function buildRole(p,requested='auto'){
 if(!['auto','flexible','',undefined].includes(requested))return requested;
 if(p.moves.includes('Trick Room'))return 'Trick Room setter';
 if(p.moves.includes('Aurora Veil'))return 'screen support';
 if(p.moves.some(m=>['Tailwind','Icy Wind','Electroweb','Thunder Wave'].includes(m)))return 'speed control';
 if(p.item==='Assault Vest')return 'special bulk';
 return 'offensive pressure'
}
function getGoals(p,role,weather,terrain){let id=key(p)+'|'+role+'|'+weather+'|'+terrain;if(cache.has(id))return copy(cache.get(id));
 let source=suggestBenchmarks(p),goals=[],used=new Set(),field={weather,terrain,spread:true};
 const take=(fn,protect=false)=>{for(let old of source){if(!fn(old)||used.has(old))continue;let g={...copy(old),field:{...old.field,...field},mandatory:protect,priority:protect?3:2};if(g.kind==='keepDamage'){let r=read(p,{...g,kind:'damage'});if(r.v==null||!r.v)continue;g.target=Math.min(r.v,finalStats(g.foe)[0]);g.label='Keep '+g.move+' at '+g.target+' minimum damage into '+g.foe.name+' ('+g.profile+')'}if(g.kind==='ko')g.label='KO '+g.foe.name+' with '+g.move+' on every landed damage roll ('+g.profile+')';let result=read(p,g);if(result.v==null||protect&&result.met!==true||!protect&&result.met===true)continue;used.add(old);goals.push(g);break}};
 take(g=>g.kind==='keepDamage',true);take(g=>g.kind==='live'&&g.mandatory,true);
 if(/speed|support|Trick Room/i.test(role))take(g=>g.kind===(/Trick Room/i.test(role)?'slow':'speed'));
 if(/bulk|pivot|support|tank|setter/i.test(role))take(g=>g.kind==='live'&&!g.mandatory);
 else take(g=>g.kind==='ko');
 if(/speed|Trick Room/i.test(role)){let kind=/Trick Room/i.test(role)?'slow':'speed',nearest=null;for(let t of threats)for(let b of t.builds){let g={kind,foe:b.set,field,priority:3,mandatory:true,profile:b.label,label:'Keep moving before '+b.set.name+' ('+b.label+')'+(kind==='slow'?' under established Trick Room':' at equal priority')};let r=read(p,g);if(r.met===true&&r.v!=null){let lead=r.v-r.target;if(!nearest||lead<nearest.lead)nearest={g,lead}}}if(nearest)goals.push(nearest.g)}
 if(cache.size>=80)cache.delete(cache.keys().next().value);cache.set(id,copy(goals));return goals
}
export function benchmarkBuild(team,slot,o={}){
 let phase=phaseSlots(team.slots,o.megaSlot??-1),p=phase.slots[slot];if(!p?.name||phase.ambiguous||phase.gaps.length)throw Error('Choose one Mega and verify the entry forms before preparing benchmarks.');
 let ref=o.reference||p,role=buildRole(ref,o.role),weather=o.weather||'None',terrain=o.terrain||'None',goals=copy(o.goals||getGoals(ref,role,weather,terrain)),baseline=goals.map(g=>read(ref,g)),current=goals.map(g=>read(p,g)),floors=defaultFloors(ref),notes=[];
 let missed=goals.flatMap((g,i)=>g.mandatory&&current[i].met!==true?[{label:g.label,reason:current[i].reason||'Below the required threshold.'}]:[]);
 let support=[];for(let i=0;i<goals.length;i++){if(current[i].met===false)try{support.push(...supportAlternatives(p,[goals[i]],{...team,slots:phase.slots}))}catch{}}
 if(!goals.length)notes.push('No suitable supported thresholds were found. Add a specific opponent and move before drawing conclusions.');
 if(support.length>1)notes.push('Partner lines are separate actions. Confirm the partner is brought, alive and free to act.');
 if(role==='Trick Room setter')notes.push('Moving first under Trick Room assumes it is active. These checks do not establish a safe setup turn.');
 let contextCosts=[...itemAssumptions10(p,goals)];for(let g of goals){let x=recoilTrial10(p,g)||sashTrial10(p,g);if(x&&x.original.met===true&&x.follow.met===false)contextCosts.push(g.label+' is met at full HP but missed '+(x.chip?'after one confirmed Life Orb recoil ('+x.chip+' HP)':'after one point of prior damage disables Focus Sash')+'.')}return {role,goals,baseline,current,floors,contextCosts,protectedMisses:missed,support:[...new Set(support)],notes,set:copy(p),reference:copy(ref)}
}
// Propose a same-species seed for the roster review. Starter sets are local source-attributed
// profiles. A seed can borrow held item, ability, nature, moves and spread together.
export function buildAlternatives09(team,slot,o={}){
 let before=team.slots[slot],base=benchmarkBuild(team,slot,o),variants=[],rejected=[],seen=new Set(),d=getSpecies(before.name);if(!d||before.locks.includes('all'))return {base,variants,rejected};
 let shelves=threats.flatMap(t=>t.builds.filter(b=>getSpecies(b.set.name)?.num===d.num).map(b=>({set:b.set,source:[b.classification,b.sourceLabel].filter(Boolean).join(' · ')||'Catalog model',label:b.label})));
 let distinct=[],picked=new Set();for(let row of shelves){let k=[row.set.item,row.set.ability,row.set.nature,[...row.set.moves].sort().join('/')].join('|');if(picked.has(k))continue;picked.add(k);distinct.push(row);if(distinct.length===6)break}
 let alternatives=d.abilities.filter(a=>a!==before.ability&&!closed(before,'ability')).map(ability=>({set:{...before,ability},source:'Manually modeled legal ability alternative',label:ability+' on the current set'}));
 let candidates=[{set:before,source:'Original set',label:'original investments'},...alternatives,...distinct];
 for(let seed of candidates){let q={...copy(before)},x=seed.set;
 for(let k of ['nature','item','ability'])if(!closed(before,k)&&(!d.requiredItem||k!=='item')&&(k!=='ability'||d.abilities.includes(x.ability)))q[k]=x[k];
 // Keep the starting stone and phase. Armor and held-item alternatives cannot emulate a second Mega.
 if(base.set.name!==before.name)q.item=before.item;
 if(q.item&&team.slots.some((p,i)=>i!==slot&&p.item===q.item))continue;
 let chosen=q.moves.map((m,i)=>closed(before,'move'+i)?m:null),allowed=[...new Set([...x.moves,...before.moves])].filter(m=>d.learnset.includes(m));for(let i=0;i<4;i++)if(!chosen[i]&&allowed.includes(x.moves[i])&&!chosen.includes(x.moves[i]))chosen[i]=x.moves[i];for(let i=0;i<4;i++)if(!chosen[i])chosen[i]=allowed.find(m=>!chosen.includes(m));if(chosen.some(m=>!m)||new Set(chosen).size<4)continue;let ordered=before.moves.map(m=>chosen.includes(m)?m:null);for(let i=0;i<4;i++)if(!ordered[i])ordered[i]=chosen.find(m=>!ordered.includes(m));q.moves=ordered;
 q.sp=q.sp.map((v,i)=>closed(before,'sp'+i)?v:x.sp[i]);if(q.sp.reduce((a,b)=>a+b,0)>66)continue;
 let finger=key(q);if(seen.has(finger))continue;seen.add(finger);
 let projected=phaseSlots(team.slots.map((s,i)=>i===slot?q:s),o.megaSlot??-1);if(projected.ambiguous||projected.gaps.length)continue;let active=projected.slots[slot];
 if(!base.goals.length)continue;let retained=base.goals.filter(g=>g.mandatory);if(retained.some(g=>read(active,g).v==null)){rejected.push(seed.label+' lacks an equipped or supported protected attack.');continue}
 let result;try{result=planSpreads(active,base.goals,false,{floors:base.floors,searchBudget:o.budget||128})}catch{continue}
 for(let c of result.candidates.slice(0,2)){if(c.requiredMiss)continue;
 let set={...q,sp:[...c.set.sp],nature:c.set.nature},improvements=c.results.flatMap((r,i)=>r.met===true&&base.baseline[i].met===false?[base.goals[i].label]:[]);if(!improvements.length||key(set)===key(before)||variants.some(v=>key(v.set)===key(set)))continue;
 variants.push({set,source:seed.source,label:seed.label,improvements,protected:retained.map(g=>g.label),examined:result.examined,exact:result.exact})}
 }
 return {base,rejected,variants:variants.sort((a,b)=>b.improvements.length-a.improvements.length).slice(0,3)}
}
import {audit,replaceSlots} from './team.mjs';
export function beginBuildTrial09(original,draft,slot,options={}){
 if(!Number.isInteger(slot)||!draft.slots[slot]?.name)throw Error('Select a member to optimize.');
 for(let i of options.protectedSlots||[])if(key(original.slots[i])!==key(draft.slots[i]))throw Error('A protected team member was changed.');
 let checked=copy(draft);replaceSlots(copy(original),checked);let errors=audit(checked);if(errors.length)throw Error(errors[0]);
 let prior=phaseSlots(original.slots,options.megaSlot??-1),now=phaseSlots(checked.slots,options.megaSlot??-1),same=getSpecies(prior.slots[slot]?.name)?.num===getSpecies(now.slots[slot]?.name)?.num;
 let reference=same?prior.slots[slot]:now.slots[slot],opts={megaSlot:options.megaSlot??-1,weather:options.weather||'None',terrain:options.terrain||'None',role:options.roles?.[slot]||options.role||'auto',roles:{...options.roles},mode:options.mode||'balanced',protectedSlots:[...(options.protectedSlots||[])]},book=benchmarkBuild(checked,slot,{...opts,reference});if(opts.protectedSlots.includes(slot))book.set.locks=[...new Set([...book.set.locks,'all'])];
 return {teamKey:JSON.stringify(original.slots),slot,draft:checked,options:opts,book,replacement:!same}
}
export function finishBuildTrial09(original,trial,spread,goals){
 if(JSON.stringify(original.slots)!==trial.teamKey)throw Error('The active six changed. Reopen the revision from Evolution.');
 let book=trial.book,p=book.set;if(spread.name!==p.name||spread.item!==p.item||spread.ability!==p.ability||JSON.stringify(spread.moves)!==JSON.stringify(p.moves))throw Error('The optimizer subject no longer matches this Evolution trial.');
 let result=copy(trial.draft),q=result.slots[trial.slot];if((closed(p,'nature')&&p.nature!==spread.nature)||spread.sp.some((v,i)=>closed(p,'sp'+i)&&v!==p.sp[i]))throw Error('A protected investment or nature would change.');q.nature=spread.nature;q.sp=[...spread.sp];replaceSlots(copy(original),result);let errors=audit(result);if(errors.length)throw Error(errors[0]);
 let missed=[...book.goals,...goals].filter(g=>g.mandatory&&read(spread,g).met!==true).map(g=>g.label),stats=finalStats(spread);for(let [i,f] of book.floors.entries())if(stats[i]<f)missed.push('Original '+['HP','Attack','Defense','Sp. Atk','Sp. Def','Speed'][i]+' floor '+f);
 return {draft:result,missed:[...new Set(missed)],book:benchmarkBuild(result,trial.slot,{...trial.options,reference:book.reference,goals:book.goals})}
}
