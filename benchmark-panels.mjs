import {threats,moveDex} from './profiles.mjs';
import {eventUsage07} from './data/md-generated07.mjs';
import {eventUsage} from './data/md-usage05.mjs';
import {getSpecies} from './dex.mjs';
import {calcEnvelope,exactSpeed as effectiveSpeed} from './general.mjs';
/** Panels are stress tests chosen by strategy. Roster appearance is not a usage figure. */
const specs=[
 ['balanced','Mixed doubles','Priority, spread attacks, two speed modes, redirection and weather.', 'Gholdengo Heatran Garchomp Rillaboom Regidrago Primarina Incineroar Gardevoir-Mega Kingambit Whimsicott Farigiraf Pelipper Archaludon Sneasler Regieleki Baxcalibur-Mega'],
 ['pressure','Fast offense','Scarf, fast attackers, opposing Tailwind and priority.', 'Garchomp Regieleki Dragapult Sneasler Gengar-Mega Pidgeot-Mega Lycanroc-Dusk Garchomp-Mega-Z Terrakion Whimsicott Regidrago Raichu-Mega-X'],
 ['balance','Bulky balance and pivots','Bulky attackers, support, items and repeated positioning.', 'Gholdengo Heatran Incineroar Rillaboom Primarina Kingambit Milotic Sinistcha Kommo-o Clefable Gardevoir-Mega Farigiraf'],
 ['reverse','Trick Room and setup','Slower attackers and setup threats. The Trick Room scenario assumes it was already established.', 'Farigiraf Gardevoir-Mega Camerupt-Mega Crabominable-Mega Chandelure-Mega Kingambit Dondozo Kommo-o Indeedee-F Hatterene'],
 ['field','Weather and terrain','Rain, sun, snow, sand and terrain scenarios with a named provider.', 'Pelipper Archaludon Basculegion Charizard-Mega-Y Venusaur Froslass-Mega Ninetales-Alola Baxcalibur-Mega Tyranitar-Mega Excadrill Indeedee-F Gardevoir-Mega Rillaboom'],
 ['support','Screens, redirection and disruption','Opponent screens, Helping Hand, Fake Out, redirection, disruption and setup users. Only stated numerical support effects affect calculations.', 'Ninetales-Alola Baxcalibur-Mega Whimsicott Primarina Indeedee-F Farigiraf Maushold Clefable Incineroar Sneasler Kingambit Annihilape'],
 ['all','All library builds','Every stored opposing build. Each species group has equal influence regardless of its number of sheets or hypotheses.', '']
];
// Each source supplies observed joint builds. Hidden SPs remain modeled and all calculations isolate one active form.
const sourcePanels=new Map();
for(let event of [...eventUsage,...eventUsage07]){
 const id='source-'+event.source.split('/')[4],forms=new Map();
 for(let t of threats){let seen=new Set(),rows=[];for(let [ix,b]of t.builds.entries()){
  const links=b.sources.filter(r=>r.event===event.event);if(!links.length)continue;
  let key=JSON.stringify([b.reportedAbility,b.set.item,b.set.nature,[...b.set.moves].sort()]);if(seen.has(key))continue;seen.add(key);rows.push({ix,links});
 }if(rows.length)forms.set(t.name,rows)}
 sourcePanels.set(id,{forms,event});specs.push([id,'Published sets · '+event.event,'Unique observed set types in the admitted top-cut sample. SPs modeled; neutral field; each opposing stone is active in its own case. No usage weighting.',[...forms.keys()].join(' ')]);
}
const byName=new Map(threats.map(t=>[t.name,t]));
const variants={primary:'Recorded build and modeled SP',bulk:'Modeled HP over Speed',speed:'Modeled Speed over HP',alternate:'Alternative catalog build'};
const weights={balanced:{label:'Balanced priorities',offense:3,defense:3,order:2,breadth:2},pressure:{label:'Offensive pressure',offense:5,defense:1,order:3,breadth:1},resilience:{label:'Resilience and backup answers',offense:2,defense:4,order:1,breadth:3}};
const declared={
 field:{Archaludon:['rain','Pelipper'],Basculegion:['rain','Pelipper'],Pelipper:['rain','Pelipper'],'Charizard-Mega-Y':['sun','Charizard-Mega-Y'],Venusaur:['sun','Charizard-Mega-Y'],'Ninetales-Alola':['snow','Ninetales-Alola'],'Froslass-Mega':['snow','Froslass-Mega'],'Baxcalibur-Mega':['snow','Ninetales-Alola'],'Tyranitar-Mega':['sand','Tyranitar-Mega'],Excadrill:['sand','Tyranitar-Mega'],'Gardevoir-Mega':['psychic','Indeedee-F'],'Indeedee-F':['psychic','Indeedee-F'],Rillaboom:['grass','Rillaboom']},
 pressure:{Regidrago:['tailwind','Whimsicott'],Sneasler:['tailwind','Whimsicott'],Terrakion:['tailwind','Whimsicott']},
 reverse:{'Crabominable-Mega':['room','Farigiraf'],'Camerupt-Mega':['room','Farigiraf'],Kingambit:['room','Farigiraf'],'Chandelure-Mega':['room','Farigiraf']},
 support:{'Baxcalibur-Mega':['veil','Ninetales-Alola'],Kingambit:['help','Farigiraf'],Primarina:['help','Farigiraf'],Annihilape:['help','Farigiraf']}
};
const effects={rain:['Rain',{weather:'Rain'}],sun:['Sun',{weather:'Sun'}],sand:['Sand',{weather:'Sand'}],snow:['Snow',{weather:'Snow'}],grass:['Grassy Terrain',{terrain:'Grassy'}],psychic:['Psychic Terrain',{terrain:'Psychic'}],tailwind:['Tailwind on opposing side',{}],room:['Trick Room already active',{}],help:['Helping Hand on opposing attacker',{}],veil:['Aurora Veil on opposing defender',{}]};
const caseCache=new Map();
function metaFor(id){let spec=specs.find(s=>s[0]===id);if(!spec)throw Error('Unknown benchmark panel '+id);return spec}
export const panelSettings=()=>({variants:{...variants},weights:structuredClone(weights)});
export function panelCatalog(){return specs.map(([id,label,description,s])=>({id,label,description,threats:id==='all'?threats.map(t=>t.name):s.split(' ').filter(n=>byName.has(n)),variants:Object.keys(variants)}))}
const distinct=(a,b)=>a.item!==b.item||a.ability!==b.ability||a.nature!==b.nature||a.moves.join('/')!==b.moves.join('/');
function buildCases(id,variant){
 let [,label,,names]=metaFor(id);if(!Object.hasOwn(variants,variant))throw Error('Unknown investment comparison');
 let list=id==='all'?threats:names.split(' ').map(n=>byName.get(n)).filter(Boolean),cases=[];
 for(let t of list){let src=sourcePanels.get(id),recorded=src?.forms.get(t.name),inds=recorded?recorded.map(row=>row.ix):id==='all'?t.builds.map((_,i)=>i):[0];let alt=t.builds.findIndex(b=>distinct(b.set,t.builds[0].set));if(!src&&id!=='all'&&alt>0)inds.push(alt);
  for(let ix of inds){let j=variant==='alternate'?(recorded?recorded[(inds.indexOf(ix)+1)%inds.length].ix:(ix+1)%t.builds.length):ix,b=t.builds[j],p=structuredClone(b.set),desc='';
   if(variant==='bulk'||variant==='speed'){let to=variant==='bulk'?0:5,from=to===0?5:0,shift=Math.min(32-p.sp[to],p.sp[from]);p.sp[to]+=shift;p.sp[from]-=shift;desc=shift?'Modeled transfer of '+shift+' SP from '+(from?'Speed to HP':'HP to Speed')+'.':'No transfer available; same spread.'}
   let de=declared[id]?.[t.name],support=de?.[0]||'',supplier=de?.[1]||'',field=de?effects[support][1]:{},note=de?effects[support][0]+' · '+supplier:'Neutral field';
   let refs=recorded?.find(r=>r.ix===j)?.links;cases.push({id:id+'/'+t.name+'/'+ix+'/'+variant,name:t.name,baseIndex:ix,buildIndex:j,buildLabel:b.label,field,support,supplier,scenario:note,set:p,spreadNote:desc||b.confidence,classification:b.classification,sourceLabel:refs?.[0].event||b.sourceLabel||'',source:refs?.[0].url||b.source,date:refs?.[0].date||b.date||b.asOf||'',sampleSize:refs?.length||b.sampleSize||null,confidence:b.confidence,panel:label,variant});
  }
 }return cases;
}
export function panelCases(id='balanced',variant='primary'){let k=id+'/'+variant;if(!caseCache.has(k))caseCache.set(k,buildCases(id,variant));return caseCache.get(k)}
const active=p=>{let d=getSpecies(p.name);let base=d?.requiredItem?getSpecies(d.showdownName.replace(/-Mega.*$/,'')):null;return d?.requiredItem===p.item&&d?.abilities?.length===1&&base?.abilities.includes(p.ability)?{...p,ability:d.abilities[0]}:p};
const keyOf=p=>JSON.stringify([p.name,p.item,p.ability,p.nature,p.sp,p.moves,p.extra]);
const pairCache=new Map();
const hitting=p=>p.moves.filter(m=>['Physical','Special'].includes(moveDex[m]?.category));
function pair(p,c,setKey,caseKey){
 let key=setKey+'|'+caseKey;if(pairCache.has(key))return pairCache.get(key);let mine=active(p),foe=active(c.set),om=hitting(mine),im=hitting(foe),df={...c.field,spread:true},of={...df};if(c.support==='help')df.helpingHand=true;if(c.support==='veil')of.veil=true;
 let out=om.map(move=>({move,r:calcEnvelope(mine,foe,move,of,'outgoing')})).filter(m=>m.r.ok),inc=im.map(move=>({move,r:calcEnvelope(foe,mine,move,df,'incoming')})).filter(m=>m.r.ok),a=effectiveSpeed(mine,c.field),b=effectiveSpeed(foe,{...c.field,tailwind:c.support==='tailwind'});
 let first=Number.isFinite(a)&&Number.isFinite(b)&&(c.support==='room'?a<b:a>b),ko=out.find(z=>z.r.ko===100&&(z.r.accuracy??100)>=100),half=out.some(z=>z.r.min*2>=z.r.hp),live=im.length>0&&inc.length===im.length&&inc.every(z=>z.r.survival===100),danger=inc.some(z=>z.r.ko>0),liveMost=inc.length>0&&inc.every(z=>z.r.max*2<z.r.hp);
 let speedRoute=!!ko&&first&&im.length>0&&inc.length===im.length&&inc.every(z=>z.r.priority===0)&&ko.r.priority===0;
 let outBest=ko||out.sort((x,y)=>y.r.min-x.r.min)[0],inBest=inc.sort((x,y)=>y.r.max-x.r.max)[0];
 let short=z=>z?{move:z.move,min:z.r.min,max:z.r.max,hp:z.r.hp,ko:z.r.ko}:null;
 let result={name:p.name,ko:!!ko,half,live,danger,speedRoute,liveMost,covered:out.length+inc.length,possible:om.length+im.length,out:short(outBest),incoming:short(inBest),speed:[a,b]};if(pairCache.size>100000)pairCache.clear();pairCache.set(key,result);return result;
}
export function assessBenchmarkRoster(team,cases,weight='balanced'){
 let w=weights[weight];if(!w)throw Error('Unknown weight profile');let members=team.slots.filter(p=>p?.name).map(p=>[p,keyOf(p)]),groups=new Map(),rows=[],covered=0,possible=0;
 for(let c of cases){let caseKey=c.id+keyOf(c.set)+JSON.stringify([c.field,c.support]);let r=members.map(([s,k])=>pair(s,c,k,caseKey)),n=f=>r.filter(f).length,k=n(x=>x.ko),h=n(x=>x.half),d=n(x=>x.live),f=n(x=>x.speedRoute),e=n(x=>x.danger),obs=r.reduce((s,m)=>s+m.covered,0),tot=r.reduce((s,m)=>s+m.possible,0);
 let components={offense:(Math.min(2,k)*2+Math.min(2,h))/6,defense:(Math.min(3,d)/3+Math.max(0,1-Math.min(4,e)/4)*Math.min(1,r.filter(x=>x.incoming&&x.covered===x.possible).length/Math.max(1,members.length)))/2,order:Math.min(2,f)/2,breadth:(Number(k>=2)+Number(d>=2)+Number(h>=3))/3};if(!d&&obs<tot)components.defense=0;
 let score=Object.keys(components).reduce((v,k)=>v+w[k]*components[k],0)/10*100,valid=r.some(x=>x.out&&x.incoming);if(!valid)score=0;
 let best=[...r].filter(m=>m.out).sort((a,b)=>Number(b.ko)-Number(a.ko)||b.out.min/b.out.hp-a.out.min/a.out.hp)[0],worst=[...r].filter(m=>m.incoming).sort((a,b)=>b.incoming.ko-a.incoming.ko||b.incoming.max/b.incoming.hp-a.incoming.max/a.incoming.hp)[0];
 let row={id:c.id,name:c.name,build:c.buildLabel,item:c.set.item,spread:c.set.sp.join('/'),scenario:c.scenario,k,h,d,f,e,covered:obs,possible:tot,valid,score,components,answer:best?{name:best.name,...best.out}:null,threat:worst?{name:worst.name,...worst.incoming}:null};rows.push(row);covered+=obs;possible+=tot;if(!groups.has(c.name))groups.set(c.name,[]);groups.get(c.name).push(score)
 }
 let av=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,score=av([...groups.values()].map(av));
 return {score,rows,covered,possible,groups:groups.size,count:cases.length,koBuilds:rows.filter(r=>r.k).length,backupBuilds:rows.filter(r=>r.k>=2).length,exposedBuilds:rows.filter(r=>r.e>=2&&!r.f).length,unresolved:rows.filter(r=>!r.valid).length};
}
export function weightedPanelScore(report,profile){let w=weights[profile],groups=new Map();for(let r of report.rows){if(!groups.has(r.name))groups.set(r.name,[]);groups.get(r.name).push(r.valid?Object.entries(r.components).reduce((t,[k,v])=>t+w[k]*v,0)*10:0)}return [...groups.values()].reduce((s,a)=>s+a.reduce((v,t)=>v+t,0)/a.length,0)/(groups.size||1)}

