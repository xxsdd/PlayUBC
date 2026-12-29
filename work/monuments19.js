import * as T from 'three'
import {xy,yaw} from './boulevard-plan.js'
import {bellSite} from './commons-choi.js'
const verse='東土道古，西洋智新；五洲合轍，萬物歸仁；百峰競秀，千鐘爭鳴；交融文化，樂享昇平。'
const credit='公元一九九六年十月七日，蔡章閣'
const poem=['Ancient is the Way of the East,','ever new the wisdom of the West.',
 'Five continents share one path,','all things return to benevolence.',
 'A hundred peaks vie in splendour,','a thousand bells ring out together.',
 'Our cultures meet and mingle,','and we rejoice in peace and prosperity.']
const signature='October 7, 1996  ·  C.K Choi'
const zi='"Songti TC","PMingLiU","Noto Serif CJK TC","STSong",serif'
function plate(width,height,draw){
 const scale=globalThis.__ubcMobile?.5:1
 const c=document.createElement('canvas');c.width=width*scale;c.height=height*scale
 const d=c.getContext('2d'); d.textAlign='center';d.textBaseline='middle'
 d.scale(scale,scale)
 draw(d,width,height,scale)
 const texture=new T.CanvasTexture(c)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 return new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.13,side:T.FrontSide})
}
function surface(group,geometry,material,x,y,z){
 const part=new T.Mesh(geometry,material)
 part.position.set(x,y,z);group.add(part);return part
}
function lettering(){
 const group=new T.Group()
 group.name='C.K. Choi Stone Garden • 鐘銘'
 const metal=(d,w,h)=>{
  d.fillStyle='#34473c';d.fillRect(0,0,w,h)
  d.strokeStyle='#cfb67b'
  for(const offset of [14,25]){
   d.lineWidth=offset===14?4:2;d.strokeRect(offset,offset,w-offset*2,h-offset*2)
  }
  d.fillStyle='#e5cc8e'
 }
 const cn=(d,w,h,scale)=>{
  d.font='bold 79px '+zi;d.fillStyle='#f4d18a'
  let text=verse.replace(/[，；。]/g,'')
  d.shadowColor='#221c0c';d.shadowOffsetX=3*scale;d.shadowOffsetY=4*scale
  for(let i=0;i<32;i++)d.fillText(text[i],w-110-Math.floor(i/4)*115,64+(i%4)*88,96)
  d.font='49px '+zi;d.fillStyle='#dabe84'
  d.fillText(credit,w/2,431,927)
 }
 const en=(d,w,h)=>{
  d.fillStyle='#f4d18a';d.font='43px Georgia,serif'
  for(const [j,l] of poem.entries())d.fillText(l,w*.5,39+49*j,w-85)
  d.font='bold 37px Georgia,serif';d.fillText(signature,w/2,454)
 }
 for(const [i,draw] of [cn,en].entries()){
  const arc=new T.CylinderGeometry(.4415,.4585,.507,64,1,true,-1.034,2.068)
  const band=surface(group,arc,plate(1024,490,draw),0,1.318,0)
  band.rotation.y=i*Math.PI
  const tablet=plate(720,918,(d,w,h)=>{
   metal(d,w,h)
   if(!i){
    d.font='bold 78px '+zi;d.fillText('鐘 銘',360,143)
    d.font='52px '+zi
    for(let k=0;k<4;k++)d.fillText(verse.slice(k*10,k*10+10),370,310+k*102,623)
    d.font='35px '+zi;d.fillText(credit,360,774,620)
   }else{
    d.font='bold 42px Georgia,serif';d.fillText('BELL INSCRIPTION',360,113)
    d.font='36px Georgia,serif'
    for(let [j,l] of poem.entries())d.fillText(l,360,246+56*j+Math.floor(j/2)*25,605)
    d.font='bold 32px Georgia,serif';d.fillText(signature,360,818,603)
   }
  })
  surface(group,new T.PlaneGeometry(.446,.574),tablet,i?1.12:-1.12,2.06,.358)
 }
 return group
}
// Original bronze bust based on the supplied view. Closed rings describe
// the garment, curling locks and tapered beard in the round.
function bust(){
 const group=new T.Group()
 group.name='Rabindranath Tagore • Asian Centre'
 const vertices=[],triangles=[],colours=[],v=(x,y,z)=>new T.Vector3(x,y,z)
 const cast='#865f4b',high='#ac7b59',edge='#c69774',low='#553b33',pit='#30251f'
 function emit(p,c,light=1){
  vertices.push(...p);colours.push(c.r*light,c.g*light,c.b*light)
 }
 function append(geom,x,y,z,shade){
  const start=vertices.length/3,attr=geom.attributes.position,c=new T.Color(shade)
  for(let j=0;j<attr.count;j++)emit([x+attr.getX(j),y+attr.getY(j),z+attr.getZ(j)],c)
  for(let j of geom.index.array)triangles.push(start+j)
  geom.dispose()
 }
 function oval(x,y,z,a,b,d,shade=cast,tilt=0){
  append(new T.SphereGeometry(1,24,16).scale(a,b,d).rotateZ(tilt),x,y,z,shade)
 }
 function box(w,y,h,d,color,z=0){append(new T.BoxGeometry(w,h,d),0,y,z,color)}
 function sweep(pts,width,shade){
  const path=new T.CatmullRomCurve3(pts.map(p=>v(...p)))
  const geo=new T.TubeGeometry(path,15,1,7,false),a=geo.attributes.position
  for(let i=0;i<=15;i++){
   const t=i/15,p=path.getPointAt(t),r=width*(.095+.905*Math.sin(t*Math.PI)**.61)
   for(let k=0;k<8;k++){
    const j=i*8+k
    a.setXYZ(j,p.x+(a.getX(j)-p.x)*r,p.y+(a.getY(j)-p.y)*r,p.z+(a.getZ(j)-p.z)*r)
   }
  }
  append(geo,0,0,0,shade)
 }
 function loft(rows,shade,fold=0,n=56){
  const start=vertices.length/3,color=new T.Color(shade)
  rows.forEach(([y,w,d,z=0,x=0,t=0],j)=>{
   for(let k=0;k<n;k++){
    const a=k*2*Math.PI/n,r=1+fold*(Math.cos(12*a+t)*.61+.35*Math.sin(9*a-t)+.25*Math.sin(23*a+t))
    emit([x+w*r*Math.sin(a),y,z+d*r*Math.cos(a)],color,.961+.048*Math.cos(13*a+t))
    const b=start+j*n+k,e=start+j*n+(k+1)%n
    if(j)triangles.push(b-n,e-n,e,b-n,e,b)
   }
  })
  const h=start+(rows.length-1)*n
  for(let k=1;k<n-1;k++)triangles.push(start,start+k+1,start+k,h,h+k,h+k+1)
 }
 box(.46,1.064,.051,.38,low);box(.432,1.104,.048,.349,high)
 box(.348,1.202,.18,.31,cast);box(.419,1.302,.044,.371,high)
 // Angled shoulder cuts, turned collar and two draped edges of a shawl.
 loft([[1.316,.319,.158],[1.422,.397,.168],[1.576,.515,.179],[1.649,.486,.172,-.007],[1.749,.424,.167,-.019],[1.802,.291,.152,-.022],[1.881,.159,.135,-.011],[1.951,.122,.124]],cast,.066)
 for(let s of [-1,1]){
  for(let j=0;j<5;j++){
   const x=.154+.047*j
   sweep([[s*.126,1.877,.05],[s*(x-.009),1.804,.112-j*.011],[s*(x+.03),1.649,.173-.014*j],[s*(x+.039),1.484,.156-.014*j],[s*(x-.013),1.318,.142-.021*j]],j===0?.028:.016,j%2?cast:high)
  }
 }
 for(let k=0;k<4;k++)sweep([[-.142,1.444+.029*k,.143],[-.046,1.51+.027*k,.186],[.071,1.636+.022*k,.168],[.18,1.788+.008*k,.129]],.009,k===1?edge:high)
 // Neck and plane changes from temple, cheek to chin.
 loft([[1.757,.092,.086,-.014],[1.9,.102,.107,-.017],[2.055,.1,.087,-.002]],low)
 loft([[1.943,.058,.075,.07],[1.984,.112,.114,.041],[2.078,.144,.137,.017],[2.137,.158,.156,.012],[2.174,.163,.158,.01],[2.219,.154,.15,.016],[2.274,.153,.17,.006],[2.32,.147,.149,.003],[2.376,.113,.121,-.008],[2.401,.062,.071,-.012],[2.41,.015,.013,-.013]],high,.011)
 oval(0,2.197,-.074,.19,.231,.156,low)
 for(let s of [-1,1]){
  oval(.163*s,2.131,-.049,.082,.152,.129,cast,s*.095)
  oval(.164*s,2.125,.018,.035,.064,.041,high,s*.14)
  // Receding hairline, waves around both ears and over the nape.
  for(let j=0;j<12;j++){
   const f=j/11
   sweep([[s*(.004+.125*f),2.384-.091*f,.084-.02*f],
    [s*(.106+.032*f),2.365-.127*f,.073-.014*f],
    [s*(.157+.063*f),2.248-.093*f,.05+.022*f],
    [s*(.192+.044*f),2.146-.076*f,.063-.091*f],
    [s*(.168+.043*f),2.069-.079*f,.042-.092*f],
    [s*(.155+.034*f),2.022-.072*f,.046-.065*f]],.015+.008*Math.sin(f*3.1),[low,cast,high,cast][j%4])
  }
  // Brows and deep-set eyes with sculpted lids.
  oval(s*.067,2.202,.15,.058,.024,.014,low,-s*.12)
  oval(s*.067,2.196,.164,.031,.0093,.0084,cast)
  oval(s*.062,2.197,.171,.0065,.007,.0046,pit)
  sweep([[s*.03,2.19,.172],[s*.058,2.205,.175],[s*.083,2.202,.167],[s*.106,2.193,.14]],.0049,edge)
  sweep([[s*.018,2.226,.172],[s*.05,2.23,.169],[s*.093,2.225,.146],[s*.132,2.206,.101]],.0136,cast)
  sweep([[s*.034,2.178,.168],[s*.069,2.167,.161],[s*.107,2.17,.126]],.0066,high)
  oval(s*.095,2.14,.11,.052,.046,.03,high,-s*.31)
  sweep([[s*.04,2.136,.172],[s*.07,2.106,.152],[s*.096,2.067,.126]],.009,cast)
 }
 for(let i=0;i<3;i++)sweep([[-.084,2.272+.014*i,.14],[-.011,2.269+.014*i,.176],[.058,2.273+.014*i,.16],[.09,2.273+.014*i,.139]],.002,cast)
 loft([[2.103,.02,.013,.18],[2.114,.034,.025,.189],[2.134,.026,.042,.188],[2.154,.02,.035,.179],[2.227,.013,.014,.16]],high)
 for(let s of [-1,1]){
  oval(s*.023,2.12,.188,.024,.014,.018,high)
  oval(s*.022,2.113,.202,.009,.004,.004,pit)
 }
 loft([[1.705,.025,.019,.169],[1.744,.061,.054,.176,.009,.32],[1.856,.094,.078,.167,-.011,.06],[1.947,.132,.109,.119,.002,.31],[2.061,.14,.132,.044],[2.15,.133,.08,.015]],cast,.12,68)
 oval(0,2.041,.184,.049,.011,.017,pit)
 oval(.001,2.028,.193,.038,.009,.015,high)
 for(let s of [-1,1]){
  for(let j=0;j<10;j++){
   const t=j/10,x=s*(.009+t*.116)
   sweep([[x,2.017+.107*t,.192-.104*t*t],[x*1.029,1.953+.021*t,.233-.094*t*t],[x*.834-.008,1.874,.247-.077*t*t],[x*.633+.011,1.782+.016*t,.247-.078*t*t],[x*.356+.006,1.704+.024*t,.171-.021*t]],.009+.005*t,[high,cast,low,cast,high][j%5])
  }
  for(let j=0;j<6;j++){
   const t=.012*j
   sweep([[s*.003,2.094,.2],[s*(.029+t*.47),2.091,.207-.17*t],[s*(.055+t*.55),2.052,.195-.307*t],[s*(.101+.2*t),2.02-.32*t,.164-.65*t]],.01,j%3?cast:high)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));geo.setIndex(triangles);geo.computeVertexNormals()
 // A soft rim from the opening in the tree canopy picks out the curls.
 const normal=geo.attributes.normal,tint=geo.attributes.color
 for(let j=0;j<normal.count;j++){
  const rim=Math.max(0,-normal.getX(j)*.74+normal.getY(j)*.53+normal.getZ(j)*.41)
  const patina=.93+.17*Math.sin(j*.952)+.97*rim*rim
  tint.setXYZ(j,tint.getX(j)*patina,tint.getY(j)*patina,tint.getZ(j)*patina)
 }
 const figure=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,metalness:.22,roughness:.49,emissive:'#291e19',side:T.DoubleSide}))
 figure.castShadow=figure.receiveShadow=true;group.add(figure)
 // The stone pedestal has a flattened face, with irregular bevels and patches of lichen.
 const rock=new T.BoxGeometry(1.093,1.24,.93,32,34,26),a=rock.attributes.position,rgb=[]
 for(let j=0;j<a.count;j++){
  const x=a.getX(j),y=a.getY(j),z=a.getZ(j),c=new T.Color('#b6b29c')
  const wave=Math.sin(x*23+y*7+z*21)+.78*Math.sin(41*y+11*z+5*x)+Math.cos(x*12-y*19+z*8)
  const f=Math.sin(168*x+48*y-92*z)*Math.cos(x*72+128*y+z*175)
  const v1=new T.Vector3(x,y,z),base=new T.Vector3(x,y,z).clamp(v(-.392,-.464,-.309),v(.392,.464,.309))
  v1.sub(base).normalize().multiplyScalar(.152+.008*wave+.006*f).add(base)
  a.setXYZ(j,v1.x*(1-y*.07),.427+v1.y,v1.z)
  if(wave>1.11)c.lerp(new T.Color('#7e8347'),Math.min(.89,wave-.87))
  c.multiplyScalar(.905+.23*f+.055*wave);rgb.push(c.r,c.g,c.b)
 }
 rock.setAttribute('color',new T.Float32BufferAttribute(rgb,3));rock.computeVertexNormals()
 const base=surface(group,rock,new T.MeshStandardMaterial({vertexColors:true,roughness:1}),0,0,0)
 base.castShadow=base.receiveShadow=true
 surface(group,new T.BoxGeometry(.432,.592,.049),new T.MeshStandardMaterial({color:'#6d5136'}),0,.495,.483)
 const brass=plate(630,848,(d,w,h)=>{
  let grad=d.createLinearGradient(0,0,w,h)
  grad.addColorStop(0,'#916c45');grad.addColorStop(.37,'#d4ad83');grad.addColorStop(1,'#886542')
  d.fillStyle=grad;d.fillRect(0,0,w,h)
  d.strokeStyle='#705032';d.lineWidth=2;d.strokeRect(17,17,w-34,h-34)
  d.fillStyle='#432f21'
  d.font='italic 52px Georgia,serif';d.fillText('Rabindranath',315,224)
  d.font='bold 87px Georgia,serif';d.fillText('TAGORE',315,320)
  d.font='42px Georgia,serif';d.fillText('1861 – 1941',315,414)
  d.fillRect(223,474,184,2)
  d.font='28px Georgia,serif';d.fillText('Nobel Prize in Literature',315,563)
  d.font='34px Georgia,serif';d.fillText('1913',315,620)
 })
 surface(group,new T.PlaneGeometry(.432,.59),brass,0,.495,.509)
 return group
}
export function gardenMonuments(scene,terrain){
 const statue=bust(),bell=lettering()
 const t=xy(-670.06,-278.85),b=bellSite.pos
 for(const [model,p,angle,lift] of [[statue,t,yaw-.295,.078],[bell,b,bellSite.angle,.15]]){
  model.position.set(p[0],terrain(...p)+lift,p[1]);model.rotation.y=angle;model.visible=false
  scene.add(model)
 }
 return p=>{
  const dist=Math.hypot(p[0]-b[0],p[1]-b[1])
  statue.visible=Math.hypot(p[0]-t[0],p[1]-t[1])<105
  bell.visible=dist<55
  return dist
 }
}

