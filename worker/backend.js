const now=()=>new Date().toISOString();
const uid=()=>crypto.randomUUID();
const words=t=>(String(t).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]);
const sentences=t=>String(t).replace(/\r/g,"").split(/\n+|(?<=[.!?])\s+(?=[\p{Lu}\p{N}“"‘(])/u).map(s=>s.trim()).filter(Boolean);
const uniq=a=>[...new Set(a)];
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
const clean=(s,n=100000)=>String(s??"").trim().slice(0,n);
const count=t=>words(t).length;
const normal=t=>words(t).join(" ");
// Define the score as coverage so every percentage can be traced to visible passages.
function detectStyle(text){
 const rows=text.split(/(?<=[.!?。！？])(?=\s)|(?<=\n)(?=\S)/u).filter(Boolean).map(part=>{
  const tokens=words(part);
  return {part,n:tokens.length,opening:tokens.slice(0,2).join(" ")};
 });
 const starts=new Map();
 for(const {n,opening} of rows)if(n>=5)starts.set(opening,(starts.get(opening)||0)+1);
 const levels={high:{words:0,count:0},medium:{words:0,count:0},low:{words:0,count:0}};
 const fragments=rows.map(({part,n,opening},i)=>{
  let flags=0;
  if(n>=5){
   if(/\b(furthermore|moreover|in conclusion|in summary|in today's|in the realm of|it is (?:important|essential|crucial) to (?:note|recognize|understand)|delve into|plays? a (?:pivotal|crucial|vital) role|ever[- ]evolving|a wide range of|a testament to|seamlessly integrates?|paves? the way|cannot be overstated)\b/i.test(part))flags|=1;
   if(starts.get(opening)>=2)flags|=2;
   if(/,\s*[^,]{1,90},\s*(?:and|or|as well as)\s|\bnot only\b.{1,160}\bbut also\b/i.test(part))flags|=4;
   if(n>=10&&[i-2,i-1,i].some(j=>j>=0&&j+2<rows.length&&[j,j+1,j+2].every(x=>Math.abs(n-rows[x].n)<=2)))flags|=8;
  }
  const level=flags===0?"low":(flags&(flags-1))?"high":"medium";
  if(n){levels[level].words+=n;levels[level].count++}
  return [part,flags];
 });
 const total=count(text),signal=levels.high.words+levels.medium.words;
 return {type:"detector",analysis:"style",words:total,levels,fragments,score:total>=5?Math.round(signal*100/total):null,
 notes:"The AI pattern score measures the share of words in sentences with medium or high signals. These rules look for stock phrases, repeated openings, parallel lists and similar sentence lengths. They cannot establish who wrote the text.",timestamp:now()};
}
// Compare normalized runs of at least five words, counting each submitted word once.
// Separate passage windows keep long paragraphs and large libraries bounded.
function investigate(text,sources){
 const submitted=[...text.matchAll(/[\p{L}\p{N}]+/gu)],aw=submitted.map(m=>m[0].toLowerCase()),hit=new Set(),out=[];
 const span=(s,tokens,start,stop)=>s.slice(tokens[start].index,tokens[stop-1].index+tokens[stop-1][0].length);
 for(const src of sources){
  const tokens=[...src.content.matchAll(/[\p{L}\p{N}]+/gu)],sw=tokens.map(m=>m[0].toLowerCase());
  const index=new Map(),evidence=[],local=new Set();
  for(let j=0;j+5<=sw.length;j++)index.set(sw.slice(j,j+5).join(" "),j);
  let runs=0;
  for(let i=0;i+5<=aw.length;){
   const j=index.get(aw.slice(i,i+5).join(" "));
   if(j===undefined){i++;continue}
   let n=5;while(i+n<aw.length&&aw[i+n]===sw[j+n])n++;
   for(let k=i;k<i+n;k++){hit.add(k);local.add(k)}
   runs++;
   if(evidence.length<10){
    const shown=Math.min(n,48);
    evidence.push({index:i,exact:100,matched:n,passage:span(text,submitted,i,i+shown).slice(0,650),sourcePassage:span(src.content,tokens,Math.max(0,j-4),Math.min(sw.length,j+shown+4)).slice(0,750)});
   }
   i+=n-4;
  }
  out.push({title:src.name,matched:local.size,direct:Math.round(100*local.size/aw.length),runs,evidence,sourceId:src.id||null,url:src.url||null,access:src.access||(src.id?"Saved document":"Pasted text")});
 }
 return {type:"checker",analysis:"similarity",words:aw.length,matched:hit.size,direct:out.length?Math.round(100*hit.size/aw.length):null,sources:out.sort((a,b)=>b.matched-a.matched),
 coverage:"Compared only the listed sources. Up to 10 excerpts per source are shown.",
 notes:"The percentage counts words in matching sequences of five or more words. Overlapping matches count once. Review the context before drawing conclusions about plagiarism.",timestamp:now()};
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
 return {type:"humanizer",original:t,improved:out,mode,originalWords:count(t),improvedWords:count(out),citationsPreserved:preserved,changed:out!==t,notes:"This editor uses rules for clarity and spacing. Review the wording before submitting.",timestamp:now()};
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
 if(!content||!name||!["TXT","PDF","DOC","DOCX","TEXT"].includes(format))return json({error:"A supported document and extracted text are required."},400);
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
 if(["detector","checker"].includes(kind)&&count(t)<5)return json({error:"Enter at least five words to run a check."},400);
 if(kind==="checker"){let source=[];if(clean(body.source)&&count(body.source)<5)return json({error:"Use at least five words in the comparison source."},400);if(clean(body.source))source.push({name:"Provided comparison text",content:clean(body.source,100000)});if(body.useLibrary){const rows=await all("SELECT id,name,content FROM documents WHERE owner=? AND id<>? ORDER BY updated DESC LIMIT 8",owner,body.documentId||"");source.push(...rows)}const lookup=clean(body.query,180)?await discover(body.query):null;
 if(lookup)source.push(...lookup.sources);
 source=source.filter(s=>count(s.content)>=5);
 result=investigate(t,source);if(lookup)result.coverage=lookup.status+" "+result.coverage}
 if(kind==="detector")result=detectStyle(t);
 if(kind==="humanizer")result=improve(t,clean(body.mode,40)||"Academic");
 if(kind==="study")result=study(t,clean(body.tool,50)||"AI Summarizer",clean(body.mode,40)||"Short",clean(body.question,200));
 if(result.analysis==="similarity"&&result.direct===null)return json(result);
 if(JSON.stringify(result).length>460000)return json({error:"This report is too large. Split the text into smaller sections."},413);
 const id=uid(),docId=body.documentId&&(await one("SELECT id FROM documents WHERE id=? AND owner=?",body.documentId,owner))?body.documentId:null;
 await write("INSERT INTO reports VALUES (?,?,?,?,?,?,?,0)",id,owner,clean(body.name,160)||({detector:"AI detection report",checker:"Plagiarism verification",humanizer:"Writing improvement",study:body.tool||"Study session"}[kind]),kind,docId,JSON.stringify(result),now());return json({id,...result});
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
