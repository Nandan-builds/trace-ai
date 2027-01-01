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
 const {records,index}=referenceModel??=JSON.parse(referenceJSON);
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
 const params=new URLSearchParams({action:"query",format:"json",formatversion:"2",generator:"search",gsrsearch:q,gsrnamespace:"0",gsrlimit:"5",prop:"extracts",explaintext:"1",exintro:"1",exlimit:"5",redirects:"1"});
 try{
  const resp=await fetch("https://en.wikipedia.org/w/api.php?"+params,{headers:{"User-Agent":"TRACEAI/2.0 (https://trace-ai-workspace.siva-mouli-8838.chatgpt.site)"},signal:AbortSignal.timeout(5200)});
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
