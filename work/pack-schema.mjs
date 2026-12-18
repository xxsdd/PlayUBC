// Data shared by the game, local authoring tools and the trusted PR gate.
// Only built-in materials and shapes. No URLs, scripts, shaders or free-form text.
export const sites = ['AMS Student Nest','UBC Life Building','Brock Hall','Music Building',
  'Nitobe Memorial Garden','Henry Angus Building','Beaty Biodiversity Centre','Fred Kaiser Building',
  'Engineering Student Centre','Museum of Anthropology','Chan Centre for the Performing Arts',
  'Forest Sciences Centre','Allard Hall','Asian Centre','Frederic Lasserre Building'];
export const kinds = ['cat','student','cedar','cafe','pavilion','sculpture'];
export const colors = ['ginger','ocean','sage','plum','gold','charcoal','ivory','brick'];
export const validLogin = s=>typeof s==='string' && /^[a-z0-9][a-z0-9-]{0,38}$/i.test(s);
function check(cond,why){if(!cond) throw Error(why)}
const vector=(a,n,min,max)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isFinite(x)&&x>=min&&x<=max);
export function validate(all){
  check(Array.isArray(all)&&all.length<=120&&JSON.stringify(all).length<=64000,'Catalog exceeds the public budget');
  const seen=new Set(),counts=new Map();
  let total=0;
  for(const p of all){
    check(p&&Object.keys(p).sort().join(',')==='author,color,id,kind,offset,parts,site','Unexpected pack fields');
    check(typeof p.id==='string'&&/^[a-z][a-z0-9-]{2,39}$/.test(p.id)&&!seen.has(p.id),'Duplicate or invalid id');
    seen.add(p.id);
    check(validLogin(p.author)&&sites.includes(p.site)&&kinds.includes(p.kind)&&colors.includes(p.color),'Unknown author, site, kind or color');
    check(vector(p.offset,2,-12,12),'Offset must be within 12 metres');
    const count=(counts.get(p.site)||0)+1;counts.set(p.site,count);
    check(count<=8,'Site full');
    check(Array.isArray(p.parts)&&p.parts.length<=16&&(p.kind!=='sculpture'||p.parts.length),'Expected up to 16 parts');
    total+=p.parts.length;
    check(total<=400,'Campus part budget reached');
    for(const part of p.parts){
      check(Array.isArray(part)&&part.length===4,'Invalid part');
      const [shape,pos,size,color]=part;
      check(['box','ball','column'].includes(shape)&&colors.includes(color)&&vector(pos,3,-2,4)&&vector(size,3,.04,4)
        &&Math.abs(pos[0])+size[0]/2<=2&&Math.abs(pos[2])+size[2]/2<=2&&pos[1]>=size[1]/2&&pos[1]+size[1]/2<=4,'Part outside 4m cube or unknown shape');
    }
  }
  for(let i=0;i<all.length;i++)for(const b of all.slice(0,i)){
    const a=all[i],radius=p=>p.parts.length||['cafe','pavilion'].includes(p.kind)?2.85:.8;
    if(a.site===b.site)check(Math.hypot(a.offset[0]-b.offset[0],a.offset[1]-b.offset[1])>=radius(a)+radius(b),'Too close to another pack');
  }
  return all;
}
export function addition(before,after,login){
  validate(before);validate(after);
  check(after.length===before.length+1&&JSON.stringify(after.slice(0,-1))===JSON.stringify(before),'Append exactly one pack and preserve existing work');
  const pack=after.at(-1);
  check(pack.author===login,'Author must match the PR login');
  return pack;
}
