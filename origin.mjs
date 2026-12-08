import {getSpecies} from './dex.mjs';
import {finalStats} from './competitive.mjs';
import {calcHit,exactSpeed} from './general.mjs';
import {moveDex} from './profiles.mjs';
import {LABEL} from './team.mjs';

export function attemptKO(r){
 if(!r.ok||typeof r.ko!=='number'||r.accuracy===undefined)return null;
 const a=r.accuracy===null?100:r.accuracy;
 return Number.isFinite(a)&&a>=0&&a<=100?r.ko*a/100:null;
}
export const pct=n=>Number(n.toFixed(3))+'%';
export function chooseSeed(builds,slots,policy){
 const family=p=>getSpecies(p.name)?.showdownName.split('-')[0];
 return builds.map(x=>x.set).find(p=>!slots.some(s=>s.name&&(family(p)===family(s)||p.item&&p.item===s.item))&&p.moves.filter(m=>Number.isFinite(moveDex[m]?.accuracy)&&moveDex[m].accuracy<100).length<=({one:1,perfect:0}[policy]??4));
}
const active=p=>{const d=getSpecies(p.name),base=d?.requiredItem&&getSpecies(d.showdownName.replace(/-Mega.*$/,''));return base&&p.item===d.requiredItem&&base.abilities.includes(p.ability)&&d.abilities.length===1?{...p,ability:d.abilities[0]}:p};
export function witness(member,c){
 const mine=active(member),foe=active(c.set),dir=(a,d,incoming)=>{
 const field={...c.field,spread:true,...(incoming&&c.support==='help'?{helpingHand:true}:{}),...(!incoming&&c.support==='veil'?{veil:true}:{})};
 return a.moves.filter(m=>m&&moveDex[m]?.category!=='Status').map(move=>({move,r:calcHit(a,d,move,field),field,foe:a,member:d,slot:null})).sort((x,y)=>(y.r.ok?y.r.min:-1)-(x.r.ok?x.r.min:-1))};
 const out=dir(mine,foe,false),inc=dir(foe,mine,true),o=out.find(x=>x.r.ok),i=inc.find(x=>x.r.ok);
 const s=finalStats(mine),neutral=finalStats({...mine,nature:'Hardy',sp:[0,0,0,0,0,0]});
 const itemTest=(x,incoming)=>{if(!x||!mine.item||getSpecies(mine.name).requiredItem)return '';const bare={...mine,item:''},r=calcHit(incoming?foe:bare,incoming?bare:foe,x.move,x.field);return r.ok?x.move+' '+x.r.min+'–'+x.r.max+' HP with '+mine.item+' vs '+r.min+'–'+r.max+' HP with no item.':''};
 return {out,inc,o,i,invest:s.map((v,k)=>[LABEL[k],v-neutral[k]]).filter(x=>x[1]).map(([k,v])=>k+' '+(Number(v)>0?'+':'')+v).join(', '),speed:[exactSpeed(mine,c.field),exactSpeed(foe,{...c.field,tailwind:c.support==='tailwind'})],room:c.support==='room',ability:mine.ability,item:[itemTest(o,false),itemTest(i,true)].filter(Boolean).join(' ')};
}
