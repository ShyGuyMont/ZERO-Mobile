import {boardStrike,calcHit,effectiveSpeedRange,compareSpeedRanges,resistBerryActivated,resistBerryItems} from './general.mjs';

import {getSpecies,natures,items as dexItems} from './dex.mjs';

import {audit} from './team.mjs';

import {moveDex,observedCompositions} from './profiles.mjs';

import {finalStats} from './competitive.mjs';

const IDs=['A','B','X','Y'],side=i=>i<2?0:1,ally=i=>i^1,foes=i=>i<2?[2,3]:[0,1],display=s=>getSpecies(s?.name)?.name||s?.name||'?';

const moves=new Set(('Fake Out|Make It Rain|Shadow Ball|Thunderbolt|Glaive Rush|Dragon Claw|Moonblast|Heat Wave|Ice Beam|Ice Shard|Flash Cannon|Blizzard|Earth Power|Dazzling Gleam|Energy Ball|Dragon Pulse|Psychic|Psyshock|Flamethrower|Rock Slide|Play Rough|Iron Head|Power Gem|Dark Pulse|Draco Meteor|Hydro Pump|Air Slash|Waterfall|Scald|Aura Sphere|Extreme Speed|Grassy Glide|Electroweb|Icy Wind|High Horsepower|Close Combat|Earthquake|Hyper Voice|Gunk Shot|Brave Bird|Wood Hammer|Dragon Energy|Weather Ball|Sludge Bomb|Kowtow Cleave|Knock Off|Drill Run|Body Press|Acid Spray|First Impression|Expanding Force|Aqua Jet|Leaf Storm|Overheat|Heavy Slam|Shadow Sneak|Bullet Punch|Mach Punch|Headlong Rush|Blaze Kick|Flare Blitz').split('|'));

const setup09={'Swords Dance':{atk:2},'Nasty Plot':{spa:2},'Dragon Dance':{atk:1,spe:1},'Calm Mind':{spa:1,spd:1},'Bulk Up':{atk:1,def:1},'Iron Defense':{def:2},'Quiver Dance':{spa:1,spd:1,spe:1}};

const support=new Set('Protect|Detect|Wide Guard|Helping Hand|Fake Out|Tailwind|Follow Me|Rage Powder|Trick Room|Rain Dance|Sunny Day|Snowscape|Sandstorm|Aurora Veil|Reflect|Light Screen'.split('|'));

export const pairMoves08=Object.freeze([...new Set([...moves,...support,...Object.keys(setup09),'Psychic Terrain','Grassy Terrain','Electric Terrain','Misty Terrain'])]);

// Keep the historical selector's move list fixed. New transitions are opt-in for 0.10 openings.
const extraDamage10=['Matcha Gotcha','Twin Beam','Infestation','Focus Blast','Wave Crash','Double-Edge','Darkest Lariat','Hurricane','Electro Shot','Throat Chop','Zap Cannon'];
export const pairMoves10=Object.freeze([...pairMoves08,...extraDamage10]);
const weather={Drizzle:'Rain',Drought:'Sun','Snow Warning':'Snow','Sand Stream':'Sand','Rain Dance':'Rain','Sunny Day':'Sun',Snowscape:'Snow',Sandstorm:'Sand'},terrain={'Electric Surge':'Electric','Grassy Surge':'Grassy','Misty Surge':'Misty','Psychic Surge':'Psychic'};

const abilities=new Set(("Adaptability|Armor Tail|Blaze|Chlorophyll|Clear Body|Competitive|Cursed Body|Defiant|Dragon's Maw|Drizzle|Drought|Flash Fire|Flower Veil|Good as Gold|Grassy Surge|Hyper Cutter|Inner Focus|Intimidate|Justified|Levitate|Lightning Rod|Liquid Voice|Pixilate|Prankster|Psychic Surge|Regenerator|Rock Head|Rough Skin|Sand Rush|Sand Stream|Sharpness|Snow Cloak|Snow Warning|Solid Rock|Soundproof|Stamina|Swift Swim|Synchronize|Technician|Tough Claws|Transistor|Unaware|Unburden|Unnerve|Thermal Exchange|Ice Body|Grassy Surge|Electric Surge|Misty Surge|Scrappy|Thick Fat|Friend Guard|Gale Wings|Overgrow|Torrent|Multiscale|Sturdy|Magic Guard|Shell Armor|Battle Armor|Overcoat|Slush Rush|Surge Surfer|Strong Jaw|Bulletproof|Sand Veil|Magic Bounce|Tough Claws|Huge Power|Pure Power|Sand Force|Refrigerate|Aerilate|Static|Flame Body|Natural Cure|Dry Skin").split('|'));

const itemReviewed=new Set(['','None',...resistBerryItems,...('Sitrus Berry|Focus Sash|Assault Vest|Life Orb|Choice Specs|Choice Band|Choice Scarf|Magnet|Leftovers|Light Clay|White Herb|Covert Cloak|Safety Goggles|Clear Amulet|Terrain Extender|Icy Rock|Damp Rock|Heat Rock|Smooth Rock|Wide Lens|Rocky Helmet|Dragon Fang|Miracle Seed|Fairy Feather|Metal Coat|Black Glasses|Expert Belt|Muscle Band|Wise Glasses|Mystic Water|Sharp Beak|Never-Melt Ice|Black Belt|Charcoal|Silver Powder|Poison Barb|Silk Scarf|Twisted Spoon|Spell Tag|Hard Stone|Soft Sand|Flame Orb|Toxic Orb|Grassy Seed|Electric Seed|Misty Seed|Psychic Seed|Protective Pads').split('|')]);

