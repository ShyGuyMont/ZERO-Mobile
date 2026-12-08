import {constructTeams} from './genesis05.mjs';
import {reviewEvolution} from './evolution05.mjs';
export function runSearch(kind,team,options,notify){let last=0,phase='';const onProgress=s=>{let now=Date.now();if(s.phase!==phase||now-last>=100||s.completed===s.total){last=now;phase=s.phase;notify({phase:String(s.phase||'Evaluating candidates'),completed:Number(s.completed)||0,total:Number(s.total)||0,...(s.interim11?{interim11:s.interim11}:{})})}};onProgress({phase:'Preparing the search',completed:0,total:0});
if(kind==='genesis')return constructTeams(team,{...options,onProgress});
if(kind==='evolution')return reviewEvolution(team,{...options,onProgress});
throw Error('Unknown search type.');}
