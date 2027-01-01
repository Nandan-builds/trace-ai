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
