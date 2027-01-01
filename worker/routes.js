export default {async fetch(request,env){
 const url=new URL(request.url);
 try{
  if(url.pathname.startsWith('/api/'))return await runApi(request,env);
  if(request.method!=='GET'&&request.method!=='HEAD')return json({error:'Method not allowed.'},405);
  if(Object.hasOwn(reader,url.pathname)){
   const bytes=Uint8Array.from(atob(reader[url.pathname]),c=>c.charCodeAt(0));
   return new Response(new Response(bytes).body.pipeThrough(new DecompressionStream('gzip')),{headers:{'content-type':url.pathname.endsWith(".mjs")?'text/javascript; charset=utf-8':'text/plain','cache-control':'private, max-age=86400','x-content-type-options':'nosniff'}});
  }
  return new Response(PAGE,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'same-origin'}})
 }catch(err){console.error('TRACE API error',err?.name);return json({error:'Workspace request failed. Please retry.'},500)}
}};
