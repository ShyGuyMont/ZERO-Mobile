import {calcEnvelope} from './general.mjs';
import {moveDex,threats} from './profiles.mjs';
import {finalStats} from './competitive.mjs';
import {LABEL} from './team.mjs';
export function screenNumerical10(t,card,options={},field={}){
 const profiles=options.threats||threats, failures=(card.planEvidence||[]).filter(x=>x.tiers?.[1]===0&&!x.unresolved);
 const examples=[],seen=new Set();let examined=0,unsupported=0;
 for(const x of failures){if(seen.has(x.sourceIndex)||seen.size>=4)continue;seen.add(x.sourceIndex);
 const b=profiles[x.sourceIndex]?.builds[x.buildIndex];if(!b)continue;const foe=b.set;
 for(const [slot,s] of t.slots.entries()){if(!s.name||s.locks?.includes('all'))continue;
 for(const move of foe.moves.filter(m=>moveDex[m]&&moveDex[m].category!=='Status')){
 const r=calcEnvelope(foe,s,move,field,'incoming');if(!r.ok){unsupported++;continue}if(r.ko===0||r.max>r.maxHP*1.35)continue;
 const orig=finalStats(s),locked=i=>s.locks?.includes('sp'+i),pool=66-s.sp.reduce((a,b)=>a+b,0);
 let best=null;for(const n of [1,2,4,8,12,16])for(const to of [0,2,4])for(const from of [-1,0,1,2,3,4,5]){
 if(locked(to)||to===from||s.sp[to]+n>32||(from<0?pool<n:locked(from)||s.sp[from]<n))continue;
 const spread=[...s.sp];spread[to]+=n;if(from>=0)spread[from]-=n;const candidate={...s,sp:spread},stats=finalStats(candidate);
 const pressure=s.moves.some(m=>moveDex[m]?.category==='Physical')&&stats[1]<orig[1]||s.moves.some(m=>moveDex[m]?.category==='Special')&&stats[3]<orig[3]||stats[5]<orig[5];if(pressure)continue;
 examined++;const a=calcEnvelope(foe,candidate,move,field,'incoming');if(!a.ok||a.ko!==0)continue;
 const ex={slot,name:s.name,foe,build:b.label,move,before:r,after:a,spread,n,delta:LABEL.flatMap((l,i)=>stats[i]===orig[i]?[]:[l+' '+orig[i]+' → '+stats[i]]),candidate};
 if(!best||best.n>n||best.n===n&&a.maxHP-a.max>best.after.maxHP-best.after.max)best=ex;
 }if(best)examples.push(best)
 }}}
 examples.sort((a,b)=>a.n-b.n||b.before.ko-a.before.ko);return {best:examples[0],tested:examined,profileCount:seen.size,unsupported,findings:examples.length};
}
export function compareEvidence10(a,b){let m=new Map((b.planEvidence||[]).map(x=>[x.sourceIndex+'-'+x.buildIndex,x])),out={gain:[],loss:[],overlap:0,unknown:0};for(const x of a.planEvidence||[]){let y=m.get(x.sourceIndex+'-'+x.buildIndex);if(!y||x.unresolved||y.unresolved||!x.tiers||!y.tiers){out.unknown++;continue}let line=x.name+' · '+x.label+' ('+x.tiers.join('–')+' → '+y.tiers.join('–')+')';if(y.tiers[0]>x.tiers[1])out.gain.push(line);else if(y.tiers[1]<x.tiers[0])out.loss.push(line);else out.overlap++}return out}
