/** Transparent comparisons for Evolution. No usage priors, random samples or match-win estimates. */
const sign=x=>x>.00001?1:x<-.00001?-1:0;
const n=Object.freeze({balanced:[4,2,1,.45],pressure:[3,3,1,.35],resilience:[3,1,3,.35]});
export function weightedEvidence(r,preference='balanced'){let [p,k,s,b]=n[preference]||n.balanced;return p*r.totals.actionable+k*r.totals.ko+s*r.totals.live+b*r.totals.backup}
export function roleGuard(changes,gains,losses,speedLosses,options={}){
 let cautions=[],blocked=[],roles=[];
 for(let e of changes){let old=e.before,next=e.after,explicit=options.roles?.[e.slot]||'auto';
 let stance=explicit!=='auto'?explicit:old.ability==='Unburden'&&['White Herb','Grassy Seed','Psychic Seed','Electric Seed','Misty Seed','Focus Sash','Sitrus Berry'].includes(old.item)?'item-triggered Speed':['Sitrus Berry','Leftovers'].includes(old.item)&&old.moves.some(m=>['Parting Shot','U-turn','Flip Turn','Volt Switch','Chilly Reception'].includes(m))?'sustained pivot':old.item==='Assault Vest'?'special bulk':old.item==='Focus Sash'&&old.moves.some(m=>['Tailwind','Trick Room','Wide Guard','Follow Me','Rage Powder'].includes(m))?'support lead':old.moves.includes('Aurora Veil')?'screen support':'flexible';
 roles.push({slot:e.slot,name:old.name,stance,source:explicit==='auto'?'set-derived':'selected'});
 let ownLoss=losses.filter(l=>l.slot===e.slot),ownGain=gains.filter(l=>l.slot===e.slot),disappeared=(func)=>new Set(ownLoss.filter(func).map(x=>x.foeName)).size;
 let defense=disappeared(x=>x.axis==='live'),offense=disappeared(x=>x.axis==='ko'),speed=new Set(speedLosses.filter(x=>x.slot===e.slot).map(x=>x.opponent)).size;
 if(stance==='sustained pivot'&&(!next.moves.some(m=>['Parting Shot','U-turn','Flip Turn','Volt Switch','Chilly Reception'].includes(m))||['Sitrus Berry','Leftovers'].includes(old.item)&&!['Sitrus Berry','Leftovers'].includes(next.item)))blocked.push(old.name+' gives up recovery or its pivot move. The full-HP single-hit panels do not measure repeated entries.');
 if(stance==='item-triggered Speed'&&(next.ability!=='Unburden'||!['White Herb','Grassy Seed','Psychic Seed','Electric Seed','Misty Seed','Focus Sash','Sitrus Berry'].includes(next.item)))blocked.push(old.name+' loses its consumable-item route to Unburden. The neutral-Speed benchmark does not price in that activation.');
 if(stance==='item-triggered Speed'&&next.ability==='Unburden'&&old.item==='White Herb'&&old.moves.includes('Close Combat')&&(next.item!==old.item||!next.moves.includes('Close Combat')))blocked.push(old.name+' gives up the equipped Close Combat and White Herb route to Unburden. Another consumable requires a different activation. The damage panels do not establish when it activates.');
 if(stance==='item-triggered Speed'&&next.ability==='Unburden'&&['Grassy Seed','Psychic Seed','Electric Seed','Misty Seed'].includes(old.item)&&next.item!==old.item)blocked.push(old.name+' changes its '+old.item+' terrain trigger for Unburden. Recheck the setter, switch order and activation turn before repurposing this slot.');
 if(stance==='special bulk'&&old.item==='Assault Vest'&&next.item!=='Assault Vest'&&defense>=2){
 let msg=old.name+' gives up Assault Vest and loses its individual all-hit-roll survival benchmark against '+defense+' opponent forms.';blocked.push(msg)}
 if(stance==='special bulk'&&old.item!=='Assault Vest'&&defense>=3)blocked.push(old.name+' loses individual survival coverage against '+defense+' forms under its bulk assignment.');
 if(stance==='offensive pressure'&&offense>=2&&ownGain.filter(x=>x.axis==='ko').length<ownLoss.filter(x=>x.axis==='ko').length)blocked.push(old.name+' gives up more individual KO benchmarks than it gains across '+offense+' forms under its offensive assignment.');
 if(stance==='screen support'&&(old.moves.includes('Aurora Veil')&&!next.moves.includes('Aurora Veil')||old.ability==='Snow Warning'&&next.ability!=='Snow Warning'))blocked.push(old.name+' gives up its snow or Aurora Veil role.');
 if(stance==='support lead'&&old.moves.some(m=>['Tailwind','Trick Room','Wide Guard','Follow Me','Rage Powder'].includes(m)&&!next.moves.includes(m)))blocked.push(old.name+' loses an equipped lead-support move.');
 if(stance==='speed control'&&(speed>=2||old.moves.some(m=>['Tailwind','Trick Room','Electroweb','Icy Wind'].includes(m)&&!next.moves.includes(m))))blocked.push(old.name+' loses speed-control coverage or faster comparisons against '+speed+' forms.');
 if(stance==='support lead'&&old.item==='Focus Sash'&&next.item!==old.item&&defense>=2)blocked.push(old.name+' loses Focus Sash and tested survival against '+defense+' forms.');
 if(defense||offense||speed)cautions.push({name:old.name,defense,offense,speed,danger:ownLoss.find(x=>x.rosterChange)||ownLoss[0]||null});
 }
 return {blocked,cautions,roles}
}
export function auditPanels(base,runs){
 let all=[{label:'Full library · selected field',r:base},...runs],changes=[],rows=all.map(({r,label})=>{let value=weightedEvidence(r),trace=r.trace||[];let records=new Map(trace.map(t=>[t.id,t]));
 for(let t of base.trace||[]){let q=records.get(t.id);if(!q||!t.value||label===all[0].label||Math.abs(q.value-t.value)<1e-5)continue;
 if(sign(t.value)*sign(q.value)<0||q.value===0)changes.push({label,foe:t.name,build:t.label,before:t.value,after:q.value,flip:sign(t.value)*sign(q.value)<0})}
 return {label,builds:r.opponents,species:r.species,known:r.totals.available,total:r.totals.possible,coverage:r.coverage,score:value,neutral:weightedEvidence(base),koGain:r.totals.koGain,koLoss:r.totals.koLoss,pairedGain:r.totals.pairedGain,pairedLoss:r.totals.pairedLoss,wins:r.totals.liveGain,losses:r.totals.liveLoss,thin:r.coverage<.5||r.species<3};});
 // Find concrete item/spread dependent differences for the same species.
 let byForm=new Map();for(let b of base.trace||[]){let p=byForm.get(b.name)||[];p.push(b);byForm.set(b.name,p)}
 let builds=[];for(let [name,v] of byForm){if(v.length<2)continue;let sorted=v.slice().sort((a,b)=>b.value-a.value),hi=sorted[0],lo=sorted.at(-1);if(hi.value>0&&lo.value<=0)builds.push({name,improves:hi.label,other:lo.label,hi:hi.value,lo:lo.value,explanation:hi.active+' / '+lo.active})}
 let weights=Object.keys(n).map(name=>({name,value:weightedEvidence(base,name)}));let inconclusive=rows.some(x=>x.thin),drop=rows.slice(1).filter(x=>!x.thin&&x.score<0),tie=rows.slice(1).filter(x=>!x.thin&&Math.abs(x.score)<.00001);let weightFlip=weights.some(x=>sign(x.value)===-sign(weights[0].value)&&sign(x.value));
 return {rows,weights,changes:changes.sort((a,b)=>+b.flip-+a.flip||Math.abs(b.before-b.after)-Math.abs(a.before-a.after)).slice(0,5),buildChanges:builds.sort((a,b)=>b.hi-b.lo-(a.hi-a.lo)).slice(0,5),inconclusive,drop:drop.map(x=>x.label),ties:tie.map(x=>x.label),weightFlip,verdict:inconclusive?'Uncertain · limited panel coverage':base.net<0?rows.some(x=>x.score>0)?'Conditional · a panel favors the revision':'Original leads on the tested evidence':Math.abs(base.net)<.00001?'No net gain on full-library damage evidence':drop.length||weightFlip?'Conditional · direction reverses':tie.length?'Conditional · no improvement on some panels':'Positive across tested panels'}
}
