import {blockBytes,streamBytes,maxBlocks,streams} from './limits.mjs';
const hour=3600000;

export function setup(db){
  db.exec('CREATE TABLE IF NOT EXISTS uploads(id TEXT PRIMARY KEY,author TEXT,base INTEGER,created INTEGER,missing TEXT)');
  db.exec('CREATE TABLE IF NOT EXISTS pieces(hash TEXT PRIMARY KEY,data BLOB NOT NULL)');
  db.exec('CREATE TABLE IF NOT EXISTS segments(id TEXT,kind TEXT,pos INTEGER,hash TEXT,size INTEGER,PRIMARY KEY(id,kind,pos))');
  db.exec('CREATE INDEX IF NOT EXISTS segment_hash ON segments(hash)');
}

export function expire(store,now){
  const cutoff=now-7*24*hour;
  const expired=store.rows(`SELECT id FROM uploads WHERE created<? UNION ALL
    SELECT id FROM builds WHERE created<? AND id NOT IN (SELECT id FROM log WHERE id IS NOT NULL)`,now-hour,cutoff);
  if(!expired.length)return now-hour;
  store.db.exec('DELETE FROM uploads WHERE created<?',now-hour);
  store.db.exec('DELETE FROM builds WHERE created<? AND id NOT IN (SELECT id FROM log WHERE id IS NOT NULL)',cutoff);
  // A shared piece lives as long as any preview, draft or historical revision needs it.
  for(const {id} of expired){
    store.db.exec(`DELETE FROM pieces WHERE hash IN (SELECT hash FROM segments WHERE id=?)
      AND NOT EXISTS (SELECT 1 FROM segments WHERE hash=pieces.hash AND id!=?)`,id,id);
    store.db.exec('DELETE FROM segments WHERE id=?',id);
    for(const part of streams)store.cache.delete(id+'/'+part);
  }
  return now-hour;
}

export function readPart(store,id,kind){
  if(!streams.includes(kind))return;
  const cacheKey=id+'/'+kind;
  if(store.cache.has(cacheKey))return store.cache.get(cacheKey);
  const legacy=store.rows('SELECT '+kind+' AS data FROM builds WHERE id=?',id)[0];
  if(!legacy)return;
  if(legacy.data)return legacy.data;
  const chunks=store.rows('SELECT data FROM segments JOIN pieces USING(hash) WHERE id=? AND kind=? ORDER BY pos',id,kind);
  if(!chunks.length)return;
  const result=new Uint8Array(chunks.reduce((n,row)=>n+row.data.byteLength,0));
  let offset=0;
  for(const {data} of chunks){
    result.set(new Uint8Array(data),offset);
    offset+=data.byteLength;
  }
  if(store.cache.size>=4)store.cache.delete(store.cache.keys().next().value);
  store.cache.set(cacheKey,result);
  return result;
}

export function stage(store,parts,who,head,json,error){
  const missing=new Map(),sizes=new Map(),rows=[];
  // Reuse only verified bytes visible to this author in this stream of the
  // current release. A guessed hash cannot promote private source into a build.
  const prior=new Set(head.id?store.rows('SELECT kind,hash,size FROM segments WHERE id=?',head.id)
    .map(r=>r.kind+':'+r.hash+':'+r.size):[]);
  for(const kind of streams){
    const list=parts?.[kind];
    if(!Array.isArray(list)||!list.length||list.length>maxBlocks)return error(400,'Invalid block list.');
    let total=0;
    for(const [pos,entry] of list.entries()){
      if(!Array.isArray(entry)||entry.length!==2)return error(400,'Malformed block.');
      const [key,size]=entry;
      if(typeof key!=='string'||!/^[0-9a-f]{64}$/.test(key)||!Number.isSafeInteger(size)||
         size<1||size>blockBytes||(!pos&&size<2)||(sizes.has(key)&&sizes.get(key)!==size))
        return error(400,'Invalid block.');
      sizes.set(key,size);
      if(!prior.has(kind+':'+key+':'+size))missing.set(key,size);
      total+=size;rows.push([kind,pos,key,size]);
    }
    if(total<32||total>streamBytes)return error(413,'Invalid stream length.');
  }
  const id=crypto.randomUUID();
  store.db.exec('INSERT INTO uploads VALUES(?,?,?,?,?)',id,who.id,head.version,Date.now(),JSON.stringify([...missing]));
  for(const row of rows)store.db.exec('INSERT INTO segments VALUES(?,?,?,?,?)',id,...row);
  return json({id,missing:[...missing.keys()]});
}

// Called synchronously after all body parsing and digest work, inside the DO.
export function receive(store,form,chunks,who,head,json,error){
  const id=form.id;
  if(typeof id!=='string')return error(400,'Missing upload id.');
  const plan=store.rows('SELECT missing FROM uploads WHERE id=? AND author=? AND base=? AND created>?',
    id,who.id,head.version,Date.now()-hour)[0];
  if(!plan)return error(403,'Unknown or expired upload.');
  const missing=new Map(JSON.parse(plan.missing));
  if(chunks){
    if(!chunks.length||chunks.some(([key,data])=>missing.get(key)!==data.byteLength))return error(400,'Unexpected block.');
    for(const [key,data] of chunks){
      store.db.exec('INSERT OR IGNORE INTO pieces VALUES(?,?)',key,data);
      missing.delete(key);
    }
    store.db.exec('UPDATE uploads SET missing=? WHERE id=?',JSON.stringify([...missing]),id);
    return json({remaining:missing.size});
  }
  if(missing.size)return error(409,'Incomplete upload.');
  const valid=store.rows(`SELECT count(*) AS n FROM segments LEFT JOIN pieces USING(hash)
    WHERE id=? AND (data IS NULL OR length(data)!=size OR (pos=0 AND hex(substr(data,1,2))!='1F8B'))`,id)[0];
  if(valid.n)return error(400,'Invalid compressed preview.');
  store.db.exec('INSERT INTO builds(id,author,base,created) VALUES(?,?,?,?)',id,who.id,head.version,Date.now());
  store.db.exec('DELETE FROM uploads WHERE id=?',id);
  return json({id,version:head.version});
}
