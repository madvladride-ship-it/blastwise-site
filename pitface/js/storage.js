(function(root){
  "use strict";
  let db=null;
  const memory={workspace:new Map(),reports:new Map()};
  function open(){
    return new Promise(resolve=>{
      if(!root.indexedDB){resolve(false);return;}
      try{
        const req=indexedDB.open("blastwise-pitface-v2",1);
        req.onupgradeneeded=()=>{
          const d=req.result;
          for(const name of ["workspace","reports"])if(!d.objectStoreNames.contains(name))d.createObjectStore(name);
        };
        req.onsuccess=()=>{db=req.result;db.onversionchange=()=>{db.close();db=null;};resolve(true);};
        req.onerror=()=>resolve(false);
        req.onblocked=()=>resolve(false);
      }catch{resolve(false);}
    });
  }
  function operation(store,mode,fn,fallback){
    if(!db)return Promise.resolve(fallback());
    return new Promise((resolve,reject)=>{
      try{
        const tx=db.transaction(store,mode),request=fn(tx.objectStore(store));
        let result;
        if(request)request.onsuccess=()=>{result=request.result;};
        tx.oncomplete=()=>resolve(result);
        tx.onerror=()=>reject(tx.error||new Error("Ошибка хранения."));
        tx.onabort=()=>reject(tx.error||new Error("Операция отменена."));
      }catch(e){reject(e);}
    });
  }
  const api={
    open,
    get persistent(){return !!db;},
    get:(s,k)=>operation(s,"readonly",o=>o.get(k),()=>memory[s].get(k)),
    all:s=>operation(s,"readonly",o=>o.getAll(),()=>[...memory[s].values()]),
    put:(s,k,v)=>operation(s,"readwrite",o=>o.put(v,k),()=>{memory[s].set(k,structuredClone(v));return k;}),
    remove:(s,k)=>operation(s,"readwrite",o=>o.delete(k),()=>memory[s].delete(k))
  };
  root.PitFaceStore=api;
})(globalThis);
