import css from './touch-pad.css';
import art from './touch-icons.svg';
import {centreStick,enterLandscape} from './touch-input.mjs';

// The frame owns the artwork. Reuse the actual action buttons, cooldown
// meters and native selection controls, including their pointer captures.
export function install({actions,stick,look,jump}){
  const style=document.createElement('style');
  style.textContent=css;
  document.head.append(style);
  const root=actions.parentElement;
  const artBox=document.createElement('div');
  artBox.innerHTML=art;
  root.append(artBox);
  const icon=id=>'<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#mt-'+id+'"/></svg>';
  const pad=document.createElement('div');
  pad.className='thumb-dial';
  pad.setAttribute('aria-hidden','true');
  pad.innerHTML='<svg viewBox="0 0 100 100" fill="currentColor"><path d="M50 4 56 12 50 10 44 12ZM50 96 56 88 50 90 44 88ZM4 50 12 44 10 50 12 56ZM96 50 88 44 90 50 88 56Z"/></svg><i></i><b></b>';
  root.append(pad);
  const knob=pad.querySelector('b');
  addEventListener('ubc:stick',({detail:d})=>{
    pad.classList.toggle('moving',d.active);
    pad.style.transform=d.active?'translate('+d.x+'px,'+d.y+'px) translate(-50%,-50%)':'';
    knob.style.transform='translate('+(77*d.dx)+'%,'+(77*d.dy)+'%)';
  });
  const extra=document.createElement('button');
  extra.type='button';extra.dataset.id='jump';extra.setAttribute('aria-label','Jump');
  extra.innerHTML=icon('jump');
  extra.onpointerdown=e=>{
    if(e.button!==0||e.pointerType!=='touch')return;
    e.preventDefault();extra.setPointerCapture(e.pointerId);jump();
  };
  extra.onclick=e=>{if(!e.detail||e.pointerType==='mouse')jump()};
  actions.append(extra);

  // The browser may not synthesize click for a non-primary finger. Activate
  // discrete casts once on contact. Hold buttons keep the original handlers.
  const casts=new Set(['arena-flame','arena-clone','arena-burst','arena-dodge','arena-jump']);
  const aiming=new Map();
  actions.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'||e.button!==0||root.dataset.pad!=='duel')return;
    const b=e.target.closest('button'),id=b?.dataset.id;
    if(casts.has(id)){
      e.preventDefault();b.setPointerCapture(e.pointerId);b.click();
    }else if(id==='arena-bolt'||id==='arena-guard'){
      aiming.set(e.pointerId,[e.clientX,e.clientY]);
    }
  },true);
  actions.addEventListener('click',e=>{
    if(e.detail&&e.pointerType!=='mouse'&&casts.has(e.target.closest('button')?.dataset.id)&&root.dataset.pad==='duel')e.stopImmediatePropagation();
  },true);
  actions.addEventListener('pointermove',e=>{
    const pos=aiming.get(e.pointerId);
    if(!pos)return;
    look(e.clientX-pos[0],e.clientY-pos[1]);pos[0]=e.clientX;pos[1]=e.clientY;
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    actions.addEventListener(name,e=>aiming.delete(e.pointerId));
  actions.addEventListener('contextmenu',e=>{if(root.dataset.pad)e.preventDefault()});
  const ids={clone:'echo',burst:'lotus',dodge:'dash',bolt:'bolt',guard:'guard',flame:'flame',jump:'jump'};
  let deck;
  function decorate(){
    const first=actions.firstElementChild;
    if(first===deck)return;
    deck=first;
    for(const [k,id] of Object.entries(ids)){
      const tile=actions.querySelector('i.'+k);
      if(!tile)continue;
      tile.querySelector('svg')?.remove();
      tile.style.removeProperty('background-image');
      tile.insertAdjacentHTML('afterbegin',icon(id));
      if(k==='clone')tile.insertAdjacentHTML('afterbegin',icon('swap'));
    }
  }
  const body=document.body;
  let started=false;
  return {
    enter(){
      if(started)return;
      started=true;
      enterLandscape(document,screen);
    },
    cancel(){aiming.clear()},
    start(e){
      if(!root.dataset.pad)return false;
      const box=pad.getBoundingClientRect();
      const [x,y,r]=centreStick(box,e.clientX,e.clientY);
      if(stick.begin(e.pointerId,x,y,r))stick.move(e.pointerId,e.clientX,e.clientY);
      return true;
    },
    sync(enabled,arena,mode){
      const state=enabled?(arena?'duel':'roam'):'';
      if(state!==(root.dataset.pad||'')){
        if(state)root.dataset.pad=state;
        else if(root.hasAttribute('data-pad'))delete root.dataset.pad;
        if(!state)aiming.clear();
        if(state)body.dataset.touchMode=state;
        else if(body.dataset.touchMode)delete body.dataset.touchMode;
      }
      if(state==='duel')decorate();
      if(enabled&&root.dataset.travel!==mode)root.dataset.travel=mode;
    }
  };
}
