"""Monster models (#175): python3 -I tools/enemies/monsters.py [slug...]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from kit import export
from rig import biped_anims,creature_anims,T,Z
from humans import M
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","public","assets","models","enemies")
try:
    from creatures import C
except ImportError: C={}
VOXEL=.042  # metres

def crawl_pose(c,a):
    """a torso without legs drags itself on the ground: lean the whole clip forward"""
    for name,(L,d) in a.items():
        if name=="death": continue
        d[("hips","rotation")]=[(t,(v[0]-62,v[1],v[2])) for t,v in d.get(("hips","rotation"),[(0,Z),(L,Z)])]
        d[("neck","rotation")]=[(0,(48,0,0)),(L,(48,0,0))]

def build(slug):
    if slug in M:
        f,H,kind,o=M[slug]; c=f(H); a=biped_anims(c,kind,**o)
        if getattr(c,"crawl",False): crawl_pose(c,a)
    else:
        f,H,kind,o=C[slug]; c=f(H); a=creature_anims(c,kind,**o)
    boxes=[c.bounds(p) for p in c.prims]+[(r[1].min(0),r[1].max(0)) for r in c.rigid]
    lo,hi=np.min([b[0] for b in boxes],0),np.max([b[1] for b in boxes],0)
    size=(hi-lo).max()
    height=H
    # voxels of about 4 cm, coarser for the giants and finer for the tiny ones
    voxel=min(max(VOXEL,size/60),size/46) if slug in C else min(max(VOXEL,size/50),size/34)
    res=c.H/voxel
    os.makedirs(OUT,exist_ok=True); path=f"{OUT}/{slug}.glb"
    n,h=export(c,a,path,res,height)
    print(slug,n,"tris",h,"m",os.path.getsize(path)//1024,"KB",flush=True)

if __name__=="__main__":
    for s in sys.argv[1:] or [*M,*C]: build(s)
