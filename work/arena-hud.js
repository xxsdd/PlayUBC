import {AMMO,RELOAD,GUARD_DRAIN,COST,COOLDOWN} from './arena-rules.js';

const tenths=n=>n>0?(Math.max(1,Math.ceil(n*10-1e-6))/10).toFixed(1):'';
export function skillReadout(id,f,time,deadlines){
  const reload=id==='bolt'&&f.reloadUntil>time;
  const active=id==='clone'&&!!f.echo&&f.cloneUntil>time;
  const action=active?'swap':id;
  const remaining=reload?f.reloadUntil-time:id==='bolt'?0:
    (active?f.swapReady||0:action==='clone'&&f.cloneReady||deadlines[action]||0)-time;
  const base=COST[action];
  let cost='',low=false;
  if(id==='guard'){cost=GUARD_DRAIN+' STA/s';low=!f.st}
  else if(id==='dodge'){cost=base+' STA';low=f.st<base}
  else if(id==='bolt')cost=(f.ammo??AMMO)+'/'+AMMO;
  else if(active)cost=tenths(f.cloneUntil-time)+'s';
  else if(base){cost=base+' MP';low=f.mp<base}
  return {cost,low,lit:active||!!(id==='guard'&&f.shield),
    sweep:remaining>0?Math.min(100,Math.ceil(100*remaining/(reload?RELOAD:COOLDOWN[action])-1e-6)):0,
    timer:tenths(remaining)};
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
    if(id in COST||id==='guard')slots.push({id,button,icon,timer,cost,name});
  }
  const meters=fragment.querySelector('.gauges');
  nav.append(meters);
  let last=-Infinity,health=0;
  return (f,time,deadlines)=>{
    if(time>=last&&time-last<.045&&health===f.hp)return;
    last=time;
    for(const s of slots){
      const {cost,low,lit,sweep,timer}=skillReadout(s.id,f,time,deadlines);
      if(s.id==='clone'){
        const action=lit?'Swap':'Echo';
        if(s.name.data!==action){
          s.name.data=action;s.button.setAttribute('aria-label',action+' (F)');
        }
      }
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
