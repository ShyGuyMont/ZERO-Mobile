import {boardStrike, effectiveSpeedRange,compareSpeedRanges, resistBerryActivated, resistBerryItems} from './general.mjs';
import {getSpecies} from './dex.mjs';
import {moveDex} from './profiles.mjs';

// Damage-only experiment with the board already resolved. The two foes are both present.
const leads=new Set('Make It Rain|Glaive Rush|Shadow Ball|Thunderbolt|Dragon Claw|Moonblast|Heat Wave|Ice Beam|Ice Shard|Flash Cannon|Blizzard|Earth Power|Dazzling Gleam|Energy Ball|Dragon Pulse|Psychic|Psyshock|Flamethrower|Rock Slide|Play Rough|Iron Head|Power Gem|Dark Pulse|Draco Meteor|Leaf Storm|Overheat|Hydro Pump|Air Slash|Waterfall|Scald|Aura Sphere|Extreme Speed|Grassy Glide|Electroweb|Icy Wind'.split('|'));
leads.add('Dual Wingbeat');leads.add('Acid Spray');
const abilities=new Set('Scrappy|Good as Gold|Thermal Exchange|Ice Body|Snow Warning|Grassy Surge|Transistor|Flash Fire|Blaze|Torrent|Liquid Voice|Multiscale|Sturdy|Intimidate|Clear Body|Drought|Drizzle|Sand Stream|Levitate|Overgrow|Inner Focus|Rough Skin|Magic Guard|Thick Fat|Battle Armor|Shell Armor|Chlorophyll|Slush Rush|Sand Rush|Swift Swim|Huge Power|Pure Power|Pixilate|Aerilate|Refrigerate|Technician|Sand Veil|Snow Cloak|Flame Body|Static|Defiant|Competitive'.split('|'));
function step(d,h,x,blockedBerry){let hp=Math.max(0,h.hp-x),item=d.item;if(x>0&&!blockedBerry&&resistBerryActivated(item,h.type,h.effectiveness))item='';if(h.hp===h.maxHP&&x>=h.hp&&(item==='Focus Sash'||d.ability==='Sturdy')){hp=1;if(item==='Focus Sash')item=''}if(hp&&x>0&&hp*2<=h.maxHP&&item==='Sitrus Berry'&&!blockedBerry){hp=Math.min(h.maxHP,hp+Math.floor(h.maxHP/4));item=''}return {hp,item}}
export function boardHit(first,second,target,m1,m2,settings={}){
const fail=reason=>({ok:false,reason});
if(![first,second,target].every(p=>p&&getSpecies(p.name)))return fail('Choose three recognized sets.');
if(getSpecies(first.name).num===getSpecies(second.name).num)return fail('The two attackers must be different species.');
if(getSpecies(first.name).requiredItem&&getSpecies(second.name).requiredItem)return fail('Both attackers cannot be Mega-Evolved together.');
if(first.item&&first.item!=='None'&&first.item===second.item)return fail('The two attackers cannot hold the same item.');
if(!leads.has(m1)||!leads.has(m2))return fail('A move is outside the reviewed two-attack list. Choose another move or use Damage Lab for a single hit.');
if(![first,second,target].every(s=>abilities.has(s.ability)))return fail('An ability has no reviewed two-attack interaction yet.');
if(![...resistBerryItems,'','None','Sitrus Berry','Focus Sash','Assault Vest','Leftovers','Light Clay','Life Orb','Choice Specs','Choice Band','Choice Scarf','Magnet',getSpecies(target.name).requiredItem].includes(target.item))return fail('The defender’s held item may change between attacks and is not covered yet.');
if(settings.guard&&!['None','Protect','Wide Guard','Follow Me'].includes(settings.guard))return fail('Unsupported board protection state.');
if(first.item==='Eject Pack' || [first,second].some(p=>['Red Card','Eject Button'].includes(p.item)))return fail('Switch-trigger items are outside the board model.');
const fields={weather:settings.weather??'None',terrain:settings.terrain??'None',veil:settings.veil??false,reflect:settings.reflect??false,lightScreen:settings.lightScreen??false,spread:settings.spread??true};
const pair=[[first,m1],[second,m2]], chip=settings.chip??0;
const fs=(i)=>({...fields,attackStage:Number(settings['stage'+i]||0),defenseStage:Number(settings.defStage||0),friendGuard:!!settings.friendGuard,burned:!!settings['burn'+i],helpingHand:!!settings['help'+i]});
if(settings.help0&&settings.help1)return fail('Only one attacker can receive Helping Hand. On this two-attacker board their partner is also attacking.');
if(settings.help0||settings.help1)return fail('Both partners are attacking and neither can use Helping Hand this turn.');
if(settings.guard==='Protect'&&(target.item==='Assault Vest'||!target.moves.includes('Protect')))return fail('Equip Protect on the target first.');
if((m1==='Dual Wingbeat'||m2==='Dual Wingbeat')&&['Rough Skin','Flame Body','Static'].includes(target.ability))return fail('Contact-trigger effects between strikes are unsupported.');
let probes=pair.map(([a,m],i)=>boardStrike(a,target,m,{...fs(i),chip}));
if(probes.some(r=>!r.ok))return fail(probes.find(r=>!r.ok).reason);
const speedRanges=pair.map(([a],i)=>effectiveSpeedRange(a,{...fields,tailwind:!!settings.wind,paralyzed:settings['paralyzed'+i]??false,speedStage:settings['speedStage'+i]??0}));
const speeds=speedRanges.map(z=>z&&!z.uncertain?z.reference:null),order=[0,1];
if(settings.order==='speed'){
 const pr=probes[0].priority-probes[1].priority,cmp=pr>0?'first':pr<0?'second':compareSpeedRanges(speedRanges[0],speedRanges[1],!!settings.room);
 if(cmp==='unresolved')return fail('Equal-priority Speed order is unresolved. '+speedRanges.filter(Boolean).map(z=>z.min+'–'+z.max).join(' vs ')+'. Choose the order manually.');
 if(cmp==='tie')return fail('Speed tie at equal priority. Test both manual orders.');if(cmp==='second')order.reverse()}
const a=probes[0];if(target.item==='Sitrus Berry'&&2*a.hp<=a.maxHP)return fail('Resolve Sitrus Berry before starting at half HP or less.');
let drop=false;let states=[{hp:a.hp,item:target.item,weight:1}],mid,firstAlive,firstPaths;
for(let turn=0;turn<2;turn++){let i=order[turn],[actor,m]=pair[i],spread=['spread-all','spread-foes'].includes(moveDex[m].targets);
let blocked=settings['_miss'+i]||settings.guard==='Protect'||(settings.guard==='Wide Guard'&&spread)||(settings.guard==='Follow Me'&&!spread);
if(settings.guard==='Follow Me'&&turn===1&&!spread)return fail('The redirector must still be active for this attack. Its HP is not modeled. Use a different protection scenario.');
for(let hit=0;hit<(m==='Dual Wingbeat'?2:1);hit++){let next=new Map();function emit(hp,item,w){let k=hp+'|'+item;if(!next.has(k))next.set(k,{hp,item,weight:0});next.get(k).weight+=w}
for(let st of states){if(!st.hp||blocked){emit(st.hp,st.item,st.weight*16);continue}
let d={...target,item:st.item},r=boardStrike(actor,d,m,{...fs(i),defenseStage:Math.max(-6,fs(i).defenseStage-(drop&&moveDex[m].category==='Special'&&m!=='Psyshock'?2:0)),chip:a.maxHP-st.hp});if(!r.ok)return fail(r.reason);for(let damage of r.rolls){let q=step(d,r,damage,false);emit(q.hp,q.item,st.weight)}}
states=[...next.values()]}
if(m==='Acid Spray'&&!blocked&&probes[i].max>0&&target.ability!=='Clear Body')drop=true;
if(turn===0){mid=[Math.min(...states.map(s=>s.hp)),Math.max(...states.map(s=>s.hp))];firstAlive=states.filter(s=>s.hp).reduce((a,s)=>a+s.weight,0);firstPaths=states.reduce((a,s)=>a+s.weight,0)}}
let paths=states.reduce((a,s)=>a+s.weight,0),alive=states.filter(s=>s.hp).reduce((a,s)=>a+s.weight,0);
let withAccuracy=null;if(settings.accuracy&&!settings._inner){let odds=probes.map(r=>(r.accuracy??100)/100),sum=0;for(let z of [0,1,2,3]){let weight=(z&1?1-odds[0]:odds[0])*(z&2?1-odds[1]:odds[1]);if(!weight)continue;let v=z===0?alive/paths*100:boardHit(first,second,target,m1,m2,{...settings,_inner:true,_miss0:!!(z&1),_miss1:!!(z&2)}).survival;if(!Number.isFinite(v))return fail('Accuracy branching is unavailable for this board.');sum+=weight*v}withAccuracy=sum}
return {ok:true,withAccuracy,paths,alive,firstAlive,firstPaths,mid,end:[Math.min(...states.map(s=>s.hp)),Math.max(...states.map(s=>s.hp))],hp:a.hp,maxHP:a.maxHP,survival:alive/paths*100,order,speeds,speedRanges,actionCondition:settings.paralyzed0||settings.paralyzed1?'Both attacks are conditional on the actors moving through paralysis.':'Both selected attacks execute.'};}
export const boardMoves=[...leads];