const fail=m=>{throw Error(m)},unique=a=>[...new Set(a)],clamp=v=>Math.max(-6,Math.min(6,v)),src=i=>IDs[i],name=(p,i)=>IDs[i]+' '+display(p[i]);

const assumptions=['Four declared actions. All unblocked attacks connect; no critical hits or random secondary effects. HP bounds enclose reachable outcomes and are not probabilities.','HP is measured after the fourth action, before residuals. No switching. Successfully selected Protect or Wide Guard is assumed available this turn.','No prior choice lock, Substitute, status, or unsupplied setup. A KO removes an actor and its live partner benefits. Unresolved target or order branches return unknown.'];

export function evaluatePairTurn(ownPair,foePair,opts={}){

 const p=[...ownPair,...foePair].map(x=>({...x})),act=opts.actions||[],f=opts.field||{},focus={actor:'A',target:'X',...opts.focus},events=[],order=[],speeds=[],raw={hp:[],field:{},hits:[],performed:[],stages:[],finished:false,branch:null},conditions=[...assumptions];let weatherNow=f.weather||'None',terrainNow=f.terrain||'None',room=!!f.room,wind=[!!f.ownWind,!!f.foeWind],g=[f.guard||'None',f.foeGuard||'None'];

 const finish=(status,reason)=>({status,reason,events,order,speeds,assumptions:conditions,raw,focus});

 try{

 let forks=0;function fork(options,reason){let id=forks++,choice=opts.choices09?.[id];if(!options.includes(choice)){raw.branch={options,reason};fail(reason)}return choice}
 let keys=new Set(['weather','terrain','guard','foeGuard','room','ownWind','foeWind','firstTurns','chip','attackStages','speedStages','paralyzed','autoEntry','spread']);if(Object.keys(f).some(k=>!keys.has(k)))fail('An unreviewed field control was supplied to the four-slot model.');if(f.spread===false)fail('Spread targeting depends on the active four slots and cannot be forced off.');

 for(let k of ['firstTurns','chip','attackStages','paralyzed','speedStages'])if(f[k]!==undefined&&(!Array.isArray(f[k])||f[k].length!==4))fail('Expected four entries for '+k+'.');

 if(f.paralyzed?.some(v=>typeof v!=='boolean')||f.speedStages?.some(v=>!Number.isInteger(v)||Math.abs(v)>6))fail('Invalid speed stage or paralysis flag.');if(f.paralyzed?.includes(true))conditions.push('Conditional on every paralyzed actor being able to move. Full paralysis is not simulated.');

 if(f.firstTurns?.some(v=>typeof v!=='boolean'))fail('First-turn flags must be true or false.');

 if(p.length!==4||act.length!==4)fail('Choose exactly four sets and four actions, in A, B, X, Y order.');

 if(opts.omitAction!==undefined&&!IDs.includes(opts.omitAction))fail('Unknown counterfactual actor.');

 if(!['None','Rain','Snow','Sun','Sand'].includes(weatherNow)||!['None','Grassy','Electric','Misty','Psychic'].includes(terrainNow)||g.some(x=>!['None','Reflect','Light Screen','Aurora Veil'].includes(x)))fail('Unrecognized resolved field.');

 const ai=IDs.indexOf(focus.actor),di=IDs.indexOf(focus.target);if(![0,1].includes(ai)||![2,3].includes(di))fail('Choose one of your active slots and one opposing pressure target.');

 let hp=[],max=[],items=[],stage=[],flinched=new Set(),protect=new Set(),help=new Set(),wide=[false,false],redirect=[-1,-1],rushed=new Set(),fired=new Set(),pending=[0,1,2,3],first=f.firstTurns||[true,true,true,true],fog=false,muted=new Set(),para=[...(f.paralyzed||[false,false,false,false])];

 for(let i of pending){let s=p[i],d=getSpecies(s.name);if(!d||!s.moves?.includes(act[i]?.move)||!d.learnset.includes(act[i].move))fail('Equip a legal declared move for '+name(p,i)+'.');if(s.ability==='Dry Skin'||!(abilities.has(s.ability)||['Contrary','No Guard','Hospitality','Illusion'].includes(s.ability))||!d.abilities.includes(s.ability))fail(name(p,i)+' has an unreviewed or unresolved ability for four-slot transitions.');if(!pairMoves10.includes(act[i].move))fail(act[i].move+' has no reviewed four-slot transition.');if(s.item==='Assault Vest'&&moveDex[act[i].move].category==='Status')fail(name(p,i)+' cannot use '+act[i].move+' with Assault Vest.');

 if(s.item!=='Mental Herb'&&!itemReviewed.has(s.item)&&!(dexItems.includes(s.item)&&(/ite(?: [XYZ])?$|ite [XY]$/i.test(s.item)||s.item===d.requiredItem)))fail(s.item+' timing is unsupported on this board.');

 max[i]=finalStats(s)[0];let chip=f.chip?.[i]??0;if(!Number.isInteger(chip)||chip<0||chip>=max[i])fail('Prior HP loss must leave at least 1 HP for '+name(p,i)+'.');hp[i]=[max[i]-chip,max[i]-chip];items[i]=[s.item||''];let st=f.attackStages?.[i]??0;if(!Number.isInteger(st)||Math.abs(st)>6)fail('Attack stage must be between −6 and +6.');stage[i]={atk:st,spa:0,def:0,spd:0,spe:f.speedStages?.[i]||0};if(s.item==='Sitrus Berry'&&2*hp[i][0]<=max[i])fail('Resolve Sitrus Berry before starting below half HP.');if(moveDex[act[i].move].category!=='Status'&&moveDex[act[i].move].targets==='single'&&!foes(i).includes(IDs.indexOf(act[i].target)))fail(name(p,i)+' needs an opposing target for '+act[i].move+'.');}

 for(let i of [0,2])if(getSpecies(p[i].name).num===getSpecies(p[i+1].name).num||getSpecies(p[i].name).requiredItem&&getSpecies(p[i+1].name).requiredItem||p[i].item&&p[i].item===p[i+1].item)fail('Each side needs two legal, distinct active sets.');

 function alive(i){if(hp[i][0]===0&&hp[i][1]>0){let v=fork(['fainted','survived'],'Damage rolls disagree on whether '+name(p,i)+' remains active. The later interaction is unresolved.');hp[i]=v==='fainted'?[0,0]:[1,hp[i][1]];}return hp[i][1]>0}

 function fields(){return {weather:weatherNow,terrain:terrainNow}}

 function sp(i){let values=items[i].map(it=>effectiveSpeedRange({...p[i],item:it},{...fields(),tailwind:wind[side(i)],unburden:!!p[i].item&&!it,speedStage:stage[i].spe,paralyzed:!!para[i]}));if(values.some(v=>!v))fail('Effective Speed is unresolved for '+name(p,i)+'.');return {min:Math.min(...values.map(v=>v.min)),max:Math.max(...values.map(v=>v.max)),reference:values[0].reference}}

 function stageChange(i,k,v,enemy){if(p[i].ability==='Contrary')v=-v;if(v<0&&enemy&&(['Clear Body','White Smoke'].includes(p[i].ability)||items[i].includes('Clear Amulet')||(k==='atk'&&p[i].ability==='Hyper Cutter')))return;if(v<0&&enemy&&getSpecies(p[i].name).types.includes('Grass')&&alive(ally(i))&&p[ally(i)].ability==='Flower Veil')return;

 let next=clamp(stage[i][k]+v);if(next===stage[i][k])return;stage[i][k]=next;if(v<0&&enemy&&p[i].ability==='Defiant')stage[i].atk=clamp(stage[i].atk+2);if(v<0&&enemy&&p[i].ability==='Competitive')stage[i].spa=clamp(stage[i].spa+2);if(v<0&&items[i].includes('White Herb')&&next<0){for(let stat in stage[i])stage[i][stat]=Math.max(0,stage[i][stat]);items[i]=[''];events.push(name(p,i)+' consumes White Herb.')}}

 function seeds(){for(let i=0;i<4;i++){let k={'Grassy Seed':['Grassy','def'],'Psychic Seed':['Psychic','spd'],'Electric Seed':['Electric','def'],'Misty Seed':['Misty','spd']}[items[i][0]];if(k&&k[0]===terrainNow&&alive(i)){items[i]=[''];stageChange(i,k[1],1,false);events.push(name(p,i)+' consumes its terrain seed.')}}}

 if(f.autoEntry){for(let [key,map] of [['weather',weather],['terrain',terrain]]){let entries=p.map((s,i)=>({i,v:(key==='weather'&&opts.omitWeatherEntry===IDs[i]||key==='terrain'&&opts.omitTerrainEntry===IDs[i])?undefined:map[s.ability]})).filter(x=>x.v);

 if(unique(entries.map(e=>e.v)).length>1){let speeds=new Map(entries.map(e=>[e.i,sp(e.i)]));if(room||p.some(v=>v.item?.endsWith(' Seed')))fail('Competing entry setters with Room or terrain seed timing need an explicitly resolved field.');if(entries.some(e=>entries.some(z=>e!==z&&e.v!==z.v&&['tie','unresolved'].includes(compareSpeedRanges(speeds.get(e.i),speeds.get(z.i))))))fail('Competing '+key+' setters have unresolved entry order.');entries.sort((a,b)=>speeds.get(b.i).reference-speeds.get(a.i).reference)}

 for(let e of entries){if(key==='weather')weatherNow=e.v;else terrainNow=e.v;events.push(name(p,e.i)+' establishes '+e.v+'.')}}

 for(let i=0;i<4;i++)if(p[i].ability==='Intimidate')for(let j of foes(i))if(!['Inner Focus','Scrappy','Oblivious','Own Tempo'].includes(p[j].ability))stageChange(j,'atk',-1,true);conditions.push('Automatic entry applies reviewed field setters and Intimidate on the supplied active forms; no pre-Mega abilities or prior switches are inferred.')}

 if(f.autoEntry)for(let i=0;i<4;i++)if(p[i].ability==='Hospitality'){let j=ally(i),v=Math.floor(max[j]/4);hp[j]=hp[j].map(x=>Math.min(max[j],x+v));events.push(name(p,i)+' heals its ally with Hospitality on entry.')}
 if(p.some(s=>s.ability==='Illusion'))conditions.push('The true identity of each declared active slot is known. Illusion disguise and mistaken target selection are outside this test.');
 seeds();

 function grounded(i){return !getSpecies(p[i].name).types.includes('Flying')&&p[i].ability!=='Levitate'}

 function priority(i){let m=act[i].move,v=(moveDex[m]?.priority||0)+(moveDex[m].category==='Status'&&p[i].ability==='Prankster'?1:0);if(m==='Grassy Glide'&&terrainNow==='Grassy'&&grounded(i))v++;if(p[i].ability==='Gale Wings'&&moveDex[m].type==='Flying'){if(hp[i][0]!==hp[i][1]&&hp[i][1]===max[i])fail('Gale Wings activation depends on a damage roll.');if(hp[i][0]===max[i])v++}return v}

 function snapshot(){raw.hp=hp.map((h,i)=>({slot:IDs[i],name:display(p[i]),min:h[0],max:h[1],maxHP:max[i],items:items[i].slice()}));raw.stages=stage.map(x=>({...x}));raw.field={paralyzed:[...para],guard:g[0],foeGuard:g[1],weather:weatherNow,terrain:terrainNow,ownWind:wind[0],foeWind:wind[1],room}}

 function sourceHeal(i){if(!items[i].includes('Sitrus Berry')||foes(i).some(k=>p[k].ability==='Unnerve'&&alive(k)))return;

 const [l,h]=hp[i],half=Math.floor(max[i]/2),gain=Math.floor(max[i]/4),range=[l,h,...[0,1,half,half+1].filter(x=>x>=l&&x<=h)],vals=[],opts=[];for(let it of items[i])for(let x of range){let used=x>0&&x<=half&&it==='Sitrus Berry';vals.push(used?x+gain:x);opts.push(used?'':it)}hp[i]=[Math.min(...vals),Math.max(...vals)];items[i]=unique(opts)}

 function take(i,v){hp[i]=hp[i].map(h=>Math.max(0,h-v));sourceHeal(i)}

 function strike(i,j,m,spread){

 const s=p[i],d=p[j],mv=moveDex[m],aj=ally(j);

 if(protect.has(j)||(wide[side(j)]&&['spread-all','spread-foes'].includes(mv.targets))){events.push(name(p,j)+' is guarded against '+m+'.');return false}

 if(side(i)!==side(j)&&priority(i)>0&&((terrainNow==='Psychic'&&grounded(j))||d.ability==='Armor Tail'||p[aj].ability==='Armor Tail'&&alive(aj))){events.push(m+' is blocked by the priority protection on '+name(p,j)+'.');return false}

 if(m==='Knock Off')fail('Knock Off item-loss sequencing is outside the pair model.');

 if(m==='Expanding Force'&&terrainNow==='Psychic'&&grounded(i))fail('Expanding Force changing targeting is unsupported in this pair branch.');

 if(p.some((z,k)=>k!==j&&k!==i&&((mv.type==='Electric'&&z.ability==='Lightning Rod')||(mv.type==='Water'&&z.ability==='Storm Drain'))&&alive(k)))fail('Ability redirection competes with the selected target.');

 if(p[aj].ability==='Unnerve'&&side(i)===side(j))fail('Partner berry suppression is unresolved for an allied hit.');

 const berryBlocked=foes(j).some(k=>p[k].ability==='Unnerve'&&alive(k));if(berryBlocked&&s.ability!=='Unnerve'&&items[j].some(it=>it.endsWith(' Berry')&&it!=='Sitrus Berry'))fail('Partner Unnerve would change the resist-berry calculation.');

 const hpSamples=(h,max)=>unique([h[0],h[1],...([max-1,Math.floor(max/2),Math.floor(max/2)+1,Math.floor(max/3),Math.floor(max/3)+1].filter(x=>x>=h[0]&&x<=h[1]))]).filter(x=>x>0);

 let after=[],poss=[],damage=[],taken=[],typ='',accuracy=null,contact=!!mv.flags?.contact;

 for(let ah of hpSamples(hp[i],max[i]))for(let dh of hpSamples(hp[j],max[j]))for(let it of items[i])for(let old of items[j]){let ff={...fields(),...(m==='Electro Shot'?{chargeReady:true}:{}),attackStage:stage[i][mv.category==='Physical'?'atk':'spa'],defenseStage:stage[j][mv.category==='Physical'||m==='Psyshock'?'def':'spd'],userDefenseStage:stage[i].def,chip:max[j]-dh,attackerChip:max[i]-ah,firstTurn:first[i]!==false,flashFire:fired.has(i),glaiveRush:rushed.has(j),spread,helpingHand:help.has(i),friendGuard:p[aj].ability==='Friend Guard'&&alive(aj),veil:g[side(j)]==='Aurora Veil',reflect:g[side(j)]==='Reflect',lightScreen:g[side(j)]==='Light Screen'};

 let z=(m==='Twin Beam'?boardStrike:calcHit)({...s,item:it},{...d,item:old},m,ff);if(!z.ok)fail(m+' into '+display(d)+' — '+z.reason);typ=z.type;accuracy=z.accuracy;

 for(let hit of unique(z.rolls)){let item=old,h=Math.max(0,dh-hit);if(hit>0&&dh===max[j]&&h===0&&(old==='Focus Sash'||d.ability==='Sturdy')){h=1;if(d.ability!=='Sturdy')item=''}let dealt=dh-h;if(hit>0&&!berryBlocked&&resistBerryActivated(item,z.type,z.effectiveness))item='';if(h>0&&hit>0&&!berryBlocked&&2*h<=max[j]&&item==='Sitrus Berry'){h=Math.min(max[j],h+Math.floor(max[j]/4));item=''}damage.push(hit);taken.push(dealt);after.push(h);poss.push(item)}}

 // If an input interval can cross half HP inside a roll, include both sides of the berry threshold.

 let mn=Math.min(...after),mx=Math.max(...after);if(items[j].includes('Sitrus Berry')&&poss.includes('Sitrus Berry')&&poss.includes('')){mn=Math.min(mn,Math.floor(max[j]/2)+1);mx=Math.max(mx,Math.floor(max[j]/2)+Math.floor(max[j]/4))}

 hp[j]=[mn,mx];items[j]=unique(poss);let dn=Math.min(...damage),dx=Math.max(...damage);events.push(name(p,i)+' uses '+m+' into '+name(p,j)+' · '+dn+'–'+dx+' damage · '+mn+'–'+mx+' HP remains.');

 raw.hits.push({actor:IDs[i],target:IDs[j],move:m,accuracy,min:dn,max:dx,removedMin:Math.min(...taken),removedMax:Math.max(...taken)});

 if(!dx){if(typ==='Electric'&&d.ability==='Lightning Rod')stageChange(j,'spa',1,false);if(d.ability==='Flash Fire'&&typ==='Fire')fired.add(j);return false}

 if(m==='Throat Chop'&&!items[j].includes('Covert Cloak'))muted.add(j);
 if(m==='Zap Cannon'&&!items[j].includes('Covert Cloak')&&!getSpecies(d.name).types.includes('Electric')&&!(terrainNow==='Misty'&&grounded(j))&&!(getSpecies(d.name).types.includes('Grass')&&p[aj].ability==='Flower Veil'&&alive(aj))){if(d.ability==='Synchronize'&&!getSpecies(s.name).types.includes('Electric'))fail('Synchronize paralysis needs a reviewed return path.');para[j]=true;conditions.push('Zap Cannon induced paralysis. Remaining actions are conditional on being able to move.')}
 if(m==='Matcha Gotcha'){let gain=taken.map(v=>Math.max(1,Math.round(v/2)));hp[i]=[Math.min(max[i],hp[i][0]+Math.min(...gain)),Math.min(max[i],hp[i][1]+Math.max(...gain))]}
 if(!dn)fail('An item or ability makes the hit conditional.');if(d.ability==='Stamina')stageChange(j,'def',1,false);if(d.ability==='Justified'&&typ==='Dark')stageChange(j,'atk',1,false);if(d.ability==='Thermal Exchange'&&typ==='Fire')stageChange(j,'atk',1,false);

 if(m==='Fake Out'&&first[i]!==false&&d.ability!=='Inner Focus'&&!items[j].includes('Covert Cloak')){flinched.add(j);events.push(name(p,j)+' flinches if it has not acted.')}

 if((m==='Electroweb'||m==='Icy Wind')&&!items[j].includes('Covert Cloak'))stageChange(j,'spe',-1,true);if(m==='Acid Spray'&&!items[j].includes('Covert Cloak'))stageChange(j,'spd',-2,true);

 if(contact&&!items[i].includes('Protective Pads')&&s.ability!=='Magic Guard'){if(d.ability==='Rough Skin')take(i,Math.max(1,Math.floor(max[i]/8)));if(items[j].includes('Rocky Helmet'))take(i,Math.max(1,Math.floor(max[i]/6)))}

 if(['Wood Hammer','Brave Bird','Flare Blitz','Wave Crash','Double-Edge'].includes(m)&&!['Magic Guard','Rock Head'].includes(s.ability)){let recoil=taken.map(v=>Math.max(1,Math.round(v/3)));hp[i]=[Math.max(0,hp[i][0]-Math.max(...recoil)),Math.max(0,hp[i][1]-Math.min(...recoil))];sourceHeal(i)}

 return true}

 snapshot();

 while(pending.length){

 for(let j of pending.filter(i=>hp[i][1]===0))events.push(name(p,j)+' fainted before using '+act[j].move+'.');pending=pending.filter(i=>hp[i][1]>0);let list=pending.filter(i=>alive(i)),speedsNow=list.map(i=>({i,s:sp(i),p:priority(i)})).sort((a,b)=>b.p-a.p||(room?a.s.reference-b.s.reference:b.s.reference-a.s.reference));if(!list.length)break;let top=speedsNow[0];let tied=[top];for(let q of speedsNow.slice(1).filter(x=>x.p===top.p)){let c=compareSpeedRanges(top.s,q.s,room);if(c==='tie')tied.push(q);else if(c!=='first')fail('Effective Speed intervals overlap at equal priority for '+name(p,top.i)+' ('+top.s.min+' to '+top.s.max+') and '+name(p,q.i)+' ('+q.s.min+' to '+q.s.max+'). Order is unresolved.')}if(tied.length>1){let chosen=fork(tied.map(q=>IDs[q.i]),'A Speed tie at equal priority can alter the sequence.');top=tied.find(q=>IDs[q.i]===chosen)}let i=top.i,m=act[i].move,si=side(i);pending=pending.filter(j=>j!==i);order.push(IDs[i]);speeds.push(top.s.min===top.s.max?top.s.min:null);if(flinched.has(i)){events.push(name(p,i)+' loses its '+m+' action to flinching.');continue}

 if(opts.omitAction===IDs[i]){events.push(name(p,i)+' takes no action in this comparison.');continue} if(muted.has(i)&&moveDex[m]?.flags?.sound){events.push(name(p,i)+' cannot use '+m+' while affected by Throat Chop.');continue} raw.performed.push(IDs[i]);

 if(setup09[m]){for(let k in setup09[m])stageChange(i,k,setup09[m][k],false);events.push(name(p,i)+' uses '+m+'.');continue}

 if(['Fake Out','First Impression'].includes(m)&&first[i]===false){events.push(name(p,i)+' cannot execute '+m+' after its first active turn. No damage or flinch is credited; no replacement move is inferred.');continue}if(['Protect','Detect'].includes(m)){protect.add(i);events.push(name(p,i)+' uses '+m+'.');continue}if(m==='Wide Guard'){wide[si]=true;events.push(name(p,i)+' uses Wide Guard.');continue}if(m==='Helping Hand'){if(p[ally(i)].ability==='Good as Gold'){events.push(name(p,ally(i))+' blocks allied Helping Hand with Good as Gold.');continue}if(alive(ally(i))&&pending.includes(ally(i))){help.add(ally(i));events.push(name(p,i)+' boosts '+name(p,ally(i))+' with Helping Hand.')}else events.push(name(p,i)+' gets no Helping Hand benefit: its ally is gone or already acted.');continue}if(['Follow Me','Rage Powder'].includes(m)){redirect[si]=i;events.push(name(p,i)+' uses '+m+'.');continue}if(m==='Tailwind'){wind[si]=true;events.push(name(p,i)+' sets Tailwind; remaining order is recalculated.');continue}if(m==='Trick Room'){room=!room;events.push(name(p,i)+' changes Trick Room.');continue}if(['Psychic Terrain','Grassy Terrain','Electric Terrain','Misty Terrain'].includes(m)){terrainNow=m.split(' ')[0];seeds();events.push(name(p,i)+' sets '+terrainNow+' terrain.');continue}if(weather[m]){weatherNow=weather[m];events.push(name(p,i)+' sets '+weatherNow+'.');continue}

 if(['Reflect','Light Screen','Aurora Veil'].includes(m)){if(m==='Aurora Veil'&&weatherNow!=='Snow'){events.push('Aurora Veil fails outside snow.');continue}if(g[si]!=='None'&&g[si]!==m)fail('Combining multiple screens is outside this turn model.');g[si]=m;events.push(name(p,i)+' sets '+m+'.');continue}

 if(m==='Electro Shot'){stageChange(i,'spa',1,false);if(weatherNow!=='Rain'){events.push(name(p,i)+' begins charging Electro Shot. It deals no damage this turn.');continue}}
 const mv=moveDex[m],spreadMove=['spread-foes','spread-all'].includes(mv.targets);

 if(m==='Expanding Force'&&terrainNow==='Psychic'&&grounded(i))fail('Expanding Force becomes a spread move in this field. This branch is unsupported.');

 let tg=spreadMove?(mv.targets==='spread-all'?[...foes(i),ally(i)]:foes(i)).filter(alive):[IDs.indexOf(act[i].target)];

 if(!spreadMove){let re=redirect[1-si];if(re!==-1&&alive(re)&&!(act[re].move==='Rage Powder'&&(getSpecies(p[i].name).types.includes('Grass')||p[i].ability==='Overcoat'||items[i].includes('Safety Goggles'))))tg=[re];

 if(!alive(tg[0])){tg=foes(i).filter(alive);if(tg.length===1)events.push(m+' retargets the remaining opposing slot.');else if(tg.length)fail('Move retarget is not determined.');}}

 let hit=false;for(let j of tg){if(tg.length>1&&j!==tg[0]&&(!alive(i)||p[j].ability==='Friend Guard'||p[tg[0]].ability==='Friend Guard'))fail('Spread partner removal changes a simultaneous damage callback.');let firstHit=strike(i,j,m,spreadMove&&tg.length>1);hit=firstHit||hit;if(m==='Twin Beam'&&firstHit&&alive(i)&&alive(j)){hit=strike(i,j,m,false)||hit}}

 if(hit){if(items[i].includes('Life Orb')&&p[i].ability!=='Magic Guard')take(i,Math.max(1,Math.floor(max[i]/10)));if(['Draco Meteor','Leaf Storm','Overheat','Make It Rain'].includes(m))stageChange(i,'spa',m==='Make It Rain'?-1:-2,false);if(['Close Combat','Headlong Rush'].includes(m)){stageChange(i,'def',-1,false);stageChange(i,'spd',-1,false)}if(m==='Glaive Rush')rushed.add(i)}

 for(let k=0;k<4;k++)if(hp[k][1]>0)sourceHeal(k);snapshot();

 }

 snapshot();raw.finished=true;let all=hp[ai][0]>0&&2*hp[di][1]<=max[di],none=hp[ai][1]===0||2*hp[di][0]>max[di];return finish(all?'pass':none?'fail':'unknown',all?'Every enclosed landed-hit outcome preserves '+name(p,ai)+' and leaves '+name(p,di)+' at half HP or less.':none?'The declared sequence cannot meet the stated pressure-and-survival goal.':'Damage rolls or conservative HP bounds cross the stated threshold.');

 }catch(err){return finish('unknown',err.message)}

}

