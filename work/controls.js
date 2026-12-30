import ui from './en-CA.cjs';
const icons={
  horse:'M4 21c1-6 3-9 7-11l-3 5 2 2 4-2 5 2 2-3-4-6-1-5-3 2C8 4 4 8 3 13m11-4h.2M8 21h12l-4-5',
  bike:'M9 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0m14 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0M5 16l4-8h7l-5 8-4-11H5m14 11L15 4h-2',
  camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  interact:'M5 19V6q0-3 7-3t7 3v13H5zm0-7h14M8 16h1m6 0h1M7 19v2m10-2v2',
  high:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  balanced:'M2 9l10-5 10 5-10 5zM2 14l10 5 10-5',
  eco:'M2 12l10-5 10 5-10 5z',
  settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m-6 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  sound:'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8m3-11q6 7 0 14',
  return:'M10 5l-7 7 7 7M3 12h18',
  chat:'M5 4h14q2 0 2 2v10q0 2-2 2H10l-6 4v-4q-1 0-1-2V6q0-2 2-2zM7 9h10m-10 4h6',
  ferrari:'M3 11l2-5q.4-1 2-1h10q1.6 0 2 1l2 5m-18 0h18l1 2v5H2v-5zm0 7v2h3v-2m12 0v2h3v-2M5 14h2m10 0h2',
  moto:'M8 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0m15 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M4 16h8l4-6-4-1-3 2-6-2m16.5 7L15 5h-3m4 3h3',
  firework:'M12 21q0-7-3-10m3 7q1-6 5-8m-1-6 1-2m2 5 3-1m-2 5 2 1M8 4 6 2m0 6-4-1m3 5-2 2m8-7 1-2m-1 5 1 1 1-1',
  map:'M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zM9 3v15m6-12v15',
  boost:'M3 5l9 7-9 7zM13 5l9 7-9 7z',
  pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
};
function icon(id){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',icons[id]);svg.append(path);return svg;
}
export function controls(nav,buttons,select,settingsIds){
  const tip=document.querySelector('#tip'),speed=document.querySelector('#velocity');
  const write=(el,value)=>{if(el.textContent!==value)el.textContent=value};
  const shortLabels=[];
  for(const [id,b] of buttons){
    const key=document.createElement('kbd'),span=document.createElement('span');
    key.textContent=(b.getAttribute('aria-keyshortcuts')||'').replace('Shift+W','W + Shift').replace('Escape','Esc');
    span.textContent=b.textContent;
    if(ui.short[id]){
      shortLabels.push([span,span.textContent,ui.short[id]]);
      b.setAttribute('aria-label',span.textContent);
    }
    b.dataset.id=id;b.replaceChildren(icon(id==='feedback'?'chat':id==='coffee'?'pin':id),span,key);
  }
  const dest=document.createElement('label'),count=document.createElement('small');
  const places=document.createTextNode(ui.landmarks);
  shortLabels.push([places,ui.landmarks,ui.short.landmarks]);
  dest.append(icon('pin'),places,count,select);nav.append(dest);
  const gameplay=Array.from(nav.children);
  let current=null;
  return ({mode,mapMode,inside=false,editing,choices=null,commands=null,bindSkills,speed:kmh,count:n,total,tip:msg,settingsOpen,tier,audio,online,boost})=>{
    const options=choices||commands;
    if(current!==options){
      current=options;
      nav.closest('.console').classList.toggle('joining',!!choices);
      if(!options)nav.replaceChildren(...gameplay);
      else nav.replaceChildren(...options.map(({id,label,key,run,hold},i)=>{
        const button=document.createElement('button'),kbd=document.createElement('kbd');
        button.type='button';button.dataset.id=id;
        if(choices)button.setAttribute('aria-pressed',String(i===0));
        kbd.textContent=key;kbd.hidden=!choices&&innerWidth<990;button.append(label,kbd);
        button.onmousedown=e=>e.preventDefault();
        if(hold){
          button.onpointerdown=e=>{
            if(e.button!==0)return;
            button.setPointerCapture(e.pointerId);hold(true);
          };
          button.onpointercancel=button.onlostpointercapture=button.onpointerup=()=>hold(false);
        }
        button.onclick=e=>{if(!hold||!e.detail)run();button.blur()};
        return button;
      }));
      const combat=!!(commands&&!choices&&bindSkills);
      nav.classList.toggle('duel',combat);
      bindSkills?.(combat?nav:null);
    }
    if(options){
      if(!choices&&!bindSkills)for(const button of nav.children)button.lastElementChild.hidden=innerWidth<990;
      if(!editing){write(speed,'');write(tip,msg);}
      return;
    }
    const width=window.innerWidth;
    for(const [node,full,short] of shortLabels)write(node,width<1024?short:full);
    const compact=width<600||(width>630&&width<840)||(width>860&&width<985);
    if(dest.hidden!==settingsOpen)dest.hidden=settingsOpen;
    for(const [id,b] of buttons){
      const inSettings=settingsIds.has(id);
      // On small screens the stick already boosts and the bike supports both swipes.
      const redundant=compact&&['boost','moto','ferrari'].includes(id);
      const hidden=inSettings!==settingsOpen||redundant||(id==='interact'&&mode==='walk'&&!inside)||(id==='chat'&&!online);
      if(b.hidden!==hidden)b.hidden=hidden;
      const hint=b.querySelector('kbd');
      const noKey=!hint.textContent||(!inSettings&&width<1250&&!(id==='horse'&&width>=630)&&id!=='chat'&&id!=='settings');
      if(hint.hidden!==noKey)hint.hidden=noKey;
    }
    for(const [id,on] of [['bike',mode==='bike'],['horse',mode==='horse'],['moto',mode==='moto'],['ferrari',mode==='ferrari'],['map',mapMode],['boost',boost],
      ['eco',tier==='eco'],['balanced',tier==='balanced'],['high',tier==='high'],['sound',audio]]){
      const b=buttons.get(id);if(b&&b.getAttribute('aria-pressed')!==String(on))b.setAttribute('aria-pressed',String(on));
    }
    write(count,n+'/'+total);
    if(editing)return;
    write(speed,!settingsOpen&&!mapMode&&mode!=='walk'?kmh+' km/h':'');
    write(tip,settingsOpen?'':msg);
  };
}
