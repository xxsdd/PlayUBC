import {gardenMonuments,bellReader} from './monuments19.js'
// East Mall. Both the cast lettering and the enlarged view use the exact same
// inscription rendered locally.
import * as T from 'three'
import {xy,yaw} from './boulevard-plan.js'
function inscription(){
 const panel=document.createElement('canvas')
 panel.width=800;panel.height=1000
 const c=panel.getContext('2d')
 c.fillStyle='#37332b';c.fillRect(0,0,800,1000);c.strokeStyle=c.fillStyle='#d8bb86';c.lineWidth=8;c.strokeRect(15,15,770,970)
 c.textAlign='center'
 for(const [i,line] of ['民主女神','紀念六四英烈','GODDESS OF DEMOCRACY','DURING 1989, MILLIONS OF STUDENTS AND CIVILIANS','IN MAJOR CITIES OF CHINA DEMONSTRATED PEACEFULLY','FOR FREEDOM AND DEMOCRACY. ON JUNE 4, 1989,','THE MOVEMENT WAS CRUSHED BY THE GOVERNMENT.','MANY DIED. THIS EVENT HAD ENORMOUS IMPACT ON','SUBSEQUENT DEMOCRACY MOVEMENTS AROUND THE WORLD.','','ERECTED IN MEMORY OF THOSE WHO DIED BY:','ALMA MATER SOCIETY, UBC','CHINESE STUDENT AND SCHOLAR ASSOCIATION, UBC','VANCOUVER SOCIETY IN SUPPORT OF','DEMOCRATIC MOVEMENT'].entries()){
  c.font='bold '+([66,38,43][i]||24)+'px serif'
  c.fillText(line,400,i<3?120+i*92:201+50*i,708)
 }
 return panel.toDataURL()
}
const plaque=inscription()
const centre=xy(-190,-176)
const V=(...p)=>new T.Vector3(...p)
function memorialModel(){
 const group=new T.Group()
 group.name='Goddess of Democracy'
 const pos=[],indices=[],colors=[],stone='#ded3b7',light='#e4d9bc',deep='#c1b392',hair='#ccbe9d'
 function vertex(p,c){
  pos.push(...p);colors.push(c.r,c.g,c.b)
 }
 function add(geo,shade,x,y,z){
  const o=pos.length/3,c=new T.Color(shade),a=geo.attributes.position
  for(let i=0;i<a.count;i++)vertex([x+a.getX(i),y+a.getY(i),z+a.getZ(i)],c)
  for(const i of geo.index.array)indices.push(i+o)
  geo.dispose()
 }
 const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d),c,x,y,z)
 const oval=(x,y,z,w,h,d,c=stone,angle=0)=>add(new T.SphereGeometry(1,16,12).scale(w,h,d).rotateZ(angle),c,x,y,z)
 function form(rows,c=stone,n=24,fold=0){
  const offset=pos.length/3,color=new T.Color(c)
  for(const [x,y,z,w,d,f=1,twist=0] of rows){
   for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,b=a+twist
    const pleat=fold*f*(Math.cos(11*b)+.38*Math.cos(17*b)+.45*Math.sin(6*b))
    vertex([x+(w+pleat)*Math.sin(a),y,z+(d+pleat)*Math.cos(a)],color)
   }
  }
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
   const a=offset+(j-1)*n+i,b=offset+(j-1)*n+(i+1)%n
   indices.push(a,b,b+n,a,b+n,a+n)
  }
  const h=offset+(rows.length-1)*n
  for(let i=1;i<n-1;i++)indices.push(offset,offset+i+1,offset+i,h,h+i,h+i+1)
 }
 function limb(a,b,r,s,c=stone){
  const A=V(...a),B=V(...b),d=B.clone().sub(A),mid=A.add(B).multiplyScalar(.5)
  const geo=new T.CylinderGeometry(s,r,d.length(),14,1)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()))
  add(geo,c,...mid.toArray())
 }
 function ribbon(points,radius,c){
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
  add(new T.TubeGeometry(path,12,radius,7,false),c,0,0,0)
 }
 // Recessed plinth on an exposed-aggregate apron. The inscription slopes
 // upwards toward the figure and is unobstructed from the paved walk.
 box(0,.017,0,2.07,.26,1.91,'#8a8880')
 box(0,.194,0,1.97,.127,1.8,'#aaa69a')
 box(0,.531,-.085,1.208,.563,.97,'#79776e')
 box(0,.827,-.085,1.284,.078,1.04,'#9e9b90')
 box(.052,.895,-.093,.998,.074,.801,deep)
 box(.052,.949,-.093,.918,.05,.768,light)
 const slope=-.773,up=.596,Z=.642
 const stand=new T.BoxGeometry(.565,.697,.106).rotateX(slope)
 add(stand,'#939085',0,up,Z)
 const tex=new T.TextureLoader().load(plaque)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8

 const board=new T.Mesh(new T.PlaneGeometry(.559,.695),new T.MeshStandardMaterial({map:tex,roughness:.84,emissive:'#585451',emissiveMap:tex}))
 // Keep the inscription visible even on the first frame after a jump.
 board.name='Democracy/sign'
 board.rotation.x=slope
 board.position.set(0,up-.056*Math.sin(slope),Z+.056*Math.cos(slope));group.add(board)
 // A single tapered, twisted shell gathers the dress toward the left hip.
 // A second set of folds pulls the fabric across the shoulder and waist.
 form([[.086,.968,-.068,.414,.31,.69,-.13],[.091,1.025,-.076,.406,.303,.95,-.13],
  [.071,1.193,-.088,.367,.276,1.04,-.106],[.033,1.48,-.075,.348,.251,.96,-.067],
  [-.019,1.794,-.059,.331,.232,.93,-.048],[-.045,2.148,-.056,.316,.218,.92,-.032],
  [-.065,2.455,-.047,.302,.207,.74,.01],[-.054,2.58,-.046,.288,.203,.71,.059],
  [-.047,2.79,-.042,.236,.181,.48,.16],[-.029,2.98,-.047,.25,.188,.53,.27],
  [-.02,3.184,-.022,.282,.19,.59,.38],[-.029,3.32,-.046,.277,.161,.49,.37],
  [-.023,3.402,-.051,.242,.138,.41,.32],[-.01,3.437,-.061,.121,.102,.21,.32]],stone,72,.021)
 for(let j=0;j<4;j++){
  const y=3.29-.096*j
  ribbon([[-.196,y+.069,.095],[-.068,y,.169],[.105,y-.118,.134],[.227,y-.173,.024],[.207,y-.23,-.099]],.026-j*.002,j%2?light:stone)
 }
 ribbon([[-.196,3.401,.087],[-.182,3.1,.133],[-.195,2.71,.12],[-.208,2.46,.163],[-.19,1.8,.157],[-.117,1.064,.204]],.028,light)
 ribbon([[.046,2.87,.142],[.153,2.563,.126],[.22,2.17,.077],[.291,1.69,.094],[.401,1.026,.113]],.031,light)
 // The head tilts back slightly, hair swept away from the torch.
 form([[-.013,3.358,-.05,.144,.12],[-.014,3.508,-.033,.092,.101],[-.012,3.64,-.032,.101,.108]],stone)
 form([[-.041,3.567,.021,.064,.098],[-.04,3.61,.015,.092,.115],[-.032,3.686,.006,.133,.137],
  [-.036,3.773,.001,.145,.137],[-.03,3.844,-.014,.145,.147],[-.027,3.89,-.027,.111,.124],
  [-.014,3.921,-.032,.056,.071]],light,32)
 for(const d of [-1,1]){
  oval(-.046+d*.063,3.769,.126,.053,.015,.021,stone,-d*.1)
  oval(-.045+d*.058,3.743,.131,.03,.006,.009,'#938870',d*.04)
  oval(-.041+d*.059,3.732,.129,.034,.009,.012,light)
  oval(-.029+d*.14,3.694,-.024,.023,.041,.018,deep)
 }
 form([[-.051,3.669,.127,.023,.028],[-.052,3.689,.144,.025,.039],[-.048,3.78,.126,.012,.012]],stone,10)
 oval(-.049,3.643,.131,.042,.009,.011,deep);oval(-.049,3.633,.132,.036,.007,.008,stone)
 oval(-.011,3.833,-.067,.182,.119,.168,hair,.12)
 for(let i=0;i<11;i++){
  const j=i/10
  const a=[-.154+.056*j,3.837+.047*Math.sin(j*3),.094-j*.23]
  const b=[.093,3.921-j*.196,.109-.225*j]
  const c=[.367-.101*Math.sin(j*4),3.844-.185*j+.045*Math.cos(j*10),-.085-.137*j]
  ribbon([a,b,c],.038+.014*j,i%2?hair:stone)
  limb([.117,3.894-.2*j,-.092],c,.108,.038,hair)
 }
 // Anatomically separate elbows and wrists converge on a shared handle.
 const arms=[
  [[-.258,3.329,-.032],[-.553,3.472,.085],[-.489,4.05,.204],[-.479,4.096,.238]],
  [[.235,3.339,.003],[-.118,3.407,.33],[-.427,3.808,.249],[-.477,3.856,.235]]
 ]
 for(const [a,b,w,p] of arms){
  oval(...a,.125,.123,.128)
  limb(a,b,.119,.082);oval(...b,.088,.089,.088)
  limb(b,w,.083,.053);oval(...w,.061,.076,.065)
  oval(...p,.076,.095,.075)
  for(let k=0;k<4;k++)oval(p[0],p[1]-.049+k*.031,p[2]+.052,.067,.016,.028,k%2?light:stone,.095)
  oval(p[0]+.048,p[1]+.024,p[2]+.049,.032,.057,.029,light,.41)
 }
 limb([-.475,3.688,.23],[-.475,4.224,.23],.036,.054,deep)
 form([[-.475,4.169,.23,.052,.052],[-.475,4.209,.23,.123,.12],[-.475,4.246,.23,.127,.119]],stone)
 for(let i=0;i<4;i++){
  const d=i%2?-1:1
  form([[-.475,4.24,.23,.061,.069],[-.48+d*.053,4.298,.216,.104,.094],
   [-.451+d*.083,4.372-i*.014,.219,.078,.065],[-.42+d*.09,4.45-i*.032,.218,.048,.047],
   [-.333+d*.058,4.543-i*.054,.235,.003,.005]],i%2?light:stone,13,.007)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals()
 const figure=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide,emissive:'#26231c'}))
 figure.castShadow=figure.receiveShadow=true;group.add(figure)
 return group
}