const helperOrder=['Fake Out','Follow Me','Rage Powder','Wide Guard','Tailwind','Helping Hand','Trick Room','Aurora Veil','Protect'],cache=new Map();

const validPair=(a,b)=>{let x=getSpecies(a?.name),y=getSpecies(b?.name);return x&&y&&x.num!==y.num&&!(x.requiredItem&&y.requiredItem)&&!(a.item&&a.item===b.item)};

const knownField=f=>({weather:f.weather||'None',terrain:f.terrain||'None',spread:true});

function bestMove(a,d,f){

 let best=null;for(let move of a?.moves||[]){if(!moves.has(move)||['Fake Out','First Impression','Knock Off'].includes(move))continue;let h=calcHit(a,d,move,knownField(f));if(!h.ok)continue;let quality=h.min/Math.max(1,h.hp);if(!best||quality>best.ratio)best={move,ratio:quality}}

 return best||{move:(a?.moves||[]).find(m=>moveDex[m]&&moveDex[m].category!=='Status')||a?.moves?.[0]||'',ratio:0};

}

function selectFoes(sets,mode=''){let selected=null;for(let i=0;i<sets.length;i++)for(let j=0;j<sets.length;j++){let x=sets[i],y=sets[j];if(i===j||!validPair(x,y))continue;let h=helperOrder.find(m=>x.moves.includes(m)),active=mode==='Weather'?!!weather[x.ability]:mode==='Double target'?true:mode?x.moves.includes(mode):true;

 if(!active||!y.moves.some(m=>moves.has(m)))continue;let score=(mode?0:h?12-helperOrder.indexOf(h):0)+y.moves.filter(m=>moves.has(m)).length/8+x.moves.filter(m=>moves.has(m)).length/32;

 if(!selected||score>selected.score)selected={slots:[i,j],helper:mode&&mode!=='Weather'&&mode!=='Double target'?mode:h,score};}

 return selected;

}

