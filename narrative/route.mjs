// Incremental A* on the campus collision mask. Yield between frames.
export function* route(start,end,walk,dist,size=3){
 const clear=(a,b)=>{
  const n=Math.ceil(dist(a,b)*2)
  for(let i=1;i<=n;i++)if(!walk([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]))return false
  return true
 }
 const queue=[],cost=new Map()
 function push(p,g,parent){
  const k=p.join(',')
  if((cost.get(k)??Infinity)<=g)return
  cost.set(k,g)
  const x={p,g,parent,f:g+1.18*dist(p,end)}
  let i=queue.length
  while(i&&queue[(i-1)>>1].f>x.f){queue[i]=queue[(i-1)>>1];i=(i-1)>>1}
  queue[i]=x
 }
 push(start,0,null)
 for(let count=0;queue.length&&count<45000;count++){
  if(count%100===0)yield
  let current=queue[0],last=queue.pop(),i=0
  if(queue.length){
   while(2*i+1<queue.length){
    let j=2*i+1
    if(queue[j+1]?.f<queue[j].f)j++
    if(last.f<=queue[j].f)break
    queue[i]=queue[j];i=j
   }
   queue[i]=last
  }
  const {p,g}=current
  if(g>cost.get(p.join(',')))continue
  if(dist(p,end)<size*2&&clear(p,end)){
   const list=[end]
   for(let v=current;v;v=v.parent)list.push(v.p)
   return list.reverse()
  }
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const q=[p[0]+a*size,p[1]+b*size],d=g+Math.hypot(a,b)*size
   if((cost.get(q.join(','))??Infinity)>d&&clear(p,q))push(q,d,current)
  }
 }
 if(size===3)return yield* route(start,end,walk,dist,1)
 return []
}