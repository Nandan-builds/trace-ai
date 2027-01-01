const brandmark = '<svg viewBox="0 0 44 44" fill="none"><path d="M3 8 Q3 5 6 5H40L34 13H3Z" fill="#13905c"/><path d="M3 16H31L25 24H3Z" fill="#49bb88"/><path d="M16 16H26V34L16 41Z" fill="#13814d"/><path d="M16 24H26V29Z" fill="#0a6645"/></svg>';
function wave(){
 let strokes="";
 for(let i=0;i<37;i++){
  const t=i/36;
  strokes+='<path d="M-10 '+(97-16*t)+' C125 '+(151-70*t)+' 161 '+(-20+219*t)+' 324 '+(71+23*t)+' C474 '+(171-217*t)+' 518 '+(5+238*t)+' 735 '+(34+61*t)+'"/>';
 }
 return '<svg viewBox="0 0 700 180" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="silk"><stop stop-color="#4CBA92" stop-opacity="0"/><stop offset=".25" stop-color="#51CD9F" stop-opacity=".36"/><stop offset=".60" stop-color="#3cb995" stop-opacity=".78"/><stop offset=".87" stop-color="#6fb7cb" stop-opacity=".7"/><stop offset="1" stop-color="#ada2ee" stop-opacity=".7"/></linearGradient></defs><g fill="none" stroke="url(#silk)" stroke-width=".86">'+strokes+'</g></svg>'
}
function art(k){
 const graphic=(defs,body)=>'<svg viewBox="0 0 220 138" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round"><defs>'+defs+'</defs>'+body+'</svg>';
 const grad=(id,a,b)=>'<linearGradient id="'+id+'" x1="0" x2=".83" y1="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
 if(k==="detector"){
  let tiles="";
  for(let i=0;i<35;i++){
   const x=42+i%7*17,y=25+Math.floor(i/7)*17;
   tiles+='<rect class="scanTile" x="'+x+'" y="'+y+'" width="13" height="13" rx="3.2" opacity="'+(.24+((i*13)%11)*.062)+'" fill="url(#cell)" style="animation-delay:-'+(6-i*.075)+'s"/>';
  }
  return graphic(grad("cell","#85EDC1","#1BAC78")+grad("mint","#7de1b7","#08865e")+grad("glass","#fff9","#abf8db8c"),
   '<g transform="translate(0 1)">'+tiles+'</g><path d="M34 37V24q0-7 7-7h15m82 0h15q7 0 7 7v13M34 99v9q0 8 7 8h15" stroke="#3cb988" stroke-width="2.4"/><g class="lens"><path d="M144 88l31 30" stroke="#1a8c67" stroke-width="13"/><path d="M148 90l28 27" stroke="#47c894" stroke-width="9"/><circle cx="128" cy="70" r="35" fill="url(#glass)" stroke="#ffffff" stroke-width="9"/><circle cx="128" cy="70" r="35" stroke="url(#mint)" stroke-width="6.5"/><path d="M106 62a24 24 0 0 1 18-15" stroke="white" stroke-width="4"/><path d="M116 71l8 8 17-20" stroke="#087f56" stroke-width="5.5"/></g>');
 }
 if(k==="checker"){
  let back=(scale,x,y,r)=>'<g transform="translate('+x+' '+y+') rotate('+r+') scale('+scale+')"><rect x="-33" y="-43" width="66" height="86" rx="8" fill="url(#sideblue)" stroke="#7eaff0" stroke-width="1.4"/><path stroke="#85b5f1" stroke-width="4" d="M-21-24h19m-19 14h41m-41 12h41m-41 12h35m-35 12h26"/></g>';
  return graphic(grad("sideblue","#ffffff","#aed1ff")+grad("docblue","#ffffff","#e6f2ff")+grad("verified","#78b7ff","#276ddd"),
  back(.77,61,72,-14)+back(.77,158,72,14)+'<path class="relay" d="M35 39Q55 5 83 29M139 29Q165 6 186 39" stroke="#4a97ed" stroke-width="2"/><path d="M73 29h10l-2-10m-39 17-7 3-2-9m154 1-1 8-9-2" stroke="#4a97ed" stroke-width="2"/><g class="paper3"><path d="M72 108V28q0-9 9-9h46l21 21v68q0 9-9 9H81q-9 0-9-9Z" fill="url(#docblue)" stroke="#679fe8" stroke-width="1.8"/><path d="M126 19v14q0 8 8 8h14" fill="#a4ccff" stroke="#679fe8" stroke-width="1.5"/><path d="M87 42h21" stroke="#4187dc" stroke-width="5"/><path d="M87 56h46m-46 12h46M87 80h26m-26 12h21" stroke="#a4cbfa" stroke-width="4.5"/></g><circle cx="143" cy="98" r="24" stroke="#f3f9ff" stroke-width="3" fill="url(#verified)"/><path d="m132 98 7 7 15-16" stroke="#fff" stroke-width="5"/>');
 }
 if(k==="humanizer"){
  const line="M23 115C37 85 77 91 57 109C39 126 18 111 58 109S102 120 128 107S160 97 176 102Q188 106 199 98";
  return graphic(grad("feather1","#e2ccff","#9867df")+grad("feather2","#c396f8","#7842cc")+grad("quill","#9670ee","#5b38ab"),
  '<path d="'+line+'" stroke="#bd95e9" stroke-width="2.6" opacity=".55"/><path class="ink" pathLength="1" d="'+line+'" stroke="#9653d5" stroke-width="3"/><g class="quill"><path d="M73 99Q76 72 89 55L103 50l-7-1q19-22 46-28l-7 10 16-12q14-4 26-3L130 65Z" fill="url(#feather1)"/><path d="M75 98Q136 37 177 16Q172 39 156 54l-16 2 11 3q-13 13-27 18l-20 2 12 3q-18 9-41 16Z" fill="url(#feather2)"/><path d="M65 111Q111 49 173 18" stroke="#fff" stroke-width="3"/><path d="M65 111Q101 65 146 36" stroke="url(#quill)" stroke-width="3.7"/><path d="m95 70-3-12m23-4 2-12m20 9 12-1m-38 18 13-2" stroke="#fff" stroke-width="1.2" opacity=".55"/></g><circle cx="66" cy="110" r="4.5" fill="#8951d7" stroke="#fbf6ff" stroke-width="2" class="inkdot"/>');
 }
 const book=(x,y,a,b,c,flip=false)=>'<g class="booklayer" transform="translate('+x+' '+y+')"><g '+(flip?'transform="translate(220 0) scale(-1 1)"':'')+'><path d="M41 49v16q0 5 8 8l63 22q6 2 11-1l55-26V50" fill="'+b+'" stroke="'+b+'" stroke-width="2.5"/><path d="m116 77 60-28v16l-59 27q-7 3-8-4v-7" fill="#fff9ed" stroke="'+b+'" stroke-width="1.3"/><path d="m120 84 51-23m-52 28 44-20" stroke="#ecd6b0" stroke-width="1.1"/><path d="M45 43 102 18q7-3 14 0l60 24q8 4 0 8l-55 27q-5 3-13 0L45 54q-10-5 0-11Z" fill="'+a+'" stroke="'+b+'" stroke-width="1.6"/><path d="m51 55 63-29m-62 37 17 6m13 5 18 6" stroke="'+c+'" stroke-width="2.7"/></g></g>';
 return graphic(grad("cover","#ffdf91","#ffb64b"),'<g transform="translate(4 0) scale(.97)">'+book(0,34,"#ffe0a5","#d99139","#ffe3ac")+book(5,14,"#ffefc8","#e9ac54","#fff0c8",true)+book(0,-4,"url(#cover)","#d8892f","#ffe097")+'<path d="m91 38 33 12 13-6-33-11Z" stroke="#fff8db" stroke-width="2" fill="#fff0c6"/><path d="M138 70l13-6v24l-7-2-6 9Z" fill="#dc7436"/></g>');
}
