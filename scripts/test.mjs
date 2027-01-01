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
const analysis=(await req("/api/analyze","POST",{kind:"detector",text:"Research integrity requires transparent evidence and responsible evaluation.",source:"Research integrity requires transparent evidence and responsible evaluation.",useLibrary:false})).data;
assert.equal(analysis.direct,100);assert.ok(analysis.sources[0].evidence.length>0);
const noSource=(await req("/api/analyze","POST",{kind:"detector",text:"Only my document.",useLibrary:false})).data;assert.equal(noSource.direct,null);
const checker=(await req("/api/analyze","POST",{kind:"checker",text:"A   spacing issue and hidden\u200B text."})).data;assert.equal(checker.flags.length,2);
const humanizer=(await req("/api/analyze","POST",{kind:"humanizer",text:"i will will use this in order to improve clarity (Smith, 2020).",mode:"Concise"})).data;
assert.ok(humanizer.improved.includes("I will use this to improve clarity"));assert.ok(humanizer.improved.includes("(Smith, 2020)"));
const flash=(await req("/api/analyze","POST",{kind:"study",tool:"Flashcards",text:"Research integrity requires transparent evidence and responsible evaluation. Academic originality supports responsible scholarship."})).data;assert.ok(flash.cards.length);
assert.equal((await req("/api/sessions","POST",{title:"Revision",subject:"Biology"})).status,200);
assert.equal((await req("/api/workspace")).data.reports.length,5);
assert.equal((await req("/api/workspace","GET",null,"user-b")).data.documents.length,0);
await req("/api/reports/"+analysis.id,"PATCH",{bookmarked:true});assert.ok((await req("/api/workspace")).data.reports.find(r=>r.id===analysis.id).bookmarked);
await req("/api/privacy/delete","POST",{confirm:true});assert.equal((await req("/api/workspace")).data.documents.length,0);
console.log("PASS: authentication, ownership, document storage, exact overlap, no-source handling, integrity, editing/citation preservation, flashcards, study planning, bookmarks and privacy deletion.");
const sample="Academic integrity requires transparent evidence and responsible evaluation. Research findings depend on accurate experimental measurements.";
const a=(await req("/api/analyze","POST",{kind:"detector",text:sample,source:sample})).data;
const review={review:{source:0,passage:0,decision:"Citation needed"}};
assert.equal((await req("/api/reports/"+a.id,"PATCH",review,"user-b")).status,404);
let approved=(await req("/api/reports/"+a.id,"PATCH",review)).data;
assert.equal(approved.sources[0].evidence[0].trail[0].decision,"Citation needed");
const library=(await req("/api/analyze","POST",{kind:"checker",text:"Visual comparison [1] and a missing reference [3].\nReferences\n[1] Author. Research title and observations. 2001.\n[2] Another author. Results. 2022.",mode:"IEEE"})).data;
assert.equal(library.audit.entries,2);assert.equal(library.audit.mentions,2);assert.equal(library.audit.total,2);
for(const mode of ["Multiple choice","True / False","Short answer","Fill-in-the-blank"]){
 let quiz=(await req("/api/analyze","POST",{kind:"study",text:sample,tool:"Quiz Generator",mode})).data;
 assert.equal(quiz.questions.length,2);
 for(const q of quiz.questions)assert.ok(q.choices.length?q.choices.includes(q.answer):q.excerpt.toLowerCase().includes(q.answer));
}
const deck=(await req("/api/analyze","POST",{kind:"study",text:sample,tool:"Flashcards"})).data;
assert.deepEqual((await req("/api/reports/"+deck.id,"PATCH",{known:[0,1,3]})).data.known,[0,1]);
const notes=(await req("/api/analyze","POST",{kind:"study",text:"Chapter 1\nFirst finding\nChapter 2\nSecond finding",tool:"Notes Generator"})).data;
assert.equal(notes.sections.length,2);
const page=await worker.fetch(new Request("https://trace.test/"),{DB:db});const html=await page.text();const source=html.split("<script>")[1].split("</script>")[0];new Function(source);
console.log("PASS: evidence review, access controls, bibliography flags, four quiz modes, study progress, section notes and bundled browser script.");
const originalFetch=globalThis.fetch;
try{
 globalThis.fetch=async u=>{assert.ok(u.includes("query.bibliographic=Research%20topic"));assert.ok(!u.includes("transparent"));return Response.json({message:{items:[{title:["Test fixture"],DOI:"10.0000/fixture",abstract:sample}]}})};
 const search=(await req("/api/analyze","POST",{kind:"detector",query:"Research topic",text:sample})).data;
 assert.equal(search.sources[0].direct,100);assert.equal(search.sources[0].url,"https://doi.org/10.0000/fixture");
 globalThis.fetch=async()=>{throw Error("Simulated offline")};
 const fail=(await req("/api/analyze","POST",{kind:"detector",query:"topic",text:sample})).data;
 assert.equal(fail.direct,null);assert.match(fail.coverage,/unavailable/);
}finally{globalThis.fetch=originalFetch}
console.log("PASS: simulated abstract retrieval and offline behavior.");
