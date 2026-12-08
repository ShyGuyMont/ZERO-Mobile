import {calcHit,effectiveSpeedRange,compareSpeedRanges} from './general.mjs';
import {moveDex} from './profiles.mjs';
import {getSpecies} from './dex.mjs';
// First hit targets the support partner. Second hit is aimed at the protected member.
// Deliberately restricted to fixed-power single hits and stable two-action states.
const simple='Shadow Ball|Thunderbolt|Ice Beam|Moonblast|Dragon Claw|Flash Cannon|Earth Power|Dazzling Gleam|Energy Ball|Dragon Pulse|Psychic|Psyshock|Flamethrower|Ice Shard|Rock Slide|Iron Head|Power Gem|Dark Pulse|Blizzard|Make It Rain|Heat Wave|Waterfall|Aura Sphere|Play Rough|Extreme Speed|Grassy Glide|Scald|Air Slash|Hydro Pump|Draco Meteor'.split('|');
export const supportMoves=(p,first=false)=>(p?.moves||[]).filter(m=>simple.includes(m)&&(!first||moveDex[m].targets==='single'));
const safeAbilities=new Set('Scrappy|Friend Guard|Good as Gold|Thermal Exchange|Ice Body|Snow Warning|Grassy Surge|Transistor|Blaze|Torrent|Liquid Voice|Multiscale|Sturdy|Intimidate|Clear Body|Drought|Drizzle|Sand Stream|Levitate|Overgrow|Inner Focus|Magic Guard|Thick Fat|Battle Armor|Shell Armor|Chlorophyll|Slush Rush|Sand Rush|Swift Swim|Huge Power|Pure Power|Pixilate|Aerilate|Refrigerate|Technician|Sand Veil|Snow Cloak|Defiant|Competitive|Unaware|Psychic Surge|Electric Surge|Vital Spirit|Pressure|Rock Head|Adaptability|Bulletproof|Tough Claws'.split('|'));
const safetyItems=new Set(['','None','Life Orb','Choice Specs','Choice Band','Choice Scarf','Assault Vest','Focus Sash','Sitrus Berry','Leftovers','Wide Lens','Light Clay','Magnet','Rocky Helmet','Mystic Water','Metal Coat','Black Glasses','Miracle Seed']);
// Each defender receives only one scored hit. A resist berry can be consumed on that hit
// without altering the other defender's item state. The redirected partner's final HP is unscored.
for(const berry of 'Occa Passho Wacan Rindo Yache Chople Kebia Shuca Coba Payapa Tanga Charti Kasib Haban Colbur Babiri Chilan Roseli'.split(' '))safetyItems.add(berry+' Berry');
function compatible(a,b){let d=getSpecies(a.name),e=getSpecies(b.name);return d.num!==e.num&&!(d.requiredItem&&e.requiredItem)&&(!a.item||a.item==='None'||a.item!==b.item)}
function hpLeft(p,r,damage){let h=Math.max(0,r.hp-damage);if(!h&&r.hp===r.maxHP&&(p.ability==='Sturdy'||p.item==='Focus Sash'))h=1;if(h>0&&damage>0&&2*h<=r.maxHP&&p.item==='Sitrus Berry')h+=Math.floor(r.maxHP/4);return h}
export function supportLine(first,second,target,partner,m1,m2,f={}){
 const fail=reason=>({ok:false,reason}),actors=[first,second,target,partner];
 if(!actors.every(x=>getSpecies(x?.name)))return fail('Choose four recognized sets.');
 if(!compatible(first,second)||!compatible(target,partner))return fail('Each side must have different species and items and at most one active Mega.');
 if(!actors.every(x=>safeAbilities.has(x.ability)))return fail('An active ability could change this four-member line and has not been reviewed.');
 if(!actors.every(x=>safetyItems.has(x.item)||x.item===getSpecies(x.name).requiredItem))return fail('An active item is outside the reviewed four-member scenario.');
 if(!supportMoves(first,true).includes(m1)||!supportMoves(second).includes(m2))return fail('Equip a reviewed single-target first attack and a reviewed second attack.');
 if(f.follow&&(!partner.moves.includes('Follow Me')||partner.item==='Assault Vest'))return fail('The partner must have an available Follow Me to model active redirection.');
 const fields={weather:f.weather||'None',terrain:f.terrain||'None',veil:!!f.veil,lightScreen:!!f.lightScreen,reflect:!!f.reflect};
 // Wide Lens only adjusts the holder's accuracy. This four-member experiment already
 // conditions on landed moves and never asks the ordinary adapter to calculate its accuracy.
 const landedSet=p=>p.item==='Wide Lens'?{...p,item:''}:p;
 const r=calcHit(landedSet(first),landedSet(partner),m1,{...fields,chip:f.partnerChip||0,spread:false,friendGuard:target.ability==='Friend Guard',attackStage:f.stageFirst||0,defenseStage:f.partnerStage||0,burned:!!f.burnFirst});
 if(!r.ok)return fail(r.reason);if(partner.item==='Sitrus Berry'&&r.hp*2<=r.maxHP)return fail('Resolve the partner’s Sitrus Berry before starting below half HP.');
 const build=up=>calcHit(landedSet(second),landedSet(target),m2,{...fields,spread:up,chip:f.targetChip||0,friendGuard:up&&partner.ability==='Friend Guard',attackStage:f.stageSecond||0,defenseStage:f.targetStage||0,burned:!!f.burnSecond});
 const on=build(true),off=build(false);if(!on.ok||!off.ok)return fail((!on.ok?on:off).reason);
 if(target.item==='Sitrus Berry'&&on.hp*2<=on.maxHP)return fail('Resolve the defender’s Sitrus Berry before starting below half HP.');
 const ranges=[first,second].map((x,i)=>effectiveSpeedRange(landedSet(x),{...fields,tailwind:!!f.tailwind,paralyzed:f['paralyzed'+i]??false,speedStage:f['speedStage'+i]??0})),speeds=ranges.map(z=>z&&!z.uncertain?z.reference:null);
 const cmp=r.priority>off.priority?'first':r.priority<off.priority?'second':compareSpeedRanges(ranges[0],ranges[1],!!f.room);
 if(cmp==='unresolved')return fail('Equal-priority Speed order unresolved: '+ranges.filter(Boolean).map(z=>z.min+'–'+z.max).join(' vs ')+'.');
 if(cmp==='tie')return fail('The attackers speed tie at equal priority. This line requires a determined first attacker.');if(cmp==='second')return fail('The support-targeting move goes second under these conditions. Swap the attackers or resolve the speed control first.');
 // If +2 Follow Me and another move collide on priority, its activation order needs checking.
 if(f.follow&&(r.priority>=2||off.priority>=2))return fail('Follow Me competing at the same or a lower priority is outside this active-redirection scenario.');
 const spread=moveDex[m2].targets==='spread-foes';
 let remaining=[],pHP=[],alive=0,groups=[{weight:0,min:Infinity,max:-Infinity},{weight:0,min:Infinity,max:-Infinity}];
 for(const d of r.rolls){
  let left=hpLeft(partner,r,d),up=left>0;pHP.push(left);if(up)alive++;
  let q=up?on:off,redirected=up&&!!f.follow&&!spread;
  const g=groups[Number(up)];g.weight++;
  for(const hit of q.rolls){let h=redirected?q.hp:hpLeft(target,q,hit);g.min=Math.min(g.min,h);g.max=Math.max(g.max,h);remaining.push(h)}
 }
 return {ok:true,paths:remaining.length,survive:remaining.filter(x=>x>0).length,partnerUp:alive,firstDamage:[r.min,r.max],partnerHP:[Math.min(...pHP),Math.max(...pHP)],final:[Math.min(...remaining),Math.max(...remaining)],hp:on.hp,maxHP:on.maxHP,speeds,
   branches:groups.map((g,i)=>({up:!!i,damage:!!i&&!!f.follow&&!spread?[0,0]:i?[on.min,on.max]:[off.min,off.max],rolls:g.weight,range:g.weight?[g.min,g.max]:null,redirected:!!i&&!!f.follow&&!spread,friendGuard:!!i&&partner.ability==='Friend Guard',spread:!!i&&spread})),
   assumes:'Both chosen attacks connect if aimed at a legal target. No critical hits, random secondary effects, side switches, replacement or intervening action. The reported HP is for the protected member after the second attack; partner HP is measured immediately after the first.'};
}
