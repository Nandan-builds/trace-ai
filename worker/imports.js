const decode=b=>new TextDecoder("utf-8").decode(b);
async function decompress(bytes,fmt){const ds=new DecompressionStream(fmt);const response=new Response(new Blob([bytes]).stream().pipeThrough(ds));const reader=response.body.getReader(),chunks=[];let len=0;while(true){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>18000000){await reader.cancel();throw Error("Expanded document is too large.")}chunks.push(value)}let out=new Uint8Array(len),pos=0;for(const c of chunks){out.set(c,pos);pos+=c.length}return out}
async function docxText(bytes){const data=new DataView(bytes.buffer);let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(data.getUint32(i,true)===0x06054b50){end=i;break}if(end<0)throw Error("Invalid DOCX archive.");let pos=data.getUint32(end+16,true);const n=data.getUint16(end+10,true);
 for(let i=0;i<n;i++){if(data.getUint32(pos,true)!==0x02014b50)break;let len=data.getUint16(pos+28,true),extra=data.getUint16(pos+30,true),comment=data.getUint16(pos+32,true),name=decode(bytes.slice(pos+46,pos+46+len));if(name==="word/document.xml"){const method=data.getUint16(pos+10,true),compressed=data.getUint32(pos+20,true),expanded=data.getUint32(pos+24,true),local=data.getUint32(pos+42,true);if(expanded>18000000)throw Error("Expanded document is too large.");const start=local+30+data.getUint16(local+26,true)+data.getUint16(local+28,true);const part=bytes.slice(start,start+compressed);const raw=method===0?part:method===8?await decompress(part,"deflate-raw"):null;if(!raw)throw Error("Unsupported DOCX compression.");const xml=new DOMParser().parseFromString(decode(raw),"application/xml");const paragraphs=[...xml.getElementsByTagNameNS("*","p")].map(p=>[...p.getElementsByTagNameNS("*","t")].map(t=>t.textContent).join(""));return paragraphs.join("\n")}pos+=46+len+extra+comment}throw Error("Document XML not found.")}
