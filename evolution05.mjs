import {benchmarkBuild,buildAlternatives09} from './build09.mjs';
import {phaseSlots} from './phase07.mjs';
import {partnerPanels,roleRoutes,assessRobustness} from './evolution08.mjs';
import {auditPanels,weightedEvidence,roleGuard} from './evolution06-analysis.mjs';
import {getSpecies,species,items,natures} from './dex.mjs';
import {audit,points,replaceSlots} from './team.mjs';
import {threats,moveDex} from './profiles.mjs';
import {calcHit,calcEnvelope,beatUpEnvelope,exactSpeed as effectiveSpeed} from './general.mjs';
import {strategyAssessment} from './strategy.mjs';
import {strategicProfile} from './strategist.mjs';
import {finalStats} from './competitive.mjs';
const copy=x=>structuredClone(x),dmg=m=>['Physical','Special'].includes(moveDex[m]?.category),clamp=n=>Math.min(2,n),key=s=>JSON.stringify([s.name,s.item,s.ability,s.nature,s.moves,s.sp,s.extra]),j=JSON.stringify;
const specialActions=['Tailwind','Trick Room','Wide Guard','Follow Me','Rage Powder','Aurora Veil','Fake Out','Helping Hand','Electroweb','Icy Wind','Haze','Trick','Encore','Taunt','Screech'];
const weatherAbilities=['Snow Warning','Drizzle','Drought','Sand Stream','Grassy Surge','Psychic Surge','Electric Surge','Misty Surge'];
function roleSet(t){return new Set(t.slots.flatMap(p=>!p.name?[]:[...p.moves.filter(m=>specialActions.includes(m)&&!(p.item==='Assault Vest'&&moveDex[m]?.category==='Status')),...weatherAbilities.filter(x=>p.ability===x)]))}
function inert(t){let l=[];for(let p of t.slots.filter(p=>p.name)){let cat=p.moves.filter(dmg).map(m=>moveDex[m].category);if(p.item==='Assault Vest')for(let m of p.moves.filter(m=>moveDex[m]?.category==='Status'))l.push(p.name+' cannot select '+m+' while holding Assault Vest');if(p.item==='Choice Band'&&!cat.includes('Physical')||p.item==='Choice Specs'&&!cat.includes('Special'))l.push(p.name+' has no attack boosted by '+p.item)}return l}
function active(p,i,o){let d=getSpecies(p.name);if(i===o.megaSlot&&!d?.requiredItem){let mega=species.find(x=>x.num===d?.num&&x.requiredItem&&x.requiredItem===p.item);if(mega)return {...p,name:mega.showdownName,ability:mega.abilities[0]}}if(d?.requiredItem&&d.requiredItem===p.item&&!d.abilities.includes(p.ability)){let base=getSpecies(d.showdownName.replace(/-Mega.*$/i,''));if(base?.abilities.includes(p.ability))return {...p,ability:d.abilities[0]}}return p}
function claim(p,foe,field,stress={},roster=null,foeRoster=null){let incoming=foe.moves.filter(dmg),outgoing=p.moves.filter(dmg),used=0,best=null,worst=null,ko=false,allLive=incoming.length>0,allOut=true,allIn=true;
 for(let m of outgoing){let f=stress.opposingScreen?{...field,lightScreen:true}:field,r=m==='Beat Up'?beatUpEnvelope(p,foe,roster?.map(x=>x.name),f,'outgoing'):calcEnvelope(p,foe,m,f,'outgoing');if(!r.ok||!('ko' in r)){allOut=false;continue}used++;let guaranteed=r.ko===100&&(r.accuracy==null||r.accuracy===100);if(!best||+guaranteed>+best.guaranteed||guaranteed===best.guaranteed&&r.min>best.min)best={move:m,min:r.min,max:r.max,hp:r.maxHP,guaranteed,condition:r.condition||''};ko||=guaranteed}
 for(let m of incoming){let f=stress.opposingHand?{...field,helpingHand:true}:field,r=m==='Beat Up'?beatUpEnvelope(foe,p,foeRoster?.map(x=>x.name),f,'incoming'):calcEnvelope(foe,p,m,f,'incoming');if(!r.ok||!('ko' in r)){allLive=false;allIn=false;continue}used++;if(r.survival!==100)allLive=false;let left=Math.max(r.survival===100?1:0,r.hp-r.max),frac=left/r.maxHP;if(!worst||frac<worst.frac)worst={move:m,min:r.min,max:r.max,hp:r.maxHP,left,frac,condition:r.condition||''}}
 return {ko,live:allLive,best,worst,used,total:incoming.length+outgoing.length,outKnown:ko||allOut,liveKnown:allIn&&incoming.length>0||!!worst&&worst.left===0,actionable:!!(ko&&allLive),speed:effectiveSpeed(p,field)};
}
function fullProfiles(){return threats.flatMap(t=>t.builds.map((b,i)=>({name:t.name,id:t.name+'#'+i,classification:b.classification,sourceLabel:b.sourceLabel,assumed:b.assumedFields||[],label:b.label+' · '+(i+1),foe:active(b.set,-1,{}),factor:1/t.builds.length})))}
function makeContext(options){let pool=options.profiles||fullProfiles(),f={weather:options.weather||'None',terrain:options.terrain||'None',spread:options.spread!==false},cache=new Map();return {pool,f,pairs(s,i,roster=null){let p=active(s,i,options),k=key(p)+(p.moves.includes('Beat Up')?j((roster||[]).map(x=>x.name)): '');if(!cache.has(k))cache.set(k,new Map());let c=cache.get(k);return b=>{if(!c.has(b))c.set(b,claim(p,b.foe,f,options,roster,b.party||null));return c.get(b)}}}}
function valid(p){let d=getSpecies(p.name);if(!d||d.battleOnly||d.requiredItem&&d.requiredItem!==p.item||p.item&&!items.includes(p.item)||!natures.includes(p.nature))return false;let native=d.abilities.includes(p.ability)||d.requiredItem&&getSpecies(d.showdownName.replace(/-Mega.*$/i,''))?.abilities.includes(p.ability);if(!native||p.moves.length!==4||p.moves.some(m=>!m||!d.learnset.includes(m))||new Set(p.moves).size!==4)return false;try{points(p.sp);return true}catch{return false}}
function differences(a,b){return ['name','ability','item','nature','moves','sp'].filter(k=>j(a[k])!==j(b[k]))}
function gate(a,b,opt){if(a.slots.length!==6||b.slots.length!==6)return 'Both teams must have six slots.';if(audit(b).length)return audit(b)[0];try{replaceSlots(copy(a),copy(b))}catch(e){return e.message}
 for(let i=0;i<6;i++){let x=a.slots[i],y=b.slots[i];if(j(x)===j(y))continue;if((opt.protectedSlots||[]).includes(i))return x.name+' is protected.';if(!valid(y))return 'Unverified set in slot '+(i+1)+'.';if(j(x.locks)!==j(y.locks))return 'Field locks must be preserved.'}return ''}
