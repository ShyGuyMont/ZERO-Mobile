import {getSpecies} from './dex.mjs';
import {points} from './team.mjs';
export const ids=['A','B','X','Y'];
export const pairs=Array.from({length:6},(_,i)=>Array.from({length:5-i},(_,j)=>[i,i+j+1])).flat();
export const pairMenu=ss=>[[-1,'Scout a lead automatically'],...pairs.flatMap(([a,b],i)=>ss[a]?.name&&ss[b]?.name?[[i,ss[a].name+' + '+ss[b].name]]:[])];
const text=(v,n=190)=>{if(typeof v!=='string'||v.length>n)throw Error('Invalid opening text.');return v};
const four=a=>{if(!Array.isArray(a)||a.length!==4)throw Error('An opening needs four participants and four actions.');return a};
export function scene08(v){
 const sets=four(v.sets).map(p=>{if(!getSpecies(p.name)||p.sp?.length!==6)throw Error('Unknown opening set.');points(p.sp);return {name:text(p.name),item:text(p.item||''),ability:text(p.ability||''),nature:text(p.nature),moves:four(p.moves).map(x=>text(x)),sp:[...p.sp],locks:(p.locks||[]).slice(0,30).map(x=>text(x))}});
 let actions=four(v.actions).map((a,i)=>{if(!a||!sets[i].moves.includes(a.move)||a.target&&!ids.includes(a.target))throw Error('Choose an equipped move and a valid target for all four participants.');return {move:text(a.move),...(a.target?{target:a.target}:{})}});
 let f=v.field||{},field={};for(let [k,choices] of Object.entries({weather:['None','Rain','Sun','Sand','Snow'],terrain:['None','Psychic','Electric','Misty','Grassy'],guard:['None','Reflect','Light Screen','Aurora Veil'],foeGuard:['None','Reflect','Light Screen','Aurora Veil']})){let x=f[k]||'None';if(!choices.includes(x))throw Error('Invalid opening field.');field[k]=x}
 for(let k of ['room','ownWind','foeWind','autoEntry'])field[k]=!!f[k];for(let [k,d,lo,hi] of [['chip',0,0,999],['attackStages',0,-6,6],['firstTurns',true,0,1]])field[String(k)]=four(f[String(k)]||Array(4).fill(d)).map(x=>{if(k==='firstTurns'&&typeof x==='boolean')return x;if(k!=='firstTurns'&&Number.isInteger(x)&&x>=lo&&x<=hi)return x;throw Error('Invalid participant condition.')});
 if(f.paralyzed!==undefined)field.paralyzed=four(f.paralyzed).map(x=>{if(typeof x!=='boolean')throw Error('Invalid paralysis flag.');return x});if(f.speedStages!==undefined)field.speedStages=four(f.speedStages).map(x=>{if(!Number.isInteger(x)||Math.abs(x)>6)throw Error('Invalid Speed stage.');return x});
 let focus=v.focus||{actor:'A',target:'Y'};if(!['A','B'].includes(focus.actor)||!['X','Y'].includes(focus.target))throw Error('Invalid opening objective.');
 const goal=v.objective;if(goal!==undefined&&!['pressure','speed','setup','screen','redirect','disrupt','preserve','weather','assist','terrain'].includes(goal))throw Error('Invalid archived strategic objective.');if(v.supporter!==undefined&&!['A','B'].includes(v.supporter))throw Error('Invalid support slot.');
 return {title:text(v.title),sets,actions,field,focus:{actor:focus.actor,target:focus.target},...(goal!==undefined?{objective:goal,supporter:v.supporter||'B'}:{})}
}
export function validateTrials(xs){if(!Array.isArray(xs)||xs.length>8)throw Error('Invalid opening list.');return xs.map(t=>({title:text(t.title),lines:(t.lines||[]).slice(0,22).map(x=>text(x,1800)),scene:t.scene?scene08(t.scene):null}))}

