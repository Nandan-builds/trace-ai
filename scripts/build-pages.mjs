import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL("../",import.meta.url)));
const out=path.resolve("docs");

fs.mkdirSync(out+"/reader",{recursive:true});
const read=name=>fs.readFileSync("worker/"+name,"utf8");
const save=(file,value)=>fs.writeFileSync(out+"/"+file,value);
const client=read("client.js")
 .replace(/^async function api\(.*$/m,"")
 .replace(/\+panel\("Account",.*?\+panel\("Academic preferences"/,'+panel("Browser storage",\'<p class="muted">This workspace is saved on this device. Export a copy before clearing site data or switching browsers.</p>\')+panel("Academic preferences"')
 .replace(/<a href="\/signout-with-chatgpt.*?<\/a>/g,"")
 .replaceAll("under your authenticated user identity","only in this browser")
 .replaceAll("Results will appear when the server completes the request.","Processing your text in this browser.")
 .replaceAll('localStorage.getItem("trace-', 'localStorage.getItem("trace-pages-')
 .replaceAll('localStorage.setItem("trace-', 'localStorage.setItem("trace-pages-')
 .replaceAll('localStorage.removeItem("trace-', 'localStorage.removeItem("trace-pages-');
const source=read("sources.js")
 .replace("referenceModel??=JSON.parse(referenceJSON)","referenceModel")
 .replace('new URLSearchParams({action:', 'new URLSearchParams({origin:"*",action:')
 .replace(/headers:\{"User-Agent":.*?\},signal:/,'signal:');
const app=[read("backend.js").split("function study(t,")[0],read("academic.js"),read("practice.js"),source,fs.readFileSync("pages/storage.js","utf8"),...["visuals","dashboard","review","imports","editors","proof","checker"].map(n=>read(n+".js")),client].join("\n").replaceAll('"/reader/', '"./reader/');
if(/signout-with-chatgpt|oai-authenticated|chatgpt\.site|\/api\/workspace|appgprj_|env\.DB/.test(app))throw Error("Cloud dependency in the Pages bundle");
const style=["design.css","editors.css","proof.css"].map(read).join("\n");
const html=read("page.html").replace("</style>",()=>style+"</style>").replace('<script>/*CLIENT*/</script>','<script defer src="./app.js"></script>').replace('<head>','<head><meta name="referrer" content="no-referrer">');
save("index.html",html);
save("app.js","(()=>{\n"+app+"\n})();");
save(".nojekyll","");
for(const asset of ["pdf.min.mjs","pdf.worker.min.mjs","LICENSE","english.txt","SCOWL-LICENSE","SOURCE-LICENSES","reference-model.json"])fs.copyFileSync("worker/vendor/"+asset,out+"/reader/"+asset);
console.log("Built the browser edition in docs");
