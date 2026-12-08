const sum=(rows,s)=>rows.filter(r=>r.status===s).length;
export function interpret09(team,individual,rows){
 const groups=new Map(),users=new Map(),targets=new Map();
 let pass=sum(rows,'pass'),fail=sum(rows,'fail'),unknown=rows.length-pass-fail;
 for(const r of rows){let goal=r.plan?.label||r.plan?.objective||'No testable plan',g=groups.get(goal)||[];g.push(r);groups.set(goal,g);
 if(r.status!=='pass'||!r.plan)continue;
 for(let slot of new Set(r.plan.ownSlots)){users.set(slot,(users.get(slot)||0)+1)}
 for(let i of r.plan.ownSlots)for(let j of r.plan.ownSlots)if(i<j)targets.set(i+'/'+j,true)}
 const load=[...users].sort((a,b)=>b[1]-a[1])[0],groupsOut=[...groups].map(([name,a])=>({name,total:a.length,pass:sum(a,'pass'),fail:sum(a,'fail'),unknown:a.filter(x=>!['pass','fail'].includes(x.status)).length}));
 const dependency=load?team.slots[load[0]].name+' appears in '+load[1]+' of '+pass+' demonstrated openings. '+(load[1]===pass?'Every tested success used this member. Test an alternative before assuming the route survives its absence.':'Preparing a second lead preserves additional options.'):'No opening was demonstrated across all tested replies. Dependence on a particular teammate cannot yet be inferred.';
 let grade=individual?.overallAssessment,solo=grade?.eligible?grade.label:'withheld';
 return {pass,fail,unknown,total:rows.length,coverage:rows.length?(pass+fail)/rows.length:null,groups:groupsOut,dependency,distinctPairs:targets.size,
 headline:!rows.length?'No expanded opening panel has been evaluated.':pass?'Your team demonstrated '+pass+' opening'+(pass===1?'':'s')+' across the tested replies.':fail?'The tested openings include a response that denies their goal.':'There is too little resolved evidence to judge this team’s openings.',
 summary:'Individual build assessment: '+solo+'. '+(fail?fail+' sampled openings had a counterexample. ':'')+(unknown?unknown+' cases remain unresolved. ':'')+'The two panels measure different things, so ZERO withholds a combined grade.',
 method:'Each row counts once. A pass requires the same allied declaration to meet its own objective across the specified opposing replies. The goal can be pressure, establishment or protection. A failure describes the tested opening. It does not eliminate every possible alternative. Missing evaluations stay in the denominator. Teams are not ranked by the mix of goals the search happened to test.'}
}

