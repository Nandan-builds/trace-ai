const now=()=>new Date().toISOString();
const uid=()=>crypto.randomUUID();
const words=t=>(String(t).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]);
const sentences=t=>String(t).replace(/\r/g,"").split(/\n+|(?<=[.!?])\s+(?=[\p{Lu}\p{N}“"‘(])/u).map(s=>s.trim()).filter(Boolean);
const uniq=a=>[...new Set(a)];
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
const clean=(s,n=100000)=>String(s??"").trim().slice(0,n);
const count=t=>words(t).length;
const normal=t=>words(t).join(" ");
const overlap=(a,b)=>{
 const aw=words(a),bw=words(b),n=5;
 const set=new Set();for(let i=0;i<=bw.length-n;i++)set.add(bw.slice(i,i+n).join(" "));
 const hits=new Set();for(let i=0;i<=aw.length-n;i++)if(set.has(aw.slice(i,i+n).join(" ")))for(let j=i;j<i+n;j++)hits.add(j);
 if(aw.length&&aw.length<n&&normal(a)===normal(b))aw.forEach((_,i)=>hits.add(i));
 return aw.length?Math.round(100*hits.size/aw.length):0;
};
const cosine=(a,b)=>{
 const x=Object.create(null),y=Object.create(null);for(const w of words(a))x[w]=(x[w]||0)+1;for(const w of words(b))y[w]=(y[w]||0)+1;
 let dot=0,xx=0,yy=0;for(const k of Object.keys(x)){dot+=x[k]*(y[k]||0);xx+=x[k]**2}for(const v of Object.values(y))yy+=v*v;
 return xx&&yy?Math.round(100*dot/Math.sqrt(xx*yy)):0;
};
function investigate(text,sources){
 const out=[];const ts=sentences(text).slice(0,250);const covered=new Set();
 for(const src of sources){
  const ss=sentences(src.content).slice(0,500);const evidence=[];const index=new Map();ss.forEach((s,i)=>uniq(words(s)).forEach(w=>{if(w.length<2)return;let a=index.get(w)||[];a.push(i);index.set(w,a)}));
  ts.forEach((s,i)=>{let top=null;const candidates=new Map();for(const w of uniq(words(s))){for(const j of index.get(w)||[])candidates.set(j,(candidates.get(j)||0)+1)}const relevant=[...candidates].sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>ss[x[0]]);for(const other of relevant){const exact=overlap(s,other),lexical=cosine(s,other);if(count(s)<4||count(other)<4)continue;const score=Math.max(exact,lexical);if(!top||score>top.score)top={passage:s,sourcePassage:other,exact,lexical,score,index:i};}
  if(top&&(top.exact>=35||top.lexical>=70)){evidence.push(top);if(top.exact>=35)covered.add(i)}});
  const direct=overlap(text,src.content),lexical=cosine(text,src.content);
  out.push({title:src.name,direct,lexical,evidence:evidence.slice(0,30),sourceId:src.id||null,url:src.url||null,access:src.access||"User-provided text"});
 }
 const lengths=ts.map(count);const mean=lengths.reduce((s,x)=>s+x,0)/(lengths.length||1),sd=Math.sqrt(lengths.reduce((s,x)=>s+(x-mean)**2,0)/(lengths.length||1));
 // Aggregate direct coverage with union of five-word shingles across all supplied sources.
 const bw=new Set();for(const src of sources){const w=words(src.content);for(let i=0;i<=w.length-5;i++)bw.add(w.slice(i,i+5).join(" "))}
 const aw=words(text),hit=new Set();for(let i=0;i<=aw.length-5;i++)if(bw.has(aw.slice(i,i+5).join(" ")))for(let j=i;j<i+5;j++)hit.add(j);
 const direct=aw.length<5?Math.max(0,...out.map(o=>o.direct)):Math.round(100*hit.size/aw.length);
 return {type:"detector",words:count(text),sentences:ts.length,direct:sources.length?direct:null,lexical:sources.length?Math.max(...out.map(o=>o.lexical)):null,sources:out,pattern:{mean:Math.round(mean*10)/10,variation:Math.round(sd*10)/10,vocabulary:aw.length?Math.round(100*new Set(aw).size/aw.length):0},coverage:sources.length+" text source(s) compared. Passage evidence is limited to the first 250 submitted sentences and first 500 source sentences, with up to 12 lexical candidates per passage. No web-wide index or embedding model is connected.",notes:"Similarity is not plagiarism. Lexical similarity is word-frequency overlap, not semantic meaning or probability of misconduct. Writing patterns are descriptive only, not evidence of AI authorship.",timestamp:now()};
}
function integrity(t){
 const flags=[];const add=(label,n)=>{if(n)flags.push({label,count:n})};
 add("Invisible or directional Unicode characters",(t.match(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g)||[]).length);
 add("Unusual spacing (3+ consecutive spaces)",(t.match(/ {3,}/g)||[]).length);
 add("Repeated character sequences",(t.match(/(.)\1{4,}/g)||[]).length);
 add("Mixed Latin and Cyrillic characters in words",(t.match(/\b(?=[A-Za-zА-Яа-я]*[A-Za-z])(?=[A-Za-zА-Яа-я]*[А-Яа-я])[A-Za-zА-Яа-я]+\b/g)||[]).length);
 return flags;
}
async function checker(t,mode){
 const style=["APA","Harvard","Chicago","IEEE","MLA"].includes(mode)?mode:"APA";
 const found=t.match(/10\.\d{4,9}\/[-._;()/:A-Z0-9]+/gi)||[];
 const dois=uniq(found.map(x=>x.replace(/[.,;)]+$/,"").toLowerCase())).slice(0,12);
 const citations=await Promise.all(dois.map(async doi=>{
 let base={doi,url:"https://doi.org/"+doi,status:"Unverified",title:"",authors:"",year:"",journal:"",note:"Check requires access to Crossref; claim support has not been assessed."};
 try{const r=await fetch("https://api.crossref.org/works/"+encodeURIComponent(doi),{headers:{accept:"application/json"},signal:AbortSignal.timeout(6500)});if(r.status===404)return {...base,status:"Not found in Crossref",note:"Not found in Crossref; this does not establish that the DOI is invalid."};if(!r.ok)return base;
 const m=(await r.json()).message;return {...base,status:"Metadata found",title:m.title?.[0]||"",authors:(m.author||[]).map(a=>[a.given,a.family].filter(Boolean).join(" ")).join(", "),year:m.published?.["date-parts"]?.[0]?.[0]||"",journal:m["container-title"]?.[0]||"",note:"Crossref metadata found. Full-text accessibility and citation-claim alignment not verified."}}catch{return base}
 }));
 for(const c of citations)c.formatted=formatReference(c,style);
 return {type:"checker",words:count(t),audit:references(t,style),citations,duplicates:found.length-uniq(found.map(x=>x.replace(/[.,;)]+$/,"").toLowerCase())).length,flags:integrity(t),timestamp:now(),notes:"Checks cover DOI metadata and text integrity. Citation claim alignment, OCR, and full-text source relationships require configured models and accessible research material."};
}
function improve(t,mode){
 let out=t.replace(/[ \t]+/g," ").replace(/ +([,.;:!?])/g,"$1").replace(/([,;:!?])(?=[A-Za-z])/g,"$1 ").replace(/\b(\w+)\s+\1\b/gi,"$1").replace(/\bi\b/g,"I").replace(/(^|[.!?]\s+)([a-z])/g,(_,a,b)=>a+b.toUpperCase());
 if(["Concise","Simple and Clear","Professional","Academic","Formal","Research Paper Style"].includes(mode)){
 const pairs=[["in order to","to"],["due to the fact that","because"],["at this point in time","now"],["in the event that","if"],["a large number of","many"],["it is important to note that ",""],["with regard to","regarding"],["for the purpose of","for"]];
 for(const [a,b] of pairs)out=out.replace(new RegExp("\\b"+a,"gi"),b);
 }
 if(mode==="Simple and Clear")out=out.replace(/\butilize\b/gi,"use").replace(/\bapproximately\b/gi,"about").replace(/\bcommence\b/gi,"start");
 if(mode==="Concise")out=out.replace(/\b(?:basically|actually|in essence)\s+/gi,"").replace(/\bat the present time\b/gi,"now");
 if(mode==="Formal"||mode==="Research Paper Style")out=out.replace(/\bcan't\b/gi,"cannot").replace(/\bdon't\b/gi,"do not").replace(/\bdoesn't\b/gi,"does not");
 if(mode==="Professional")out=out.replace(/\bplease be advised that\s+/gi,"").replace(/\bprior to\b/gi,"before");
 if(mode==="Research Paper Style")out=out.replace(/\bthe results of the study\b/gi,"the study results");
 out=out.replace(/(^|[.!?]\s+)([a-z])/g,(_,a,b)=>a+b.toUpperCase());
 const originalCites=t.match(/\([^\n)]*\b\d{4}[a-z]?\b[^\n)]*\)|\[\d+(?:[,-]\s*\d+)*\]|10\.\d{4,9}\/[^\s]+/g)||[];
 // If a heuristic alters a citation, reject the transformation rather than silently changing it.
 const preserved=originalCites.every(c=>out.includes(c));if(!preserved)out=t;
 return {type:"humanizer",original:t,improved:out,mode,originalWords:count(t),improvedWords:count(out),citationsPreserved:preserved,changed:out!==t,notes:"Rule-based clarity editing (not an AI rewrite). Review wording before submitting. No detector-evasion claim. No facts or citations generated.",timestamp:now()};
}
function study(t,tool,mode,question){
 const ss=sentences(t),terms=words(t).filter(w=>w.length>=5),freq=Object.create(null);terms.forEach(w=>freq[w]=(freq[w]||0)+1);
 const ranked=ss.map((s,i)=>({s,i,score:words(s).reduce((a,w)=>a+(freq[w]||0),0)/(Math.sqrt(count(s))||1)})).sort((a,b)=>b.score-a.score);
 const take=mode==="Detailed"||mode==="Chapter-wise"?9:mode==="Short"?3:5;
 const key=ranked.slice(0,take).sort((a,b)=>a.i-b.i).map(x=>x.s);
 const result={type:"study",tool,mode,words:count(t),timestamp:now(),notes:"Extractive tools use the supplied text only. No generative model is connected."};
 if(tool==="Flashcards"||tool==="Quiz Generator"){
  const cards=ranked.filter(x=>count(x.s)>5).slice(0,8).map(x=>{let w=words(x.s).filter(w=>w.length>5).sort((a,b)=>(freq[b]||0)-(freq[a]||0))[0];if(!w)return null;return {front:x.s.replace(new RegExp("\\b"+w+"\\b","i"),"_____"),back:w,excerpt:x.s,known:false}}).filter(Boolean);
  if(tool==="Quiz Generator")return {...result,questions:quizFrom(cards,mode,terms)};
  return {...result,cards,known:[]}
 }
 if(tool==="PDF Chat"||tool==="Topic Explainer"){const q=words(question).filter(w=>w.length>2&&!["how","does","the","what","where","when","why","are","can","you","this","which","with"].includes(w));const best=ss.map(s=>({s,score:q.filter(w=>words(s).includes(w)).length})).sort((a,b)=>b.score-a.score).filter(x=>x.score>0).slice(0,mode==="Beginner"?2:mode==="Advanced"?7:4);return {...result,lines:best.map(x=>x.s),notes:"Relevant excerpts only; not a generated answer. Page numbers unavailable for pasted or extracted text."}}
 if(tool==="Notes Generator"||mode==="Chapter-wise")return {...result,sections:structuredNotes(t,mode)};
 if(tool==="Utilities")return {...result,characters:t.length,readingMinutes:Math.ceil(count(t)/200),sentences:ss.length,lines:[]};
 return {...result,lines:key};
}
async function runApi(request,env){
 const url=new URL(request.url),path=url.pathname;
 const owner=request.headers.get("oai-authenticated-user-id");
 if(!owner)return json({error:"Sign in with ChatGPT to use your private workspace."},401);
 const db=env.DB;if(!db)return json({error:"Workspace database is not connected."},503);
 const display=request.headers.get("oai-authenticated-user-full-name")||request.headers.get("oai-authenticated-user-email")||"Researcher";let name=display;try{name=decodeURIComponent(display)}catch{}
 const all=async(sql,...args)=>(await db.prepare(sql).bind(...args).all()).results;
 const write=async(sql,...args)=>db.prepare(sql).bind(...args).run();
 const one=async(sql,...args)=>db.prepare(sql).bind(...args).first();
 const method=request.method;
 if(method!=="GET"&&method!=="HEAD"&&request.headers.get("origin")&&request.headers.get("origin")!==url.origin)return json({error:"Invalid request origin."},403);
 if(path==="/api/workspace"&&method==="GET"){
 const [documents,reports,sessions,prefs]=await Promise.all([all("SELECT id,name,category,format,length(content) AS characters,created,updated FROM documents WHERE owner=? ORDER BY updated DESC",owner),all("SELECT * FROM reports WHERE owner=? ORDER BY created DESC",owner),all("SELECT * FROM sessions WHERE owner=? ORDER BY created DESC",owner),one("SELECT payload FROM preferences WHERE owner=?",owner)]);
 return json({user:{name,email:request.headers.get("oai-authenticated-user-email")||""},documents,reports:reports.map(r=>({...r,payload:JSON.parse(r.payload),owner:undefined})),sessions:sessions.map(s=>({...s,owner:undefined})),preferences:prefs?JSON.parse(prefs.payload):{}});
 }
 let body={};if(["POST","PATCH","DELETE"].includes(method)){if(Number(request.headers.get("content-length")||0)>1500000)return json({error:"Request too large."},413);const raw=await request.text();if(raw.length>1500000)return json({error:"Request too large."},413);try{body=raw?JSON.parse(raw):{}}catch{return json({error:"Invalid JSON."},400)}}
 if(path==="/api/documents"&&method==="POST"){
 const content=clean(body.content,180000),name=clean(body.name,160),format=clean(body.format,12);
 if(String(body.content).length>180000)return json({error:"Save documents of up to 180,000 characters."},413);
 if(!content||!name||!["TXT","PDF","DOCX","TEXT"].includes(format))return json({error:"A supported document and extracted text are required."},400);
 const id=uid();await write("INSERT INTO documents VALUES (?,?,?,?,?,?,?,?)",id,owner,name,clean(body.category,50)||"Other",format,content,now(),now());return json({id});
 }
 if(path.startsWith("/api/documents/")){
 const id=path.split("/").pop(),doc=await one("SELECT * FROM documents WHERE id=? AND owner=?",id,owner);if(!doc)return json({error:"Document not found."},404);
 if(method==="GET")return json({...doc,owner:undefined});
 if(method==="DELETE"){await write("DELETE FROM documents WHERE id=? AND owner=?",id,owner);return json({ok:true})}
 if(method==="PATCH"){await write("UPDATE documents SET name=?,category=?,updated=? WHERE id=? AND owner=?",clean(body.name,160)||doc.name,clean(body.category,50)||doc.category,now(),id,owner);return json({ok:true})}
 }
 if(path==="/api/analyze"&&method==="POST"){
 const t=clean(body.text,100000),kind=clean(body.kind,30);if(!t||!["detector","checker","humanizer","study"].includes(kind))return json({error:"Enter text and select an analysis type."},400);
 if(String(body.text).length>100000||String(body.source||"").length>100000)return json({error:"Use at most 100,000 characters per comparison."},413);
 const recent=await one("SELECT COUNT(*) AS n FROM reports WHERE owner=? AND created>?",owner,new Date(Date.now()-60000).toISOString());
 if(recent.n>=20)return json({error:"Analysis limit reached. Please wait a minute."},429);
 let result;
 if(kind==="detector"){let source=[];if(clean(body.source))source.push({name:"Provided comparison text",content:clean(body.source,100000)});if(body.useLibrary){const rows=await all("SELECT id,name,content FROM documents WHERE owner=? AND id<>? ORDER BY updated DESC LIMIT 8",owner,body.documentId||"");source.push(...rows)}const lookup=clean(body.query,180)?await discover(body.query):null;
 if(lookup)source.push(...lookup.sources);
 result=investigate(t,source);if(lookup)result.coverage=lookup.status+" "+result.coverage}
 if(kind==="checker")result=await checker(t,body.mode);
 if(kind==="humanizer")result=improve(t,clean(body.mode,40)||"Academic");
 if(kind==="study")result=study(t,clean(body.tool,50)||"AI Summarizer",clean(body.mode,40)||"Short",clean(body.question,200));
 if(JSON.stringify(result).length>460000)return json({error:"This report is too large. Split the text into smaller sections."},413);
 const id=uid(),docId=body.documentId&&(await one("SELECT id FROM documents WHERE id=? AND owner=?",body.documentId,owner))?body.documentId:null;
 await write("INSERT INTO reports VALUES (?,?,?,?,?,?,?,0)",id,owner,clean(body.name,160)||({detector:"Similarity investigation",checker:"Reference verification",humanizer:"Writing improvement",study:body.tool||"Study session"}[kind]),kind,docId,JSON.stringify(result),now());return json({id,...result});
 }
 if(path.startsWith("/api/reports/")){
 const id=path.split("/").pop();if(method==="DELETE"){await write("DELETE FROM reports WHERE id=? AND owner=?",id,owner);return json({ok:true})}
 if(method==="PATCH"){
 const row=await one("SELECT payload FROM reports WHERE id=? AND owner=?",id,owner);
 if(!row)return json({error:"Report not found."},404);
 if(typeof body.bookmarked==="boolean"){await write("UPDATE reports SET bookmarked=? WHERE id=? AND owner=?",body.bookmarked?1:0,id,owner);return json({ok:true})}
 const payload=JSON.parse(row.payload);
 if(!validateReview(payload,body))return json({error:"Invalid review."},400);
 const update=await write("UPDATE reports SET payload=? WHERE id=? AND owner=? AND payload=?",JSON.stringify(payload),id,owner,row.payload);
 if(update.meta?.changes===0||update.changes===0)return json({error:"This report has changed. Reopen it to review the latest version."},409);
 return json({id,...payload})}
 }
 if(path==="/api/preferences"&&method==="POST"){if(JSON.stringify(body).length>15000)return json({error:"Preferences exceed storage limit."},400);await write("INSERT INTO preferences(owner,payload) VALUES (?,?) ON CONFLICT(owner) DO UPDATE SET payload=excluded.payload",owner,JSON.stringify(body).slice(0,15000));return json({ok:true})}
 if(path==="/api/sessions"&&method==="POST"){const title=clean(body.title,160);if(!title)return json({error:"Enter a session title."},400);await write("INSERT INTO sessions VALUES (?,?,?,?,?,0,?)",uid(),owner,title,clean(body.subject,100),clean(body.due,30),now());return json({ok:true})}
 if(path.startsWith("/api/sessions/")){const id=path.split("/").pop();if(method==="DELETE"){await write("DELETE FROM sessions WHERE id=? AND owner=?",id,owner);return json({ok:true})}
 if(method==="PATCH"){await write("UPDATE sessions SET done=? WHERE id=? AND owner=?",body.done?1:0,id,owner);return json({ok:true})}}
 if(path==="/api/privacy/delete"&&method==="POST"&&body.confirm===true){await db.batch(["reports","documents","sessions","preferences"].map(table=>db.prepare("DELETE FROM "+table+" WHERE owner=?").bind(owner)));return json({ok:true})}
 return json({error:"Not found."},404);
}
