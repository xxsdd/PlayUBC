"""Stage 2: cache/*.npz -> campus-people.bin, campus-people.jpg (colour), campus-people-alpha.png"""
import json,os,struct,sys,numpy as np,cv2
from islands import islands
A=os.environ["MPFB_ASSETS"].rstrip("/")+"/"; N=2048
LOOKS=["ma","fa","mb","fb","mc","fc"]
SKIN={"ma":"young_asian_male/young_lightskinned_male_diffuse3","fa":"young_asian_female/young_lightskinned_female_diffuse3","mb":"young_african_male/young_darkskinned_male_diffuse","fb":"young_african_female/young_darkskinned_female_diffuse","mc":"young_caucasian_male/young_lightskinned_male_diffuse","fc":"young_caucasian_female/young_lightskinned_female_diffuse"}
EYE={"ma":"brown","fa":"brown","mb":"brown","fb":"brown","mc":"grey","fc":"bluegreen"}
SUIT={"male_casualsuit05":(0,0,1024,1024),"male_casualsuit02":(1024,0,512,1024)}
HAIR={"long01":(1536,0,512,512),"short02":(1536,512,512,256),"short04":(1536,768,512,256),"braid01":(1024,1536,384,512),"ponytail01":(1408,1536,384,512)}
CELL={l:((i%4)*512,1024+i//4*512,512,512) for i,l in enumerate(LOOKS)}
SHOES=(1792,1536,256,256); BROW={"m":(1792,1792,128,64),"f":(1792,1856,128,64)}; EYES={"brown":(1920,1792,64,64),"grey":(1984,1792,64,64),"bluegreen":(1920,1856,64,64)}; WHITE=(1984,1856,64,64)
img=np.full((N,N,3),128,np.float32); alpha=np.full((N,N),255,np.uint8)
rd=lambda p:cv2.imread(A+p,cv2.IMREAD_UNCHANGED)
def put(r,a): x,y,w,h=r; img[y:y+h,x:x+w]=cv2.resize(a.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA)
def gray(c,mask,mean): # keep the shading, drop the colour: vertex colours tint it
    g=cv2.cvtColor(c.astype(np.float32),cv2.COLOR_BGR2GRAY); g*=mean/max(1,g[mask].mean()); return np.repeat(np.clip(g,0,250)[...,None],3,2)
def bleed(c,m): # spread edge colours into the empty area
    c=c.astype(np.float32).copy(); w=m.astype(np.float32); out=c*w[...,None]
    for k in (9,33,129):
        b=cv2.GaussianBlur(c*w[...,None],(k,k),0); s=cv2.GaussianBlur(w,(k,k),0); hit=(~m)&(s>.004)&(out.sum(2)==0); out[hit]=b[hit]/s[hit][:,None]
    out[(out.sum(2)==0)&~m]=c[m].mean(0) if m.any() else 128; return out
D={l:np.load(f"cache/{l}.npz") for l in LOOKS}
def raster(uv,ix,vals,h,w):
    m=np.zeros((h,w),np.uint8)
    for t,v in zip(ix.reshape(-1,3),vals): cv2.fillConvexPoly(m,np.round(np.stack([uv[t,0]*w,(1-uv[t,1])*h],1)).astype(np.int32),int(v))
    return m
TOP,JEANS,INNER=1,2,3; kind={}
for l,d in D.items(): # which cloth is each island: the mean colour tells
    s=str(d["suit"]); t=rd(f"clothes/{s}/{s}_diffuse.png")[...,:3]; H,W=t.shape[:2]
    for lod in("hi","lo"):
        uv,ix=d[f"{lod}_suit_uv"],d[f"{lod}_suit_idx"]; r=islands(uv,ix); k=np.full(len(uv),TOP)
        for i in np.unique(r):
            tri=ix.reshape(-1,3); tri=tri[r[tri[:,0]]==i]
            if not len(tri): continue
            m=raster(uv,tri.ravel(),np.ones(len(tri)),H//4,W//4)>0; c=t[::4,::4][:m.shape[0],:m.shape[1]][m].mean(0) if m.any() else np.zeros(3); b,g,rr=c
            y=d[f"{lod}_suit_pos"][r==i][:,1]
            if s.endswith("02"): k[r==i]=JEANS if y.mean()<.75 else TOP
            else: k[r==i]=JEANS if y.min()<.3 or b>rr*1.25 else INNER if rr>b*1.12 and rr>g*1.25 else TOP
        kind[l,lod]=k; print(l,lod,np.bincount(k))
for s,rect in SUIT.items():
    t=rd(f"clothes/{s}/{s}_diffuse.png")[...,:3].astype(np.float32); H,W=t.shape[:2]; l=next(l for l in LOOKS if str(D[l]["suit"])==s)
    uv,ix=D[l]["hi_suit_uv"],D[l]["hi_suit_idx"]; m=raster(uv,ix,kind[l,"hi"][ix.reshape(-1,3)[:,0]],H,W)
    if s.endswith("02"): # printed marks and orange piping go
        b,g,r=[t[...,i] for i in range(3)]; mark=((r>b*.92)|((np.abs(r-b)<45)&(r>95)))&(m==TOP); mark=cv2.dilate(mark.astype(np.uint8),np.ones((9,9)))
        q=cv2.resize(t,(W//2,H//2),interpolation=cv2.INTER_AREA).astype(np.uint8); t=np.where(mark[...,None]>0,cv2.resize(cv2.inpaint(q,cv2.resize(mark,(W//2,H//2),interpolation=cv2.INTER_NEAREST),7,cv2.INPAINT_TELEA),(W,H)),t).astype(np.float32)
        lo=cv2.GaussianBlur(t,(0,0),40); t=np.where(cv2.dilate(mark,np.ones((5,5)))[...,None]>0,lo+np.random.default_rng(1).normal(0,3,(H,W,1)),t)
    ao=rd(f"clothes/{s}/{s}_ao.png"); ao=cv2.resize(ao if ao.ndim==2 else ao[...,:3].mean(2).astype(np.float32),(W,H)).astype(np.float32)/255
    t=t.astype(np.float32); out=t.copy()
    j=m==JEANS; lo=cv2.GaussianBlur(np.where(j[...,None],t,t[j].mean(0)).astype(np.float32),(0,0),60); t=np.where(j[...,None],t-.65*(lo-t[j].mean(0)),t).astype(np.float32)
    for k,mean in((TOP,172),(JEANS,165)):
        if (m==k).any(): g=gray(t,m==k,mean); out=np.where((m==k)[...,None],g if k==TOP else .72*g+.28*t*165/max(1,cv2.cvtColor(t,cv2.COLOR_BGR2GRAY)[m==k].mean()),out)
    if (m==INNER).any(): out=np.where((m==INNER)[...,None],gray(t,m==INNER,150),out)
    out*=(.55+.45*ao)[...,None]; put(rect,bleed(out,m>0))
for h,rect in HAIR.items():
    t=rd(f"hair/{h}/{h}_diffuse.png"); a=t[...,3]; c=bleed(gray(t[...,:3],a>120,150),a>60)
    lo=cv2.GaussianBlur(c,(0,0),70); c=np.clip(c/np.maximum(lo,20)*150,60,245); put(rect,c); x,y,w,hh=rect; alpha[y:y+hh,x:x+w]=np.clip(cv2.resize(a,(w,hh),interpolation=cv2.INTER_AREA).astype(np.float32)*1.25,0,255)
t=rd("clothes/shoes05/shoes05_diffuse.png")[...,:3]; put(SHOES,gray(t,cv2.cvtColor(t,cv2.COLOR_BGR2GRAY)>12,165))
for s,n in(("m","eyebrow012"),("f","eyebrow010")):
    t=rd(f"eyebrows/{n}/{n}.png"); put(BROW[s],np.full(t.shape[:2]+(3,),110.)); x,y,w,h=BROW[s]; alpha[y:y+h,x:x+w]=np.clip(cv2.resize(t[...,3],(w,h),interpolation=cv2.INTER_AREA)*1.3,0,255)
for e,rect in EYES.items(): put(rect,rd(f"eyes/materials/{e}_eye.png")[...,:3])
put(WHITE,np.full((8,8,3),255.))
# skin: the face gets most of the cell, hands, ears and neck the rest. source and target in image coordinates (y down)
HX=([.630,.795,.965,1.0],[0,.10,.955,1.0]); HY=([.150,.350,.680,.865],[0,.09,.91,1.0]); HEAD=(0,0,352,512)
REST=[((.225,.025,.535,.195),(352,0,160,120)),((.355,.80,.555,.992),(352,120,160,128)),((.565,.80,.765,.992),(352,248,160,128)),((.005,.36,.080,.46),(352,376,80,64)),((.080,.36,.160,.46),(432,376,80,64)),((.75,.86,.93,.992),(352,440,160,72))]
gx,gy=np.meshgrid((np.arange(352)+.5)/352,(np.arange(512)+.5)/512); sx=np.interp(gx,HX[1],HX[0]); sy=np.interp(gy,HY[1],HY[0])
for l in LOOKS:
    t=rd("skins/"+SKIN[l]+".png")[...,:3].astype(np.float32); H,W=t.shape[:2]; x0,y0,_,_=CELL[l]
    img[y0:y0+512,x0:x0+352]=cv2.remap(cv2.GaussianBlur(t,(0,0),.7),(sx*W).astype(np.float32),(sy*H).astype(np.float32),cv2.INTER_LINEAR)
    for (a,b,c,e),(x,y,w,h) in REST: put((x0+x,y0+y,w,h),t[int(b*H):int(e*H),int(a*W):int(c*W)])
# The source pictures carry small captions in corners no triangle uses: paint them over.
BLANK=[(CELL[l][0]+333,CELL[l][1]+479,19,33) for l in LOOKS]+[(1024,1536,92,28)]
for x,y,w,h in BLANK: img[y:y+h,x:x+w]=np.median(img[y:y+h,x:x+3].reshape(-1,3) if x!=1024 else img[y+h:y+h+4,x:x+w].reshape(-1,3),0)
used=np.zeros((N,N),np.uint8) # filled below, to prove those corners are unused
def skinuv(uv,ix,l):
    r=islands(uv,ix); q=np.stack([uv[:,0],1-uv[:,1]],1); o=np.zeros_like(q); x0,y0,_,_=CELL[l]
    for i in np.unique(r):
        m=r==i; c=(q[m].min(0)+q[m].max(0))/2
        if c[0]>.62 and c[1]<.80 and q[m][:,1].min()<.80 and np.ptp(q[m][:,1])>.0 and c[1]>.1 and c[0]>.6 and not c[1]>.84: o[m]=np.stack([np.interp(q[m][:,0],*HX)*352,np.interp(q[m][:,1],*HY)*512],1)
        else:
            (a,b,cc,e),(x,y,w,h)=next((R for R in REST if R[0][0]<=c[0]<=R[0][2] and R[0][1]<=c[1]<=R[0][3]),REST[0])
            o[m]=np.stack([x+np.clip((q[m][:,0]-a)/(cc-a),.01,.99)*w,y+np.clip((q[m][:,1]-b)/(e-b),.01,.99)*h],1)
    return (o+[x0,y0])/N
def cell(uv,rect): x,y,w,h=rect; q=np.stack([uv[:,0]%1.0001,(1-uv[:,1])%1.0001],1); return np.stack([x+.5+q[:,0]*(w-1),y+.5+q[:,1]*(h-1)],1)/N
def octa(n): n=n/np.maximum(np.abs(n).sum(1,keepdims=True),1e-9); xy=n[:,:2].copy(); f=n[:,2]<0; s=np.where(xy>=0,1,-1); xy[f]=((1-np.abs(xy[:,::-1]))*s)[f]; return np.round(xy*127).astype(np.int8)
blob=b""; meta={"scale":16000,"stride":20,"bones":[str(b) for b in D["ma"]["bones"]],"looks":{}}
for l,d in D.items():
    e={"joints":{str(n):[round(float(x),4) for x in v] for n,v in zip(d["jnames"],d["joints"])}}
    for lod in("hi","lo"):
        V,I,base=[],[],0
        for p in("skin","suit","shoes","hair","eyes","brows"):
            P,Nn,uv,Wt,ix=[d[f"{lod}_{p}_{k}"] for k in("pos","nor","uv","w","idx")]; n=len(P)
            U={"skin":lambda:skinuv(uv,ix,l),"suit":lambda:cell(uv,SUIT[str(d["suit"])]),"shoes":lambda:cell(uv,SHOES),"hair":lambda:cell(uv,HAIR[str(d["hair"])]),"eyes":lambda:cell(uv,EYES[EYE[l]]),"brows":lambda:cell(uv,BROW[l[0]])}[p]()
            K=kind[l,lod] if p=="suit" else np.full(n,{"skin":0,"shoes":4,"hair":5,"eyes":6,"brows":7}[p])
            o=np.argsort(-Wt,1)[:,:3]; w=np.take_along_axis(Wt,o,1); w/=w.sum(1,keepdims=True); w=np.round(w*255).astype(int); w[:,0]+=255-w.sum(1)
            a=np.zeros(n,np.dtype([("p","<i2",3),("n","i1",2),("u","<u2",2),("b","u1",3),("w","u1",3),("k","u1"),("z","u1")]))
            a["p"]=np.round(P*16000); a["n"]=octa(Nn); a["u"]=np.round(np.clip(U,0,1)*65535); a["b"]=o; a["w"]=w; a["k"]=K
            for t in ix.reshape(-1,3): cv2.fillConvexPoly(used,np.round(U[t]*N).astype(np.int32),1)
            V.append(a.tobytes()); I.append(ix+base); base+=n
        v=b"".join(V); ii=np.concatenate(I).astype("<u2").tobytes(); ii+=b"\0"*(-len(ii)%4)
        e[lod]=[len(blob),base,len(blob)+len(v),sum(len(q) for q in I)]; blob+=v+ii
    meta["looks"][l]=e
for x,y,w,h in BLANK: assert not used[y:y+h,x:x+w].any(),("a triangle uses",x,y,np.argwhere(used[y:y+h,x:x+w]).min(0),int(used[y:y+h,x:x+w].sum()))
j=json.dumps(meta,separators=(",",":")).encode(); j+=b" "*(-len(j)%4)
out=sys.argv[1]; open(out+"/campus-people.bin","wb").write(struct.pack("<I",len(j))+j+blob)
cv2.imwrite(out+"/campus-people.jpg",np.clip(img,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,88]); cv2.imwrite(out+"/campus-people-alpha.png",cv2.resize(alpha,(1024,1024),interpolation=cv2.INTER_AREA))
for f in("campus-people.bin","campus-people.jpg","campus-people-alpha.png"): print(f,os.path.getsize(out+"/"+f)//1024,"KB")
