import {getSpecies,species,items,abilities,moves,natures,tidy} from './dex.mjs';
import {threats} from './profiles.mjs';
import {assessBenchmarkRoster} from './benchmark-panels.mjs';
const key=p=>JSON.stringify([p.name,p.item,p.ability,p.nature,p.moves,p.sp]);
const megaByStone=new Map(species.filter(d=>d.requiredItem).map(d=>[d.requiredItem,d])),observed=new Map();
for(let t of threats)for(let b of t.builds)if(getSpecies(b.set.name)?.requiredItem&&b.entryName)observed.set(key(b.set),b);
export function megaInfo(p){let d=getSpecies(p?.name),m=megaByStone.get(p?.item);if(!d||!m||d.num!==m.num)return null;let b=observed.get(key(p)),bd=!d.requiredItem?d:getSpecies(b?.entryName||m.showdownName.replace(/-Mega.*$/,''));
 if(!bd||bd.requiredItem||bd.num!==m.num)bd=null;
 let ability=(bd&&!d.requiredItem&&bd.abilities.includes(p.ability))?p.ability:(bd&&b?.entryAbility&&bd.abilities.includes(b.entryAbility))?b.entryAbility:(bd&&b?.reportedAbility&&bd.abilities.includes(b.reportedAbility))?b.reportedAbility:(bd?.abilities?.length===1?bd.abilities[0]:null);
 // Imported active-form sets may give a base-only ability as an explicit entry field.
 if(!ability&&bd?.abilities.includes(p.ability)&&!m.abilities.includes(p.ability))ability=p.ability;
 return {mega:m.showdownName,base:bd?.showdownName||null,baseAbility:ability,active:{...p,name:m.showdownName,ability:m.abilities[0]},inactive:ability&&bd&&p.moves.every(x=>bd.learnset.includes(x))?{...p,name:bd.showdownName,ability}:null};
}
export const megaPolicies={auto:'Match the protected core',single:'One Mega stone in the six',allow:'Allow two alternative Mega plans',pair:'Require two alternative Mega plans'};
export function modeRosters(team){let infos=team.slots.map(megaInfo),ids=infos.flatMap((x,i)=>x?[i]:[]);if(!ids.length)return [{label:'No Mega activation',slot:-1,unavailable:[],note:'',team}];
 return ids.map(active=>{let unavailable=[],slots=team.slots.map((p,i)=>{let detail=infos[i];if(!detail)return p;if(active===i)return detail.active;if(detail.inactive)return detail.inactive;unavailable.push(p.name);return {...p,name:''}});return {label:infos[active].mega,slot:active,unavailable,team:{...team,slots},note:infos.flatMap((v,i)=>i!==active&&v?[v.inactive?v.base+' remains in base form with '+v.baseAbility:v.mega+' omitted because its pre-Mega set or ability is unverified']:[]).join(' · ')}})}
