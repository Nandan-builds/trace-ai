import {createServer} from "node:http";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import worker from "../worker/index.js";
// Preview-only identity/database; not included in deployed Worker artifact.
const sqlite=new DatabaseSync(":memory:");sqlite.exec(readFileSync("drizzle/0000_workspace.sql","utf8"));
const db={prepare(sql){return {bind(...args){return {async all(){return {results:sqlite.prepare(sql).all(...args)}},async first(){return sqlite.prepare(sql).get(...args)||null},async run(){return sqlite.prepare(sql).run(...args)}}}}},async batch(arr){return Promise.all(arr.map(x=>x.run()))}};
const arg=process.argv.indexOf("--port"),port=Number(arg>=0?process.argv[arg+1]:process.env.PORT||5173);
createServer(async(req,res)=>{try{const chunks=[];for await(const c of req)chunks.push(c);const h=new Headers(req.headers);h.set("oai-authenticated-user-id","local-preview");h.set("oai-authenticated-user-full-name","Preview Researcher");h.set("oai-authenticated-user-email","preview@example.test");
 const origin=h.get("origin");const url=(origin||"http://"+req.headers.host)+req.url;const request=new Request(url,{method:req.method,headers:h,...(["GET","HEAD"].includes(req.method)?{}:{body:Buffer.concat(chunks)})});const r=await worker.fetch(request,{DB:db});res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))}catch(e){res.writeHead(500);res.end("Preview failed.")}}).listen(port,"0.0.0.0",()=>console.log("TRACE AI preview listening on "+port));
