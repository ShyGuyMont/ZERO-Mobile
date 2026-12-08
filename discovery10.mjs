import {sketch11} from './data/sketch11.mjs';
import {species,items,natures,getSpecies} from './dex.mjs';
import {moveDex,threats} from './profiles.mjs';
import {empty,audit} from './team.mjs';
import {calcEnvelope,coverageRegistry,effectiveSpeedRange,compareSpeedRanges} from './general.mjs';
export const discoveryRoleList=Object.freeze(['physical','special','bulky','speed-control','support','room','transform']);
export const discoveryRoleLabels=Object.freeze({physical:'Physical attacker',special:'Special attacker',bulky:'Bulky attacker','speed-control':'Speed control',support:'Partner support',room:'Trick Room',transform:'Transform specialist'});
export const discoverySpecies=Object.freeze(species.filter(s=>!s.battleOnly).map(s=>s.name).sort());
const reviewed=new Set(coverageRegistry.moves),modeledAb=new Set(coverageRegistry.abilities),legalItems=new Set(items),scoped=new Map(),memo=new Map();
const speedTools=['Tailwind','Icy Wind','Electroweb','Thunder Wave','Scary Face','Bulldoze'];
const supportTools=['Follow Me','Rage Powder','Wide Guard','Fake Out','Helping Hand','Aurora Veil','Light Screen','Reflect','Quick Guard','Encore','Will-O-Wisp','Parting Shot','Feint','Taunt','Heal Pulse','Haze'];
const bad=new Set(['Self-Destruct','Explosion','Final Gambit','Burn Up','Belch','Fling','Dream Eater','Poltergeist','Counter','Mirror Coat','Endeavor','Synchronoise','Last Resort','Focus Punch','Upper Hand','Snore','Spit Up','Hyper Beam','Giga Impact','Blast Burn','Hydro Cannon','Frenzy Plant','Misty Explosion','Steel Beam','Future Sight','Solar Blade','Solar Beam','Electro Shot','Phantom Force','Sucker Punch','Round','Stomping Tantrum','First Impression','Fake Out','Beat Up','Rage Fist','Last Respects','Outrage','Petal Dance','Thrash','Skull Bash','Meteor Beam','Dig','Fly','Bounce','Dive','Sky Attack','Freeze Shock','Ice Burn','Skull Bash','Uproar','Synchronoise','Hyper Drill','Facade','Acrobatics','Weather Ball']);
const allyHit=new Set(['Earthquake','Surf','Discharge','Boomburst','Petal Blizzard','Lava Plume','Bulldoze','Sludge Wave']);
const bpException={'Body Press':80,'Heavy Slam':70,'Heat Crash':70,'Grass Knot':65,'Low Kick':65};
const prefAb=['Prankster','Intimidate','Drought','Drizzle','Snow Warning','Sand Stream','Grassy Surge','Psychic Surge','Electric Surge','Friend Guard','Armor Tail','Adaptability','Pixilate','Aerilate','Refrigerate','Tough Claws','Huge Power','Pure Power','Technician','Strong Jaw','Levitate','Storm Drain','Good as Gold','Inner Focus','Bulletproof','Thick Fat','Sturdy','Magic Guard','Regenerator','Overcoat','Scrappy'];
const typeItem={Fire:'Charcoal',Water:'Mystic Water',Grass:'Miracle Seed',Electric:'Magnet',Ice:'Never-Melt Ice',Dragon:'Dragon Fang',Ghost:'Spell Tag',Dark:'Black Glasses',Fighting:'Black Belt',Steel:'Metal Coat',Flying:'Sharp Beak',Rock:'Hard Stone',Bug:'Silver Powder',Ground:'Soft Sand',Fairy:'Fairy Feather',Psychic:'Twisted Spoon',Poison:'Poison Barb',Normal:'Silk Scarf'};
const listed=(s,list)=>list.filter(m=>s.learnset.includes(m));
function menu(s){if(scoped.has(s.name))return scoped.get(s.name);
 const plausible=s.learnset.map(n=>moveDex[n]).filter(m=>m&&m.category!=='Status'&&!bad.has(m.name)&&(m.power>0||bpException[m.name])&&!m.multiHit);
 const base=m=>{let bp=bpException[m.name]??m.power;return Math.min(bp,126)*(s.types.includes(m.type)?1.5:1)*(m.accuracy??100)/100+(reviewed.has(m.name)?12:0)+(m.priority>0?9:0)+(m.targets==='spread-foes'?6:0)-(allyHit.has(m.name)?15:0)-(['Overheat','Draco Meteor','Leaf Storm','Superpower','Close Combat','Make It Rain'].includes(m.name)?8:0)-(['Brave Bird','Flare Blitz','Double-Edge','Head Smash','Wild Charge','Wood Hammer','Wave Crash','Glaive Rush'].includes(m.name)?7:0)};
 const sorted=plausible.sort((a,b)=>base(b)-base(a)||a.name.localeCompare(b.name)),x={sorted,physical:sorted.filter(m=>m.category==='Physical'),special:sorted.filter(m=>m.category==='Special')};scoped.set(s.name,x);return x;
}
function selectMoves(s,role,cat,v){
 const x=menu(s),atk=x[cat],util=role==='room'?listed(s,['Trick Room']):role==='speed-control'?listed(s,speedTools):role==='support'?listed(s,supportTools):[];
 if(!atk.length||(['room','speed-control','support'].includes(role)&&!util.length))return null;
 const m=[],put=n=>{if(n&&!m.includes(n)&&m.length<4)m.push(n)};
 if(util.length)put(util[v&&util.length>1&&role!=='room'?1:0]);const stab=atk.find(m=>s.types.includes(m.type));put((stab||atk[0]).name);
 if(role==='support')put(util.find(n=>!m.includes(n)&&!(n==='Aurora Veil'&&!s.abilities.includes('Snow Warning'))));
 if(role==='room'&&v)put(listed(s,['Helping Hand','Wide Guard','Fake Out','Light Screen','Reflect'])[0]);
 const protect=listed(s,['Protect','Detect'])[0];if(!v||['room','speed-control','support','bulky'].includes(role))put(protect);
 const attack=()=>{const seen=new Set(m.map(n=>moveDex[n]?.type));return atk.find(n=>!m.includes(n.name)&&!seen.has(n.type))||atk.find(n=>!m.includes(n.name))};
 if(!util.length&&role==='bulky'&&v)put(listed(s,['Recover','Slack Off','Roost','Synthesis','Strength Sap','Morning Sun','Life Dew'])[0]);
 for(let i=0;i<4;i++)put(attack()?.name);if(m.length<4){for(const n of listed(s,[...supportTools,...speedTools,'Protect','Substitute','Rest']))put(n)}
 return m.length===4?m:null;
}
export function discoveryLegal(set){const s=getSpecies(set?.name);if(s?.name==='Ditto'){return s.abilities.includes(set.ability)&&legalItems.has(set.item)&&natures.includes(set.nature)&&Array.isArray(set.moves)&&set.moves[0]==='Transform'&&set.moves.slice(1).every(x=>!x)&&!audit({slots:[set]}).length}return !!(s&&!s.battleOnly&&s.abilities.includes(set.ability)&&legalItems.has(set.item)&&(!s.requiredItem||s.requiredItem===set.item)&&natures.includes(set.nature)&&Array.isArray(set.moves)&&set.moves.length===4&&new Set(set.moves).size===4&&set.moves.every(m=>!!moveDex[m]&&s.learnset.includes(m))&&!(set.item==='Assault Vest'&&set.moves.some(n=>moveDex[n].category==='Status'))&&!(set.item.startsWith('Choice ')&&set.moves.some(n=>moveDex[n].category==='Status'))&&!audit({slots:[set]}).length)}
function proposal(s,role,v){
 const stronger=s.baseStats.atk>=s.baseStats.spa?'physical':'special';let cat=role==='physical'||role==='special'?role:stronger;
 if(!menu(s)[cat].length&&role!=='physical'&&role!=='special')cat=cat==='physical'?'special':'physical';
 if(['physical','special'].includes(role)&&s.baseStats[cat==='physical'?'atk':'spa']<Math.max(45,Math.max(s.baseStats.atk,s.baseStats.spa)*.64))return null;
 const moves=selectMoves(s,role,cat,v);if(!moves)return null;
 const ab=[...s.abilities].sort((a,b)=>{const x=a=>{if(role==='support'&&a==='Friend Guard'||['speed-control','support'].includes(role)&&a==='Prankster')return 100;let i=prefAb.indexOf(a);return (modeledAb.has(a)?25:0)+(i>=0?45-i:0)};return x(b)-x(a)});
 const ability=v&&ab.length>1?(ab.slice(1).find(a=>modeledAb.has(a))||ab[0]):ab[0],off=cat==='physical'?1:3,fast=role==='physical'||role==='special'||role==='speed-control'&&s.baseStats.spe>=80;
 const sp=[0,0,0,0,0,0],def=s.baseStats.def<=s.baseStats.spd?2:4;
 let nature=cat==='physical'?'Adamant':'Modest',item='Sitrus Berry',cost='';
 if(fast){if(v){sp[off]=32;sp[0]=18;sp[5]=16;const attack=moves.map(n=>moveDex[n]).find(m=>m&&m.category!=='Status'&&s.types.includes(m.type))||moves.map(n=>moveDex[n]).find(m=>m&&m.category!=='Status');item=typeItem[attack.type];cost='Gives up maximum Speed and only boosts one attack type.'}else{sp[off]=32;sp[5]=32;sp[0]=2;nature=cat==='physical'?'Jolly':'Timid';item='Life Orb';cost='Life Orb costs HP when applicable and may already belong to a teammate.'}}
 else if(role==='room'){sp[0]=32;sp[v?off:def]=32;sp[v?def:off]=2;nature=cat==='physical'?'Brave':'Quiet';item=v?'Sitrus Berry':'Mental Herb';cost='Trick Room spends an action and can be denied. A slow partner must capitalize before it expires.'}
 else if(role==='support'||role==='speed-control'){sp[0]=32;sp[def]=v?16:32;sp[v?5:off]=v?18:2;nature=def===2?(cat==='special'?'Bold':'Impish'):(cat==='special'?'Calm':'Careful');item=v?'Covert Cloak':'Sitrus Berry';cost='Heavy defensive investment sacrifices immediate damage. Support consumes this slot’s action.'}
 else{sp[0]=32;sp[off]=v?18:32;sp[def]=v?16:2;item=v?'Leftovers':'Sitrus Berry';cost='HP investment reduces Speed. Recovery and survival are conditional on the damage taken.'}
 if(s.requiredItem){item=s.requiredItem;cost+=' Uses the team’s single active Mega slot and required stone.'}
 const set={...empty(),name:s.name,item,ability,nature,sp,moves};if(!discoveryLegal(set))return null;
 return {id:s.id+'~'+role+'~'+v,role,set,observed:false,source:'Generated from the bundled M-D species, learnset, ability and item snapshot (2026-12-07).',policy:'Role-constrained move selection; legal item, native ability and 66 modeled SP. No tournament attribution.',cost};
}
export function generateDiscoveryBuilds(name,{role='all',limit=8}={}){
 const s=getSpecies(name);if(!s||s.battleOnly||!['all',...discoveryRoleList].includes(role))return [];
 if(s.name==='Ditto'&&!memo.has(s.name)){memo.set(s.name,[{id:s.id+'~transform~0',role:'transform',set:{...empty(),name:s.name,item:'Choice Scarf',ability:'Imposter',nature:'Relaxed',sp:[32,0,32,0,2,0],moves:['Transform','','','']},observed:false,source:'Generated from the M-D species and held-item snapshot.',policy:'The sole recorded learnable move is Transform. Three slots intentionally remain empty.',cost:'Requires a viable transform target. Copied state, Choice lock and target-denial outcomes are unresolved; fixed-profile search cannot score this set.'}])}
 if(!memo.has(s.name)){const choices=[],seen=new Set(),pref=s.baseStats.atk>=s.baseStats.spa?'physical':'special',order=[pref,'speed-control','support','bulky','room',pref==='physical'?'special':'physical'];for(const v of [0,1])for(const r of order){let c=proposal(s,r,v);if(!c)continue;const key=JSON.stringify(c.set);if(seen.has(key))continue;seen.add(key);choices.push(c)}memo.set(s.name,choices)}
 return memo.get(s.name).filter(c=>role==='all'||c.role===role).slice(0,Math.max(0,Math.min(12,limit))).map(c=>({...c,set:{...c.set,moves:[...c.set.moves],sp:[...c.set.sp],extra:[],locks:[]}}))
}
const basePanel=['Gholdengo','Garchomp','Incineroar','Primarina','Whimsicott','Archaludon'];
export const discoveryFoes=Object.freeze(threats.map(t=>t.name));
const rivalMenu={physical:['Garchomp','Sneasler','Rillaboom'],special:['Gholdengo','Primarina','Latios'],bulky:['Primarina','Incineroar','Archaludon'],'speed-control':['Whimsicott','Regieleki','Pelipper'],support:['Clefable','Incineroar','Whimsicott'],room:['Farigiraf','Indeedee-F','Sinistcha'],transform:[]};
const roleFits=(set,role)=>role==='room'?set.moves.includes('Trick Room'):role==='support'?set.moves.some(m=>supportTools.includes(m)):role==='speed-control'?set.moves.some(m=>speedTools.includes(m)):role==='physical'||role==='special'?set.moves.filter(m=>moveDex[m]?.category.toLowerCase()===role).length>=2:true;
function rivalFor(set,role){
 for(const name of rivalMenu[role]||[]){if(getSpecies(name)?.num===getSpecies(set.name)?.num)continue;const t=threats.find(x=>x.name===name),b=t?.builds.find(b=>roleFits(b.set,role));if(b)return {set:b.set,label:b.label,source:b.source,assumptions:b.assumedFields||[],type:'Bundled opponent profile: '+b.classification}}
 return null;
}
function hitSet(s,d,field,direction){
 const hits=[],missing=[];
 for(const move of [...new Set(s.moves.filter(m=>m&&moveDex[m]?.category!=='Status'))]){const h=calcEnvelope(s,d,move,field,direction);if(h.ok===false){missing.push(move+' — '+h.reason);continue}hits.push({move,min:h.min,max:h.max,hp:h.hp,ko:h.ko,accuracy:h.accuracy??100,priority:h.priority,condition:h.condition||''})}
 hits.sort((a,b)=>b.ko-a.ko||b.min-a.min||b.max-a.max||b.accuracy-a.accuracy);
 return {best:hits[0]||null,hits,missing,complete:hits.length>0&&!missing.length};
}
const teamContextCache11=new Map();
function discoverNeeds11(slots,field){const key=JSON.stringify([slots.map(x=>x.s),field]);if(teamContextCache11.has(key))return teamContextCache11.get(key);
 let results=[];for(const t of threats){const foe=t.builds[0]?.set;if(!foe)continue;let supported=0,answers=0,risks=0,slower=0;for(const {s} of slots){const h=bench(s,foe,field);if(!h.out.complete||!h.inc.complete)continue;supported++;if(h.ko)answers++;if(h.live===false)risks++;if(h.order==='second')slower++}if(supported)results.push({name:t.name,foe,build:t.builds[0].label,supported,answers,risks,slower})}
 results.sort((a,b)=>Number(b.answers===0)-Number(a.answers===0)||b.risks-a.risks||b.slower-a.slower||a.name.localeCompare(b.name));if(teamContextCache11.size>=12)teamContextCache11.clear();teamContextCache11.set(key,results);return results}
