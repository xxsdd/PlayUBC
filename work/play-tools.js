// Three small buttons under the clock, with their keyboard shortcuts.
const paths={
  camera:'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  passport:'M6 3h12v18H6zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM9 17h6',
  flag:'M6 21V4M6 5h12l-3 4 3 4H6'
};
const css=`
.play-tools{display:flex;gap:6px}
.play-tools button{display:grid;place-items:center;width:36px;height:36px;padding:0;cursor:pointer;
  color:var(--foam);background:rgba(11,32,44,.82);border:1px solid #badbd334;border-radius:10px;touch-action:manipulation}
.play-tools button:hover{background:rgba(24,58,75,.94)}
.play-tools button:focus-visible{outline:2px solid #ffda91;outline-offset:2px}
.play-tools svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
@media(pointer:coarse){.play-tools button{width:44px;height:44px}}
body[data-touch-mode] .play-tools button{width:44px;height:44px}
/* Clear of the round touch buttons on a phone held upright, and of the place name on its side. */
@media(max-width:530px){body[data-touch-mode] .play-tools{flex-direction:column}}
@media(min-width:531px){body[data-touch-mode] #arrival:not(.show){top:142px}}
`;
export function playTools(parent,entries,ready){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  const row=document.createElement('div');row.className='play-tools';
  for(const {key,label,icon,run} of entries){
    const button=document.createElement('button');
    button.type='button';button.title=label+' ('+key+')';
    button.setAttribute('aria-label',label);button.setAttribute('aria-keyshortcuts',key);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',paths[icon]);svg.append(path);button.append(svg);
    button.onclick=()=>{button.blur();run()};
    row.append(button);
  }
  parent.append(row);
  return {key(e){
    const entry=entries.find(({key})=>e.code==='Key'+key);
    if(!entry||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return false;
    if(!e.repeat&&ready())entry.run();
    return true;
  }};
}
