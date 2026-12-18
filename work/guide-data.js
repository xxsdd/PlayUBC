// Hosted map results only. Leave offline navigation independent of the guide.
let catalog;
export function connectGuide(button,item){
  catalog??=fetch('/api/places').then(r=>r.json()).then(({places})=>Object.entries(places))
    .catch(()=>{catalog=null;return []});
  catalog.then(rows=>{
    if(!button.isConnected)return;
    const match=rows.find(([,name])=>name===item.name||name===item.id);
    if(!match)return;
    const [id,name]=match;
    const load=async()=>{
      try {
        const r=await fetch('/api/places?id='+encodeURIComponent(id));
        if(!r.ok)return;
        const {current}=await r.json();
        button.title=[name,current.category,current.description,...current.facilities,...current.accessibility].filter(Boolean).join(' · ');
      }catch{/* The map still works if the guide is offline. */}
    };
    button.addEventListener('pointerenter',load,{once:true});
    button.addEventListener('focus',load,{once:true});
    if(button.matches(':hover, :focus'))load();
    button.addEventListener('click',event=>{
      if(event.shiftKey){
        event.stopImmediatePropagation();
        window.open('/places/#'+id,'_blank','noopener,noreferrer');
      }
    },true);
  });
}
