export function onRequest({request,env}){
  const path=new URL(request.url).pathname;
  if(request.method!=='GET'||!/^\/build\/(live|[0-9a-f-]{36}\/(desktop|mobile))$/.test(path))return new Response(null,{status:404});
  return env.RELEASES.fetch('https://internal'+path);
}
