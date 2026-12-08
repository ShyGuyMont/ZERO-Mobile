import {getSpecies,natures,items,species} from './dex.mjs';
import {stat} from './engine.mjs';
import {moveDex} from './profiles.mjs';
import {weights07} from './data/weight07.mjs';

// Explicit allowlists keep variable-power, per-hit and post-hit mechanics out
// of this adapter until each is implemented. Data availability is not support.
const list=s=>s.split('|');
const set=s=>new Set(list(s));
const allowed=set('Accelerock|Acid Spray|Aerial Ace|Air Cutter|Air Slash|Alluring Voice|Ancient Power|Apple Acid|Aqua Cutter|Aqua Jet|Aqua Step|Aqua Tail|Armor Cannon|Aura Sphere|Bite|Bitter Blade|Blast Burn|Blaze Kick|Blizzard|Body Slam|Boomburst|Brave Bird|Breaking Swipe|Brutal Swing|Bug Buzz|Bulldoze|Bullet Punch|Charge Beam|Chilling Water|Clanging Scales|Clear Smog|Close Combat|Cross Chop|Cross Poison|Crunch|Dark Pulse|Dazzling Gleam|Discharge|Double-Edge|Draco Meteor|Dragon Claw|Dragon Hammer|Dragon Pulse|Dragon Rush|Dragon Tail|Drain Punch|Draining Kiss|Drill Peck|Drill Run|Earth Power|Earthquake|Electroweb|Energy Ball|Extreme Speed|Extrasensory|Fake Out|Fairy Wind|Fire Blast|Fire Fang|Fire Punch|Flamethrower|Flare Blitz|Flash Cannon|Focus Blast|Force Palm|Freeze-Dry|Frost Breath|Giga Drain|Giga Impact|Glaive Rush|Glaciate|Grassy Glide|Gunk Shot|Head Smash|Headlong Rush|Heat Wave|High Horsepower|Horn Leech|Hurricane|Hydro Cannon|Hydro Pump|Hyper Beam|Hyper Voice|Ice Beam|Ice Fang|Ice Hammer|Ice Punch|Ice Shard|Ice Spinner|Icicle Crash|Icy Wind|Iron Head|Iron Tail|Leaf Blade|Leaf Storm|Leafage|Leech Life|Liquidation|Low Sweep|Lunge|Luster Purge|Mach Punch|Make It Rain|Megahorn|Meteor Mash|Misty Explosion|Moonblast|Moongeist Beam|Mud Shot|Muddy Water|Mystical Fire|Night Slash|Overheat|Petal Blizzard|Play Rough|Poison Fang|Poison Jab|Power Gem|Power Whip|Psybeam|Psychic|Psychic Fangs|Psycho Cut|Psyshock|Quick Attack|Razor Leaf|Rock Slide|Rock Tomb|Rock Throw|Scald|Scorching Sands|Seed Bomb|Shadow Ball|Shadow Claw|Shadow Sneak|Signal Beam|Sludge|Sludge Bomb|Sludge Wave|Snarl|Spark|Spirit Break|Steel Beam|Steel Wing|Stomping Tantrum|Stone Edge|Stored Power|Storm Throw|Strange Steam|Strength|Superpower|Surf|Swift|Take Down|Thunder|Thunder Fang|Thunder Punch|Thunder Shock|Thunderbolt|Trailblaze|Tri Attack|Trop Kick|U-turn|Vacuum Wave|Volt Switch|Water Gun|Water Pulse|Waterfall|Wave Crash|Wild Charge|Wing Attack|Wood Hammer|X-Scissor|Zen Headbutt');
// These have effects beyond the audited branches, even when numeric BP exists.
for(const m of ['Misty Explosion','Moongeist Beam','Psychic Fangs','Stored Power'])allowed.delete(m);
for(const m of list('Rising Voltage|Expanding Force|Knock Off|Dragon Energy|Water Spout|Eruption|First Impression|Flip Turn|Dire Claw|Kowtow Cleave|Throat Chop|Mist Ball|Zap Cannon|Matcha Gotcha|Infestation|Magma Storm|Order Up|Darkest Lariat|Sacred Sword|Acrobatics|Psychic Fangs|Weather Ball|Facade'))allowed.add(m);

allowed.add('Feint');
const massMoves=set('Grass Knot|Low Kick|Heavy Slam|Heat Crash');
const charged=set('Electro Shot|Solar Beam|Solar Blade|Phantom Force');
for(const m of [...massMoves,...charged,...list('Body Press|Last Respects|Rage Fist|Sucker Punch|Volt Tackle|Round|Bitter Malice|Thunderous Kick|Breaking Swipe|Disarming Voice')])allowed.add(m);
export const supportedMoves=Object.freeze([...allowed].filter(m=>moveDex[m]&&(moveDex[m].power>0||massMoves.has(m))).sort());
export function weightPower(move,attackerHG,defenderHG){
 if(!(Number.isInteger(defenderHG)&&defenderHG>0))throw Error('Verified target weight is unavailable.');
 if(move==='Grass Knot'||move==='Low Kick')return defenderHG>=2000?120:defenderHG>=1000?100:defenderHG>=500?80:defenderHG>=250?60:defenderHG>=100?40:20;
 if(!massMoves.has(move)||!(Number.isInteger(attackerHG)&&attackerHG>0))throw Error('Verified attacker weight is unavailable.');
 return attackerHG>=5*defenderHG?120:attackerHG>=4*defenderHG?100:attackerHG>=3*defenderHG?80:attackerHG>=2*defenderHG?60:40;
}
function effectiveWeight(b){const d=weights07[b.s.name.replaceAll("'","’")];if(!d)return null;return Math.max(1,Math.floor(d*(b.a==='Heavy Metal'?2:b.a==='Light Metal'?.5:1)))}
const supported=new Set(supportedMoves);
const chart={
 Normal:['','Rock Steel','Ghost'],Fire:['Grass Ice Bug Steel','Fire Water Rock Dragon',''],
 Water:['Fire Ground Rock','Water Grass Dragon',''],Electric:['Water Flying','Electric Grass Dragon','Ground'],
 Grass:['Water Ground Rock','Fire Grass Poison Flying Bug Dragon Steel',''],Ice:['Grass Ground Flying Dragon','Fire Water Ice Steel',''],
 Fighting:['Normal Ice Rock Dark Steel','Poison Flying Psychic Bug Fairy','Ghost'],Poison:['Grass Fairy','Poison Ground Rock Ghost','Steel'],
 Ground:['Fire Electric Poison Rock Steel','Grass Bug','Flying'],Flying:['Grass Fighting Bug','Electric Rock Steel',''],
 Psychic:['Fighting Poison','Psychic Steel','Dark'],Bug:['Grass Psychic Dark','Fire Fighting Poison Flying Ghost Steel Fairy',''],
 Rock:['Fire Ice Flying Bug','Fighting Ground Steel',''],Ghost:['Psychic Ghost','Dark','Normal'],
 Dragon:['Dragon','Steel','Fairy'],Dark:['Psychic Ghost','Fighting Dark Fairy',''],
 Steel:['Ice Rock Fairy','Fire Water Electric Steel',''],Fairy:['Fighting Dragon Dark','Fire Poison Steel','']};
