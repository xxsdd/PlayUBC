const catalog = [
  ['exchange','UBC Exchange','Transit'],
  ['nest','AMS Student Nest','Student life'],
  ['ikb','Irving K. Barber Learning Centre','Study'],
  ['moa','Museum of Anthropology','Arts & culture'],
  ['wesbrook','Wesbrook Community Centre','Student life'],
  ['farm','UBC Farm - Farm Centre','Outdoors'],
  ['triumf','TRIUMF - Accelerator','Research'],
  ['rose-garden','UBC Rose Garden','Outdoors'],
  ['tower-beach','Tower Beach','Outdoors'],
  ['engineering-cairn','Engineering Cairn','Landmark'],
  ['knoll','The Knoll','Outdoors'],
  ['great-trek','Great Trek Cairn','Landmark'],
  ['commons','University Commons','Outdoors'],
  ['clock','Ladner Clock Tower','Landmark'],
  ['koerner','Walter C. Koerner Library','Study'],
  ['bookstore','UBC Bookstore / NCE','Student life'],
  ['buchanan','Buchanan Tower','Study'],
  ['life','UBC Life Building','Student life'],
  ['beaty','Beaty Biodiversity Centre','Research'],
  ['gym','War Memorial Gymnasium','Sport'],
  ['chan','Chan Centre for the Performing Arts','Arts & culture'],
  ['aquatic','UBC Aquatic Centre','Sport'],
  ['auditorium','Old Auditorium','Arts & culture']
];
const places = Object.fromEntries(catalog.map(([id,name])=>[id,name]));
const options = {
  category:[...new Set(catalog.map(r=>r[2]))].sort(),
  facilities:['Seating','Washrooms','Water refill','Bike racks','Food','Study space','Power outlets'],
  accessibility:['Step-free entrance','Automatic door','Elevator','Accessible washroom','Ramp']
};
const reply = (body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const fail = (status,error)=>reply({error},status);
const keysMatch = (v,keys)=>Object.keys(v).length===keys.length && keys.every(k=>Object.hasOwn(v,k));
function validate(v) {
  if(!v || typeof v!=='object' || !Number.isSafeInteger(v.version) || v.version<0)return false;
  if(Object.hasOwn(v,'restore'))return keysMatch(v,['version','restore']) && Number.isSafeInteger(v.restore) && v.restore>=0;
  if(!keysMatch(v,['version','description','category','facilities','accessibility']))return false;
  if(typeof v.description!=='string'||v.description.length>400||
    /[^\x20-\x7e\n]|[<>@\\]|https?:|www\.|\b[\w-]+\.[a-z]{2,}\b|(?:\d[ ().+-]*){8}/i.test(v.description))return false;
  if(!options.category.includes(v.category))return false;
  return ['facilities','accessibility'].every(k=>Array.isArray(v[k]) &&
    new Set(v[k]).size===v[k].length && v[k].every(x=>options[k].includes(x)));
}
export default {
  async fetch(request,env){
    const url=new URL(request.url), id=url.searchParams.get('id');
    if(url.pathname!=='/api/places')return fail(404,'Unknown route.');
    if(!['GET','POST'].includes(request.method))return fail(405,'Use GET or POST.');
    if(id===null && request.method==='GET')return reply({places,options});
    if(!Object.hasOwn(places,id))return fail(404,'Unknown place.');
    if(request.method==='POST'){
      if(env.READ_ONLY!=='false'||url.origin!==env.SITE_ORIGIN||request.headers.get('Origin')!==url.origin)
        return fail(403,'Publishing unavailable.');
      if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return fail(415,'JSON required.');
      const size=Number(request.headers.get('content-length'));
      if(size>4096 || request.headers.has('Content-Encoding'))return fail(413,'Send up to 4096 bytes.');
      const key=request.headers.get('CF-Connecting-IP')||'shared';
      if(!(await env.EDIT_LIMIT.limit({key})).success || !(await env.TOTAL_LIMIT.limit({key:'all'})).success)
        return fail(429,'Too many edits. Try again in a minute.');
    }
    return env.GUIDES.get(env.GUIDES.idFromName(id)).fetch(request);
  }
};

// Each object owns one landmark. No asynchronous work between reading the head
// and appending a revision, so two writers cannot both commit the same version.
export class Place {
  constructor(ctx){
    this.sql=ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS revisions (version INTEGER PRIMARY KEY, data TEXT NOT NULL)');
  }
  async fetch(request){
    const params=new URL(request.url).searchParams;
    const basic={version:0,at:null,restoredFrom:null,description:'',category:catalog.find(r=>r[0]===params.get('id'))[2],facilities:[],accessibility:[]};
    const read=(where,...args)=>Array.from(this.sql.exec('SELECT data FROM revisions '+where,...args),r=>JSON.parse(r.data));
    const writing=request.method==='POST';
    const before=writing||!params.has('before')?Number.MAX_SAFE_INTEGER:Number(params.get('before'));
    if(!Number.isSafeInteger(before)||before<1)return fail(400,'Invalid cursor.');
    let v;
    if(writing){
      try {
        const bytes=new Uint8Array(4096);
        let size=0;
        for await(const chunk of request.body){
          if(size+chunk.length>bytes.length)return fail(413,'Send up to 4096 bytes.');
          bytes.set(chunk,size);
          size+=chunk.length;
        }
        v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,size)));
      } catch {return fail(400,'Invalid JSON.');}
      if(!validate(v))return fail(400,'Use plain English, no links or contact details, and the listed options.');
    }
    let current=read('ORDER BY version DESC LIMIT 1')[0]||basic;
    if(writing){
      if(v.version!==current.version)return fail(409,'Someone edited this place. Review their changes before publishing.');
      const at=Date.now();
      if(at-current.at<3000)return fail(429,'Please wait three seconds between edits.');
      const restoredFrom=v.restore??null;
      const source=restoredFrom===null?v:restoredFrom===0?basic:read('WHERE version = ?',restoredFrom)[0];
      if(!source)return fail(404,'Revision unavailable.');
      const {category,facilities,accessibility}=source;
      const description=source.description.trim();
      if(description===current.description && category===current.category &&
        ['facilities','accessibility'].every(k=>options[k].every(x=>source[k].includes(x)===current[k].includes(x))))
        return fail(400,'This matches the current revision.');
      current={version:current.version+1,at,restoredFrom,description,category,facilities,accessibility};
      this.sql.exec('INSERT INTO revisions VALUES (?,?)',current.version,JSON.stringify(current));
    }
    const history=read('WHERE version < ? ORDER BY version DESC LIMIT 16',before);
    const next=history.length>15?history[14].version:null;
    return reply({basic,current,history:history.slice(0,15),next});
  }
}
