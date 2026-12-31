import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Reference views 1 & 2 share one mast. Local +Z faces the opposite verge.
// Bake painted details into the vertex colours so eco mode needs no sign maps.
export function lampModel(type,h,metal,emitter){
  const shell=[],glass=[],sources=[];
  const dark=0x353e42,grey=type===10?0x747f84:0x515e62,silver=0xadb6b8;
  function put(geo,x,y,z,color){
    geo.translate(x,y,z);
    if(color===null){glass.push(geo);return;}
    const col=new T.Color(color),a=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<a.length;i+=3)col.toArray(a,i);
    geo.setAttribute('color',new T.BufferAttribute(a,3));shell.push(geo);
  }
  function cyl(y,top,bottom,length,color=grey,z=0,sides=12){
    put(new T.CylinderGeometry(top,bottom,length,sides),0,y,z,color);
  }
  function box(y,z,w,b,d,color=dark,x=0){
    put(new T.BoxGeometry(w,b,d),x,y,z,color);
  }
  function rod(a,b,r,color=grey){
    const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());
    const geo=new T.CylinderGeometry(r,r,d.length(),8).applyQuaternion(q);
    put(geo,...v.addScaledVector(d,.5).toArray(),color);
  }
  function lens(y,z,r){
    cyl(y+.107,r*.59,r,.139,dark,z,20);
    cyl(y+.044,r,r*.96,.054,grey,z,20);
    cyl(y+.184,r*.33,r*.42,.052,grey,z);
    cyl(y,r*.81,r*.73,.044,null,z,20);
  }
  function source(y,z,aim,energy){sources.push({y,z,aim,energy});}
  function banner(y,sign){
    const w=type===10?.78:.87,b=type===10?1.31:1.48,z=sign*(w/2+.11);
    for(const dy of [-b/2,b/2])rod([0,y+dy,0],[0,y+dy,sign*(w+.18)],.022);
    const navy=type===3?0x485162:0x073461,white=0xf6fafb;
    box(y,z,.016,b,w,navy);
    if(type!==3){
      box(y-b*.33,z,.022,b*.34,w,type===10?0xbdaa75:0x429ec4);
      for(let i=0;i<9;i++){
        const height=.13+.19*Math.abs(Math.sin(i*.8));
        box(y-b*.16+height/2,z+w*(i-4)/9,.024,height,w/9,0x286089);
      }
      for(let i=0;i<3;i++)box(y-b*.32-i*.052,z+.055*(i-1),.029,.017,.58-.09*i,0x90d1dc);
    }
    // Two outward faces. Draw the UBC lettering as strokes, legible in both directions.
    for(const side of [-1,1]){
      const mid=y+(type===3?.07:.31);
      const stroke=(u,v,width,height)=>box(mid+v,z-side*u,.008,height,width,white,side*.018);
      for(const u of [-.232,-.112,-.06])stroke(u,0,.025,.164);
      stroke(-.172,-.074,.144,.025);
      for(const v of [-.074,0,.074])stroke(-.006,v,.124,.023);
      for(const v of [-.038,.038])stroke(.055,v,.025,.052);
      stroke(.11,0,.025,.15);
      for(const v of [-.074,.074])stroke(.17,v,.143,.024);
      stroke(0,.148,.59,.012);
      stroke(0,-.15,.59,.012);
    }
  }
  function base(){
    cyl(.046,.19,.225,.11,dark);cyl(.126,.145,.185,.09);cyl(.50,.113,.135,.70);
    for(const y of [.19,.23,.83,.87])cyl(y,.144,.147,.033,dark);
    cyl(.935,.074,.122,.115);cyl(1.004,.091,.091,.032,dark);
  }
  if(type===1||type===3){
    const height=type===1?8.75:h+.67;
    cyl(height/2,.077,.124,height);cyl(.085,.155,.185,.195,dark);cyl(height,.087,.088,.046,dark);
    const reach=type===1?1.68:1.28;
    rod([0,h-.04,0],[0,h+.115,reach],.048);
    lens(h,reach,.345);source(h,reach,1.55,type===1?95:138);
    if(type===1){
      for(let i=0;i<3;i++){
        const y=height-.34-i*.365,s=i===1?-1:1;
        cyl(y,.093,.093,.068,dark);
        rod([0,y,0],[s*.19,y,0],.033,dark);
        put(new T.CylinderGeometry(.108,.087,.235,10).rotateX(.97).rotateZ(s*.39),s*.195,y-.03,0,dark);
        put(new T.CylinderGeometry(.075,.075,.014,10).rotateX(.97).rotateZ(s*.39),s*.222,y-.096,-.102,null);
      }
      banner(3.52,1);
    }else{
      rod([0,5.12,0],[0,5.25,-1.98],.043);
      lens(5.14,-1.98,.32);source(5.14,-1.98,-.86,64);banner(3.35,-1);
    }
  }else if(type===4){
    cyl(.07,.154,.166,.16,dark);cyl((h-.18)/2,.052,.069,h-.18,dark);
    cyl(h-.165,.112,.132,.159,dark);
    for(const s of [-1,1])rod([0,h-.15,s*.101],[0,h+.23,s*.101],.014,dark);
    cyl(h,.095,.087,.159,null);cyl(h+.25,.159,.423,.105,silver,0,24);
    cyl(h+.196,.428,.425,.022,dark,0,24);cyl(h+.334,.136,.15,.09,grey);
    source(h,0,.38,37);
  }else if(type===5){
    base();cyl((h+.64)/2,.046,.069,h-1.08,grey);
    rod([0,h-.22,0],[0,h+.095,.161],.047);lens(h,.18,.275);
    source(h,.18,.82,39);
  }else if(type===6||type===10){
    base();cyl((h+.76)/2,.05,.072,h-1.04,grey);
    cyl(h-.293,.115,.065,.123,dark);
    put(new T.SphereGeometry(.244,18,12),0,h,0,null);
    for(const dy of [.01,.042])cyl(h+dy,.248,.248,.019,dark,0,20);
    for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3;
      const p=(r,y)=>[Math.sin(a)*r,h+y,Math.cos(a)*r];
      rod(p(.089,-.274),p(.209,-.164),.017,dark);
      rod(p(.209,-.164),p(.25,.038),.017,dark);
    }
    source(h,0,.6,42);
    if(type===10){
      banner(3.12,1);box(1.92,.02,.024,.34,.32,0xf0eee6,.094);
      put(new T.TorusGeometry(.113,.014,6,22).rotateY(Math.PI/2),.111,1.92,.02,0xb72a28);
      rod([.115,2.01,.095],[.115,1.83,-.055],.014,0xb72a28);
    }
  }else if(type===7){
    const top=h-2.65;
    cyl(top/2,.076,.139,top,silver);cyl(.079,.179,.193,.18,grey);
    const bend=new T.CubicBezierCurve3(new T.Vector3(0,top,0),new T.Vector3(0,h-.78,0),
      new T.Vector3(0,h+.13,1.18),new T.Vector3(0,h+.13,3.03));
    put(new T.TubeGeometry(bend,15,.068,8,false),0,0,0,silver);
    put(new T.SphereGeometry(1,14,8).scale(.238,.14,.476),0,h+.123,3.29,silver);
    put(new T.SphereGeometry(1,12,6).scale(.195,.061,.351),0,h,3.33,null);
    source(h,3.33,2.12,178);
  }else if(type===8){
    cyl(h/2,.055,.096,h,grey);cyl(.065,.127,.165,.15,grey);
    rod([0,h-.21,0],[0,h+.116,.263],.054);
    put(new T.SphereGeometry(1,18,8).scale(.31,.093,.399).rotateX(-.31),0,h+.105,.314,dark);
    put(new T.CylinderGeometry(.155,.15,.031,16).rotateX(-.31),0,h+.022,.346,null);
    box(1.96,0,.032,.51,.337,0xeee6d8,.096);
    box(1.986,0,.039,.397,.305,0xeab138,.096);
    box(2.138,0,.043,.151,.305,0x1b3449,.096);
    source(h,.35,1.12,61);
  }else{
    const reach=type===9?.54:h>5?1.7:.63;
    if(type===9)box(h/2+.09,0,.117,h+.2,.117,0x443c39);
    else cyl(h/2,.075,.125,h,grey,0,8);
    cyl(.094,.153,.175,.22,dark);cyl(.27,.113,.128,.24);
    box(h+.11,reach/2,.09,.098,reach);
    box(h+.104,reach,.455,.157,.72);box(h,reach,.395,.059,.594,null);
    source(h,reach,h>5?1.85:.94,h>5?113:h>4?49:37);
  }
  return {parts:[[mergeGeometries(shell),metal],[mergeGeometries(glass),emitter]],sources};
}
