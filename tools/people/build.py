"""Stage 1: MPFB body + CC0 clothes, hair and shoes -> <cache>/<look>.npz
blender --background --addons bl_ext.user_default.mpfb --python build.py -- <cache> <look>"""
import os, sys, bpy, numpy as np
from mathutils import Matrix
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
ASSETS=os.environ["MPFB_ASSETS"]
M=dict(gender=1.0,age=.45,muscle=.50,weight=.42,height=.62,proportions=.62)
F=dict(gender=0.0,age=.43,muscle=.44,weight=.42,height=.55,proportions=.62,cupsize=.40,firmness=.6)
LOOKS={ # look: macro, race (asian, caucasian, african), suit, hair, height
 "ma":(M,(1,0,0),"male_casualsuit05","short02",1.76),
 "fa":(F,(1,0,0),"male_casualsuit02","long01",1.65),
 "mb":(M,(0,.12,.88),"male_casualsuit02","short04",1.79),
 "fb":(F,(0,.15,.85),"male_casualsuit05","braid01",1.66),
 "mc":(M,(0,1,0),"male_casualsuit05","short02",1.80),
 "fc":(F,(0,1,0),"male_casualsuit05","ponytail01",1.68),
}
cache,look=sys.argv[sys.argv.index("--")+1:][:2]
macro_,race,suit,hair,height=LOOKS[look]
for ob in list(bpy.data.objects): bpy.data.objects.remove(ob,do_unlink=True)
def asset(kind,name,body,label):
    folder=os.path.join(ASSETS,kind,name); f=[x for x in os.listdir(folder) if x.endswith(".mhclo")][0]
    before=set(bpy.data.objects); HumanService.add_mhclo_asset(os.path.join(folder,f),body,asset_type=label,subdiv_levels=0)
    return [o for o in bpy.data.objects if o not in before][0]
def weights(ob,names):
    idx={ob.vertex_groups[n].index for n in names if n in ob.vertex_groups}
    return np.array([sum(g.weight for g in v.groups if g.group in idx) for v in ob.data.vertices])
def kill(ob,mask):
    import bmesh
    bm=bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm,geom=[bm.verts[i] for i in np.nonzero(mask)[0]],context="VERTS"); bm.to_mesh(ob.data); bm.free()
macro=TargetService.get_default_macro_info_dict(); macro.update(macro_)
macro["race"]=dict(zip(("asian","caucasian","african"),map(float,race)))
body=HumanService.create_human(macro_detail_dict=macro)
rig=HumanService.add_builtin_rig(body,"game_engine")
shoes="shoes05"
parts=dict(suit=asset("clothes",suit,body,"Clothes"),shoes=asset("clothes",shoes,body,"Clothes"),hair=asset("hair",hair,body,"Hair"),
  eyes=asset("eyes","low-poly",body,"Eyes"),brows=asset("eyebrows","eyebrow012" if look[0]=="m" else "eyebrow010",body,"Eyebrows"))
TargetService.bake_targets(body); parts["skin"]=body
hid=(weights(body,["body"])<=.5)|(weights(body,["Delete."+suit])>.5)|(weights(body,["Delete."+shoes])>.5)
top=np.array([v.co.z for v in body.data.vertices]); wrist=rig.data.bones["hand_l"].head_local.z
arm=weights(body,[f"{b}_{s}" for b in ("lowerarm","upperarm","thigh","calf") for s in "lr"])
kill(body,hid|(arm>.9))
for o in parts.values():
    for m in list(o.modifiers):
        if m.type!="ARMATURE": o.modifiers.remove(m)
import math
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode="POSE")
from mathutils import Quaternion,Vector
for sd in "lr":
    hb=rig.data.bones; across=(hb["pinky_01_"+sd].head_local-hb["index_01_"+sd].head_local).normalized()
    along=(hb["middle_01_"+sd].head_local-hb["hand_"+sd].head_local).normalized(); palm=along.cross(across)
    if palm.x*(1 if sd=="l" else -1)<0: across=-across   # the palm looks at the thigh: curl towards it
    for f,deg in (("index",20),("middle",25),("ring",29),("pinky",32),("thumb",9)):
        for i,k in ((1,1),(2,1.25),(3,.8)):
            n=f"{f}_0{i}_{sd}"
            if n not in rig.pose.bones: continue
            pb=rig.pose.bones[n]; ax=pb.bone.matrix_local.to_3x3().inverted()@across
            pb.rotation_mode="QUATERNION"; pb.rotation_quaternion=Quaternion(ax,math.radians(deg*k))
bpy.ops.object.mode_set(mode="OBJECT"); bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get(); ev=body.evaluated_get(dg).to_mesh(); pts=[v.co.copy() for v in ev.vertices]
assert len(pts)==len(body.data.vertices)
for v,p in zip(body.data.vertices,pts): v.co=p
low=min(v.co.z for v in parts["shoes"].data.vertices); high=max(v.co.z for v in body.data.vertices)
X=Matrix.Scale(height/(high-low),4)@Matrix.Translation((0,0,-low))
for o in parts.values(): o.data.transform(X); o.data.update()
rig.data.transform(X)
# level brows and a hint of a smile: the neutral face of the kit looks cross
ey=np.array([v.co[:] for v in parts["eyes"].data.vertices]).mean(0)
for v in parts["brows"].data.vertices: v.co.z+=.004-.075*(abs(v.co.x)-.018)
if suit.endswith("02"):
    cz=max(v.co.z for v in parts["suit"].data.vertices); nk=rig.data.bones["neck_01"].head_local
    for v in body.data.vertices:
        if abs(v.co.x)<.12 and nk.z-.12<v.co.z<cz:
            k=min(1,(cz-v.co.z)/.03); v.co.x*=1-.10*k; v.co.y=nk.y+(v.co.y-nk.y)*(1-.16*k)
