import {megaInfo} from './genesis-modes07.mjs';
import {getSpecies} from './dex.mjs';
export function phaseSlots(sets,slot=-1){let forced=sets.filter(p=>getSpecies(p?.name)?.requiredItem).length,ambiguous=forced>1&&slot<0,gaps=[];let slots=sets.map((p,i)=>{let info=megaInfo(p),active=getSpecies(p?.name)?.requiredItem;if(i===slot&&info)return {...info.active};if(active&&(ambiguous||slot>=0)){if(info?.inactive)return {...info.inactive};gaps.push(p.name);return {...p,name:''}}return p});return {slots,gaps,ambiguous}}
export const phaseForm=p=>{let m=megaInfo(p);return m?getSpecies(m.mega):null};
