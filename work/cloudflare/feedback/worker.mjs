const reply=(status,message,headers={})=>Response.json({ok:status===202,message},{
  status,headers:{'Cache-Control':'no-store',...headers}
});
const unavailable=()=>reply(503,'Unable to send. Try again later.');
const maxBytes=8192;
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname!=='/api/feedback')return new Response(null,{status:404});
    if(request.method!=='POST')return reply(405,'POST',{Allow:'POST'});
    if(url.origin!=='https://playubc.com'||request.headers.get('Origin')!==url.origin)return reply(403,'Forbidden');
    if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))return reply(415,'application/json');
    const length=Number(request.headers.get('Content-Length'));
    if(length>maxBytes)return reply(413,'Feedback is too long.');
    // Also bound streamed bodies without a known content length.
    let data;
    try{
      let size=0;
      const bytes=new Uint8Array(maxBytes);
      for await(const chunk of request.body){
        if(size+chunk.length>maxBytes)return reply(413,'Feedback is too long.');
        bytes.set(chunk,size);size+=chunk.length;
      }
      data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,size)));
    }catch{return reply(400,'Invalid message.')}
    const text=typeof data?.message==='string'?data.message.trim():'';
    if(!text||Object.keys(data).length!==1||Array.from(text).length>1000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\ud800-\udfff]/u.test(text))
      return reply(400,'Enter 1–1,000 characters.');
    const key=request.headers.get('CF-Connecting-IP')||'unknown';
    try{
      if(!env.FEEDBACK_TO)return unavailable();
      if(!(await env.SENDER_LIMIT.limit({key})).success||!(await env.SITE_LIMIT.limit({key:'feedback'})).success)
        return reply(429,'Too many messages. Try again in a minute.',{'Retry-After':'60'});
      await env.MAIL.send({
        from:'feedback@mail.playubc.com',to:env.FEEDBACK_TO,
        subject:'[PlayUBC] 玩家反馈',
        text:'PlayUBC · '+new Date().toISOString()+'\n\n'+text
      });
      return reply(202,'Feedback sent. Thank you!');
    }catch{return unavailable()}
  }
};
