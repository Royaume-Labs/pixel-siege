"""Animation clips for every monster body plan, including the `special` attack."""
import math
from biped import SIDES,clips
Z=(0,0,0)
def T(bone,keys,kind="rotation"): return {(bone,kind):keys}

def special(c,kind):
    """signature attack of a monster, one clip"""
    j=c.joints; d={}
    def arms(keys,low=None):
        for sd,k in SIDES:
            d.update(T("arm_upper_"+sd,[(t,(v[0],k*v[1],k*v[2])) for t,v in keys]))
            if low: d.update(T("arm_lower_"+sd,[(t,(v,0,0)) for t,v in low]))
    torso="chest" if "chest" in j else "body"
    def move(keys): d.update(T("root",keys,"position"))
    if kind in("lunge","pounce"):
        L=1.1; arms([(0,Z),(.35,(-35,0,25)),(.6,(105,0,8)),(.85,(60,0,0)),(L,Z)])
        move([(0,Z),(.35,(0,-.05,.05)),(.6,(0,.18,-.28)),(.85,(0,0,-.34)),(L,Z)])
        d.update(T(torso,[(0,Z),(.35,(18,0,0)),(.6,(-28,0,0)),(L,Z)]))
    elif kind=="slam":
        L=1.5; arms([(0,Z),(.6,(150,0,28)),(.85,(155,0,22)),(1.05,(25,0,6)),(L,Z)])
        d.update(T(torso,[(0,Z),(.6,(24,0,0)),(1.05,(-34,0,0)),(L,Z)]))
        move([(0,Z),(.6,(0,.07,0)),(1.05,(0,-.07,0)),(L,Z)])
    elif kind=="spin":
        L=1.2; arms([(0,Z),(.25,(60,0,70)),(.95,(60,0,70)),(L,Z)])
        d.update(T("root",[(0,Z),(.25,(0,-40,0)),(.6,(0,180,0)),(.95,(0,360,0)),(L,(0,360,0))]))
    elif kind in("throw","spit","volley"):
        L=1.3
        d.update(T("arm_upper_right",[(0,Z),(.55,(170,0,25)),(.75,(60,0,0)),(.9,(20,0,0)),(L,Z)]))
        d.update(T(torso,[(0,Z),(.55,(16,-24,0)),(.75,(-22,20,0)),(L,Z)]))
        d.update(T("head",[(0,Z),(.55,(24,0,0)),(.75,(-18,0,0)),(L,Z)])); d.update(T("jaw",[(0,Z),(.55,(-10,0,0)),(.75,(-40,0,0)),(L,Z)]))
        move([(0,Z),(.55,(0,0,.04)),(.75,(0,0,-.06)),(L,Z)])
    elif kind in("scream","howl"):
        L=1.8; arms([(0,Z),(.45,(-20,0,55)),(1.4,(-25,0,62)),(L,Z)])
        d.update(T("head",[(0,Z),(.45,(34,0,0))]+[(.45+.12*i,(34,0,(-1)**i*8)) for i in range(1,8)]+[(L,Z)]))
        d.update(T("jaw",[(0,Z),(.45,(-44,0,0)),(1.4,(-48,0,0)),(L,Z)])); d.update(T(torso,[(0,Z),(.45,(18,0,0)),(1.4,(20,0,0)),(L,Z)]))
    elif kind=="heal":
        L=1.8; arms([(0,Z),(.6,(75,0,30)),(1.2,(95,0,48)),(L,Z)],low=[(0,0),(.6,30),(1.2,10),(L,0)])
        move([(0,Z),(.9,(0,.04,0)),(L,Z)]); d.update(T("head",[(0,Z),(.6,(-18,0,0)),(1.2,(20,0,0)),(L,Z)]))
    elif kind=="burrow":
        L=1.8; move([(0,Z),(.6,(0,-.9,0)),(1.2,(0,-.9,0)),(1.45,(0,.15,-.1)),(L,Z)])
        d.update(T(torso,[(0,Z),(.6,(-35,0,0)),(1.45,(30,0,0)),(L,Z)]))
    else: # burst, pulse
        L=1.4; arms([(0,Z),(.8,(20,0,50)),(1.0,(10,0,80)),(L,Z)])
        d.update(T(torso,[(0,Z)]+[(.1*i,(0,0,(-1)**i*i)) for i in range(1,8)]+[(.95,(30,0,0)),(L,Z)]))
        move([(0,Z),(.8,(0,-.04,0)),(1.0,(0,.12,0)),(L,Z)])
    return (L,d)

def biped_anims(c,kind,ranged=False,float_=False):
    a=clips(c,ranged=ranged,float_=float_,summon=False); a["special"]=special(c,kind); return a

