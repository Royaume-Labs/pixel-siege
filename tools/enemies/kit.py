"""Voxel creature models: SDF body + extras, voxelised and rigged -> animated GLB. 1 unit = 1 m, faces -Z, own right = +X."""
import numpy as np,trimesh,json,struct
A=lambda *v:np.array(v,float)
def noise(P,f,seed):
    r=np.random.default_rng(seed); out=0
    for i in range(5):
        d=r.normal(size=3); d/=np.linalg.norm(d); w=r.normal(size=3)*f*.4; ph=r.uniform(0,6.28)
        out=out+np.sin(P@(d*f)+ph+1.7*np.sin(P@w+ph))
    return out/5
def rgb(c): return np.array([int(c[i:i+2],16) for i in (1,3,5)],float) if isinstance(c,str) else np.array(c,float)
def rot(e):
    x,y,z=np.radians(e); c,s=np.cos,np.sin
    Rx=np.array([[1,0,0],[0,c(x),-s(x)],[0,s(x),c(x)]]); Ry=np.array([[c(y),0,s(y)],[0,1,0],[-s(y),0,c(y)]]); Rz=np.array([[c(z),-s(z),0],[s(z),c(z),0],[0,0,1]])
    return Rz@Ry@Rx

class Creature:
    def __init__(s,slug,H,pal):
        s.slug,s.H,s.pal=slug,H,pal; s.joints={"root":(None,A(0,0,0))}; s.prims=[]; s.rigid=[]; s.seed=sum(map(ord,slug))
    def color(s,c): return rgb(s.pal.get(c,c) if isinstance(c,str) else c)
    def joint(s,name,parent,pos): s.joints[name]=(parent,np.array(pos,float)*s.H); return name
    def J(s,name): return s.joints[name][1]/s.H
    # ---- sculpted primitives (all lengths are fractions of H)
    def cap(s,bone,a,b,r1,r2,col="skin",k=.022,sub=False,bump=1.0):
        s.prims.append(("cap",bone,np.array(a)*s.H,np.array(b)*s.H,r1*s.H,r2*s.H,col,k*s.H,sub,bump))
    def box(s,bone,c,half,col="metal",r=.006,e=(0,0,0),k=.006,sub=False,bump=.1):
        s.prims.append(("box",bone,np.array(c)*s.H,np.array(half)*s.H,rot(e),r*s.H,col,k*s.H,sub,bump))
    # ---- rigid extras
    def mesh(s,bone,V,F,C,mat):
        s.rigid.append((bone,np.array(V,float),np.array(F),np.array(C,float),mat))
    def tube(s,bone,pts,r0,col,tip=None,r1=None,n=6,seg=8,ridge=0,mat="skin"):
        H=s.H; pts=[np.array(p,float)*H for p in pts]; col=s.color(col); tip=col if tip is None else s.color(tip)
        q=[pts[0]]+pts+[pts[-1]]; path=[]
        for i in range(1,len(q)-2):
            for t in np.linspace(0,1,n,endpoint=False):
                a,b,c,d=q[i-1:i+3]
                path.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
        path.append(pts[-1]); V=[];F=[];C=[]
        for i,p in enumerate(path):
            u=i/(len(path)-1); T=path[min(i+1,len(path)-1)]-path[max(i-1,0)]; T/=np.linalg.norm(T)+1e-9
            a=np.cross(T,[0,0,1] if abs(T[2])<.9 else [1,0,0]); a/=np.linalg.norm(a); b=np.cross(T,a)
            r=(r0*(1-u)**.8+.0006 if r1 is None else r0+(r1-r0)*u)*H*(1+ridge*abs(np.sin(u*50)))
            for k in range(seg):
                th=2*np.pi*k/seg; V.append(p+r*(np.cos(th)*a+np.sin(th)*b)); C.append(col*(1-u)+tip*u)
        for i in range(len(path)-1):
            for k in range(seg):
                a=i*seg+k;b=i*seg+(k+1)%seg;c=a+seg;d=b+seg; F+=[[a,b,c],[b,d,c]]
        for end,flip in ((0,1),(len(path)-1,0)):   # caps
            c=len(V); V.append(path[end]); C.append(col if end==0 else tip)
            for k in range(seg):
                a=end*seg+k;b=end*seg+(k+1)%seg; F.append([c,b,a] if flip else [c,a,b])
        s.mesh(bone,V,F,C,mat)
    def blade(s,bone,origin,outline,thick,col,edge=None,mat="metal"):
        """flat blade in the YZ plane: outline = [(y,z)...] around origin"""
        H=s.H; o=np.array(origin,float); n=len(outline); col=s.color(col); V=[];C=[];F=[]
        for side in (-1,1):
            for y,z in outline: V.append((o+A(side*thick/2,y,z))*H); C.append(col*(.85 if side<0 else 1))
        from trimesh.creation import triangulate_polygon
        from shapely.geometry import Polygon
        pv,pf=triangulate_polygon(Polygon(outline),engine="earcut")
        idx=[int(np.argmin(((np.array(outline)-p)**2).sum(1))) for p in pv]
        for a,b,c in pf: F+=[[idx[a],idx[c],idx[b]],[n+idx[a],n+idx[b],n+idx[c]]]
        for i in range(n): j=(i+1)%n; F+=[[i,j,n+i],[j,n+j,n+i]]
        s.mesh(bone,V,F,C,mat)
    def ball(s,bone,c,r,col,mat="glow",sub=2,rough=0):
        m=trimesh.creation.icosphere(sub,1); V=m.vertices*np.array(r if np.ndim(r) else (r,r,r))
        if rough: V=V*(1+rough*noise(m.vertices,6,int(abs(c[0])*999)+3))[:,None]
        s.mesh(bone,(V+np.array(c))*s.H,m.faces,np.tile(s.color(col),(len(V),1)),mat)
    def strip(s,bone,top,bot,col,n=5,ragged=.03,seed=0,mat="cloth"):
        """hanging cloth between two polylines of equal length"""
        r=np.random.default_rng(seed+len(s.rigid)); top=np.array(top,float); bot=np.array(bot,float); m=len(top); V=[];C=[];F=[]; col=s.color(col)
        for j in range(n+1):
            u=j/n
            for i in range(m):
                p=top[i]*(1-u)+bot[i]*u
                p=p+np.array([0,(r.uniform(-1,1.6) if j==n else 0)*ragged,np.sin(i*2.4+u*3)*.012*u])
                V.append(p*s.H); C.append(col*(1-.45*u)*(1+.18*r.uniform(-1,1)))
        for j in range(n):
            for i in range(m-1):
                a=j*m+i;b=a+1;c=a+m;d=c+1; F+=[[a,c,b],[b,c,d]]
        s.mesh(bone,V,F,C,mat)
    def rock(s,bone,c,r,col,sub=2,rough=.28,mat="skin"):
        m=trimesh.creation.icosphere(sub,1); rg=np.random.default_rng(len(s.rigid)+s.seed)
        V=m.vertices*(1+rough*rg.uniform(-1,1,len(m.vertices)))[:,None]*np.array(r if np.ndim(r) else (r,r,r))
        V=(V+np.array(c))*s.H; tri=V[m.faces].reshape(-1,3); base=s.color(col)
        C=np.repeat(base[None]*(1+(0 if mat=="glow" else .3)*rg.uniform(-1,1,len(m.faces)))[:,None],3,0).clip(0,255)
        s.mesh(bone,tri,np.arange(len(tri)).reshape(-1,3),C,mat)
    # ---- voxelisation: blocky, pixel-shaded meshes, one bone per voxel
    def dist(s,p,X,Y,Z):
        if p[0]=="cap":
            _,_,a,b,r1,r2=p[:6]; d=b-a; t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1]+(Z-a[2])*d[2])/(d@d+1e-9),0,1)
            return np.sqrt((X-a[0]-t*d[0])**2+(Y-a[1]-t*d[1])**2+(Z-a[2]-t*d[2])**2)-(r1+(r2-r1)*t)
        _,_,c,h,R,r=p[:6]; x,y,z=X-c[0],Y-c[1],Z-c[2]
        q=[np.abs(x*R[0,i]+y*R[1,i]+z*R[2,i])-(h[i]-r) for i in range(3)]
        return np.sqrt(sum(np.maximum(v,0)**2 for v in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-r
    def bounds(s,p):
        if p[0]=="cap": _,_,a,b,r1,r2=p[:6]; r=max(r1,r2); return np.minimum(a,b)-r,np.maximum(a,b)+r
        _,_,c,h,R=p[:5]; e=np.abs(R)@h; return c-e,c+e
    def voxels(s,res):
        """-> V, {(i,j,k): [colour, bone index, material]}"""
        H=s.H; V=H/res; names=list(s.joints); grid={}
        # nothing thinner than a voxel
        s.prims=[p[:4]+(max(p[4],V*.6),max(p[5],V*.6))+p[6:] if p[0]=="cap" and not p[8] else p for p in s.prims]
        bb=[s.bounds(p) for p in s.prims]
        every=bb+[(r[1].min(0),r[1].max(0)) for r in s.rigid]
        lo=np.min([b[0] for b in every],0)-2*V; hi=np.max([b[1] for b in every],0)+2*V
        lo=np.floor(lo/V)*V
        ax=[np.arange(lo[i]+V/2,hi[i],V) for i in range(3)]
        D=np.full([len(a) for a in ax],H); near=np.zeros(D.shape,int)
        for n,(p,(mn,mx)) in enumerate(zip(s.prims,bb)):
            sl=tuple(slice(max(0,int((mn[i]-lo[i])/V)-1),int((mx[i]-lo[i])/V)+2) for i in range(3))
            v=s.dist(p,*np.meshgrid(*[ax[i][sl[i]] for i in range(3)],indexing='ij',sparse=True)); o=D[sl]
            if p[8]: D[sl]=np.maximum(o,-v)
            else:
                w=v<o; near[sl]=np.where(w,n,near[sl]); D[sl]=np.minimum(o,v)
        idx=np.argwhere(D<V*.18); P=lo+(idx+.5)*V
        C=np.array([s.color(p[6]) for p in s.prims] or [(0,0,0)])[near[tuple(idx.T)]]
        for p in s.prims:
            if p[8] and p[6]!="skin":
                w=(s.dist(p,P[:,0],P[:,1],P[:,2])<V)[:,None]; C=np.where(w,s.color(p[6]),C)
        Q=P*(2.14/H); rg=np.random.default_rng(s.seed)
        blot=noise(Q,9,s.seed+3); vein=(np.abs(noise(Q,11,s.seed+1))<.09)&(noise(Q,5,s.seed+5)>.12)
        C=C*(1+.22*np.round(np.clip(blot*2,-1,1)*2)/2)[:,None]
        C=np.where(vein[:,None],s.color(s.pal.get("vein","#781e1c")),C)
        for (c,r,col) in getattr(s,"zones",[]):
            w=(np.linalg.norm((P-np.array(c)*H)/(np.array(r)*H),axis=1)<1+.25*noise(Q,21,7))[:,None]; C=np.where(w,s.color(col),C)
        C=C*rg.choice((.84,.93,1,1,1.09),len(C))[:,None]
        for (i,j,k),n,c in zip(map(tuple,idx),near[tuple(idx.T)] if s.prims else [],C): grid[(i,j,k)]=[c,names.index(s.prims[n][1]),"skin"]
        for bone,v,f,c,mat in s.rigid:
            tri=v[f]; col=c[f].mean(1); pts=[]; cols=[]
            for t,cc in zip(tri,col):
                L=max(np.linalg.norm(t[1]-t[0]),np.linalg.norm(t[2]-t[0]),np.linalg.norm(t[2]-t[1])); n=max(1,int(L/(V*.45))+1)
                for i in range(n+1):
                    for j in range(n+1-i): pts.append(t[0]+(t[1]-t[0])*i/n+(t[2]-t[0])*j/n); cols.append(cc)
            cells=np.floor((np.array(pts)-lo)/V).astype(int)
            uniq,first=np.unique(cells,axis=0,return_index=True)
            jitter=rg.choice((.9,1,1,1.08),len(uniq)) if mat!="glow" else np.ones(len(uniq))
            for cell,n,jt in zip(map(tuple,uniq),first,jitter):
                old=grid.get(cell)
                if old and old[2]=="glow" and mat!="glow": continue
                grid[cell]=[np.clip(cols[n]*jt,0,255),names.index(bone),mat]
        return lo,V,grid
    def mesh_groups(s,res):
        lo,V,grid=s.voxels(res); out={}
        for (cell,(col,bone,mat)) in grid.items():
            key=mat if mat!="glow" else "glow#%02x%02x%02x"%tuple(int(x) for x in np.clip(col,0,255))
            for axis in range(3):
                for side in (-1,1):
                    nb=list(cell); nb[axis]+=side; other=grid.get(tuple(nb))
                    # faces between two bones are kept so joints never open
                    if other and other[1]==bone: continue
                    u,v=(axis+1)%3,(axis+2)%3
                    corners=[]
                    for du,dv in ((0,0),(1,0),(1,1),(0,1)):
                        p=list(cell); p[axis]+=(side+1)//2; p[u]+=du; p[v]+=dv; corners.append(lo+np.array(p)*V)
                    if side<0: corners=corners[::-1]
                    nrm=[0,0,0]; nrm[axis]=side
                    ao=1.0
                    if not other:
                        up=list(nb); up[1]+=1
                        if grid.get(tuple(up)): ao=.74
                    g=out.setdefault(key,([],[],[],[],[]))
                    n=len(g[0]); g[0].extend(corners); g[1].extend([(n,n+1,n+2),(n,n+2,n+3)]); g[2].extend([col*ao]*4); g[3].extend([nrm]*4); g[4].extend([bone]*4)
        return {k:[np.array(a) for a in g] for k,g in out.items()}

def lin(c):
    c=np.clip(c/255,0,1); return np.where(c<.04,c/12.9,((c+.055)/1.055)**2.4)

def export(s,anims,path,res=56,height=None):
    names=list(s.joints); groups=s.mesh_groups(res)
    k=1.0
    if height: k=height/max(g[0][:,1].max() for g in groups.values())
    groups={n:[g[0]*k]+g[1:] for n,g in groups.items()}
    joints={n:(p,pos*k) for n,(p,pos) in s.joints.items()}
    bin_=bytearray(); views=[]; accs=[]
    def acc(a,ct,type_,target=None,norm=False,minmax=False):
        while len(bin_)%4: bin_.append(0)
        data=a.tobytes(); v={"buffer":0,"byteOffset":len(bin_),"byteLength":len(data)}
        if target: v["target"]=target
        bin_.extend(data); views.append(v)
        d={"bufferView":len(views)-1,"componentType":ct,"count":len(a),"type":type_}
        if norm: d["normalized"]=True
        if minmax: d["min"]=np.atleast_1d(a.min(0)).tolist(); d["max"]=np.atleast_1d(a.max(0)).tolist()
        accs.append(d); return len(accs)-1
    mats=[]; prims=[]; total=0; top=0
    for key,(V,F,C,N,B) in groups.items():
        J=np.zeros((len(V),4),int); J[:,0]=B; W=np.zeros((len(V),4)); W[:,0]=1
        total+=len(F); top=max(top,V[:,1].max())
        W8=np.round(W*255).astype(int); W8[:,0]+=255-W8.sum(1)
        col=np.c_[np.round(lin(C)*255),np.full(len(C),255)].astype(np.uint8)
        at={"POSITION":acc(V.astype("<f4"),5126,"VEC3",34962,minmax=True),
            "JOINTS_0":acc(J.astype(np.uint8),5121,"VEC4",34962),"WEIGHTS_0":acc(W8.astype(np.uint8),5121,"VEC4",34962,norm=True)}
        m={"name":key.split("#")[0],"doubleSided":False,"pbrMetallicRoughness":{"roughnessFactor":.55,"metallicFactor":.05}}
        if key.startswith("glow"):
            m["name"]="glow_"+key[5:]; m["emissiveFactor"]=lin(rgb(key[4:])).round(4).tolist(); m["pbrMetallicRoughness"]["baseColorFactor"]=[0,0,0,1]
        else:
            at["COLOR_0"]=acc(col,5121,"VEC4",34962,norm=True)
            if key=="metal": m["pbrMetallicRoughness"]={"roughnessFactor":.42,"metallicFactor":.55}
            if key=="cloth": m["doubleSided"]=True; m["pbrMetallicRoughness"]={"roughnessFactor":.9,"metallicFactor":0}
        mats.append(m)
        prims.append({"attributes":at,"indices":acc(F.astype("<u2" if len(V)<65536 else "<u4").reshape(-1),5123 if len(V)<65536 else 5125,"SCALAR",34963),"material":len(mats)-1})
    nodes=[]
    for n in names:
        parent,pos=joints[n]; t=pos-(joints[parent][1] if parent else 0)
        nodes.append({"name":n,"translation":np.round(t,5).tolist()})
    for i,n in enumerate(names):
        kids=[j for j,m in enumerate(names) if joints[m][0]==n]
        if kids: nodes[i]["children"]=kids
    ibm=np.array([np.array([[1,0,0,0],[0,1,0,0],[0,0,1,0],[*(-joints[n][1]),1]]) for n in names],"<f4")
    skin={"joints":list(range(len(names))),"inverseBindMatrices":acc(ibm,5126,"MAT4"),"skeleton":0}
    nodes.append({"name":s.slug,"mesh":0,"skin":0})
    animations=[]
    for name,(length,tracks) in anims.items():
        samp=[];chan=[]
        for (bone,kind),keys in tracks.items():
            if bone not in names: continue
            i=names.index(bone); kt=np.array([k[0] for k in keys]); kv=np.array([k[1] for k in keys],float)
            t=np.unique(np.r_[np.arange(0,length,1/15),length]).astype("<f4")
            # smooth between keys
            seg=np.clip(np.searchsorted(kt,t,side="right")-1,0,len(kt)-2); u=np.clip((t-kt[seg])/(kt[seg+1]-kt[seg]),0,1); u=u*u*(3-2*u)
            val=kv[seg]*(1-u[:,None])+kv[seg+1]*u[:,None]
            if kind=="rotation":
                out=[]
                for e in val:
                    x,y,z=np.radians(e)/2; cx,sx_,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
                    out.append([sx_*cy*cz-cx*sy*sz,cx*sy*cz+sx_*cy*sz,cx*cy*sz-sx_*sy*cz,cx*cy*cz+sx_*sy*sz])
                o=acc(np.array(out,"<f4"),5126,"VEC4"); tp="rotation"
            else:
                parent,pos=joints[bone]; base=pos-(joints[parent][1] if parent else 0)
                o=acc((val*s.H*k+base).astype("<f4"),5126,"VEC3"); tp="translation"
            samp.append({"input":acc(t,5126,"SCALAR",minmax=True),"output":o,"interpolation":"LINEAR"})
            chan.append({"sampler":len(samp)-1,"target":{"node":i,"path":tp}})
        animations.append({"name":name,"samplers":samp,"channels":chan})
    while len(bin_)%4: bin_.append(0)
    g={"asset":{"version":"2.0","generator":"pixel-siege sculpt"},"scene":0,"scenes":[{"nodes":[0,len(nodes)-1]}],"nodes":nodes,"meshes":[{"name":s.slug,"primitives":prims}],"skins":[skin],"materials":mats,"animations":animations,"accessors":accs,"bufferViews":views,"buffers":[{"byteLength":len(bin_)}]}
    js=json.dumps(g,separators=(",",":")).encode(); js+=b" "*(-len(js)%4)
    with open(path,"wb") as f:
        f.write(struct.pack("<4sII",b"glTF",2,12+8+len(js)+8+len(bin_))+struct.pack("<I4s",len(js),b"JSON")+js+struct.pack("<I4s",len(bin_),b"BIN\0")+bin_)
    return total,round(float(top),2)
