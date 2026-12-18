export async function onRequest({request,env}){
  try {
    return await env.PLACES_SERVICE.fetch(request);
  } catch {
    return Response.json({error:'Guide unavailable.'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
}
