/** ZERO calculation kernel 1.0.0. Level 50, one hit, both participants already on the field. */
const floor = Math.floor;
const roundDownHalf = (x, m) => floor((x * m + 2047) / 4096);
const chain = (a,b) => floor((a*b + 2048) / 4096);
function int(x,min,max,label) {
  if (!Number.isInteger(x) || x<min || x>max) throw new RangeError(label+' must be an integer from '+min+' to '+max);
  return x;
}
export function stat(base,sp=0,nature=1,hp=false) {
  int(base,1,255,'Base stat'); int(sp,0,32,'Stat points');
  if (![0.9,1,1.1].includes(nature)) throw new RangeError('Invalid nature multiplier');
  return hp ? base+75+sp : floor((base+20+sp)*Math.round(10*nature)/10);
}
/** Resolved hit inputs. Weather is a move-specific multiplier, screen is the applicable doubles screen. */
export function rollsFor({power,attack,defense,spread=false,weather=1,critical=false,stab=true,effectiveness=1,screen=false,lifeOrb=false,friendGuard=false,helpingHand=false}) {
  if (!attack || !defense || !power) throw new RangeError('Attack, defense and power are required');
  const bp=helpingHand ? roundDownHalf(power,6144) : power;
  let base=floor(floor(22*bp*attack/defense)/50)+2;
  if (spread) base=roundDownHalf(base,3072);
  base=roundDownHalf(base,weather*4096);
  if (critical) base=floor(base*1.5);
  let mod=4096;
  if (screen&&!critical) mod=chain(mod,2732);
  if (friendGuard) mod=chain(mod,3072);
  if (lifeOrb) mod=chain(mod,5324);
  return Array.from({length:16},(_,i)=>{
    let d=floor(base*(85+i)/100);
    if (stab) d=roundDownHalf(d,6144);
    if (effectiveness===0) return 0;
    return Math.max(1,roundDownHalf(floor(d*effectiveness),mod));
  });
}
const defaults={spaSP:32,hpSP:0,spdSP:0,chip:0,nature:1.1,spdNature:1,item:'None',veil:false,spread:true,critical:false,helpingHand:false,friendGuard:false,stage:0};
export function calculate(options={}) {
  for(const k of Object.keys(options)) if (!(k in defaults)) throw new Error('Unsupported matchup setting: '+k);
  const o={...defaults,...options};
  if (!['None','Life Orb','Choice Specs'].includes(o.item)) throw new Error('Unsupported item: '+o.item);
  for(const k of ['veil','spread','critical','helpingHand','friendGuard']) if (typeof o[k]!=='boolean') throw new Error('Invalid toggle: '+k);
  int(o.stage,-6,6,'SpA stage');
  const maxHP=stat(115,o.hpSP,1,true);
  const hp=maxHP-int(o.chip,0,maxHP-1,'Prior damage');
  const spa=stat(133,o.spaSP,o.nature), spd=stat(101,o.spdSP,o.spdNature);
  const s=o.critical?Math.max(o.stage,0):o.stage;
  let attack=floor(spa*Math.max(2,2+s)/Math.max(2,2-s));
  if(o.item==='Choice Specs') attack=roundDownHalf(attack,6144);
  const rolls=rollsFor({power:120,attack,defense:spd,spread:o.spread,screen:o.veil,lifeOrb:o.item==='Life Orb',critical:o.critical,helpingHand:o.helpingHand,friendGuard:o.friendGuard,effectiveness:2});
  const ko=rolls.filter(d=>d>=hp).length*6.25;
  const assumptions=[
    'Lv. 50 • Gholdengo (Good as Gold) → Mega Baxcalibur (Thermal Exchange, Baxcalibrite)',
    'Make It Rain • 120 BP, Steel, 1.5× STAB, 2× weakness',
    o.spaSP+' SpA SP × '+o.nature+' nature, '+spa+' SpA before stage '+o.stage+' and '+o.item,
    o.hpSP+' HP / '+o.spdSP+' SpD SP × '+o.spdNature+' SpD nature, '+spd+' SpD, '+hp+'/'+maxHP+' HP',
    (o.spread?'two opposing targets':'one remaining target')+', '+(o.veil?'Veil active':'no screen')+', '+(o.critical?'critical':'noncritical')+', '+(o.helpingHand?'Helping Hand':'no Helping Hand')+', '+(o.friendGuard?'Friend Guard':'no Friend Guard'),
    'One landed hit. No prior Glaive Rush vulnerability or other modifiers. Accuracy 95%. KO and survival exclude misses.'
  ].join(' · ');
  return {rolls,min:rolls[0],max:rolls[15],hp,maxHP,ko,survival:100-ko,assumptions,options:o};
}
export function scenarios(options={}) {
  /** @type {Array<[string,Partial<typeof defaults>]>} */
  const rows=[
    ['Baseline',{}],['Aurora Veil',{veil:true}],['Life Orb',{item:'Life Orb'}],
    ['Life Orb + Veil',{item:'Life Orb',veil:true}],['Choice Specs + Veil',{item:'Choice Specs',veil:true}],
    ['One target + Veil',{spread:false,veil:true}],['After Make It Rain',{stage:-2}],
    ['Helping Hand',{helpingHand:true}],['Critical through Veil',{veil:true,critical:true}],
    ['Alternative SpA investment',{spaSP:options.spaSP===16?32:16}],
    ['After additional chip',{chip:Math.min((options.chip??0)+20,stat(115,options.hpSP??0,1,true)-1)}]
  ];
  return rows.map(([name,overrides])=>({name,classification:'Hypothetical',...calculate({...options,...overrides})}));
}