function showDecl(own,opp,actions){let p=[...own,...opp];return actions.map((x,i)=>name(p,i)+' '+x.move+(moves.has(x.move)&&moveDex[x.move]?.targets==='single'?' → '+(p[IDs.indexOf(x.target)]?name(p,IDs.indexOf(x.target)):x.target):'')).join(' · ')}

function pairOne(all,other,fi,mode,opts){

 let field={weather:'None',terrain:'None',autoEntry:true,...opts.field},opp=fi.map(i=>other[i]),rank=[];

 if(!validPair(...opp))return null;

 for(let i=0;i<all.length;i++)for(let j=0;j<all.length;j++){if(i===j||!validPair(all[i],all[j])||opts.ownSlots&&!(opts.ownSlots[0]===i&&opts.ownSlots[1]===j))continue;let a=bestMove(all[i],opp[1],field),b=bestMove(all[j],opp[1],field),risk=bestMove(opp[1],all[i],field);rank.push({slots:[i,j],ratio:a.ratio+Math.min(b.ratio,.7)*.4-Math.min(2,risk.ratio)*.18+(all[j].moves.includes('Wide Guard')?.04:0),a,b})}

 rank.sort((x,y)=>y.ratio-x.ratio);if(!rank.length)return null;

 let leads=[rank[0],rank.find(r=>r.slots[0]!==rank[0].slots[0]&&r.slots.some(k=>!rank[0].slots.includes(k)))].filter(Boolean);

 const focus={actor:'A',target:'Y'};

 function experiment(choice){

 let own=choice.slots.map(i=>all[i]),baseline=[{move:bestMove(opp[0],own[0],field).move,target:'A'},{move:bestMove(opp[1],own[0],field).move,target:'A'}],helper=(mode&&opp[0].moves.includes(mode)?mode:helperOrder.find(m=>opp[0].moves.includes(m)))||baseline[0].move;

 let changed=[{move:helper,target:helper==='Helping Hand'?'Y':moves.has(helper)?(helper===baseline[0].move?'B':'A'):undefined},baseline[1]],left=[{move:choice.a.move,target:'Y'},{move:choice.b.move,target:'Y'}];

 let options=[left];for(let m of helperOrder.filter(m=>own[1].moves.includes(m)&&!['Trick Room','Aurora Veil','Protect'].includes(m)))options.push([left[0],{move:m,target:m==='Fake Out'?'Y':m==='Helping Hand'?'A':undefined}]);

 if(own[0].moves.includes('Protect'))options.push([{move:'Protect',target:undefined},left[1]]);

 const entries=options.map(actions=>{let d=[...actions,...baseline],z=[...actions,...changed],base=evaluatePairTurn(own,opp,{field,focus,actions:d}),res=evaluatePairTurn(own,opp,{field,focus,actions:z});let states=[base.status,res.status],status=states.includes('fail')?'fail':states.every(s=>s==='pass')?'pass':'unknown';let merit=({pass:5,unknown:2,fail:0}[status])+states.filter(q=>q==='pass').length;return {actions:z,baselineActions:d,baseline:base,response:res,status,merit,own,slot:choice.slots}});

 return entries.sort((u,v)=>v.merit-u.merit)[0]}

 let tested=leads.map(experiment),ordered=[...tested].sort((a,b)=>b.merit-a.merit),best=ordered[0],alt=ordered[1]||null;

 let line=[showDecl(best.own,opp,best.actions),'Both opponents aim damage at '+display(best.own[0])+' (spread moves can also reach its ally)'+': '+best.baseline.status+' · '+best.baseline.reason,'Alternative opposing actions: '+best.response.status+' · '+best.response.reason];

 if(alt)line.push('Alternative own pair '+alt.own.map(display).join(' + ')+' · '+alt.status+'. '+alt.response.reason);

 return {title:opp.map(display).join(' + '),source:opts.source||null,mode:mode||'selected pair',ownSlots:best.slot,foeSlots:[...fi],focus,field,actions:best.actions,baselineActions:best.baselineActions,baseline:best.baseline,response:best.response,fallback:alt?.response||null,fallbackBaseline:alt?.baseline||null,fallbackSlots:alt?.slot||[],fallbackActions:alt?.actions||[],status:best.status,lines:line,primary:best.own.map(display).join(' + '),alternative:alt?.own.map(display).join(' + ')||null};

}

