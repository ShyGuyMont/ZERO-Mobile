import {generateDiscoveryBuilds} from './discovery10.mjs';
import {observedBuilds10} from './meta10.mjs';
import {finalStats,measure} from './competitive.mjs';
const cp=structuredClone,describe=p=>[p.item,p.ability,p.nature,p.sp.join('/')].join(' · '),id=p=>JSON.stringify([p.name,p.item,p.ability,p.nature,[...p.moves].sort(),p.sp]),isLocked=(p,k)=>p.locks.includes('all')||p.locks.includes(k);
export function recoilTrial10(p,goal){
 if(!['live','survival'].includes(goal.kind)||goal.afterOrb||p.item!=='Life Orb'||['Klutz','Magic Guard','Sheer Force'].includes(p.ability))return null;
 try{let original=measure(p,goal),g={...cp(goal),afterOrb:true,mandatory:false,label:'After one Life Orb recoil · '+goal.label},follow=measure(p,g);return {goal:g,chip:Math.max(1,Math.floor(finalStats(p)[0]/10)),original,follow,survival:measure(p,{...g,kind:'survival',target:100}).v}}catch{return null}
}
export function compareBuildChoices10(p,goals,{packs=[],team=null,slot=-1}={}){
 let read=(x,g)=>{try{return measure(x,g)}catch(e){return {v:null,met:null,reason:e.message}}},base=goals.map(g=>read(p,g)),seen=new Set([id(p)]),rows=[];
 const generated=generateDiscoveryBuilds(p.name,{limit:8}).map(x=>({set:x.set,group:'Discovery',source:x.source,category:x.role,cost:x.cost})),published=observedBuilds10(packs,p.name).map(b=>({set:b.set,group:'Published sheet',source:b.dataset+' · place '+b.place+' · '+b.date,category:'reported set',url:b.source,cost:b.assumptions}));
 // Interleave the sources before the calculation cap. Count distinct sets and never weight a benchmark by the number of identical sheets.
 let seeds=[];for(let i=0;i<Math.max(published.length,generated.length);i++){if(published[i])seeds.push(published[i]);if(generated[i])seeds.push(generated[i])}
 for(let s of seeds){let x=s.set,k=id(x);if(p.name!==x.name||seen.has(k))continue;seen.add(k);let locks=['item','ability','nature',...p.moves.map((_,i)=>'move'+i),...p.sp.map((_,i)=>'sp'+i)].filter(f=>{let val=q=>f.startsWith('sp')?q.sp[+f.slice(2)]:f.startsWith('move')?q.moves[+f.slice(4)]:q[f];return isLocked(p,f)&&val(p)!==val(x)});if(locks.length)continue;
 if(slot>=0&&x.item&&team?.slots?.some((q,i)=>i!==slot&&q.item===x.item))continue;
 let values=goals.map(g=>read(x,g)),gains=[],losses=[],unknown=[],changed=[];for(let [i,g] of goals.entries()){let a=base[i],b=values[i];if(a.v==null||b.v==null){unknown.push(g.label);continue}if(a.met===false&&b.met===true)gains.push(g.label);if(a.met===true&&b.met===false)losses.push(g.label);if(a.v!==b.v)changed.push({label:g.label,before:a.v,after:b.v})}
 rows.push({...s,set:{...cp(x),locks:[...p.locks],nickname:p.nickname,...(p.gender?{gender:p.gender}:{})},values,gains,losses,unknown,changed,requiredMisses:goals.filter((g,i)=>g.mandatory&&values[i].met!==true).length,summary:describe(x)});
 if(rows.length>=16)break}
 rows.sort((a,b)=>a.requiredMisses-b.requiredMisses||b.gains.length-a.gains.length||a.losses.length-b.losses.length||a.unknown.length-b.unknown.length||b.changed.length-a.changed.length);let shown=[];for(let x of [rows[0],rows.find(x=>x.group!==rows[0]?.group),...rows])if(x&&!shown.includes(x)&&shown.length<3)shown.push(x);
 return {baseline:base,examined:rows.length,choices:shown}
}
export function sashTrial10(p,goal){
 if(!['live','survival'].includes(goal.kind)||p.item!=='Focus Sash'||goal.field?.chip||goal.afterOrb)return null;
 try{let original=measure(p,goal),g={...cp(goal),field:{...goal.field,chip:1},mandatory:false,label:'After losing full HP · '+goal.label},follow=measure(p,g);return {goal:g,original,follow,survival:measure(p,{...g,kind:'survival',target:100}).v}}catch{return null}
}
export function itemAssumptions10(p,goals){let out=[];let own=[...new Set(goals.filter(g=>['ko','damage','keepDamage'].includes(g.kind)).map(g=>g.move))];if(['Choice Band','Choice Specs','Choice Scarf'].includes(p.item)&&own.length>1)out.push('These goals use '+own.join(' and ')+'. With '+p.item+', choosing one attack prevents selecting the others until the lock resets. Each attack line is a separate plan.');if(['Leftovers','Black Sludge'].includes(p.item)&&goals.some(g=>['live','survival','double'].includes(g.kind)))out.push('The incoming hits start from the stated HP. Recovery from '+p.item+' between turns is unmeasured here.');if(goals.some(g=>g.wind)&&goals.some(g=>g.kind==='double'))out.push('Tailwind Speed and a double-target survival goal are separate cases. No combined turn is proven unless the partner, field, action order and incoming moves agree.');return out}
