import * as T from 'three';
import {AMMO,RELOAD,RESPAWN,RANGE,wallRange} from './arena-rules.js';

// Camera-space sprites keep the same sight line in WebGL and the mobile renderer.
// Only upload textures when their displayed values actually change.
function instrument(scene,w,h,layer=90){
  const source=document.createElement('canvas');
  source.width=w*2;source.height=h*2;
  const c=source.getContext('2d');c.scale(2,2);
  const texture=new T.CanvasTexture(source);
  texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  const mat=new T.SpriteMaterial({map:texture,depthTest:false,depthWrite:false,fog:false,toneMapped:false});
  const sprite=new T.Sprite(mat);sprite.visible=false;sprite.renderOrder=layer;sprite.frustumCulled=false;
  scene.add(sprite);
  let last;
  function paint(key,draw){
    if(last!==key){
      last=key;c.clearRect(0,0,w,h);c.save();draw(c);c.restore();texture.needsUpdate=true;
    }
  }
  function screen(camera,x,y,scale=1){
    const k=.56/(camera.projectionMatrix.elements[5]*innerHeight);
    sprite.visible=true;sprite.position.set(x*k,y*k,-.28).applyQuaternion(camera.quaternion).add(camera.position);
    sprite.scale.set(w*k*scale,h*k*scale,1);
  }
  function dispose(){sprite.removeFromParent();texture.dispose();mat.dispose()}
  return {sprite,mat,paint,screen,dispose};
}
const ink='#0b161b',paper='#fff7db',gold='#edc571',jade='#84dcea',red='#f14731';
function text(c,str,x,y,px,col=paper,align='left',serif=false,limit=240){
  c.textBaseline='middle';c.textAlign=align;c.font='bold '+px+'px '+(serif?'Georgia,serif':'"Segoe UI",sans-serif');
  c.fillStyle=col;c.fillText(str,x,y,limit);
}
// A seeded bundle of bristles. Ragged ends and scattered pigment stay still
// when a changing stat causes the canvas to be painted again.
function sweep(c,x,y,w,h,color,tilt=-.02){
  if(w<=0)return;
  c.save();c.translate(x,y);c.rotate(tilt);c.fillStyle=color;
  let seed=17;
  const rnd=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  c.beginPath();c.moveTo(0,-.39*h);c.quadraticCurveTo(.52*w,-.51*h,.99*w,-.36*h);
  c.lineTo(.95*w,.27*h);c.quadraticCurveTo(w*.45,.48*h,0,h*.37);c.fill();
  for(let i=0;i<46;i++){
    const u=rnd()-.5,a=rnd()*.05,b=1-rnd()*(.04+.4*u*u);
    c.globalAlpha=.29+.69*rnd();c.beginPath();c.moveTo(a*w,h*u);
    c.quadraticCurveTo(.42*w,h*u*1.24,b*w,h*u*.84);
    c.lineTo(w*(b-.08),h*(u+.032));c.lineTo(0,h*(u+.073));c.fill();
  }
  for(let i=0;i<12;i++){
    c.beginPath();c.ellipse(w*(.87+rnd()*.13),h*(rnd()-.5),1.5*rnd(),.26+.6*rnd(),-.23,0,7);c.fill();
  }
  c.restore();
}
function circle(c,x,y,r,col,start=1,end=6.87){
  c.save();c.translate(x,y);c.strokeStyle=col;
  for(let k=0;k<14;k++){
    c.beginPath();c.lineWidth=k===0?r*.18:.4+(k%3)*.4;
    for(let i=0;i<=54;i++){
      const u=i/54,a=start+(end-start)*u-.019*k;
      const v=r*(1+.043*Math.sin(a*2+k*.17)+(k/13-.5)*(.31-.18*u)+.014*Math.sin(a*23+k));
      c.lineTo(v*Math.cos(a),v*Math.sin(a));
    }
    c.stroke();
  }
  c.restore();
}
function gauge(c,x,y,w,h,n,col){
  sweep(c,x,y,w,h,'#586061');
  if(n>0){
    const end=w*Math.min(1,n*.01);
    const paint=c.createLinearGradient(x,y,x+end,y);
    paint.addColorStop(0,col);paint.addColorStop(.88,col);paint.addColorStop(1,paper);
    sweep(c,x,y,end,h,paint);c.fillStyle=paper;c.fillRect(x+end-1,y-h*.48-end*.02,1,h*.78);
  }
}
export function instruments(scene){
  const tags=new Map(),vitals=instrument(scene,316,114),reticle=instrument(scene,56,56),
    board=instrument(scene,320,252),notice=instrument(scene,280,36);
  let hitUntil=0,hurtUntil=0;
  function flash(own){if(own)hurtUntil=performance.now()+185;else hitUntil=performance.now()+140}
  function clear(){
    for(const v of [vitals,reticle,board,notice])v.sprite.visible=false;
    for(const tag of tags.values())tag.dispose();tags.clear();
  }
  function draw(camera,time,id,fighters,peers,showBoard,prompt,guard){
    const self=fighters[id];
    if(!self){clear();return}
    const hp=Math.ceil(self.hp),mp=Math.floor(self.mp),st=Math.floor(self.st),width=innerWidth,height=innerHeight;
    const hurt=performance.now()<hurtUntil,hit=performance.now()<hitUntil;
    const respawn=Math.min(RESPAWN,Math.ceil(self.respawn-time)),protect=Math.ceil(self.protect-time);
    const scale=Math.min(height<480?.73:1,Math.max(.69,width/800)),compact=width<620;
    const bottom=(compact?96:height<420?90:94)+51*scale;
    const echo=hp>0?Math.max(0,Math.ceil((self.cloneUntil-time)*10)||0):0;
    vitals.screen(camera,-width/2+9+158*scale,-height/2+bottom,scale);
    const ammo=self.ammo??AMMO,wait=Math.max(0,Math.ceil((self.reloadUntil-time)*10)||0);
    vitals.paint([hp,mp,st,hurt,guard,echo,ammo,wait].join(),c=>{
      sweep(c,38,65,270,78,'#e9dbac');
      sweep(c,35,65,276,76,ink);
      c.beginPath();c.arc(53,64,41,0,7);c.fillStyle=ink;c.fill();
      circle(c,53,64,41,paper,1.8,7.5);circle(c,53,64,36,hurt?paper:guard?jade:red);
      circle(c,53,64,32,gold,2.8,5.1);
      text(c,hp,53,57,27,paper,'center',true);
      text(c,guard?'SHIELD':'HP',53,80,10,guard?jade:gold,'center');
      gauge(c,95,43,197,14,hp,hurt?paper:red);
      for(const [label,n,y,col] of [['MP',mp,63,jade],['STA',st,82,gold]]){
        text(c,label,98,y,11,col);gauge(c,126,y,123,8,n,col);text(c,n,277,y-2,13,paper,'right');
      }
      if(echo){
        sweep(c,89,17,130,23,ink);
        text(c,'F',103,17,12,gold);
        text(c,'× 2',118,17,12,paper);
        text(c,(echo/10).toFixed(1)+' s',191,16,13,paper,'right');
        sweep(c,99,26,98*echo/50,2,gold);
      }
      if(hp>0){
        sweep(c,200,17,114,24,ink);
        if(wait){
          text(c,'0 / '+AMMO,210,16,13,gold);
          text(c,(wait/10).toFixed(1)+' s',299,16,13,paper,'right');
          sweep(c,209,25,91*(1-wait/(10*RELOAD)),3,gold);
        }else for(let i=0;i<AMMO;i++){
          const x=209+i*92/AMMO;
          c.fillStyle=i<ammo?ammo<=2?'#ff8061':gold:'#5a6261';
          c.beginPath();c.moveTo(x+5,10);c.lineTo(x+8,16);c.lineTo(x+3,23);c.lineTo(x,17);c.fill();
        }
      }
    });
    reticle.sprite.visible=!prompt&&self.hp>0;
    if(reticle.sprite.visible){
      reticle.screen(camera,0,0);
      reticle.paint(hit+':'+guard,c=>{
        c.translate(28,28);
        if(hit)c.rotate(Math.PI/4);
        for(let i=0;i<4;i++){
          c.rotate(Math.PI/2);const w=hit?15:7;
          sweep(c,5,0,w+1,4.5,ink,0);
          sweep(c,5,0,w,2.2,hit?red:guard?jade:paper,0);
        }
        c.beginPath();c.arc(0,0,1.5,0,7);c.fillStyle=paper;c.fill();
      });
    }
    const note=respawn>0?'Respawn in '+respawn+' s':protect>0?'Protected · '+protect+' s':'';
    notice.sprite.visible=!!note&&!prompt;
    if(notice.sprite.visible){notice.screen(camera,0,height*.19,scale);notice.paint(note,c=>{
      sweep(c,44,19,197,32,ink);text(c,note,140,17,14,gold,'center');
    })}
    for(const [key,v] of tags)if(!fighters[key]||!peers.has(key)){v.dispose();tags.delete(key)}
    for(const [key,f] of Object.entries(fighters)){
      if(key===id)continue;
      const peer=peers.get(key);if(!peer)continue;
      let tag=tags.get(key);
      if(!tag){tag=instrument(scene,180,48,20);tag.sprite.center.set(.5,0);tags.set(key,tag)}
      const root=peer.root,p=root.position;
      const ray=[p.x-camera.position.x,p.y+1.36-camera.position.y,p.z-camera.position.z];
      const d=Math.hypot(...ray);
      tag.sprite.visible=root.visible&&f.hp>0&&d<RANGE.bolt+9&&wallRange(camera.position.toArray(),ray.map(v=>v/d),d)>=d-.02;
      if(!tag.sprite.visible)continue;
      const name=peer.pose.nickname||key.slice(0,6),health=Math.ceil(f.hp),protectedNow=f.protect>time;
      tag.sprite.position.copy(p);tag.sprite.position.y+=2.12;
      const k=2*d/height/camera.projectionMatrix.elements[5]*T.MathUtils.clamp(1-d*.009,.62,1);
      tag.sprite.scale.set(180*k,48*k,1);
      tag.paint([name,health,f.shield,protectedNow].join(),c=>{
        sweep(c,5,25,171,37,ink);
        text(c,name,19,17,14,paper,'left',false,95);
        text(c,health,154,17,15,paper,'right',true);
        gauge(c,18,33,144,8,health,protectedNow?gold:red);
        if(f.shield)sweep(c,17,39,146,3,jade);
      });
    }
    board.sprite.visible=showBoard&&!prompt;
    if(board.sprite.visible){
      const rows=Object.entries(fighters).sort((a,b)=>b[1].kills-a[1].kills||a[1].deaths-b[1].deaths)
        .slice(0,8).map(([k,f])=>[k===id?'You':peers.get(k)?.pose.nickname||'Guest',f.kills,f.deaths,f.streak]);
      board.screen(camera,0,0,Math.min(1,(width-20)/320,(height-40)/252));
      board.paint(JSON.stringify(rows),c=>{
        const h=50+rows.length*25;
        c.fillStyle=ink;c.fillRect(3,5,304,h-11);
        sweep(c,2,23,318,43,ink);sweep(c,5,h-8,310,9,gold);
        for(const [i,title] of ['STADIUM','K','D','STREAK'].entries())text(c,title,[16,178,225,280][i],20,12,gold,i?'center':'left');
        rows.forEach((row,i)=>row.forEach((n,j)=>text(c,n,[16,178,225,280][j],50+i*25,13,paper,j?'center':'left',false,137)));
      });
    }
  }
  return {draw,flash,clear};
}