export function scoutPair08(team,foeSets,opts={}){

 let o=Array.isArray(foeSets)?foeSets:foeSets?.slots||[],own=Array.isArray(team)?team:team?.slots||[],key=JSON.stringify([own,o,opts]);if(cache.has(key))return cache.get(key);

 let selected=opts.foeSlots?.length===2?{slots:opts.foeSlots,helper:opts.mode}:o.length===2?{slots:[0,1],helper:opts.mode}:selectFoes(o,opts.mode);

 let entry=selected&&selected.slots.every(i=>o[i])?pairOne(own,o,selected.slots,opts.mode||selected.helper,opts):null;

 let result={primary:entry?.primary||null,alternative:entry?.alternative||null,source:opts.source||null,scope:'Modeled one-turn choices on a co-roster. Leads and actions are scenarios; they were not observed in matches.',scenarios:entry?[entry]:[],lines:entry?.lines||['No legal opposing pair and own lead supplied.']};

 if(cache.size>512)cache.clear();cache.set(key,result);return result;

}

export function publishedPairPanel08(sheets=observedCompositions){

 let panel=[],pairIDs=new Set(),usedSheets=new Set();for(let mode of ['Fake Out','Follow Me','Wide Guard','Tailwind','Helping Hand','Weather','Trick Room','Rage Powder','Double target']){

 for(let [sheet,s] of sheets.entries()){if(usedSheets.has(s.source))continue;let f=selectFoes(s.sets,mode);if(!f)continue;let key=f.slots.map(i=>getSpecies(s.sets[i].name)?.num).sort().join('/');if(pairIDs.has(key))continue;

 panel.push({sheet,foeSlots:f.slots,mode,source:s.source,title:s.title,date:s.date,sets:s.sets});usedSheets.add(s.source);pairIDs.add(key);break}}

 return panel;

}

