import {calcHit,speed} from './general.mjs';
import {getSpecies} from './dex.mjs';
import {points} from './team.mjs';
/** Exact for the stated two-stat neighborhood only. Opponent is held fixed. */
export function optimizeBenchmarks(set,goals={}){
const {opponent,outMove,inMove,minDamage,maxIncoming,minRemaining,minSpeed,maxSpeed,minKO,minRemainingPct}=goals;
const active=(x)=>x!==undefined&&x!==null&&x!=='';
const limits='Fixed nature, moves, item, ability, and opponent. At most two unlocked stat allocations may differ from your current set. Speed is the raw level-50 stat. Damage goals are for one landed hit. No global optimality claim.';
const stop=reason=>({ok:false,reason,limits,examined:0,exact:false,candidates:[]});
if(!set||!getSpecies(set.name)||!Array.isArray(set.sp))return stop('Select a valid Pokémon set.');
try{points(set.sp)}catch(e){return stop(e.message)}
if(![minDamage,maxIncoming,minRemaining,minSpeed,maxSpeed,minKO,minRemainingPct].some(active))return stop('Choose a damage, survival or speed benchmark.');
for(let g of [minDamage,maxIncoming,minRemaining,minSpeed,maxSpeed,minKO,minRemainingPct].filter(active))if(!Number.isInteger(g)||g<0)return stop('Benchmarks must be nonnegative whole numbers.');
if(minKO>100||minRemainingPct>100)return stop('Percentage goals cannot exceed 100.');let wantsHit=active(minDamage)||active(minKO),takesHit=active(maxIncoming)||active(minRemaining)||active(minRemainingPct);
if((wantsHit||takesHit)&&(!opponent||!getSpecies(opponent.name)))return stop('Select an opponent for damage benchmarks.');
if(wantsHit&&!outMove||takesHit&&!inMove)return stop('Specify a move for each requested damage benchmark.');
if(wantsHit&&!set.moves.includes(outMove)||takesHit&&!opponent.moves.includes(inMove))return stop('The selected move must be equipped by the attacker.');
let off=goals.outField??goals.field??{},def=goals.inField??goals.field??{};
const evaluate=(s)=>{
let o=wantsHit?calcHit(s,opponent,outMove,off):null;if(o&&!o.ok)throw Error('Outgoing hit is unavailable: '+o.reason);
let d=takesHit?calcHit(opponent,s,inMove,def):null;if(d&&!d.ok)throw Error('Incoming hit is unavailable: '+d.reason);
let spe=speed(s);if(!Number.isFinite(spe))throw Error('Raw Speed is unavailable for this set.');
let hp=getSpecies(s.name).baseStats.hp+75+s.sp[0];
let left=d?Math.max(d.survival===100?1:0,(d.hp??hp)-d.max):null;return {ko:o?.ko??null,remainingPct:d?Math.floor(100*left/hp):null,speed:spe,minDamage:o?.min??null,maxIncoming:d?.max??null,remaining:d?Math.max(d.survival===100?1:0,(d.hp??hp)-d.max):null};};
let pegs=[['ko',minKO,true,'KO chance on hit (%)'],['remainingPct',minRemainingPct,true,'Minimum HP left (%)'],['speed',maxSpeed,false,'Maximum raw Speed'],['speed',minSpeed,true,'Speed'],['minDamage',minDamage,true,'Minimum damage'],['maxIncoming',maxIncoming,false,'Maximum incoming damage'],['remaining',minRemaining,true,'Remaining HP']].filter(row=>active(row[1]));
let free=Array.from({length:6},(_,i)=>i).filter(i=>!(set.locks||[]).some(k=>k==='all'||k==='sp'+i));
let seen=new Set(),masks=new Map(),examined=0;
function task(sp){
let key=sp.join('/');if(seen.has(key))return;seen.add(key);
let spent=sp.reduce((a,b)=>a+b,0);if(spent>66)return;
let s={...set,sp},m=evaluate(s),satisfied=[],missed=[],gap=0,signature='',edits=sp.reduce((a,n,i)=>a+Math.abs(n-set.sp[i]),0);examined++;
for(let [k,target,higher,label] of pegs){let delta=higher?Math.max(0,target-m[k]):Math.max(0,m[k]-target);let text=label+' '+m[k]+' (target '+(higher?'≥ ':'≤ ')+target+')';signature+=delta?'0':'1';if(delta){missed.push(text);gap+=delta/Math.max(1,target)}else satisfied.push(text)}
let c={set:s,...m,satisfied,missed,spent,gap,edits};
function better(a,b){return !b||a.missed.length<b.missed.length||a.missed.length===b.missed.length&&(a.gap<b.gap||a.gap===b.gap&&(a.spent<b.spent||a.spent===b.spent&&a.edits<b.edits))}

if(better(c,masks.get(signature)))masks.set(signature,c);
}
try{task([...set.sp]);for(let a of free)for(let b of free.filter(i=>i>=a)){let fixed=set.sp.reduce((sum,x,i)=>sum+(i===a||i===b?0:x),0);for(let i=0;i<=Math.min(32,66-fixed);i++)for(let j=(a===b?i:0);j<=(a===b?i:Math.min(32,66-fixed-i));j++){let sp=[...set.sp];sp[a]=i;sp[b]=j;task(sp)}}}catch(e){return {...stop(e.message),examined}}
let options=[...masks.values()].sort((a,b)=>a.missed.length-b.missed.length||a.gap-b.gap||a.spent-b.spent||a.edits-b.edits);
let first=options[0];if(first&&!first.missed.length)options=[first];else options=options.filter(a=>a.satisfied.length||options.every(x=>!x.satisfied.length)).slice(0,5);
return {ok:true,exact:Boolean(first&&!first.missed.length),limits,examined,candidates:options};}

