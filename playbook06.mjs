import {manualStrategy09,strategyGoals09} from './pair09.mjs';
import {pairs,validateTrials} from './opening08.mjs';
import {scoutPair08} from './pair08.mjs';
import {phaseSlots,phaseForm} from './phase07.mjs';
import {strategicProfile,scoutSelections} from './strategist.mjs';
import {threatDetails} from './intelligence.mjs';
import {calcHit,exactSpeed as effectiveSpeed} from './general.mjs';
import {getSpecies,species} from './dex.mjs';
import {moveDex,observedCompositions} from './profiles.mjs';
import {audit,points} from './team.mjs';
export const playbookEngine='ZERO 0.10 · Playbook 4';
const controls={weather:['None','Snow','Rain','Sun','Sand'],terrain:['None','Grassy','Electric','Psychic','Misty'],guard:['None','Aurora Veil','Reflect','Light Screen']};
const allSlots=t=>t.slots.map((_,i)=>i),display=p=>getSpecies(p?.name)?.name||p?.name||'Empty',unique=a=>[...new Set(a)],flat=a=>a.filter(Boolean),words=a=>a.join(' / '),dmg=m=>moveDex[m]&&moveDex[m].category!=='Status';
const fail=m=>{throw Error(m)};
const string=(v,n,allowEmpty=false)=>typeof v==='string'&&v.length<=n&&(allowEmpty||v.length>0)&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v)?v:fail('Invalid text in saved playbook.');
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b?x:fail('Invalid selection in playbook.');
const strings=(a,max,len)=>Array.isArray(a)&&a.length<=max?a.map(v=>string(v,len,true)):fail('Invalid playbook list.');
function validTeam(t){if(!Array.isArray(t?.slots)||t.slots.length!==6)fail('Use a complete six-member team to create a playbook.');let slots=t.slots.map(s=>{
 if(!s||!getSpecies(s.name))fail('Choose a recognized Pokémon in every slot first.');
 const locks=strings(s.locks||[],30,50);if(!Array.isArray(s.sp)||s.sp.length!==6)fail('Invalid investment.');points(s.sp);
 if(!Array.isArray(s.moves)||s.moves.length!==4)fail('A team member needs four move slots.');
 let p={name:string(s.name,90),item:string(s.item,90,true),ability:string(s.ability,90,true),nature:string(s.nature,50,true),moves:strings(s.moves,4,90),sp:[...s.sp],locks:[...locks],nickname:string(s.nickname??'',90,true),extra:strings(s.extra??[],16,180)};
 if(s.gender)p.gender=string(s.gender,10);return p});
 return {title:string(t.title||'Untitled team',100),color:/^#[0-9a-f]{6}$/i.test(t.color)?t.color:'#65c8ff',slots}}
export function playbookTeamKey(team){return JSON.stringify(validTeam(team))}
export const megaCandidate=phaseForm;
const findId=(sets,i)=>{let p=sets[i];return p&&megaCandidate(p)?i:-1};
export function playbookOptions(opt={},team=null){const choice=(s,k)=>controls[k].includes(s)?s:'None',sheet=opt.sheet??0;int(sheet,0,observedCompositions.length-1);
 const ownMega=int(opt.ownMega??-1,-1,5),foeMega=int(opt.foeMega??-1,-1,5);return {sheet,ownMega:team?findId(team.slots,ownMega):ownMega,foeMega:findId(observedCompositions[sheet].sets,foeMega),weather:choice(opt.weather,'weather'),terrain:choice(opt.terrain,'terrain'),guard:choice(opt.guard,'guard'),ownLead:int(opt.ownLead??-1,-1,14),foeLead:int(opt.foeLead??-1,-1,14),goal:opt.goal&&strategyGoals09.some(x=>x.id===opt.goal)?opt.goal:'auto',entry:opt.entry==='apply'?'apply':'resolved'}}
function activate(sets,slot){let p=phaseSlots(sets,slot);if(p.ambiguous)fail('Select one Mega for this playbook.');if(p.gaps.length)fail('Cannot verify the starting set of '+p.gaps.join(', ')+'. Choose its base form and starting ability in Team builder.');return p.slots.map(x=>({...x}))}
function tag(sets){let moves=sets.flatMap(s=>s.moves),ab=sets.map(s=>s.ability);return flat([moves.includes('Trick Room')?'Trick Room':null,moves.includes('Tailwind')?'Tailwind':null,moves.some(m=>['Follow Me','Rage Powder'].includes(m))?'redirection':null,moves.includes('Wide Guard')?'Wide Guard':null,ab.includes('Snow Warning')?'snow':null,ab.includes('Drizzle')?'rain':null,ab.includes('Drought')?'sun':null,ab.includes('Grassy Surge')?'grassy terrain':null])}
const section=(id,title,items)=>({id,title,items});
const note=(label,title,lines,slots=[])=>({label,title,lines:flat(lines).map(String),slots});
const sum=(a,k)=>a.reduce((n,z)=>n+(z[k]?1:0),0);
const nameList=(team,slots)=>slots.map(i=>display(team.slots[i])).join(' + ');
const fieldWords=o=>[o.weather+' weather',o.terrain+' terrain',o.guard==='None'?'no allied screen':o.guard+' on your side'].join(' · ');
const entryRisk=r=>r.incoming.some(h=>h.ko>0);
const evidenceRows=(team,sets,field)=>sets.map(foe=>({foe,rows:threatDetails(team,{name:display(foe),builds:[{set:foe}]},field).builds[0].rows}));
function exampleFor(q,team){if(!q)return 'No supported active selection.';let matched=q.matchups.filter(m=>m.answers.length);return matched.length?'Single-hit answer present against '+matched.map(z=>z.opponent).join(', ')+'.':'No qualifying two-way single-hit answer was demonstrated for these sets.'}
function pickPlan(t,foes,f,source){let sc=scoutSelections(t,foes,f),viable=sc.fours.filter(q=>q.viable),best=viable[0];if(!best)return {notes:[note('Unresolved','No legal four can demonstrate direct pressure',[source])],fours:[],leads:[]};
 const lead=q=>sc.leads.find(l=>l.viable&&l.slots.every(s=>q.slots.includes(s))),firstLead=lead(best);
 let alt=viable.find(q=>q.slots.filter(i=>!best.slots.includes(i)).length>=2&&lead(q)?.slots.some(i=>!firstLead?.slots.includes(i)))||viable.find(q=>lead(q)?.slots.some(i=>!firstLead?.slots.includes(i)))||viable[1];
 let notes=[best,alt].filter(Boolean).map((q,i)=>{let l=lead(q),back=q.slots.filter(s=>!l?.slots.includes(s));return note('Strategic hypothesis',i?'Alternative four and lead':'Preferred four and lead',[
 'Lead '+(l?nameList(t,l.slots):'unresolved')+'. Back two '+nameList(t,back)+'.',source,...(l?.reasons||[]).slice(0,2),exampleFor(q,t),q.risks[0]||'This order can change if the opposing four, actions or field differ.'
 ],q.slots)});
 return {notes,fours:viable,leads:sc.leads.filter(l=>l.viable)}}
function speedLine(s,foe,r){let a=r.order?.yours,b=r.order?.theirs;if(!Number.isFinite(a)||!Number.isFinite(b))return null;
 const gap=a-b;return {distance:Math.abs(gap),slot:r.slot-1,foe:display(foe),n:note('Calculated',display(s)+' vs '+display(foe)+' · Speed',[
  'Your effective Speed '+a+'; opposing effective Speed '+b+'. '+(gap===0?'They tie at equal priority.':gap>0?'Your member is faster by '+gap+' at equal priority.':'Your member needs '+(1-gap)+' more effective Speed to pass at equal priority.'),
  'Priority brackets, Trick Room, different investment, paralysis, Tailwind or a changed item can reverse this order.'
 ],[r.slot-1])}}
function chooseUnique(rows,n){let first=[],other=[];let seen=new Set();for(let row of rows){if(!seen.has(row.slot)){first.push(row);seen.add(row.slot)}else other.push(row)}return [...first,...other].slice(0,n).map(e=>e.n)}
function benches(t,opposing,f){let offensive=[],survival=[],speed=[],dangers=[];let total=0,full=0;
 for(let {foe,rows} of opposing){let incoming=[],outgoing=[],caution=[],blocked=0;let foeName=display(foe);
 for(let r of rows){let i=r.slot-1,p=t.slots[i],sw=speedLine(p,foe,r);if(sw)speed.push(sw);total++;if(r.complete)full++;blocked+=r.blocked?.length||0;
 if(entryRisk(r))incoming.push(r.name);if(r.offensive&&(r.revenge||r.defensive))outgoing.push(r.name);if(r.partner)caution.push(r.partner);
 for(let h of r.outgoing.slice(0,2)){if(!h.max)continue;let near=Math.abs(h.min-h.hp)/h.hp;
 offensive.push({slot:i,near,n:note('Calculated',r.name+' uses '+h.move+' into '+foeName,[h.min+'–'+h.max+' damage into '+h.hp+' HP · '+h.ko+'% KO on a landed hit.', 'This uses '+foe.item+' and '+foe.nature+' with modeled SP '+foe.sp.join('/')+'. Changing the target or its health changes this benchmark.'],[i])})}
 for(let h of r.incoming.slice(0,2)){if(!h.max)continue;let live=h.survival===100,margin=Math.abs(h.hp-h.max)/h.hp;
 survival.push({slot:i,near:margin,n:note('Calculated',r.name+' taking '+foeName+'’s '+h.move,[h.min+'–'+h.max+' raw damage against '+h.hp+' HP · '+h.survival+'% survival on hit.'+(live?' It can survive this move from the modeled HP.':' This attack has a KO roll.'),'A second attacker, chip, item consumption, a different spread or a critical hit can remove that route.'],[i])})}
 }
 let tactical=tag([foe]);dangers.push({danger:incoming.length,answerCount:outgoing.length,n:note('Calculated + hypothesis',foeName+(tactical.length?' · '+words(tactical):''),[
 incoming.length?'A listed attack has a landed KO roll into '+incoming.join(', ')+'.':'No landed KO into your lineup was demonstrated by this set.',
 outgoing.length?'Tested return KO plus favorable order or single-hit survival: '+outgoing.join(', ')+'.':'No tested return KO plus favorable order or single-hit survival was demonstrated.',
 caution[0],tactical.length?'The opposing set can attempt '+words(tactical)+'. Its timing and deployment were not observed.':'',blocked?blocked+' move/member checks are unresolved for this foe.':'Listed attack coverage still excludes full-turn outcomes.'
 ])})}
 offensive.sort((a,b)=>a.near-b.near);survival.sort((a,b)=>a.near-b.near);speed.sort((a,b)=>a.distance-b.distance);dangers.sort((a,b)=>b.danger-a.danger||a.answerCount-b.answerCount);
 return {benchmarks:[...chooseUnique(speed,2),...chooseUnique(offensive,3),...chooseUnique(survival,3)],dangers:dangers.slice(0,3).map(x=>x.n),total,full}}
function strategicCombos(t,leads){let names=new Set(),lines=[];for(let l of leads){let act=l.reasons.find(x=>/Fake Out while|can redirect|can set Tailwind|can set Trick Room|lower Defense|Wide Guard|Helping Hand|supplies|Aurora Veil/.test(x));if(!act)continue;let rule=['Fake Out','redirect','Tailwind','Trick Room','Screech','Wide Guard','Helping Hand','Aurora Veil','supplies'].find(x=>act.includes(x));if(names.has(rule))continue;names.add(rule);lines.push(note('Strategic hypothesis',nameList(t,l.slots),[act,'Both members must be active together and able to execute the required moves. Switching, priority or opposing disruption can break the sequence.'],l.slots));if(lines.length===4)break}return lines}
const fallbackText=(m,profile)=>[...profile.withoutMember.find(v=>v.slot===m.slot)?.lostRoles||[],...profile.withoutMember.find(v=>v.slot===m.slot)?.lostFields||[]];
function measuredSupport(t,rows,field){let lines=[];
 for(let helper=0;helper<t.slots.length;helper++){let h=t.slots[helper];if(h.item==='Assault Vest')continue;
 for(let {foe,rows:teamRows} of rows){for(let r of teamRows){let i=r.slot-1,a=t.slots[i];if(i===helper||getSpecies(a.name)?.requiredItem&&getSpecies(h.name)?.requiredItem)continue;
 for(let hit of r.outgoing){for(let move of ['Screech','Helping Hand']){if(!h.moves.includes(move)||!getSpecies(h.name)?.learnset?.includes(move))continue;
 if(move==='Screech'&&(moveDex[hit.move]?.category!=='Physical'||['Clear Body','White Smoke','Mirror Armor','Good as Gold','Soundproof','Full Metal Body','Contrary','Unaware','Defiant','Competitive'].includes(foe.ability)||foe.item==='Clear Amulet'))continue;
 let calc=calcHit(a,foe,hit.move,{weather:field.weather,terrain:field.terrain,spread:true,...(move==='Helping Hand'?{helpingHand:true}:{defenseStage:-2})});
 if(!calc.ok||calc.min<=hit.min)continue;let gain=calc.ko-hit.ko,earlier=move==='Screech'&&(calc.priority>0||!(Number.isFinite(effectiveSpeed(h,field))&&Number.isFinite(effectiveSpeed(a,field))&&effectiveSpeed(h,field)>effectiveSpeed(a,field)));lines.push({kind:move,gain,earlier:Number(earlier),margin:(calc.min-hit.min)/hit.hp,n:note('Calculated + hypothesis',display(h)+' supports '+display(a)+' with '+move,[display(a)+' using '+hit.move+' into '+display(foe)+' goes from '+hit.min+'–'+hit.max+' to '+calc.min+'–'+calc.max+' damage. Landed-hit KO chance '+hit.ko+'% → '+calc.ko+'%.',move==='Screech'?(earlier?'Set this up on a previous turn: the partner is not demonstrated to move before this attack. ':'At the displayed neutral-priority order, the helper is faster. ' )+'The damage comparison assumes Screech succeeded and the opponent stayed at −2 Defense. Switching or blocking the drop breaks this line.':'The boosted case assumes Helping Hand succeeded before the attack. This consumes the helper’s action.'],[helper,i])})}}
 if(h.moves.includes('Wide Guard')&&getSpecies(h.name)?.learnset.includes('Wide Guard')){let z=r.incoming.find(x=>moveDex[x.move]?.targets==='spread-foes'&&moveDex[x.move]?.flags?.protect&&x.max>0);if(z)lines.push({kind:'Wide Guard',gain:z.ko,margin:z.max/z.hp,n:note('Calculated + hypothesis',display(h)+' can shield '+display(a)+' from '+z.move,[display(foe)+' deals '+z.min+'–'+z.max+' damage out of '+z.hp+' HP on a landed unguarded '+z.move+'. Active Wide Guard blocks that spread move.','The shield must be active before the attack. An opponent choosing a single-target attack, removing the shield, or disrupting the helper can deny this line.'],[helper,i])})}
 }}}
 lines.sort((a,b)=>b.gain-a.gain||(a.earlier||0)-(b.earlier||0)||b.margin-a.margin);let seen=new Set();return lines.filter(x=>!seen.has(x.kind)&&seen.add(x.kind)).slice(0,3).map(x=>x.n)}
export function buildPlaybook(input,settings={}){
 const original=validTeam(input);if(audit(original).length)fail('Resolve duplicate species, held items or invalid investments in Team builder before generating a playbook.');const opts=playbookOptions(settings,original),sh=observedCompositions[opts.sheet],team={...original,slots:activate(original.slots,opts.ownMega)},foes=activate(sh.sets,opts.foeMega),field={weather:opts.weather,terrain:opts.terrain,guard:opts.guard,spread:true},profile=strategicProfile(team,{selections:false}),main=pickPlan(team,foes,field,sh.title+' · '+sh.date+'.'),rows=evidenceRows(team,foes,field),bm=benches(team,rows,field);
 const preview=scoutPair08(team,foes,{source:sh.title,field:{...field,autoEntry:false},ownSlots:pairs[opts.ownLead],foeSlots:pairs[opts.foeLead]});
 const trials=validateTrials(preview.scenarios.flatMap(z=>{
  const make=(title,own,acts,r,narr)=>{const ss=[...own.map(i=>team.slots[i]),...z.foeSlots.map(i=>foes[i])],head=ss.slice(0,2).map(display).join(' + ')+' vs '+ss.slice(2).map(display).join(' + ');let scene=null;try{scene=validateTrials([{title:head,scene:{title:head,sets:ss,actions:acts,field:z.field,focus:z.focus},lines:[]}])[0].scene}catch{}
  return {title:title+' · '+head,lines:[r?.reason||'The outcome is unresolved.',...narr,'Goal: '+display(ss[0])+' survives the declared turn and '+display(ss[3])+' finishes at half HP or less. All unblocked attacks land.','Preserve '+display(ss[0])+' if the displayed actions deny that goal. Changes to priority, field, target or opposing set require a fresh test.',...(!scene?['A complete experiment could not be assembled.']:[])],scene}};
  const reason='This opening was selected from the tested declarations for its ability to retain an attacker while pressuring the target.';
  return [make('Opening under disruption',z.ownSlots,z.actions,z.response,[reason,...z.lines]),make('If both foes target your attacker',z.ownSlots,z.baselineActions,z.baseline,[...z.lines]),...(z.fallback&&z.fallbackSlots.length===2?[make('Alternative lead',z.fallbackSlots,z.fallbackActions,z.fallback,['Use this as a fallback only if its declared opening meets the same objective.'])]:[])];
 }));
 const strat=manualStrategy09(team,foes,{objective:opts.goal==='auto'?undefined:opts.goal,ownSlots:pairs[opts.ownLead],foeSlots:pairs[opts.foeLead],field:{...field,autoEntry:opts.entry==='apply'}});
 const strategyTrials=validateTrials((strat?.responses||[]).slice(0,8).map(z=>{const sets=[...strat.ownSlots.map(i=>team.slots[i]),...(z.foeSets||strat.foeSets)];let title=(strat.label+' · '+z.label).slice(0,180),acts=z.actions.map((a,i)=>display(sets[i])+' uses '+a.move+(a.target?' → '+display(sets['ABXY'.indexOf(a.target)]):'')).join(' / ');
 return {title,scene:{title,sets,actions:z.actions,field:strat.field,focus:strat.focus,objective:strat.objective,supporter:strat.supporter||'B'},lines:[z.status+' · '+z.reason,acts,strat.reason||'Modeled line. The opponent can choose differently.',...(z.turn?.assumptions||[]).slice(0,4)]}}));
 const sectionNotes=[];let source='Published opponents: '+foes.map(display).join(', ')+'. All opposing SPs are modeled.';
 const routeNotes=profile.winConditions.map((v,i)=>note('Strategic hypothesis',i?'Secondary route':'Primary route',[v,'An actual win requires the named partners, move access and sufficient damage on the remaining opposing board.']));
 const memberNotes=profile.members.map(m=>note('Roster facts + hypothesis',m.name+' · '+(m.roles[0]||'role unresolved'),[
 'Equipped '+words(m.moves)+'. '+(m.set.item||'No item')+' · '+(m.set.ability||'ability unresolved')+' · '+m.set.nature+'.',
 'SP '+m.set.sp.join('/')+' · level 50 stats '+m.stats.join('/')+' (HP / Atk / Def / SpA / SpD / Spe).', 'Potential jobs: '+(words(m.roles)||'insufficient move evidence')+'. '+m.contribution+'.',
 m.issues.length?'Coverage gap: '+m.issues.join(' '):''
 ],[m.slot]));
 const fallback=profile.members.map(m=>{const q=main.fours.find(x=>!x.slots.includes(m.slot)),l=q&&main.leads.find(x=>x.slots.every(i=>q.slots.includes(i))),lost=fallbackText(m,profile);return note('Strategic hypothesis','When '+m.name+' is unavailable',[
 lost.length?'Unique roles or field lines lost: '+words(lost)+'.':'Other members still cover its listed role categories.',
 q?'Consider '+nameList(team,q.slots)+'. '+(l?'Lead '+nameList(team,l.slots)+'.':''): 'No legal pressure four was demonstrated after excluding it.',
 q?exampleFor(q,team):'',q?.risks[0]
 ],q?.slots||[])});
 const mainTags=tag(foes);let candidates=observedCompositions.map((r,i)=>({r,i,tags:tag(r.sets),overlap:r.sets.filter(s=>sh.sets.some(p=>getSpecies(s.name)?.num===getSpecies(p.name)?.num)).length})).filter(x=>x.i!==opts.sheet);
 candidates.sort((a,b)=>b.tags.filter(x=>!mainTags.includes(x)).length-a.tags.filter(x=>!mainTags.includes(x)).length||a.overlap-b.overlap||a.i-b.i);const alt=candidates[0];let otherPlans=[];
 if(alt){let routes=pickPlan(team,alt.r.sets,field,alt.r.title+' · '+alt.r.date+' · no opposing Mega declared.');otherPlans=routes.notes.slice(0,1).map(x=>({...x,title:'Alternative opposing composition · '+(words(alt.tags)||'mixed offense'),lines:[...x.lines,'Opposing roster: '+alt.r.sets.map(display).join(', ')+'.']}))}
 let support=[...measuredSupport(team,rows,field),...strategicCombos(team,main.leads)];const invalid=flat([source,fieldWords(opts)+'. Two opposing targets for spread damage; full HP, no critical hits or prior chip.',
 'The individual benchmarks test one opponent at a time. The six-member sheet does not reveal an actual lead, bring-four or turn sequence.',
 'Numbers assume the displayed item, nature, active ability, move and investment. A speed tie, new field or opposing Mega phase can invalidate the order.',
 'Entry abilities are represented only through the resolved field. Fake Out, redirection, Wide Guard, late switches and opposing partners can deny a proposed line.',
 ...profile.weaknesses.slice(0,4),...profile.dependencies.slice(0,3)]);
 sectionNotes.push(section('routes','How this team can win',routeNotes.length?routeNotes:[note('Unresolved','No supported offensive endgame',['Inspect your equipped moves before selecting a win condition.'])]),section('members','Jobs for all six members',memberNotes),section('leads','Leads and four-member selections',[...main.notes,...otherPlans]),section('partners','Support combinations',support.length?support:[note('Unresolved','No explicit paired support line',['No qualifying support interaction was identified in the equipped moves.'])]),section('dangers','Dangerous opposing plans',bm.dangers),section('benchmarks','Critical speed, damage and survival benchmarks',bm.benchmarks.length?bm.benchmarks:[note('Unresolved','No benchmark demonstrated',['The selected sets fall outside the available mechanics.'])]),section('fallback','When a key teammate is unavailable',fallback),section('limits','Conditions that change this advice',[note('Assumptions','Before trusting this playbook',invalid)]));
 return {schema:1,engine:playbookEngine,title:original.title,scenario:sh.title,date:sh.date,source:sh.source,alternateSource:alt?.r.source||sh.source,conditions:fieldWords(opts),activeMega:team.slots.filter(p=>getSpecies(p.name)?.requiredItem).map(display).join(', ')||'None declared',opposingMega:foes.filter(p=>getSpecies(p.name)?.requiredItem).map(display).join(', ')||'None declared',coverage:bm.full+' / '+bm.total+' member/opponent pairs fully cover their listed damage options. Partial checks remain visible.',sections:sectionNotes,trials,strategyTrials};
}
const sectionIds=['routes','members','leads','partners','dangers','benchmarks','fallback','limits'],labels=['Calculated','Strategic hypothesis','Roster facts + hypothesis','Calculated + hypothesis','Unresolved','Assumptions'];
function trustedSource(raw){const url=new URL(string(raw,400));if(url.protocol!=='https:'||url.hostname!=='play.limitlesstcg.com'||url.username||url.password||!/^\/tournament\/[a-f\d]+\/player\/[\w%-]+\/teamlist\/?$/i.test(url.pathname)||url.search||url.hash)fail('Unrecognized playbook source link.');return url.href}
function validateBody(b){
 if(b?.schema!==1||!Array.isArray(b.sections)||b.sections.length!==sectionIds.length)fail('Invalid archived playbook format.');
 let top={schema:1,engine:string(b.engine,90),title:string(b.title,100),scenario:string(b.scenario,180),date:string(b.date,20),source:trustedSource(b.source),alternateSource:trustedSource(b.alternateSource),conditions:string(b.conditions,240),activeMega:string(b.activeMega,100),opposingMega:string(b.opposingMega,100),coverage:string(b.coverage,300)};
 let sections=b.sections.map((s,i)=>{if(s.id!==sectionIds[i]||!Array.isArray(s.items)||s.items.length>18)fail('Invalid archived playbook section.');return {id:s.id,title:string(s.title,140),items:s.items.map(x=>{if(!labels.includes(x.label)||!Array.isArray(x.slots)||x.slots.length>6)fail('Invalid archived finding.');return {label:x.label,title:string(x.title,230),lines:strings(x.lines,16,1400),slots:x.slots.map(n=>int(n,0,5))}})}});return {...top,sections,...(b.trials!==undefined?{trials:validateTrials(b.trials)}:{}),...(b.strategyTrials!==undefined?{strategyTrials:validateTrials(b.strategyTrials)}:{})}}
function shortHash(v){let h=2166136261;for(let i=0;i<v.length;i++){h^=v.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16).padStart(8,'0')}
const canonical=(t,o,engine)=>JSON.stringify([engine,t,o]);
export function makePlaybookRecord(t,options={},now=new Date().toISOString()){
 const team=validTeam(t),opt=playbookOptions(options,team),body=buildPlaybook(team,opt);
 return validatePlaybookRecord({schema:1,engine:playbookEngine,id:'PB-'+shortHash(canonical(team,opt,playbookEngine)),created:now,team,options:opt,bodyHash:shortHash(JSON.stringify(validateBody(body))),body});
}
export function validatePlaybookRecord(r){
 if(r?.schema!==1)fail('Unknown saved playbook schema.');let team=validTeam(r.team),engine=string(r.engine,90),created=string(r.created,35);
 if(!/^\d{4}-\d\d-\d\dT/.test(created)||!Number.isFinite(Date.parse(created)))fail('Invalid creation date in archived playbook.');
 const o=r.options;if(!o||!controls.weather.includes(o.weather)||!controls.terrain.includes(o.terrain)||!controls.guard.includes(o.guard))fail('Unknown archived field condition.');
 let options={sheet:int(o.sheet,0,10000),ownMega:int(o.ownMega,-1,5),foeMega:int(o.foeMega,-1,5),weather:o.weather,terrain:o.terrain,guard:o.guard};
 if(engine.startsWith('ZERO 0.8')||o.ownLead!==undefined){options.ownLead=int(o.ownLead,-1,14);options.foeLead=int(o.foeLead,-1,14)}
 if(engine.startsWith('ZERO 0.9')||o.goal!==undefined){if(o.goal!=='auto'&&!strategyGoals09.some(x=>x.id===o.goal))fail('Invalid saved strategy.');if(!['apply','resolved'].includes(o.entry))fail('Unknown entry setting.');Object.assign(options,{goal:o.goal,entry:o.entry})}
 const id='PB-'+shortHash(canonical(team,options,engine));if(r.id!==id)fail('The saved playbook does not match its team version or conditions.');
 const body=validateBody(r.body);if(body.engine!==engine||body.title!==team.title)fail('Archived playbook and team version disagree.');
 const raw=JSON.stringify(body),bodyHash=shortHash(raw);if(raw.length>120000||r.bodyHash!==bodyHash)fail('The archived field guide is oversized or its contents have changed.');return {schema:1,id,engine,created,team,options,bodyHash,body};
}
export function playbookRecordKey(r){return canonical(validTeam(r.team),r.options,r.engine)}
export function playbookMarkdown(b){return '# '+b.title+' · Competitive playbook\n\n'+b.engine+'\n\nPrepared against **'+b.scenario+'** ('+b.date+'). [Opponent team sheet]('+b.source+').\n\n'+b.conditions+'. Your active Mega: '+b.activeMega+'. Opposing active Mega: '+b.opposingMega+'.\n\n'+b.coverage+'\n\n'+[...(b.strategyTrials||[]),...(b.trials||[])].map(z=>'## Opening · '+z.title+'\n\n'+z.lines.join('\n\n')).join('\n\n')+'\n\n'+b.sections.map(s=>'## '+s.title+'\n\n'+s.items.map(x=>'### '+x.title+'\n\n*'+x.label+'*\n\n'+x.lines.map(l=>'- '+l).join('\n')).join('\n\n')).join('\n\n')+'\n'}