export function bellReader(dlg){
 const panel=document.createElement('section')
 panel.id='bell19'
 panel.innerHTML=`<div class="canto" lang="zh-Hant">
   <svg aria-hidden="true" width="48" height="44" viewBox="0 0 48 44" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round">
    <path d="M5 5h38m-21 7V8a2 2 0 0 1 4 0v4m-2 0c-6 0-10 4-10 10l-1 11-3 3v3h28v-3l-3-3-1-11c0-6-4-10-10-10Z M14 23h20M14 20h20m-21 13h22m-25 3h28m-22-9h2m3 0h2m3 0h2m3 0h1"/>
   </svg>
   <div id="bell-head19">鐘銘</div>
   <div class="lines">${verse.match(/.{10}/gu).join('<br>')}</div>
   <div class="byline">${credit}</div>
  </div>
  <div class="translation" lang="en">
   <div class="lead">Bell inscription</div>
   <div class="lines">${[0,2,4,6].map(j=>'<div>'+poem[j]+'<br>'+poem[j+1]+'</div>').join('')}</div>
   <div class="byline">${signature}</div>
  </div>`
 dlg.append(panel)
 const style=document.createElement('style')
 style.textContent=`
 #plaque18[data-bell=yes] .reading,#plaque18:not([data-bell=yes]) #bell19{display:none}
 #bell19{display:grid;grid-template-columns:47% 53%;max-height:calc(94vh - 56px);max-height:calc(94dvh - 56px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;text-align:center}
 #bell19>div{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:34px 14px 38px}
 #bell19 .canto{color:#f7e9c4;background:radial-gradient(ellipse at 44% 31%,#2a514a,#173836 85%);font-family:${zi};outline:1px solid #d1b47377;outline-offset:-14px}
 #bell19 svg{color:#d9b77a}
 #bell-head19{font-size:30px;font-weight:600;letter-spacing:.45em;padding-left:.45em;margin:6px 0 16px;color:#f8d796}
 #bell19 .canto .lines{font-size:clamp(19px,2.53vw,23px);line-height:2.08;letter-spacing:.12em;padding-left:1em}
 #bell19 .byline{font-size:15px;letter-spacing:.05em;border-top:1px solid #bf995c80;margin-top:22px;padding-top:15px;color:#e1c087}
 #bell19 .translation{font-family:Georgia,"Times New Roman",serif;color:#1f3838}
 #bell19 .lead{font:600 13px/1.3 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#805c2c;padding:0 0 19px}
 #bell19 .translation .lines{font:italic clamp(16px,2vw,19px)/1.32 Georgia,"Times New Roman",serif}
 #bell19 .translation .lines>div+div{margin-top:12px}
 #bell19 .translation .byline{color:#775327}
 @media(max-width:665px){#bell19{grid-template-columns:1fr}#bell19>div{padding:26px 8px}#bell19 .canto .lines{font-size:clamp(17px,5.5vw,23px)}#bell19 .byline{font-size:clamp(12px,3.7vw,15px)}}
 @media(max-height:510px) and (min-width:666px){#bell19>div{padding:21px 9px}#bell19 .canto .lines{line-height:1.7;font-size:19px}#bell19 .translation .lines{font-size:16px}#bell19 .translation .lines>div+div{margin-top:6px}#bell19 .lead{padding-bottom:10px}#bell19 .byline{margin-top:12px;padding-top:9px}#bell19 svg{height:32px}#bell-head19{font-size:24px;margin:2px 0 8px}}
 `
 document.head.append(style)
 const heading=dlg.querySelector('header span'),old=heading.textContent
 return yes=>{
  dlg.dataset.bell=yes?'yes':'no'
  heading.textContent=yes?'C.K. Choi Stone Garden  /  石園':old
  dlg.setAttribute('aria-labelledby',yes?'bell-head19':'inscription-title')
  panel.scrollTop=0
 }
}