for v in body.data.vertices:
    if v.co.y<ey[1]+.02: v.co.z+=.0042*math.exp(-((abs(v.co.x)-.026)/.011)**2-((v.co.z-(ey[2]-.066))/.013)**2)
B=["hips","torso","head"]+[f"{n}{s}" for s in "lr" for n in ("thigh","shin","foot","upper","fore","hand")]
def owner(n):
    if n=="pelvis": return "hips"
    if n.startswith(("spine","clavicle","neck")): return "torso"
    if n=="head": return "head"
    s=n[-1]
    if s not in "lr": return None
    k=n[:-2]
    return {"thigh":"thigh","calf":"shin","foot":"foot","ball":"foot","upperarm":"upper","lowerarm":"fore","hand":"hand"}.get(k,"hand" if k[:-3] in ("thumb","index","middle","ring","pinky") else None) and \
      {"thigh":"thigh","calf":"shin","foot":"foot","ball":"foot","upperarm":"upper","lowerarm":"fore"}.get(k,"hand")+s
GOAL={"hi":dict(suit=4200,skin=5200,hair=2600,shoes=900,eyes=200,brows=90),"lo":dict(suit=700,skin=390,hair=430,shoes=130,eyes=40,brows=12)}
out={}
def count(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
for lod,goal in GOAL.items():
    for k,o in parts.items():
        n=count(o)
        if n>goal[k]:
            m=o.modifiers.new("thin","DECIMATE"); m.ratio=goal[k]/n; m.use_collapse_triangulate=True
            if k=="skin":
                g=o.vertex_groups.get("thin") or o.vertex_groups.new(name="thin")
                hz=rig.data.bones["head"].head_local
                def keep(c):
                    if lod=="hi" and c.y<ey[1]+.02 and abs(c.x)<.042 and -.095<c.z-ey[2]<-.045: return 0
                    return .04 if c.z>hz.z-.03 and c.y<hz.y-.01 else 1
                for v in o.data.vertices: g.add([v.index],keep(v.co),"REPLACE")
                m.vertex_group_factor=1.5 if lod=="hi" else 1; m.use_symmetry=lod=="hi"; m.symmetry_axis="X"
                m.vertex_group="thin"
            bpy.context.view_layer.objects.active=o; o.modifiers.move(len(o.modifiers)-1,0); bpy.ops.object.modifier_apply(modifier="thin")
        me=o.data; me.calc_loop_triangles(); uv=me.uv_layers.active.data
        for p in me.polygons: p.use_smooth=True
        names={g.index:owner(g.name) for g in o.vertex_groups}; W=np.zeros((len(me.vertices),len(B)))
        for v in me.vertices:
            for g in v.groups:
                b=names.get(g.group)
                if b: W[v.index,B.index(b)]+=g.weight
        if k in("hair","eyes","brows"): W[:]=0; W[:,2]=1
        W/=np.maximum(W.sum(1,keepdims=True),1e-6)
        if (W.sum(1)<.5).any(): print("LOOSE",look,k,int((W.sum(1)<.5).sum())); W[W.sum(1)<.5,1]=1
        key,rows,idx={},[],[]
        for t in me.loop_triangles:
            for vi,li in zip(t.vertices,t.loops):
                q=uv[li].uv; q=(vi,round(q[0],4),round(q[1],4))
                if q not in key: key[q]=len(rows); rows.append(q)
                idx.append(key[q])
        vi=np.array([r[0] for r in rows]); co=np.array([v.co[:] for v in me.vertices])[vi]; no=np.array([v.normal[:] for v in me.vertices])[vi]
        sw=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1)
        out.update({f"{lod}_{k}_pos":sw(co),f"{lod}_{k}_nor":sw(no),f"{lod}_{k}_uv":np.array([r[1:] for r in rows]),f"{lod}_{k}_w":W[vi],f"{lod}_{k}_idx":np.array(idx)})
        print("PART",look,lod,k,count(o),len(rows))
bn=rig.data.bones; J={}
for b,n in [("hips","pelvis"),("neck","neck_01"),("head","head")]+[(f"{a}{s}",f"{u}_{s}") for s in "lr" for a,u in (("thigh","thigh"),("shin","calf"),("foot","foot"),("upper","upperarm"),("fore","lowerarm"),("hand","hand"),("finger","middle_01"))]:
    h=bn[n].head_local; J[b]=[h.x,h.z,-h.y]
np.savez(os.path.join(cache,look+".npz"),bones=B,joints=np.array(list(J.values())),jnames=list(J),suit=suit,hair=hair,**out)
print("JOINTS",look,{k:[round(x,3) for x in v] for k,v in J.items()})