function bench(s,d,field){
 const out=hitSet(s,d,field,'outgoing'),inc=hitSet(d,s,field,'incoming'),ord=compareSpeedRanges(effectiveSpeedRange(s,field),effectiveSpeedRange(d,field));
 const live=inc.hits.some(h=>h.ko>0)?false:inc.complete?true:null;
 return {out,inc,order:ord,live,ko:out.hits.some(h=>h.ko===100&&h.accuracy===100)?true:out.complete?false:null};
}
function supportProof(c,partner,foe,field){
 if(!partner)return {ok:false,detail:'Choose a teammate with a complete set to test a support benefit.'};
 const me=c.set;if(getSpecies(me.name).num===getSpecies(partner.name).num||me.item&&me.item===partner.item||getSpecies(me.name).requiredItem&&getSpecies(partner.name).requiredItem)return {ok:false,detail:'This proposed partner pairing conflicts on species, held item or active Mega. No support benefit is scored.'};
 const m=me.moves.filter(n=>n&&!(me.item==='Assault Vest'&&moveDex[n]?.category==='Status')),pa=effectiveSpeedRange(partner,field),en=effectiveSpeedRange(foe,field),old=compareSpeedRanges(pa,en);
 const pressure=hitSet(partner,foe,field,'outgoing').hits.find(h=>h.min>0&&h.priority===0);
 const entryRisk=(move)=>{const i=hitSet(foe,me,field,'incoming'),prio=(moveDex[move]?.priority??0)+(me.ability==='Prankster'?1:0),cmp=compareSpeedRanges(effectiveSpeedRange(foe,field),effectiveSpeedRange(me,field)),r=i.hits.find(h=>h.ko>0&&(h.priority>prio||h.priority===prio&&cmp!=='second'));
 return r?r.move+' can remove '+me.name+' before setup ('+r.min+'–'+r.max+' / '+r.hp+' HP, '+r.ko+'% KO if it lands).':!i.complete?'At least one incoming move is unresolved before setup.':''};
 const afterSetup=(move,detail)=>{const risk=entryRisk(move);return risk?{ok:false,detail:detail+' '+risk+' No safe setup is credited.'}:{ok:true,detail:detail+' The setter survives or acts before all modeled immediate knockout lines from this foe. The second opponent is untested.'}};

 if(pressure&&m.includes('Tailwind')&&old!=='first'&&['second','tie'].includes(old)&&compareSpeedRanges(effectiveSpeedRange(partner,{...field,tailwind:true}),en)==='first')return afterSetup('Tailwind',me.name+' setting Tailwind changes '+partner.name+' from '+pa.min+' to '+effectiveSpeedRange(partner,{...field,tailwind:true}).min+' Speed against '+foe.name+' at '+en.min+'. '+partner.name+' has '+pressure.move+' for '+pressure.min+'–'+pressure.max+' HP. Requires setup and equal priority.');
 if(pressure&&m.includes('Trick Room')&&old==='second')return afterSetup('Trick Room',me.name+' setting Trick Room allows '+partner.name+' ('+pa.min+' Speed) to move before '+foe.name+' ('+en.min+') at equal priority. '+pressure.move+' deals '+pressure.min+'–'+pressure.max+' HP. Status denial remains unresolved.');
 if(m.includes('Helping Hand')&&partner.ability!=='Good as Gold'){const baseline=hitSet(partner,foe,field,'outgoing'),boost=hitSet(partner,foe,{...field,helpingHand:true},'outgoing');for(const h of baseline.hits){let b=boost.hits.find(x=>x.move===h.move);if(b&&b.min>h.min)return {ok:true,detail:me.name+' using Helping Hand raises '+partner.name+'’s '+h.move+' from '+h.min+'–'+h.max+' to '+b.min+'–'+b.max+' / '+h.hp+' HP into '+foe.name+'. Both partners must act and the attack must land.'}}}
 for(const [move,flag] of [['Reflect','reflect'],['Light Screen','lightScreen'],['Aurora Veil','veil']]){if(!m.includes(move)||move==='Aurora Veil'&&field.weather!=='Snow')continue;const inc=hitSet(foe,partner,field,'incoming'),shield=hitSet(foe,partner,{...field,[flag]:true},'incoming');for(const h of inc.hits){const b=shield.hits.find(x=>x.move===h.move);if(b&&b.max<h.max)return {ok:true,detail:move+' already active reduces '+foe.name+'’s '+h.move+' into '+partner.name+' from '+h.min+'–'+h.max+' to '+b.min+'–'+b.max+' HP. Screen setup and removal are separate.'}}}
 return {ok:false,detail:'No measured partner benefit on this target under the available support checks. Redirection, status and later turns receive no credit here.'};
}
export function assessDiscoveryBuild(candidate,{team=null,slot=0,partnerSlot=null,foeName='Gholdengo',foeBuild=0,field={weather:'None',terrain:'None',spread:true},rival='role',observedRival=null}={}){
 const fd={weather:field.weather||'None',terrain:field.terrain||'None',spread:field.spread!==false},sets=team?.slots||[],s=candidate.set;
 const pick=threats.find(t=>t.name===foeName)||threats.find(t=>t.name===basePanel[0]),idx=Number.isInteger(foeBuild)&&pick.builds[foeBuild]?foeBuild:0,primary=pick.builds[idx];
 const slots=sets.map((s,i)=>({s,i})).filter(q=>q.i!==slot&&getSpecies(q.s.name));let partner=partnerSlot==null?slots.find(q=>!getSpecies(q.s.name).requiredItem||!getSpecies(s.name).requiredItem)?.s:slots.find(q=>q.i===partnerSlot)?.s;
 if(partner&&(getSpecies(partner.name).num===getSpecies(s.name).num||getSpecies(partner.name).requiredItem&&getSpecies(s.name).requiredItem))partner=null;
 let r=observedRival&&getSpecies(observedRival.set?.name)?{set:observedRival.set,label:observedRival.dataset+' · place '+observedRival.place,source:observedRival.source,assumptions:[observedRival.assumptions],type:'Reported team sheet with labeled model assumptions'}:rival==='incumbent'&&getSpecies(sets[slot]?.name)?{set:sets[slot],label:'Current slot '+(slot+1),source:'Active team',assumptions:[],type:'User set'}:rivalFor(s,candidate.role);
 const pool=[pick,...basePanel.filter(n=>n!==pick.name).map(n=>threats.find(t=>t.name===n))].filter(Boolean).slice(0,6);
 const rows=pool.map((t,i)=>{const b=i===0?primary:t.builds[0];return {name:t.name,label:b.label,source:b.source,sourceLabel:b.sourceLabel||'',observedFields:b.observedFields||[],assumedFields:b.assumedFields||[],mine:bench(s,b.set,fd),rival:r?bench(r.set,b.set,fd):null}});
 const coverage=(side)=>rows.filter(z=>z[side]?.out.complete&&z[side]?.inc.complete).length;
 const better=[],worse=[];for(const z of rows){if(!z.rival)continue;const a=z.mine,b=z.rival;if(!a.out.complete||!b.out.complete||!a.inc.complete||!b.inc.complete)continue;
 if(a.ko===true&&b.ko===false)better.push('Only this set demonstrates an accurate on-hit OHKO against '+z.name+'.');if(a.ko===false&&b.ko===true)worse.push('Only '+r.set.name+' demonstrates an accurate on-hit OHKO against '+z.name+'.');
 if(a.live===true&&b.live===false)better.push('Survives each listed individual attack from '+z.name+' at full HP; '+r.set.name+' risks a KO.');if(a.live===false&&b.live===true)worse.push(r.set.name+' survives each listed hit from '+z.name+' while this set risks a KO.');
 if(a.order==='first'&&b.order==='second')better.push('Moves before '+z.name+' at equal priority; '+r.set.name+' moves after it.');if(a.order==='second'&&b.order==='first')worse.push('Moves after '+z.name+' at equal priority; '+r.set.name+' moves before it.');
 }
 const conflicts=[];for(const q of slots){if(getSpecies(q.s.name).num===getSpecies(s.name).num)conflicts.push('Slot '+(q.i+1)+' already uses this species.');if(q.s.item&&q.s.item===s.item)conflicts.push('Slot '+(q.i+1)+' already holds '+s.item+'.');if(getSpecies(q.s.name).requiredItem&&getSpecies(s.name).requiredItem)conflicts.push('Slot '+(q.i+1)+' also names an active Mega. Only one may activate.')}
 const support=s.ability==='Imposter'||s.moves.includes('Transform')?{ok:false,detail:'Transform requires the current target’s copied set, stats and state. No single fixed damage profile is credited.'}:supportProof(candidate,partner,primary.set,fd);
 const rivalSupport=r?supportProof({set:r.set},partner,primary.set,fd):null;
 if(support.ok&&rivalSupport&&!rivalSupport.ok)better.push('Only this set demonstrated a tested partner benefit against '+pick.name+' with '+partner.name+'. Other partner lines remain untested.');
 if(!support.ok&&rivalSupport?.ok)worse.push('Only '+r.set.name+' demonstrated a tested partner benefit against '+pick.name+' with '+partner.name+'.');
 const niche=!r?'No same-role rival with a comparable recorded profile.':better.length?'A measured advantage exists on this panel.':coverage('mine')<rows.length||coverage('rival')<rows.length?'A distinct advantage is unproven on the incomplete panel.':'No distinct advantage over the rival was demonstrated on these six builds.';
 const active=s.moves.map(move=>({move,data:moveDex[move]})).filter(x=>x.data),notes=[];
 if(s.moves.includes('Trick Room'))notes.push('Trick Room is the setup move for a slower partner. Check whether that partner can actually move first after setup.');
 if(s.moves.includes('Tailwind'))notes.push('Tailwind can reverse equal-priority order for the next actor. The partner check tests whether order changes.');
 const sts=active.filter(x=>x.data.category!=='Status'&&getSpecies(s.name).types.includes(x.data.type));if(sts.length)notes.push(sts.map(x=>x.move).join(' / ')+' receive same-type attack bonus on this form.');
 const spreadRisk=active.filter(x=>allyHit.has(x.move));if(spreadRisk.length)notes.push(spreadRisk.map(x=>x.move).join(' / ')+' can strike your partner. Check partner immunity or protection before relying on this coverage.');
 const inaccurate=active.filter(x=>typeof x.data.accuracy==='number'&&x.data.accuracy<100);if(inaccurate.length)notes.push(inaccurate.map(x=>x.move+' '+x.data.accuracy+'%').join(' / ')+' base accuracy. Damage ranges assume the move lands.');
 if(!modeledAb.has(s.ability))notes.push(s.ability+' lacks a complete damage interaction model here. A legal ability does not guarantee a resolved benchmark.');
 const needs11=discoverNeeds11(slots,fd),eventNames=new Map(sketch11.records.map(x=>[x.name,x.count])),dynamic11=[...needs11].sort((a,b)=>Number(b.answers===0)-Number(a.answers===0)||(candidate.role==='speed-control'?b.slower-a.slower:0)||b.risks-a.risks||(eventNames.get(b.name)||0)-(eventNames.get(a.name)||0)).slice(0,3).map(q=>({name:q.name,build:q.build,registered:eventNames.get(q.name)??null,supported:q.supported,total:slots.length,risks:q.risks,answers:q.answers,slower:q.slower,bench:bench(s,q.foe,fd),rival:r?bench(r.set,q.foe,fd):null,partner:supportProof(candidate,partner,q.foe,fd)}));
 return {dynamic11,candidate,rival:r,notes,rows,coverage:coverage('mine'),rivalCoverage:coverage('rival'),better,worse,conflicts,support,rivalSupport,niche,partner:partner?.name||'',field:fd,foe:primary.set,foeTitle:primary.label,foeName:pick.name,foeBuild:idx,provenance:'Opponent profiles distinguish reported sheet fields from modeled investments. Each row is one build, unweighted.',source:primary.source};
}
