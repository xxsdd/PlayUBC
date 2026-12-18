import * as T from 'three';

// Window locations are fixed by the repeated photograph on the parent wall.
// Keep the projections attached to those cells. All distances below are metres.
const paint={
  basalt:0x625f59, ash:0xb2a794, clay:0x99654b, zinc:0x626965,
  cedar:0xae8559, bronze:0x654833, chalk:0xc8c1ae, iron:0x353b39, alloy:0x879390
};
export function reliefCourse(side,len,baseY,along,plane,emit){
  const {bays,floors,floor,style,shift,width,height,bottom,front}=side;
  const pitch=len/bays, half=len/2, top=floor*floors;
  const wood=style===4, masonry=style===1||style===3, glass=style===2;
  const edge=wood?paint.bronze:style===1?paint.clay:style===3?paint.ash:paint.zinc;
  const cap=wood?paint.zinc:masonry?paint.chalk:paint.alloy;
  const depth=wood?.36:glass?.29:.24;
  const distance=u=>plane*plane+(along-u)**2;
  if(distance(Math.max(-half,Math.min(half,along)))>85**2)return;
  // Layered coping and fascia. The cap sits over the 24 cm existing parapet.
  if(baseY+top<80){
    emit(0,top+.231,.042,len+.14,.045,.54,cap);
    if(!glass){
      emit(0,top-.097,.061,len+.036,.162,depth,edge);
      emit(0,top-.172,.094,len+.042,.037,depth+.065,paint.iron);
    }
  }
  // Break the base flashing at the actual entrance. On downhill grades the
  // concrete retaining wall continues to the ground underneath this band.
  const plinth=(x,w)=>{
    emit(x,.007,.037,w,.156,.127,edge);
    emit(x,.098,.055,w,.042,.167,cap);
  };
  if(front){
    for(const sign of [-1,1])plinth(sign*(half+1.39)*.5,half-1.39);
  }else plinth(0,len-.018);
  const gap=(pitch-width)*.5;
  // A vertical service chase on the solid return of wider walls. Collars
  // turn back into the wall rather than floating alongside a window.
  if((wood||masonry||style===5)&&gap>.27&&len>8.5){
    const x=half-Math.min(.29,gap*.55);
    if(distance(x)<55**2){
      emit(x,top*.5,.124,.095,top-.058,.12,paint.zinc);
      for(let f=0;f<floors;f++){
        emit(x,f*floor+.36,.098,.133,.092,.20,paint.iron);
        emit(x,(f+1)*floor-.31,.103,.122,.059,.20,paint.alloy);
      }
      emit(x,top-.21,.106,.18,.27,.228,paint.iron);
    }
  }
  const count=Math.min(10,floors);
  for(let f=0;f<count;f++){
    const y=floor*f;
    if(y+baseY>72)break;
    if(f>0&&(!front||y>2.45)&&(wood||style===5||style===3)){
      emit(0,y-.037,.048,len-.022,.132,.138,edge);
      emit(0,y+.052,.067,len-.008,.046,.202,cap);
    }
    for(let j=0;j<bays;j++){
      const u=(j+shift)*pitch-half;
      const d2=distance(u)+(y+bottom+baseY)**2;
      if(d2>70**2||(!f&&front&&Math.abs(u)<1.39+width*.5))continue;
      const sill=y+bottom, head=sill+height;
      const left=width*.5;
      const clearance=(f+1)*floor-head-(f===floors-1?.192:.106);
      if(wood&&clearance>.218){
        // A thin metal roof over a cedar header. Offset the two braces
        // above the jambs so the projected shadows vary with the sun.
        emit(u,head+.092,.093,width+.24,.169,.209,paint.cedar);
        emit(u,head+.192,.195,width+.37,.047,.425,paint.zinc);
        if(d2<46**2)for(const s of [-1,1]){
          emit(u+s*(left-.061),head+.113,.228,.062,.115,.292,paint.bronze);
        }
      }else if(masonry&&clearance>.256){
        // Brick lintels with a projecting stone drip, deeper at classroom
        // openings. The dark lower bed is separate from the inner trim.
        emit(u,head+.142,.07,width+.304,.189,.179,style===3?paint.chalk:paint.clay);
        emit(u,head+.234,.102,width+.365,.042,.241,cap);
        if(d2<50**2){
          emit(u,head+.056,.089,width+.241,.037,.195,paint.iron);
          for(const s of [-1,1]){
            emit(u+s*(left+.091),sill+height*.5,.036,.067,height+.079,.098,edge);
          }
        }
      }else if(glass){
        // Cover the narrow spandrel, never a vision panel.
        emit(u,y+Math.min(bottom-.039,.178),.131,pitch-.014,.064,.272,paint.alloy);
      }else if(clearance>.15){
        emit(u,head+.09,.093,width+.225,.109,.224,paint.zinc);
      }
      if(!glass&&d2<43**2){
        emit(u,sill-.093,.175,width+.143,.043,.082,paint.iron);
        emit(u,sill-.03,.131,width+.229,.037,.234,cap);
      }
    }
  }
}

// One reusable draw call, independent of the total number of campus facades.
// Paint is linear per instance. Local underside tint simulates dome occlusion
// while side faces and coping receive the normal directional shadow pass.
export function reliefBatch(scene){
  const box=new T.BoxGeometry(),normals=box.getAttribute('normal');
  const tints=[];
  for(let i=0;i<normals.count;i++){
    const a=normals.getY(i)<-.5?.57:Math.abs(normals.getX(i))>.5?.87:1;
    tints.push(a,a,a);
  }
  box.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.63,metalness:.115});
  const mesh=new T.InstancedMesh(box,mat,4096);
  mesh.name='Campus / lintels, caps and flashing';
  mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=true;
  mesh.count=0;
  const tint=new T.Color(),dummy=new T.Object3D();
  mesh.setColorAt(0,tint);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.instanceColor.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  return {
    show(value){mesh.visible=value;},
    begin(){mesh.count=0;},
    fill(x,y,z,angle,len,side,eye,plane){
      if(mesh.count>=mesh.instanceMatrix.count)return;
      const {fx,fz,nx,nz}=side;
      const along=fx*(eye.x-x)+fz*(eye.z-z);
      dummy.rotation.y=angle;
      reliefCourse(side,len,y-(Number.isFinite(eye.y)?eye.y:y),along,plane,(u,v,o,w,h,d,color)=>{
        if(mesh.count>=mesh.instanceMatrix.count)return;
        dummy.position.set(x+fx*u+nx*o,y+v,z+fz*u+nz*o);
        dummy.scale.set(w,h,d);dummy.updateMatrix();
        mesh.setMatrixAt(mesh.count,dummy.matrix);
        mesh.setColorAt(mesh.count++,tint.setHex(color));
      });
    },
    end(){
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
        attr.clearUpdateRanges();
        if(mesh.count){attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true;}
      }
    }
  };
}
