'use strict';
const el=id=>document.getElementById(id);
const place=el('place'), fields=el('fields'), statusLine=el('status'), older=el('older');
let current, next, dirty=false, busy=false;
function lock(value){
  busy=value;
  fields.disabled=value||!current;
  place.disabled=value||!place.length;
  for(const button of document.querySelectorAll('section button'))button.disabled=value;
}
function report(text){statusLine.textContent=text;}
async function api(path,edit){
  const r=await fetch('/api/places'+path,edit?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(edit)}:{});
  const data=await r.json();
  if(!r.ok)throw Error(data.error||'Please try again later.');
  return data;
}
function historyRow(row){
  const details=document.createElement('details'), title=document.createElement('summary'), p=document.createElement('p');
  const active=row.version===current.version;
  title.textContent=(active?'Current · ':'')+(row.at?'v'+row.version+' · '+new Date(row.at).toLocaleString('en-CA'):'Original');
  p.textContent=[row.restoredFrom!==null?'Restored from v'+row.restoredFrom:'',row.description,row.category,
    ...row.facilities,...row.accessibility].filter(Boolean).join('\n');
  details.append(title,p);
  details.open=active;
  if(!active){
    const restore=document.createElement('button');
    restore.textContent='Restore this version';
    restore.onclick=()=>{
      if(!busy&&confirm('Publish this version and replace any unsaved notes?'))load({version:current.version,restore:row.version});
    };
    details.append(restore);
  }
  return details;
}
async function load(edit,more=false){
  lock(true);
  el('refresh').hidden=true;
  report(edit?'Publishing…':'Loading…');
  try{
    const result=await api('?id='+encodeURIComponent(place.value)+(more?'&before='+next:''),edit);
    if(!more){
      current=result.current;
      dirty=false;
      el('description').value=current.description;
      el('category').value=current.category;
      for(const input of fields.querySelectorAll('input'))input.checked=current[input.name].includes(input.value);
      el('history').replaceChildren();
      el('original').replaceChildren(historyRow(result.basic));
    }
    el('history').append(...result.history.map(historyRow));
    next=result.next;
    older.hidden=!next;
    report(edit?'Published · v'+current.version:'Viewing v'+current.version);
  }catch(err){
    report(err.message);
    el('refresh').hidden=false;
    if(edit)statusLine.scrollIntoView({block:'nearest'});
  }finally{lock(false);}
}
function navigate(){
  if(!place.length)return;
  const id=location.hash.slice(1);
  const target=Array.from(place.options).some(o=>o.value===id)?id:place.options[0].value;
  if(busy||target===place.value&&current||dirty&&!confirm('Discard your unpublished changes?')){
    history.replaceState(null,'','#'+place.value);
    return;
  }
  place.value=target;
  history.replaceState(null,'','#'+target);
  current=null;
  el('guide').reset();
  el('history').replaceChildren();
  el('original').replaceChildren();
  older.hidden=true;
  load();
}
el('guide').oninput=()=>{dirty=true;};
el('guide').onsubmit=e=>{
  e.preventDefault();
  if(!current||busy)return;
  const data=new FormData(e.target);
  load({version:current.version,description:el('description').value,category:el('category').value,
    facilities:data.getAll('facilities'),accessibility:data.getAll('accessibility')});
};
el('refresh').onclick=()=>{
  if(!place.length)location.reload();
  else if(!dirty||confirm('Discard this draft and reload the latest revision?'))load();
};
older.onclick=()=>load(undefined,true);
window.onhashchange=navigate;
api('').then(({places,options})=>{
  for(const [id,name] of Object.entries(places))place.add(new Option(name,id));
  for(const value of options.category)el('category').add(new Option(value,value));
  for(const name of ['facilities','accessibility'])for(const value of options[name]){
    const input=document.createElement('input'), label=document.createElement('label');
    input.type='checkbox'; input.name=name; input.value=value;
    label.append(input,value);
    el(name).append(label);
  }
  place.onchange=()=>{
    const id=place.value;
    place.value=location.hash.slice(1);
    location.hash=id;
  };
  navigate();
}).catch(()=>{report('Could not load the guide.');el('refresh').hidden=false;});
