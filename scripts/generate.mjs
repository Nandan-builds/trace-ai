import fs from "node:fs";
import {gzipSync} from "node:zlib";
const read=name=>fs.readFileSync('worker/'+name,'utf8');
const html=read("page.html").replace("</style>",()=>read("design.css")+read("editors.css")+"</style>").replace("/*CLIENT*/",()=>["visuals","dashboard","review","imports","editors","client"].map(n=>read(n+".js")).join("\n").replace(/<\/script/gi,"<\\/script"));
const backend=read("academic.js")+"\n"+read("backend.js");
const reader=Object.fromEntries(["pdf.min.mjs","pdf.worker.min.mjs","LICENSE"].map(file=>["/reader/"+file,gzipSync(read("vendor/"+file)).toString("base64")]));
const entry=backend+"\nconst PAGE="+JSON.stringify(html)+";\nconst reader="+JSON.stringify(reader)+";\n"+read("routes.js");
fs.writeFileSync("worker/index.js",entry);