function changes(a,b){return a.slots.flatMap((p,i)=>{let set=b.slots[i],fields=differences(p,set);return fields.length?[{slot:i,fields,before:p,after:set}]:[]})}
function compare(a,b,opt,ctx,pool){let edits=changes(a,b),pause=gate(a,b,opt);if(pause)return {eligible:false,reason:pause};let oldPhase=phaseSlots(a.slots,opt.megaSlot??-1),newPhase=phaseSlots(b.slots,opt.megaSlot??-1);if([oldPhase,newPhase].some(f=>f.ambiguous||f.gaps.length))return {eligible:false,reason:'Choose a single Mega slot with a verified entry form and ability for every other stone holder.'};let oldRows=oldPhase.slots.map((p,i)=>p.name?ctx.pairs(p,i,oldPhase.slots):null),newRows=newPhase.slots.map((p,i)=>p.name?ctx.pairs(p,i,newPhase.slots):null);
 let beforeRole=roleSet({...a,slots:oldPhase.slots}),afterRole=roleSet({...b,slots:newPhase.slots}),lostRoles=[...beforeRole].filter(x=>!afterRole.has(x)),gainedRoles=[...afterRole].filter(x=>!beforeRole.has(x)),oldConflict=inert(a),newConflict=inert(b),repaired=oldConflict.filter(k=>!newConflict.includes(k)),introduced=newConflict.filter(k=>!oldConflict.includes(k));
 let oldFit=strategyAssessment(a,opt),newFit=strategyAssessment(b,opt);
 let memberEvidence=edits.map(e=>({slot:e.slot,member:e.before.name,proposed:e.after.name,comparable:0,possible:pool.length*2}));let trace=[],speedLosses=[],speedGains=[];let totals={ko:0,live:0,actionable:0,backup:0,koGain:0,koLoss:0,liveGain:0,liveLoss:0,pairedGain:0,pairedLoss:0,knownOut:0,knownIn:0,available:0,possible:0,oldPossible:0,oldCoverage:0,newCoverage:0,retainedKO:0,retainedLive:0},gains=[],losses=[],lostSpecies=new Set(),wonSpecies=new Set();
 for(let opp of pool){let left=oldRows.map(f=>f?f(opp):null),right=newRows.map(f=>f?f(opp):null),u=opp.factor??1;let foeSpe=effectiveSpeed(opp.foe,ctx.f);
 for(let m of memberEvidence){let x=left[m.slot],y=right[m.slot];if(x&&y)m.comparable+=Number(x.liveKnown&&y.liveKnown)+Number(x.outKnown&&y.outKnown)}
 for(let e of edits){let x=left[e.slot],y=right[e.slot];if(x?.speed==null||y?.speed==null||foeSpe==null)continue;let from=x.speed>foeSpe,to=y.speed>foeSpe;if(from!==to)(to?speedGains:speedLosses).push({slot:e.slot,opponent:opp.name,detail:e.before.name+' '+x.speed+' → '+y.speed+' Speed vs '+opp.name+' at '+foeSpe+' ('+opp.label+')'})}
 let fromTotal=opt.trace?weightedEvidence({totals}):0,paired=0;let label=opp.name+' · '+opp.label;
  for(let x of left.filter(Boolean)){totals.oldCoverage+=x.used;totals.oldPossible+=x.total}
  for(let x of right.filter(Boolean)){totals.available+=x.used;totals.possible+=x.total;totals.newCoverage+=x.used}
  // Require comparable evidence. An unknown move cannot become a newly lost or gained benchmark.
  for(let k of ['ko','live','actionable']){let relevant=k==='ko'?'outKnown':'liveKnown';let idx=left.map((x,i)=>x&&right[i]&&x[relevant]&&right[i][relevant]&&(k!=='actionable'||x.outKnown&&right[i].outKnown)?i:-1).filter(i=>i>=0);
    let x=idx.filter(i=>left[i][k]),y=idx.filter(i=>right[i][k]);if(k==='ko')totals.knownOut+=idx.length;if(k==='live')totals.knownIn+=idx.length;
    let complete=idx.length===left.filter(Boolean).length,oldHas=x.length>0,newHas=y.length>0,delta=+newHas-+oldHas;
    if(k==='ko'&&oldHas&&newHas)totals.retainedKO++;if(k==='live'&&oldHas&&newHas)totals.retainedLive++;
    // Model demonstrated routes, including cases with partial coverage; qualify claims in the UI.
    totals[k]+=u*delta;totals.backup+=u*(clamp(y.length)-clamp(x.length))*(k==='actionable'?1:0.5);
    if(k==='actionable')paired=delta;if(delta){let gain=delta>0,bin=k==='ko'?'ko':k==='live'?'live':'paired';totals[bin+(gain?'Gain':'Loss')]++;(gain?wonSpecies:lostSpecies).add(opp.name)}
    for(let e of edits){let i=e.slot;if(!idx.includes(i)||left[i][k]===right[i][k])continue;let gain=right[i][k],row=(gain?right:left)[i],proof=k==='ko'?row.best:row.worst;let from=left[i],to=right[i],line=(r)=>r? r.move+' '+r.min+'–'+r.max+' / '+r.hp+' HP'+(r.condition?' ('+r.condition+')':''):'unavailable';
      if(k==='actionable')continue;
      let detail=k==='ko'?'Outgoing '+line(from.best)+' → '+line(to.best):'Most damaging to remaining HP: '+line(from.worst)+' → '+line(to.worst);
      let rec={slot:i,axis:k,foeName:opp.name,threat:label,member:(gain?e.after.name:e.before.name),metric:k==='ko'?'all-roll KO on an accurate hit':'survive every listed damaging move individually',detail,rosterChange:!!delta,complete};
      (gain?gains:losses).push(rec)
    }
  }
 if(opt.trace)trace.push({id:opp.id||label,name:opp.name,label:opp.label,value:Math.round(1e5*(weightedEvidence({totals})-fromTotal)/(u||1))/1e5,active:paired>0?'new paired response':paired<0?'lost paired response':'no change to paired response'});
 }
 const slots=a.slots.filter(x=>x.name).length,coverage=totals.possible?totals.available/totals.possible:0;
 let severe=[];for(let e of edits){if(e.before.name!==e.after.name)continue;let from=finalStats(oldPhase.slots[e.slot]),to=finalStats(newPhase.slots[e.slot]);for(let [i,cat,label] of [[1,'Physical','Attack'],[3,'Special','Special Attack']])if(e.before.moves.some(m=>moveDex[m]?.category===cat)&&to[i]<from[i]*.88)severe.push(e.before.name+' loses '+from[i]+' → '+to[i]+' '+label)}
 let net=4*totals.actionable+2*totals.ko+totals.live+0.45*totals.backup;
 let keySpeedLoss=[...new Set(speedLosses.filter(z=>a.slots[z.slot].moves.some(m=>['Tailwind','Electroweb','Icy Wind','Encore','Taunt'].includes(m))).map(z=>z.opponent))];let roleCost=lostRoles.length, fitGain=newFit.score-oldFit.score,coveragePenalty=totals.oldPossible>0&&totals.possible>0&&totals.available/totals.possible+.02<totals.oldCoverage/totals.oldPossible;
 let role=roleGuard(edits,gains,losses,speedLosses,opt),veto=[];veto.push(...role.blocked);if(pool.length>=30&&!repaired.length&&wonSpecies.size<2)veto.push('Fewer than two opposing species gain a team-level damage benchmark; insufficient breadth for a roster revision.');if(!edits.length)veto.push('No fields change.');if(introduced.length)veto.push(...introduced);if(severe.length)veto.push(...severe);
 if(memberEvidence.some(m=>m.comparable<m.possible/2))veto.push('Insufficient evidence for the changed member. Unresolved outcomes cannot justify changing this role.');let lostPartnerRoutes=roleRoutes(a).filter(x=>!roleRoutes(b).includes(x));if(lostPartnerRoutes.length)veto.push('Removes the equipped partner option '+lostPartnerRoutes.join(', ')+'. Single-hit panels do not evaluate the value of this setup.');if(coveragePenalty)veto.push('The proportion of supported move calculations drops by more than two percentage points after this change. Unknown outcomes cannot justify the recommendation.');
 if(!repaired.length&&net<=0)veto.push('No net improvement across comparable roster damage benchmarks.');
 if(keySpeedLoss.length>=3&&(opt.mode||'balanced')!=='aggressive')veto.push('A speed-control or disruption user gives up the faster equal-priority Speed comparison against '+keySpeedLoss.length+' opposing species.');
 if(roleCost&&totals.pairedGain<=totals.pairedLoss+roleCost&&!repaired.length)veto.push('The lost final provider of '+lostRoles.join(', ')+' lacks compensating coverage.');
 if(repaired.length&&net< -0.5)veto.push('The set conflict is repaired but aggregate matchup evidence gets worse.');
 if(totals.pairedLoss>totals.pairedGain&&lostSpecies.size>=wonSpecies.size)veto.push('More existing build responses disappear than are gained.');
 if(opt.mode==='conservative'&&(edits.length!==1||edits.some(e=>e.fields.length!==1||e.fields.includes('name'))||totals.koLoss||totals.pairedLoss||lostRoles.length))veto.push('Conservative review requires one change and retains every demonstrated team KO, paired response and final support provider.');if(coverage<.5||totals.knownOut+totals.knownIn<slots*pool.length*.65)veto.push('Too little comparable evidence for a team recommendation.');
 if(opt.strategy==='dedicated snow'&&beforeRole.has('Snow Warning')&&!afterRole.has('Snow Warning')&&!b.slots.some(p=>p.moves.includes('Snowscape')||p.moves.includes('Chilly Reception')))veto.push('Removes the last snow setter from the selected snow strategy.');
 let sort=(x,y)=>Number(y.rosterChange)-Number(x.rosterChange)||Number(y.complete)-Number(x.complete)||x.threat.localeCompare(y.threat);
 let score=net+repaired.length*3+Math.min(2,Math.max(-2,fitGain/6))-roleCost*.7;return {phase:{original:oldPhase.slots.map(x=>x.name),proposed:newPhase.slots.map(x=>x.name)},memberEvidence,lostPartnerRoutes,role,trace,speedLosses,speedGains,eligible:veto.length===0,reason:veto.join(' '),score,edits,gains:gains.sort(sort),losses:losses.sort(sort),totals,coverage,fitGain,severe,repaired,introduced,gainedRoles,lostRoles,preserved:[...beforeRole].filter(x=>afterRole.has(x)),opponents:pool.length,species:new Set(pool.map(b=>b.name)).size,net,source:j(a.slots),proposed:b,protectedSlots:[...(opt.protectedSlots||[])]};
}
function attachBuildGrades09(team,options,c){c.buildGrades=[];if(!c.edits||options.profiles)return;for(let e of c.edits){if(getSpecies(e.before.name)?.num!==getSpecies(e.after.name)?.num)continue;let old=phaseSlots(team.slots,options.megaSlot??-1).slots[e.slot],book=benchmarkBuild(c.proposed,e.slot,{...options,reference:old,role:options.roles?.[e.slot]});c.buildGrades.push({slot:e.slot,role:book.role,preserved:book.goals.filter((g,i)=>g.mandatory&&book.current[i].met===true).map(g=>g.label),missed:book.protectedMisses,gained:book.goals.filter((g,i)=>book.baseline[i].met===false&&book.current[i].met===true).map(g=>g.label),support:book.support.slice(0,3),contextCosts:book.contextCosts});if(book.protectedMisses.length&&c.eligible){c.eligible=false;c.reason='Drops an original protected role benchmark: '+book.protectedMisses.map(m=>m.label).join(' / ');break}}}
export function compareEvolution(a,b,options={}){let ctx=makeContext(options);let output=compare(a,b,{...options,trace:true},ctx,ctx.pool);if(output.totals&&options.auditPanels){attachBuildGrades09(a,options,output);Object.assign(output,{stability:attachAudit(a,options,output,panelContexts(a,options,ctx,samples(ctx,options,a)))});}return output}
function modifications(team,opt){
 let out=[],seen=new Set(),pool=threats.flatMap(t=>t.builds.map(b=>b.set)),slots=team.slots;
 const offer=(slot,next,title,kind)=>{let old=slots[slot];if(key(old)===key(next))return;let k=slot+key(next);if(seen.has(k))return;seen.add(k);let t={...team,slots:[...slots]};t.slots[slot]={...next,locks:[...(old.locks||[])]};if(!gate(team,t,opt))out.push({team:t,title,slot,kind})};
 for(let [i,p] of slots.entries()){if(!p.name||p.locks.includes('all')||opt.protectedSlots?.includes(i))continue;let d=getSpecies(p.name);if(!d)continue;
  let same=pool.filter(z=>getSpecies(z.name)?.id===d.id),naturalStats=finalStats(p),cats=p.moves.filter(dmg).map(m=>moveDex[m].category);
  let matchingNatures=[...(cats.includes('Physical')?['Adamant','Jolly','Careful']:[]),...(cats.includes('Special')?['Modest','Timid','Calm']:[]),...same.slice(0,2).map(x=>x.nature)];
  for(let nature of new Set(matchingNatures))offer(i,{...p,nature},p.name+' · '+nature+' nature','nature');
  let isStone=!!d.requiredItem||species.some(x=>x.num===d.num&&x.requiredItem&&x.requiredItem===p.item);
  if(!isStone){let alternatives=[...same.map(x=>x.item),'Sitrus Berry','Focus Sash','Life Orb',...(p.moves.every(dmg)?['Assault Vest']:[])];for(let item of new Set(alternatives.filter(Boolean)))offer(i,{...p,item},p.name+' · '+item,'item')}
  for(let ability of d.abilities)offer(i,{...p,ability},p.name+' · '+ability,'ability');
  let moveList=[...new Set([...same.flatMap(x=>x.moves),...specialActions,'Protect'])].filter(m=>!p.moves.includes(m)&&d.learnset.includes(m)).slice(0,10);
  for(let m of moveList)for(let h=0;h<4;h++){let moves=[...p.moves];moves[h]=m;offer(i,{...p,moves},p.name+' · '+p.moves[h]+' → '+m,'move')}
  // Pair moves with a legal item when a lone change cannot remove an Assault Vest conflict.
  for(let q of same.slice(0,3)){let x={...p,moves:[...q.moves],item:isStone?p.item:q.item,sp:[...q.sp],nature:q.nature};offer(i,x,p.name+' · '+(q.item||'No item')+' / '+q.nature+' / '+q.sp.join('/')+' · '+q.moves.filter(m=>!p.moves.includes(m)).slice(0,2).join(' + '),'set')}
  for(let to of [0,1,2,3,4,5])for(let donor of [0,1,2,3,4,5]){if(to===donor||p.sp[donor]<4||p.sp[to]>=32)continue;let shift=Math.min(8,p.sp[donor],32-p.sp[to]),sp=[...p.sp];sp[donor]-=shift;sp[to]+=shift;offer(i,{...p,sp},p.name+' · move '+shift+' SP from '+['HP','Atk','Def','SpA','SpD','Spe'][donor]+' to '+['HP','Atk','Def','SpA','SpD','Spe'][to],'spread')}
  let seenNames=new Set();for(let q of pool){if(seenNames.has(q.name)||slots.some(x=>x.name&&getSpecies(x.name)?.num===getSpecies(q.name)?.num))continue;seenNames.add(q.name);offer(i,copy(q),p.name+' → '+q.name,'replacement')}
 }return out
}
function fronts(candidates,opt){let f=[];const add=x=>{if(x&&!f.includes(x))f.push(x)};for(let kind of ['benchmark','ability','move','nature','item','spread','replacement','set'])for(let c of candidates.filter(x=>x.kind===kind).slice(0,3))add(c);for(let i=0;i<6;i++){add(candidates.find(x=>x.slot===i&&x.kind!=='replacement'));add(candidates.find(x=>x.slot===i&&x.kind==='replacement'));}for(let c of candidates){if(f.length>=32)break;add(c)}return f.sort((x,y)=>+y.exam.eligible-+x.exam.eligible||y.exam.score-x.exam.score)}
function samples(ctx,options,team){
 let phase=phaseSlots(team.slots,options.megaSlot??-1),fns=phase.slots.flatMap((s,i)=>s.name?[ctx.pairs(s,i,phase.slots)]:[]),by=new Map();for(let p of ctx.pool){let rows=fns.map(f=>f(p)),hard=rows.filter(r=>r.actionable).length*8+rows.filter(r=>r.ko).length*3+rows.filter(r=>r.live).length+(rows.some(r=>r.used)?0:50);let xs=by.get(p.name)||[];xs.push({p,hard});by.set(p.name,xs)}
 let sample=[];for(let group of by.values()){group.sort((a,b)=>a.hard-b.hard||a.p.label.localeCompare(b.p.label));sample.push(group[0].p);let alt=group.find(x=>x.p.foe.item!==group[0].p.foe.item||x.p.foe.ability!==group[0].p.foe.ability);if(alt)sample.push(alt.p)}
 return sample
}
function panelContexts(team,o,ctx,stage){
 const contexts=[];const add=(label,list,patch={})=>{if(!list.length)return;let weights=new Map();list.forEach(b=>weights.set(b.name,(weights.get(b.name)||0)+1));let xs=list.map(b=>({...b,factor:1/weights.get(b.name)})),c=makeContext({...o,...patch,profiles:xs});contexts.push({label,ctx:c})};
 let most=stage.filter((p,i)=>!stage.slice(0,i).some(q=>q.name===p.name));add('Hardest tested build per form',most);let withheld=ctx.pool.filter(p=>!stage.includes(p));if(withheld.length>=3)add('Builds omitted from initial screening',withheld);
 let bulky=ctx.pool.filter(p=>p.foe.sp[0]>=24);if(bulky.length>=3&&bulky.length<ctx.pool.length)add('HP-invested opponents · at least 24 HP points',bulky);
 let fast=ctx.pool.filter(p=>p.foe.sp[5]>=24);if(fast.length>=3&&fast.length<ctx.pool.length)add('Speed-invested opponents · at least 24 Speed points',fast);
 add('Both partners removed · single-target damage',ctx.pool,{spread:false});
 if(ctx.f.terrain!=='None'||ctx.f.weather!=='None')add('Weather and terrain expired',ctx.pool,{weather:'None',terrain:'None'});else{
 let env={'Snow Warning':['weather','Snow'],'Drizzle':['weather','Rain'],'Drought':['weather','Sun'],'Sand Stream':['weather','Sand'],'Grassy Surge':['terrain','Grassy'],'Psychic Surge':['terrain','Psychic'],'Electric Surge':['terrain','Electric'],'Misty Surge':['terrain','Misty']};
 let own=team.slots.find(s=>env[s.ability]);if(own){let [k,v]=env[own.ability];add(own.name+' has set '+v.toLowerCase(),ctx.pool,{[k]:v})}
 }
 if(!o.profiles){for(let p of partnerPanels()){let ref=makeContext({...o,profiles:p.rows}),test=makeContext({...o,...p.patch,profiles:p.rows});contexts.push({label:p.label,ctx:test,ref,partner:p})}}
 return contexts
}
function attachAudit(team,options,baseline,contexts){let runs=[],paired=[];for(let {label,ctx,ref,partner} of contexts){let tested=compare(team,baseline.proposed,{...options,trace:true},ctx,ctx.pool);if(!tested.totals)continue;if(ref){let control=compare(team,baseline.proposed,{...options,trace:true},ref,ref.pool);if(!control.totals)continue;let changes=tested.trace.flatMap(x=>{let before=control.trace.find(t=>t.id===x.id);return before&&before.value!==x.value?[{name:x.name,before:before.value,after:x.value}]:[]});paired.push({label,source:partner.source,assumptions:partner.assumptions,control:weightedEvidence(control),action:weightedEvidence(tested),builds:tested.opponents,changes,thin:tested.coverage<.5||control.coverage<.5||[...tested.memberEvidence,...control.memberEvidence].some(m=>m.comparable<m.possible/2)});}else runs.push({label,r:tested})}let s=auditPanels(baseline,runs);return {...s,paired,robustness:assessRobustness(baseline,s,paired)}}
export function reviewEvolution(team,options={}){
 if(team.slots.filter(p=>p.name).length!==6||team.slots.some(p=>!valid(p)))return {ok:false,reason:'Complete six legal catalog sets with four moves before reviewing the whole team.'};
 if(audit(team).length)return {ok:false,reason:audit(team).join(' ')};
 let phase=phaseSlots(team.slots,options.megaSlot??-1);if(phase.ambiguous||phase.gaps.length)return {ok:false,reason:'Choose a single Mega slot and verify every other stone holder’s entry form and ability.'};
 const progress=(phase,completed,total)=>options.onProgress?.({phase,completed,total});
 progress('Building representative panels',0,1);let ctx=makeContext(options),stage=samples(ctx,options,team),all=modifications(team,options),mode=options.mode||'balanced';
 let crafted=[];if(!options.profiles&&!['conservative'].includes(mode)){for(let [slot,p] of team.slots.entries()){if(p.locks.includes('all')||options.protectedSlots?.includes(slot))continue;let f=buildAlternatives09(team,slot,{...options,role:options.roles?.[slot]});for(let v of f.variants){let t=copy(team);t.slots[slot]=v.set;if(gate(team,t,options)||all.some(c=>c.slot===slot&&key(c.team.slots[slot])===key(v.set)))continue;let c={slot,team:t,title:p.name+' · '+v.set.item+' / '+v.set.nature+' / '+v.set.sp.join('/')+' · role benchmarks',kind:'benchmark',benchmarks:v};all.push(c);crafted.push(c)}}}
 if(mode==='conservative')all=all.filter(c=>!['replacement','set'].includes(c.kind));
 // Cheap catalog and structure screen. Preserve representation of each change type before damage checks.
 let before=strategyAssessment(team,options),pre=[...crafted];
 for(let slot=0;slot<6;slot++)for(let kind of ['ability','move','nature','item','spread','replacement','set']){
   let bucket=all.filter(c=>c.slot===slot&&c.kind===kind).map(c=>({...c,fit:strategyAssessment(c.team,options).score-before.score}));
   bucket.sort((a,b)=>b.fit-a.fit||a.title.localeCompare(b.title));
   let cap=kind==='replacement'?5:kind==='spread'?6:kind==='move'?6:3;
   pre.push(...bucket.slice(0,cap));if(bucket.length>cap)pre.push(bucket[Math.floor((bucket.length+cap)/2)])
 }
 // Screen one set per common profile before spending time on all builds.
 let screening=pre.map((c,i)=>{if(i%8===0)progress('Testing individual changes',i,pre.length);return ({...c,exam:compare(team,c.team,options,ctx,stage)})}).filter(c=>Number.isFinite(c.exam.score));
 screening.sort((x,y)=>Number(y.exam.eligible)-Number(x.exam.eligible)||y.exam.score-x.exam.score);
 let shortlist=fronts(screening,options),combos=[];progress('Testing paired revisions',0,1);
 if(mode!=='conservative'){let selected=shortlist.slice(0,12);for(let i=0;i<selected.length;i++)for(let h=i+1;h<selected.length;h++){let a=selected[i],b=selected[h];if(a.slot===b.slot)continue;let t={...team,slots:[...a.team.slots]};t.slots[b.slot]=b.team.slots[b.slot];if(gate(team,t,options))continue;let exam=compare(team,t,options,ctx,stage);combos.push({team:t,title:a.title+' + '+b.title,kind:'pair',slot:a.slot,exam})}
   combos.sort((a,b)=>Number(b.exam.eligible)-Number(a.exam.eligible)||b.exam.score-a.exam.score);shortlist.push(...combos.slice(0,8))}
 let finalists=shortlist.map((c,i)=>{progress('Checking full threat library',i,shortlist.length);return ({title:c.title,kind:c.kind,benchmarkRecipe:c.benchmarks||null,itemCosts:[],plan:null,stability:null,contrast:'',focusLine:'',...compare(team,c.team,{...options,trace:true},ctx,ctx.pool)})});
 for(let c of finalists.filter(x=>x.kind==='pair'&&x.eligible)){let subs=finalists.filter(x=>x.edits.length===1&&c.edits.some(e=>e.slot===x.edits[0].slot&&key(e.after)===key(x.edits[0].after)));if(subs.some(x=>x.eligible&&x.net>=c.net&&x.repaired.length>=c.repaired.length&&x.totals.pairedLoss<=c.totals.pairedLoss&&x.lostRoles.length<=c.lostRoles.length)){c.eligible=false;c.reason='A single-slot revision retains at least the same measured matchup value with fewer edits.'}}
 for(let c of finalists)if(c.eligible)attachBuildGrades09(team,options,c);
 let eligible=finalists.filter(x=>x.eligible&&(mode!=='conservative'||(!x.totals.koLoss&&!x.totals.pairedLoss&&!x.lostRoles.length&&!x.severe.length))&&(mode!=='balanced'||x.totals.pairedGain>=x.totals.pairedLoss));
 eligible.sort((a,b)=>b.score-a.score||a.edits.length-b.edits.length);
 if(options.mode==='balanced'||!options.mode)eligible.sort((a,b)=>Number(a.edits.some(e=>e.fields.includes('name')))-Number(b.edits.some(e=>e.fields.includes('name')))||b.score-a.score);
 const contexts=panelContexts(team,options,ctx,stage);
 // Audit a bounded frontier with materially distinct edit types, before choosing a default.
 const signature=c=>c.edits.map(e=>e.slot+'.'+e.fields.join('/')).join('|');
 let frontier=[];for(let c of eligible){if(frontier.some(x=>signature(x)===signature(c)))continue;frontier.push(c);if(frontier.length>=8)break}
 // Compare two competing choices for identical edited slots and fields. A screen choice or
 // a different held item can reverse a matchup even when the edit count is identical.
 let challengers=[];for(let c of [...frontier]){let alt=eligible.find(q=>q!==c&&signature(q)===signature(c)&&!frontier.includes(q));if(alt){frontier.push(alt);challengers.push([c.title,alt.title]);if(challengers.length>=2)break}}
 for(let c of eligible){if(frontier.length>=10)break;if(!frontier.includes(c))frontier.push(c)}
 for(let [i,c] of frontier.entries()){progress('Checking stability across panels',i,frontier.length);c.stability=attachAudit(team,options,c,contexts)}
 let cost=c=>c.edits.reduce((x,e)=>x+e.fields.length+(e.before.name!==e.after.name?3:0),0),grade=c=>({'Robust across tested panels':0,'Situational':1,'High-risk':2,'Insufficient evidence':3})[c.stability.robustness.label];
 // Never present a complex revision as the default solely because a tiny backup-coverage gain changes a tied qualitative result.
 const disruption=c=>c.edits.some(e=>e.fields.includes('name'))||c.role.cautions.some(k=>k.defense>=5||k.offense>=5||k.speed>=8);
 let alternatives=[...frontier].sort((x,y)=>grade(x)-grade(y)||Number(disruption(x)&&mode!=='aggressive')-Number(disruption(y)&&mode!=='aggressive')||Number(x.edits.some(e=>e.fields.includes('name'))&&mode==='balanced')-Number(y.edits.some(e=>e.fields.includes('name'))&&mode==='balanced')||y.score-x.score||cost(x)-cost(y));
 if(alternatives.length){let best=alternatives[0];let simple=alternatives.find(c=>cost(c)<cost(best)&&grade(c)<=grade(best)&&c.score>=best.score-1.5&&c.totals.pairedGain>=best.totals.pairedGain-1&&c.totals.pairedLoss<=best.totals.pairedLoss&&disruption(c)<=disruption(best));if(simple)alternatives=[simple,...alternatives.filter(c=>c!==simple)]}
 let distinct=alternatives.slice(0,3);
 let leaderboards=[];if(frontier.length){let lead=(label,values)=>{let top=Math.max(0,...values.map(x=>x.score)),tied=values.filter(p=>Math.abs(p.score-top)<1e-5);return {label,winners:[...(top===0?['Original team']:[]),...tied.map(c=>c.name)],score:top}};
 for(let name of ['balanced','pressure','resilience'])leaderboards.push(lead(name+' damage priorities',frontier.map(c=>({name:c.title,score:weightedEvidence(c,name)}))));
 for(let row of frontier[0].stability.rows.slice(1)){let vals=frontier.map(c=>({name:c.title,r:c.stability.rows.find(q=>q.label===row.label)})).filter(o=>o.r&&!o.r.thin);if(vals.length)leaderboards.push(lead(row.label,vals.map(o=>({name:o.name,score:o.r.score}))))}}

 for(let [i,c] of alternatives.entries()){let rival=i===0?alternatives[1]:alternatives[0];c.contrast=rival?'Compared with '+rival.title+', this revision changes '+cost(c)+' vs '+cost(rival)+' edit units, gains '+c.totals.pairedGain+' vs '+rival.totals.pairedGain+' paired routes and loses '+c.totals.pairedLoss+' vs '+rival.totals.pairedLoss+'. The evidence turns negative on '+c.stability.drop.length+' vs '+rival.stability.drop.length+' sensitivity panels.':'No second distinct eligible revision survived the screening. Keeping the original preserves every currently demonstrated benchmark.'}
 for(let c of alternatives){c.itemCosts=[];for(let e of c.edits){let a=e.before,b=e.after;if(a.item!==b.item){if(a.item==='Assault Vest')c.itemCosts.push(a.name+' gives up Assault Vest’s special bulk. Inspect individual survival losses even if an ally still covers the matchup.');if(a.item==='Focus Sash')c.itemCosts.push(a.name+' loses full-HP protection from a single lethal hit.');if(b.item==='Life Orb')c.itemCosts.push(b.name+' now spends HP when an eligible attack connects. The comparison starts each hit at full HP and excludes recoil across turns.');if(a.item&&species.some(d=>d.num===getSpecies(a.name)?.num&&d.requiredItem===a.item))c.itemCosts.push(a.name+' loses the option to Mega Evolve with its original stone.')}}let oldPlan=strategicProfile(team,{selections:false}),newPlan=strategicProfile(c.proposed,{selections:false});
 c.plan={original:oldPlan.winConditions,proposed:newPlan.winConditions,beforeDependencies:oldPlan.dependencies,afterDependencies:newPlan.dependencies,beforeWeaknesses:oldPlan.weaknesses,afterWeaknesses:newPlan.weaknesses};
 if(options.focus?.foe&&options.focus?.move){let f=options.focus,slot=f.slot;if(team.slots[slot]&&c.proposed.slots[slot]){let fmt=s=>{let r=calcEnvelope(f.foe,s,f.move,f.field,'incoming');return 'reason' in r?r.reason:r.min+'–'+r.max+' / '+r.maxHP+' HP ('+r.survival+'% survives on hit)'+(r.condition?' '+r.condition:'')};c.focusLine=f.foe.name+' '+f.move+' into this slot: '+fmt(phaseSlots(team.slots,options.megaSlot??-1).slots[slot])+' → '+fmt(phaseSlots(c.proposed.slots,options.megaSlot??-1).slots[slot])}}
 }
 let sameSlotComparisons=[];for(let candidate of distinct){if(candidate.edits.length!==1||sameSlotComparisons.length>=2)continue;let e=candidate.edits[0],alt=screening.find(x=>x.title!==candidate.title&&x.slot===e.slot&&x.team.slots[e.slot].name===e.after.name&&differences(e.before,x.team.slots[e.slot]).sort().join('/')===e.fields.slice().sort().join('/'));if(!alt)continue;let altReport=compare(team,alt.team,{...options,trace:true},ctx,ctx.pool);if(!altReport.totals)continue;let audit=attachAudit(team,options,altReport,contexts);sameSlotComparisons.push({chosen:candidate.title,other:alt.title,base:candidate.net,alternate:altReport.net,verdict:audit.robustness.label,reason:audit.robustness.reason,pairedGain:altReport.totals.pairedGain,pairedLoss:altReport.totals.pairedLoss})}
 let withheld=finalists.filter(x=>!eligible.includes(x)).sort((a,b)=>b.gains.length-a.gains.length)[0];progress('Review complete',1,1);return {ok:true,mode,crafted:crafted.length,leaderboards,challengers,sameSlotComparisons,panels:contexts.length+1,stageBuilds:stage.length,audited:frontier.length,keepOriginal:!distinct.length||grade(distinct[0])>=1||mode!=='aggressive'&&disruption(distinct[0]),proposals:distinct,otherRevisions:alternatives.slice(3),withheld,tested:finalists.length,screened:pre.length,generated:all.length,pairs:combos.length,species:new Set(ctx.pool.map(x=>x.name)).size,builds:ctx.pool.length,conflicts:inert(team)}
}
export function applyEvolution05(team,p){if(!p?.eligible||p.source!==j(team.slots))throw Error('Your roster changed. Run the team review again.');let next=copy(p.proposed),problem=gate(team,next,{protectedSlots:p.protectedSlots});if(problem)throw Error(problem);return {...team,slots:next.slots}}



