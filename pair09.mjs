import {evaluatePairTurn,pairMoves08,pairMoves10,publishedPairPanel08} from './pair08.mjs';
import {calcHit,effectiveSpeedRange,compareSpeedRanges} from './general.mjs';
import {audit} from './team.mjs';
import {getSpecies,natures,items as dexItems} from './dex.mjs';
import {moveDex,observedCompositions} from './profiles.mjs';
const ids=['A','B','X','Y'], obj=(id,label)=>({id,label});
export const strategyGoals09=[obj('pressure','Keep the attacker and pressure a target'),obj('speed','Give a live teammate the move-order advantage'),obj('setup','Set up for a stronger follow-up attack'),obj('screen','Reduce damage to an active teammate with a screen'),obj('redirect','Draw a damaging move away from a productive teammate'),obj('disrupt','Deny an opposing action with Fake Out'),obj('preserve','Protect a key slot while its partner makes progress'),obj('weather','Use weather to strengthen a teammate’s attack'),obj('terrain','Shield a grounded teammate from damaging priority'),obj('assist','Strengthen a teammate’s attack with Helping Hand')];
const labels=Object.fromEntries(strategyGoals09.map(x=>[x.id,x.label]));
const goalMoves={terrain:['Psychic Terrain'],speed:['Tailwind','Trick Room','Icy Wind','Electroweb'],setup:['Swords Dance','Nasty Plot','Dragon Dance','Calm Mind','Bulk Up','Iron Defense','Quiver Dance'],screen:['Aurora Veil','Reflect','Light Screen','Wide Guard'],redirect:['Follow Me','Rage Powder'],disrupt:['Fake Out'],preserve:['Protect','Detect'],weather:['Rain Dance','Sunny Day','Snowscape','Sandstorm'],assist:['Helping Hand']};
const entryWeather={'Snow Warning':'Snow',Drizzle:'Rain',Drought:'Sun','Sand Stream':'Sand'};
const data=m=>moveDex[m]||{category:'',targets:'',priority:0},usable=m=>data(m).category&&data(m).category!=='Status'&&pairMoves08.includes(m)&&!['Knock Off','First Impression','Fake Out'].includes(m);
const valid=(a,b)=>{let s=getSpecies(a?.name),t=getSpecies(b?.name);return !!(s&&t&&s.num!==t.num&&!(s.requiredItem&&t.requiredItem)&&!(a.item&&a.item===b.item))};
const arr=t=>Array.isArray(t)?t:t?.slots||[],names=ps=>ps.map(x=>getSpecies(x.name)?.name||x.name).join(' + ');
function best(a,d,field={},extended=false){let best=null;for(let m of (a?.moves||[]).filter(m=>usable(m)||extended&&pairMoves10.includes(m)&&!pairMoves08.includes(m))){let h=calcHit(a,d,m,{weather:field.weather||'None',terrain:field.terrain||'None',spread:true});if(h.ok&&(!best||h.min/h.hp>best.r))best={move:m,r:h.min/h.hp}}return best||{move:(a?.moves||[]).find(usable)||(a?.moves||[])[0],r:0}}
const act=(move,target)=>data(move).category==='Status'&&move!=='Helping Hand'?{move}:{move,target};
const alive=(t,i)=>t.raw.hp[i]?.min>0;
function contributed(t,i){return t.raw.hits.some(h=>h.actor===ids[i]&&['X','Y'].includes(h.target)&&h.removedMin>0)}
function damage(t,i){return t.raw.hits.filter(h=>h.actor===ids[i]&&['X','Y'].includes(h.target)&&h.removedMin>0)}
function raised(a,b,i){return damage(a,i).find(h=>{let c=damage(b,i).find(x=>x.target===h.target&&x.move===h.move);return c&&h.min>c.min&&h.max>c.max})}
function speed(t,p,i){let h=t.raw.hp[i],f=t.raw.field;if(!h||h.items.length!==1)return null;return effectiveSpeedRange({...p[i],item:h.items[0]},{weather:f.weather,terrain:f.terrain,tailwind:i<2?f.ownWind:f.foeWind,unburden:!!p[i].item&&!h.items[0],speedStage:t.raw.stages[i].spe,paralyzed:!!f.paralyzed?.[i]})}
function faster(t,p,i,j){let a=speed(t,p,i),b=speed(t,p,j);let r=compareSpeedRanges(a,b,t.raw.field.room);return r==='first'?true:r==='second'?false:null}
function relevantAttacks(a,d,field){return a.moves.filter(m=>usable(m)&&data(m).priority===0).filter(m=>{let h=calcHit(a,d,m,{weather:field.weather,terrain:field.terrain,spread:true});return h.ok&&h.min>0})}
// A conditional next-hit preview reuses the same live items and field for both spreads.
// Limit it to fixed-power single-target hits with no HP dependency, no unresolved effects.
function setupPreview(turn,p,i,j){let f=turn.raw.field,h=turn.raw.hp,st=turn.raw.stages;if(!alive(turn,i)||!alive(turn,j)||h[i].items.length!==1||h[j].items.length!==1)return null;
 const simple=['Dragon Claw','Moonblast','Thunderbolt','Shadow Ball','Ice Beam','Flash Cannon','Earth Power','Energy Ball','Dragon Pulse','Psychic','Psyshock','Flamethrower','Play Rough','Iron Head','Power Gem','Dark Pulse','Aura Sphere','High Horsepower','Body Press'];
 if([i,j].some(k=>['Blaze','Torrent','Overgrow','Multiscale','Sturdy','Flash Fire'].includes(p[k].ability))||h[j].items[0]==='Focus Sash'||p[j^1].ability==='Friend Guard'&&alive(turn,j^1))return null;
 let a={...p[i],item:h[i].items[0]},b={...p[j],item:h[j].items[0]};
 for(let m of a.moves.filter(x=>simple.includes(x))){let cat=data(m).category,stage=st[i][cat==='Physical'?'atk':'spa'],body=m==='Body Press',delta=body?st[i].def:stage;if(delta<=0)continue;let ff={weather:f.weather,terrain:f.terrain,attackStage:stage,defenseStage:st[j][cat==='Physical'||m==='Psyshock'?'def':'spd'],userDefenseStage:st[i].def,veil:f.foeGuard==='Aurora Veil',reflect:f.foeGuard==='Reflect',lightScreen:f.foeGuard==='Light Screen',chip:h[j].maxHP-h[j].max,attackerChip:h[i].maxHP-h[i].max};let z=calcHit(a,b,m,ff),base=calcHit(a,b,m,{...ff,...(body?{userDefenseStage:0}:{attackStage:0})});if(z.ok&&base.ok&&z.min>base.min&&z.max>base.max)return {move:m,from:[base.min,base.max],to:[z.min,z.max],alreadyEnough:base.min>=h[j].max,addsGuaranteedKO:base.min<h[j].max&&z.min>=h[j].max}}
 return null}
