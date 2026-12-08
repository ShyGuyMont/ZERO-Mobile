import {assessModes} from './genesis-modes07.mjs';
import {panelCases,panelCatalog,panelSettings,assessBenchmarkRoster,weightedPanelScore} from './benchmark-panels.mjs';
const DEFAULT_PANEL='balanced';
const progress=(opts,phase,completed,total)=>opts.onProgress?.({phase,completed,total});
const fmt=n=>Number(n.toFixed(1));
const summarize=r=>({score:fmt(r.score),count:r.count,groups:r.groups,covered:r.covered,possible:r.possible,koBuilds:r.koBuilds,backupBuilds:r.backupBuilds,exposedBuilds:r.exposedBuilds,unresolved:r.unresolved});
const evidence=(r)=>r?{name:r.name,build:r.build,scenario:r.scenario,score:fmt(r.score),k:r.k,f:r.f,d:r.d,covered:r.covered,possible:r.possible,answer:r.answer,threat:r.threat}:null;
function leadNames(row,core){return row.a.filter(x=>!core.some(c=>c.num===x.num)).map(x=>x.p.name).join(', ')||row.a.map(x=>x.p.name).join(', ')}
function selectDiverse(rows,limit){let out=[],seen=new Set(),counts=new Map();function take(r){let k=r.a.map(x=>x.num).sort((a,b)=>a-b).join('.');if(seen.has(r)||(counts.get(k)||0)>=2)return;out.push(r);seen.add(r);counts.set(k,(counts.get(k)||0)+1)}
 for(let r of rows){take(r);if(out.length>=Math.min(8,limit))break}
 for(let threshold of [3,2,1,0])for(let r of rows){if(out.length>=limit)break;if(out.every(q=>r.a.filter(x=>!q.a.some(y=>y.num===x.num)).length>=threshold))take(r)}return out}
