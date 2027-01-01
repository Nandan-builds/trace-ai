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
 const data=[["detector","doc","Documents analyzed",new Set(analyses.map(r=>r.document_id||r.id)).size],["checker","report","Reports generated",reports.length],["humanizer","link","DOIs verified",new Set(reports.flatMap(r=>(r.payload.citations||[]).filter(c=>c.status==="Metadata found").map(c=>c.doi))).size],["study","clock","Study sessions",ws.sessions.filter(s=>s.done&&Date.parse(s.created)>=since).length+reports.filter(r=>r.kind==="study").length]];
 return '<div class="stats">'+data.map(([k,i,l,n])=>'<div class="stat '+k+'"><div class="stat-icon">'+icon(i)+'</div><div><strong>'+(!loaded?"—":n)+'</strong><small>'+l+'</small></div></div>').join("")+'</div>';
}
function home(){
 const first=ws.user.name.split(/[\s@]/)[0]||"";
 const greeting=!loaded||!first||first==="Preview"?"Welcome back":"Welcome back, "+E(capitalize(first));
 const rangeMenu='<select class="range" aria-label="Overview period" id="range">'+["All time","7 days","30 days","90 days"].map(v=>'<option value="'+v+'" '+(range===v?'selected':'')+'>'+(v==="All time"?v:"Last "+v)+'</option>').join("")+'</select>';
 return '<section class="hero"><div class="intro"><h1>'+greeting+'</h1><div class="tagline">Detect. Check. Humanize. Study.</div><p>Your intelligent academic workspace for originality, research and better writing.</p></div><div class="heroart">'+wave()+'</div></section>'+
 (loadError?'<div class="note" style="margin-bottom:15px">'+E(loadError)+' <button class="textbtn" data-action="retry">Retry</button></div>':'')+
 '<div class="featuregrid">'+features.map(([k,t,i,p,b])=>'<article class="feature '+k+'"><div class="art">'+art(k)+'</div><div class="featurecopy"><h3>'+t+'</h3><p>'+p+'</p><button data-action="go:'+k+'">'+icon(i)+b+'</button></div></article>').join("")+'</div>'+
 '<section class="overview"><div class="sectionhead"><h2>Workspace overview</h2>'+rangeMenu+'</div>'+stats()+'</section>'+
 '<div class="lowergrid">'+panel("Recent analyses",ws.reports.length?'<div class="rows">'+ws.reports.slice(0,4).map(reportItem).join("")+'</div>':empty("report","No analyses yet","Your reports will appear here after your first check."),'<button class="textbtn" data-action="go:reports">View all</button>')+
 panel("Study planner",studyWeek(),iconButton("plus","plan","Add study session"))+'</div>'+
 '<div style="margin-top:18px">'+panel("Recent documents",ws.documents.length?ws.documents.slice(0,4).map(docItem).join(""):empty("folder","No saved documents","Upload material to build your private document library.",btn("Upload document","upload-dialog","upload","secondary")),'<button class="textbtn" data-action="go:documents">View library</button>')+'</div>';
}
