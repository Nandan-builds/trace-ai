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