// Read Word 97–2003 compound files without loading embedded objects or macros.
function docText(bytes){
 const utf16=new TextDecoder("utf-16le"),ansi=new TextDecoder("windows-1252");
 const view=b=>new DataView(b.buffer,b.byteOffset,b.length),u32=(b,p)=>view(b).getUint32(p,true),u16=(b,p)=>view(b).getUint16(p,true);
 const invalid=()=>{throw Error("Unable to read this Word file. Save it as DOCX and try again.")};
 if(bytes.length<512||u32(bytes,0)!==0xe011cfd0||u32(bytes,4)!==0xe11ab1a1)invalid();
 const size=2**u16(bytes,30),limit=Math.floor(bytes.length/size)-1;
 if(![512,4096].includes(size)||u16(bytes,32)!==6)invalid();
 function sector(i){if(i>=limit)invalid();return bytes.subarray((i+1)*size,(i+2)*size)}
 const fat=[],difat=new Set();
 function readFat(block,start,end){
  for(let p=start;p<end;p+=4){
   let index=u32(block,p);
   if(index===0xffffffff)continue;
   if(fat.length>limit+size)invalid();
   const part=sector(index);
   for(let j=0;j<size;j+=4)fat.push(u32(part,j));
  }
 }
 readFat(bytes,76,512);
 let ext=u32(bytes,68);
 while(ext<limit){
  if(difat.has(ext))invalid();difat.add(ext);
  const block=sector(ext);readFat(block,0,size-4);ext=u32(block,size-4);
 }
 function chain(start,len,mini=false){
  if(len>bytes.length)invalid();
  const result=new Uint8Array(len),seen=new Set(),width=mini?64:size;
  let offset=0,i=start;
  while(i!==0xfffffffe&&offset<len){
   if(seen.has(i)||!Number.isInteger(i))invalid();seen.add(i);
   const part=mini?miniStream.subarray(i*64,i*64+64):sector(i);
   if(part.length!==width)invalid();
   result.set(part.subarray(0,len-offset),offset);offset+=width;
   i=mini?u32(miniFat,4*i):fat[i];
  }
  return result.subarray(0,offset);
 }
 const directory=chain(u32(bytes,48),bytes.length),entries=new Map();
 for(let p=0;p+128<=directory.length;p+=128){
  const n=u16(directory,p+64);
  if(n>=2&&n<=64)entries.set(utf16.decode(directory.subarray(p,p+n-2)),[u32(directory,p+116),u32(directory,p+120)]);
 }
 if(entries.has("EncryptedPackage"))throw Error("Remove the Word password before uploading.");
 if(!entries.has("Root Entry"))invalid();
 const miniStream=chain(...entries.get("Root Entry")),miniFat=chain(u32(bytes,60),u32(bytes,64)*size);
 function stream(name){if(!entries.has(name))invalid();const [i,n]=entries.get(name);return chain(i,n,n<4096)}
 const doc=stream("WordDocument"),flags=u16(doc,10);
 if(flags&0x100)throw Error("Remove the Word password before uploading.");
 const table=stream(flags&0x200?"1Table":"0Table"),end=u32(doc,76);
 let p=u32(doc,418);
 while(table[p]===1)p+=3+u16(table,p+1);
 if(table[p]!==2)invalid();
 const pieces=(u32(table,p+1)-4)/12;p+=5;
 if(!Number.isInteger(pieces)||pieces<1||p+pieces*12+4>table.length||end>2000000)invalid();
 let text="";
 for(let i=0;i<pieces&&u32(table,p+i*4)<end;i++){
  const n=Math.min(end,u32(table,p+(i+1)*4))-u32(table,p+i*4);
  const fc=u32(table,p+(pieces+1)*4+i*8+2),compact=fc&0x40000000;
  const pos=(fc&0x3fffffff)/(compact?2:1),stop=pos+n*(compact?1:2);
  if(n<0||stop>doc.length)invalid();
  text+=(compact?ansi:utf16).decode(doc.subarray(pos,stop));
 }
 return text.replace(/\x13[^\x13-\x15]*[\x14\x15]/g,"").replace(/[\r\v\f]/g,"\n").replace(/\x07/g,"\t").replace(/[\x00-\x08\x0e-\x1f]/g,"");
}
async function pdfText(bytes,status,limit){
 const pdf=await import("/reader/pdf.min.mjs");
 pdf.GlobalWorkerOptions.workerSrc="/reader/pdf.worker.min.mjs";
 const task=pdf.getDocument({data:bytes,isEvalSupported:false,useSystemFonts:true,useWasm:false});
 try{
  const document=await task.promise;
  let pages=[],length=0,blank=0;
  for(let i=1;i<=document.numPages;i++){
   status("Reading page "+i+" of "+document.numPages+"…");
   const page=await document.getPage(i);
   const content=await page.getTextContent();
   let text="";
   for(const part of content.items){
    if(part.str!==undefined)text+=part.str+(part.hasEOL?"\n":"");
   }
   page.cleanup();text=text.replace(/\0/g,"").trim();
   if(!text){blank++;continue}
   length+=text.length;
   if(length>limit)throw Error("Split this PDF into sections of up to "+limit.toLocaleString()+" characters.");
   pages.push(text);
  }
  if(!pages.length)throw Error("This PDF has no selectable text. Run OCR on the scan first or paste the text.");
  return {text:pages.join("\n\n"),blank};
 }catch(e){
  if(e.name==="PasswordException")throw Error("Remove the PDF password before uploading.");
  if(e.name==="InvalidPDFException")throw Error("Invalid PDF. Export a new copy and try again.");
  throw e;
 }finally{await task.destroy()}
}
async function handleFile(file,input){
 const picker=document.getElementById(input),message=document.getElementById(input+"-status");
 const modalUpload=input==="uploadfile",target=$(modalUpload?"#uploadtext":"#maintext"),previous=target.value;
 const ticket=Symbol();picker.ticket=ticket;picker.value="";
 const status=s=>{if(picker.ticket===ticket)message.textContent=s};
 status("Reading "+file.name+"…");
 try{
  if(file.size>10*1024*1024)throw Error("Choose a file up to 10 MB.");
  let format=file.name.split(".").pop().toUpperCase();
  if(!["TXT","PDF","DOC","DOCX"].includes(format))throw Error("Choose a PDF, DOC, DOCX or TXT file.");
  const bytes=new Uint8Array(await file.arrayBuffer()),limit=modalUpload?180000:100000;
  if(format==="DOC"&&bytes[0]===80&&bytes[1]===75)format="DOCX";
  if(format==="DOCX"&&bytes[0]===208)format="DOC";
  let {text,blank}=format==="PDF"?await pdfText(bytes,status,limit):{text:format==="DOC"?docText(bytes):format==="DOCX"?await docxText(bytes):decode(bytes)};
  text=text.trim();
  if(!text)throw Error("No readable text found. Try another file or paste your text.");
  if(text.length>limit)throw Error("Split this file into sections of up to "+limit.toLocaleString()+" characters.");
  if(!target.isConnected||picker.ticket!==ticket)return;
  if(previous!==target.value)throw Error("The text changed during upload. Choose the file again to replace it.");
  if(modalUpload){target.value=text;$("#uploadname").value=file.name;window.uploadFormat=format}
  else{loadDraft(text,file.name,format,null);if($("#library"))$("#library").value=""}
  status(file.name+" · "+wc(text)+" words loaded"+(blank?" · "+blank+" pages without selectable text skipped":""));
 }catch(e){status(e instanceof RangeError?"Invalid document. Try exporting a new copy.":e.message)}
}
