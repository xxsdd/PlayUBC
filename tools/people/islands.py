import numpy as np,sys
def islands(uv,idx):
    # points join when they share a triangle or a uv coordinate
    par=list(range(len(uv)))
    def root(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    first={}
    for i,q in enumerate(map(tuple,np.round(uv,4))):
        if q in first: par[root(i)]=root(first[q])
        else: first[q]=i
    for a,b,c in idx.reshape(-1,3): par[root(a)]=root(b); par[root(c)]=root(b)
    return np.array([root(i) for i in range(len(uv))])
if __name__=="__main__":
    for l in sys.argv[1:]:
        d=np.load(f"cache/{l}.npz")
        for k in("skin","suit","hair","shoes","eyes"):
            uv,ix=d[f"hi_{k}_uv"],d[f"hi_{k}_idx"]; r=islands(uv,ix); print(l,k,"range",uv.min(0),uv.max(0))
            if k in("skin","suit"):
                for i in np.unique(r):
                    m=r==i
                    if m.sum()>12: print("   n",m.sum(),"uv",uv[m].min(0).round(3),uv[m].max(0).round(3),"y",d[f"hi_{k}_pos"][m][:,1].min().round(2),d[f"hi_{k}_pos"][m][:,1].max().round(2))
