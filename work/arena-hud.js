import {AMMO,RELOAD,GUARD_DRAIN,COST,COOLDOWN,ECHO_COST,echoOrigins} from './arena-rules.js';

const tenths=n=>n>0?(Math.max(1,Math.ceil(n*10-1e-6))/10).toFixed(1):'';
export function skillReadout(id,f,time,deadlines,echo){
  const reload=id==='bolt'&&f.reloadUntil>time;
  const remaining=reload?f.reloadUntil-time:id==='bolt'?0:(deadlines[id]||0)-time;
  const base=COST[id],fee=ECHO_COST[id]||0,extra=echo&&f.mp>=base+fee?fee:0;
  const active=id==='clone'&&f.cloneUntil>time;
  let cost='',low=false;
  if(id==='guard'){cost=GUARD_DRAIN+' STA/s';low=!f.st}
  else if(id==='dodge'){cost=base+' STA';low=f.st<base}
  else if(id==='bolt')cost=(f.ammo??AMMO)+'/'+AMMO+(extra?' +'+extra+' MP':'');
  else if(base){cost=base+(extra?'+'+extra:'')+' MP';low=f.mp<base}
  return {cost,low,lit:!!(active||id==='guard'&&f.shield||extra),
    sweep:remaining>0?Math.min(100,Math.ceil(100*remaining/(reload?RELOAD:COOLDOWN[id])-1e-6)):0,
    timer:active?tenths(f.cloneUntil-time)+'s':tenths(remaining)};
}

// Keep the original command buttons (and pointer captures). The template holds
// artwork and decoration only. No gameplay state is inferred from DOM text.
export function skillBar(nav,art,deck){
  const fragment=deck.content.cloneNode(true);
  const slots=[];
  for(const button of nav.children){
    const id=button.dataset.id.slice(6),key=button.lastElementChild,name=button.firstChild;
    const icon=fragment.querySelector('.'+id),timer=document.createElement('b');
    const caption=document.createElement('span'),cost=document.createElement('small');
    key.hidden=false;
    button.setAttribute('aria-label',name.data+' ('+key.textContent+')');
    caption.append(name);
    if(art&&!icon.firstElementChild)icon.style.backgroundImage='url("'+art+'")';
    icon.append(timer,key);
    button.replaceChildren(icon,caption,cost);
    if(id in COST||id==='guard')slots.push({id,button,icon,timer,cost});
  }
  const meters=fragment.querySelector('.gauges');
  nav.append(meters);
  let last=-Infinity,health=0;
  return (f,time,deadlines)=>{
    if(time>=last&&time-last<.045&&health===f.hp)return;
    last=time;
    const echo=echoOrigins(f,time).length>0;
    for(const s of slots){
      const {cost,low,lit,sweep,timer}=skillReadout(s.id,f,time,deadlines,echo);
      if(s.cost.textContent!==cost){
        s.cost.textContent=cost;
        s.button.setAttribute('aria-description',cost);
      }
      if(s.timer.textContent!==timer)s.timer.textContent=timer;
      if(s.sweep!==sweep){s.icon.style.setProperty('--wait',sweep+'%');s.sweep=sweep}
      s.button.classList.toggle('low',low);
      s.button.classList.toggle('lit',lit);
    }
    for(const meter of meters.children){
      const n=String(Math.ceil(f[meter.dataset.stat]));
      if(meter.getAttribute('aria-valuenow')===n)continue;
      meter.setAttribute('aria-valuenow',n);
      meter.querySelector('b').textContent=n;
      meter.style.setProperty('--level',n+'%');
    }
    if(f.hp<health)meters.firstElementChild.animate([{filter:'brightness(2.4)'},{filter:'none'}],270);
    health=f.hp;
  };
}
