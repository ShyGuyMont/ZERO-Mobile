import {sketch11} from './data/sketch11.mjs';
import {getSpecies,species,items,abilities,moves,natures} from './dex.mjs';
import {moveDex} from './profiles.mjs';
import {empty,points} from './team.mjs';
import {eventUsage07} from './data/md-generated07.mjs';
import {curatedMeta10} from './data/meta10-data.mjs';
const fail=m=>{throw Error('Competitive data: '+m)},ck=(v,m)=>{if(!v)fail(m)},obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const str=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\x00-\x1F]/.test(v),day=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().startsWith(d);
const safeUrl=s=>{try{let u=new URL(s);return str(s,500)&&u.protocol==='https:'&&u.hostname&&!u.username&&!u.password}catch{return false}};
const exact=(o,ks,where)=>{ck(obj(o)&&Object.keys(o).every(k=>ks.includes(k)),where+' has an unknown field or mixed observation scope')};
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b,pc=n=>Number.isFinite(n)&&n>=0&&n<=100;
const uniq=a=>new Set(a).size===a.length;
const aliases={'Basculegion ♀':'Basculegion-F','Basculegion ♂':'Basculegion','Indeedee ♀':'Indeedee-F','Indeedee ♂':'Indeedee','Eternal Flower Floette':'Floette-Eternal','Tatsugiri Droopy Form':'Tatsugiri-Droopy','Tatsugiri Stretchy Form':'Tatsugiri-Stretchy'};
const spec=n=>getSpecies(aliases[n]||n);
const activeFor=(d,item)=>species.find(q=>q.num===d.num&&q.requiredItem===item&&q.showdownName.startsWith(d.showdownName+'-Mega'))||d;
const unit={sheets:'published rosters',registrations:'registered teams',ladder:'ladder games'};
const packKeys=['schema','id','label','format','date','collected','source','population','rights','kind','unit','denominator','complete','records'];
export function validateMetaPack10(raw){
 exact(raw,packKeys,'dataset');const p=raw;ck(p.schema==='zero.meta/1'&&p.format==='Champions M-D doubles','expected zero.meta/1 and Champions M-D doubles');
 ck(str(p.id,80)&&/^[a-z0-9][a-z0-9-]*$/.test(p.id)&&str(p.label,160)&&str(p.population,400)&&str(p.rights,600),'missing identifier, label, population or use-rights statement');
 ck(day(p.date)&&p.date>='2026-12-02'&&p.date<='2027-03-03'&&day(p.collected)&&p.collected>=p.date&&safeUrl(p.source),'invalid regulation date, collection date or HTTPS attribution');
 ck(Object.hasOwn(unit,p.kind)&&unit[p.kind]===p.unit&&int(p.denominator,1,1e9)&&typeof p.complete==='boolean','invalid observation kind, unit or denominator');
 ck(Array.isArray(p.records)&&p.records.length&&p.records.length<=1200,'provide between one and 1,200 observations');
 let names=[],places=[],urls=[],total=0;
 for(let r of p.records){if(p.kind==='sheets'){
  exact(r,['place','source','members'],'sheet');ck(int(r.place,1,100000)&&safeUrl(r.source)&&Array.isArray(r.members)&&r.members.length===6,'each sheet requires a placement, cited URL and six members');places.push(r.place);urls.push(r.source);
  let nums=[],held=[];for(let s of r.members){exact(s,['name','item','nature','moves','ability','sp'],'set');let d=spec(s.name);ck(d&&!d.requiredItem&&items.includes(s.item)&&natures.includes(s.nature),'invalid entry form, held item or nature: '+s.name);let a=activeFor(d,s.item);ck(d.abilities.includes(s.ability)||a.abilities.includes(s.ability),'illegal reported ability for '+s.name);ck(Array.isArray(s.moves)&&s.moves.length>=1&&s.moves.length<=4&&uniq(s.moves.map(x=>String(x).toLowerCase()))&&s.moves.every(m=>typeof m==='string'&&d.learnset.some(k=>k.toLowerCase()===m.toLowerCase())),'illegal, missing or duplicate move on '+s.name);
  if(s.sp!==undefined){ck(Array.isArray(s.sp)&&s.sp.length===6&&s.sp.every(n=>int(n,0,32)),'invalid reported SP');points(s.sp)}nums.push(d.num);held.push(s.item)}
  ck(uniq(nums)&&uniq(held),'duplicate species or item in one roster');
 }else if(p.kind==='registrations'){
  exact(r,['name','count','percent'],'registration row');ck(spec(r.name)&&int(r.count,1,p.denominator)&&r.percent===Number((100*r.count/p.denominator).toFixed(2)),'invalid species registration count or rounded percentage');total+=r.count;names.push(spec(r.name).showdownName);
 }else{exact(r,['name','percent','items','moves','abilities','partners'],'ladder row');ck(spec(r.name)&&pc(r.percent),'invalid ladder presence');names.push(spec(r.name).showdownName);for(let [k,valid] of Object.entries({items,moves,abilities,partners:null})){if(r[k]===undefined)continue;ck(Array.isArray(r[k])&&r[k].length<=200&&r[k].every(t=>Array.isArray(t)&&t.length===2&&pc(t[1])&&(valid?valid.includes(t[0]):!!spec(t[0])))&&uniq(r[k].map(t=>t[0])),'invalid '+k+' percentages')}}
 }
 ck(uniq(names)&&uniq(places)&&uniq(urls),'duplicate observation, sheet URL or placement');
 if(p.kind==='sheets')ck(p.complete?p.denominator===p.records.length:p.denominator>=p.records.length,'sheet count differs from declared roster denominator');
 if(p.kind==='registrations')ck(p.complete?total===6*p.denominator:total<=6*p.denominator,'registration rows do not reconcile to six per team');
 return structuredClone(p)
}
const canonical=v=>JSON.stringify(v,(_k,x)=>obj(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const historicFields=eventUsage07.map(e=>({...curatedMeta10[0],id:e.source.includes('6b160860')?'intimidators-58-field':'donuts-1-field',label:e.event+' · registrations',source:e.source,date:e.date,collected:'2026-12-07',denominator:e.denominator,records:e.entries.map(([name,count,percent])=>({name,count,percent}))}));
export const builtinMeta10=[...curatedMeta10,...historicFields,sketch11].map(validateMetaPack10);
export function mergeMeta10(existing=[],incoming=[]){ck(Array.isArray(existing)&&Array.isArray(incoming)&&existing.length+incoming.length<=80,'too many packs');let out=[],index=new Map(builtinMeta10.map(p=>[p.id,canonical(p)]));for(let raw of [...existing,...incoming]){let p=validateMetaPack10(raw),s=canonical(p);if(index.has(p.id)){ck(index.get(p.id)===s,'ID collision for '+p.id+'; choose a new ID for a revised dataset');continue}ck(out.length<40,'40 stored datasets maximum');index.set(p.id,s);out.push(p)}ck(new TextEncoder().encode(JSON.stringify(out)).length<1800000,'collection exceeds 1.8 MB');return out}
export function readMetaFile10(text){ck(typeof text==='string'&&new TextEncoder().encode(text).length<=1800000,'file exceeds 1.8 MB');let v;try{v=JSON.parse(text)}catch{fail('invalid JSON')}let rows=v?.schema==='zero.meta-bundle/1'?(exact(v,['schema','datasets'],'bundle'),v.datasets):[v];ck(Array.isArray(rows)&&rows.length>0&&rows.length<=40,'empty or oversized bundle');return rows.map(validateMetaPack10)}
export const datasets10=(packs=[])=>[...builtinMeta10,...mergeMeta10([],packs)];
function project(s,d){const types=s.moves.map(m=>moveDex[m]?.category),pt=types.filter(c=>c==='Physical').length,st=types.filter(c=>c==='Special').length,at=pt>st?1:st>pt?3:d.baseStats.atk>=d.baseStats.spa?1:3;let sp=[0,0,0,0,0,0];sp[at]=32;if(['Hasty','Naive','Jolly','Timid'].includes(s.nature)){sp[5]=32;sp[0]=2}else{sp[0]=32;sp[4]=2}return sp}
const model=(s,r,p,i)=>{let d=spec(s.name),a=activeFor(d,s.item),ms=s.moves.map(m=>d.learnset.find(x=>x.toLowerCase()===m.toLowerCase())),sp=s.sp||project({...s,moves:ms},a);const set={...empty(),name:a.showdownName,nature:s.nature,item:s.item,ability:a===d?s.ability:a.abilities[0],moves:[...ms,...Array(4-ms.length).fill('')],sp},entrySet={...set,name:d.showdownName,ability:d.abilities.includes(s.ability)?s.ability:''};return {set,entrySet,source:r.source,dataset:p.label,id:p.id,sourceId:p.id+'/'+r.place+'/'+i,place:r.place,date:p.date,reportedAbility:s.ability,assumedSP:!s.sp,assumptions:(s.sp?'Reported SP.':'Modeled SP. ')+(a===d?'Entry form.':'Assumes the holder activated its stone in this individual case.')}};
export function observedBuilds10(packs=[],name=''){const q=spec(name);return datasets10(packs).filter(p=>p.kind==='sheets').flatMap(p=>p.records.flatMap(r=>r.members.map((s,i)=>model(s,r,p,i)))).filter(b=>!name||q&&(q.requiredItem?b.set.name===q.showdownName:b.entrySet.name===q.showdownName))}
export function sheetRoster10(p,r){return {sourceKind:'meta10',title:p.label+' · place '+r.place,event:p.label,date:p.date,source:r.source,place:r.place,format:p.format,entrants:null,sets:r.members.map((s,i)=>model(s,r,p,i).entrySet),assumptions:'Published six. No chosen lead, selected four or Mega observed. Unreported SP uses a modeled spread.'}}
export function observation10(p,name){let d=spec(name);if(!d)return null;let same=n=>spec(n)?.showdownName===d.showdownName;
 if(p.kind==='sheets'){let hits=p.records.filter(r=>r.members.some(m=>same(m.name))),fields={items:{},moves:{},abilities:{},partners:{}};for(let r of hits){let a=r.members.find(m=>same(m.name));for(let [k,vals]of [['items',[a.item]],['abilities',[a.ability]],['moves',a.moves],['partners',r.members.filter(m=>m!==a).map(m=>spec(m.name).showdownName)]])for(let v of vals)fields[k][v]=(fields[k][v]||0)+1}return {count:hits.length,denominator:p.records.length,percent:100*hits.length/p.records.length,fields,conditional:hits.length,known:true}}
 let row=p.records.find(r=>same(r.name));return {count:row?.count??(p.complete&&p.kind==='registrations'?0:null),percent:row?.percent??(p.complete?0:null),denominator:p.denominator,fields:row||{},conditional:null,known:!!row||p.complete}
}
export const prevalence10=(name,packs=[])=>datasets10(packs).map(p=>({dataset:p.label,id:p.id,kind:p.kind,unit:p.unit,source:p.source,...observation10(p,name)}));
export const samplePack10=()=>({...structuredClone(builtinMeta10[0]),id:'my-licensed-field',label:'Example only · copied registration table'});


