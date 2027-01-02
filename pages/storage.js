// GitHub Pages runs independently of the authenticated Worker. No cloud records or secrets are included.
const api=(()=>{
 let dbPromise, modelLoad;
 const tables=["documents","reports","preferences"];
 const getDB=()=>dbPromise??=new Promise((resolve,reject)=>{
  const req=indexedDB.open("trace-pages-v1:"+new URL(".",location.href).pathname,1);
  req.onupgradeneeded=()=>tables.forEach(name=>req.result.createObjectStore(name));
  req.onerror=()=>reject(Error("Allow site storage to use this workspace."));
  req.onsuccess=()=>resolve(req.result);
 });
 async function transaction(name,action,write=false){
  const db=await getDB();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(name,write?"readwrite":"readonly");
   const request=action(tx.objectStore(name));
   tx.oncomplete=()=>resolve(request.result);
   tx.onabort=()=>reject(Error("Could not access browser storage. Check available space and try again."));
  });
 }
 const list=name=>transaction(name,s=>s.getAll());
 const get=(name,key)=>transaction(name,s=>s.get(key));
 const put=(name,key,item)=>transaction(name,s=>s.put(item,key),true);
 const recent=async()=> (await list("documents")).sort((a,b)=>b.updated.localeCompare(a.updated));
 async function analyze(body){
  const t=clean(body.text),kind=body.kind;
  if(!t||body.text.length>100000)throw Error("Enter up to 100,000 characters.");
  if(["detector","checker"].includes(kind)&&count(t)<5)throw Error("Enter at least five words to run a check.");
  let result;
  if(kind==="checker"){
   modelLoad??=fetch("./reader/reference-model.json").then(r=>{
    if(!r.ok)throw Error("Unable to load the reference index. Try again.");
    return r.json();
   }).catch(e=>{modelLoad=null;throw e});
   referenceModel=await modelLoad;
   const saved=body.useLibrary?(await recent()).filter(x=>x.id!==body.documentId).slice(0,8):[];
   result=await checkSources(t,{online:body.online},saved);
  }else if(kind==="detector")result=detectStyle(t);
  else if(kind==="humanizer")result=improve(t,body.mode||"Academic");
  else if(kind==="study")result=practice(t,body.tool,body.mode,body.size);
  if(!result)throw Error("Add words or numbers before running this tool.");
  const name=clean(body.name,160)||({detector:"AI detection report",checker:"Plagiarism verification",study:body.tool,humanizer:"Writing improvement"})[kind];
  const id=uid();
  await put("reports",id,{id,name,kind,document_id:body.documentId||null,payload:result,created:now(),bookmarked:false});
  return {id,...result};
 }
 return async function localAPI(path,method="GET",body={}){
  const [,table,key]=path.split("/");
  if(path==="/workspace"&&method==="GET"){
   const [docs,reports,preferences]=await Promise.all([recent(),list("reports"),get("preferences","user")]);
   return {user:{name:"Local workspace",email:"Saved in this browser"},documents:docs.map(({content,...d})=>({...d,characters:content.length})),reports:reports.sort((a,b)=>b.created.localeCompare(a.created)),preferences:preferences||{},sessions:[]};
  }
  if(path==="/analyze"&&method==="POST")return analyze(body);
  if(path==="/preferences"&&method==="POST"){await put("preferences","user",body);return {ok:true}}
  if(path==="/privacy/delete"&&method==="POST"&&body.confirm===true){
   await Promise.all(tables.map(name=>transaction(name,s=>s.clear(),true)));return {ok:true};
  }
  if(table==="documents"&&method==="POST"){
   const content=clean(body.content,180000);
   if(!content||body.content.length>180000)throw Error("Save documents of up to 180,000 characters.");
   const id=uid(),created=now();
   await put(table,id,{id,created,updated:created,content,format:body.format||"TEXT",category:body.category||"Other",name:clean(body.name,160)||"Untitled document"});
   return {id};
  }
  if(["documents","reports"].includes(table)&&key){
   const record=await get(table,key);
   if(!record)throw Error("This item is no longer saved in this browser.");
   if(method==="GET")return record;
   if(method==="DELETE"){await transaction(table,s=>s.delete(key),true);return {ok:true}}
   if(method==="PATCH"){
    if(table==="documents"){
     record.name=clean(body.name,160)||record.name;record.category=clean(body.category,50)||record.category;record.updated=now();
    }else if(typeof body.bookmarked==="boolean")record.bookmarked=body.bookmarked;
    else if(!validateReview(record.payload,body))throw Error("Invalid review.");
    await put(table,key,record);return record.payload?{id:key,...record.payload}:{ok:true};
   }
  }
  throw Error("This action is unavailable in the browser edition.");
 };
})();
