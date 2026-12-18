// A Pages alias is only a forwarding address. Never redirect a socket handshake.
export function onRequest({request,next}){
  const url=new URL(request.url);
  if(url.hostname.endsWith('.pages.dev')){
    if(url.pathname==='/room/live'||request.headers.get('Upgrade')?.toLowerCase()==='websocket'){
      return new Response(null,{status:403});
    }
    return Response.redirect('https://playubc.com'+url.pathname+url.search,308);
  }
  return next();
}
