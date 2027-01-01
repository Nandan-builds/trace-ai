// English spelling is local to the browser. Only offer a dictionary edit when it is unambiguous.
let proofDraft="",spellWords,spellLoad,proofTimer,proofEdits=[],reportTab="All",citationRows=[],ignoredCites=new Set(),changedReport=false;
function getWords(){
 if(!spellLoad)spellLoad=fetch("/reader/english.txt").then(async r=>{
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