export function evaluateStrategy09(own,opp,opts={}){
 const o=opts.objective||'pressure',actions=opts.actions||[],focus=opts.focus||{actor:'A',target:'Y'},field=opts.field||{},p=[...own,...opp],i=ids.indexOf(focus.actor),j=ids.indexOf(focus.target),k=ids.indexOf(opts.supporter||(['setup','preserve'].includes(o)?focus.actor:ids[i^1])),m=actions[k]?.move;
 const turn=evaluatePairTurn(own,opp,{actions,focus,field}),res=(status,reason,extra={})=>({objective:o,status,reason,turn,...extra});
 if(!labels[o]||i<0||i>1||j<2||k<0||k>1)return res('unknown','Choose a reviewed objective and active participants.');
 if(o==='pressure'){if(!turn.raw.branch)return res(turn.status,turn.reason);let todo=turn.raw.branch.options.map(c=>[c]),ends=[],budget=12;while(todo.length&&budget-->0){let choices09=todo.pop(),r=evaluatePairTurn(own,opp,{actions,focus,field,choices09});if(r.raw.branch)todo.push(...r.raw.branch.options.map(c=>[...choices09,c]));else ends.push({choices:choices09,status:r.status,reason:r.reason})}let states=new Set(ends.map(x=>x.status)),result=!todo.length&&states.size===1?ends[0].status:'unknown';return res(result,todo.length?'The bounded turn search reached its 12-replay limit.':result==='unknown'?'The bounded outcomes disagree or another transition is unknown.':'All '+ends.length+' enclosed turn branches '+(result==='pass'?'meet':'miss')+' the same pressure-and-survival objective.',{branches:ends,remaining:todo.length})}
 const weatherEntry=o==='weather'&&field.autoEntry&&entryWeather[p[k]?.ability]&&!goalMoves.weather.includes(m);
 const terrainEntry=o==='terrain'&&field.autoEntry&&p[k]?.ability==='Psychic Surge'&&m!=='Psychic Terrain';
 if(!goalMoves[o].includes(m)&&!weatherEntry&&!terrainEntry)return res('fail','The declared action does not supply the selected strategy.');
 if(!turn.raw.finished)return res('unknown',turn.reason);
 if(!alive(turn,i))return res(turn.raw.hp[i].max?'unknown':'fail','The designated beneficiary does not certainly survive to use the plan.');
 if(!weatherEntry&&!terrainEntry&&!turn.raw.performed.includes(ids[k]))return res('fail','The strategy user did not get to execute the declared move.');
 const counter=evaluatePairTurn(own,opp,{actions,focus,field,...(weatherEntry?{omitWeatherEntry:ids[k]}:terrainEntry?{omitTerrainEntry:ids[k]}:{omitAction:ids[k]})});
 if(!counter.raw.finished)return res('unknown','The comparison without the strategic effect is unresolved. '+counter.reason);
 const fail=s=>res('fail',s),unk=s=>res('unknown',s),pass=(s,extra={})=>res('pass',s,extra);
 if(o==='setup'){if(k!==i)return fail('The designated attacker must receive this self boost.');const q=setupPreview(turn,p,i,j);if(!q)return unk('No reviewed stronger follow-up into a surviving focal opponent was established.');let st=turn.raw.stages[i],base=counter.raw.stages[i],cat=data(q.move).category;let stat=q.move==='Body Press'?'def':cat==='Physical'?'atk':'spa';if(base[stat]!==0||st[stat]<=base[stat])return unk('The change from the controlled comparison needs a separate stage calculation.');return pass(p[i].name+' survives. If it next uses '+q.move+' into '+p[j].name+' before another board change, the hit rises from '+q.from.join('–')+' to '+q.to.join('–')+' HP. '+(q.alreadyEnough?'Even the unboosted minimum already covers this target’s remaining HP. No new KO threshold was gained. ':q.addsGuaranteedKO?'The boosted minimum now covers the target’s remaining HP. ':'')+'A second turn is not guaranteed.',{continuation:q})}
 if(o==='speed'){
 if(k===i)return fail('Choose a separate live move-order beneficiary.');
 for(let target of [j,j^1]){if(!alive(turn,target)||!alive(counter,target)||!alive(counter,i))continue;let f=turn.raw.field;if(faster(turn,p,i,target)!==true||faster(counter,p,i,target)!==false)continue;let moves=relevantAttacks(p[i],p[target],f),hostile=relevantAttacks(p[target],p[i],f);if(moves.length&&hostile.length)return pass(p[i].name+' now moves before '+p[target].name+' for equal-priority attacks. Without '+m+' it moves after. If both remain active and use '+moves[0]+' and '+hostile[0]+', this order persists until another field change.',{continuation:{allyMove:moves[0],foeMove:hostile[0],allySpeed:speed(turn,p,i),foeSpeed:speed(turn,p,target)}})}
 for(let h of damage(turn,i)){let t=ids.indexOf(h.target);if(!counter.raw.performed.includes(h.target)||!counter.raw.performed.includes(ids[i])||!turn.raw.performed.includes(h.target)||data(actions[i].move).priority!==data(actions[t].move).priority)continue;if(turn.order.indexOf(ids[i])<turn.order.indexOf(h.target)&&counter.order.indexOf(ids[i])>counter.order.indexOf(h.target))return pass(p[i].name+' landed '+h.move+' before '+p[t].name+' on this turn. Without the declared control it acted after.')}
 return fail('No useful, strictly reversed attack order was demonstrated on this opening.')}
 const productive=contributed(turn,i),h=turn.raw.hp[i],c=counter.raw.hp[i],saved=h.min>c.max;
 if(o==='weather'||o==='assist'){if(k===i)return fail('Choose the teammate receiving the offensive benefit.');if(o==='weather'&&turn.raw.field.weather===counter.raw.field.weather)return fail('Removing this weather source leaves the same weather.');let boost=raised(turn,counter,i);if(boost)return pass(p[i].name+' landed '+boost.move+' into '+p[ids.indexOf(boost.target)].name+'. Both damage endpoints rose from '+damage(counter,i).find(x=>x.target===boost.target&&x.move===boost.move).min+' minimum to '+boost.min+' minimum ('+boost.max+' maximum).');return fail('The teammate did not land a demonstrably stronger damaging move.')}
 if(o==='preserve'){if(k!==i||!contributed(turn,i^1))return fail('Protection needs the other teammate to make damaging progress this turn.');if(saved)return pass(p[i].name+' has at least '+h.min+' HP, versus at most '+c.max+' without '+m+', while '+p[i^1].name+' connected.');}
 else if(k===i)return fail('Select the other active slot as the beneficiary.');
 else if(o==='terrain'){let blocked=counter.raw.hits.find(z=>['X','Y'].includes(z.actor)&&z.target===ids[i]&&z.removedMin>0&&turn.events.includes(z.move+' is blocked by the priority protection on '+ids[i]+' '+(getSpecies(p[i].name)?.name||p[i].name)+'.')&&!turn.raw.hits.some(h=>h.actor===z.actor&&h.target===z.target&&h.move===z.move));if(productive&&blocked)return pass('Psychic Terrain stopped '+blocked.move+' from hitting grounded '+p[i].name+', which still made damaging progress. Without this setter, that attack dealt at least '+blocked.removedMin+' HP.');return fail('No hostile priority hit against the productive grounded teammate depended on this terrain setter.')}
 else if(o==='disrupt'){let x=actions[k].target;if(turn.events.some(e=>e.startsWith(x+' ')&&e.includes('loses its')&&e.includes('flinching'))&&counter.raw.performed.includes(x)&&productive&&counter.raw.hits.some(z=>z.actor===x&&z.target===ids[i]&&z.removedMin>0))return pass('Fake Out denied '+p[ids.indexOf(x)].name+' a hit against '+p[i].name+', which survived and landed its own attack.');return fail('No verified denied attack on a productive teammate was found.')}
 else if(o==='redirect'){let diverted=turn.raw.hits.find(z=>z.target===ids[k]&&z.removedMin>0&&counter.raw.hits.some(c=>c.actor===z.actor&&c.move===z.move&&c.target===ids[i]&&c.removedMin>0)&&actions[ids.indexOf(z.actor)]?.target===ids[i]&&data(z.move).targets==='single');if(!diverted)return fail('No damaging single-target move was diverted from the beneficiary.');if(productive&&saved)return pass(diverted.move+' landed on '+p[k].name+' instead. '+p[i].name+' dealt damage and retained at least '+(h.min-c.max)+' additional HP.')}
 else if(o==='screen'){if(productive&&saved)return pass(p[i].name+' landed a hit and kept at least '+(h.min-c.max)+' additional HP because '+m+' resolved.');}
 if(!productive&&o!=='preserve')return fail('The intended beneficiary did not make damaging progress.');
 return h.min===c.min&&h.max===c.max?fail('The strategic action did not change the beneficiary’s end-of-turn HP.'):unk('The two remaining HP ranges overlap. A guaranteed benefit was not established.');
}
const serialize=a=>a.map(x=>x.move+(data(x.move).targets==='single'?'@'+x.target:'')).join('/');
function enemyLines(own,opp,field){let rows=[],seen=new Set();
 const add=(label,actions)=>{if(actions.some(a=>!a.move)||seen.has(serialize(actions)))return;seen.add(serialize(actions));rows.push({label,actions})};
 const dmg=(e,t)=>act(best(opp[e],own[t],field).move,ids[t]);
 add('Focus damage on A',[dmg(0,0),dmg(1,0)]);
 add('Focus damage on B',[dmg(0,1),dmg(1,1)]);
 const support=['Fake Out','Follow Me','Rage Powder','Tailwind','Trick Room','Wide Guard','Helping Hand','Aurora Veil','Protect','Detect',...goalMoves.setup];
 for(let m of support){for(let e=0;e<2;e++)if(opp[e].moves.includes(m)){let acts=[dmg(0,0),dmg(1,0)];acts[e]=act(m,m==='Helping Hand'?ids[2+(e^1)]:'A');add(opp[e].name+' uses '+m,acts)}}
 add('Split pressure',[dmg(0,0),dmg(1,1)]);
 for(let e=0;e<2;e++)for(let m of opp[e].moves.filter(usable)){let acts=[dmg(0,0),dmg(1,0)];acts[e]=act(m,'A');add('Alternative attack from '+opp[e].name,acts)}
 return rows.slice(0,4)}