export function installMemorial(scene,terrain,player,available,leaveGame){
 const model=memorialModel(),survey=gardenMonuments(scene,terrain)
 model.rotation.y=yaw-Math.PI/2
 model.position.set(centre[0],terrain(...centre)+.102,centre[1])
 model.visible=false
 scene.add(model)
 const css=document.createElement('style')
 css.textContent=`
 #read-plaque{position:fixed;z-index:4;right:3vw;top:55%;display:flex;align-items:center;gap:10px;box-shadow:0 4px 15px #00172455;background:#0c2534f7;border:1px solid #a4ddc8;color:#fffef6;border-radius:14px;font:600 15px/1.4 system-ui,sans-serif;padding:11px 14px;cursor:pointer}
 #read-plaque[hidden]{display:none}
 #read-plaque svg{width:21px;fill:none;stroke:#a4e4c7;stroke-linejoin:round;stroke-linecap:round;stroke-width:1.5}
 #read-plaque kbd{background:#b6edd5;color:#122f38;padding:2px 6px;border-radius:5px;font:700 14px system-ui}
 #read-plaque:hover,#read-plaque:focus-visible{background:#194252}
 #plaque18{border:none;border-radius:18px;overflow:hidden;max-width:94vw;max-height:94vh;max-height:94dvh;width:860px;background:#f9f6ec;color:#192e36;padding:0;box-shadow:0 22px 70px #07151b88;text-align:left;user-select:text;touch-action:pan-y pinch-zoom;pointer-events:auto}
 #plaque18::backdrop{background:rgba(3,18,26,.68)}
 #plaque18 header{display:flex;justify-content:space-between;align-items:center;background:#102c38;color:#ecf1ea;padding:8px 14px 8px 23px;gap:8px;font:600 13px/1.2 system-ui;letter-spacing:.025em}
 #plaque18 button{background:transparent;border:none;box-shadow:none;cursor:pointer;padding:0;color:inherit}
 #plaque18 .dismiss{font:300 28px/1 system-ui;width:38px;height:38px;flex-shrink:0;border-radius:50%;background:#ffffff12}
 #plaque18 .dismiss:hover{background:#ffffff27}
 #plaque18 .reading{display:grid;align-items:center;grid-template-columns:39% 1fr;gap:clamp(18px,3vw,36px);padding:26px 30px;overflow:auto;overscroll-behavior:contain;max-height:calc(94vh - 56px);max-height:calc(94dvh - 56px);scrollbar-width:thin}
 #plaque18 .photo{display:block;align-self:center;max-width:100%;font:600 12px/1.5 system-ui;color:#5b625d;text-align:center;letter-spacing:.045em}
 #plaque18 img{display:block;width:100%;height:auto;margin-bottom:8px;border-radius:5px;box-shadow:0 2px 5px #3d2c1c33}
 #plaque18 .enlarged{display:block}
 #plaque18 .enlarged article{display:none}
 #plaque18 .enlarged .photo{width:100%}
 #plaque18 article{text-align:center;font:16px/1.57 Georgia,"Times New Roman",serif}
 #plaque18 h2{font:600 34px/1.25 "Songti TC","Noto Serif CJK TC",serif;letter-spacing:.24em;margin:0 0 5px;padding-left:.24em}
 #plaque18 .dedication{font:500 17px/1.5 "Songti TC","Noto Serif CJK TC",serif;color:#806339;letter-spacing:.22em;padding-left:.22em}
 #plaque18 h3{font:600 18px/1.35 Georgia,serif;letter-spacing:.05em;margin:15px 0 12px}
 #plaque18 p{margin:0;text-align:left;font-size:15px;letter-spacing:.012em}
 #plaque18 .credits{padding-top:15px;margin-top:15px;border-top:1px solid #cbbd9f;font:500 13px/1.62 Georgia,serif}
 #plaque18 time{display:block;color:#75572d;margin-top:13px;font:600 14px/1.3 Georgia,serif;letter-spacing:.12em}
 @media(max-width:665px){
  #plaque18 .reading{grid-template-columns:1fr;gap:22px;padding:20px}
  #plaque18 .photo{order:2;width:72%;margin:0 auto}
  #plaque18 h2{font-size:30px}
  #plaque18 h3{font-size:16px}
  #read-plaque{font-size:13px;top:53%;right:8px;gap:6px;padding:10px}
  #read-plaque span{display:none}
 }
 @media(max-width:665px) and (orientation:portrait){
  #read-plaque{top:65%;right:12px}
 }
 #read-plaque kbd[hidden]{display:none}
 #plaque18 button,#read-plaque{-webkit-tap-highlight-color:transparent}
 @media(pointer:coarse){#read-plaque kbd{display:none}}
 `
 document.head.append(css)
 const button=document.createElement('button'),dlg=document.createElement('dialog')
 button.id='read-plaque'
 button.hidden=true
 button.setAttribute('aria-haspopup','dialog')
 button.setAttribute('aria-keyshortcuts','E')
 button.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>阅读碑文<span>Read plaque</span><kbd>E</kbd>`
 dlg.id='plaque18'
 dlg.setAttribute('aria-labelledby','inscription-title')
 dlg.innerHTML=`<header><span>East Mall &nbsp; / &nbsp; 碑文 &nbsp; Inscription</span><button class="dismiss" aria-label="关闭 Close" autofocus>×</button></header>
 <div class="reading">
  <button class="photo" aria-pressed="false"><img alt="民主女神紀念碑銘牌" draggable="false"><span>放大碑文 &nbsp; Enlarge inscription</span></button>
  <article>
   <h2 lang="zh-Hant">民主女神</h2>
   <div class="dedication" lang="zh-Hant">紀念六四英烈</div>
   <h3 id="inscription-title">GODDESS OF DEMOCRACY</h3>
   <p>DURING 1989, MILLIONS OF STUDENTS AND CIVILIANS IN MAJOR CITIES OF CHINA DEMONSTRATED PEACEFULLY FOR FREEDOM AND DEMOCRACY. ON JUNE 4, 1989, THE MOVEMENT WAS CRUSHED BY THE GOVERNMENT. MANY DIED. THIS EVENT HAD ENORMOUS IMPACT ON SUBSEQUENT DEMOCRACY MOVEMENTS AROUND THE WORLD.</p>
   <div class="credits">ERECTED IN MEMORY OF THOSE WHO DIED BY:<br>
    ALMA MATER SOCIETY, UBC<br>
    CHINESE STUDENT AND SCHOLAR ASSOCIATION, UBC<br>
    VANCOUVER SOCIETY IN SUPPORT OF<br>DEMOCRATIC MOVEMENT</div>
   <time datetime="1991-06-04">JUNE 4, 1991</time>
  </article>
 </div>`
 const reading=dlg.querySelector('.reading'),photo=dlg.querySelector('.photo')
 photo.querySelector('img').src=plaque
 document.body.append(button,dlg)
 function zoom(enlarged){
  reading.classList.toggle('enlarged',enlarged)
  photo.setAttribute('aria-pressed',String(enlarged))
  photo.lastElementChild.textContent=enlarged?'返回碑文   Back to inscription':'放大原图   Enlarge photo'
  reading.scrollTop=0
 }
 const shortcut=button.querySelector('kbd'),showBell=bellReader(dlg)
 let atBell=false
 const distance=()=>Math.hypot(player.p[0]-centre[0],player.p[1]-centre[1])
 function update(){
  const d=distance(),b=survey(player.p)
  model.visible=d<165
  const hide=Math.min(d,b)>5.8||dlg.open||!available()
  if(!hide&&atBell!==(b<d)){
   atBell=b<d
   button.childNodes[1].nodeValue=atBell?'閱讀鐘銘':'阅读碑文'
   button.querySelector('span').textContent=atBell?'Bell inscription':'Read plaque'
  }
  // Keep E available for dismounting. The on-screen action works in both modes.
  if(!hide&&shortcut.hidden!==(player.mode!=='walk')){
   shortcut.hidden=player.mode!=='walk'
   if(shortcut.hidden)button.removeAttribute('aria-keyshortcuts')
   else button.setAttribute('aria-keyshortcuts','E')
  }
  if(button.hidden!==hide)button.hidden=hide
 }
 function read(){
  const b=survey(player.p),d=distance()
  if(dlg.open||!available()||Math.min(d,b)>5.8)return
  leaveGame()
  zoom(false)
  showBell(b<d)
  dlg.showModal()
  dlg.querySelector('#bell19').scrollTop=0
  reading.scrollTop=0
  update()
 }
 button.onclick=read
 photo.onclick=()=>zoom(!reading.classList.contains('enlarged'))
 dlg.querySelector('.dismiss').onclick=()=>dlg.close()
 dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
 dlg.onclose=()=>{leaveGame();update();button.blur()}
 window.addEventListener('keydown',e=>{
  if(dlg.open){
   e.stopImmediatePropagation()
   if(e.key==='Escape'){e.preventDefault();dlg.close()}
   return
  }
  if(button.hidden||player.mode!=='walk'||e.code!=='KeyE'||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||
     e.target.closest?.('input,select,textarea,[contenteditable]'))return
  e.stopImmediatePropagation()
  e.preventDefault()
  if(!e.repeat)read()
 },true)
 return {update,get open(){return dlg.open}}
}
