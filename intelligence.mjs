import {getSpecies,natures,items} from './dex.mjs';
import {audit} from './team.mjs';
import {calcHit,calcEnvelope,beatUpEnvelope,exactSpeed as effectiveSpeed,effectiveness} from './general.mjs';
import {moveDex,threats} from './profiles.mjs';

const TYPES='Normal Fire Water Electric Grass Ice Fighting Poison Ground Flying Psychic Bug Rock Ghost Dragon Dark Steel Fairy'.split(' ');
const speedMoves=['Tailwind','Trick Room','Icy Wind','Electroweb','Thunder Wave','Scary Face','Bulldoze','Glare','Quash','After You','String Shot','Sticky Web','Rock Tomb','Low Sweep'];
const roles={
  'speed control':speedMoves, 'redirection':['Follow Me','Rage Powder','Ally Switch'], 'team protection':['Wide Guard','Quick Guard','Aurora Veil','Reflect','Light Screen','Safeguard','Mat Block'],
  'opening disruption':['Fake Out','Taunt','Encore','Imprison','Disable','Spore','Sleep Powder','Will-O-Wisp','Haze','Clear Smog','Parting Shot','Snarl','Screech'],
  'partner support':['Helping Hand','Heal Pulse','Pollen Puff','Life Dew','Coaching','Decorate','Howl','Instruct'], 'pivoting':['U-turn','Volt Switch','Flip Turn','Parting Shot','Baton Pass'],
  'setup':['Swords Dance','Nasty Plot','Calm Mind','Dragon Dance','Bulk Up','Quiver Dance','Shell Smash','Iron Defense','Belly Drum','Coil','Clangorous Soul','Victory Dance'],
};
const weatherSets={'Snow Warning':'snow','Drizzle':'rain','Drought':'sun','Sand Stream':'sand','Snowscape':'snow','Rain Dance':'rain','Sunny Day':'sun','Sandstorm':'sand','Grassy Surge':'grassy terrain','Electric Surge':'electric terrain','Misty Surge':'misty terrain','Psychic Surge':'psychic terrain','Grassy Terrain':'grassy terrain','Electric Terrain':'electric terrain','Misty Terrain':'misty terrain','Psychic Terrain':'psychic terrain'};
const weatherPay={'Aurora Veil':'snow','Slush Rush':'snow','Ice Body':'snow','Swift Swim':'rain','Rain Dish':'rain','Hydration':'rain','Chlorophyll':'sun','Solar Power':'sun','Harvest':'sun','Sand Rush':'sand','Sand Force':'sand','Surge Surfer':'electric terrain','Grassy Glide':'grassy terrain','Expanding Force':'psychic terrain','Rising Voltage':'electric terrain'};
const orderSpecial=new Set(['Electro Shot','Phantom Force','Solar Blade','Solar Beam','Fake Out','First Impression','Extreme Speed','Ice Shard','Bullet Punch','Mach Punch','Aqua Jet','Jet Punch','Shadow Sneak','Vacuum Wave','Accelerock','Water Shuriken','Sucker Punch','Upper Hand','Feint','Thunderclap','Grassy Glide','Quick Attack','Dragon Tail','Circle Throw','Counter','Mirror Coat','Metal Burst','Avalanche','Revenge','Focus Punch','Shell Trap','Beak Blast']);
const orderAbilities=new Set(['Prankster','Gale Wings','Triage','Stall','Quick Draw','Mycelium Might','Speed Boost']);
const orderItems=new Set(['Quick Claw','Lagging Tail','Full Incense','Custap Berry']);
const slots=t=>Array.isArray(t)?t:(t?.slots||[]);
function activeSet(s){if(!s?.name)return s;let d=getSpecies(s.name),base=d?.requiredItem?getSpecies(d.showdownName.replace(/-Mega.*$/i,'')):null;if(d?.requiredItem===s.item&&d?.abilities?.length===1&&!d.abilities.includes(s.ability)&&base?.abilities.includes(s.ability))return {...s,ability:d.abilities[0],entryAbility:s.ability};return s}
const named=t=>slots(t).map((set,i)=>({set:activeSet(set),slot:i+1})).filter(x=>x.set?.name);
const nonempty=s=>(s?.moves||[]).filter(Boolean);
const category=m=>String(moveDex[m]?.category||'').toLowerCase();
const fit=n=>Number.isFinite(n);
const fnum=n=>Number.isFinite(n)?String(n):'?';
const alwaysHit=new Set(['Aura Sphere','Aerial Ace','Smart Strike','Swift','Shock Wave','Magical Leaf','Disarming Voice','Clear Smog','Feint Attack','Shadow Punch','Vital Throw','Flower Trick','False Surrender','Kowtow Cleave']);
const completeMember=s=>{let d=getSpecies(s.name);if(!d)return false;let base=d.requiredItem?getSpecies(d.showdownName.replace(/-Mega.*$/i,'')):null;return !!(!d.battleOnly&&(!d.requiredItem||s.item===d.requiredItem)&&(!s.item||items.includes(s.item))&&(d.abilities.includes(s.ability)||base?.abilities.includes(s.ability))&&Array.isArray(s.moves)&&s.moves.length===4 && new Set(s.moves).size===4&&s.moves.every(m=>!!m&&d.learnset?.includes(m))&&natures.includes(s.nature)&&s.sp?.length===6&&s.sp.every(n=>Number.isInteger(n)&&n>=0&&n<=32)&&s.sp.reduce((a,b)=>a+b,0)<=66)};
const isMega=s=>s?.name&&!!getSpecies(s.name)?.requiredItem;
const legPair=(a,b)=> !(isMega(a)&&isMega(b)); // Only one ally Mega may be active.
const display=s=>getSpecies(s.name)?.name||s.name;
const knownTypes=s=>getSpecies(s.name)?.types||[];
function defensetype(set,type){return effectiveness(type,knownTypes(set))}
function ratio(a,b){return b?a+'/'+b:'0/0'}
function score(a,b){let r=b?a/b:null;return r==null?null:r>=.9?'A':r>=.75?'B':r>=.6?'C':r>=.4?'D':'E'}
function collect(set,enemy,field,direction,roster=null){
  let hits=[],blocked=[],status=[],damages=0;
  if(!getSpecies(set.name)||!getSpecies(enemy.name))return {hits,blocked:['Unrecognized species or form'],status,damages,complete:false};
  for(let move of [...new Set(nonempty(set))]){
    if(!getSpecies(set.name).learnset?.includes(move)){blocked.push(move+' — move outside the recorded learnset');continue}
    let c=category(move);if(c==='status'){status.push(move);continue}
    if(c==='physical'||c==='special')damages++;
    let h=move==='Beat Up'&&roster?beatUpEnvelope(set,enemy,roster,field,direction):calcEnvelope(set,enemy,move,field,direction);
    if(h.ok===false){blocked.push(move+' — '+(h.reason||'unsupported conditions'));continue}
    if(![h.min,h.max,h.hp,h.ko,h.survival].every(fit)||h.hp<1){blocked.push(move+' — incomplete engine result');continue}
    hits.push({move,min:h.min,max:h.max,hp:h.hp,ko:h.ko,survival:h.survival,accuracy:h.accuracy??100,blockedEffect:h.blocked||'',condition:h.condition||'',envelope:'envelope' in h?h.envelope:null});
  }
  hits.sort((a,b)=>b.ko-a.ko||b.min-a.min||b.max-a.max);
  return {hits,blocked,status,damages,complete:blocked.length===0&&hits.length>0};
}
function accurate(h){return typeof h.accuracy==='number'?h.accuracy>=100:alwaysHit.has(h.move)}
function ordinary(set,move){let m=moveDex[move];return !orderSpecial.has(move)&&(!('priority' in (m||{}))||Number(m.priority)===0)&&!orderAbilities.has(set.ability)&&!orderItems.has(set.item)}
function evaluateMember(m,foe,allies,field){
  let {guard,...neutral}=field,defField={...neutral};let guardKey={'Aurora Veil':'veil','Reflect':'reflect','Light Screen':'lightScreen'}[guard];if(guardKey)defField[guardKey]=true;field=neutral;let incoming=collect(foe,m.set,defField,'incoming'),outgoing=collect(m.set,foe,field,'outgoing',allies.map(x=>x.set.name)),s1=getSpecies(m.set.name)?effectiveSpeed(m.set,field):null,s2=getSpecies(foe.name)?effectiveSpeed(foe,field):null;
  let reliable=outgoing.hits.find(h=>h.ko===100&&accurate(h)),best=outgoing.hits[0],inmax=incoming.hits.reduce((p,h)=>Math.max(p,h.ko),0);
  let canLive=incoming.complete&&inmax===0,allMoveSlots=nonempty(foe).length===4,canCompare=fit(s1)&&fit(s2);
  let speed=canCompare?fnum(s1)+' vs '+fnum(s2)+(s1>s2?' · faster':s1<s2?' · slower':' · speed tie'):'Order unresolved';
  let tags=[],partner=null,caveats=[];
  if(reliable)tags.push('Guaranteed OHKO on hit');else if(best?.ko===100)tags.push('OHKO if the move connects');else if(best?.ko>0)tags.push('Possible OHKO');else if(best)tags.push('Needs chip or additional damage');
  if(inmax===100)tags.push('Unsafe entry against a listed hit');else if(inmax>0)tags.push('Entry risks a KO roll');else if(canLive)tags.push('Survives each listed damaging hit');else tags.push('Switch-in unknown');
  let revenge=!!(reliable&&canCompare&&s1>s2&&incoming.complete&&allMoveSlots&&ordinary(m.set,reliable.move)&&nonempty(foe).filter(v=>category(v)!=='status').every(v=>ordinary(foe,v)));
  let freeEntryLine=!!(revenge&&reliable&&outgoing.complete&&incoming.complete&&allMoveSlots);if(freeEntryLine)tags.push('Reliable free-entry KO in this damage scenario');for(let h of incoming.hits.filter(h=>h.max===0&&['defensive immunity','type immunity'].includes(h.blockedEffect)))tags.push('Potential switch into '+h.move+' · zero direct damage');if(revenge)tags.push('Revenge candidate on free entry');
  if(!reliable&&outgoing.hits.length&&!field.helpingHand){
    let helper=allies.find(x=>x.slot!==m.slot&&legPair(x.set,m.set)&&x.set.item!=='Assault Vest'&&nonempty(x.set).includes('Helping Hand')&&getSpecies(x.set.name)?.learnset?.includes('Helping Hand'));
    if(helper){for(let h of outgoing.hits){let z=calcEnvelope(m.set,foe,h.move,{...field,helpingHand:true},'outgoing');if(z.ok&&z.ko===100&&h.ko<100){partner=display(helper.set)+' using Helping Hand makes '+h.move+' a guaranteed KO on hit ('+z.min+'–'+z.max+' HP versus '+h.min+'–'+h.max+' unassisted).';tags.push('Partner-assisted OHKO');break}}}
  }
  const availableHelpers=allies.filter(x=>x.slot!==m.slot&&legPair(x.set,m.set));
  if(!revenge&&reliable&&canCompare&&s1<=s2&&incoming.complete&&allMoveSlots&&ordinary(m.set,reliable.move)&&nonempty(foe).filter(v=>category(v)!=='status').every(v=>ordinary(foe,v))){
    let wind=availableHelpers.find(x=>x.set.item!=='Assault Vest'&&nonempty(x.set).includes('Tailwind')&&getSpecies(x.set.name)?.learnset?.includes('Tailwind'));
    if(wind){let boosted=effectiveSpeed(m.set,{...field,tailwind:true});if(fit(boosted)&&boosted>s2){partner=[partner,display(wind.set)+' can set Tailwind. With it already active, '+display(m.set)+' moves from '+s1+' to '+boosted+' Speed versus '+s2+' and has '+reliable.move+' as a guaranteed OHKO on hit, assuming equal priority.'].filter(Boolean).join(' ');tags.push('Tailwind-dependent revenge opportunity')}}
  }
  if(inmax>0&&incoming.complete&&allMoveSlots){
    let found=false;
    for(let ally of availableHelpers){if(found)break;for(let [move,mod] of [['Light Screen','lightScreen'],['Reflect','reflect'],['Aurora Veil','veil']]){
      if(ally.set.item==='Assault Vest'||!nonempty(ally.set).includes(move)||!getSpecies(ally.set.name)?.learnset?.includes(move))continue;
      if(move==='Aurora Veil'&&field.weather!=='Snow'&&!allies.some(x=>x.set.ability==='Snow Warning'||nonempty(x.set).includes('Snowscape')))continue;
      let after=collect(foe,m.set,{...defField,[mod]:true},'incoming');if(!after.complete||after.hits.some(h=>h.ko>0))continue;
      let fully=after.hits.reduce((p,h)=>h.max>p.max?h:p),main=incoming.hits.reduce((p,h)=>h.max>p.max?h:p);
      partner=[partner,display(ally.set)+' can set '+move+(move==='Aurora Veil'?' in snow':'')+'. Once the screen is already active, the largest listed hit is '+fully.move+' for '+fully.min+'–'+fully.max+' / '+fully.hp+' HP. Without protection, '+main.move+' reaches '+main.max+' HP.'].filter(Boolean).join(' ');tags.push('Entry requires an active screen');found=true;break;
    }}
  }
  if(m.set.entryAbility)caveats.push(display(m.set)+' uses '+m.set.ability+' after Mega Evolution. Its starting ability was '+m.set.entryAbility+'.');
  let blocked=[...outgoing.blocked.map(v=>'Your '+v),...incoming.blocked.map(v=>'Opponent’s '+v)];
  for(const h of [...incoming.hits,...outgoing.hits].filter(h=>h.envelope))caveats.push(h.move+': '+h.condition);
  if(incoming.status.length)caveats.push('Non-damaging options outside the hit model: '+incoming.status.join(', ')+'.');
  if(!allMoveSlots)caveats.push('Opponent has fewer than four declared moves.');
  if(reliable&&!revenge)caveats.push('Taking the KO before the opponent acts is unproven.');
  let effects=[m.set,foe].flatMap(s=>[s.ability,...nonempty(s)]).filter(x=>weatherSets[x]||x==='Intimidate');
  if(effects.length)caveats.push('Activation or timing of '+[...new Set(effects)].join(', ')+' is not applied automatically. Use the selected resolved field.');
  if(incoming.complete&&canLive)caveats.push('One incoming hit from full HP is covered. Partner attacks, status and the next turn remain unresolved.');
  const defensiveLine=canLive&&allMoveSlots;
  return {name:display(m.set),slot:m.slot,tags,speed,outgoing:outgoing.hits,incoming:incoming.hits,blocked,note:caveats.join(' '),partner,
    offensive:!!reliable,defensive:defensiveLine,revenge,entryRisk:inmax>0,complete:incoming.complete&&outgoing.complete&&allMoveSlots&&completeMember(m.set),
    order:{yours:canCompare?s1:null,theirs:canCompare?s2:null},helps:!!partner};
}
const standardAssumptions='One landed noncritical hit from full HP. Two targets for spread moves. Assume resolved field with no additional entry effects, priority disruption, double targeting, residual damage or opponent partner actions. Order comparisons use equal priority without Trick Room. Beat Up uses the eligible-party damage bounds when the roster and between-strike effects are supported. When relevant history is unspecified, compare both phases of a supported charge move and every supported faint-count, prior-hit, Round partner, or Sucker Punch target-action state. Incoming threats use the strongest case and outgoing guarantees use the weakest; state frequencies are unknown. Every classification is conditional on the displayed sets.';
function threatField(field){let f={};for(let k of ['weather','terrain','spread','guard'])if(field[k]!==undefined)f[k]=field[k];return f}
export function threatDetails(team,threat,field={}){
  let members=named(team),chosen=threatField(field);
  let builds=(threat?.builds||[]).map(b=>{
    let rows=members.map(m=>evaluateMember(m,activeSet(b.set),members,chosen)),off=rows.filter(x=>x.offensive),entry=rows.filter(x=>x.defensive),rev=rows.filter(x=>x.revenge);
    let summary=off.length?off.length+' member'+(off.length===1?' has':'s have')+' a guaranteed OHKO on hit.':rows.every(x=>x.complete)&&rows.length?'No guaranteed OHKO from this roster under the tested conditions.':'No guaranteed OHKO demonstrated by the supported calculations.';
    return {label:b.label,source:b.source,classification:b.classification,summary:summary+' '+entry.length+' can survive any single listed damaging move from full HP. '+rev.length+' potential revenge route'+(rev.length===1?'':'s')+'.',rows,
      offensive:off.length>0,defensive:entry.length>0,revenge:rev.length>0,complete:rows.length>0&&rows.every(x=>x.complete)};
  });
  let covered=builds.filter(b=>b.offensive).length, diversity=[];
  for(let m of members){let roles=builds.map(b=>b.rows.find(x=>x.slot===m.slot));if(roles.some(r=>r.offensive)&&roles.some(r=>!r.offensive))diversity.push(display(m.set)+' loses its demonstrated guaranteed OHKO against at least one alternative build.');if(roles.some(r=>r.defensive)&&roles.some(r=>r.entryRisk))diversity.push(display(m.set)+' can take every listed damaging hit on one build but risks a knockout on another.')}
  return {name:threat?.name||'Unknown threat',summary:ratio(covered,builds.length)+' builds have a demonstrated offensive answer on hit.'+(diversity.length?' '+diversity.join(' '):''),assumptions:standardAssumptions+' Weather: '+(chosen.weather||'None')+'. Terrain: '+(chosen.terrain||'None')+'.',builds,diversity};
}
let lastAnalysisKey='',lastAnalysis=null;
export function analyzeTeam(team){
  const members=named(team),key=JSON.stringify(members.map(x=>[x.slot,x.set.name,x.set.ability,x.set.item,x.set.moves,x.set.nature,x.set.sp]));
  if(lastAnalysis&&lastAnalysisKey===key)return lastAnalysis;
  let dims=[],notes=[standardAssumptions,'No overall score. Threat profiles are evaluated equally. Their frequency and battle win rates are unknown.'];
  function put(name,value,evidence,method,grade=null){dims.push({name,value,grade,evidence,method})}
  const recognized=members.filter(m=>getSpecies(m.set.name)),allKnown=members.length===6&&recognized.length===6,
    allReady=allKnown&&recognized.every(m=>completeMember(m.set))&&audit({slots:slots(team)}).length===0;
  if(!allReady)notes.push('The roster contains empty slots, incomplete sets or unverified moves. Structural grades requiring six complete members are withheld.');
  const pcts=[];
  for(let type of TYPES){let weak=[],resist=[];for(let m of recognized){let mult=defensetype(m.set,type);if(mult>1)weak.push(display(m.set));if(mult<1)resist.push(display(m.set))}if(weak.length>=2)pcts.push({type,weak,resist})}
  pcts.sort((a,b)=>b.weak.length-a.weak.length||a.type.localeCompare(b.type));
  let cover=pcts.filter(x=>x.resist.length>0);
  put('Defensive synergy',pcts.length?ratio(cover.length,pcts.length)+' shared weaknesses have a resistance':'No repeated type weaknesses found',
    pcts.map(x=>x.type+' threatens '+x.weak.join(', ')+'. '+(x.resist.length?'Resists or is immune by typing: '+x.resist.join(', ')+'.':'No typed resistance on this roster.')),
    'A shared weakness is a type striking at least two members for more than 1×. Score measures the fraction of those types with a teammate below 1×, before abilities, items or damage rolls. Grade A ≥90%, B ≥75%, C ≥60%, D ≥40%, E below 40%.',allReady?score(cover.length,pcts.length):null);
  let result=members.map(m=>({name:display(m.set),set:m.set,moves:nonempty(m.set),raw:nonempty(m.set).filter(x=>getSpecies(m.set.name)?.learnset?.includes(x))}));
  let missing=result.flatMap(r=>r.moves.filter(m=>!r.raw.includes(m)).map(m=>r.name+' · '+m));if(missing.length)notes.push('Excluded from move inventories because the learnset is unverified: '+missing.join(', ')+'.');
  let distributed=result.map(r=>({...r,phys:r.raw.filter(m=>category(m)==='physical'),spec:r.raw.filter(m=>category(m)==='special')}));
  let phys=distributed.filter(x=>x.phys.length),spec=distributed.filter(x=>x.spec.length),mixed=distributed.filter(x=>x.phys.length&&x.spec.length);
  put('Physical and special pressure',phys.length+' physical users · '+spec.length+' special users',distributed.map(x=>x.name+' — physical: '+(x.phys.join(', ')||'none')+'; special: '+(x.spec.join(', ')||'none')+'.'),
    'Counts members with at least one legal damaging move of that category. '+mixed.length+' mixed users contribute to both. Move presence alone does not establish offensive strength.');
  let controls=result.filter(r=>r.raw.some(m=>speedMoves.includes(m)));
  put('Speed control',controls.length+' member'+(controls.length===1?'':'s')+' with a listed speed-control move',
    controls.length?controls.map(r=>r.name+' — '+r.raw.filter(m=>speedMoves.includes(m)).join(', ')):['No recognized team speed-control move found. Natural speed and priority may still provide pressure.'],
    'Inventory of recognized move-order control, team Speed changes and opposing Speed reduction. A single setter is a potential point of failure. Execution and uptime are ungraded.');
  let support=[];
  for(let [role,markers] of Object.entries(roles)){let list=result.filter(r=>r.raw.some(m=>markers.includes(m)));if(list.length)support.push(role+' — '+list.map(r=>r.name+' ('+r.raw.filter(m=>markers.includes(m)).join(', ')+')').join(', ')+'.')}
  put('Support and flexibility',support.length+' recognized role families',support.length?support:['No recognized role markers in these movesets.'],'Counts role families present in legal moves. Availability of multiple lead pairs and independent four-member game plans is ungraded.');
  const allDamaging=distributed.flatMap(r=>[...r.phys,...r.spec].map(move=>({name:r.name,move,acc:moveDex[move]?.accuracy})));
  const numeric=allDamaging.filter(m=>typeof m.acc==='number'&&m.acc>0&&m.acc<=100);
  const lows=numeric.filter(m=>m.acc<100),known100=numeric.length-lows.length;
  put('Move consistency',ratio(known100,numeric.length)+' rated attacks have 100 base accuracy',
    [...lows.map(m=>m.name+' · '+m.move+' · '+m.acc+'% base accuracy.'),
    ...(numeric.length!==allDamaging.length?[(allDamaging.length-numeric.length)+' attack entries have no numeric base-accuracy check and are omitted from the denominator.']:[]),
    ...(numeric.length&&!lows.length?['Every rated attack is listed at 100 base accuracy.']:[])],
    'Grade applies only to base-accuracy coverage. It does not predict reliability across turns. Weather, abilities, spread targeting and Protect can change outcomes. Uses A ≥90%, B ≥75%, C ≥60%, D ≥40%, E below 40%.',allReady&&numeric.length>=6&&numeric.length===allDamaging.length?score(known100,numeric.length):null);
  const setSources=[],payoffs=[];
  for(let r of result){for(let tool of [r.set.ability,...r.raw]){if(weatherSets[tool])setSources.push({member:r.name,tool,kind:weatherSets[tool]});if(weatherPay[tool])payoffs.push({member:r.name,tool,kind:weatherPay[tool]})}}
  put('Weather and terrain dependency',setSources.length+' setter options · '+payoffs.length+' field-linked tools',
    [...setSources.map(e=>e.member+' sets '+e.kind+' with '+e.tool+'.'),...payoffs.map(p=>p.member+' uses '+p.tool+' with '+p.kind+'. '+(setSources.some(s=>s.kind===p.kind)?'Matching setter exists.':'No matching setter was identified.')),
    ...(!setSources.length&&!payoffs.length?['No listed setter or conditional payoff detected.']:[])],
    'Inventory of explicit setter abilities/moves and known field-linked abilities/moves. Weather damage multipliers for ordinary attacks, activation order and lost field turns are not scored.');
  let reports=threats.map(t=>threatDetails(team,t)),variants=reports.flatMap(t=>t.builds.map(b=>({...b,name:t.name}))),off=variants.filter(v=>v.offensive),def=variants.filter(v=>v.defensive),complete=variants.filter(v=>v.complete),rev=variants.filter(v=>v.revenge);
  const listRoute=(v,k)=>v.name+' · '+v.label+' — '+v.rows.filter(r=>r[k]).map(r=>r.name).join(', ');
  put('Offensive pressure',ratio(off.length,variants.length)+' threat builds have an on-hit OHKO',
    off.map(v=>listRoute(v,'offensive')), 'Each build is counted once when any member has a supported 100%-accuracy (or known always-hit) attack whose minimum damage KOs at full HP. Missing calculations cannot establish an answer. Numerical coverage is a lower bound. '+ratio(complete.length,variants.length)+' builds have complete two-way evidence across the roster.',allReady&&variants.length>=4&&complete.length===variants.length?score(off.length,variants.length):null);
  put('Threat coverage',ratio(def.length,variants.length)+' builds have a one-hit defensive answer',
    variants.map(v=>v.name+' · '+v.label+' — '+(v.offensive?'on-hit KO shown':'offensive answer unproven')+', '+(v.defensive?'one-hit survival shown':'entry unproven')+', '+(v.revenge?'revenge route shown':'revenge route unproven')+'.'),
    'Survival requires living every evaluated damaging move in the four-move build from full HP, with every damaging move supported. Status, chip, opposing partner pressure and additional turns prevent certification as a safe switch-in.');
  let plan=distributed.flatMap(r=>r.raw.filter(m=>roles.setup.includes(m)).map(m=>r.name+' may use '+m+' to set up. No setup turn is guaranteed.'));
  for(let r of distributed){let n=off.filter(v=>v.rows.some(x=>x.name===r.name&&x.offensive)).length;if(n)plan.push(r.name+' demonstrates an on-hit finishing move against '+ratio(n,variants.length)+' tested builds.')}
  put('Potential win conditions',plan.length?'Candidate routes only':'No demonstrated route',plan.length?plan:['No supported finishing benchmark or recognized setup move was identified.'],'Candidate finishers and setup routes only. Leads, bring-four choices, turn sequences, forced switches and endgame viability have not been simulated.');
  if(rev.length)notes.push(ratio(rev.length,variants.length)+' tested builds allow at least one modeled revenge opportunity on uncontested free entry.');
  const answer={dimensions:dims,notes};lastAnalysisKey=key;lastAnalysis=answer;return answer;
}