const planCache=new Map();
export function manualStrategy09(team,foeSets,opts={}){
 const roster=arr(team),op=arr(foeSets),slots=opts.foeSlots||[0,1],opp=slots.map(i=>op[i]),field={weather:'None',terrain:'None',autoEntry:true,...opts.field};if(!valid(opp[0],opp[1]))return null;
 const cacheKey=JSON.stringify([roster,opp,slots,opts.ownSlots,opts.objective,opts.search,field]);if(planCache.has(cacheKey))return planCache.get(cacheKey);
 const ranked=[],seen=new Set(),expanded=[],memo=new Map();function bm(a,d,ext=false){let ix=roster.indexOf(a),iy=opp.indexOf(d),key=ix+':'+iy+':'+ext;if(ix<0||iy<0)return best(a,d,field,ext);if(!memo.has(key))memo.set(key,best(a,d,field,ext));return memo.get(key)}
 function candidate(own,ownSlots,i,o,move,supporter,score){let k=ids.indexOf(supporter),actions=own.map(s=>act(bm(s,opp[1]).move,'Y'));if(o!=='pressure')actions[k]=act(move,move==='Helping Hand'?ids[i]:'Y');let key=[ownSlots,i,o,serialize(actions)].join('|');if(!seen.has(key)){seen.add(key);ranked.push({own,ownSlots,i,objective:o,actions,supporter,score})}}
 const leads=opts.ownSlots?[opts.ownSlots]:roster.flatMap((p,a)=>roster.map((q,b)=>[a,b]).filter(([a,b])=>a<b&&valid(p,roster[b])));
 for(let ss of leads){let own=ss.map(i=>roster[i]);if(!valid(own[0],own[1]))continue;for(let i of [0,1]){let a=bm(own[i],opp[1]),b=bm(own[i^1],opp[1]),risk=best(opp[1],own[i],field),weight=a.r+Math.min(b.r,.8)*.1-Math.min(risk.r,1.5)*.15;
 candidate(own,ss,i,'pressure',a.move,ids[i],weight+b.r*.1);
 for(let [goal,moves] of Object.entries(goalMoves)){let k=['setup','preserve'].includes(goal)?i:i^1;let eligible=own[k].moves.filter(m=>moves.includes(m));if(goal==='terrain'&&field.autoEntry&&own[k].ability==='Psychic Surge')eligible.push(best(own[k],opp[1],field).move);if(goal==='weather'&&field.autoEntry&&entryWeather[own[k].ability])eligible.push(best(own[k],opp[1],field).move);
 for(let m of eligible)candidate(own,ss,i,goal,m,ids[k],weight)}
 }}
 ranked.sort((a,b)=>b.score-a.score);
 if(!ranked.length)return null;
 function run(c){let responses=enemyLines(c.own,opp,field).map(x=>{let actions=[...c.actions,...x.actions],r=evaluateStrategy09(c.own,opp,{objective:c.objective,actions,field,supporter:c.supporter,focus:{actor:ids[c.i],target:'Y'}});return {label:x.label,actions,foeSets:opp,...r}}),p=responses.filter(r=>r.status==='pass').length,f=responses.filter(r=>r.status==='fail').length,u=responses.length-p-f,status=responses.length<3?'unknown':f?'fail':u?'unknown':'pass';
 const accuracyWarnings=[...new Set(responses.flatMap(z=>z.turn.raw.hits.filter(h=>h.accuracy!=null&&h.accuracy<85).map(h=>h.move+' from '+h.actor+' is modeled as landing (nominal accuracy '+h.accuracy+'%).')))];return {accuracyWarnings,objective:c.objective,label:labels[c.objective],ownSlots:c.ownSlots,foeSlots:slots,foeSets:opp,ownSets:c.own,field,supporter:c.supporter,focus:{actor:ids[c.i],target:'Y'},actions:responses[0]?.actions||[],responses,status,reason:responses.length<3?'Fewer than three distinct opposing declarations could be formed.':p+' demonstrated, '+f+' missed and '+u+' unresolved of '+responses.length+' modeled opposing declarations.',title:names(c.own)+' versus '+names(opp),merit:({pass:100,unknown:40,fail:0}[status])+p*4-f,alternative:null}}
 const goals=opts.objective?[opts.objective]:Object.keys(goalMoves).concat('pressure');
 const sample=goals.flatMap(g=>ranked.filter(c=>c.objective===g).slice(0,2)),tested=sample.map(run);
 if(opts.search!=='legacy'){
 const extra=ranked.flatMap(c=>{let own=c.own,i=c.i,k=i^1,actions=c.actions.map((a,ix)=>a.move===bm(own[ix],opp[1]).move?act(bm(own[ix],opp[1],true).move,'Y'):a);let picks=[];
 const put=(v,s)=>picks.push({...c,actions:v,score:s});put(actions,c.score);if(c.objective==='pressure'){
 for(let [role,slot] of [['support',k],['protect',i]]){let choices=role==='protect'?['Protect','Detect']:['Fake Out','Wide Guard','Follow Me','Rage Powder','Helping Hand','Tailwind'];for(let m of choices.filter(m=>own[slot].moves.includes(m))){let v=actions.slice();v[slot]=act(m,m==='Helping Hand'?ids[i]:'Y');put(v,c.score-.02)}}
 }return picks}).sort((a,b)=>b.score-a.score);
 const id=c=>[c.objective,c.ownSlots,c.i,serialize(c.actions)].join('|'),used=new Set(sample.map(id));
 // Round-robin across leads before spending the budget on more declarations for any one pair.
 const rounds=[];for(let g of goals){let bucket=extra.filter(c=>c.objective===g),by=new Map();for(let c of bucket){let k=id(c);if(used.has(k))continue;used.add(k);let s=String(c.ownSlots);if(!by.has(s))by.set(s,[]);by.get(s).push(c)}let lanes=[...by.values()],list=[];while(list.length<(g==='pressure'?40:8)&&lanes.some(v=>v.length))for(let lane of lanes){if(lane.length)list.push(lane.shift())}rounds.push(list)}
 // Each objective has the same candidate list in explicit and automatic mode.
 for(let list of rounds){if(tested.some(x=>x.objective===list[0]?.objective&&x.status==='pass'))continue;for(let c of list){let x=run(c);tested.push(x);if(x.status==='pass')break}}
 }
 tested.sort((a,b)=>b.merit-a.merit||a.accuracyWarnings.length-b.accuracyWarnings.length);
 let selected=tested[0];if(!selected&&opts.objective){let c=ranked.find(c=>c.objective==='pressure');selected=run({...c,objective:opts.objective,supporter:ids[c.i^1]});tested.push(selected);}
 if(!selected)return null;
 let other=ranked.filter(c=>c.objective!==selected.objective&&String(c.ownSlots)===String(selected.ownSlots));
 if(other.length){let g=other.find(c=>c.objective===(selected.objective==='pressure'?'speed':'pressure'))||other.find(c=>c.objective!=='pressure')||other[0];selected.alternative=run(g)}
 const otherPlans=tested.filter(x=>x!==selected),summarize=x=>({objective:x.objective,label:x.label,ownSlots:x.ownSlots,focus:x.focus,status:x.status,reason:x.reason,title:x.title,actions:x.actions,responses:x.responses,supporter:x.supporter,ownSets:x.ownSets,foeSets:x.foeSets,field:x.field,foeSlots:x.foeSlots});
 selected.alternatives=[otherPlans.find(x=>x.status==='pass'&&String(x.ownSlots)!==String(selected.ownSlots)),otherPlans.find(x=>x.status==='fail'),otherPlans.find(x=>x.objective!==selected.objective&&x.status!=='fail')].filter((x,i,xs)=>x&&xs.indexOf(x)===i).map(summarize);selected.search={tested:tested.length,passed:tested.filter(x=>x.status==='pass').length,refuted:tested.filter(x=>x.status==='fail').length,unresolved:tested.filter(x=>x.status==='unknown').length};selected.diagnosis=diagnosePlan10(selected);
 if(planCache.size>=120)planCache.clear();planCache.set(cacheKey,selected);return selected;
}
export function publishedPairPanel09(sheets=observedCompositions){
 const rows=[],seen=new Set(),sources=new Set();
 function add(sheet,slots,mode){let s=sheets[sheet],foes=slots.map(i=>s.sets[i]),id=foes.map(p=>getSpecies(p.name).num).sort().join('/');if(seen.has(id)||sources.has(s.source)||!valid(foes[0],foes[1]))return false;seen.add(id);sources.add(s.source);rows.push({sheet,foeSlots:slots,foeSets:foes,sets:s.sets,source:s.source,date:s.date,mode,title:names(foes),event:s.event,assumptions:s.assumptions});return true}
 for(let row of publishedPairPanel08(sheets))add(row.sheet,row.foeSlots,row.mode);
 const modes=['Fake Out','Tailwind','Follow Me','Aurora Veil','Helping Hand','Trick Room','Weather','Wide Guard','Rage Powder','Setup','Double target'];
 for(let offset=0;offset<3&&rows.length<30;offset++)for(let mode of modes){if(rows.length>=30)break;let found=false;for(let s=0;s<sheets.length&&!found;s++){if(sources.has(sheets[s].source))continue;let rs=sheets[s].sets;for(let i=0;i<rs.length&&!found;i++)for(let j=0;j<rs.length&&!found;j++){if(i===j||!rs[j].moves.some(usable))continue;let x=rs[i];if(!(mode==='Weather'?entryWeather[x.ability]:mode==='Setup'?x.moves.some(m=>goalMoves.setup.includes(m)):mode==='Double target'?x.moves.some(usable):x.moves.includes(mode)))continue;found=add(s,[i,j],mode)}}}
 return rows;
}
function sensitivities(plan,source){
 const out=[];if(!plan)return out;for(let kind of ['item','sp']){let changed=null;for(let slot of [1,0]){let old=plan.foeSets[slot];for(let sheet of observedCompositions){if(sheet.source===source)continue;let donor=sheet.sets.find(p=>p.name===old.name&&JSON.stringify(p[kind])!==JSON.stringify(old[kind]));if(!donor)continue;let sets=plan.foeSets.map((p,i)=>i===slot?{...p,[kind]:donor[kind]}:p);if(!valid(sets[0],sets[1]))continue;
 let from=kind==='item'?(old.item||'no item'):old.sp.join('/'),to=kind==='item'?(donor.item||'no item'):donor.sp.join('/');
 let responses=plan.responses.map(row=>({...evaluateStrategy09(plan.ownSets,sets,{objective:plan.objective,actions:row.actions,focus:plan.focus,field:plan.field,supporter:plan.supporter}),label:row.label,actions:row.actions,foeSets:sets}));let states=responses.map(x=>x.status),status=states.length<3?'unknown':states.includes('fail')?'fail':states.includes('unknown')?'unknown':'pass';changed={kind,label:old.name+' '+(kind==='item'?'held item':'modeled HP/Atk/Def/SpA/SpD/Spe')+' '+from+' to '+to,source:sheet.source,foeSets:sets,baselineStatus:plan.status,status,responses,assumptions:'Only the named field changes. This matched scenario is modeled. Item is taken from a second sheet; SPs in this library are illustrative, not observed spreads.'};break}
 if(changed)break}if(changed)out.push(changed)}return out
}
export function diagnoseReason10(reason){let r=String(reason||'');for(let [category,pat,label] of [
 ['ability',/ability for four-slot|unreviewed ability|ability is not|unmodeled ability/i,'Unresolved ability'],
 ['item',/item|berry|herb|orb|seed|helmet/i,'Item timing or state'],
 ['transition',/transition|not audited|outside|not supported|unsupported|charge phase|retarget|reviewed move|equip a legal|redirection competes/i,'Unreviewed turn interaction'],
 ['speed',/order|speed tie|Speed intervals|setter/i,'Order or field establishment'],
 ['branches',/bounded|frontier|rolls disagree|12-replay/i,'Unresolved branches'],
 ['overlap',/bounds|ranges overlap|threshold|roll/i,'Overlapping damage evidence'],
 ['follow-up',/follow-up|stage calculation/i,'Conditional continuation'],
 ['declarations',/fewer than three/i,'Insufficient opposing declarations'],
 ['benchmark',/survive|HP|slot|productive|did not|cannot|no |didn.t|benefit|denied|protect|action|landed/i,'Tactical benchmark']])if(pat instanceof RegExp&&pat.test(r))return {category,label,detail:r};
 return {category:'other',label:'Other evidence',detail:r}}