export function effectiveness(type,types){
 if(!Object.hasOwn(chart,type)||!Array.isArray(types)||!types.length||types.some(t=>!Object.hasOwn(chart,t)))return null;
 const [weak,resist,immune]=chart[type].map(s=>s.split(' '));
 return types.reduce((x,t)=>x*(immune.includes(t)?0:weak.includes(t)?2:resist.includes(t)?0.5:1),1);
}
const idx=['hp','atk','def','spa','spd','spe'];
const ngr='Hardy Lonely Brave Adamant Naughty Bold Docile Relaxed Impish Lax Timid Hasty Serious Jolly Naive Modest Mild Quiet Bashful Rash Calm Gentle Sassy Careful Quirky'.split(' ');
const natStats=['atk','def','spe','spa','spd'];
const nature=(n,k)=>{const i=ngr.indexOf(n);if(i<0)throw Error('Unknown nature.');return 1+((natStats[Math.floor(i/5)]===k?1:0)-(natStats[i%5]===k?1:0))/10;};
function raw(p,k){
 const sp=getSpecies(p?.name); if(!sp)throw Error('Species is missing from the M-D snapshot.');
 if(!Array.isArray(p.sp)||p.sp.length!==6||p.sp.some(x=>!Number.isInteger(x)||x<0||x>32)||p.sp.reduce((x,y)=>x+y,0)>66)throw Error('Invalid Champions investment.');
 return stat(sp.baseStats[k],p.sp[idx.indexOf(k)],nature(p.nature,k),k==='hp');
}
export function speed(p){try{return raw(p,'spe')}catch{return null}}
const floor=Math.floor,round=(x,m)=>floor((x*m+2047)/4096), chain=(a,b)=>floor((a*b+2048)/4096);
const modified=(x,mods)=>Math.max(1,round(x,mods.reduce(chain,4096)));
const staged=(x,s)=>floor(x*(2+Math.max(0,s))/(2+Math.max(0,-s)));
const validStage=s=>Number.isInteger(s)&&s>=-6&&s<=6;
const weather=['None','Sun','Rain','Snow','Sand'],terrain=['None','Electric','Grassy','Misty','Psychic'];
const itemType={'Black Belt':'Fighting','Black Glasses':'Dark',Charcoal:'Fire','Dragon Fang':'Dragon','Hard Stone':'Rock',Magnet:'Electric','Metal Coat':'Steel','Miracle Seed':'Grass','Mystic Water':'Water','Never-Melt Ice':'Ice','Poison Barb':'Poison','Sharp Beak':'Flying','Silk Scarf':'Normal','Silver Powder':'Bug','Soft Sand':'Ground','Spell Tag':'Ghost','Twisted Spoon':'Psychic'};
const resistType={'Occa Berry':'Fire','Passho Berry':'Water','Wacan Berry':'Electric','Rindo Berry':'Grass','Yache Berry':'Ice','Chople Berry':'Fighting','Kebia Berry':'Poison','Shuca Berry':'Ground','Coba Berry':'Flying','Payapa Berry':'Psychic','Tanga Berry':'Bug','Charti Berry':'Rock','Kasib Berry':'Ghost','Haban Berry':'Dragon','Colbur Berry':'Dark','Babiri Berry':'Steel','Chilan Berry':'Normal','Roseli Berry':'Fairy'};
itemType['Fairy Feather']='Fairy';
export function resistBerryActivated(item,type,eff,ability=''){return ability!=='Unnerve'&&resistType[item]===type&&(eff>1||type==='Normal')}
export const resistBerryItems=Object.freeze(Object.keys(resistType));
const seeds={'Grassy Seed':'Grassy','Misty Seed':'Misty','Electric Seed':'Electric','Psychic Seed':'Psychic'};
const itemOK=set('None|Life Orb|Choice Specs|Choice Band|Choice Scarf|Assault Vest|Air Balloon|Expert Belt|Focus Sash|Sitrus Berry|Oran Berry|Lum Berry|Chesto Berry|Babiri Berry|Leftovers|Light Clay|Icy Rock|Smooth Rock|Damp Rock|Heat Rock|Clear Amulet|White Herb|Mental Herb|Covert Cloak|Weakness Policy|Protective Pads|Rocky Helmet|Shell Bell|Flame Orb|Toxic Orb|Red Card|Eject Button|Eject Pack|Safety Goggles|Terrain Extender|Normal Gem|Muscle Band|Wise Glasses');
const stones=new Set(species.filter(p=>/Mega(?: |$|-)/i.test(p.name)).map(p=>p.requiredItem).filter(Boolean));
for(const x of [...Object.keys(itemType),...Object.keys(resistType),...Object.keys(seeds)])itemOK.add(x);
const abilityOK=set("Adaptability|Aerilate|Armor Tail|Battle Armor|Blaze|Chlorophyll|Clear Body|Cloud Nine|Competitive|Costar|Defiant|Drought|Drizzle|Electric Surge|Flame Body|Flash Fire|Friend Guard|Gale Wings|Good as Gold|Grassy Surge|Guts|Heatproof|Huge Power|Ice Body|Inner Focus|Intimidate|Justified|Levitate|Lightning Rod|Liquid Voice|Magic Bounce|Magic Guard|Multiscale|Natural Cure|Oblivious|Overcoat|Overgrow|Pixilate|Poison Heal|Poison Point|Pressure|Psychic Surge|Pure Power|Purifying Salt|Rough Skin|Sand Rush|Sand Stream|Sand Veil|Sap Sipper|Scrappy|Shell Armor|Slush Rush|Snow Cloak|Snow Warning|Solar Power|Soundproof|Stamina|Static|Storm Drain|Sturdy|Swarm|Swift Swim|Synchronize|Technician|Thermal Exchange|Thick Fat|Torrent|Transistor|Unaware|Volt Absorb|Water Absorb|Water Bubble|Water Compaction|Water Veil|White Smoke|Vital Spirit|Regenerator|Unnerve|Tough Claws|Dragon's Maw|Tangled Feet|Steadfast|Synchronize|Refrigerate|Dragonize|Sand Force|Fairy Aura|Berserk|Steam Engine|Armor Tail|Cursed Body|Damp|Early Bird|Healer|Hyper Cutter|Own Tempo|Infiltrator|Poison Touch|Sticky Hold|Trace|Intrepid Sword");
// Copied abilities, partner triggers, and unmatched contact metadata need state.
abilityOK.delete('Trace');abilityOK.delete('Intrepid Sword');
for(const a of list('Unburden|Surge Surfer|Prankster|Shadow Tag|Contrary|Sharpness|No Guard|Hospitality|Illusion|Earth Eater|Bulletproof|Iron Fist|Strong Jaw|Filter|Solid Rock|Sniper|Moxie|Punk Rock|Steely Spirit|Water Veil|Screen Cleaner|Infiltrator'))abilityOK.add(a);
abilityOK.delete('Screen Cleaner'); // This would alter requested screen state on entry.
for(const a of list('Flower Veil|Sheer Force|Toxic Boost|Rock Head|Light Metal|Heavy Metal|Special Order'))abilityOK.add(a);
itemOK.add('Wide Lens');
// Explicit positives and negatives. Unclassified moves on a Sheer Force attacker stop here.
const sheerBoost=set('Heat Wave|Earth Power|Ancient Power|Bitter Malice|Fire Blast|Flamethrower|Flash Cannon|Rock Slide|Body Slam|Iron Head|Thunderbolt|Ice Beam|Shadow Ball|Sludge Bomb|Sludge Wave|Scald|Poison Jab|Iron Tail|Zen Headbutt|Crunch|Fire Fang|Thunder Fang|Ice Fang|Earth Power|Psychic|Muddy Water|Scorching Sands|Icy Wind|Electroweb|Play Rough|Acid Spray|Electro Shot|Order Up|Liquidation|Rock Tomb|Bulldoze|Air Slash|Waterfall|Volt Tackle|Fake Out|Moonblast|Breaking Swipe');
const sheerPlain=set('Feint|Beat Up|Earthquake|Stone Edge|Heavy Slam|Heat Crash|Low Kick|Body Press|Grass Knot|Dragon Claw|Rock Throw|Eruption|Overheat|Make It Rain|Close Combat|Superpower|Head Smash|Solar Beam|Solar Blade|Last Respects|Rage Fist|Knock Off|Facade|Sucker Punch|Giga Impact|Hyper Beam|High Horsepower|Stomping Tantrum|Double-Edge|Take Down|Water Spout|Dazzling Gleam|Hyper Voice|Round|Draco Meteor|Glaive Rush');
const slowFree=set('Chlorophyll|Swift Swim|Sand Rush|Slush Rush');
const imm={ 'Flash Fire':'Fire','Volt Absorb':'Electric','Lightning Rod':'Electric','Water Absorb':'Water','Storm Drain':'Water','Sap Sipper':'Grass'};
const ate={Aerilate:'Flying',Pixilate:'Fairy',Refrigerate:'Ice',Dragonize:'Dragon'};
const pinch={Blaze:'Fire',Torrent:'Water',Overgrow:'Grass',Swarm:'Bug'};
const sound=set('Hyper Voice|Boomburst|Snarl|Clanging Scales|Alluring Voice|Bug Buzz');
// Only listed moves are reviewed for contact when Tough Claws is active.
const contactYes=set('Aerial Ace|Aqua Jet|Aqua Step|Aqua Tail|Bite|Bitter Blade|Blaze Kick|Body Slam|Brave Bird|Breaking Swipe|Brutal Swing|Bullet Punch|Close Combat|Cross Chop|Cross Poison|Crunch|Double-Edge|Dragon Claw|Dragon Hammer|Dragon Rush|Dragon Tail|Drain Punch|Draining Kiss|Drill Peck|Drill Run|Extreme Speed|Fake Out|Fire Fang|Fire Punch|Flare Blitz|Force Palm|Glaive Rush|Head Smash|Headlong Rush|High Horsepower|Horn Leech|Ice Fang|Ice Hammer|Ice Punch|Ice Spinner|Iron Head|Iron Tail|Leaf Blade|Leech Life|Liquidation|Low Sweep|Lunge|Mach Punch|Megahorn|Meteor Mash|Night Slash|Play Rough|Poison Fang|Poison Jab|Power Whip|Quick Attack|Shadow Claw|Shadow Sneak|Spark|Spirit Break|Steel Wing|Stomping Tantrum|Storm Throw|Strength|Superpower|Take Down|Thunder Fang|Thunder Punch|Trailblaze|Trop Kick|U-turn|Waterfall|Wave Crash|Wild Charge|Wing Attack|Wood Hammer|X-Scissor|Zen Headbutt');
const contactNo=set('Earthquake|Bulldoze|Ice Shard|Icicle Crash|Rock Slide|Stone Edge|Seed Bomb|Gunk Shot|Earth Power|Make It Rain|Shadow Ball|Flash Cannon|Thunderbolt|Electroweb|Heat Wave|Hyper Voice|Moonblast|Blizzard|Ice Beam|Aura Sphere|Flamethrower|Hydro Pump|Water Pulse|Dazzling Gleam|Psychic|Psyshock|Sludge Bomb|Draco Meteor|Icy Wind|Hurricane|Air Slash|Surf');
function load(p) {
 const s=getSpecies(p?.name); if(!s)throw Error('Unknown species or form.');
 raw(p,'hp'); if(!natures.includes(p.nature))throw Error('Choose a nature.');
 const a=p.ability||((s.abilities.length===1)?s.abilities[0]:'');
 if(!a||!s.abilities.includes(a))throw Error('Choose a native ability for '+s.name+'.');
 const item=p.item||'None';
 if(s.requiredItem && item!==s.requiredItem)throw Error(s.name+' requires '+s.requiredItem+'.');
 if(item!=='None'&&!items.includes(item))throw Error('Item is outside the M-D snapshot: '+item);
 // Base form holding its own stone is still in the pre-Mega stat profile.
 const stone = stones.has(item);
 if(!itemOK.has(item)&&!stone)throw Error('Unsupported held item: '+item+'.');
 if(!abilityOK.has(a))throw Error('Unsupported ability: '+a+'.');
 if(p.extra?.length)throw Error('Set has unmodeled battle fields.');
 return {s,a,item};
}
export function effectiveSpeedRange(p,field={}){
 try {const b=load(p),f={weather:'None',terrain:'None',tailwind:false,paralyzed:false,unburden:false,speedStage:0,...field};
 if(!validStage(f.speedStage)||!weather.includes(f.weather)||!terrain.includes(f.terrain)||['tailwind','paralyzed','unburden'].some(k=>typeof f[k]!=='boolean'))return null;
 let v=staged(raw(p,'spe'),f.speedStage),m=[];
 if(slowFree.has(b.a)&&({Chlorophyll:'Sun','Swift Swim':'Rain','Sand Rush':'Sand','Slush Rush':'Snow'})[b.a]===f.weather)m.push(8192);
 if(b.a==='Surge Surfer'&&f.terrain==='Electric'||b.a==='Unburden'&&f.unburden&&b.item==='None')m.push(8192);
 if(seeds[b.item]===f.terrain)return null; // The held item/Speed state must be resolved first.
 if(b.item==='Choice Scarf')m.push(6144);
 const beforeWind=modified(v,m);
 if(f.tailwind)m.push(8192);
 v=modified(v,m);const reference=Math.max(1,f.paralyzed?floor(v/2):v);
 // The alternate is a sensitivity model for rounding paralysis before Tailwind,
 // consistent with PoCham Lab's observed 374 at +1, not a cartridge rule.
 const alternate=b.item==='Choice Scarf'&&f.tailwind&&f.paralyzed?Math.max(1,2*floor(beforeWind/2)):reference;
 const min=Math.min(reference,alternate),max=Math.max(reference,alternate),uncertain=min!==max;
 return {min,max,reference,uncertain,reason:uncertain?'Scarf, paralysis and Tailwind rounding is unresolved on cartridge. Modeled Speed '+min+'–'+max+'.':''};
 }catch{return null}
}
// Scalar compatibility reference. Decisions use the bounded or exact-only API.
export function effectiveSpeed(p,field={}){return effectiveSpeedRange(p,field)?.reference??null}
export function exactSpeed(p,field={}){const x=effectiveSpeedRange(p,field);return x&&!x.uncertain?x.reference:null}
export function compareSpeedRanges(a,b,room=false){
 if(!a||!b||![a.min,a.max,b.min,b.max].every(Number.isFinite)||a.min>a.max||b.min>b.max)return 'unresolved';
 if(a.min===a.max&&b.min===b.max&&a.min===b.min)return 'tie';
 if(a.min>b.max)return room?'second':'first';if(a.max<b.min)return room?'first':'second';return 'unresolved';
}
const fieldDefaults={weather:'None',terrain:'None',spread:true,veil:false,reflect:false,lightScreen:false,helpingHand:false,friendGuard:false,critical:false,chip:0,attackerChip:0,attackStage:0,defenseStage:0,burned:false,previousMoveFailed:false,glaiveRush:false,flashFire:false,lowHP:false,firstTurn:true,alliesFainted:0,priorHits:0,userDefenseStage:0,partnerRound:false,chargeReady:false,poisoned:false,targetAttacks:false};
function compute(attacker,defender,moveName,field,strike=false,partyPower=null){
 for(const k of Object.keys(field))if(!Object.hasOwn(fieldDefaults,k))throw Error('Unsupported field condition: '+k);
 const f={...fieldDefaults,...field};
 for(const [k,v] of Object.entries(fieldDefaults))if(typeof f[k]!==typeof v)throw Error('Invalid field value: '+k);
 if(!terrain.includes(f.terrain)||!weather.includes(f.weather)||!validStage(f.attackStage)||!validStage(f.defenseStage))throw Error('Invalid field or stage.');
 const A=load(attacker),D=load(defender),m=moveDex[moveName];
 if(!m||(!supported.has(moveName)&&!(strike&&(moveName==="Dual Wingbeat"||moveName==="Twin Beam"))&&!(moveName==="Beat Up"&&partyPower!=null)))throw Error(m?.category==='Status'?'Status move has no direct damage roll.':'Move mechanics are not audited for '+moveName+'.');
 if(!A.s.learnset.includes(moveName))throw Error(A.s.name+' cannot learn '+moveName+' in this snapshot.');
 const physical=m.category==='Physical', special=m.category==='Special';
 if(!physical&&!special)throw Error('Unknown move category.');
 if(!(m.power>0)&&!massMoves.has(moveName)&&partyPower==null)throw Error('Unsupported base power.');
 if(!validStage(f.userDefenseStage)||!Number.isInteger(f.alliesFainted)||f.alliesFainted<0||f.alliesFainted>3||!Number.isInteger(f.priorHits)||f.priorHits<0||f.priorHits>6)throw Error('History must use 0–3 fainted allies, 0–6 prior hits and a legal Defense stage.');
 if(f.burned&&f.poisoned)throw Error('A Pokémon cannot be burned and poisoned at once.');
 if(f.poisoned&&(A.s.types.includes('Steel')||A.s.types.includes('Poison')))throw Error('Poison on this type requires an unmodeled source.');
 const maxHP=raw(defender,'hp');
 if(!Number.isInteger(f.chip)||f.chip<0||f.chip>=maxHP)throw Error('Prior damage must leave at least 1 HP.');
 const maxA=raw(attacker,'hp');
 if(!Number.isInteger(f.attackerChip)||f.attackerChip<0||f.attackerChip>=maxA)throw Error('Attacker chip must leave at least 1 HP.');
 const hp=maxHP-f.chip, fullA=!f.lowHP&&f.attackerChip===0, pinchA=f.lowHP||(maxA-f.attackerChip)*3<=maxA;
 const grounded=b=>!b.s.types.includes('Flying')&&b.a!=='Levitate'&&b.item!=='Air Balloon';
 const w=A.a==='Cloud Nine'||D.a==='Cloud Nine'?'None':f.weather;
 if(seeds[A.item]===f.terrain||seeds[D.item]===f.terrain)throw Error('Resolve the terrain seed first: remove the consumed item and enter the resulting stage.');
 if(f.burned&&(A.s.types.includes('Fire')||['Thermal Exchange','Water Veil','Water Bubble'].includes(A.a)))throw Error('This attacker cannot be burned.');
 const baseType=moveName==='Weather Ball'?({Sun:'Fire',Rain:'Water',Sand:'Rock',Snow:'Ice'})[w]||'Normal':m.type;
 const convert=baseType==='Normal'&&ate[A.a];
 const type=A.a==='Liquid Voice'&&m.flags?.sound?'Water':convert||baseType;
 const dp=moveName==='Psyshock'||physical,as=moveName==='Body Press'?'def':physical?'atk':'spa',ds=dp?'def':'spd';
 const expanding=moveName==='Expanding Force'&&grounded(A)&&f.terrain==='Psychic';
 const hitSpread=f.spread&&(expanding||['spread-foes','spread-all'].includes(m.targets)&&moveName!=='Expanding Force');
 const crit=!['Battle Armor','Shell Armor'].includes(D.a)&&(f.critical||['Frost Breath','Storm Throw'].includes(moveName));
 const priority=(m.priority||0)+(moveName==='Grassy Glide'&&f.terrain==='Grassy'&&grounded(A)?1:0)+(A.a==='Gale Wings'&&type==='Flying'&&fullA?1:0);
 let eff=D.s.types.reduce((v,t)=>v*(moveName==='Freeze-Dry'&&t==='Water'?2:A.a==='Scrappy'&&['Fighting','Normal'].includes(type)&&t==='Ghost'?1:effectiveness(type,[t])),1);
 let why='';
 if(!eff)why='type immunity';
 if((type==='Ground'&&!grounded(D))||D.a==='Earth Eater'&&type==='Ground'||imm[D.a]===type||D.a==='Soundproof'&&m.flags?.sound||D.a==='Bulletproof'&&m.flags?.bullet)why='defensive immunity';
 if(priority>0&&(D.a==='Armor Tail'||f.terrain==='Psychic'&&grounded(D)))why='priority blocked';
 if(['Fake Out','First Impression'].includes(moveName)&&!f.firstTurn)why=moveName+' unavailable after first turn';
 if(moveName==='Sucker Punch'&&!Object.hasOwn(field,'targetAttacks'))throw Error('Sucker Punch needs the target action: is a damaging move pending?');
 if(moveName==='Sucker Punch'&&!f.targetAttacks)why='target has no pending damaging move';
 if(charged.has(moveName)&&!f.chargeReady&&!(moveName==='Electro Shot'&&w==='Rain')&&!(['Solar Beam','Solar Blade'].includes(moveName)&&w==='Sun'))throw Error(moveName+' requires a previous charge turn, or qualifying weather when applicable.');
 let power=partyPower??m.power;
 if(massMoves.has(moveName))power=weightPower(moveName,effectiveWeight(A),effectiveWeight(D));
 if(moveName==='Last Respects')power=50*(1+f.alliesFainted);
 if(moveName==='Rage Fist')power=50*(1+f.priorHits);
 if(moveName==='Round'&&f.partnerRound)power*=2;
 if(moveName==='Stomping Tantrum'&&f.previousMoveFailed)power*=2;
 if(moveName==='Weather Ball'&&w!=='None'||moveName==='Acrobatics'&&A.item==='None')power*=2;
 if(moveName==='Rising Voltage'&&f.terrain==='Electric'&&grounded(D))power*=2;
 if(['Dragon Energy','Water Spout','Eruption'].includes(moveName)){
 if(f.lowHP&&(maxA-f.attackerChip)*3>maxA)throw Error('This HP-based move requires exact attacker chip instead of an unspecified low-HP toggle.');
 power=Math.max(1,floor(150*(maxA-f.attackerChip)/maxA));
 }
 let bp=[],at=[],df=[],fin=[];
 if(moveName==='Facade'&&(f.burned||f.poisoned))bp.push(8192);
 else if(expanding||moveName==='Knock Off'&&D.item!=='None'&&!species.some(p=>p.num===D.s.num&&p.requiredItem===D.item))bp.push(6144);
 else if(['Solar Beam','Solar Blade'].includes(moveName)&&['Rain','Snow','Sand'].includes(w))bp.push(2048);
 if(f.helpingHand)bp.push(6144);
 if(grounded(A)&&({Electric:'Electric',Grassy:'Grass',Psychic:'Psychic'})[f.terrain]===type)bp.push(5325);
 if(grounded(D)&&(f.terrain==='Misty'&&type==='Dragon'||f.terrain==='Grassy'&&['Earthquake','Bulldoze'].includes(moveName)))bp.push(2048);
 if(A.a==='Technician'&&power<=60||A.a==='Strong Jaw'&&m.flags?.bite||A.a==='Sharpness'&&m.flags?.slicing||A.a==='Steely Spirit'&&type==='Steel')bp.push(6144);
 if(A.a==='Toxic Boost'&&f.poisoned&&physical)bp.push(8192);
 if(type==='Fairy'&&(A.a==='Fairy Aura'||D.a==='Fairy Aura'))bp.push(5448);
 if(A.a==='Tough Claws'){
 if(typeof m.flags?.contact!=='boolean'&&!contactYes.has(moveName)&&!contactNo.has(moveName))throw Error('Contact classification not audited for '+moveName+'.');
 if(m.flags?.contact??contactYes.has(moveName))bp.push(5325);
 }
 if(A.a==='Sand Force'&&w==='Sand'&&['Rock','Ground','Steel'].includes(type))bp.push(5325);
 if(A.a==='Punk Rock'&&m.flags?.sound)bp.push(5325);
 if(A.a==='Sheer Force'){if(sheerBoost.has(moveName))bp.push(5325);else if(!sheerPlain.has(moveName))throw Error('Sheer Force interaction has not been verified for '+moveName+'.')}
 if(convert)bp.push(4915);
 if(A.a==='Iron Fist'&&m.flags?.punch)bp.push(4915);
 if(A.item==='Normal Gem'&&type==='Normal')bp.push(5325);
 else if(itemType[A.item]===type)bp.push(4915);
 else if(physical&&A.item==='Muscle Band'||special&&A.item==='Wise Glasses')bp.push(4505);
 if(A.a==='Solar Power'&&special&&w==='Sun'||A.a==='Guts'&&(f.burned||f.poisoned)&&physical||pinch[A.a]===type&&pinchA||A.a==='Flash Fire'&&type==='Fire'&&f.flashFire||A.a==="Dragon's Maw"&&type==='Dragon')at.push(6144);
 else if(A.a==='Transistor'&&type==='Electric')at.push(5325);
 else if((A.a==='Huge Power'||A.a==='Pure Power')&&physical||A.a==='Water Bubble'&&type==='Water')at.push(8192);
 if(D.a==='Thick Fat'&&['Fire','Ice'].includes(type)||['Heatproof','Water Bubble'].includes(D.a)&&type==='Fire'||D.a==='Purifying Salt'&&type==='Ghost')at.push(2048);
 if(physical&&A.item==='Choice Band'||special&&A.item==='Choice Specs')at.push(6144);
 if(D.item==='Assault Vest'&&!dp)df.push(6144);
 let stage=as==='def'?f.userDefenseStage:f.attackStage;
 // A supplied stage is the resolved stage; otherwise assume Special Order's entry boost.
 if(A.a==='Special Order'&&as==='spa'&&!Object.hasOwn(field,'attackStage'))stage=1;
 if(moveName==='Electro Shot'&&!f.chargeReady&&w==='Rain')stage=Math.min(6,stage+(A.a==='Contrary'?-1:1));
 stage=Math.max(-6,stage);
 let a=staged(raw(attacker,as),D.a==='Unaware'?0:crit?Math.max(0,stage):stage);
 let d=staged(raw(defender,ds),A.a==='Unaware'||['Darkest Lariat','Sacred Sword'].includes(moveName)?0:crit?Math.min(0,f.defenseStage):f.defenseStage);
 if(w==='Snow'&&dp&&D.s.types.includes('Ice')||w==='Sand'&&!dp&&D.s.types.includes('Rock'))d=round(d,6144);
 a=modified(a,at);d=modified(d,df);power=modified(power,bp);
 let base=floor(floor(22*power*a/d)/50)+2;
 if(hitSpread)base=round(base,3072);
 if(w==='Sun'&&type==='Fire'||w==='Rain'&&type==='Water')base=round(base,6144);
 else if(w==='Sun'&&type==='Water'||w==='Rain'&&type==='Fire')base=round(base,2048);
 if(f.glaiveRush)base*=2;
 if(crit)base=floor(base*1.5);
 if(!crit&&moveName!=='Psychic Fangs'&&A.a!=='Infiltrator'&&(f.veil||f.reflect&&physical||f.lightScreen&&special))fin.push(2732);
 if(crit&&A.a==='Sniper')fin.push(6144);
 if(D.a==='Multiscale'&&hp===maxHP)fin.push(2048);
 if(D.a==='Punk Rock'&&m.flags?.sound)fin.push(2048);
 if(['Filter','Solid Rock'].includes(D.a)&&eff>1)fin.push(3072);
 if(f.friendGuard)fin.push(3072);
 if(A.item==='Expert Belt'&&eff>1)fin.push(4915);
 else if(A.item==='Life Orb')fin.push(5324);
 if(resistBerryActivated(D.item,type,eff,A.a))fin.push(2048);
 const stab=A.s.types.includes(type)?A.a==='Adaptability'?8192:6144:4096,final=fin.reduce(chain,4096);
 const rolls=Array.from({length:16},(_,i)=>{
 if(why)return 0;
 let val=floor(round(floor(base*(85+i)/100),stab)*eff);
 if(f.burned&&physical&&A.a!=='Guts'&&moveName!=='Facade')val=floor(val/2);
 return Math.max(1,round(val,final));
 });
 const endure=hp===maxHP&&(D.a==='Sturdy'||D.item==='Focus Sash');
 const ko=endure?0:rolls.filter(x=>x>=hp).length*6.25;
 const assumptions=[A.s.name+' ('+A.a+', '+A.item+') vs '+D.s.name+' ('+D.a+', '+D.item+')',type+' '+m.category+', '+power+' effective BP',as.toUpperCase()+' '+a+' / '+ds.toUpperCase()+' '+d,hitSpread?'multiple targets':'one target','weather '+w+', terrain '+f.terrain,'target '+hp+'/'+maxHP+' HP', 'entry effects already resolved; weather, terrain and stages as selected',...Object.keys(f).filter(k=>f[k]!==fieldDefaults[k]).map(k=>k+' '+f[k]),why||'16 equally likely rolls if the move lands',endure?'Survival protection at full HP; raw rolls shown':'no full-HP survival protection','No turn-end recovery or secondary effects.'].join(' · ');
 let accuracy=m.accuracy;
 if(['Hurricane','Thunder'].includes(moveName)&&['Sun','Rain'].includes(w))accuracy=w==='Rain'?null:50;
 if(w==='Snow'&&moveName==='Blizzard'||f.glaiveRush||A.a==='No Guard'||D.a==='No Guard')accuracy=null;
 if(accuracy!=null){let accMod=4096;if(w==='Snow'&&D.a==='Snow Cloak'||w==='Sand'&&D.a==='Sand Veil')accMod=chain(accMod,3277);if(A.item==='Wide Lens')accMod=chain(accMod,4505);accuracy=Math.min(100,round(accuracy,accMod));}
 const history=moveName==='Last Respects'?'Fainted allies: '+f.alliesFainted+'.':moveName==='Rage Fist'?'Earlier hits on this attacker: '+f.priorHits+'.':moveName==='Body Press'?'Offense uses Defense at stage '+f.userDefenseStage+'.':moveName==='Round'?'Partner already used Round: '+f.partnerRound+'.':moveName==='Electro Shot'?'Net SpA stage on this hit: '+stage+'.':A.a==='Special Order'?'Resolved Special Order SpA stage: '+stage+'.':'';
 const condition=massMoves.has(moveName)?'Active target weight '+effectiveWeight(D)/10+' kg; resulting base power '+weightPower(moveName,effectiveWeight(A),effectiveWeight(D))+'.':history;
 return {ok:/** @type {const} */ (true),rolls,min:rolls[0],max:rolls[15],hp,maxHP,ko,survival:100-ko,assumptions:assumptions+(condition?' '+condition:''),type,effectiveness:eff,priority,accuracy,blocked:why,condition};
}
export function calcHit(attacker,defender,moveName,field={}){if(moveName==='Beat Up')return {ok:/** @type {const} */ (false),reason:'Beat Up requires the eligible party members. See the roster-based matchup bounds.'};try{return compute(attacker,defender,moveName,field)}catch(e){return {ok:/** @type {const} */ (false),reason:e.message}}}
// No invented probabilities for history or opponent choice. Return the conservative
// scenario for the requested direction. All alternatives are individually inspectable.
// Each strike uses the move user's Attack and the participating member's entry
// species base Attack. In battle the contributor's current transformed stats do not apply.
function entrySpecies(name){const s=getSpecies(name);if(!s)throw Error('Unrecognized Beat Up contributor.');return s.requiredItem?getSpecies(s.showdownName.replace(/-Mega.*$/i,'')):s}
export function beatUpPower(name){const s=entrySpecies(name);if(!s)throw Error('Missing entry species.');return 5+Math.floor(s.baseStats.atk/10)}
function partyCheck(attacker,party,max){
 if(!Array.isArray(party)||!party.length||party.length>max)throw Error('Declare one to '+max+' party species.');
 const members=party.map(entrySpecies),self=entrySpecies(attacker.name);
 if(new Set(members.map(s=>s.num)).size!==members.length||!members.some(s=>s.num===self.num))throw Error('The Beat Up party must contain the user exactly once and obey Species Clause.');
 return members;
}
export function calcBeatUp(attacker,defender,eligible,field={}){
 try{
 if(field.critical)throw Error('Per-strike critical selections are outside the Beat Up model.');
 const party=partyCheck(attacker,eligible,4);
 if(party.length>1&&(['Stamina','Multiscale','Cotton Down','Gooey','Tangling Hair','Cursed Body'].includes(defender.ability)||['Sitrus Berry','Oran Berry','Colbur Berry','Kee Berry','Maranga Berry','Enigma Berry'].includes(defender.item)))throw Error('This target has an unreviewed between-strike interaction for Beat Up.');
 const parts=party.map(s=>compute(attacker,defender,'Beat Up',field,false,beatUpPower(s.name))),base=parts[0];
 let counts=new Map([[0,1]]);
 for(const hit of parts){const next=new Map();for(const [n,k] of counts)for(const d of hit.rolls)next.set(n+d,(next.get(n+d)||0)+k);counts=next}
 const paths=16**parts.length,distribution=[...counts].sort((a,b)=>a[0]-b[0]),min=distribution[0][0],max=distribution.at(-1)[0];
 const ko=parts.length===1?base.ko:distribution.reduce((a,[damage,n])=>a+(damage>=base.hp?n:0),0)*100/paths;
 const condition=party.length+' eligible participant'+(party.length===1?'':'s')+' ('+party.map(s=>s.name+' '+beatUpPower(s.name)+' BP').join(', ')+'). '+paths+' equally likely combinations of independent noncritical damage rolls, conditional on the move hitting.';
 return {...base,min,max,ko,survival:100-ko,rolls:undefined,distribution,paths,condition,assumptions:condition+' Raw cumulative damage before the HP cap. KO accounts for Focus Sash and Sturdy at full HP. No assigned odds for party selection.'}
 }catch(e){return {ok:/** @type {const} */ (false),reason:e.message}}
}
// With stable per-hit damage, any additional contributor adds a nonnegative
// independent roll. The exact weakest/strongest distributions are attainable.
export function beatUpEnvelope(attacker,defender,roster,field={},direction='outgoing'){
 try{if(!['outgoing','incoming'].includes(direction))throw Error('Unknown party envelope direction.');
 if(!Array.isArray(roster)||roster.length!==6)throw Error('A complete six-species roster is required to bound unknown party selection.');
 const party=partyCheck(attacker,roster,6),self=entrySpecies(attacker.name),others=party.filter(s=>s.num!==self.num).sort((a,b)=>beatUpPower(b.name)-beatUpPower(a.name)).slice(0,3);
 const low=calcBeatUp(attacker,defender,[self.name],field),high=calcBeatUp(attacker,defender,[self.name,...others.map(s=>s.name)],field);
 if(low.ok===false)return low;
 if(high.ok===false)return high;
 const result=direction==='outgoing'?low:high;
 return {...result,envelope:[low,high].map(r=>({state:r.condition,min:r.min,max:r.max,ko:r.ko})),condition:'Eligible allies are unknown. For this roster the user alone gives '+low.min+'-'+low.max+' HP; the strongest eligible group gives '+high.min+'-'+high.max+' HP. '+direction+' uses the '+(direction==='outgoing'?'lower':'upper')+' endpoint. No party probabilities assumed.'};
 }catch(e){return {ok:/** @type {const} */ (false),reason:e.message}}
}
export function calcEnvelope(attacker,defender,moveName,field={},direction='outgoing'){
 if(!['incoming','outgoing'].includes(direction))return {ok:/** @type {const} */ (false),reason:'Unknown envelope direction.'};
 if(charged.has(moveName)&&!Object.hasOwn(field,'chargeReady')){
  const w=[attacker?.ability,defender?.ability].includes('Cloud Nine')?'None':field.weather||'None';
  const instant=(moveName==='Electro Shot'&&w==='Rain')||(['Solar Beam','Solar Blade'].includes(moveName)&&w==='Sun');
  if(!instant){
   // field.attackStage is the pre-charge stage in the unknown-phase envelope.
   // A caller who knows the resolved stage uses chargeReady:true instead.
   /** @type {Record<string,any>} */ const f={...field,chargeReady:true};
   if(moveName==='Electro Shot'){
    const initial=Object.hasOwn(field,'attackStage')?field.attackStage:0;
    if(!validStage(initial))return {ok:/** @type {const} */ (false),reason:'Invalid starting stage for Electro Shot.'};
    f.attackStage=Math.max(-6,Math.min(6,initial+(attacker?.ability==='Contrary'?-1:1)));
   }
   const hit=calcHit(attacker,defender,moveName,f);if(hit.ok===false)return hit;
   const empty={...hit,rolls:Array(16).fill(0),min:0,max:0,ko:0,survival:100,blocked:'charging without a hit'};
   const phase=direction==='incoming'?hit:empty,note='Unknown charge phase. Starting the move deals 0 HP this action; release deals '+hit.min+'–'+hit.max+' HP under the selected field'+(moveName==='Electro Shot'?' at SpA stage '+f.attackStage:'')+'. '+direction+' uses the '+(direction==='incoming'?'release':'charging')+' case. No phase probabilities or intervening actions assumed.';
   return {...phase,envelope:[{state:{charge:'start'},min:0,max:0,ko:0},{state:{charge:'release'},min:hit.min,max:hit.max,ko:hit.ko}],condition:note,assumptions:note+' '+hit.assumptions};
  }
 }
 const choices=[],put=(key,values)=>{if(!Object.hasOwn(field,key))choices.push([key,values])};
 if(moveName==='Last Respects')put('alliesFainted',[0,1,2,3]);
 if(moveName==='Rage Fist')put('priorHits',[0,1,2,3,4,5,6]);
 if(moveName==='Sucker Punch')put('targetAttacks',[false,true]);
 if(moveName==='Round')put('partnerRound',[false,true]);
 if(attacker?.ability==='Toxic Boost'&&attacker.item==='Toxic Orb'&&!field.burned)put('poisoned',[false,true]);
 if(!choices.length)return calcHit(attacker,defender,moveName,field);
 let states=[{}];for(const [key,vs] of choices)states=states.flatMap(o=>vs.map(v=>({...o,[key]:v})));
 const valid=[];for(const state of states){
   const r=calcHit(attacker,defender,moveName,{...field,...state});
   if(r.ok===false)return r;
   valid.push({state,r});
 }
 const sign=direction==='incoming'?-1:1;valid.sort((a,b)=>sign*(a.r.ko-b.r.ko||a.r.min-b.r.min||a.r.max-b.r.max));
 const top=valid[0],range=valid.map(x=>({state:x.state,min:x.r.min,max:x.r.max,ko:x.r.ko}));
 return {...top.r,envelope:range,condition:'Multiple battle states checked; '+direction+' uses the '+(sign===1?'lowest':'highest')+' damage case ('+Object.entries(top.state).map(([k,v])=>k+'='+v).join(', ')+'). '+(top.r.condition||'')};
}
export const coverageRegistry=Object.freeze({moves:supportedMoves,items:Object.freeze(items.filter(i=>itemOK.has(i)||stones.has(i))),abilities:Object.freeze([...abilityOK].filter(a=>species.some(p=>p.abilities.includes(a))).sort()),partyMoves:Object.freeze(['Beat Up']),version:'2026.12.08.8',scope:'reviewed one-hit interactions, not all game mechanics'});

export function boardStrike(a,d,m,f){try{return compute(a,d,m,f,true)}catch(e){return {ok:/** @type {const} */ (false),reason:e.message}}}
