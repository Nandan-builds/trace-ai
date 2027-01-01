const editorMeta={
 detector:["Look for AI writing patterns and review the signals in each sentence.","Check for AI","scan","AI detection report","Check your text to see a score and color-coded underlines."],
 checker:["Compare your writing with source material to find matching passages.","Check plagiarism","check","Verification report","Your report will show the share of matching words and the sources they appear in."],
 humanizer:["Refine your wording and compare the changes with your original.","Improve text","feather","Improved text","Check the suggested edits here, then copy or reuse the revised text."]
};
function legend(){
 return '<div class="signalkey">'+["High","Medium","Low"].map(l=>'<span class="'+l.toLowerCase()+'"><i></i>'+l+'</span>').join("")+'</div>';
}
function readyPanel(k){
 if(!editorMeta[k])return loadingResult();
 const [, ,ic,title,hint]=editorMeta[k];
 return '<h2>'+title+'</h2><div class="awaiting"><div class="emptyicon">'+icon(ic)+'</div><p>'+hint+'</p>'+(k==="detector"?legend():"")+'</div>';
}
function modulePage(k){
 const d=drafts[k]||(drafts[k]={useLibrary:true});
 const [sub,action,ic]=editorMeta[k];
 const options=k==="humanizer"?'<div class="modebar"><label for="mode">Writing mode</label>'+modeSelect(["Academic","Professional","Simple and Clear","Formal","Concise","Detailed Explanation","Research Paper Style"],d.mode||ws.preferences.writingStyle||"Academic")+'</div>':"";
 const compare=k==="checker"?'<section class="panel comparewith"><h2>Comparison sources</h2><p class="muted">Paste a source, use saved documents or find research abstracts.</p>'+
 '<textarea id="sourcetext" aria-label="Comparison source" placeholder="Paste source text to compare…">'+E(d.source||"")+'</textarea>'+
 '<label class="check"><input type="checkbox" id="use-library" '+(d.useLibrary!==false?"checked":"")+'>Use up to 8 recent documents ('+Math.min(8,ws.documents.filter(x=>x.id!==d.documentId).length)+' available)</label>'+
 '<input aria-label="Search research abstracts" id="research-query" class="full" maxlength="180" placeholder="Paper title or keywords (optional)" value="'+E(d.query||"")+'"><small>Only these keywords go to Crossref to find up to five abstracts.</small></section>':"";
 const text='<div class="panel editor"><div class="panelhead"><h2><label for="maintext">Original text</label></h2><div class="controls"><button class="textbtn hidden" id="edit-text" data-action="edit-text">Edit text</button><button class="textbtn" data-action="clear-text">Clear</button></div></div>'+
 '<textarea id="maintext" aria-label="Original text" placeholder="Paste or type your text here…">'+E(d.text||"")+'</textarea><div id="annotated" tabindex="0" class="hidden" aria-label="Analyzed sentences"></div>'+options+
 '<div class="row editorfooter"><small id="wordcount">'+wc(d.text)+' words</small>'+btn(action,"analyze",ic)+'</div>'+
 drop()+librarySelect()+'<button class="textbtn" data-action="save-text">'+icon("folder")+' Save to My Documents</button></div>';
 const result='<section class="panel reportpanel" id="result" aria-live="polite">'+readyPanel(k)+'</section>';
 return header(titles[k],sub)+'<div class="editgrid '+k+'">'+text+'<div class="reportstack">'+compare+result+'</div></div>';
}
let revision=0;
function editText(){
 if(!$("#annotated"))return;
 $("#annotated").classList.add("hidden");$("#edit-text").classList.add("hidden");$("#maintext").classList.remove("hidden");
}
function resetReport(){
 revision++;editText();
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
 let html=r.analysis==="style"?scoreReport(r,inline):r.analysis==="similarity"?similarityReport(r):
 '<h2>Improved text</h2><div class="excerpt revised">'+highlightChanges(r.original,r.improved)+'</div><div class="controls">'+btn("Copy text","copy-improved","copy")+btn("Use improved text","use-improved","edit","secondary")+btn("Restore original","restore-original","history","secondary")+'</div><p class="explanation">'+(r.changed?"Review the highlighted edits. ":"No changes suggested. ")+E(r.notes)+'</p>';
 target.innerHTML=html+(r.direct===null?"":'<div class="reportbuttons">'+actions+'</div>');
}
