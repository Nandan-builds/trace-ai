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
