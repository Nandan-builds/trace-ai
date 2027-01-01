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