def creature_anims(c,kind,fly=False,ranged=False):
    """any other body plan, driven by the joint names: leg*, wing*, seg*, spin*, head, jaw"""
    names=list(c.joints); out={}
    legs=[n for n in names if n.startswith("leg")]; wings=[n for n in names if n.startswith("wing")]
    segs=[n for n in names if n.startswith("seg")]; spins=[n for n in names if n.startswith("spin")]
    bits=[n for n in names if n.startswith("bit")]
    side=lambda n:1 if (c.joints[n][1][0]>=0) else -1
    def base(L,amp,speed):
        d={}
        for i,n in enumerate(legs):
            if not speed: break
            ph=(i//2+(side(n)>0))%2; q=[(28,0,0),(0,0,side(n)*10),(-28,0,0),(0,0,0)]; q=q[2*ph:]+q[:2*ph]
            d.update(T(n,[(L*k/4,q[k%4]) for k in range(5)]))
        for n in wings: k=side(n); d.update(T(n,[(0,Z),(L*.25,(0,0,k*amp)),(L*.5,Z),(L*.75,(0,0,-k*amp)),(L,Z)]))
        for i,n in enumerate(segs):
            a=14 if speed else 6
            d.update(T(n,[(L*k/4,(0,a*math.sin(k*math.pi/2+i*.9),0)) for k in range(5)]))
        for n in spins: d.update(T(n,[(L*k/4,(0,90*k,0)) for k in range(5)]))
        for i,n in enumerate(bits):
            d.update(T(n,[(L*k/4,(0,.05*math.sin(k*math.pi/2+i*1.7),.04*math.cos(k*math.pi/2+i))) for k in range(5)],"position"))
        return d
    for name,L,amp,speed in (("idle",2.0,30,0),("move",1.0,45,1)):
        d=base(L,amp,speed)
        d.update(T("head",[(0,Z),(L*.5,(5,6 if not speed else 0,0)),(L,Z)])); d.update(T("jaw",[(0,Z),(L*.5,(-10,0,0)),(L,Z)]))
        bob=.05 if (fly or speed) else .012
        d.update(T("root",[(0,Z),(L*.25,(0,bob,0)),(L*.5,Z),(L*.75,(0,bob,0)),(L,Z)],"position"))
        if "body" in names: d.update(T("body",[(0,Z),(L*.5,(3,0,3 if speed else 0)),(L,Z)]))
        out[name]=(L,d)
    L=1.1; d=base(L,40,0)
    d.update(T("root",[(0,Z),(.35,(0,.02,.08)),(.6,(0,.08 if not ranged else 0,-.3 if not ranged else .06)),(L,Z)],"position"))
    d.update(T("body",[(0,Z),(.35,(12,0,0)),(.6,(-14,0,0)),(L,Z)])); d.update(T("head",[(0,Z),(.35,(22,0,0)),(.6,(-18,0,0)),(L,Z)])); d.update(T("jaw",[(0,Z),(.35,(-38,0,0)),(.6,(0,0,0)),(L,Z)]))
    out["attack"]=(L,d)
    L=.5; out["hit"]=(L,{**T("body",[(0,Z),(.12,(10,0,8)),(L,Z)]),**T("head",[(0,Z),(.12,(18,-10,0)),(L,Z)]),**T("root",[(0,Z),(.12,(0,.02,.08)),(L,Z)],"position")})
    L=1.8; d={}
    # tips over on its side: lift by its half width so it rests on the ground, and stay in place
    pts=[abs(v[0]) for r in c.rigid for v in (r[1].min(0),r[1].max(0))]+[abs(e[x][0]) for e in (c.bounds(p) for p in c.prims) for x in (0,1)]
    half=max(pts)*.8/c.H; mid=c.joints["body"][1][1]/c.H
    d.update(T("root",[(0,Z),(.4,(0,0,-8)),(1.1,(0,0,95)),(1.3,(0,0,88)),(L,(0,0,90))]))
    d.update(T("root",[(0,Z),(.4,(0,.1,0)),(1.1,(mid,half,0)),(L,(mid,half,0))],"position"))
    for n in legs: d.update(T(n,[(0,Z),(1.2,(side(n)*10,0,side(n)*25)),(L,(side(n)*10,0,side(n)*25))]))
    for n in wings: d.update(T(n,[(0,Z),(1.2,(0,0,-side(n)*60)),(L,(0,0,-side(n)*70))]))
    d.update(T("jaw",[(0,Z),(.6,(-35,0,0)),(L,(-28,0,0))]))
    out["death"]=(L,d)
    s=special(c,kind)
    if kind=="spin":
        for n in spins: s[1].update(T(n,[(s[0]*k/8,(0,180*k,0)) for k in range(9)]))
    out["special"]=s
    return out