const choose=(rows,k)=>[...rows].sort((a,b)=>b.scenarios[k].value-a.scenarios[k].value||a.label.localeCompare(b.label));
/** Conditional evidence only. The broader panel can overturn the neutral eight used for proposal generation. */
export function rerankGenesis(rows,core,opts){
 let pid=opts.panelId||DEFAULT_PANEL,variant=opts.panelVariant||'primary',weight=opts.weights||'balanced',focus=panelCases(pid,variant),altPanel=pid==='pressure'?'balance':'pressure',altInvestment=variant==='bulk'?'speed':'bulk',altWeight=weight==='resilience'?'pressure':'resilience';
 const mk=(key,label,cases,profile)=>({key,label,cases,profile}),definitions=[
 mk('main','Selected panel and priorities',focus,weight),mk('other','Different opponent panel · '+panelCatalog().find(p=>p.id===altPanel).label,panelCases(altPanel,variant),weight),
 mk('invest','Changed opposing investment · '+panelSettings().variants[altInvestment],panelCases(pid,altInvestment),weight),mk('weight','Changed priority · '+panelSettings().weights[altWeight].label,focus,altWeight),mk('build','Opposing build / item alternative',panelCases(pid,variant==='alternate'?'primary':'alternate'),weight),mk('field','Same builds without declared field or support',focus.map(c=>({...c,id:c.id+'/neutral',field:{},support:'',supplier:'',scenario:'Neutral field'})),weight),mk('all','Every library build · neutral field',panelCases('all'),weight)];
 const shortlist=selectDiverse(rows,40),candidate=(r)=>({r,t:{slots:r.a.map(x=>x.p)},label:leadNames(r,core),scenarios:{},id:r.a.map(x=>x.id).sort((a,b)=>a-b).join('/'),screen:r.score});
 let pool=shortlist.map(candidate),lo=Math.min(...pool.map(x=>x.screen)),hi=Math.max(...pool.map(x=>x.screen)),combine=(x,s)=>opts.absolute11?s:.05*(hi===lo?50:100*(x.screen-lo)/(hi-lo))+.95*s; 
 // Same structural range and score in each comparison. Only the specified test dimension changes.
 for(let i=0;i<pool.length;i++){let x=pool[i],rep=assessModes(x.t,focus,weight,x.r.modeLabels);x.scenarios.main={value:combine(x,rep.score),r:rep};if(i%4===0||i===pool.length-1)progress(opts,'Testing selected opponent panel',i+1,pool.length)}
 pool=choose(pool,'main');
 let finals=selectDiverse(pool.map(x=>({...x,a:x.r.a})),Math.min(20,pool.length));let count=0;
 for(let x of finals){for(let d of definitions.slice(1)){
  let r=assessModes(x.t,d.cases,d.profile,x.r.modeLabels);
  let points=d.key==='weight'?weightedPanelScore(r,d.profile):r.score;
  x.scenarios[d.key]={value:combine(x,points),r};
 }progress(opts,'Checking finalists against alternative assumptions',++count,finals.length)}
 // The active objective ranks the teams. The full-library audit and one-factor perturbations describe sensitivity.
 let orders=Object.fromEntries(definitions.map(d=>[d.key,choose(finals,d.key)])),ordered=orders.main,best=ordered[0];for(let x of ordered){
  let m=x.scenarios.main.r,rank=ordered.indexOf(x)+1,sorted=[...m.rows].filter(z=>z.valid).sort((a,b)=>b.score-a.score),full=x.scenarios.all.r;
  let sensitivity=definitions.map(d=>{let order=orders[d.key],winner=order[0];return {key:d.key,label:d.label,rank:order.indexOf(x)+1,top:winner.label,topID:winner.id,sameTop:winner.id===best.id,score:fmt(x.scenarios[d.key].value),opponents:d.cases.length,firstMargin:fmt(winner.scenarios[d.key].value-x.scenarios[d.key].value)}});
  let changes=[];for(let [i,z] of x.scenarios.invest.r.rows.entries()){let before=m.rows[i];if(!before)continue;if(before.k!==z.k||before.d!==z.d||before.f!==z.f){changes.push({name:z.name,build:z.build,fromSP:before.spread,toSP:z.spread,ko:[before.k,z.k],live:[before.d,z.d],order:[before.f,z.f]})}}
  let difference= x===best?null:[...m.rows].map((z,i)=>({delta:z.score-best.scenarios.main.r.rows[i].score,z,top:best.scenarios.main.r.rows[i]})).sort((a,b)=>b.delta-a.delta);
  x.r.panelReview={preferredMode:m.modeLabel,activationModes:m.modes,label:panelCatalog().find(p=>p.id===pid).label,panelId:pid,weights:weight,variant,rank,selected:summarize(m),full:summarize(full),reviewed:finals.length,screened:shortlist.length,total:rows.length,strong:sorted.slice(0,2).map(evidence),weak:sorted.slice(-2).reverse().map(evidence),sensitivity,investmentChanges:changes.slice(0,4),unchangedInvestments:m.rows.filter((z,i)=>x.scenarios.invest.r.rows[i].spread===z.spread).length,stableTop:sensitivity.slice(1,-1).every(q=>q.sameTop),structural:x.r.score,overall:fmt(x.scenarios.main.value),gains:difference?.filter(q=>q.delta>0).slice(0,2).map(q=>({name:q.z.name,build:q.z.build,ko:[q.top.k,q.z.k],live:[q.top.d,q.z.d],routes:[q.top.f,q.z.f]}))||[],losses:difference?.filter(q=>q.delta<0).slice(-2).map(q=>({name:q.z.name,build:q.z.build,ko:[q.top.k,q.z.k],live:[q.top.d,q.z.d],routes:[q.top.f,q.z.f]}))||[]}
 }
 return ordered.map(x=>x.r);
}
export function scoutShortPanel(roster,opts){
 let cases=panelCases(opts.panelId||DEFAULT_PANEL,opts.panelVariant||'primary'),groups=[...new Map(cases.map(c=>[c.name,c])).values()],sample=groups.filter((c,i)=>[0,Math.floor(groups.length/3),Math.floor(2*groups.length/3),groups.length-1].includes(i));
 const out=new Map();for(let x of roster){let r=assessBenchmarkRoster({slots:[x.p]},sample,opts.weights||'balanced');out.set(x.k,r.rows.map(z=>z.score))}return out
}
export function validatePanelOptions(o){return panelCatalog().some(p=>p.id===(o.panelId||DEFAULT_PANEL))&&Object.hasOwn(panelSettings().weights,o.weights||'balanced')&&Object.hasOwn(panelSettings().variants,o.panelVariant||'primary')}
