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
let ws={user:{name:"Researcher",email:""},documents:[],reports:[],sessions:[],preferences:{}},page="home",theme=localStorage.getItem("trace-theme")||"light",tool="Flashcards",loaded=false,loadError="",drafts={},currentResult=null,flashIndex=0,flipped=false,known=new Set(),filter="",category="All",sort="Newest",popupType="";
const btn=(label,action,ic="",cls="")=>'<button class="btn '+cls+'" data-action="'+E(action)+'">'+(ic?icon(ic):"")+E(label)+'</button>';
const iconButton=(ic,action,label)=>'<button class="iconbtn" data-action="'+E(action)+'" title="'+E(label)+'" aria-label="'+E(label)+'">'+icon(ic)+'</button>';
const header=(title,sub,actions="")=>'<div class="pagehead"><div><h1>'+E(title)+'</h1><p>'+E(sub)+'</p></div>'+actions+'</div>';
const empty=(ic,title,desc,action="")=>'<div class="empty"><div class="emptyicon">'+icon(ic)+'</div><h3>'+E(title)+'</h3><p>'+E(desc)+'</p>'+action+'</div>';
const panel=(title,body,action="")=>'<section class="panel"><div class="panelhead"><h2>'+E(title)+'</h2>'+action+'</div>'+body+'</section>';
const date=s=>s?new Date(s).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}):"";
const wc=t=>String(t||"").match(/[\p{L}\p{N}]+/gu)?.length||0;
const capitalize=s=>s.charAt(0).toUpperCase()+s.slice(1);
function toast(m){const t=$("#toast");t.textContent=m;t.classList.remove("hidden");clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.classList.add("hidden"),4500)}
async function api(p,method="GET",body){const r=await fetch("/api"+p,{method,headers:{"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||"Request failed.");return d}
async function refresh(renderNow=false){try{ws=await api("/workspace");loaded=true;loadError="";if(ws.preferences.reducedMotion)document.body.classList.add("reduce-motion")}catch(e){loadError=e.message}if(renderNow){shell();render()}}
function applyTheme(t,persist=true){if(!["light","dark","sage"].includes(t))return;theme=t;document.documentElement.dataset.theme=t;if(persist)localStorage.setItem("trace-theme",t);shell();if(page==="settings")render()}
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
function settings(){const p=ws.preferences;return header("Settings","Personalize appearance, academic preferences and privacy.")+'<div class="stack">'+panel("Appearance",'<div class="themes">'+["light","dark","sage"].map(t=>'<button class="theme-card '+(theme===t?"selected":"")+'" data-action="theme:'+t+'"><div class="theme-preview '+t+'"><div class="mini-sidebar"><div></div><div></div><div></div></div><div class="mini-main"><div></div><div></div><div></div></div></div><strong>'+capitalize(t)+' mode</strong></button>').join("")+'</div><label class="check" style="margin-top:12px"><input type="checkbox" id="reduced" '+(p.reducedMotion?"checked":"")+'> Reduce motion</label>')+panel("Account",'<div class="row"><div><strong>'+E(ws.user.name)+'</strong><div class="muted">'+E(ws.user.email||"Private workspace")+'</div></div><span class="tag">ChatGPT sign-in</span></div><div class="rule"></div><p class="muted">Your identity and access are managed by ChatGPT. No separate password is stored.</p><a class="btn secondary" href="/signout-with-chatgpt?return_to=/" target="_top" style="margin-top:12px">'+icon("logout")+' Sign out</a>')+panel("Academic preferences",'<div class="workspace-grid"><div><label class="label" for="citationpref">Default citation style</label><select id="citationpref" style="width:100%">'+["APA","MLA","IEEE","Chicago","Harvard"].map(x=>'<option '+(x===(p.citationStyle||"APA")?"selected":"")+'>'+x+'</option>').join("")+'</select></div><div><label class="label" for="writingpref">Preferred writing style</label><select id="writingpref" style="width:100%">'+["Academic","Professional","Simple and Clear","Formal","Concise","Detailed Explanation","Research Paper Style"].map(x=>'<option '+(x===(p.writingStyle||"Academic")?"selected":"")+'>'+x+'</option>').join("")+'</select></div></div><div style="margin-top:14px">'+btn("Save preferences","save-prefs","checkmark")+'</div>')+panel("Privacy and data",'<p class="muted" style="margin-bottom:14px">Your extracted document text, results and study sessions are stored under your authenticated user identity. Original binary files are not retained. Records remain until deleted. Deleting a document does not delete its reports.</p><div class="controls">'+btn("Export my data","export-data","download","secondary")+btn("Delete all workspace data","delete-data","trash","danger")+'</div>')+'</div>'}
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
 const start=++revision,activePage=page,activeTool=tool;button.disabled=true;const before=button.innerHTML;button.innerHTML='<span class="loader"></span> '+(page==="checker"?"Verifying…":"Processing…");$("#result").innerHTML='<div class="empty"><div class="loader"></div><h3>'+ (page==="checker"?"Checking for matching passages":"Processing your text")+'</h3><p>Results will appear when the server completes the request.</p></div>';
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

 if(cmd==="toggle-sidebar"){if(innerWidth<=800)document.body.classList.toggle("drawer");else{document.body.classList.toggle("collapse");localStorage.setItem("trace-sidebar",document.body.classList.contains("collapse")?"collapsed":"expanded");setTimeout(()=>movePill(false),100)}}
 else if(cmd==="theme-menu")showPopup("theme",["light","dark","sage"].map(t=>'<button data-action="theme:'+t+'">'+icon(t==="light"?"sun":t==="dark"?"moon":"leaf")+' '+capitalize(t)+' mode '+(theme===t?icon("checkmark"):"")+'</button>').join(""));
 else if(cmd==="profile")showPopup("profile",'<div style="padding:9px"><strong>'+E(ws.user.name)+'</strong><div class="muted">'+E(ws.user.email)+'</div></div><button data-action="go:settings">'+icon("settings")+' Settings</button><a href="/signout-with-chatgpt?return_to=/" target="_top" style="display:block;padding:10px;text-decoration:none;color:var(--ink)">'+icon("logout")+' Sign out</a>');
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
if(localStorage.getItem("trace-sidebar")==="collapsed")document.body.classList.add("collapse");document.documentElement.dataset.theme=theme;
if(titles[location.hash.slice(1)])page=location.hash.slice(1);shell();render();refresh(true);
