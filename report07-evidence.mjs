import {moveDex} from './profiles.mjs';
const always=new Set(['Aura Sphere','Aerial Ace','Swift','Smart Strike','Magical Leaf','Shock Wave','Disarming Voice','Shadow Punch','Clear Smog','Kowtow Cleave','Feint Attack','False Surrender','Vital Throw','Flower Trick']);
export const nominallyAccurate=h=>Number.isFinite(h.accuracy)?h.accuracy>=100:always.has(h.move);
const YES=1,NO=0,U=-1;
const and=(...xs)=>xs.includes(NO)?NO:xs.includes(U)?U:YES,or=(...xs)=>xs.includes(YES)?YES:xs.includes(U)?U:NO;
const atLeast=(xs,n)=>xs.filter(x=>x===YES).length>=n?YES:xs.filter(x=>x!==NO).length<n?NO:U;
const knownMoves=(s)=>s?.moves?.filter(Boolean).length===4&&s.moves.every(m=>moveDex[m]);
const damaging=m=>moveDex[m]&&moveDex[m].category!=='Status';
function direction(s,r,side){let hits=r?.[side]||[];return !!knownMoves(s)&&s.moves.filter(damaging).every(m=>hits.some(h=>h.move===m))}
export function rowBounds(set,foe,r){
 if(!r||!set?.name)return {slot:r?.slot-1,half:U,ko:U,live:U,ret:U,pressure:U};
 const allow=r.outgoing.filter(nominallyAccurate),fullOut=direction(set,r,'outgoing'),fullIn=direction(foe,r,'incoming')&&foe.moves.some(damaging);
 const half=allow.some(h=>h.min*2>=h.hp)?YES:fullOut?NO:U,ko=allow.some(h=>h.ko===100)?YES:fullOut?NO:U;
 const live=r.incoming.some(h=>h.ko>0)?NO:fullIn?YES:U;
 const revenge=r.revenge?YES:(ko===NO||r.complete)?NO:U;
 return {slot:r.slot-1,half,ko,live,ret:and(ko,or(live,revenge)),pressure:or(and(half,live),revenge)};
}
export function bound(values){
 let pass=values.filter(x=>x===YES).length,fail=values.filter(x=>x===NO).length,total=values.length,unknown=total-pass-fail,low=total?Math.floor(100*pass/total):null,high=total?Math.ceil(100*(pass+unknown)/total):null;
 // For a fully determined rubric use the existing nearest-point display.
 if(total&&!unknown)low=high=Math.round(100*pass/total);
 return {pass,fail,unknown,total,low,high,resolvedPct:total?100*(total-unknown)/total:0};
}
function alt(lines){return lines.some((a,i)=>lines.slice(i+1).some(b=>a.set.filter(j=>b.set.includes(j)).length<=2&&a.carriers.some(c=>b.carriers.some(j=>j!==c))))}
function possibleCert(lo,hi){return lo?YES:hi?U:NO}
// Two nested plan tiers, with no reused dimension numerators or arbitrary weighted average.
function matchPlan(states,fours,leads,knownOnly){
 const lines=[];for(let f of fours){
  if(!f.legal)continue;const inFour=states.filter(r=>f.slots.includes(r.slot));
  // Two distinct slots must supply a credible attacking line plus an ally who can take the listed hits.
  let ok=s=>knownOnly?s===YES:s!==NO;
  let carriers=inFour.filter(r=>ok(r.pressure)&&inFour.some(o=>o.slot!==r.slot&&ok(o.live)&&(ok(o.half)||leads.some(p=>p.slots.includes(r.slot)&&p.slots.includes(o.slot)))));
  if(carriers.length)lines.push({set:f.slots,carriers:carriers.map(r=>r.slot)});
 }
 return {some:lines.length>0,alt:alt(lines),sample:lines[0]||null};
}
export function evidenceForReport(scenarios,team,profile,actualPairs){
 const checks={offense:[],defense:[],coverage:[],dependency:[],fours:[],overall:[]},trace=[],byForm=new Map();
 for(let c of scenarios){
 const rs=Array.from({length:6},(_,i)=>rowBounds(team.slots[i],c.foe,c.rows.find(r=>r.slot-1===i)));
 rs.forEach((r,i)=>r.slot=i);
 const a=rs.map(x=>x.ret),coverage=or(...a);checks.coverage.push(coverage);
 if(!byForm.has(c.name))byForm.set(c.name,[]);byForm.get(c.name).push(coverage);
 checks.offense.push(or(...rs.map(r=>r.half)),or(...rs.map(r=>r.ko)));checks.defense.push(atLeast(rs.map(r=>r.live),1),atLeast(rs.map(r=>r.live),2));
 for(let i=0;i<6;i++)checks.dependency.push(or(...rs.filter(x=>x.slot!==i).map(x=>x.ret)));
 const f=profile.fours.filter(q=>q.legal&&actualPairs.some(p=>p.slots.every(i=>q.slots.includes(i)))).map(q=>({slots:q.slots,tr:or(...rs.filter(r=>q.slots.includes(r.slot)).map(r=>r.ret))}));
 function diff(f){return f.some((a,i)=>f.slice(i+1).some(b=>b.slots.filter(j=>a.slots.includes(j)).length<=2))}
 checks.fours.push(or(...f.map(x=>x.tr)),possibleCert(diff(f.filter(x=>x.tr===YES)),diff(f.filter(x=>x.tr!==NO))));
 const lo=matchPlan(rs,profile.fours,actualPairs,true),hi=matchPlan(rs,profile.fours,actualPairs,false),tiers=[possibleCert(lo.some,hi.some),possibleCert(lo.alt,hi.alt)];checks.overall.push(...tiers);
 trace.push({name:c.name,label:c.label,sourceIndex:c.sourceIndex,buildIndex:c.buildIndex,tiers,confirmedLine:lo.sample?{slots:lo.sample.set,carriers:lo.sample.carriers}:null,unresolved:tiers.includes(U)});
 }
 for(let xs of byForm.values())checks.coverage.push(and(...xs));
 return {families:Object.fromEntries(Object.entries(checks).map(([k,vs])=>[k,bound(vs)])),trace};
}