const panelDefault=publishedPairPanel08(),gradeCache=new Map(),band=v=>v>=85?'A':v>=70?'B':v>=55?'C':v>=40?'D':'E';

export function gradePairs08(team,options={}){

 let seen=new Set(),panel=(options.panel||panelDefault).filter(x=>{let k=x.foeSlots.map(i=>getSpecies(x.sets[i]?.name)?.num).sort().join('/');if(seen.has(k))return false;seen.add(k);return true}),field=options.field||{},key=JSON.stringify([team.slots,panel===panelDefault?'default':panel,field]);if(gradeCache.has(key))return gradeCache.get(key);

 let rows=panel.map(x=>{let z=scoutPair08(team,x.sets,{foeSlots:x.foeSlots,mode:x.mode,source:x.source,field}),plan=z.scenarios[0];return {mode:x.mode,title:plan?.title||x.title,sheet:x.sheet,source:x.source,date:x.date,status:plan?.status||'unknown',plan}}),n=rows.length,pass=rows.filter(r=>r.status==='pass').length,fail=rows.filter(r=>r.status==='fail').length,unknown=n-fail-pass,low=n?Math.floor(pass*100/n):null,high=n?Math.ceil((pass+unknown)*100/n):null,complete=team.slots?.length===6&&team.slots.every(p=>p?.name&&p.ability&&getSpecies(p.name)?.abilities.includes(p.ability)&&natures.includes(p.nature)&&p.moves?.length===4&&p.moves.every(m=>getSpecies(p.name).learnset.includes(m))&&(!p.item||dexItems.includes(p.item)))&&!audit(team).length,enough=complete&&n>=6&&(pass+fail)/n>=.7,letter=enough&&band(low)===band(high)?band(low):null;

 const result={rows,pass,fail,unknown,total:n,low,high,eligible:enough,grade:letter,scope:'Opposing-pair plan stress test',method:'One check per distinct co-rostered opposing species pair. A tested own declaration must preserve its primary attacker and drive the opposing focal slot to half HP or below under both explicitly shown enemy declarations. One successful lead suffices. Failure refers only to sampled leads and moves; unmodeled sequencing is unknown. No check or score is added to the single-opponent overall grade. Bounds allow every unresolved pair to fail or pass. At least six pairs, six completed sets and 70% resolved are required; a letter also requires both bounds in one band.'};

 if(gradeCache.size>12)gradeCache.clear();gradeCache.set(key,result);return result

}

