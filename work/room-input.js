import ui from './en-CA.cjs';
import {cleanText} from './cloudflare/social.mjs';
import {sendFeedback} from './player-support.mjs';

// The chat editor must survive empty composition ranges and HUD updates.
export function roomInput(room,app,summary,isMap,pause,enterPlay){
  const field=document.querySelector('#tip'),prefix=document.querySelector('#velocity');
  const guide=document.querySelector('#guide');
  const input=guide.querySelector('input'),map=document.querySelector('.locator');
  const log=guide.querySelector('output'),touch=matchMedia('(pointer:coarse)').matches;
  let editing='',showUntil=0,line='',lastName='',draft='',composing=false;
  let report='',pending=false,receipt='';
  let recentUntil=0,unread=false;
  function endPreview(){
    if(!recentUntil)return;
    recentUntil=0;unread=false;guide.hidden=true;input.hidden=false;guide.inert=false;
  }
  const chatLabel=input.getAttribute('aria-label');
  const feedbackLabel=ui.feedback;
  function showReport(){
    log.textContent=feedbackLabel+' · '+(pending?ui.sending:receipt||ui.private);
    input.readOnly=pending;
  }
  function openFeedback(){
    if(editing&&editing!=='feedback')return;
    if(!editing){
      endPreview();
      pause();editing='feedback';positionChat();
      input.setAttribute('aria-label',feedbackLabel);
      input.value=report;showReport();guide.hidden=false;
    }
    input.focus({preventScroll:true});
  }
  input.addEventListener('input',()=>{
    if(editing==='feedback'&&receipt){receipt='';showReport()}
  });
  async function submitReport(){
    if(pending)return;
    report=input.value;
    const text=report.trim();
    if(!text||Array.from(text).length>1000){
      receipt=ui.length;showReport();return;
    }
    pending=true;showReport();
    const result=await sendFeedback(text);
    pending=false;receipt=result.message;
    if(result.ok)report='';
    // A delayed result must never overwrite the public chat editor.
    if(editing==='feedback'){input.value=report;showReport()}
  }
  function feedback(text,seconds=6){
    line=text;showUntil=performance.now()+seconds*1000;
  }
  const entry=m=>m.nickname+'  ›  '+m.text;
  function positionChat(){
    guide.style.setProperty('--chat-top',Math.ceil(map.getBoundingClientRect().bottom+8)+'px');
  }
  new ResizeObserver(positionChat).observe(map);
  function showLog(){
    const bottom=guide.hidden||log.scrollHeight-log.scrollTop-log.clientHeight<12;
    log.innerText=[ui.room+' · '+ui.online(room.online),...room.chatHistory().map(entry)].join('\n');
    guide.hidden=false;
    if(bottom)log.scrollTop=log.scrollHeight;
  }
  addEventListener('ubc:chat',()=>{
    if(editing==='chat')showLog();
    else if(!editing&&!room.choosing&&room.online!==null&&!isMap()){
      // The room already filtered muted senders. Never focus or pause here.
      recentUntil=performance.now()+10000;unread=true;
    }
  });
  function refreshLog(){
    if(!recentUntil)return;
    if(room.online===null||isMap()||performance.now()>=recentUntil)return endPreview();
    // One log update per HUD tick, even when a packet delivers a backlog.
    if(unread){
      unread=false;
      input.hidden=true;guide.inert=true;
      log.innerText=room.chatHistory().slice(-4).map(entry).join('\n');
      guide.hidden=false;
      log.scrollTop=log.scrollHeight;
    }
  }
  guide.addEventListener('mousedown',e=>{if(e.target!==input)e.preventDefault()});
  addEventListener('ubc:chat-error',()=>feedback('⏳ 1 s'));
  function ensureCaret(){
    if(!field.hasChildNodes())field.append(document.createElement('br'));
  }
  function begin(mode){
    if(isMap()||editing||(room.online===null&&!(room.choosing&&mode==='name')))return;
    endPreview();
    pause();
    app.classList.add('pointer');
    editing=mode;
    if(mode==='chat'){
      showUntil=0;
      positionChat();showLog();
      input.value=draft;
      input.focus({preventScroll:true});
      input.setSelectionRange(input.value.length,input.value.length);
      return;
    }
    prefix.textContent='N  ›';
    field.contentEditable='plaintext-only';
    field.setAttribute('role','textbox');
    field.setAttribute('enterkeyhint','done');
    field.setAttribute('aria-label',ui.nickname);
    field.textContent=room.choosing?room.savedName():room.nickname;
    ensureCaret();
    field.focus();
    const selection=window.getSelection();
    selection.selectAllChildren(field);
  }
  function finish(){
    if(!editing)return;
    if(editing==='feedback'){
      report=input.value;input.value='';input.readOnly=false;
      input.setAttribute('aria-label',chatLabel);log.textContent='';
      if(!report)receipt='';
    }
    editing='';composing=false;
    guide.hidden=true;
    field.removeAttribute('contenteditable');
    for(const a of ['role','enterkeyhint','aria-label'])field.removeAttribute(a);
    field.textContent='';prefix.textContent='';
  }
  function submit(){
    if(!editing||composing)return;
    if(editing==='feedback'){submitReport();return}
    if(editing==='name'){
      const raw=field.textContent.trim();
      finish();app.focus();
      if(!room.choosing)app.classList.remove('pointer');
      if(!raw)return;
      if(!room.setNickname(raw))feedback('N  ·  1–16');
      else {app.classList.remove('pointer');enterPlay()}
      return;
    }
    const raw=input.value.trim();
    if(!raw)return;
    const command=raw.match(/^\/(mute|unmute)\s+(.+)$/i);
    if(command){
      const on=command[1].toLowerCase()==='mute';
      room.mute(command[2],on);
      showLog();
      feedback((on?'🔇  ':'🔊  ')+command[2]);
    }else if(!room.sendChat(raw)){
      feedback(!cleanText(raw,120)?'Enter  ·  1–120':room.online===null?'Offline':'⏳ 1 s');
      return;
    }
    draft='';input.value='';
  }
  let lastComposition=-Infinity;
  for(const editor of [input,field]){
    editor.addEventListener('compositionstart',()=>{composing=true});
    editor.addEventListener('compositionend',()=>{composing=false;lastComposition=performance.now()});
    editor.addEventListener('beforeinput',e=>{
      if(!editing||composing||e.isComposing)return;
      if(e.inputType==='insertParagraph'||e.inputType==='insertLineBreak'){
        e.preventDefault();
        if(performance.now()-lastComposition>100)submit();
      }
    });
  }
  field.addEventListener('input',()=>{if(editing&&!composing)ensureCaret()});
  field.addEventListener('blur',()=>{if(editing==='name')finish()});
  // Choosing a candidate or switching windows can temporarily blur an input.
  // Only a deliberate return to the scene should suspend the conversation.
  function suspend(){
    if(editing==='feedback'){finish();return}
    if(editing!=='chat')return;
    draft=input.value;finish();
  }
  app.addEventListener('pointerdown',suspend,true);
  function enterGuest(){
    if(isMap())return;
    finish();
    if(room.joinGuest()){
      app.focus();app.classList.remove('pointer');
      enterPlay();
    }
  }
  const choices=[
    {id:'guest',label:ui.guest,key:'Enter',run:enterGuest},
    {id:'name',label:ui.nickname,key:'N',run:()=>begin('name')}
  ];
  const naming=[
    {id:'confirm-name',label:ui.join,key:'Enter',run:submit},
    {...choices[0],key:'↗'}
  ];
  const status=field.closest('.status');
  status.addEventListener('mousedown',e=>{
    if(editing&&!field.contains(e.target))e.preventDefault();
  });
  status.addEventListener('click',()=>{
    if(editing)return;
    if(room.choosing)enterGuest();
    else begin('chat');
  });
  summary?.addEventListener('click',()=>begin('name'));
  window.addEventListener('keydown',e=>{
    const enter=e.key==='Enter'||e.code==='NumpadEnter';
    if(editing){
      e.stopImmediatePropagation();
      if(e.isComposing||composing||e.keyCode===229)return;
      if(editing!=='name'&&document.activeElement!==input&&e.key!=='Escape'){
        input.focus({preventScroll:true});
        if(enter){e.preventDefault();return;}
      }
      if(enter||e.key==='Escape'){
        e.preventDefault();
        if(enter&&!e.repeat&&performance.now()-lastComposition>100)submit();
        else if(!enter&&editing==='feedback'){finish();app.focus();}
        else if(!enter){draft='';finish();app.focus();if(!room.choosing)app.classList.remove('pointer');}
      }
      return;
    }
    if(isMap()||e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.isComposing||
       e.target.closest?.('input,textarea,select,button,[contenteditable]'))return;
    if(room.choosing){
      if(enter||e.code==='KeyN'){
        e.preventDefault();e.stopImmediatePropagation();
        if(enter)enterGuest();else begin('name');
      }
      return;
    }
    if(room.online!==null&&(enter||e.code==='KeyN')){
      e.preventDefault();e.stopImmediatePropagation();begin(enter?'chat':'name');
    }
  },true);
  return {
    suspend,
    openFeedback,
    openChat:()=>begin('chat'),
    get choices(){return room.choosing?(editing?naming:choices):null;},
    get editing(){return !!editing;},
    get naming(){return editing==='name';},
    status(fallback){
      refreshLog();
      if(editing==='chat')return performance.now()<showUntil?line:'';
      if(room.choosing)return performance.now()<showUntil?line:ui.start;
      if(room.online===null){lastName='';return fallback;}
      if(lastName!==room.nickname){
        lastName=room.nickname;
        if(performance.now()>showUntil)feedback(lastName+ui.shortcuts,8);
      }
      return performance.now()<showUntil?line:fallback||(touch?ui.chat:'');
    }
  };
}
