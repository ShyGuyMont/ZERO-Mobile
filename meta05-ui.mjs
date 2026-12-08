import {createMetaInspector10} from './meta10-ui.mjs';
import {eventUsage} from './data/md-usage05.mjs';
import {eventUsage07,excludedSheets07} from './data/md-generated07.mjs';
import {observedCompositions} from './profiles.mjs';
import {getSpecies,itemSprite} from './dex.mjs';
import {finalStats} from './competitive.mjs';
export const fullEvents=[...eventUsage,...eventUsage07];
export const sources07=[...fullEvents,...[...new Set(observedCompositions.map(s=>s.event))].filter(n=>!fullEvents.some(e=>e.event===n)).map(event=>{let r=observedCompositions.find(s=>s.event===event);return {event,date:r.date,denominator:r.entrants,source:r.source.split('/player/')[0]+'/standings',entries:[]}})];
const display=p=>getSpecies(p.name)?.name||p.name;
const has=(s,m)=>s.moves.includes(m);
export function rosterClues(sets){
 const clues=[];
 /** @type {Array<[string,(p:any)=>boolean,(p:any)=>boolean]>} */
 const rules=[
 ['Rain',s=>s.ability==='Drizzle'||has(s,'Rain Dance'),s=>s.ability==='Swift Swim'||has(s,'Electro Shot')||has(s,'Weather Ball')],
 ['Sun',s=>s.ability==='Drought'||s.item==='Charizardite Y'||has(s,'Sunny Day'),s=>s.ability==='Chlorophyll'||has(s,'Weather Ball')],
 ['Snow',s=>s.ability==='Snow Warning'||has(s,'Snowscape'),s=>has(s,'Blizzard')||has(s,'Aurora Veil')||s.ability==='Slush Rush'],
 ['Sand',s=>s.ability==='Sand Stream'||s.item==='Tyranitarite'||has(s,'Sandstorm'),s=>s.ability==='Sand Rush'||s.ability==='Sand Force'],
 ['Grassy Terrain',s=>s.ability==='Grassy Surge',s=>s.item==='Grassy Seed'||has(s,'Grassy Glide')],
 ['Psychic Terrain',s=>s.ability==='Psychic Surge',s=>s.item==='Psychic Seed'||has(s,'Expanding Force')],
 ['Commander',s=>s.ability==='Commander',s=>s.name==='Dondozo'],
 ['Redirection',s=>has(s,'Rage Powder')||has(s,'Follow Me'),s=>['Calm Mind','Dragon Dance','Nasty Plot','Trick Room','Clangorous Soul'].some(m=>has(s,m))],
 ['Screen support',s=>has(s,'Light Screen')||has(s,'Reflect')||has(s,'Aurora Veil'),s=>has(s,'Calm Mind')||has(s,'Electro Shot')||has(s,'Dragon Dance')],
 ['Tailwind',s=>has(s,'Tailwind'),s=>has(s,'Dragon Energy')||has(s,'Eruption')||has(s,'Water Spout')],
 ['Trick Room',s=>has(s,'Trick Room'),s=>['Brave','Quiet','Relaxed','Sassy'].includes(s.nature)]];
 for(const [label,source,user]of rules)for(const a of sets.filter(source))for(const b of sets.filter(user))if(a!==b)clues.push({label,source:display(a),user:display(b)});
 return clues;
}
export function registrationComparison(a,b){
 if(a===b||!a?.entries.length||!b?.entries.length)return [];
 let one=new Map(),two=new Map();for(const r of a.entries)one.set(r[0],r);for(const r of b.entries)two.set(r[0],r);
 return [...new Set([...one.keys(),...two.keys()])].map(n=>{let ca=one.get(n)?.[1]||0,cb=two.get(n)?.[1]||0;return {name:n,ca,cb,delta:100*(ca/a.denominator-cb/b.denominator)}}).sort((x,y)=>Math.abs(y.delta)-Math.abs(x.delta)||x.name.localeCompare(y.name));
}
export function createMeta05(options){
 const {refresh,esc,onRoster}=options, inspector=createMetaInspector10(options);
 let event=0,roster=0,other=1,showAll=false,filter='',openCompare=false;
 const option=(v,l,p)=>'<option value="'+esc(String(v))+'" '+(p?'selected':'')+'>'+esc(l)+'</option>',btn=(k,l)=>'<button data-cmd="'+k+'">'+esc(l)+'</button>',img=u=>u?'<img width="32" height="32" alt="" src="'+esc(u)+'">':'';
 const rows=()=>observedCompositions.filter(r=>r.event===sources07[event].event);
 function render(){let e=sources07[event],rs=rows(),r=rs[roster]||rs[0],ex=excludedSheets07.filter(x=>x.event===e.event),v=e.entries.length>0;
 let stats=v?'<p><a target="_blank" rel="noopener" href="'+esc(e.source)+'">Published event metagame</a> · '+e.entries.length+' reported species/form rows · '+e.denominator+' registrations. Pick a second field to see which species have different registration rates.</p>':'<p>Only the sampled team sheets were audited here. No event-wide registration rate is reported. <a target="_blank" rel="noopener" href="'+esc(e.source)+'">Original standings</a></p>';
 if(v){
 let shown=e.entries.filter(z=>!filter||z[0]===filter);stats+='<label class="field">Find a registered Pokémon<select data-w="meta05.filter">'+option('','All registrations',!filter)+e.entries.map(z=>option(z[0],z[0],filter===z[0])).join('')+'</select></label><table><thead><tr><th>Registered Pokémon</th><th>Teams</th><th>Roster share</th></tr></thead><tbody>'+shown.slice(0,showAll?shown.length:8).map(([n,c,p])=>'<tr><td>'+esc(n)+'</td><td>'+c+' / '+e.denominator+'</td><td>'+Number(p).toFixed(2)+'%</td></tr>').join('')+'</tbody></table>'+(!filter?btn('meta05expand',showAll?'Show top eight rows':'Show every reported species'):'');
 let o=fullEvents[other],cmp=registrationComparison(e,o);if(filter)cmp=cmp.filter(z=>z.name===filter);stats+='<details '+(openCompare?'open':'')+'><summary>Compare registration with another tournament</summary><label class="field">Comparison field<select data-w="meta05.other">'+fullEvents.map((s,i)=>i===event?'':option(i,s.event+' · '+s.denominator+' teams',other===i)).join('')+'</select></label><p>Largest absolute differences in roster share. The sign shows how much higher or lower the selected event is. These separate tournament samples do not establish a ladder trend.</p>'+cmp.slice(0,5).map(z=>'<p><b>'+esc(z.name)+'</b> · '+z.ca+'/'+e.denominator+' vs '+z.cb+'/'+o.denominator+' · '+(z.delta>0?'+':'')+z.delta.toFixed(1)+' percentage points</p>').join('')+'</details>';}
 const cl=rosterClues(r.sets);let rosterDetail='<h3>Inspect a published roster</h3><label class="field">Team sheet<select data-w="meta05.roster">'+rs.map((s,i)=>option(i,'Place '+s.place+' · '+s.sets.slice(0,3).map(display).join(' / '),i===roster)).join('')+'</select></label><p><a target="_blank" rel="noopener" href="'+esc(r.source)+'">Original team sheet</a> · '+rs.length+' scouted sheets from '+e.denominator+' entrants. '+esc(r.assumptions)+'</p>'+(cl.length?'<div class="evidence"><b>Partner lines to investigate</b><p>These Pokémon were registered together. Their sets suggest the following possibilities. No lead, action or activation was observed.</p>'+cl.slice(0,6).map(z=>'<p>'+esc(z.label+' · '+z.source+' supporting '+z.user)+'</p>').join('')+'</div>':'<p>No partner interaction matched the current rules. Check the six sets directly.</p>');
 return inspector.render()+'<section class="panel"><div class="eyebrow">PUBLISHED TOURNAMENT DATA · M-D DOUBLES</div><h2>Who appeared at this event?</h2><p>Scout actual rosters and compare tournament fields. Registrations cannot tell you which four entered a game, the chosen leads, or which stone was used.</p><label class="field">Choose an event<select data-w="meta05.event">'+sources07.map((s,i)=>option(i,s.event+' · '+s.date+' · '+s.denominator+' teams',event===i)).join('')+'</select></label>'+stats+rosterDetail+'<div class="cols">'+r.sets.map(s=>'<div class="evidence"><div class="idrow">'+img(getSpecies(s.name)?.pixelSprite)+'<b>'+esc(display(s))+'</b>'+img(itemSprite(s.item))+'</div><p>'+esc(s.item+' · '+s.nature+' · '+(s.ability||'Base ability unreported'))+'</p><small>'+esc(s.moves.join(' / '))+'</small><p>Modeled SP '+s.sp.join('/')+'<br>Level 50 stats '+finalStats(s).join('/')+'<br><small>HP / Atk / Def / SpA / SpD / Spe</small></p></div>').join('')+'</div>'+(onRoster?btn('meta05roster','Scout this opposing composition'):'')+ex.map(x=>'<details><summary>Withheld published sheet · place '+x.place+'</summary><p>'+esc(x.reason)+' <a href="'+esc(x.source)+'" target="_blank" rel="noopener">View the original sheet</a></p></details>').join('')+'</section>'}
 return {render,change(el){if(inspector.change(el))return true;let k=el?.dataset?.w;if(!k?.startsWith('meta05.'))return false;if(k==='meta05.event'){event=+el.value;roster=0;showAll=false;filter='';openCompare=false;if(other===event)other=event===0?1:0}else if(k==='meta05.filter')filter=el.value;else if(k==='meta05.other'){other=+el.value;openCompare=true}else roster=+el.value;refresh();return true},click(k){if(inspector.click(k))return true;if(k==='meta05expand'){showAll=!showAll;refresh();return true}if(k==='meta05roster'){onRoster?.(structuredClone(rows()[roster]));return true}return false}};
}
