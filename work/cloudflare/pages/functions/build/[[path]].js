import {catalog} from '../../catalog.js';
export async function onRequest({request,env}){
  const path=new URL(request.url).pathname;
  if(request.method!=='GET'||!/^\/build\/(live|[0-9a-f-]{36}\/(desktop|mobile))$/.test(path))return new Response(null,{status:404});
  const active=env.RELEASES.fetch('https://internal'+path);
  if(path!=='/build/live')return active;
  const [response,community]=await Promise.all([active,catalog().catch(()=>[])]);
  if(!response.ok)return response;
  return Response.json({...await response.json(),community},{headers:{'cache-control':'no-store'}});
}
