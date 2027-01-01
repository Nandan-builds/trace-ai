import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import worker from "../worker/index.js";
const sqlite=new DatabaseSync(":memory:");sqlite.exec(readFileSync("drizzle/0000_workspace.sql","utf8"));
const db={prepare(sql){return {bind(...args){return {async all(){return {results:sqlite.prepare(sql).all(...args)}},async first(){return sqlite.prepare(sql).get(...args)||null},async run(){return sqlite.prepare(sql).run(...args)}}}}},async batch(arr){return Promise.all(arr.map(x=>x.run()))}};
async function req(path,method="GET",body,user="user-a"){const headers={"content-type":"application/json"};if(user)headers["oai-authenticated-user-id"]=user;const r=await worker.fetch(new Request("https://trace.test"+path,{method,headers,...(body?{body:JSON.stringify(body)}:{})}),{DB:db});return {status:r.status,data:await r.json()}}
assert.equal((await req("/api/workspace","GET",null,"")).status,401);
assert.equal((await req("/api/workspace")).data.documents.length,0);
let d=(await req("/api/documents","POST",{name:"Research draft",format:"TXT",content:"Research integrity requires transparent evidence and responsible evaluation. Originality and similarity are distinct."})).data;
assert.ok(d.id);
assert.equal((await req("/api/documents/"+d.id,"GET",null,"user-b")).status,404);
const analysis=(await req("/api/analyze","POST",{kind:"checker",online:false,text:"Research integrity requires transparent evidence and responsible evaluation.",source:"Research integrity requires transparent evidence and responsible evaluation.",useLibrary:false})).data;
assert.equal(analysis.direct,100);assert.ok(analysis.sources[0].evidence.length>0);
const noSource=(await req("/api/analyze","POST",{kind:"checker",online:false,text:"Only my document is available.",useLibrary:false})).data;assert.equal(noSource.direct,0);
const detector=(await req("/api/analyze","POST",{kind:"detector",text:"Furthermore, our study covers books, papers, and printed material. Moreover, a small sample could miss infrequent events. I took the train."})).data;
assert.equal(detector.levels.high.count,1);assert.equal(detector.levels.medium.count,1);assert.equal(detector.levels.low.count,1);
assert.equal(detector.score,Math.round(100*(detector.words-4)/detector.words));
assert.equal((await req("/api/analyze","POST",{kind:"checker",online:false,text:"A brief test."})).status,400);
const humanizer=(await req("/api/analyze","POST",{kind:"humanizer",text:"i will will use this in order to improve clarity (Smith, 2020).",mode:"Concise"})).data;
assert.ok(humanizer.improved.includes("I will use this to improve clarity"));assert.ok(humanizer.improved.includes("(Smith, 2020)"));
const flash=(await req("/api/analyze","POST",{kind:"study",tool:"Flashcards",text:"Research integrity requires transparent evidence and responsible evaluation. Academic originality supports responsible scholarship."})).data;assert.ok(flash.cards.length);
assert.equal((await req("/api/sessions","POST",{title:"Revision",subject:"Biology"})).status,200);
assert.equal((await req("/api/workspace")).data.reports.length,5);
assert.equal((await req("/api/workspace","GET",null,"user-b")).data.documents.length,0);
await req("/api/reports/"+analysis.id,"PATCH",{bookmarked:true});assert.ok((await req("/api/workspace")).data.reports.find(r=>r.id===analysis.id).bookmarked);
await req("/api/privacy/delete","POST",{confirm:true});assert.equal((await req("/api/workspace")).data.documents.length,0);
console.log("PASS: authentication, ownership, document storage, exact overlap, no-source handling, AI pattern levels, editing/citation preservation, flashcards, study planning, bookmarks and privacy deletion.");
const sample="Academic integrity requires transparent evidence and responsible evaluation. Research findings depend on accurate experimental measurements.";
const a=(await req("/api/analyze","POST",{kind:"checker",online:false,text:sample,source:sample})).data;
const review={review:{source:0,passage:0,decision:"Citation needed"}};
assert.equal((await req("/api/reports/"+a.id,"PATCH",review,"user-b")).status,404);
let approved=(await req("/api/reports/"+a.id,"PATCH",review)).data;
assert.equal(approved.sources[0].evidence[0].trail[0].decision,"Citation needed");
const partial=(await req("/api/analyze","POST",{kind:"checker",online:false,text:"One two three four five six seven eight nine ten.",source:"ONE, two three four five six."})).data;
assert.equal(partial.direct,60);assert.equal(partial.matched,6);
assert.equal((await req("/api/documents","POST",{name:"Report",format:"DOC",content:sample})).status,200);
for(const mode of ["Multiple choice","True / False","Short answer","Fill-in-the-blank"]){
 let quiz=(await req("/api/analyze","POST",{kind:"study",text:sample,tool:"Quiz Generator",mode})).data;
 assert.equal(quiz.questions.length,5);assert.ok(quiz.cards.length);
 for(const q of quiz.questions)assert.ok(q.choices.length?q.choices.includes(q.answer):q.excerpt.toLowerCase().includes(q.answer));
}
const deck=(await req("/api/analyze","POST",{kind:"study",text:sample,tool:"Flashcards"})).data;
assert.deepEqual((await req("/api/reports/"+deck.id,"PATCH",{known:[0,1,3]})).data.known,[0,1,3]);
const notes=(await req("/api/analyze","POST",{kind:"study",text:"Chapter 1\nFirst finding\nChapter 2\nSecond finding",tool:"Notes Generator"})).data;
assert.equal(notes.sections.length,2);
const page=await worker.fetch(new Request("https://trace.test/"),{DB:db});const html=await page.text();const source=html.split("<script>")[1].split("</script>")[0];new Function(source);
console.log("PASS: evidence review, access controls, partial matches, four quiz modes, study progress, section notes and bundled browser script.");
const originalFetch=globalThis.fetch;
try{
 globalThis.fetch=async u=>{assert.ok(u.includes("query.bibliographic=Research%20topic"));assert.ok(!u.includes("transparent"));return Response.json({message:{items:[{title:["Test fixture"],DOI:"10.0000/fixture",abstract:sample}]}})};
 const search=(await req("/api/analyze","POST",{kind:"checker",online:true,query:"Research topic",text:sample})).data;
 assert.equal(search.sources[0].direct,100);assert.equal(search.sources[0].url,"https://doi.org/10.0000/fixture");
 globalThis.fetch=async()=>{throw Error("Simulated offline")};
 const fail=(await req("/api/analyze","POST",{kind:"checker",online:true,query:"topic",text:sample})).data;
 assert.equal(fail.direct,0);assert.match(fail.coverage,/unavailable/);
}finally{globalThis.fetch=originalFetch}
console.log("PASS: simulated abstract retrieval and offline behavior.");
for(const file of ["pdf.min.mjs","pdf.worker.min.mjs"]){
 const response=await worker.fetch(new Request("https://trace.test/reader/"+file),{DB:db});
 assert.match(response.headers.get("content-type"),/javascript/);
 assert.equal(await response.text(),readFileSync("worker/vendor/"+file,"utf8"));
}
assert.ok(!html.includes("Run import tests"));
const checkSaved=(await req("/api/analyze","POST",{kind:"checker",online:false,text:sample,useLibrary:true,source:sample})).data;
assert.equal(checkSaved.sources.length,2);assert.equal(checkSaved.matched,checkSaved.words);
assert.equal((await req("/api/analyze","POST",{kind:"checker",online:false,text:sample,useLibrary:true},"user-b")).data.direct,0);
assert.equal((await req("/api/analyze","POST",{kind:"checker",online:false,text:sample,source:"A local library serves many readers."})).data.direct,0);
console.log("PASS: PDF assets, duplicate source coverage, private library scope and zero overlap.");
const passage="It was the best of times, it was the worst of times.";
const indexed=(await req("/api/analyze","POST",{kind:"checker",online:false,text:passage})).data;
assert.equal(indexed.direct,100);assert.ok(indexed.indexed>1000);assert.equal(indexed.sources[0].author,"Dickens");
const wikiText="Photosynthesis converts light into chemical energy in plants.";
try{
 const requests=[];
 globalThis.fetch=async url=>{requests.push(url);return url.startsWith("https://en.wikipedia.org/")?Response.json({query:{pages:[{title:"Photosynthesis",pageid:101,extract:wikiText}]}}):Response.json({message:{items:[]}})};
 const wiki=(await req("/api/analyze","POST",{kind:"checker",online:true,text:wikiText+" PrivateName."})).data;
 assert.equal(wiki.direct,89);assert.ok(requests.length>1);assert.ok(requests.every(url=>!url.toLowerCase().includes("privatename")));
 requests.length=0;await req("/api/analyze","POST",{kind:"checker",online:false,text:wikiText});assert.equal(requests.length,0);
}finally{globalThis.fetch=originalFetch}
console.log("PASS: trained reference lookup, automatic topic search, privacy filtering and offline mode.");
for(const [text,size] of [["A short line.",5],["Red blue",10],["Water vapor forms clouds and rain falls on the ground. Rivers carry water to the ocean.",10],["पृथ्वी सूर्य के चारों ओर घूमती है।",6]]){
 const result=(await req("/api/analyze","POST",{kind:"study",tool:"Quiz Generator",text,size,mode:"Multiple choice"})).data;
 assert.equal(result.questions.length,size);
 assert.ok(result.cards.length&&result.cards.every(c=>c.front.includes("_____")&&c.excerpt.includes(c.back)));
 assert.equal(new Set(result.questions.map(q=>q.question)).size,size);
}
console.log("PASS: paired flashcards and 5–10 question quizzes");
