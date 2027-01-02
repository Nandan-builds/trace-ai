(()=>{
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
    evidence.push({offset:submitted[i].index,length:submitted[i+n-1].index+submitted[i+n-1][0].length-submitted[i].index,index:i,exact:100,matched:n,passage:span(text,submitted,i,i+shown).slice(0,650),sourcePassage:span(src.content,tokens,Math.max(0,j-4),Math.min(sw.length,j+shown+4)).slice(0,750)});
   }
   i+=n-4;
  }
  out.push({title:src.name,author:src.author,year:src.year,matched:local.size,direct:Math.round(100*local.size/aw.length),runs,evidence,sourceId:src.id||null,url:src.url||null,access:src.access||(src.id?"Saved document":"Pasted text")});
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

// Heuristic checks use only supplied text and explicit public identifier lookups.
function references(text,style) {
 const parts=text.split(/^\s*(?:references|bibliography|works cited)\s*:?\s*$/im);
 const body=parts[0],bibliography=parts.slice(1).join("\n");
 const entries=bibliography.split(/\n+/).map(s=>s.trim()).filter(Boolean);
 const years=/(?:19|20)\d{2}[a-z]?/i;
 const identifiers=s=>{
  const id=s.match(/^\s*\[(\d+)\]/)?.[1];
  const author=s.replace(/^\s*(?:\[\d+\]|\d+\.)\s*/,"").match(/[\p{L}'’-]{2,}/u)?.[0];
  const year=s.match(years)?.[0];
  return [id&&"["+id+"]",author&&year&&author.toLowerCase()+" "+year].filter(Boolean);
 };
 const refs=entries.map(v=>({label:v.slice(0,380),keys:identifiers(v)}));
 const inText=[];
 for(const m of body.matchAll(/\[(\d{1,4})\]|\(([\p{L}'’-]+)(?:\s+(?:et al\.?|&\s+[\p{L}'’-]+))?,?\s+((?:19|20)\d{2}[a-z]?)\)|([\p{L}'’-]+)\s+\(((?:19|20)\d{2}[a-z]?)\)/gu)){
  const key=m[1]?m[0]:(m[2]||m[4]).toLowerCase()+" "+(m[3]||m[5]);
  inText.push({key,label:m[0],claim:body.slice(Math.max(0,m.index-170),m.index+m[0].length).split(/\n/).pop().trim()});
 }
 const issues=[],seen=new Set();
 for(const r of refs){
  const key=normal(r.label);
  if(seen.has(key))issues.push({label:"Repeated entry",excerpt:r.label});
  seen.add(key);
  if(!years.test(r.label)||count(r.label)<4)issues.push({label:"Possibly incomplete",excerpt:r.label});
  if(inText.length&&r.keys.length&&!inText.some(x=>r.keys.includes(x.key)))issues.push({label:"No in-text match found",excerpt:r.label});
 }
 for(const c of inText)if(!refs.some(r=>r.keys.includes(c.key)))issues.push({label:"No bibliography match for "+c.label,excerpt:c.claim});
 return {style,entries:entries.length,mentions:inText.length,issues:issues.slice(0,50),total:issues.length};
}
function formatReference(c,style){
 if(!c.title)return "";
 const author=c.authors||"",year=c.year||"n.d.",journal=c.journal||"";
 const item={
 APA:[author,"("+year+").",c.title+".",journal,c.url],
 Harvard:[author,"("+year+")", "‘"+c.title+"’,",journal,c.url],
 Chicago:[author,year+".","“"+c.title+".”",journal,c.url],
 MLA:[author,"“"+c.title+".”",journal,year+".",c.url],
 IEEE:[author,"“"+c.title+",”",journal,year+".","doi: "+c.doi]
 }[style];
 return item.filter(Boolean).join(" ");
}
function quizFrom(cards,mode,terms){
 const picks=uniq(terms).filter(x=>x.length>5).slice(0,100);
 return cards.map((c,i)=>{
 const others=picks.filter(s=>s!==c.back).slice(0,3);
 const choices=[...others];choices.splice(i% (others.length+1),0,c.back);
 if(mode==="True / False"){
  const substitute=i%2!==0&&others.length>0;
  const q=c.front.replace("_____",substitute?others[0]:c.back);
  return {question:"Does this sentence reproduce the source wording? “"+q+"”",choices:["True","False"],answer:substitute?"False":"True",excerpt:c.excerpt};
 }
 return {question:(mode==="Short answer"?"Which term completes this passage? ":"")+c.front,choices:mode==="Multiple choice"&&others.length?choices:[],answer:c.back,excerpt:c.excerpt};
 });
}
function structuredNotes(t,mode){
 let sections=[],cur={heading:"Key ideas",items:[]};
 for(let row of t.split(/\n+/)){
  row=row.trim();if(!row)continue;
  if(row.length<95&&((/^(?:chapter|section|part)\s+\w+|^#{1,6}\s|^\d+[.)]\s+[A-Z]|:$/i.test(row)||/^[A-Z][A-Z ]{4,}$/.test(row))&&!/[.!?]$/.test(row))){
   if(cur.items.length)sections.push(cur);
   cur={heading:row.replace(/^#+\s*/,""),items:[]};
  }else cur.items.push(...sentences(row));
 }
 if(cur.items.length)sections.push(cur);
 if(!sections.length)sections=[{heading:"Key ideas",items:sentences(t)}];
 return sections.slice(0,25).map(s=>({heading:s.heading,items:s.items.slice(0,mode==="Chapter-wise"?3:6)}));
}
function validateReview(payload,body){
 if(["detector","checker"].includes(payload.type)&&body.review){
 const {source,passage,decision}=body.review;
 if(!Number.isInteger(source)||!Number.isInteger(passage)||!["Needs review","Attribution present","Citation needed","Common wording","Dismissed"].includes(decision))return false;
 const e=payload.sources[source]?.evidence?.[passage];if(!e)return false;
 e.review=decision;e.reviewed=now();e.trail=[...(e.trail||[]),{decision,at:e.reviewed}].slice(-100);return true;
 }
 if(payload.type==="study"&&payload.cards&&Array.isArray(body.known)){
 payload.known=uniq(body.known.filter(i=>Number.isInteger(i)&&i>=0&&i<payload.cards.length));return true;
 }
 return false;
}
async function discover(query){
 const q=clean(query,180);
 const endpoint="https://api.crossref.org/works?rows=8&select=DOI,title,abstract,author,published&filter=has-abstract:true&query.bibliographic="+encodeURIComponent(q);
 try{
  const res=await fetch(endpoint,{headers:{accept:"application/json"},signal:AbortSignal.timeout(7000)});
  if(!res.ok)throw Error("Unavailable");
  const rows=(await res.json())?.message?.items||[];
  const sources=rows.flatMap(m=>{
   if(!m.abstract||!m.DOI||!m.title?.[0])return [];
   const content=m.abstract.replace(/<[^>]+>/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ").trim().slice(0,9000);
   return content?[{name:clean(m.title[0],300),author:clean(m.author?.[0]?.family,80),year:m.published?.["date-parts"]?.[0]?.[0],content,url:"https://doi.org/"+m.DOI,access:"Crossref · abstract only"}]:[];
  }).slice(0,5);
  return {sources,status:"Crossref returned "+sources.length+" accessible abstract(s) for “"+q+"”. Full articles were not searched."};
 }catch{return {sources:[],status:"Crossref abstract search was unavailable. No Crossref sources were compared."}}
}

function practice(text,tool,mode,n){
 n=Math.max(5,Math.min(10,Math.trunc(Number(n)||5)));
 const stop=new Set("a an is are was were be will and but or in on the it of this that these those by as to at from their into its so such has have had may when can also for with about which through than they there other been between used many using".split(" "));
 const terms=words(text),freq=new Map();
 for(const term of terms)freq.set(term,(freq.get(term)||0)+1);
 const units=sentences(text).flatMap(s=>s.match(/(?:\S+\s*){1,35}/gu)||[]).slice(0,1500);
 const cards=[],seen=new Set(),answers=new Set();
 const bucket=units.map(s=>{
  s=s.trim().slice(0,500);
  const tokens=[...s.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu)];
  return tokens.map(m=>{
   const word=m[0].toLowerCase();
   const weight=(stop.has(word)?-40:0)+Math.min(10,word.length)+Math.min(5,freq.get(word)||0)+(/\d/.test(word)?6:0);
   return {word,weight,start:m.index,end:m.index+m[0].length,back:m[0],s};
  }).sort((a,b)=>b.weight-a.weight);
 }).filter(b=>b.length);
 if(!bucket.length)return null;
 // Cover separate sentences before using more blanks from the same passage.
 for(let pass=0;pass<2;pass++){
  for(let depth=0;depth<35&&cards.length<n;depth++)for(const row of bucket){
   const x=row[depth];if(!x||cards.length>=n)continue;
   if(!pass&&(x.weight<0||answers.has(x.word)))continue;
   const front=x.s.slice(0,x.start)+"_____"+x.s.slice(x.end);
   if(seen.has(front))continue;
   seen.add(front);answers.add(x.word);cards.push({front,back:x.back,excerpt:x.s});
  }
 }
 const vocab=[...new Set([...cards.map(c=>c.back),...bucket.slice(0,25).flatMap(row=>row.slice(0,2).map(x=>x.back))])];
 const questions=cards.map(({front,back,excerpt},i)=>{
  const distractors=vocab.filter(s=>s.toLowerCase()!==back.toLowerCase()&&!front.toLowerCase().includes(s.toLowerCase()));
  const choices=distractors.slice(0,3);
  if(mode==="True / False"){
   const swap=i%2===1&&choices.length;
   return {question:"Does this match the source? “"+front.replace("_____",swap?choices[0]:back)+"”",choices:["True","False"],answer:swap?"False":"True",excerpt};
  }
  const multiple=mode==="Multiple choice"&&choices.length;
  if(multiple)choices.splice(i%(choices.length+1),0,back);
  return {question:(mode==="Short answer"?"Which term fills the gap? ":"")+front,choices:multiple?choices:[],answer:back,excerpt};
 });
 if(questions.length<n){
  const first=terms[0],last=terms.at(-1),excerpt=text.slice(0,420);
  const facts=[["How many words or numbers are in the material?",terms.length],["What is the opening term?",first],["Which term closes the passage?",last],["How many distinct terms appear?",freq.size],["What is the first letter or digit?",first[0]],["How many characters are in the opening term?",first.length],["How many times does the opening term occur?",freq.get(first)],["How many sentences or lines are in the material?",units.length],["What is the final letter or digit?",last.at(-1)]];
  for(const [question,value] of facts){
   if(questions.length>=n)break;
   const answer=String(value);
   questions.push({question,choices:[],answer,excerpt});
  }
 }
 return {type:"study",tool,mode,cards,questions,known:[],words:terms.length,timestamp:now(),notes:"Recall the wording from your material. "+(cards.length<n?"The short source also includes questions about word count and structure.":"Flip a card to reveal the missing term or check each quiz answer.")};
}

// Only public topics from this vocabulary can leave the site during an automatic search.
const subjects=("artificial intelligence|machine learning|deep learning|artificial neural network|natural language processing|large language model|generative artificial intelligence|computer science|data science|information technology|cloud computing|internet of things|blockchain|quantum computing|operating system|computer network|computer programming|object oriented programming|software engineering|java programming language|python programming language|programming language|javascript|database|algorithm|internet|computer|robotics|data structure|data mining|big data|chatgpt|world wide web|social media|plagiarism|academic integrity|academic writing|higher education|online learning|education|learning|research methods|scientific method|statistics|standard deviation|probability|mathematics|calculus|geometry|algebra|pythagorean theorem|photosynthesis|cellular respiration|chlorophyll|biodiversity|ecosystem|ecology|climate change|global warming|greenhouse effect|renewable energy|solar energy|environmental pollution|air pollution|water pollution|deforestation|sustainable development|sustainability|water cycle|carbon cycle|solar system|planet|earth|sun|moon|black hole|milky way|big bang|universe|astronomy|gravity|newton s laws of motion|laws of motion|quantum mechanics|thermodynamics|speed of light|kinetic energy|electricity|magnetism|physics|chemistry|periodic table|water|oxygen|carbon dioxide|atom|energy|biology|evolution|natural selection|genetics|dna|cell biology|human body|nutrition|science|industrial revolution|world war ii|world war i|french revolution|ancient egypt|roman empire|indian independence movement|constitution of india|mahatma gandhi|taj mahal|democracy|human rights|globalization|economics|economic growth|inflation|supply and demand|digital marketing|marketing|entrepreneurship|business|leadership|management|international trade|sociology|psychology|philosophy|english language|literature|william shakespeare|albert einstein|isaac newton|charles darwin|history of india|cricket|football|agriculture|engineering|communication|supply chain management|virtual reality|augmented reality|capitalism|renewable resources|geography|electronics|mathematical optimization|transportation|ocean|mountain|rainforest|earthquake|volcano|architecture|design thinking|critical thinking|remote sensing|big bang theory").split("|");
function topics(t){
 const value=" "+normal(t)+" ";
 const picks=subjects.map(q=>{
  const needle=" "+q+" ";
  let n=0,pos=-1;while((pos=value.indexOf(needle,pos+1))!==-1)n++;
  if(q==="java programming language"&&value.includes(" java "))n+=3;
  if(q==="python programming language"&&value.includes(" python "))n+=3;
  return [q,n?Math.min(4,n)+2*q.split(" ").length:0];
 }).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
 const selected=[];
 for(const [q] of picks)if(!selected.some(v=>v.includes(q))&&selected.length<2)selected.push(q);
 return selected;
}
let referenceModel;
function lookupIndex(t){
 const {records,index}=referenceModel;
 const scores=new Map(),tokens=words(t),encoder=new TextEncoder();
 for(let i=0;i+5<=tokens.length;i++){
  let h=0;
  for(const byte of encoder.encode(tokens.slice(i,i+5).join(" ")))h=(Math.imul(h,31)+byte)>>>0;
  const values=index[h];if(!values)continue;
  for(let j=0;j<values.length;j+=2)scores.set(values[j],(scores.get(values[j])||0)+values[j+1]);
 }
 const candidates=[...scores.entries()].sort((a,b)=>b[1]-a[1]).slice(0,32).map(([id])=>({...records[id],access:records[id].access||"Public-domain excerpt"}));
 return {size:records.length,candidates};
}
async function wikiSearch(q){
 const params=new URLSearchParams({origin:"*",action:"query",format:"json",formatversion:"2",generator:"search",gsrsearch:q,gsrnamespace:"0",gsrlimit:"5",prop:"extracts",explaintext:"1",exintro:"1",exlimit:"5",redirects:"1"});
 try{
  const resp=await fetch("https://en.wikipedia.org/w/api.php?"+params,{signal:AbortSignal.timeout(5200)});
  if(!resp.ok)throw Error();
  const data=await resp.json();if(data.error)throw Error();
  const sources=(data.query?.pages||[]).filter(p=>p.extract&&p.title).map(p=>({name:p.title+" · Wikipedia",author:"Wikipedia contributors",url:"https://en.wikipedia.org/?curid="+Number(p.pageid),access:"Wikipedia introduction · CC BY-SA 4.0",content:p.extract.slice(0,10000)}));
  return {sources,status:"Wikipedia returned "+sources.length+" introductions."};
 }catch{return {sources:[],status:"Wikipedia unavailable."}}
}
async function checkSources(t,body,saved){
 const indexed=lookupIndex(t),queries=body.online===false?[]:topics(t);
 const requests=body.online===false?[]:body.query?[discover(body.query)]:queries.flatMap(q=>[wikiSearch(q),discover(q)]);
 const lookups=await Promise.all(requests);
 const remote=uniqSources(lookups.flatMap(x=>x.sources)).filter(s=>count(s.content)>=5);
 const sources=[...indexed.candidates,...remote,...saved.filter(s=>count(s.content)>=5)];
 const result=investigate(t,sources);
 result.direct=result.direct??0;
 result.scope=indexed.size.toLocaleString("en-US")+" indexed excerpts · "+remote.length+" online sources · "+saved.length+" local";
 result.coverage="The reference index covers scientific computing documentation and selected public-domain texts. "+(queries.length?"Topic search for "+queries.join(" and ")+". ":body.query?"":"No online topic search. ")+lookups.map(v=>v.status).join(" ")+" Original means unmatched within this check. The score cannot establish plagiarism.";
 result.indexed=indexed.size;
 return result;
}
function uniqSources(rows){return [...new Map(rows.map(x=>[x.url,x])).values()]}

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

const brandmark = '<svg viewBox="0 0 44 44" fill="none"><path d="M3 8 Q3 5 6 5H40L34 13H3Z" fill="#13905c"/><path d="M3 16H31L25 24H3Z" fill="#49bb88"/><path d="M16 16H26V34L16 41Z" fill="#13814d"/><path d="M16 24H26V29Z" fill="#0a6645"/></svg>';
function wave(){
 let strokes="";
 for(let i=0;i<37;i++){
  const t=i/36;
  strokes+='<path d="M-10 '+(97-16*t)+' C125 '+(151-70*t)+' 161 '+(-20+219*t)+' 324 '+(71+23*t)+' C474 '+(171-217*t)+' 518 '+(5+238*t)+' 735 '+(34+61*t)+'"/>';
 }
 return '<svg viewBox="0 0 700 180" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="silk"><stop stop-color="#4CBA92" stop-opacity="0"/><stop offset=".25" stop-color="#51CD9F" stop-opacity=".36"/><stop offset=".60" stop-color="#3cb995" stop-opacity=".78"/><stop offset=".87" stop-color="#6fb7cb" stop-opacity=".7"/><stop offset="1" stop-color="#ada2ee" stop-opacity=".7"/></linearGradient></defs><g fill="none" stroke="url(#silk)" stroke-width=".86">'+strokes+'</g></svg>'
}
function art(k){
 const graphic=(defs,body)=>'<svg viewBox="0 0 220 138" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round"><defs>'+defs+'</defs>'+body+'</svg>';
 const grad=(id,a,b)=>'<linearGradient id="'+id+'" x1="0" x2=".83" y1="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
 if(k==="detector"){
  let tiles="";
  for(let i=0;i<35;i++){
   const x=42+i%7*17,y=25+Math.floor(i/7)*17;
   tiles+='<rect class="scanTile" x="'+x+'" y="'+y+'" width="13" height="13" rx="3.2" opacity="'+(.24+((i*13)%11)*.062)+'" fill="url(#cell)" style="animation-delay:-'+(6-i*.075)+'s"/>';
  }
  return graphic(grad("cell","#85EDC1","#1BAC78")+grad("mint","#7de1b7","#08865e")+grad("glass","#fff9","#abf8db8c"),
   '<g transform="translate(0 1)">'+tiles+'</g><path d="M34 37V24q0-7 7-7h15m82 0h15q7 0 7 7v13M34 99v9q0 8 7 8h15" stroke="#3cb988" stroke-width="2.4"/><g class="lens"><path d="M144 88l31 30" stroke="#1a8c67" stroke-width="13"/><path d="M148 90l28 27" stroke="#47c894" stroke-width="9"/><circle cx="128" cy="70" r="35" fill="url(#glass)" stroke="#ffffff" stroke-width="9"/><circle cx="128" cy="70" r="35" stroke="url(#mint)" stroke-width="6.5"/><path d="M106 62a24 24 0 0 1 18-15" stroke="white" stroke-width="4"/><path d="M116 71l8 8 17-20" stroke="#087f56" stroke-width="5.5"/></g>');
 }
 if(k==="checker"){
  let back=(scale,x,y,r)=>'<g transform="translate('+x+' '+y+') rotate('+r+') scale('+scale+')"><rect x="-33" y="-43" width="66" height="86" rx="8" fill="url(#sideblue)" stroke="#7eaff0" stroke-width="1.4"/><path stroke="#85b5f1" stroke-width="4" d="M-21-24h19m-19 14h41m-41 12h41m-41 12h35m-35 12h26"/></g>';
  return graphic(grad("sideblue","#ffffff","#aed1ff")+grad("docblue","#ffffff","#e6f2ff")+grad("verified","#78b7ff","#276ddd"),
  back(.77,61,72,-14)+back(.77,158,72,14)+'<path class="relay" d="M35 39Q55 5 83 29M139 29Q165 6 186 39" stroke="#4a97ed" stroke-width="2"/><path d="M73 29h10l-2-10m-39 17-7 3-2-9m154 1-1 8-9-2" stroke="#4a97ed" stroke-width="2"/><g class="paper3"><path d="M72 108V28q0-9 9-9h46l21 21v68q0 9-9 9H81q-9 0-9-9Z" fill="url(#docblue)" stroke="#679fe8" stroke-width="1.8"/><path d="M126 19v14q0 8 8 8h14" fill="#a4ccff" stroke="#679fe8" stroke-width="1.5"/><path d="M87 42h21" stroke="#4187dc" stroke-width="5"/><path d="M87 56h46m-46 12h46M87 80h26m-26 12h21" stroke="#a4cbfa" stroke-width="4.5"/></g><circle cx="143" cy="98" r="24" stroke="#f3f9ff" stroke-width="3" fill="url(#verified)"/><path d="m132 98 7 7 15-16" stroke="#fff" stroke-width="5"/>');
 }
 if(k==="humanizer"){
  const line="M23 115C37 85 77 91 57 109C39 126 18 111 58 109S102 120 128 107S160 97 176 102Q188 106 199 98";
  return graphic(grad("feather1","#e2ccff","#9867df")+grad("feather2","#c396f8","#7842cc")+grad("quill","#9670ee","#5b38ab"),
  '<path d="'+line+'" stroke="#bd95e9" stroke-width="2.6" opacity=".55"/><path class="ink" pathLength="1" d="'+line+'" stroke="#9653d5" stroke-width="3"/><g class="quill"><path d="M73 99Q76 72 89 55L103 50l-7-1q19-22 46-28l-7 10 16-12q14-4 26-3L130 65Z" fill="url(#feather1)"/><path d="M75 98Q136 37 177 16Q172 39 156 54l-16 2 11 3q-13 13-27 18l-20 2 12 3q-18 9-41 16Z" fill="url(#feather2)"/><path d="M65 111Q111 49 173 18" stroke="#fff" stroke-width="3"/><path d="M65 111Q101 65 146 36" stroke="url(#quill)" stroke-width="3.7"/><path d="m95 70-3-12m23-4 2-12m20 9 12-1m-38 18 13-2" stroke="#fff" stroke-width="1.2" opacity=".55"/></g><circle cx="66" cy="110" r="4.5" fill="#8951d7" stroke="#fbf6ff" stroke-width="2" class="inkdot"/>');
 }
 const book=(x,y,a,b,c,flip=false)=>'<g class="booklayer" transform="translate('+x+' '+y+')"><g '+(flip?'transform="translate(220 0) scale(-1 1)"':'')+'><path d="M41 49v16q0 5 8 8l63 22q6 2 11-1l55-26V50" fill="'+b+'" stroke="'+b+'" stroke-width="2.5"/><path d="m116 77 60-28v16l-59 27q-7 3-8-4v-7" fill="#fff9ed" stroke="'+b+'" stroke-width="1.3"/><path d="m120 84 51-23m-52 28 44-20" stroke="#ecd6b0" stroke-width="1.1"/><path d="M45 43 102 18q7-3 14 0l60 24q8 4 0 8l-55 27q-5 3-13 0L45 54q-10-5 0-11Z" fill="'+a+'" stroke="'+b+'" stroke-width="1.6"/><path d="m51 55 63-29m-62 37 17 6m13 5 18 6" stroke="'+c+'" stroke-width="2.7"/></g></g>';
 return graphic(grad("cover","#ffdf91","#ffb64b"),'<g transform="translate(4 0) scale(.97)">'+book(0,34,"#ffe0a5","#d99139","#ffe3ac")+book(5,14,"#ffefc8","#e9ac54","#fff0c8",true)+book(0,-4,"url(#cover)","#d8892f","#ffe097")+'<path d="m91 38 33 12 13-6-33-11Z" stroke="#fff8db" stroke-width="2" fill="#fff0c6"/><path d="M138 70l13-6v24l-7-2-6 9Z" fill="#dc7436"/></g>');
}

let range="All time", chosenDate="";
const dayKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
function studyWeek(){
 const today=new Date(),todayKey=dayKey(today);
 if(!chosenDate)chosenDate=todayKey;
 const start=new Date(today);
 start.setDate(today.getDate()-(today.getDay()+6)%7);
 const days=Array.from({length:7},(_,i)=>{let d=new Date(start);d.setDate(d.getDate()+i);let v=dayKey(d);return '<button class="day '+(chosenDate===v?'selected':'')+'" data-action="day:'+v+'" title="'+E(d.toDateString())+'"><small>'+d.toLocaleDateString("en",{weekday:"short"})+'</small><b>'+d.getDate()+'</b>'+(ws.sessions.some(s=>s.due===v&&!s.done)?'<i></i>':'')+'</button>'}).join("");
 const sessions=ws.sessions.filter(s=>s.due===chosenDate);
 return '<div class="week">'+days+'</div>'+(sessions.length?sessions.map(sessionItem).join(""):'<div class="row weekempty"><span class="muted">No sessions '+(todayKey===chosenDate?"today":"on this day")+'</span><button class="textbtn" data-action="plan">Plan a session</button></div>');
}
function stats(){
 const since=range==="All time"?0:Date.now()-parseInt(range)*86400000;
 const reports=ws.reports.filter(x=>Date.parse(x.created)>=since),analyses=reports.filter(r=>["detector","checker"].includes(r.kind));
 const data=[["detector","doc","Documents analyzed",new Set(analyses.map(r=>r.document_id||r.id)).size],["checker","report","Reports generated",reports.length],["humanizer","link","Plagiarism checks",reports.filter(r=>r.payload.analysis==="similarity").length],["study","clock","Study sessions",ws.sessions.filter(s=>s.done&&Date.parse(s.created)>=since).length+reports.filter(r=>r.kind==="study").length]];
 return '<div class="stats">'+data.map(([k,i,l,n])=>'<div class="stat '+k+'"><div class="stat-icon">'+icon(i)+'</div><div><strong>'+(!loaded?"—":n)+'</strong><small>'+l+'</small></div></div>').join("")+'</div>';
}
function home(){
 const greeting="“Trace the source. Find your voice.”";
 const rangeMenu='<select class="range" aria-label="Overview period" id="range">'+["All time","7 days","30 days","90 days"].map(v=>'<option value="'+v+'" '+(range===v?'selected':'')+'>'+(v==="All time"?v:"Last "+v)+'</option>').join("")+'</select>';
 return '<section class="hero"><div class="intro"><h1>'+greeting+'</h1><div class="tagline">Detect. Check. Humanize. Study.</div><p>Your intelligent academic workspace for originality, research and better writing.</p></div><div class="heroart">'+wave()+'</div></section>'+
 (loadError?'<div class="note" style="margin-bottom:15px">'+E(loadError)+' <button class="textbtn" data-action="retry">Retry</button></div>':'')+
 '<div class="featuregrid">'+features.map(([k,t,i,p,b])=>'<article class="feature '+k+'"><div class="art">'+art(k)+'</div><div class="featurecopy"><h3>'+t+'</h3><p>'+p+'</p><button data-action="go:'+k+'">'+icon(i)+b+'</button></div></article>').join("")+'</div>'+
 '<section class="overview"><div class="sectionhead"><h2>Workspace overview</h2>'+rangeMenu+'</div>'+stats()+'</section>';
}

function reviewField(e,si,ei){
 const states=["Needs review","Attribution present","Citation needed","Common wording","Dismissed"];
 return '<div class="reviewer"><label>Reviewer decision <select data-review="'+si+','+ei+'">'+states.map(s=>'<option '+(s===e.review?"selected":"")+'>'+s+'</option>').join("")+'</select></label><small class="reviewstamp">'+(e.reviewed?"Saved "+E(new Date(e.reviewed).toLocaleString()):"")+'</small></div>';
}
function auditPanel(r){
 const a=r.audit;if(!a)return "";
 return '<h3>Reference review</h3><div class="source"><strong>'+a.mentions+' in-text citations · '+a.entries+' bibliography entries</strong><p class="muted">Checks numbered citations and common author–year formats. For the best results, put each entry on a separate line after a References, Bibliography or Works Cited heading.</p>'+
 (a.issues.length?a.issues.map(i=>'<div class="issue"><b>'+E(i.label)+'</b><p>'+E(i.excerpt)+'</p></div>').join(""):'<p class="muted">No mismatches detected by these checks.</p>')+(a.total>50?'<small>Showing the first 50 flags.</small>':"")+'</div>';
}
function quizMarkup(q,i){
 const inputs=q.choices.length?q.choices.map((c,j)=>'<label class="check"><input type="radio" name="quiz'+i+'" value="'+E(c)+'">'+E(c)+'</label>').join(""):'<input type="text" aria-label="Answer '+(i+1)+'" placeholder="Type the missing term" autocomplete="off">';
 return '<section class="source quizrow"><strong>'+(i+1)+'. '+E(q.question)+'</strong><div class="answers">'+inputs+'</div>'+btn("Check answer","answer:"+i,"checkmark","secondary")+'<div class="feedback" aria-live="polite"></div></section>';
}
function checkAnswer(i,el){
 const q=currentResult.questions[i],row=el.closest(".quizrow"),v=row.querySelector("input:checked,input[type=text]")?.value.trim();
 if(!v){toast("Enter or select an answer first.");return}
 const correct=v.toLowerCase()===q.answer.toLowerCase();
 row.querySelector(".feedback").innerHTML='<div class="note"><strong>'+(correct?"Correct":"Review the passage")+'</strong><p>Answer: '+E(q.answer)+'</p><p>'+E(q.excerpt)+'</p></div>';
 row.dataset.correct=correct?"1":"0";
 const parent=row.parentElement;
 parent.querySelector(".quizscore").textContent=parent.querySelectorAll('[data-correct="1"]').length+' correct · '+parent.querySelectorAll("[data-correct]").length+' of '+currentResult.questions.length+' answered';
}
async function saveReview(field){
 const [source,passage]=field.dataset.review.split(",").map(Number);
 const id=currentResult.id,decision=field.value;
 field.disabled=true;
 try{
 const updated=await api("/reports/"+id,"PATCH",{review:{source,passage,decision}});
 const r=ws.reports.find(x=>x.id===id);if(r)r.payload=updated;
 if(currentResult?.id===id)currentResult=updated;
 field.closest(".reviewer").querySelector(".reviewstamp").textContent="Saved "+new Date(updated.sources[source].evidence[passage].reviewed).toLocaleString();
 toast("Reviewer decision saved.");
 }catch(e){field.value=currentResult.sources[source].evidence[passage].review||"Needs review";throw e}
 finally{field.disabled=false}
}
function savedActivity(){
 const records=[...ws.documents.map(d=>({...d,event:"Document saved",when:d.created,isDoc:true})),...ws.reports.map(r=>({...r,event:titles[r.kind],when:r.created})),...ws.sessions.map(s=>({...s,name:s.title,event:"Study session planned",when:s.created,isPlan:true}))].sort((a,b)=>Date.parse(b.when)-Date.parse(a.when));
 return header("History","See your saved documents, completed analyses and study plans.")+panel("Workspace activity",records.length?records.map(x=>'<div class="item"><div class="itemicon">'+icon(x.isDoc?"doc":x.isPlan?"calendar":"report")+'</div><div class="itemtext"><strong>'+E(x.name)+'</strong><small>'+E(x.event)+' · '+E(new Date(x.when).toLocaleString())+'</small></div><button class="textbtn" data-action="'+(x.isPlan?"open-plan":x.isDoc?"view-doc:"+x.id:"view-report:"+x.id)+'">Open</button></div>').join(""):empty("history","No activity yet","Your saved work will appear here."));
}

const decode=b=>new TextDecoder("utf-8").decode(b);
async function decompress(bytes,fmt){const ds=new DecompressionStream(fmt);const response=new Response(new Blob([bytes]).stream().pipeThrough(ds));const reader=response.body.getReader(),chunks=[];let len=0;while(true){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>18000000){await reader.cancel();throw Error("Expanded document is too large.")}chunks.push(value)}let out=new Uint8Array(len),pos=0;for(const c of chunks){out.set(c,pos);pos+=c.length}return out}
async function docxText(bytes){const data=new DataView(bytes.buffer);let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(data.getUint32(i,true)===0x06054b50){end=i;break}if(end<0)throw Error("Invalid DOCX archive.");let pos=data.getUint32(end+16,true);const n=data.getUint16(end+10,true);
 for(let i=0;i<n;i++){if(data.getUint32(pos,true)!==0x02014b50)break;let len=data.getUint16(pos+28,true),extra=data.getUint16(pos+30,true),comment=data.getUint16(pos+32,true),name=decode(bytes.slice(pos+46,pos+46+len));if(name==="word/document.xml"){const method=data.getUint16(pos+10,true),compressed=data.getUint32(pos+20,true),expanded=data.getUint32(pos+24,true),local=data.getUint32(pos+42,true);if(expanded>18000000)throw Error("Expanded document is too large.");const start=local+30+data.getUint16(local+26,true)+data.getUint16(local+28,true);const part=bytes.slice(start,start+compressed);const raw=method===0?part:method===8?await decompress(part,"deflate-raw"):null;if(!raw)throw Error("Unsupported DOCX compression.");const xml=new DOMParser().parseFromString(decode(raw),"application/xml");const paragraphs=[...xml.getElementsByTagNameNS("*","p")].map(p=>[...p.getElementsByTagNameNS("*","t")].map(t=>t.textContent).join(""));return paragraphs.join("\n")}pos+=46+len+extra+comment}throw Error("Document XML not found.")}
// Read Word 97–2003 compound files without loading embedded objects or macros.
function docText(bytes){
 const utf16=new TextDecoder("utf-16le"),ansi=new TextDecoder("windows-1252");
 const view=b=>new DataView(b.buffer,b.byteOffset,b.length),u32=(b,p)=>view(b).getUint32(p,true),u16=(b,p)=>view(b).getUint16(p,true);
 const invalid=()=>{throw Error("Unable to read this Word file. Save it as DOCX and try again.")};
 if(bytes.length<512||u32(bytes,0)!==0xe011cfd0||u32(bytes,4)!==0xe11ab1a1)invalid();
 const size=2**u16(bytes,30),limit=Math.floor(bytes.length/size)-1;
 if(![512,4096].includes(size)||u16(bytes,32)!==6)invalid();
 function sector(i){if(i>=limit)invalid();return bytes.subarray((i+1)*size,(i+2)*size)}
 const fat=[],difat=new Set();
 function readFat(block,start,end){
  for(let p=start;p<end;p+=4){
   let index=u32(block,p);
   if(index===0xffffffff)continue;
   if(fat.length>limit+size)invalid();
   const part=sector(index);
   for(let j=0;j<size;j+=4)fat.push(u32(part,j));
  }
 }
 readFat(bytes,76,512);
 let ext=u32(bytes,68);
 while(ext<limit){
  if(difat.has(ext))invalid();difat.add(ext);
  const block=sector(ext);readFat(block,0,size-4);ext=u32(block,size-4);
 }
 function chain(start,len,mini=false){
  if(len>bytes.length)invalid();
  const result=new Uint8Array(len),seen=new Set(),width=mini?64:size;
  let offset=0,i=start;
  while(i!==0xfffffffe&&offset<len){
   if(seen.has(i)||!Number.isInteger(i))invalid();seen.add(i);
   const part=mini?miniStream.subarray(i*64,i*64+64):sector(i);
   if(part.length!==width)invalid();
   result.set(part.subarray(0,len-offset),offset);offset+=width;
   i=mini?u32(miniFat,4*i):fat[i];
  }
  return result.subarray(0,offset);
 }
 const directory=chain(u32(bytes,48),bytes.length),entries=new Map();
 for(let p=0;p+128<=directory.length;p+=128){
  const n=u16(directory,p+64);
  if(n>=2&&n<=64)entries.set(utf16.decode(directory.subarray(p,p+n-2)),[u32(directory,p+116),u32(directory,p+120)]);
 }
 if(entries.has("EncryptedPackage"))throw Error("Remove the Word password before uploading.");
 if(!entries.has("Root Entry"))invalid();
 const miniStream=chain(...entries.get("Root Entry")),miniFat=chain(u32(bytes,60),u32(bytes,64)*size);
 function stream(name){if(!entries.has(name))invalid();const [i,n]=entries.get(name);return chain(i,n,n<4096)}
 const doc=stream("WordDocument"),flags=u16(doc,10);
 if(flags&0x100)throw Error("Remove the Word password before uploading.");
 const table=stream(flags&0x200?"1Table":"0Table"),end=u32(doc,76);
 let p=u32(doc,418);
 while(table[p]===1)p+=3+u16(table,p+1);
 if(table[p]!==2)invalid();
 const pieces=(u32(table,p+1)-4)/12;p+=5;
 if(!Number.isInteger(pieces)||pieces<1||p+pieces*12+4>table.length||end>2000000)invalid();
 let text="";
 for(let i=0;i<pieces&&u32(table,p+i*4)<end;i++){
  const n=Math.min(end,u32(table,p+(i+1)*4))-u32(table,p+i*4);
  const fc=u32(table,p+(pieces+1)*4+i*8+2),compact=fc&0x40000000;
  const pos=(fc&0x3fffffff)/(compact?2:1),stop=pos+n*(compact?1:2);
  if(n<0||stop>doc.length)invalid();
  text+=(compact?ansi:utf16).decode(doc.subarray(pos,stop));
 }
 return text.replace(/\x13[^\x13-\x15]*[\x14\x15]/g,"").replace(/[\r\v\f]/g,"\n").replace(/\x07/g,"\t").replace(/[\x00-\x08\x0e-\x1f]/g,"");
}
async function pdfText(bytes,status,limit){
 const pdf=await import("./reader/pdf.min.mjs");
 pdf.GlobalWorkerOptions.workerSrc="./reader/pdf.worker.min.mjs";
 const task=pdf.getDocument({data:bytes,isEvalSupported:false,useSystemFonts:true,useWasm:false});
 try{
  const document=await task.promise;
  let pages=[],length=0,blank=0;
  for(let i=1;i<=document.numPages;i++){
   status("Reading page "+i+" of "+document.numPages+"…");
   const page=await document.getPage(i);
   const content=await page.getTextContent();
   let text="";
   for(const part of content.items){
    if(part.str!==undefined)text+=part.str+(part.hasEOL?"\n":"");
   }
   page.cleanup();text=text.replace(/\0/g,"").trim();
   if(!text){blank++;continue}
   length+=text.length;
   if(length>limit)throw Error("Split this PDF into sections of up to "+limit.toLocaleString()+" characters.");
   pages.push(text);
  }
  if(!pages.length)throw Error("This PDF has no selectable text. Run OCR on the scan first or paste the text.");
  return {text:pages.join("\n\n"),blank};
 }catch(e){
  if(e.name==="PasswordException")throw Error("Remove the PDF password before uploading.");
  if(e.name==="InvalidPDFException")throw Error("Invalid PDF. Export a new copy and try again.");
  throw e;
 }finally{await task.destroy()}
}
async function handleFile(file,input){
 const picker=document.getElementById(input),message=document.getElementById(input+"-status");
 const modalUpload=input==="uploadfile",target=$(modalUpload?"#uploadtext":"#maintext"),previous=target.value;
 const ticket=Symbol();picker.ticket=ticket;picker.value="";
 const status=s=>{if(picker.ticket===ticket)message.textContent=s};
 status("Reading "+file.name+"…");
 try{
  if(file.size>10*1024*1024)throw Error("Choose a file up to 10 MB.");
  let format=file.name.split(".").pop().toUpperCase();
  if(!["TXT","PDF","DOC","DOCX"].includes(format))throw Error("Choose a PDF, DOC, DOCX or TXT file.");
  const bytes=new Uint8Array(await file.arrayBuffer()),limit=modalUpload?180000:100000;
  if(format==="DOC"&&bytes[0]===80&&bytes[1]===75)format="DOCX";
  if(format==="DOCX"&&bytes[0]===208)format="DOC";
  let {text,blank}=format==="PDF"?await pdfText(bytes,status,limit):{text:format==="DOC"?docText(bytes):format==="DOCX"?await docxText(bytes):decode(bytes)};
  text=text.trim();
  if(!text)throw Error("No readable text found. Try another file or paste your text.");
  if(text.length>limit)throw Error("Split this file into sections of up to "+limit.toLocaleString()+" characters.");
  if(!target.isConnected||picker.ticket!==ticket)return;
  if(previous!==target.value)throw Error("The text changed during upload. Choose the file again to replace it.");
  if(modalUpload){target.value=text;$("#uploadname").value=file.name;window.uploadFormat=format}
  else{loadDraft(text,file.name,format,null);if($("#library"))$("#library").value=""}
  status(file.name+" · "+wc(text)+" words loaded"+(blank?" · "+blank+" pages without selectable text skipped":""));
 }catch(e){status(e instanceof RangeError?"Invalid document. Try exporting a new copy.":e.message)}
}

const editorMeta={
 detector:["Look for AI writing patterns and review the signals in each sentence.","Check for AI","scan","AI detection report","Check your text to see a score and color-coded underlines."],
 checker:["Compare your writing with source material to find matching passages.","Check plagiarism","check","Verification report","Your report will show the share of matching words and the sources they appear in."],
 humanizer:["Refine your wording and compare the changes with your original.","Improve text","feather","Improved text","Check the suggested edits here, then copy or reuse the revised text."]
};
function legend(){
 return '<div class="signalkey">'+["High","Medium","Low"].map(l=>'<span class="'+l.toLowerCase()+'"><i></i>'+l+'</span>').join("")+'</div>';
}
function readyPanel(k){
 if(k==="checker")return checkerView(null);
 if(!editorMeta[k])return loadingResult();
 const [, ,ic,title,hint]=editorMeta[k];
 return '<h2>'+title+'</h2><div class="awaiting"><div class="emptyicon">'+icon(ic)+'</div><p>'+hint+'</p>'+(k==="detector"?legend():"")+'</div>';
}
function modulePage(k){
 const d=drafts[k]||(drafts[k]={useLibrary:true});
 const [sub,action,ic]=editorMeta[k];
 const options=k==="humanizer"?'<div class="modebar"><label for="mode">Writing mode</label>'+modeSelect(["Academic","Professional","Simple and Clear","Formal","Concise","Detailed Explanation","Research Paper Style"],d.mode||ws.preferences.writingStyle||"Academic")+'</div>':"";
 if(k==="checker"){reportTab="All";ignoredCites.clear();changedReport=false;proofEdits=[]}
 const text='<div class="panel editor"><div class="panelhead"><h2><label for="maintext">Original text</label></h2><div class="controls"><button class="textbtn hidden" id="edit-text" data-action="edit-text">Edit text</button><button class="textbtn" data-action="clear-text">Clear</button></div></div>'+
 '<textarea id="maintext" aria-label="Original text" placeholder="Paste or type your text here…">'+E(d.text||"")+'</textarea><div id="annotated" tabindex="0" class="hidden" aria-label="Analyzed sentences"></div>'+options+
 '<div class="row editorfooter"><small id="wordcount">'+wc(d.text)+' words</small>'+btn(action,"analyze",ic)+'</div>'+
 drop()+librarySelect()+'<button class="textbtn" data-action="save-text">'+icon("folder")+' Save to My Documents</button></div>';
 const result='<section class="panel reportpanel" id="result" aria-live="polite">'+readyPanel(k)+'</section>';
 return header(titles[k],sub)+'<div class="editgrid '+k+'">'+text+'<div class="reportstack">'+result+(['checker','humanizer'].includes(k)?proofPanel():'')+'</div></div>';
}
let revision=0;
function editText(){
 if(!$("#annotated"))return;
 $("#annotated").classList.add("hidden");$("#edit-text").classList.add("hidden");$("#maintext").classList.remove("hidden");
}
function resetReport(){
 revision++;editText();if(page==="humanizer")queueProof();
 if(page==='checker'){currentResult=null;changedReport=false;ignoredCites.clear();clearTimeout(window.citeTimer);
  if($("#result .loader"))$("#result").innerHTML=checkerHead();
  window.citeTimer=setTimeout(()=>{if(page==="checker"&&!currentResult&&!$("#result .loader"))drawChecker(null)},270);return}
 if(currentResult||$("#result .loader")||$("#result .note")){
  currentResult=null;if($("#result"))$("#result").innerHTML=readyPanel(page);
 }
}
function loadDraft(text,name,format,documentId){
 resetReport();
 const t=$("#maintext");t.value=text;t.scrollTop=0;
 if($("#docname"))$("#docname").value=name;
 $("#wordcount").textContent=wc(text)+" words";
 drafts[page]={...(drafts[page]||{}),text,name,format,documentId};
 capture();
 if($("#file-status"))$("#file-status").textContent="";
}
function markSentences(r){
 const labels=["Stock phrase","Repeated opening","Parallel list","Similar sentence lengths"];
 return r.fragments.map(([part,flags])=>{
  const level=!flags?"low":flags&(flags-1)?"high":"medium";
  const reasons=labels.filter((l,i)=>flags&(1<<i)).join(", ")||"No strong signals";
  return '<span class="marked '+level+'" title="'+capitalize(level)+' · '+reasons+'">'+E(part)+'</span>';
 }).join("");
}
function scoreReport(r,inline){
 const marked=markSentences(r);
 if(inline){
  $("#maintext").classList.add("hidden");$("#edit-text").classList.remove("hidden");
  const a=$("#annotated");a.innerHTML=marked;a.classList.remove("hidden");a.scrollTop=0;
 }
 const color=r.score>=70?"#ed515b":r.score>=35?"#f28c28":"var(--primary)";
 const gauge='<svg viewBox="0 0 164 98" class="gauge" aria-hidden="true"><path d="M12 82A70 70 0 0 1 152 82" fill="none" stroke="var(--border)" stroke-width="13" stroke-linecap="round"/>'+
 (r.score?'<path d="M12 82A70 70 0 0 1 152 82" pathLength="100" stroke-dasharray="'+r.score+' 100" fill="none" stroke="'+color+'" stroke-width="13" stroke-linecap="round"/>':'')+
 '<text x="82" y="78" text-anchor="middle" font-size="31" font-weight="730" fill="currentColor">'+r.score+'%</text></svg>';
 return '<h2>AI detection report</h2><div class="scored">'+gauge+'<div><strong>AI pattern score</strong><p>'+ (r.words-r.levels.low.words)+' of '+r.words+' words show medium or high signals.</p></div></div>'+
 '<h3>Sentence breakdown</h3>'+["high","medium","low"].map(l=>{
  const item=r.levels[l];
  return '<div class="signalrow '+l+'"><span><i></i>'+capitalize(l)+'</span><small>'+item.count+' sentence'+(item.count===1?"":"s")+'</small><b>'+item.words+' words</b></div>';
 }).join("")+'<p class="explanation">'+E(r.notes)+'</p>'+(inline?'':'<div class="excerpt markedtext">'+marked+'</div>')+
 '<details class="reason"><summary>How to read the underlines</summary><p>Red marks two or more signals, orange marks one, and yellow marks none. Hover over a sentence for details. Short passages give limited evidence.</p></details>';
}
function similarityReport(r){
 let body='<h2>Verification report</h2>';
 if(r.direct===null)return body+'<div class="note"><strong>No comparison sources available</strong><p>Paste a source of at least five words, select saved documents or try different search keywords. Then check again.</p></div>'+(r.coverage.includes("Crossref")?'<p class="explanation">'+E(r.coverage)+'</p>':'');
 const n=r.sources.filter(s=>s.matched).length;
 const color=r.direct>=50?"#e44951":r.direct>=20?"#e68720":"var(--primary)";
 body+='<div class="matchbox"><div class="row"><strong style="color:'+color+'">'+r.direct+'%</strong><b>Text overlap</b></div><div class="matchtrack"><div style="width:'+r.direct+'%;background:'+color+'"></div></div><div class="row"><span>'+r.matched+' matched words</span><span>'+(r.words-r.matched)+' unmatched</span></div></div>'+
 '<h3>'+n+' of '+r.sources.length+' sources matched</h3><p class="explanation">'+E(r.notes)+'</p>';
 body+=r.sources.map((s,i)=>'<details class="source comparison" '+(i===0&&s.matched?"open":"")+'><summary><b>'+E(s.title)+'</b> · '+s.direct+'%</summary><small>'+E(s.access)+' · '+s.matched+' matching words</small>'+
 (s.url?'<p><a target="_blank" rel="noopener noreferrer" href="'+E(s.url)+'">Open source ↗</a></p>':'')+
 s.evidence.map((e,j)=>'<div class="matchpair"><small>In your text · '+e.matched+' words</small><p>'+E(e.passage)+(e.matched>48?"…":"")+'</p><small>In the source</small><p>'+E(e.sourcePassage)+'</p>'+reviewField(e,i,j)+'</div>').join("")+'</details>').join("");
 return body+'<p class="explanation">'+E(r.coverage)+'</p>';
}
function displayAnalysis(r,target,actions){
 const inline=target.id==="result";
 if(inline&&r.analysis==="similarity"){changedReport=false;reportTab="All";ignoredCites.clear();drawChecker(r);return}
 let html=r.analysis==="style"?scoreReport(r,inline):r.analysis==="similarity"?similarityReport(r):
 '<h2>Improved text</h2><div class="excerpt revised">'+highlightChanges(r.original,r.improved)+'</div><div class="controls">'+btn("Copy text","copy-improved","copy")+btn("Use improved text","use-improved","edit","secondary")+btn("Restore original","restore-original","history","secondary")+'</div><p class="explanation">'+(r.changed?"Review the highlighted edits. ":"No changes suggested. ")+E(r.notes)+'</p>';
 target.innerHTML=html+(r.direct===null?"":'<div class="reportbuttons">'+actions+'</div>');
}

// English spelling is local to the browser. Only offer a dictionary edit when it is unambiguous.
let proofDraft="",spellWords,spellLoad,proofTimer,proofEdits=[],reportTab="All",citationRows=[],ignoredCites=new Set(),changedReport=false;
function getWords(){
 if(!spellLoad)spellLoad=fetch("./reader/english.txt").then(async r=>{
  if(!r.ok)throw Error();
  spellWords=new Set((await r.text()).split("\n"));
 }).catch(()=>{spellLoad=null});
 return spellLoad;
}
const misspellings={teh:"the",adn:"and",taht:"that",thier:"their",becuase:"because",recieve:"receive",recieved:"received",acheive:"achieve",beleive:"believe",freind:"friend",wierd:"weird",adress:"address",definately:"definitely",definatly:"definitely",seperate:"separate",seperately:"separately",untill:"until",alot:"a lot",enviroment:"environment",enviornment:"environment",occured:"occurred",accomodate:"accommodate",goverment:"government",neccessary:"necessary",sucessful:"successful",sucess:"success",responsibilty:"responsibility",writting:"writing",langauge:"language",programing:"programming",grammer:"grammar",gramar:"grammar",grammaticaly:"grammatically",reserch:"research",reasearch:"research",reseach:"research",resarch:"research",artifical:"artificial",inteligence:"intelligence",intelligance:"intelligence",plagarism:"plagiarism",plagiarisim:"plagiarism",plagairism:"plagiarism",plagarisim:"plagiarism",plagerism:"plagiarism",speling:"spelling",spelingg:"spelling",mispelled:"misspelled",misspeling:"misspelling",mistkaes:"mistakes",misteaks:"mistakes",sentance:"sentence",sentense:"sentence",exampel:"example",exampelz:"examples",studys:"studies",studnets:"students",documment:"document",tihs:"this",ths:"this",thsi:"this",tounge:"tongue",erors:"errors",errrors:"errors",importent:"important",knowlage:"knowledge",knowlege:"knowledge",languge:"language",dont:"don't",isnt:"isn't",cantt:"can't",wontt:"won't",hve:"have",exmaple:"example",helllo:"hello",wrld:"world",testt:"test",mispell:"misspell",mispeling:"misspelling"};
function suggestWord(w){
 if(Object.hasOwn(misspellings,w))return misspellings[w];
 if(!spellWords||spellWords.has(w)||w.length<5||w.length>22)return "";
 const choices=new Set(),add=s=>{if(spellWords.has(s))choices.add(s)};
 for(let i=0;i<=w.length;i++){
  let a=w.slice(0,i),b=w.slice(i+1);
  if(i<w.length)add(a+b);
  if(i+1<w.length)add(a+w[i+1]+w[i]+w.slice(i+2));
  for(const c of "abcdefghijklmnopqrstuvwxyz"){add(a+c+w.slice(i));if(i<w.length)add(a+c+b)}
  if(choices.size>1)return "";
 }
 return choices.size===1?[...choices][0]:"";
}
function proofread(text){
 const edits=[],cache=new Map();
 const add=(type,start,before,after)=>{
  if(before!==after&&edits.length<1000)edits.push({type,start,before,after});
 };
 const safe=text.replace(/https?:\/\/\S+|\S+@\S+|\b10\.\d{4,9}\/\S+|\b(?:e\.g|i\.e|etc|Dr|Mr|Ms|Prof)\./gi,m=>" ".repeat(m.length));
 for(const m of text.matchAll(/[ \t]+(?=[,;:.!?])|[ \t]{2,}(?=\S)/g)){
  if(m.index>0&&text[m.index-1]!=="\n")add("Spacing",m.index,m[0],/[,;:.!?]/.test(text[m.index+m[0].length])?"":" ");
 }
 for(const m of safe.matchAll(/[,;:!?](?=[A-Za-z])|(?<=[a-z])\.(?=[A-Z])/g))add("Spacing",m.index,m[0],m[0]+" ");
 for(const m of safe.matchAll(/\b[a-zA-Z]+\b/g)){
  const token=m[0],w=token.toLowerCase();
  if(token===token.toUpperCase()||/[A-Z]/.test(token.slice(1))||(!Object.hasOwn(misspellings,w)&&(/^[A-Z]/.test(token)||cache.size>3000)))continue;
  if(!cache.has(w))cache.set(w,suggestWord(w));
  const fix=cache.get(w);if(fix)add("Spelling",m.index,token,token[0]===w[0]?fix:fix[0].toUpperCase()+fix.slice(1));
 }
 const rules=[
 [/\b(he|she|it|this|that|the study|the author|the student|the report|the research) +(are|have|were|do|go|don't)\b/gi,{are:"is",have:"has",were:"was",do:"does",go:"goes","don't":"doesn't"}],
 [/\b(they|we|you|these|those|the results|students|findings|studies|researchers|people|there) +(is|was|has|does|doesn't)\b/gi,{is:"are",was:"were",has:"have",does:"do","doesn't":"don't"}],
 [/\b(I) +(is|are|has|does|doesn't)\b/gi,{is:"am",are:"am",has:"have",does:"do","doesn't":"don't"}],
 [/\b(doesn't|didn't|does not|did not|to) +(goes|went|has|likes|does|knows|works)\b/gi,{goes:"go",went:"go",has:"have",likes:"like",does:"do",knows:"know",works:"work"}]];
 for(const [re,fix] of rules)for(const m of safe.matchAll(re)){
  if(m[1].toLowerCase()==="there"&&!/^(?:many|several|two|three|multiple|some)\b/i.test(safe.slice(m.index+m[0].length).trimStart()))continue;
  add("Grammar",m.index+m[0].length-m[2].length,m[2],fix[m[2].toLowerCase()]);
 }
 for(const m of safe.matchAll(/\b(a|an) +([a-z]+)\b/gi)){
  const vowel=/^(?:[aeiou]|honest|hour|honor)/i.test(m[2])&&!/^(?:uni(?:v|t|f)|use|user|euro|one|usual)/i.test(m[2]);
  add("Grammar",m.index,m[1],(m[1][0]==="A"?"A":"a")+(vowel?"n":""));
 }
 for(const m of safe.matchAll(/\b([A-Za-z]+)( +\1)\b/gi))if(m[1].toLowerCase()!=="had")add("Grammar",m.index+m[1].length,m[2],"");
 for(const m of safe.matchAll(/\bi\b/g))add("Grammar",m.index,"i","I");
 return edits.sort((a,b)=>a.start-b.start);
}
function proofPanel(){
 return '<section class="panel corrections" id="corrections"><h2>Grammar &amp; Text Corrections</h2><div id="fix-list" aria-live="polite"></div></section>';
}
function paintFixes(){
 const t=$("#maintext"),box=$("#fix-list");if(!t||!box)return;
 const text=t.value;proofDraft=text;proofEdits=proofread(text);
 const badge=$("#fix-count");if(badge)badge.textContent=proofEdits.length+(proofEdits.length===1?" Text Fix":" Text Fixes");
 const msg=!text.trim()?"Type or upload text to check English spelling, grammar and spacing.":!proofEdits.length?"No issues found by these English checks.":"";
 box.innerHTML=(msg?'<p class="explanation">'+msg+'</p>':'')+proofEdits.slice(0,40).map(({start,before,after,type},i)=>{
  let head=text.slice(Math.max(0,start-17),start).split("\n").pop().replace(/^\S+\s/,""),tail=text.slice(start+before.length,start+before.length+18).split("\n")[0].replace(/\s\S+$/,"");
  return '<div class="proofrow"><div><small>'+type+'</small><div class="suggestion"><del>'+E(head+before+tail)+'</del> → <ins>'+E(head+after+tail)+'</ins></div></div><button class="btn secondary" data-action="fix:'+i+'">Fix</button></div>';
 }).join("")+(proofEdits.length>40?'<small>Showing the first 40 suggestions.</small>':'')+(!spellWords?'<small>Using basic spelling rules until the dictionary loads.</small>':'');
}
function queueProof(immediate=false){
 clearTimeout(proofTimer);
 const box=$("#fix-list");if(!box)return;
 if(immediate)paintFixes();else proofTimer=setTimeout(paintFixes,260);
 if(!spellWords)getWords().then(()=>{if(box.isConnected&&spellWords)paintFixes()});
}
function applyProof({start,before,after}){
 const t=$("#maintext");if(!t||t.value.slice(start,start+before.length)!==before){paintFixes();return}
 t.setRangeText(after,start,start+before.length,"preserve");
 $("#wordcount").textContent=wc(t.value)+" words";capture();revision++;
 if(page==="checker"){
  clearTimeout(window.citeTimer);
  changedReport=!!currentResult;
  drawChecker(currentResult);return;
 }else resetReport();
 paintFixes();
}

function citationScan(text,result,style){
 const parts=text.split(/^\s*(?:references|works cited|bibliography)\s*:?\s*$/im),body=parts[0];
 const bibliography=parts.slice(1).join("\n").split(/\n+/).filter(x=>x.trim()).map(title=>{
  const author=title.replace(/^\s*(?:\[\d+\]|\d+\.)?\s*/,"").match(/^[\p{L}'’-]+/u)?.[0]||"";
  const year=title.match(/\b(?:1[5-9]|20)\d{2}[a-z]?\b/)?.[0];
  const doi=title.match(/\b10\.\d{4,9}\/[-._;()/:a-zA-Z0-9]+/)?.[0].replace(/[.,]+$/,"");
  return {title,author,year,url:doi?"https://doi.org/"+doi:title.match(/https?:\/\/[^\s]+/)?.[0],num:title.match(/^\s*\[(\d+)\]/)?.[1]};
 });
 const rows=[],matched=result?.sources?.filter(s=>s.matched)||[],refs=bibliography.concat(matched.filter(s=>s.author));
 const mla=style==="MLA";
 for(const m of body.matchAll(/\(([A-Z][\p{L}'’-]{1,50})(\s+et al\.?|\s+&\s+[A-Z][\p{L}'’-]+)?(?:\s*[,;:.\-]?\s*((?:1[5-9]|20)\d{2}[a-z]?|n\.d\.|\d{1,3}))?\.?\)|\[(\d{1,4})\]/gu)){
  const name=m[1]||"",number=m[4],pageNumber=m[3]?.length<=3?m[3]:"",given=pageNumber?"":m[3];
  const choices=refs.filter(s=>number?s.num===number:s.author?.toLowerCase()===name.toLowerCase()&&(!given||!s.year||String(s.year)===given));
  const source=choices.length===1?choices[0]:choices.length>1&&choices.every(c=>c.year&&String(c.year)===String(choices[0].year))&&choices.filter(c=>bibliography.includes(c)).length===1?choices.find(c=>bibliography.includes(c)):null;
  if(!source&&!given&&!number&&!pageNumber)continue;
  const year=given||source?.year,author=name+(m[2]?.replace(/et al\.?$/,"et al.")||"");
  const after=number?m[0]:mla?'('+author+(pageNumber?' '+pageNumber:'')+')':year?'('+author+', '+year+(pageNumber?', p. '+pageNumber:'')+')':m[0];
  rows.push({key:"ref-"+m.index,before:m[0],after,start:m.index,snippet:body.slice(Math.max(0,m.index-100),m.index+m[0].length).split(/\n/).pop().replace(/^\S+\s(?=.{85})/,""),source,ok:!!source&&after===m[0],label:source?.title||"Missing bibliography entry",issue:after!==m[0]?"Format as "+(mla?"MLA":"APA"):"Check reference"});
 }
 for(const s of matched)for(const [i,e] of s.evidence.entries()){
  const mark=s.author||s.title,after=' ('+mark+(mla?'':', '+(s.year||'n.d.'))+')';
  const offset=(e.offset??0)+(text.length-text.trimStart().length);
  const start=text.slice(offset,offset+e.passage.length)===e.passage?offset:text.indexOf(e.passage),end=start+(e.length||e.passage.length);
  if(start<0||end>body.length)continue;
  const cited=body.slice(end,end+350).trimStart().startsWith("("+mark);
  if(cited&&rows.some(r=>r.start>=end&&r.start<=end+3))continue;
  rows.push({key:"src-"+s.title+i,snippet:e.passage,source:s,label:s.title+" · "+s.direct+"% match",ok:cited,issue:cited?"Attributed":"Matching passage",start:end,before:"",after:cited?"":after,insert:true});
 }
 return rows;
}
function checkerHead(){
 return '<div class="integrity-head"><h2>Citation &amp; Integrity Report</h2><div><button class="textbtn" data-action="proof-pdf">'+icon("download")+' Export PDF</button><button class="iconbtn" data-action="proof-share" aria-label="Share report" title="Share report"><svg class="ico" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 11 6-4m-6 7 6 4"/></svg></button></div></div>';
}
let checkedDraft="";
function checkerView(r){
 const text=$("#maintext")?.value??drafts.checker?.text??"",ready=r?.analysis==="similarity",style=ws.preferences.citationStyle==="MLA"?"MLA":"APA";
 checkedDraft=text;citationRows=citationScan(text,r,style);
 const valid=citationRows.filter(c=>c.ok).length,score=ready&&r.direct!==null;
 const badge=score?(100-r.direct)+"% Original":"— Original";
 const top=checkerHead()+'<div class="integrity-badges"><span>'+badge+'</span><span>'+valid+'/'+citationRows.length+' Citations</span><span id="fix-count">'+proofEdits.length+' Text Fixes</span></div>'+
 '<div class="integrity-tabs">'+["All","Citations","Grammar & Spacing"].map((t,i)=>'<button aria-pressed="'+(reportTab===t)+'" data-action="proof-filter:'+i+'">'+t+'</button>').join("")+'</div>';
 const privacy='<label class="topiccheck"><input id="online-lookup" type="checkbox" '+(drafts.checker?.online!==false?"checked":"")+'> Search Wikipedia and Crossref with preset topic names</label>';
 const issues=citationRows.map((c,i)=>ignoredCites.has(c.key)||c.ok?"":'<article class="citationbox"><small>'+E(c.issue)+'</small><p>“'+E(c.snippet)+'”</p><b>'+E(c.label)+'</b>'+
 (c.after!==c.before?'<p class="correction-preview">'+E(c.after.trim())+'</p>':'')+
 '<div class="controls"><button class="btn secondary" data-action="cite:'+i+'">Cite</button>'+
 (c.after!==c.before?'<button class="btn" data-action="correct-cite:'+i+'">Auto Citation Correct</button>':'')+
 '<button class="textbtn" data-action="ignore-cite:'+i+'">Ignore</button></div></article>').join("");
 const stats=score?'<div class="proofscore"><div class="row"><strong>'+r.direct+'% text overlap</strong><small>'+r.matched+' of '+r.words+' words</small></div><div class="matchtrack"><div style="background:'+(r.direct>=50?"#e34850":r.direct>=20?"#e99526":"var(--primary)")+';width:'+r.direct+'%"></div></div><small class="coverage-hint">Original means no match in the sources checked.</small><details><summary>'+E(r.scope||r.sources.length+" sources checked")+'</summary><p>'+E(r.coverage)+' '+E(r.notes)+'</p>'+r.sources.filter(s=>s.matched).map(s=>'<p>'+E(s.title)+' · '+s.direct+'%</p>').join("")+'</details></div>':'<p class="explanation">'+(ready?'No comparable sources were available.':'Check plagiarism compares your text with indexed excerpts, recent documents and available online sources.')+'</p>';
 return top+privacy+(changedReport?'<p class="stale">Text edited. Check again to refresh the score and source matches.</p>':'')+
 (reportTab!=="Grammar & Spacing"?stats+'<div class="citationlist">'+(issues||(ready||text.trim()?'<p class="explanation">No open citation issues.</p>':""))+'</div>':'<p class="explanation">Review spelling, spacing and grammar below.</p>');
}
function drawChecker(r){
 if(page!=="checker"||!$("#result"))return;
 $("#result").innerHTML=checkerView(r);
 $("#corrections")?.classList.toggle("hidden",reportTab==="Citations");
 paintFixes();
}
function proofExport(){
 const summary=["TRACE AI · Citation & Integrity Report",changedReport?"Text edited since check. Review the previous score below.":"",currentResult?.direct!=null?reportText(currentResult):"No score yet.","Citations",...citationRows.filter(c=>!ignoredCites.has(c.key)).map(c=>c.snippet+" — "+c.label+(c.after!==c.before?" → "+c.after:"")),"Grammar & Text Corrections",...proofEdits.map(e=>e.type+" at character "+(e.start+1)+" — "+JSON.stringify(e.before)+" → "+JSON.stringify(e.after))];
 return summary.join("\n");
}
async function proofAction(cmd,id){
 if(cmd==="fix"){if($("#maintext").value!==proofDraft){paintFixes();return}if(proofEdits[id])applyProof(proofEdits[id]);return}
 if(cmd==="proof-filter"){reportTab=["All","Citations","Grammar & Spacing"][id];drawChecker(currentResult);return}
 if(cmd==="proof-pdf"){toast("Choose Save as PDF in the print dialog.");printReport(null,proofExport());return}
 if(cmd==="proof-share"){
  const text=proofExport();
  if(navigator.share){try{await navigator.share({title:"TRACE AI report",text});return}catch(e){if(e.name==="AbortError")return}}
  await navigator.clipboard.writeText(text);toast("Report copied. Paste it wherever you want to share it.");return;
 }
 const row=citationRows[id];if(!row)return;
 if(cmd==="ignore-cite"){ignoredCites.add(row.key);drawChecker(currentResult)}
 if(cmd==="correct-cite"){if($("#maintext").value!==checkedDraft){drawChecker(currentResult);return}applyProof(row);return}
 if(cmd==="cite"){
  const s=row.source;
  modal("Source details",'<div class="source"><strong>'+E(s?.title||row.before)+'</strong><p>'+E([s?.author,s?.year,s?.access].filter(Boolean).join(" · "))+'</p><p>'+E(s?.evidence?.[0]?.sourcePassage||row.snippet)+'</p>'+
  (s?.url?'<a href="'+E(s.url)+'" target="_blank" rel="noopener noreferrer">Open source</a>':!s?'<p>Add the full source to your bibliography to verify this citation.</p>':'')+'</div>'+
  (row.before!==row.after?'<div class="controls">'+btn("Insert "+row.after.trim(),"insert-cite:"+id,"checkmark")+'</div>':""));
  if(s?.url&&/^https?:\/\//.test(s.url))window.open(s.url,"_blank","noopener,noreferrer");
 }
 if(cmd==="insert-cite"){closeModal();applyProof(row)}
}

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const I={
 home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1z"/>',
 scan:'<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3"/><circle cx="11" cy="11" r="4"/><path d="m14 14 4 4"/>',
 check:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6m-12 6 3 3 5-5"/>',
 feather:'<path d="M20 4c-3-3-7-1-10 2L3 20l14-7c4-2 6-6 3-9zM3 20 16 7m-8 9 5 1"/>',
 books:'<path d="M4 6h14a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2zm0 10h16M7 3h12M8 10h8"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 report:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 17v-4m4 4V9m4 8v-6"/>',
 history:'<path d="M3 12a9 9 0 1 1 3 6.7M3 5v7h7m2-5v5l3 2"/>',
 bookmark:'<path d="M6 3h12a1 1 0 0 1 1 1v18l-7-5-7 5V4a1 1 0 0 1 1-1z"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="m10 2-1 3-3 1-3-1-1 3 2 2v4l-2 2 1 3 3-1 3 1 1 3h4l1-3 3-1 3 1 1-3-2-2v-4l2-2-1-3-3 1-3-1-1-3z"/>',
 menu:'<path d="M4 5h16v14H4zM9 5v14"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 6-3 7-3 9h18c0-2-3-3-3-9m-8 12a2 2 0 0 0 4 0"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
 moon:'<path d="M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10z"/>',
 leaf:'<path d="M20 3c1 9-2 16-10 16a7 7 0 0 1-7-7C3 5 12 6 20 3ZM3 21 15 9"/>',
 chevron:'<path d="m8 10 4 4 4-4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 upload:'<path d="M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',
 doc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8m-8 4h8"/>',
 link:'<path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2m2 6a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
 trash:'<path d="M3 6h18M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7"/>',
 edit:'<path d="m14 5 5 5M4 20l4-1L21 6l-4-4L4 15z"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5V3H3v13h2"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5m-18 5 9 5 9-5"/>',
 bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 10h18"/>',
 quiz:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 1-1 2-1 2m0 3h.01"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 logout:'<path d="M10 4H4v16h6m5-13 5 5-5 5m5-5H9"/>',
 checkmark:'<path d="m5 12 4 4L19 6"/>',
 text:'<path d="M4 5h16M12 5v15m-4 0h8M4 5v4m16-4v4"/>',
 };
const icon=(n,size=20)=>'<svg class="ico" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" aria-hidden="true">'+(I[n]||I.doc)+'</svg>';
const pages=[["home","Home","home"],["detector","Trace Detector","scan"],["checker","Trace Checker","check"],["humanizer","Trace Humanizer","feather"],["study","Study Tools","books"],["documents","My Documents","folder"],["reports","Reports","report"],["history","History","history"],["bookmarks","Bookmarks","bookmark"],["settings","Settings","settings"]];
const titles=Object.fromEntries(pages.map(p=>[p[0],p[1]]));
const features=[
 ["detector","Trace Detector","scan","Check for AI writing patterns and see color-coded signals in each sentence.","Check for AI"],
 ["checker","Trace Checker","check","Check for plagiarism and review matching passages alongside their sources.","Check Plagiarism"],
 ["humanizer","Trace Humanizer","feather","Improve academic writing with clearer wording and smoother sentences.","Humanize Text"],
 ["study","Study Tools","books","Turn your notes into flashcards and a quiz with 5–10 questions.","Explore Tools"]];
const studyTools=[["Flashcards","layers","Practice active recall"],["Quiz Generator","quiz","Answer 5–10 questions"]];
let ws={user:{name:"Researcher",email:""},documents:[],reports:[],sessions:[],preferences:{}},page="home",theme=localStorage.getItem("trace-pages-theme")||"light",tool="Flashcards",loaded=false,loadError="",drafts={},currentResult=null,flashIndex=0,flipped=false,known=new Set(),filter="",category="All",sort="Newest",popupType="";
const btn=(label,action,ic="",cls="")=>'<button class="btn '+cls+'" data-action="'+E(action)+'">'+(ic?icon(ic):"")+E(label)+'</button>';
const iconButton=(ic,action,label)=>'<button class="iconbtn" data-action="'+E(action)+'" title="'+E(label)+'" aria-label="'+E(label)+'">'+icon(ic)+'</button>';
const header=(title,sub,actions="")=>'<div class="pagehead"><div><h1>'+E(title)+'</h1><p>'+E(sub)+'</p></div>'+actions+'</div>';
const empty=(ic,title,desc,action="")=>'<div class="empty"><div class="emptyicon">'+icon(ic)+'</div><h3>'+E(title)+'</h3><p>'+E(desc)+'</p>'+action+'</div>';
const panel=(title,body,action="")=>'<section class="panel"><div class="panelhead"><h2>'+E(title)+'</h2>'+action+'</div>'+body+'</section>';
const date=s=>s?new Date(s).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}):"";
const wc=t=>String(t||"").match(/[\p{L}\p{N}]+/gu)?.length||0;
const capitalize=s=>s.charAt(0).toUpperCase()+s.slice(1);
function toast(m){const t=$("#toast");t.textContent=m;t.classList.remove("hidden");clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.classList.add("hidden"),4500)}

async function refresh(renderNow=false){try{ws=await api("/workspace");loaded=true;loadError="";if(ws.preferences.reducedMotion)document.body.classList.add("reduce-motion")}catch(e){loadError=e.message}if(renderNow){shell();render()}}
function applyTheme(t,persist=true){if(!["light","dark","sage"].includes(t))return;theme=t;document.documentElement.dataset.theme=t;if(persist)localStorage.setItem("trace-pages-theme",t);shell();if(page==="settings")render()}
function shell(){
 const name=ws.user.name||"Researcher",initial=name.split(/\s|@/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join("");
 $("#brand").innerHTML='<button class="brand" data-action="go:home" aria-label="TRACE AI Home" title="Beyond Plagiarism Detection."><div class="brandmark">'+brandmark+'</div><div class="brandtext"><strong>TRACE <span>AI</span></strong></div></button>';
 $("#sidebody").innerHTML='<div class="navlabel">Workspace</div><div class="nav"><div class="pill" aria-hidden="true"></div>'+pages.slice(0,5).map(navBtn).join("")+'</div><div class="navlabel">Library</div><div class="nav"><div class="pill" aria-hidden="true"></div>'+pages.slice(5,7).map(navBtn).join("")+'</div><div class="navlabel">Preferences</div><div class="nav"><div class="pill" aria-hidden="true"></div>'+navBtn(pages[9])+'</div>';
 $("#sidebottom").innerHTML='<button class="profile" data-action="profile"><div class="avatar">'+E(initial)+'</div><div class="profiletxt"><strong>'+E(name)+'</strong></div>'+icon("chevron")+'</button>';
 $("#topbar").innerHTML='<div class="top-left">'+iconButton("menu","toggle-sidebar","Toggle navigation")+'<button class="searchbtn" aria-label="Search workspace" data-action="search">'+icon("search")+'<span>Search documents, reports, tools…</span><kbd>Ctrl + K</kbd></button><span class="crumb">'+E(titles[page])+'</span></div><div class="top-right"><button class="btn" data-action="upload-dialog" aria-label="Upload document">'+icon("upload")+'Upload document</button><button class="themebtn" aria-label="'+capitalize(theme)+' theme" data-action="theme-menu">'+icon(theme==="dark"?"moon":theme==="sage"?"leaf":"sun")+'<span>'+capitalize(theme)+'</span>'+icon("chevron")+'</button>'+iconButton("bell","notifications","Notifications")+'<span class="settings-shortcut">'+iconButton("settings","go:settings","Settings")+'</span><button class="avatar" data-action="profile" aria-label="Account menu">'+E(initial)+'</button></div>';
 movePill(false);
}
function navBtn(p){return '<button class="navbtn '+(page===p[0]?"active":"")+'" data-page="'+p[0]+'" aria-label="'+p[1]+'" '+(page===p[0]?'aria-current="page"':"")+'>'+icon(p[2])+'<span>'+p[1]+'</span></button>'}
function movePill(animate=true){$$(".nav").forEach(n=>{const a=n.querySelector(".active"),pill=n.querySelector(".pill");if(!a){pill.style.opacity=0;return}pill.style.opacity=1;pill.style.height=a.offsetHeight+"px";if(!animate)pill.style.transition="none";pill.style.transform="translateY("+a.offsetTop+"px)";const colors={checker:"var(--blue)",humanizer:"var(--purple)",study:"var(--amber)",detector:"var(--green)"};pill.style.background=colors[page]?"color-mix(in srgb,"+colors[page]+" 23%,var(--surface))":"var(--nav)";if(animate){pill.classList.remove("moving");void pill.offsetWidth;pill.classList.add("moving")}else requestAnimationFrame(()=>pill.style.transition="")})}
function capture(){let t=$("#maintext");if(t){const d=drafts[page]||(drafts[page]={});d.text=t.value;d.size=$("#quiz-length")?.value;d.query=$("#research-query")?.value||"";d.source=$("#sourcetext")?.value||"";d.mode=$("#mode")?.value||"";d.question=$("#question")?.value||"";d.useLibrary=$("#use-library")?.checked??true;d.name=$("#docname")?.value||d.name||""}}
function go(p){if(!titles[p])return;capture();page=p;currentResult=null;filter="";category="All";sort="Newest";closePopup();closeModal();document.body.classList.remove("drawer");$$(".navbtn").forEach(b=>{b.classList.toggle("active",b.dataset.page===p);if(b.dataset.page===p)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});$(".crumb").textContent=titles[p];movePill();render();window.scrollTo({top:0,behavior:"instant"});history.replaceState(null,"","#"+p)}
function reportItem(r){return '<div class="item"><div class="itemicon">'+icon(r.kind==="detector"?"scan":r.kind==="checker"?"check":r.kind==="humanizer"?"feather":"books")+'</div><div class="itemtext"><strong>'+E(r.name)+'</strong><small>'+E(titles[r.kind]||"Study Tools")+' · '+date(r.created)+'</small></div><div class="actions">'+iconButton("report","view-report:"+r.id,"View report")+iconButton("bookmark","bookmark:"+r.id,r.bookmarked?"Remove bookmark":"Bookmark report")+iconButton("download","download-report:"+r.id,"Export report")+'</div></div>'}
function docItem(d){return '<div class="item"><div class="itemicon">'+icon("doc")+'</div><div class="itemtext"><strong>'+E(d.name)+'</strong><small>'+E(d.format)+' · '+E(d.category)+' · '+date(d.updated)+'</small></div><span class="tag neutral">Ready</span><div class="actions">'+iconButton("doc","view-doc:"+d.id,"Open document")+iconButton("edit","rename-doc:"+d.id,"Rename document")+iconButton("trash","delete-doc:"+d.id,"Delete document")+'</div></div>'}
function drop(id="file"){return '<label class="drop" data-drop="'+id+'">'+icon("upload")+'<strong>Drag & drop a document or click to browse</strong><small>PDF with selectable text, DOC, DOCX or TXT · Up to 10 MB</small><input type="file" id="'+id+'" accept=".txt,.doc,.docx,.pdf,text/plain"></label><small class="filestatus" role="status" id="'+id+'-status"></small>'}
const librarySelect=()=>ws.documents.length?'<div style="margin-bottom:12px"><label class="label" for="library">Use a saved document</label><select id="library" style="width:100%"><option value="">Select a document</option>'+ws.documents.map(d=>'<option value="'+d.id+'">'+E(d.name)+'</option>').join("")+'</select></div>':"";
function toolInput(d,label="Document text",placeholder="Paste your academic text here..."){return drop()+librarySelect()+'<label class="label" for="docname">Document name</label><input id="docname" placeholder="Untitled document" style="width:100%;margin-bottom:12px" value="'+E(d.name||"")+'"><label class="label" for="maintext">'+label+'</label><textarea id="maintext" placeholder="'+E(placeholder)+'">'+E(d.text||"")+'</textarea><div class="row" style="margin-top:8px"><small id="wordcount">'+wc(d.text)+' words</small><button class="textbtn" data-action="save-text">Save to My Documents</button></div>'}
function modeSelect(modes,current){return '<select id="mode" style="width:100%">'+modes.map(m=>'<option '+(m===current?"selected":"")+'>'+E(m)+'</option>').join("")+'</select>'}
function loadingResult(){return empty("report","Ready when you are","Add text, configure your analysis, and run it to see transparent results.")}







function sessionItem(s){return '<div class="item"><label class="check" style="padding:0"><input type="checkbox" data-session="'+s.id+'" '+(s.done?"checked":"")+' aria-label="Complete '+E(s.title)+'"></label><div class="itemtext"><strong style="'+(s.done?"text-decoration:line-through":"")+'">'+E(s.title)+'</strong><small>'+E(s.subject||"General")+(s.due?" · "+E(s.due):"")+'</small></div>'+iconButton("trash","delete-session:"+s.id,"Delete session")+'</div>'}
function studyPage(){
 const d=drafts.study||(drafts.study={});
 const tabs='<div class="toolsgrid practice-tabs">'+studyTools.map(([t,i,s])=>'<button class="tool '+(tool===t?"active":"")+'" data-action="tool:'+E(t)+'">'+icon(i)+'<strong>'+E(t)+'</strong><small>'+E(s)+'</small></button>').join("")+'</div>';
 const source='<textarea aria-label="Study material" id="maintext" placeholder="Paste your notes, a passage or a list of facts…">'+E(d.text||"")+'</textarea><div class="row editorfooter"><small id="wordcount">'+wc(d.text)+' words</small><button class="textbtn" data-action="save-text">Save to My Documents</button></div>'+drop()+librarySelect();
 const options='<label class="label" for="mode">Quiz format</label>'+modeSelect(["Multiple choice","True / False","Fill-in-the-blank","Short answer"],d.mode||"Multiple choice")+
 '<label class="label" for="quiz-length" style="margin-top:14px">Questions</label><select id="quiz-length" style="width:100%">'+[5,6,7,8,9,10].map(i=>'<option '+(Number(d.size||5)===i?"selected":"")+'>'+i+'</option>').join("")+'</select>'+
 '<p class="explanation">One run creates both activities. Choose which one to practise first.</p>'+btn("Generate flashcards and quiz","analyze","bolt");
 return header("Study Tools","Turn your material into flashcards and a quiz.")+tabs+'<div class="workspace-grid" style="margin-top:18px">'+panel("Study material",source)+panel("Practice settings",options)+'</div><section id="result" class="panel result">'+loadingResult()+'</section>';
}
function practiceResult(r,target,actions){
 const view=target.id==="result"?tool:r.tool;
 target.innerHTML='<div class="panelhead"><h2>Practice set</h2><small>'+r.words+' words</small></div><div class="integrity-tabs">'+["Flashcards","Quiz Generator"].map((name,i)=>'<button data-action="practice:'+i+'" aria-pressed="'+(view===name)+'">'+(i?r.questions.length+' questions':r.cards.length+' flashcards')+'</button>').join("")+'</div><p class="explanation">'+E(r.notes)+'</p>'+
 '<div id="cardarea" class="'+(view==="Flashcards"?"":"hidden")+'"></div><div class="quizgroup '+(view==="Flashcards"?"hidden":"")+'"><div class="quizscore">0 of '+r.questions.length+' answered</div>'+r.questions.map(quizMarkup).join("")+'</div><div class="reportbuttons">'+actions+'</div>';
 known=new Set(r.known||[]);renderCard(r);
}
function practiceSwitch(i){
 const root=$("#modal-result")||$("#result");if(!root?.querySelector(".quizgroup"))return;
 root.querySelectorAll(".integrity-tabs button").forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
 root.querySelector("#cardarea").classList.toggle("hidden",!!i);
 root.querySelector(".quizgroup").classList.toggle("hidden",!i);
 if(root.id==="result"){tool=studyTools[i][0];$$(".practice-tabs .tool").forEach((b,j)=>b.classList.toggle("active",j===i))}
}
function listPage(k){const isDoc=k==="documents",name=titles[k];let data=isDoc?ws.documents:k==="bookmarks"?ws.reports.filter(r=>r.bookmarked):ws.reports;data=data.filter(x=>(x.name+" "+(x.category||x.kind||"")).toLowerCase().includes(filter.toLowerCase())&&(category==="All"||(x.category||x.kind)===category));if(sort==="Oldest")data=[...data].reverse();if(sort==="Name")data=[...data].sort((a,b)=>a.name.localeCompare(b.name));
 let cats=isDoc?["All","Academic Projects","Research Papers","Assignments","Reports","Study Material","Other"]:["All","detector","checker","humanizer","study"];
 return header(name,isDoc?"Upload, manage and access your private academic documents.":k==="history"?"Review completed analyses, editing and study activity.":k==="bookmarks"?"Revisit saved evidence and reports.":"Review and export your academic results.",isDoc?btn("Upload document","upload-dialog","upload"):k==="reports"?btn("New analysis","go:detector","plus"):"")+'<div class="panel"><div class="filterbar"><input id="filter" value="'+E(filter)+'" placeholder="Search '+name.toLowerCase()+'..." aria-label="Search"><select id="category" aria-label="Filter category">'+cats.map(c=>'<option value="'+c+'" '+(c===category?"selected":"")+'>'+E(titles[c]||c)+'</option>').join("")+'</select><select id="sort" aria-label="Sort">'+["Newest","Oldest","Name"].map(s=>'<option '+(s===sort?"selected":"")+'>'+s+'</option>').join("")+'</select></div><div id="listrows">'+(data.length?data.map(isDoc?docItem:reportItem).join(""):empty(isDoc?"folder":k==="bookmarks"?"bookmark":"report",filter?"No matches":"Nothing here yet",filter?"Try another search or filter.":isDoc?"Upload or save a document from any tool.":"Completed work appears here automatically.",isDoc?btn("Upload document","upload-dialog","upload","secondary"):""))+'</div></div>';
}
function settings(){const p=ws.preferences;return header("Settings","Personalize appearance, academic preferences and privacy.")+'<div class="stack">'+panel("Appearance",'<div class="themes">'+["light","dark","sage"].map(t=>'<button class="theme-card '+(theme===t?"selected":"")+'" data-action="theme:'+t+'"><div class="theme-preview '+t+'"><div class="mini-sidebar"><div></div><div></div><div></div></div><div class="mini-main"><div></div><div></div><div></div></div></div><strong>'+capitalize(t)+' mode</strong></button>').join("")+'</div><label class="check" style="margin-top:12px"><input type="checkbox" id="reduced" '+(p.reducedMotion?"checked":"")+'> Reduce motion</label>')+panel("Browser storage",'<p class="muted">This workspace is saved on this device. Export a copy before clearing site data or switching browsers.</p>')+panel("Academic preferences",'<div class="workspace-grid"><div><label class="label" for="citationpref">Default citation style</label><select id="citationpref" style="width:100%">'+["APA","MLA","IEEE","Chicago","Harvard"].map(x=>'<option '+(x===(p.citationStyle||"APA")?"selected":"")+'>'+x+'</option>').join("")+'</select></div><div><label class="label" for="writingpref">Preferred writing style</label><select id="writingpref" style="width:100%">'+["Academic","Professional","Simple and Clear","Formal","Concise","Detailed Explanation","Research Paper Style"].map(x=>'<option '+(x===(p.writingStyle||"Academic")?"selected":"")+'>'+x+'</option>').join("")+'</select></div></div><div style="margin-top:14px">'+btn("Save preferences","save-prefs","checkmark")+'</div>')+panel("Privacy and data",'<p class="muted" style="margin-bottom:14px">Your extracted document text, results and study sessions are stored only in this browser. Original binary files are not retained. Records remain until deleted. Deleting a document does not delete its reports.</p><div class="controls">'+btn("Export my data","export-data","download","secondary")+btn("Delete all workspace data","delete-data","trash","danger")+'</div>')+'</div>'}
function render(){const c=$("#content");c.innerHTML=page==="home"?home():["detector","checker","humanizer"].includes(page)?modulePage(page):page==="study"?studyPage():page==="settings"?settings():page==="history"?savedActivity():listPage(page);if(currentResult&&$("#result"))showResult(currentResult);bindDrop();queueProof(true)}
function showResult(r,target=$("#result")){
 if(!target)return;let body="",title="";
 const metric=(v,l)=>'<div class="metric"><b>'+E(v)+'</b><small>'+E(l)+'</small></div>';
 const resultActions='<div class="controls">'+btn("Export report","download-current","download","secondary")+btn("Print / save PDF","print-current","report","secondary")+'</div>';
 if(r.questions&&r.cards)return practiceResult(r,target,resultActions);
 if(r.analysis||(r.type==="humanizer"&&target.id==="result"))return displayAnalysis(r,target,resultActions);
 if(r.type==="detector"){
 title="Investigation results";
 body='<div class="note"><strong>Coverage:</strong> '+E(r.coverage)+'</div><div class="metricgrid">'+metric(r.direct===null?"N/A":r.direct+"%","Direct overlap")+metric(r.lexical===null?"N/A":r.lexical+"%","Highest lexical similarity")+metric(r.words,"Words analyzed")+metric(r.sources.length,"Sources compared")+'</div>';
 if(r.direct!==null)body+='<div class="row"><strong>Direct text distribution</strong><small>'+r.direct+'% matched words</small></div><div class="progress" style="height:12px"><span style="width:'+r.direct+'%"></span></div><small>'+ (100-r.direct)+'% not matched by the supplied five-word comparison method.</small>';
 body+='<h3 style="margin-top:19px">Source evidence</h3>';
 if(!r.sources.length)body+=empty("search","No sources compared","Provide comparison text, enter research keywords or save relevant sources to your library. A no-source check cannot establish originality.");
 for(const s of r.sources){body+='<section class="source"><div class="row"><strong>'+(s.url?'<a href="'+E(s.url)+'" target="_blank" rel="noopener noreferrer">'+E(s.title)+'</a>':E(s.title))+'</strong><span class="tag">'+s.direct+'% direct overlap</span></div><small>Lexical similarity: '+s.lexical+'% · '+E(s.access)+'</small>';if(!s.evidence.length)body+='<p class="muted" style="margin-top:8px">No passage met the configured evidence threshold.</p>';for(const e of s.evidence){body+='<details style="margin-top:10px"><summary style="cursor:pointer;font-size:.88rem">Passage '+(e.index+1)+' · '+e.exact+'% direct / '+e.lexical+'% lexical</summary><div class="compare"><div><label class="label">Submitted passage</label><div class="excerpt">'+(e.exact>=35?'<mark>'+E(e.passage)+'</mark>':E(e.passage))+'</div></div><div><label class="label">Comparison source</label><div class="excerpt">'+E(e.sourcePassage)+'</div></div></div><small>Method: five-word overlap and word-frequency cosine similarity. Human review required.</small>'+reviewField(e,r.sources.indexOf(s),s.evidence.indexOf(e))+'</details>'}body+='</section>'}
 body+='<h3 style="margin-top:18px">Writing-pattern statistics</h3><div class="metricgrid">'+metric(r.pattern.mean,"Avg words / sentence")+metric(r.pattern.variation,"Sentence length variation")+metric(r.pattern.vocabulary+"%","Unique word ratio")+'</div><div class="note">'+E(r.notes)+'</div>';
 }
 if(r.type==="checker"){title="Archived reference report";body='<div class="metricgrid">'+metric(r.citations.length,"Unique DOIs found")+metric(r.citations.filter(c=>c.status==="Metadata found").length,"Metadata records found")+metric(r.duplicates,"Repeated DOIs")+metric(r.flags.reduce((n,f)=>n+f.count,0),"Text integrity flags")+'</div><h3>Citation verification</h3>';
 if(!r.citations.length)body+=empty("link","No DOI identifiers found","Include bibliography entries or DOI links in the text to verify their metadata.");
 for(const c of r.citations){body+='<div class="source"><div class="row"><a href="'+E(c.url)+'" target="_blank" rel="noopener noreferrer">'+E(c.doi)+'</a><span class="tag '+(c.status==="Metadata found"?"":"neutral")+'">'+E(c.status)+'</span></div>'+(c.title?'<strong style="display:block;margin-top:8px">'+E(c.title)+'</strong><p class="muted">'+E(c.authors)+' · '+E(c.year)+' · '+E(c.journal)+'</p>':"")+'<p class="muted" style="margin-top:8px">'+E(c.note)+'</p>'+(c.formatted?'<details style="margin-top:12px"><summary>'+E(r.audit.style)+' draft citation</summary><div class="excerpt">'+E(c.formatted)+'</div><small>Check punctuation, author order, volume and page details before submission.</small></details>':"")+'</div>' }
 body+=auditPanel(r);body+='<h3 style="margin-top:18px">Document integrity</h3>'+(r.flags.length?r.flags.map(f=>'<div class="item"><span class="tag neutral">'+f.count+'</span><strong>'+E(f.label)+'</strong></div>').join(""):'<p class="muted" style="margin:9px 0 14px">No configured text-integrity pattern was found.</p>')+'<div class="note">'+E(r.notes)+'</div>';
 }
 if(r.type==="humanizer"){title="Writing comparison";body='<div class="metricgrid">'+metric(r.originalWords,"Original words")+metric(r.improvedWords,"Improved words")+metric(r.citationsPreserved?"Preserved":"Review","Citation status")+'</div><div class="compare"><div><label class="label">Original</label><div class="excerpt">'+E(r.original)+'</div></div><div><label class="label">Improved · '+E(r.mode)+'</label><div class="excerpt">'+highlightChanges(r.original,r.improved)+'</div></div></div><div class="controls" style="margin:12px 0">'+btn("Copy improved text","copy-improved","copy")+btn("Use improved text","use-improved","edit","secondary")+btn("Restore original","restore-original","history","secondary")+'</div><div class="note">'+E(r.changed?"Review highlighted edits. ": "No applicable changes found. ")+E(r.notes)+'</div>'}
 if(r.type==="study"){title=r.tool+" results";body='<div class="note">'+E(r.notes)+'</div>';
 if(r.questions){body+=r.questions.length?'<div class="quizscore">0 of '+r.questions.length+' answered</div>'+r.questions.map(quizMarkup).join(""):empty("quiz","No questions generated","Try a longer passage with subject-specific terms.")}
 else if(r.sections){body+=r.sections.map(s=>'<div class="source"><h3>'+E(s.heading)+'</h3><ul>'+s.items.map(v=>'<li>'+E(v)+'</li>').join("")+'</ul></div>').join("")}
 else if(r.cards){if(!r.cards.length)body+=empty("layers","Not enough material","Paste longer sentences with meaningful terms.");else body+='<div id="cardarea" style="margin-top:15px"></div>'}
 else if(r.tool==="Utilities")body+='<div class="metricgrid">'+metric(r.words,"Words")+metric(r.characters,"Characters")+metric(r.readingMinutes+" min","Estimated reading time")+metric(r.sentences,"Sentences")+'</div>';
 else if(r.lines?.length){body+='<div class="source"><h3>'+E(r.tool==="PDF Chat"||r.tool==="Topic Explainer"?"Relevant excerpts":r.tool==="Notes Generator"?"Revision notes":"Key passages")+'</h3><ul style="padding-left:21px">'+r.lines.map(s=>'<li style="margin-bottom:10px">'+E(s)+'</li>').join("")+'</ul></div>'}
 else body+=empty("search","No matching excerpts","Try a more specific question using words from the supplied material.");
 }
 target.innerHTML='<div class="panelhead"><h2>'+E(title)+'</h2><span class="tag">Completed</span></div>'+body+'<div class="row" style="margin-top:16px;flex-wrap:wrap"><small>'+date(r.timestamp)+'</small>'+resultActions+'</div>';
 if(r.cards?.length){known=new Set(r.known||[]);renderCard(r)}
}
function highlightChanges(a,b){const orig=new Set(a.split(/\s+/));return b.split(/(\s+)/).map(w=>/\s/.test(w)||orig.has(w)?E(w):'<mark>'+E(w)+'</mark>').join("")}
function renderCard(r){const a=$("#modal-result #cardarea")||$("#cardarea");if(!a)return;const card=r.cards[flashIndex%r.cards.length];a.innerHTML='<div class="row"><strong>Card '+(flashIndex+1)+' of '+r.cards.length+'</strong><small>'+known.size+' known</small></div><div class="progress"><span style="width:'+100*known.size/r.cards.length+'%"></span></div><div class="flashcard '+(flipped?"flipped":"")+'" data-action="flip" role="button" tabindex="0">'+(flipped?'<div><strong>'+E(card.back)+'</strong><p class="muted" style="margin-top:10px">'+E(card.excerpt)+'</p></div>':E(card.front))+'</div><div class="controls" style="justify-content:center;margin-top:12px">'+btn(flipped?"Show question":"Reveal answer","flip","", "secondary")+btn("Still learning","unknown","history","secondary")+btn("Know it","known","checkmark")+'</div>'}
function showPopup(type,html){const p=$("#popup");if(popupType===type&&!p.classList.contains("hidden")){closePopup();return}popupType=type;p.innerHTML=html;p.classList.remove("hidden")}
function closePopup(){popupType="";$("#popup").classList.add("hidden")}
function modal(title,body){closePopup();$("#modal").innerHTML='<div class="row"><h2>'+E(title)+'</h2>'+iconButton("close","close-modal","Close dialog")+'</div>'+body;$("#modalback").classList.remove("hidden");setTimeout(()=>$("#modal input:not([type=file])")?.focus(),0);bindDrop()}
function closeModal(){if($("#modal-result")&&$("#result")){resetReport()}$("#modalback").classList.add("hidden");$("#modal").innerHTML=""}
function searchModal(){modal("Search workspace",'<input id="globalfilter" class="full" placeholder="Search tools, documents and reports..." aria-label="Search workspace"><div id="globalresults" style="margin-top:14px"></div>');searchResults("")}
function searchResults(q){q=q.toLowerCase();const matches=pages.filter(p=>p[1].toLowerCase().includes(q));let html=matches.map(p=>'<button class="item" style="width:100%;text-align:left" data-action="go:'+p[0]+'"><div class="itemicon">'+icon(p[2])+'</div><strong>'+p[1]+'</strong></button>').join("");html+=ws.documents.filter(d=>d.name.toLowerCase().includes(q)).slice(0,8).map(docItem).join("");html+=ws.reports.filter(r=>r.name.toLowerCase().includes(q)).slice(0,8).map(reportItem).join("");$("#globalresults").innerHTML=html||empty("search","No matches","Try a different search phrase.")}
function uploadDialog(){modal("Upload document",drop("uploadfile")+'<label class="label">Document name</label><input id="uploadname" class="full" placeholder="Choose a file first"><label class="label" style="margin-top:12px">Category</label><select id="uploadcategory" style="width:100%">'+["Academic Projects","Research Papers","Assignments","Reports","Study Material","Other"].map(x=>'<option>'+x+'</option>').join("")+'</select><label class="label" style="margin-top:12px">Text preview</label><textarea id="uploadtext" style="min-height:130px" placeholder="Extracted text will appear here. You can also paste text."></textarea><div style="margin-top:12px">'+btn("Save document","save-upload","checkmark")+'</div>');window.uploadFormat="TEXT"}
function bindDrop(){for(const drop of $$("[data-drop]")){if(drop.dataset.bound)continue;drop.dataset.bound="1";drop.addEventListener("dragover",e=>{e.preventDefault();drop.classList.add("drag")});drop.addEventListener("dragleave",()=>drop.classList.remove("drag"));drop.addEventListener("drop",e=>{e.preventDefault();drop.classList.remove("drag");if(e.dataTransfer.files[0])handleFile(e.dataTransfer.files[0],drop.dataset.drop)})}}














async function saveText(modalUpload=false){let text=$(modalUpload?"#uploadtext":"#maintext")?.value.trim(),name=$(modalUpload?"#uploadname":"#docname")?.value.trim()||(!modalUpload&&drafts[page]?.name)||text?.split(/\s+/).slice(0,7).join(" ").slice(0,90)||"Untitled document";if(!text){toast("Enter or upload document text first.");return}const format=modalUpload?window.uploadFormat:drafts[page]?.format||"TEXT";const category=modalUpload?$("#uploadcategory").value:"Other";
 const draft=drafts[page],original=$("#maintext");const r=await api("/documents","POST",{name,content:text,format,category});if(!modalUpload&&draft&&original?.isConnected&&original.value.trim()===text){draft.documentId=r.id;draft.name=name;if($("#docname"))$("#docname").value=name}await refresh();toast("Document saved to your library.");if(modalUpload){closeModal();go("documents")}}
async function runAnalysis(button){capture();const d=drafts[page];if(!d?.text?.trim()){toast("Paste or upload text first.");$("#maintext")?.focus();return}if(d.text.length>100000){toast("Analysis supports up to 100,000 characters. Shorten the text or analyze sections.");return}if(!loaded){toast(loadError||"Workspace is still connecting.");return}
 if(page==="study"&&["PDF Chat","Topic Explainer"].includes(tool)&&!d.question?.trim()){toast("Enter a question or topic.");$("#question").focus();return}
 if(page==="checker"){clearTimeout(window.citeTimer);currentResult=null;paintFixes()}
 const start=++revision,activePage=page,activeTool=tool;button.disabled=true;const before=button.innerHTML;button.innerHTML='<span class="loader"></span> '+(page==="checker"?"Verifying…":"Processing…");$("#result").innerHTML='<div class="empty"><div class="loader"></div><h3>'+ (page==="checker"?"Checking for matching passages":"Processing your text")+'</h3><p>Processing your text in this browser.</p></div>';
 try{const r=await api("/analyze","POST",{kind:activePage,text:d.text,size:d.size,online:d.online,source:d.source,query:d.query,useLibrary:d.useLibrary,documentId:d.documentId,name:d.name||undefined,mode:d.mode,tool:activeTool,question:d.question});await refresh();if(start===revision&&button.isConnected&&page===activePage&&tool===activeTool&&$("#result")){currentResult=r;flashIndex=0;flipped=false;known=new Set();showResult(r);if(page==="study"||window.innerWidth<=1020)$("#result").scrollIntoView({behavior:ws.preferences.reducedMotion?"instant":"smooth",block:"start"});else if(window.scrollY>140)window.scrollTo(0,0);if(r.id)toast("Analysis saved to Reports.")}}catch(e){if(start!==revision||!button.isConnected)return;if($("#result"))$("#result").innerHTML='<div class="note"><strong>Analysis failed</strong><br>'+E(e.message)+'</div>';toast(e.message)}finally{button.disabled=false;button.innerHTML=before}}
function download(name,content,type="text/plain"){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function reportText(r){let lines=["TRACE AI — "+(titles[r.type]||r.tool||"Report"),"Generated: "+r.timestamp,"",r.notes||""];
 if(r.analysis==="style")return [...lines,"AI pattern score: "+r.score+"%",...r.fragments.map(([part,f])=>"["+(f===0?"Low":(f&(f-1))?"High":"Medium")+"] "+part)].join("\n");
 if(r.analysis==="similarity")return [...lines,r.scope||"","Original within checked sources: "+(100-r.direct)+"%","Text overlap: "+r.direct+"%","Matched words: "+r.matched+" of "+r.words,r.coverage,...r.sources.flatMap(s=>["",s.title+" · "+s.direct+"%",s.url||s.access,...s.evidence.flatMap(e=>["Submitted: "+e.passage,"Source: "+e.sourcePassage,"Decision: "+(e.review||"Needs review"),...(e.trail||[]).map(v=>v.at+" "+v.decision)])])].join("\n");
 if(r.type==="detector"){lines.push("Coverage: "+r.coverage,"Words: "+r.words,"Direct overlap: "+(r.direct===null?"N/A":r.direct+"%"),"Lexical similarity: "+(r.lexical===null?"N/A":r.lexical+"%"));for(const s of r.sources){lines.push("",s.title+" — "+s.direct+"% overlap",s.url||s.access);for(const e of s.evidence)lines.push("Submitted: "+e.passage,"Source: "+e.sourcePassage,"Direct "+e.exact+"%; lexical "+e.lexical+"%","Method: five-word comparison and word-frequency cosine. "+s.access,"Decision: "+(e.review||"Needs review"),...(e.trail||[]).map(v=>v.at+" "+v.decision))}}
 if(r.sections)for(const sec of r.sections)lines.push("",sec.heading,...sec.items);if(r.questions)for(const q of r.questions)lines.push("",q.question,...q.choices,"Answer: "+q.answer,q.excerpt);if(r.audit)lines.push("Bibliography entries: "+r.audit.entries,"In-text citations: "+r.audit.mentions,...r.audit.issues.map(x=>x.label+" — "+x.excerpt));if(r.type==="checker")for(const c of r.citations)lines.push("",c.doi+" — "+c.status,c.title,c.authors,String(c.year),c.journal,c.note,c.formatted||"");if(r.flags)for(const f of r.flags)lines.push(f.label+": "+f.count);
 if(r.type==="humanizer")lines.push("","Original:",r.original,"","Improved:",r.improved);if(r.lines)lines.push("",...r.lines);if(r.cards)r.cards.forEach(c=>lines.push("",c.front,c.back,c.excerpt));if(r.type==="study")lines.push("","Words: "+r.words);if(r.tool==="Utilities")lines.push("Characters: "+r.characters,"Reading minutes: "+r.readingMinutes,"Sentences: "+r.sentences);return lines.join("\n")}
function exportReport(r){download("trace-"+r.type+"-report.txt",reportText(r));toast("Report exported.")}
function printReport(r,custom){const iframe=document.createElement("iframe");iframe.style.cssText="position:fixed;width:1px;height:1px;opacity:0;pointer-events:none";document.body.append(iframe);const doc=iframe.contentDocument;doc.open();doc.write('<!doctype html><html><head><title>TRACE AI report</title><style>body{font:12pt system-ui;margin:30pt;color:#17212b;white-space:pre-wrap;overflow-wrap:anywhere}h1{color:#16834a;font-size:20pt}</style></head><body><h1>TRACE AI</h1>'+E(custom??reportText(r))+'</body></html>');doc.close();setTimeout(()=>{iframe.contentWindow.focus();iframe.contentWindow.print();setTimeout(()=>iframe.remove(),30000)},250)}
async function viewDocument(id){const d=await api("/documents/"+id);modal(d.name,'<div class="row"><span class="tag neutral">'+E(d.format)+' · '+E(d.category)+'</span><small>'+wc(d.content)+' words</small></div><input id="viewer-search" class="full" placeholder="Find in document"><div id="viewertext" class="excerpt" style="max-height:45vh;overflow:auto;margin-top:12px">'+E(d.content)+'</div><div class="controls" style="margin-top:12px">'+btn("Run detection","open-doc:detector:"+id,"scan")+btn("Check document","open-doc:checker:"+id,"check","secondary")+btn("Improve writing","open-doc:humanizer:"+id,"feather","secondary")+btn("Study","open-doc:study:"+id,"books","secondary")+btn("Download text","download-doc:"+id,"download","secondary")+'</div>');window.viewerDoc=d;const past=ws.reports.filter(r=>r.document_id===id);$("#modal").insertAdjacentHTML("beforeend",'<div class="rule"></div><h3>Analysis history</h3>'+(past.length?past.map(reportItem).join(""):'<p class="muted">No reports for this document yet.</p>'))}
function confirmDialog(title,desc,action){modal(title,'<p class="muted">'+E(desc)+'</p><div class="controls">'+btn("Cancel","close-modal","","secondary")+btn("Confirm",action,"trash","danger")+'</div>')}
async function act(action,el){try{
 if(action.startsWith("go:"))return go(action.slice(3));
 if(action.startsWith("theme:")){applyTheme(action.split(":")[1]);closePopup();return}
 if(action.startsWith("practice:")){practiceSwitch(Number(action.slice(9)));return}
 if(action.startsWith("tool:")){if(currentResult?.questions&&currentResult.cards){practiceSwitch(action.includes("Flashcards")?0:1);$("#result").scrollIntoView({block:"start"});return}capture();tool=action.slice(5);currentResult=null;render();return}
 const [cmd,id,extra]=action.split(":");
 if(["fix","proof-filter","proof-pdf","proof-share","correct-cite","ignore-cite","insert-cite","cite"].includes(cmd))return await proofAction(cmd,id);
 if(cmd==="open-plan"){modal("Saved sessions",ws.sessions.map(sessionItem).join(""));return}
 if(cmd==="answer"){checkAnswer(+id,el);return}
 if(cmd==="day"){chosenDate=id;render();return}

 if(cmd==="toggle-sidebar"){if(innerWidth<=800)document.body.classList.toggle("drawer");else{document.body.classList.toggle("collapse");localStorage.setItem("trace-pages-sidebar",document.body.classList.contains("collapse")?"collapsed":"expanded");setTimeout(()=>movePill(false),100)}}
 else if(cmd==="theme-menu")showPopup("theme",["light","dark","sage"].map(t=>'<button data-action="theme:'+t+'">'+icon(t==="light"?"sun":t==="dark"?"moon":"leaf")+' '+capitalize(t)+' mode '+(theme===t?icon("checkmark"):"")+'</button>').join(""));
 else if(cmd==="profile")showPopup("profile",'<div style="padding:9px"><strong>'+E(ws.user.name)+'</strong><div class="muted">'+E(ws.user.email)+'</div></div><button data-action="go:settings">'+icon("settings")+' Settings</button>');
 else if(cmd==="notifications")showPopup("notifications",'<div style="padding:9px"><strong>Notifications</strong><p class="muted" style="margin-top:5px">'+(ws.reports.length?"Recent completed work":"You’re all caught up.")+'</p></div>'+ws.reports.slice(0,3).map(r=>'<button data-action="view-report:'+r.id+'">'+icon("checkmark")+' '+E(r.name)+'</button>').join(""));
 else if(cmd==="search")searchModal();
 else if(cmd==="close-modal")closeModal();

 else if(cmd==="retry")await refresh(true);
 else if(cmd==="upload-dialog"){if(editorMeta[page]&&$("#file"))$("#file").click();else uploadDialog()}
 else if(cmd==="clear-text"){if(page==="checker")reportTab="All";loadDraft("","","TEXT",null);if($("#library"))$("#library").value="";$("#maintext").focus()}
 else if(cmd==="edit-text"){editText();$("#maintext").focus()}
 else if(cmd==="save-upload")await saveText(true);
 else if(cmd==="save-text")await saveText();
 else if(cmd==="analyze")await runAnalysis(el);
 else if(cmd==="view-doc")await viewDocument(id);
 else if(cmd==="download-doc"){const d=await api("/documents/"+id);download(d.name.replace(/\.[^.]+$/,"")+".txt",d.content)}
 else if(cmd==="open-doc"){const d=await api("/documents/"+extra);if(id==="study")tool="Flashcards";go(id);drafts[id]={text:d.content,name:d.name,documentId:d.id,format:d.format,useLibrary:true};render()}
 else if(cmd==="rename-doc"){const d=ws.documents.find(x=>x.id===id);modal("Rename document",'<label class="label">Name</label><input id="renamevalue" class="full" value="'+E(d.name)+'"><label class="label" style="margin-top:10px">Category</label><select id="renamecategory" style="width:100%">'+["Academic Projects","Research Papers","Assignments","Reports","Study Material","Other"].map(x=>'<option '+(x===d.category?"selected":"")+'>'+x+'</option>').join("")+'</select><div style="margin-top:12px">'+btn("Save changes","rename-confirm:"+id,"checkmark")+'</div>')}
 else if(cmd==="rename-confirm"){await api("/documents/"+id,"PATCH",{name:$("#renamevalue").value,category:$("#renamecategory").value});closeModal();await refresh(true);toast("Document updated.")}
 else if(cmd==="delete-doc")confirmDialog("Delete document?","Its extracted text will be removed. Existing reports will be retained.","delete-doc-confirm:"+id);
 else if(cmd==="delete-doc-confirm"){await api("/documents/"+id,"DELETE");closeModal();await refresh(true);toast("Document deleted.")}
 else if(cmd==="view-report"){const r=ws.reports.find(x=>x.id===id);if(!r)return;currentResult={...r.payload,id:r.id};flashIndex=0;flipped=false;known=new Set();modal(r.name,'<section id="modal-result"></section><div style="margin-top:10px">'+btn("Delete report","delete-report:"+id,"trash","secondary")+'</div>');showResult(currentResult,$("#modal-result"))}
 else if(cmd==="download-report"){const r=ws.reports.find(x=>x.id===id);if(r)exportReport(r.payload)}
 else if(cmd==="bookmark"){const r=ws.reports.find(x=>x.id===id);await api("/reports/"+id,"PATCH",{bookmarked:!r.bookmarked});await refresh(true);toast(r.bookmarked?"Bookmark removed.":"Report bookmarked.")}
 else if(cmd==="delete-report")confirmDialog("Delete report?","This report and its stored evidence will be removed.","delete-report-confirm:"+id);
 else if(cmd==="delete-report-confirm"){await api("/reports/"+id,"DELETE");currentResult=null;closeModal();await refresh(true);toast("Report deleted.")}
 else if(cmd==="download-current"&&currentResult)exportReport(currentResult);
 else if(cmd==="print-current"&&currentResult)printReport(currentResult);
 else if(cmd==="copy-improved"&&currentResult){await navigator.clipboard.writeText(currentResult.improved);toast("Improved text copied.")}
 else if(["use-improved","restore-original"].includes(cmd)&&currentResult){const v=cmd==="use-improved"?currentResult.improved:currentResult.original;const r=currentResult;go("humanizer");drafts.humanizer={...(drafts.humanizer||{}),text:v,documentId:null};currentResult=r;render();toast(cmd==="use-improved"?"Improved text loaded.":"Original restored.")}
 else if(["flip","known","unknown"].includes(cmd)&&currentResult?.cards){if(cmd==="flip")flipped=!flipped;else{if(cmd==="known")known.add(flashIndex);else known.delete(flashIndex);const reportId=currentResult.id;const updated=await api("/reports/"+reportId,"PATCH",{known:[...known]});const saved=ws.reports.find(r=>r.id===reportId);if(saved)saved.payload=updated;if(currentResult?.id!==reportId)return;currentResult=updated;flashIndex=(flashIndex+1)%currentResult.cards.length;flipped=false}renderCard(currentResult)}
 else if(cmd==="add-session"){if(!$("#due").value){toast("Select a study date.");return}await api("/sessions","POST",{title:$("#sessiontitle").value,subject:$("#subject").value,due:$("#due").value});await refresh(true);toast("Study session added.")}
 else if(cmd==="delete-session"){await api("/sessions/"+id,"DELETE");await refresh(true);toast("Study session removed.")}
 else if(cmd==="save-prefs"){const p={...ws.preferences,reducedMotion:$("#reduced").checked,citationStyle:$("#citationpref").value,writingStyle:$("#writingpref").value};await api("/preferences","POST",p);ws.preferences=p;document.body.classList.toggle("reduce-motion",p.reducedMotion);toast("Preferences saved.")}
 else if(cmd==="export-data"){const docs=await Promise.all(ws.documents.map(d=>api("/documents/"+d.id)));download("trace-ai-workspace.json",JSON.stringify({...ws,documents:docs},null,2),"application/json");toast("Workspace data exported.")}
 else if(cmd==="delete-data")confirmDialog("Delete all workspace data?","This permanently removes all your documents, reports, study plans and preferences from this workspace.","delete-data-confirm");
 else if(cmd==="delete-data-confirm"){await api("/privacy/delete","POST",{confirm:true});drafts={};currentResult=null;closeModal();await refresh(true);toast("Workspace data deleted.")}
 }catch(e){toast(e.message||"Could not complete the request.")}}
document.addEventListener("click",e=>{const nav=e.target.closest("[data-page]");if(nav){go(nav.dataset.page);return}const el=e.target.closest("[data-action]");if(el){act(el.dataset.action,el);return}if(!e.target.closest("#popup"))closePopup();if(e.target===$("#modalback"))closeModal();if(e.target===$("#overlay"))document.body.classList.remove("drawer")});
document.addEventListener("change",async e=>{const t=e.target;try{if(t.dataset.review){await saveReview(t);return}if(t.id==="online-lookup"){drafts.checker.online=t.checked;resetReport();return}if(t.id==="mode")capture();if(t.type==="file"&&t.files[0])await handleFile(t.files[0],t.id);if(t.id==="library"&&t.value){const d=await api("/documents/"+t.value);if(!t.isConnected||t.value!==d.id)return;loadDraft(d.content,d.name,d.format,d.id);toast("Document loaded.")}if(t.id==="range"){range=t.value;render()}if(t.id==="category"){category=t.value;render()}if(t.id==="sort"){sort=t.value;render()}if(t.id==="reduced"){ws.preferences.reducedMotion=t.checked;document.body.classList.toggle("reduce-motion",t.checked);await api("/preferences","POST",ws.preferences)}if(t.dataset.session){await api("/sessions/"+t.dataset.session,"PATCH",{done:t.checked});await refresh(true)}}catch(e){toast(e.message)}});
document.addEventListener("input",e=>{const t=e.target;if(["maintext","mode","quiz-length","research-query","sourcetext","use-library"].includes(t.id))resetReport();if(t.id==="maintext"){if(!t.value.trim()&&drafts[page]){Object.assign(drafts[page],{documentId:null,name:"",format:"TEXT"});if($("#library"))$("#library").value=""}if($("#file-status"))$("#file-status").textContent="";$("#wordcount").textContent=wc(t.value)+" words";capture()}if(t.id==="globalfilter")searchResults(t.value);if(t.id==="filter"){filter=t.value;const focus=t.selectionStart;render();$("#filter").focus();$("#filter").setSelectionRange(focus,focus)}if(t.id==="viewer-search"&&window.viewerDoc){let d=window.viewerDoc.content,q=t.value;let pos=q?d.toLowerCase().indexOf(q.toLowerCase()):-1;$("#viewertext").innerHTML=pos<0?E(d):E(d.slice(0,pos))+'<mark id="foundmark">'+E(d.slice(pos,pos+q.length))+'</mark>'+E(d.slice(pos+q.length));if(pos>=0)$("#foundmark").scrollIntoView({block:"nearest"})}});
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();searchModal()}if(e.key==="Escape"){closeModal();closePopup();document.body.classList.remove("drawer")}if(e.target.classList.contains("flashcard")&&["Enter"," "].includes(e.key)){e.preventDefault();act("flip",e.target)}});
window.addEventListener("resize",()=>movePill(false));
if(localStorage.getItem("trace-pages-sidebar")==="collapsed")document.body.classList.add("collapse");document.documentElement.dataset.theme=theme;
if(titles[location.hash.slice(1)])page=location.hash.slice(1);shell();render();refresh(true);

})();