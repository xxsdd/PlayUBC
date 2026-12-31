// This adapter is bundled in the host, so old Studio previews can use it too.
export function paint(node,id){
  const glyph=document.createElement('span');
  glyph.className='moon-art';glyph.dataset.art=id;
  glyph.setAttribute('aria-hidden','true');
  node.prepend(glyph);
  return glyph;
}

function button(parent,name,cls){
  const el=document.createElement('button');
  el.type='button';el.className=cls;el.setAttribute('aria-label',name);
  parent.append(el);
  return el;
}

export function campusChrome(root,actions){
  const body=document.body,info=document.querySelector('.readouts');
  const place=document.querySelector('#arrival'),time=info.querySelector('time');
  const detail=info.querySelector('.clockbox small'),online=info.querySelector('[data-ubc-online]');
  const header=button(info,'Location and weather','moon-summary');
  header.innerHTML='<span class="moon-emblem"></span><strong></strong><small></small>';
  paint(header.firstChild,'leaf');
  const title=header.querySelector('strong'),meta=header.querySelector('small');
  const timer=document.createElement('time');
  timer.className='moon-round';root.append(timer);
  const more=button(root,'More campus tools','moon-more');
  more.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="3.6" stroke-linecap="round" d="M5 12h.1M12 12h.1M19 12h.1"/></svg>';
  const arenaChat=button(root,'Chat','moon-chat');
  paint(arenaChat,'chat');
  arenaChat.onclick=()=>root.querySelector('.status').click();

  // The real clock, nickname, botany, weather and game tools keep their own handlers.
  function panel(name){
    if(name)body.dataset.moonPanel=name;
    else delete body.dataset.moonPanel;
    header.setAttribute('aria-expanded',String(name==='weather'));
    more.setAttribute('aria-expanded',String(name==='tools'));
  }
  panel('');
  header.onclick=()=>panel(body.dataset.moonPanel==='weather'?'':'weather');
  more.onclick=()=>panel(body.dataset.moonPanel==='tools'?'':'tools');
  document.addEventListener('pointerdown',e=>{
    if(!body.dataset.moonPanel)return;
    if(!e.target.closest('.moon-more,.readouts,nav label,nav [data-id="camera"]'))panel('');
  },true);
  document.addEventListener('click',e=>{
    if(body.dataset.moonPanel&&e.target.closest('.play-tools,nav [data-id="camera"]'))panel('');
  });
  actions.addEventListener('change',()=>panel(''));
  const log=document.querySelector('#guide output');
  // The passive log is already filtered by room-input. Use text nodes for names
  // and messages. Never rewrite an open conversation or the feedback editor.
  new MutationObserver(()=>{
    if(!log.parentElement.inert||!body.dataset.touchMode||!log.firstChild||
       log.firstChild.nodeType!==Node.TEXT_NODE)return;
    // innerText writes separate text nodes with br separators. Reading them
    // directly also works while a panel temporarily hides the passive feed.
    const lines=Array.from(log.childNodes,node=>node.textContent)
      .flatMap(text=>text.split('\n')).filter(Boolean).slice(-2);
    log.replaceChildren(...lines.map(text=>{
      const line=document.createElement('div'),mark=text.indexOf('›');
      if(mark>0){
        const name=document.createElement('b');name.textContent=text.slice(0,mark).trim();
        line.append(name);text=text.slice(mark+1).trim();
      }
      line.append(text);return line;
    }));
  }).observe(log,{childList:true});
  const set=(node,text)=>{if(node.textContent!==text)node.textContent=text};
  addEventListener('ubc:state',e=>{
    const mode=body.dataset.touchMode;
    if(!mode)return;
    const duel=mode==='duel',clock=detail.textContent.split(' · ');
    set(title,duel?'Stadium PvP':place.querySelector('b')?.textContent||e.detail.street||'UBC Vancouver');
    set(meta,[time.textContent.slice(0,5),online.textContent].filter(Boolean).join('  ·  '));
    set(timer,duel?clock.find(t=>/^\d+:\d\d$/.test(t))||'':'');
    const offline=e.detail.online==null;
    if(arenaChat.hidden!==offline)arenaChat.hidden=offline;
  });
  return mode=>{
    panel('');
    const photo=info.querySelector('[aria-keyshortcuts="P"]');
    if(mode!=='roam'){
      photo?.querySelector('.moon-art')?.remove();
      return;
    }
    for(const id of ['map','chat','settings','firework','bike','moto','ferrari']){
      const b=actions.querySelector('[data-id="'+id+'"]');
      if(!b||b.querySelector('.moon-art'))continue;
      paint(b,id);
      if(!b.hasAttribute('aria-label'))b.setAttribute('aria-label',b.querySelector('span:not(.moon-art)')?.textContent||id);
    }
    const horse=actions.querySelector('[data-id="horse"]');
    if(horse&&!horse.querySelector('.moon-horse')){
      horse.insertAdjacentHTML('afterbegin','<svg class="moon-horse" viewBox="0 0 64 64" aria-hidden="true"><use href="#mt-horse"/></svg>');
    }
    if(photo&&!photo.querySelector('.moon-art'))paint(photo,'camera');
  };
}