export function diagnosePlan10(p){if(!p)return {category:'missing',label:'No legal opening',detail:'No plan available.'};if(p.status==='pass')return {category:'demonstrated',label:'Plan demonstrated',detail:p.reason};let rows=p.responses.filter(x=>x.status===p.status),causes=rows.map(x=>diagnoseReason10(x.reason));let first=causes[0]||diagnoseReason10(p.reason);return {...first,causes,message:p.status==='unknown'&&p.search?.refuted?'Some alternatives have a concrete counterexample. The selected opening still needs evidence.':p.reason}}
const defaultPanel=publishedPairPanel09(),gradeCache=new Map();
export function gradeStrategy09(team,opts={}){
 const key=JSON.stringify([arr(team),opts]);if(gradeCache.has(key))return gradeCache.get(key);
 const slots=arr(team),legal=slots.length===6&&slots.every(p=>getSpecies(p?.name)?.abilities.includes(p.ability)&&(!getSpecies(p.name).requiredItem||getSpecies(p.name).requiredItem===p.item)&&typeof p.item==='string'&&p.moves?.length===4&&new Set(p.moves).size===4&&p.moves.every(m=>getSpecies(p.name).learnset.includes(m))&&natures.includes(p.nature)&&(!p.item||dexItems.includes(p.item)))&&!audit(Array.isArray(team)?{slots}:team).length;if(!legal)return {eligible:false,reason:'Team opening assessment requires six distinct sets with four catalog-supported actions each. A deliberately shorter legal set or an unknown copied state can be outside this assessment. Manual scenarios remain available.',rows:[],total:0,pass:0,fail:0,unknown:0,low:null,high:null,grade:null,method:'Incomplete or illegal teams cannot earn a team-level assessment.'};
 const panel=opts.panel||defaultPanel,seen=new Set(),rows=[];
 for(let r of panel){let foeSets=r.foeSets||r.foeSlots.map(i=>r.sets[i]),id=foeSets.map(p=>getSpecies(p.name)?.num).sort().join('/');if(seen.has(id))continue;seen.add(id);let plan=manualStrategy09(team,r.sets||foeSets,{foeSlots:r.sets?r.foeSlots:[0,1],field:opts.field,objective:opts.objective,search:opts.search});if(plan){plan={...plan,sensitivity:sensitivities(plan,r.source)}}rows.push({title:r.title,source:r.source,date:r.date,sheet:r.sheet,foeSlots:r.foeSlots,foeSets,status:plan?.status||'unknown',mode:r.mode,assumptions:r.assumptions,plan})}
 let total=rows.length,pass=rows.filter(r=>r.status==='pass').length,fail=rows.filter(r=>r.status==='fail').length,unknown=total-pass-fail;
 let out={eligible:true,reason:'',rows,total,pass,fail,unknown,low:total?Math.floor(pass*100/total):null,high:total?Math.ceil((pass+unknown)*100/total):null,grade:null,method:'One bounded opening per unique co-rostered foe pair. One own declaration must meet its stated objective against every tested enemy declaration. Three distinct opposing declarations are required. An unknown cannot certify a plan. A miss applies only to the sampled candidate and objective. The percentage interval is a rubric count, with unresolved openings allowed to pass or miss. Different objectives cannot justify a single competitive letter.'};if(gradeCache.size>6)gradeCache.clear();gradeCache.set(key,out);return out;
}
