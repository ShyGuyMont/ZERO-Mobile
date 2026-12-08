import {sprites07} from './data/sprites07.mjs';
const pixel=k=>sprites07[k]?'data:image/png;base64,'+sprites07[k]:'';
export const tidy = value => String(value ?? '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
import { records, moveNames, itemNames, abilityNames } from './data/snapshot.mjs';
export const moves=Object.freeze(moveNames), items=Object.freeze(itemNames), abilities=Object.freeze(abilityNames);
export const natures=Object.freeze('Hardy Lonely Brave Adamant Naughty Bold Docile Relaxed Impish Lax Timid Hasty Serious Jolly Naive Modest Mild Quiet Bashful Rash Calm Gentle Sassy Careful Quirky'.split(' ').sort());
export const regulation=Object.freeze({id:'M-D',game:'Pokémon Champions',format:'Ranked doubles',start:'2026-12-02T02:00:00Z',end:'2027-03-03T01:59:00Z',asOf:'2026-12-07',source:'https://news.pokemon-home.com/en/page/878.html',usageSampleSize:null,version:'2026.12.07.1'});
const root='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/';
const keys=['hp','atk','def','spa','spd','spe'];
export const species=Object.freeze(records.map(([name,showdownName,num,image,types,stats,abilities,learnset,requiredItem,battleOnly])=>Object.freeze({name,id:tidy(showdownName),showdownName,num,types,baseStats:Object.fromEntries(keys.map((k,i)=>[k,stats[i]])),abilities,learnset,requiredItem,battleOnly,sprite:image?pixel('pokemon/'+image+'.png'):'',pixelSprite:image?pixel('pokemon/'+image+'.png'):''})));
const byId=new Map(species.flatMap(p=>[[p.id,p],[tidy(p.name),p]]));
export const getSpecies = name => byId.get(tidy(name));
export function itemSprite(name){if(!items.some(i=>tidy(i)===tidy(name)))return '';const path=name.toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-');return pixel('items/'+path+'.png');}

