import {previewBytes,partBytes,manifestBytes,blockBytes} from './limits.mjs';
import {digest as blockHash} from './upload.mjs';
import {setup,readPart,expire,stage,receive} from './segments.mjs';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; sandbox"};
const json=(data,status=200)=>Response.json(data,{status,headers});
const error=(status,message)=>json({error:message},status);
const bytes=(data,published=false)=>new Response(data,{headers:{...headers,'Content-Type':'application/octet-stream',
  'Cache-Control':published?'private, max-age=86400, immutable':'no-store'}});
const hash=async key=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))),n=>n.toString(16).padStart(2,'0')).join('');
const random=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','');
const validLabel=s=>typeof s==='string'&&/^[a-zA-Z0-9 ._()-]{1,54}$/.test(s)&&s.trim().length>0;
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(!/^\/(api|build)\//.test(url.pathname)){
      const r=await env.ASSETS.fetch(request);
      const out=new Response(r.body,r);
      out.headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src blob: 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
      out.headers.set('Referrer-Policy','no-referrer');
      out.headers.set('X-Content-Type-Options','nosniff');
      out.headers.set('Cache-Control','no-store');
      return out;
    }
    const publicRead=url.pathname.startsWith('/build/');
    if(request.method!=='GET'&&(publicRead||request.method!=='POST'))return error(405,'Invalid method.');
    if(!publicRead){
      if(!/^Bearer [a-f0-9]{64}$/.test(request.headers.get('Authorization')||''))return error(401,'Open a valid invitation link.');
      if(request.method==='POST'){
        if(request.headers.get('Origin')!==url.origin)return error(403,'Wrong origin.');
        const size=Number(request.headers.get('content-length'));
        const max=['/api/preview','/api/blocks'].includes(url.pathname)?previewBytes:url.pathname==='/api/stage'?manifestBytes:1024;
        if(!Number.isSafeInteger(size)||size<1||size>max||request.headers.has('Content-Encoding'))return error(413,'Check upload size.');
      }
      if(!(await env.WRITE_LIMIT.limit({key:request.headers.get('CF-Connecting-IP')||'local'})).success)return error(429,'Please wait one minute.');
    }
    return env.STORE.get(env.STORE.idFromName('campus-v1')).fetch(request);
  }
};
export class Releases{
  constructor(ctx,env){
    this.env=env;
    this.ctx=ctx;
    this.db=ctx.storage.sql;
    this.cache=new Map();
    setup(this.db);
    this.db.exec('CREATE TABLE IF NOT EXISTS invites (id TEXT PRIMARY KEY, label TEXT, digest TEXT UNIQUE)');
    this.db.exec('CREATE TABLE IF NOT EXISTS builds (id TEXT PRIMARY KEY, author TEXT, base INTEGER, created INTEGER, src BLOB, desktop BLOB, mobile BLOB)');
    this.db.exec('CREATE TABLE IF NOT EXISTS log (version INTEGER PRIMARY KEY, id TEXT, author TEXT, at INTEGER, restored INTEGER)');
  }
  rows(sql,...args){return [...this.db.exec(sql,...args)]}
  head(){return this.rows('SELECT * FROM log ORDER BY version DESC LIMIT 1')[0]||{version:0,id:null,author:'Packaged game',at:0}}
  async fetch(request){
    const path=new URL(request.url).pathname;
    if(path==='/build/live'){
      const {id,version}=this.head();
      return json({id,version});
    }
    const build=path.match(/^\/build\/([a-f0-9-]{36})\/(desktop|mobile)$/);
    if(build){
      const data=readPart(this,build[1],build[2]);
      return data?bytes(data,this.head().id===build[1]):error(404,'Expired preview.');
    }
    const digest=await hash((request.headers.get('Authorization')||'').slice(7));
    const owner=!!this.env.OWNER_HASH&&digest===this.env.OWNER_HASH;
    const ci=!!this.env.CI_HASH&&digest===this.env.CI_HASH;
    const post=request.method==='POST';
    let form={},payload,chunks;
    if(!owner&&!ci&&!this.rows('SELECT id FROM invites WHERE digest=?',digest).length)return error(403,'This invitation is unavailable.');
    if(post){
      try{
        if(path==='/api/blocks'){
          const fd=await request.formData();
          if(!fd.has('version'))return error(400,'Missing version.');
          form={id:fd.get('id'),version:Number(fd.get('version'))};
          chunks=[];
          for(const [key,file] of fd){
            if(key==='version'||key==='id')continue;
            if(typeof file==='string'||file.size>blockBytes||!/^[a-f0-9]{64}$/.test(key))
              return error(400,'Invalid block.');
            const data=await file.arrayBuffer();
            if(await blockHash(data)!==key)return error(400,'Block checksum mismatch.');
            chunks.push([key,data]);
          }
        }else if(path==='/api/preview'){
          const fd=await request.formData();
          form={version:Number(fd.get('version'))};
          payload=await Promise.all(['src','desktop','mobile'].map(k=>fd.get(k).arrayBuffer()));
          if(payload.some(b=>b.byteLength<32||b.byteLength>partBytes||new DataView(b).getUint16(0)!==0x1f8b)||
             payload.reduce((n,b)=>n+b.byteLength,0)>previewBytes)return error(413,'Bundle too large or invalid.');
        }else form=await request.json();
        if(!form||typeof form!=='object')throw Error();
      }catch{return error(400,'Malformed submission.')}
    }
    // Do not await between rechecking authorization, comparing the head and committing.
    const who=owner?{id:'owner',label:'Owner'}:ci?{id:'ci',label:'GitHub'}:this.rows('SELECT id,label FROM invites WHERE digest=?',digest)[0];
    if(!who)return error(403,'Link revoked.');
    const head=this.head();
    if(!post&&path==='/api/state')return json({owner,head,history:this.rows('SELECT * FROM log ORDER BY version DESC LIMIT 100'),
      invites:owner?this.rows('SELECT id,label FROM invites'):undefined});
    const source=path.match(/^\/api\/source\/([a-f0-9-]{36})$/);
    if(!post&&source){
      const data=readPart(this,source[1],'src');
      return data?bytes(data):error(404,'Unavailable.');
    }
    if(!post)return error(404,'Unavailable.');
    if(!owner&&['/api/restore','/api/invite','/api/revoke'].includes(path))return error(403,'Owner access required.');
    if(owner&&path==='/api/invite'){
      if(!validLabel(form.label))return error(400,'Use a short English label.');
      const key=random(),id=crypto.randomUUID();
      this.db.exec('INSERT INTO invites VALUES (?,?,?)',id,form.label.trim(),await hash(key));
      return json({key,id});
    }
    if(owner&&path==='/api/revoke'&&typeof form.id==='string'){
      this.db.exec('DELETE FROM invites WHERE id=?',form.id);
      return json({ok:true});
    }
    if(form.version!==head.version)return error(409,'The live version changed. Export your draft, reload and reconcile the changes.');
    if(path==='/api/blocks'||path==='/api/complete')return receive(this,form,chunks,who,head,json,error);
    if(path==='/api/preview'||path==='/api/stage'){
      const since=expire(this,Date.now());
      if(this.rows('SELECT (SELECT count(*) FROM builds WHERE created>? AND author=?)+(SELECT count(*) FROM uploads WHERE author=?) AS n',since,who.id,who.id)[0].n>=20)return error(429,'Hourly preview limit reached.');
      if(path==='/api/stage')return stage(this,form.parts,who,head,json,error);
      const id=crypto.randomUUID();
      this.db.exec('INSERT INTO builds VALUES(?,?,?,?,?,?,?)',id,who.id,head.version,Date.now(),...payload);
      return json({id,version:head.version});
    }
    let id,restored=null;
    if(owner&&path==='/api/restore'&&Number.isSafeInteger(form.revision)){
      restored=form.revision;
      id=restored===0?null:this.rows('SELECT id FROM log WHERE version=?',restored)[0]?.id;
      if(id===undefined)return error(404,'Unknown revision.');
    }else if(path==='/api/publish'&&typeof form.id==='string'){
      const row=this.rows('SELECT id FROM builds WHERE id=? AND author=? AND base=?',form.id,who.id,head.version)[0];
      if(!row)return error(403,'Create a new preview first.');
      id=row.id;
    }else return error(403,'Access denied.');
    this.db.exec('INSERT INTO log VALUES(?,?,?,?,?)',head.version+1,id,who.label,Date.now(),restored);
    return json(this.head());
  }
}
