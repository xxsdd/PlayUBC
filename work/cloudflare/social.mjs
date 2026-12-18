// Shared between the WebSocket room and the game. Never interpret player text as HTML.
export function cleanText(value,limit){
  if(typeof value!=='string')return '';
  const text=value.normalize('NFC').replace(/\s+/gu,' ').replace(/[\p{Cc}\p{Cs}\p{Cf}]/gu,'').trim();
  return Array.from(text).length<=limit&&/[^\s\p{M}]/u.test(text)?text:'';
}
export function assignName(value,id,occupied){
  const base=cleanText(value,16)||'Guest-'+id.slice(0,5);
  let name=base;
  for(let i=2;occupied.has(name.toLowerCase());i++){
    const suffix='#'+i;
    name=Array.from(base).slice(0,16-suffix.length).join('')+suffix;
  }
  return name;
}
export function roomChat(members,m,chat,time){
  let chatStatus;
  if(chat!==undefined){
    const text=cleanText(chat?.text,120);
    if(!text||!Number.isSafeInteger(chat.seq)||chat.seq<=0)chatStatus='invalid';
    else if(chat.seq<=(m.chatSeq??0))chatStatus='duplicate';
    else {
      m.chatSeq=chat.seq;
      if(time-(m.lastChat??-Infinity)<1)chatStatus='slow';
      else {
        m.lastChat=time;
        chatStatus='sent';
        const event={id:m.id,nickname:m.pose.nickname,seq:chat.seq,time,text};
        for(const peer of members.values()){
          if(!peer.pose)continue;
          const inbox=peer.inbox??=[];
          if(inbox.length===24)inbox.shift();
          inbox.push(event);
        }
      }
    }
  }
  const messages=(m.inbox||[]).filter(event=>time-event.time<=30);
  m.inbox=[];
  return {nickname:m.pose.nickname,chatStatus,messages};
}
