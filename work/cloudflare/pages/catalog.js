import {validate} from '../../pack-schema.mjs';

// Read the small, public data branch. One edge lookup per minute per location.
// No visitor identifiers are forwarded. An upstream failure never blocks Studio.
export async function catalog(){
  const cache=caches.default;
  const key='https://playubc.com/__community_catalog_v1';
  const saved=await cache.match(key);
  if(saved && Date.now()-Number(saved.headers.get('x-fetched'))<60000)return saved.json();
  try{
    const url='https://raw.githubusercontent.com/xxsdd/PlayUBC/community/catalog.json?minute='+Math.floor(Date.now()/60000);
    const res=await fetch(url,{signal:AbortSignal.timeout(1600),redirect:'error'});
    if(!res.ok)throw Error('Catalog unavailable');
    const text=await res.text();
    if(text.length>70000)throw Error('Catalog too large');
    const items=validate(JSON.parse(text));
    await cache.put(key,Response.json(items,{headers:{'cache-control':'public,max-age=86400','x-fetched':String(Date.now())}})).catch(()=>{});
    return items;
  }catch{return saved?saved.json():[]}
}