export function assessModes(team,cases,w='balanced',allowed=null){let modes=modeRosters(team).filter(m=>!allowed||allowed.includes(m.label));
 if(modes.length===1){let r=assessBenchmarkRoster(modes[0].team,cases,w);return {...r,modes:[{name:modes[0].label,slot:modes[0].slot,score:r.score,koBuilds:r.koBuilds,count:r.count,unavailable:modes[0].unavailable,note:modes[0].note||''}],modeLabel:modes[0].label}}
 let runs=modes.map(m=>({m,r:assessBenchmarkRoster(m.team,cases,w)})).sort((a,b)=>b.r.score-a.r.score||a.m.slot-b.m.slot);return {...runs[0].r,modes:runs.map(({m,r})=>({name:m.label,slot:m.slot,score:r.score,koBuilds:r.koBuilds,count:r.count,unavailable:m.unavailable,note:m.note||''})),modeLabel:runs[0].m.label}
}
const canonical={item:new Map(items.map(x=>[tidy(x),x])),ability:new Map(abilities.map(x=>[tidy(x),x])),move:new Map(moves.map(x=>[tidy(x),x])),nature:new Map(natures.map(x=>[tidy(x),x]))};
export function parseExclusions(list=[]){let tokens=[],invalid=[];for(let raw of list){let idx=String(raw).indexOf(':'),scope=idx>=0?String(raw).slice(0,idx).trim().toLowerCase():'',name=idx>=0?String(raw).slice(idx+1).trim():String(raw).trim();if(!name){if(scope)invalid.push(raw);continue}
 let d=getSpecies(name);if(d&&['','species','family','form'].includes(scope)){let kind=scope==='form'||!scope&&(d.requiredItem||d.showdownName.includes('-'))?'form':'family';tokens.push({kind,id:d.id,num:d.num,label:kind==='family'?d.name+' (all forms)':d.name+' (only this form)'});continue}
 let type=scope||Object.keys(canonical).find(k=>canonical[k].has(tidy(name)));if(type&&canonical[type]?.has(tidy(name))){let v=canonical[type].get(tidy(name));tokens.push({kind:type,id:v,num:-1,label:type+' · '+v});continue}invalid.push(raw)}
 return {tokens,invalid}
}
export function excluded(p,tokens){let d=getSpecies(p.name),forms=[d,megaInfo(p)?.active&&getSpecies(megaInfo(p).active.name)].filter(Boolean);return tokens.some(t=>t.kind==='family'?d?.num===t.num:t.kind==='form'?forms.some(f=>f.id===t.id):t.kind==='move'?p.moves.includes(t.id):p[t.kind]===t.id)}
const seedTerrain={'Grassy Seed':'grass','Psychic Seed':'psychic','Electric Seed':'electric','Misty Seed':'misty'},surges={'Grassy Surge':'grass','Psychic Surge':'psychic','Electric Surge':'electric','Misty Surge':'misty'};
export function fieldPlan(rows){let ss=rows.map(x=>x.p||x),terrain=new Set(),problems=[],dependencies=[];let setter=['Grassy Terrain','Psychic Terrain','Electric Terrain','Misty Terrain'];for(let p of ss){if(surges[p.ability])terrain.add(surges[p.ability]);for(let m of p.moves){let i=setter.indexOf(m);if(i>=0)terrain.add(['grass','psychic','electric','misty'][i])}}
 let cost=0;if(terrain.size>1){cost+=5*(terrain.size-1);problems.push('These sets establish competing terrains ('+[...terrain].join(', ')+'). They need separate openings or a timed terrain change.')}
 for(let p of ss){let seed=seedTerrain[p.item];if(seed&&!terrain.has(seed)){cost+=7;problems.push(p.name+' cannot trigger its '+p.item+' using the listed team terrain sources.'+(p.ability==='Unburden'?' Its Unburden Speed boost is unproven.':''))}
 if(terrain.has('psychic')&&p.moves.some(m=>['Fake Out','Sucker Punch','Ice Shard','Bullet Punch','Grassy Glide','Aqua Jet','Extreme Speed'].includes(m))){cost+=.8;dependencies.push(p.name+' has priority that can fail into a grounded opponent while Psychic Terrain is active.')}
 if(terrain.has('grass')&&p.moves.includes('Earthquake')){cost+=2;dependencies.push(p.name+' loses Earthquake damage into grounded targets on Grassy Terrain.')}
 }return {cost,problems,dependencies}
}
export function buildDifference(a,b){let parts=[];for(let k of ['name','item','ability','nature'])if(a[k]!==b[k])parts.push(k+' '+(a[k]||'none')+' → '+(b[k]||'none'));let removed=a.moves.filter(m=>!b.moves.includes(m)),added=b.moves.filter(m=>!a.moves.includes(m));if(added.length||removed.length)parts.push('moves '+removed.join(' / ')+' → '+added.join(' / '));if(a.sp.join()!==b.sp.join())parts.push('SP '+a.sp.join('/')+' → '+b.sp.join('/'));return parts}
export const constructed07=[
 ['Scizor','Metal Coat','Technician','Adamant','Bullet Punch|U-turn|Swords Dance|Protect',[24,32,0,0,10,0]],
 ['Scizor','Sitrus Berry','Technician','Adamant','Bullet Punch|U-turn|Tailwind|Protect',[30,24,4,0,8,0]],
 ['Dragalge','Life Orb','Adaptability','Quiet','Draco Meteor|Sludge Bomb|Hydro Pump|Protect',[32,0,2,32,0,0]],
 ['Armarouge','Life Orb','Flash Fire','Quiet','Expanding Force|Armor Cannon|Trick Room|Protect',[32,0,2,32,0,0]],
 ['Armarouge','Safety Goggles','Flash Fire','Modest','Expanding Force|Armor Cannon|Wide Guard|Protect',[28,0,6,32,0,0]],
 ['Torkoal','Charcoal','Drought','Quiet','Eruption|Heat Wave|Earth Power|Protect',[32,0,0,32,2,0]],
 ['Politoed','Sitrus Berry','Drizzle','Calm','Weather Ball|Icy Wind|Helping Hand|Protect',[32,0,16,0,18,0]],
 ['Gyarados','Lum Berry','Intimidate','Adamant','Waterfall|Taunt|Dragon Dance|Protect',[12,32,0,0,0,22]],
 ['Mamoswine','Focus Sash','Oblivious','Adamant','Ice Shard|High Horsepower|Icicle Crash|Protect',[2,32,0,0,0,32]],
 ['Dragonite','Lum Berry','Inner Focus','Adamant','Extreme Speed|Stomping Tantrum|Dragon Claw|Protect',[28,32,0,0,0,6]],
 ['Scrafty','Assault Vest','Intimidate','Adamant','Fake Out|Knock Off|Drain Punch|Ice Punch',[32,22,4,0,8,0]],
 ['Klefki','Light Clay','Prankster','Bold','Reflect|Light Screen|Thunder Wave|Dazzling Gleam',[32,0,24,0,10,0]],
 ['Corviknight','Leftovers','Mirror Armor','Careful','Tailwind|Brave Bird|Body Press|Roost',[32,0,16,0,18,0]],
 ['Weavile','Focus Sash','Pressure','Jolly','Fake Out|Knock Off|Ice Spinner|Protect',[2,32,0,0,0,32]],
 ['Aerodactyl','Focus Sash','Pressure','Jolly','Tailwind|Rock Slide|Wide Guard|Protect',[2,32,0,0,0,32]],
 ['Alcremie','Sitrus Berry','Sweet Veil','Bold','Decorate|Dazzling Gleam|Helping Hand|Protect',[32,0,26,0,8,0]]
];
