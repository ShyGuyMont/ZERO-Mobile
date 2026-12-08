let moduleMap;
/** This bootstrap runs inside a private worker. A standalone file cannot share the document import map with its worker. */
async function boot({data}){
 const {kind,team,options,imports,entry}=data;
 try{
 // A classic worker also starts at file://. Import each local module once by data URL.
 // The namespace table shares the large catalog across its different consumers.
 const registry=Object.create(null);Object.defineProperty(globalThis,"__zeroLocalModules",{value:registry});
 async function materialize(k){
   if(registry[k])return registry[k];
   let encoded=imports[k];if(!encoded)throw Error('Missing local search module '+k);
   let src=new TextDecoder().decode(Uint8Array.from(atob(encoded.split(',')[1]),x=>x.charCodeAt(0)));
   const pattern=/\bimport\s*\{([^}]+)\}\s*from\s*(['"])(zero\/[^'"]+)\2\s*;?/g;
   for(let found of src.matchAll(pattern))await materialize(found[3]);
   src=src.replace(pattern,(_,list,q,dep)=>'const {'+list.replace(/\s+as\s+/g,':')+'}=globalThis.__zeroLocalModules['+JSON.stringify(dep)+'];');
   const ns=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(src));registry[k]=ns;return ns;
 }
 let m=imports?await materialize('zero/search-runtime06.mjs'):await import(entry);
 let result=m.runSearch(kind,team,options,x=>self.postMessage({type:'progress',data:x}));self.postMessage({type:'done',data:result});
 }catch(e){self.postMessage({type:'error',data:e.message||String(e)})}
}
export function createSearchJob(kind){
 let worker=null,bootURL='',token=0;
 function cancel(){++token;if(worker)worker.terminate();worker=null;if(bootURL)URL.revokeObjectURL(bootURL);bootURL=''}
 function start(team,options,handlers){cancel();let ticket=token;try{if(typeof Worker==='undefined')throw Error('Background search is unavailable in this browser. Open the downloaded HTML in a current browser.');
 let map=document.querySelector('script[type="importmap"]');if(map&&!moduleMap)moduleMap=JSON.parse(map.textContent).imports;
 worker=new Worker(new URL('./mobile-worker.mjs',import.meta.url),{type:'module'});
 worker.onmessage=({data})=>{if(ticket!==token)return;if(data.type==='progress'){handlers.progress?.(data.data);return}cancel();if(data.type==='done')handlers.done(data.data);else handlers.error(String(data.data))};
 worker.onerror=e=>{if(ticket!==token)return;cancel();handlers.error('The search worker stopped: '+(e.message||'the browser could not load local modules.'))};
 worker.postMessage({kind,team,options,imports:map?moduleMap:null,entry:map?'':new URL('./search-runtime06.mjs',import.meta.url).href});
 }catch(e){cancel();handlers.error(e.message||String(e))}}
 return {start,cancel,get busy(){return worker!==null}}
}

