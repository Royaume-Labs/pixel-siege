"""Non-human monsters of #175: animals, desert and coast creatures, machines, swarms."""
import math,numpy as np
from kit import Creature,A
C={}
def m(slug,H,kind,fly=False,ranged=False):
    def reg(f): C[slug]=(f,H,kind,dict(fly=fly,ranged=ranged)); return f
    return reg
SIDES=(("right",1),("left",-1))

def new(slug,pal):
    """coordinates below are metres: every creature is authored at scale 1"""
    p=dict(eye="#ffcc22",vein=pal.get("skin","#444444")); p.update(pal); return Creature(slug,1.0,p)
def body(c,a,b,r1,r2,col="skin",k=.06,name="body",bump=.8): c.cap(name,a,b,r1,r2,col,k,bump=bump)
def eyes(c,y,z,dx,r,col="eye",bone="head"):
    for _,k in SIDES: c.ball(bone,(k*dx,y,z),r,col,sub=1)
def teeth(c,bone,y,z,w,n,L,down=True):
    for i in range(n):
        x=-w+2*w*i/max(1,n-1); c.tube(bone,[(x,y,z),(x,y+(-L if down else L),z-L*.25)],L*.3,"#d8ccb0","#f8f4e4",n=2,seg=4)

def quad(slug,pal,L=1.2,H=.8,girth=.22,leg=.4,head=.16,muzzle=.18,neck=.22,tail=.4,width=None,paw=None,jaw=True,col="skin",belly=None):
    """four-legged beast, L = body length, H = back height"""
    c=new(slug,pal); w=width or girth*.8; y=H-girth
    c.joint("body","root",(0,y,0)); body(c,(0,y+.02,-L*.28),(0,y,L*.05),girth*1.08,girth*.85,col); body(c,(0,y,L*.05),(0,y+.02,L*.3),girth*.8,girth*.9,col)
    if belly: body(c,(0,y-girth*.55,-L*.25),(0,y-girth*.5,L*.2),girth*.5,girth*.45,belly,.03)
    hy,hz=y+neck*.8,-L*.3-neck
    c.joint("neck","body",(0,y+girth*.4,-L*.34)); c.cap("neck",(0,y+girth*.3,-L*.3),(0,hy,hz),girth*.6,head*.8,col,.04)
    c.joint("head","neck",(0,hy,hz)); c.cap("head",(0,hy+head*.15,hz),(0,hy+head*.1,hz-head*.6),head,head*.85,col,.03)
    c.cap("head",(0,hy,hz-head*.8),(0,hy-head*.1,hz-head*.8-muzzle),head*.55,head*.38,col,.02)
    c.ball("head",(0,hy-head*.02,hz-head*.8-muzzle-head*.36),head*.17,"#141012",mat="skin")
    eyes(c,hy+head*.35,hz-head*1.38,head*.45,head*.17)
    if jaw:
        c.joint("jaw","head",(0,hy-head*.45,hz-head*.5)); c.cap("jaw",(0,hy-head*.62,hz-head*.6),(0,hy-head*.72,hz-head*.7-muzzle),head*.38,head*.22,col,.015)
        teeth(c,"head",hy-head*.38,hz-head*.8-muzzle,head*.3,4,head*.32)
    for i,(end,z) in enumerate((("f",-L*.26),("b",L*.28))):
        for sd,k in SIDES:
            n=f"leg_{end}_{sd}"; x=k*w
            c.joint(n,"body",(x,y,z))
            knee=(x*1.12,y*.55,z+(.06 if end=="b" else -.04)*H/.8); foot=(x*1.15,girth*.18,z+(.0 if end=="b" else -.02))
            c.cap(n,(x,y+.02,z),knee,girth*.45,girth*.25,col,.03); c.cap(n,knee,foot,girth*.24,girth*.17,col,.02)
            pw=paw or girth*.26; c.cap(n,foot,(foot[0],pw*.8,foot[2]-pw*1.2),pw*.8,pw*.75,col,.015)
            for dx in (-.6,0,.6): c.tube(n,[(foot[0]+dx*pw,pw*.7,foot[2]-pw*1.6),(foot[0]+dx*pw,0.01,foot[2]-pw*2.4)],pw*.3,"#1c1612","#b4a488",n=2,seg=4)
    if tail:
        c.joint("seg_tail","body",(0,y+girth*.4,L*.36)); c.cap("seg_tail",(0,y+girth*.4,L*.34),(0,y+girth*.6,L*.34+tail*.6),girth*.22,girth*.13,col,.02); c.cap("seg_tail",(0,y+girth*.6,L*.34+tail*.6),(0,y+girth*.3,L*.34+tail),girth*.13,girth*.07,col,.02)
    return c,y,hy,hz
def ears(c,hy,hz,head,col="skin",tall=1.0):
    for _,k in SIDES: c.tube("head",[(k*head*.6,hy+head*.7,hz),(k*head*.85,hy+head*(.8+.8*tall),hz+head*.1)],head*.32,col)
def ribs(c,y,girth,n=4,z0=-.08,dz=.09,sides=(1,-1)):
    for k in sides:
        c.cap("body",(k*girth*.9,y,z0),(k*girth*.85,y,z0+dz*(n-1)),girth*.45,girth*.4,"#5a1410",.02,sub=False)
        for i in range(n): c.tube("body",[(k*girth*1.0,y+girth*.6,z0+i*dz),(k*girth*1.42,y,z0+i*dz),(k*girth*1.0,y-girth*.6,z0+i*dz)],.018,"#d8ccb0",r1=.018,n=3,seg=4)

def legs6(c,y,z0,dz,reach,n,r,col="shell",up=.18,width=.15,zspread=.12,bone="body"):
    """n pairs of arching insect legs"""
    for i in range(n):
        z=z0+dz*i; off=(i-(n-1)/2)*zspread
        for sd,k in SIDES:
            name=f"leg_{i}_{sd}"; c.joint(name,bone,(k*width,y,z))
            a=(k*width,y,z); knee=(k*(width+reach*.5),y+up,z+off*.6); foot=(k*(width+reach),.01,z+off*1.6)
            c.cap(name,a,knee,r*1.3,r,col,.012,bump=.4); c.cap(name,knee,foot,r,r*.5,col,.008,bump=.4)

# ---- E. mutated animals
def dog(slug,pal,s=1.0,mane=None,collar=None):
    c,y,hy,hz=quad(slug,pal,1.0*s,.72*s,.17*s,head=.14*s,muzzle=.16*s,neck=.22*s,tail=.36*s); ears(c,hy,hz,.14*s,tall=.9)
    ribs(c,y,.17*s,4,-.08*s,.085*s,(1,))
    if mane: c.cap("neck",(0,y+.12*s,-.28*s),(0,hy+.02,hz+.06),.17*s,.14*s,mane,.02,bump=1.2)
    if collar: c.cap("neck",(0,(y+hy)/2+.02,(hz-.34*s)/2-.0),(0,(y+hy)/2+.05,(hz-.34*s)/2-.03),.13*s,.13*s,collar,.004,bump=.1)
    return c,y
@m("hound",.9,"pounce")
def _(H):
    c,y=dog("hound",dict(skin="#232026",eye="#ff5a1a")); c.rigid=[r for r in c.rigid if not(r[4]=="glow" and r[1][:,0].mean()<0)]; return c
@m("alpha-hound",1.2,"howl")
def _(H):
    c,y=dog("alpha-hound",dict(skin="#3a3438",eye="#ffb01a"),1.35,"#8a8a90","#c01818")
    for i in range(7): z=-.3+i*.12; c.tube("body",[(0,y+.18,z),(0,y+.33,z+.06)],.035,"#c8b890","#f4ead0")
    return c
def critter(c,name,parent,x,y,z,s,fur,tail):
    c.joint(name,parent,(x,y,z)); c.cap(name,(x,y,z-.04*s),(x,y,z+.07*s),.05*s,.065*s,fur,.01,name and .6) if False else c.cap(name,(x,y,z-.04*s),(x,y,z+.07*s),.05*s,.065*s,fur,.008,bump=.5)
    c.cap(name,(x,y+.01*s,z-.05*s),(x,y,z-.14*s),.042*s,.016*s,fur,.008,bump=.4)
    for k in (1,-1): c.ball(name,(x+k*.034*s,y+.052*s,z-.06*s),.022*s,tail,mat="skin",sub=1); c.ball(name,(x+k*.028*s,y+.028*s,z-.105*s),.012*s,"eye",sub=1)
    c.tube(name,[(x,y,z+.1*s),(x+.03*s,y-.01,z+.2*s),(x-.01*s,y-.02,z+.28*s)],.016*s,tail,r1=.006*s,n=3,seg=5)
@m("rat-swarm",.3,"burst")
def _(H):
    c=new("rat-swarm",dict(skin="#4a3428",eye="#ff2a1a")); c.joint("body","root",(0,.1,0)); r=np.random.default_rng(6)
    for i,(x,z) in enumerate(((0,-.42),(-.26,-.26),(.27,-.22),(.02,-.1),(-.4,.06),(.41,.04),(-.14,.14),(.18,.2),(-.3,.36),(.02,.42),(.33,.38),(.0,.7))):
        critter(c,f"bit_{i}","body",x,.075+(i%3)*.012,z,1.35,("#4a3428","#2e2420","#6a4a34")[i%3],"#e8909a")
    return c
@m("crow-flock",1.0,"spin",fly=True)
def _(H):
    c=new("crow-flock",dict(skin="#17171e",eye="#ffcc22")); c.joint("body","root",(0,1.5,0))
    for i,(x,y,z) in enumerate(((0,1.5,-.45),(-.55,1.8,-.1),(.55,1.72,0),(-.42,1.2,-.1),(.42,1.2,.15),(0,2.0,.15),(.04,1.45,.4),(-.3,1.65,.55),(.34,1.95,.45))):
        b=c.joint(f"bit_{i}","body",(x,y,z)); c.cap(b,(x,y,z-.07),(x,y,z+.09),.07,.05,"skin",.01,bump=.4); c.cap(b,(x,y+.05,z-.1),(x,y+.05,z-.13),.055,.045,"skin",.01,bump=.3)
        c.tube(b,[(x,y+.04,z-.17),(x,y+.025,z-.27)],.03,"#e8a81a",n=2,seg=5)
        for k in (1,-1): c.ball(b,(x+k*.045,y+.075,z-.14),.017,"eye",sub=1)
        for sd,k in SIDES:
            w=c.joint(f"wing_{i}_{sd}",b,(x+k*.05,y+.02,z)); c.blade if False else c.strip(w,[(x+k*.05,y+.025,z-.07),(x+k*.19,y+.05,z-.05),(x+k*.32,y+.08,z+.04)],[(x+k*.05,y+.02,z+.08),(x+k*.19,y+.02,z+.14),(x+k*.3,y+.05,z+.16)],"#20202a",n=4,ragged=.05,mat="skin")
    return c
def spider(slug,pal,s,dot,eyes_n=6,head_r=.2):
    c=new(slug,pal); y=.45*s; c.joint("body","root",(0,y,0)); body(c,(0,y,-.15*s),(0,y,.02*s),.16*s,.17*s,name="body")
    c.joint("seg_abdomen","body",(0,y+.04*s,.1*s)); c.cap("seg_abdomen",(0,y+.1*s,.28*s),(0,y+.12*s,.46*s),.2*s,.26*s,"skin",.05,bump=.6); c.cap("seg_abdomen",(0,y+.12*s,.46*s),(0,y+.08*s,.62*s),.26*s,.12*s,"skin",.05,bump=.6)
    c.joint("head","body",(0,y,-.22*s)); c.cap("head",(0,y,-.26*s),(0,y-.01,-.36*s),head_r*s,head_r*.75*s,"skin",.03,bump=.4)
    pos=((.05,.07),(.12,.04),(.06,.0)) if eyes_n==6 else ((.08,.06),)
    for dx,dy in pos:
        for _,k in SIDES: c.ball("head",(k*dx*s*(head_r/.2),y+dy*s,-(.36+head_r*.72)*s),.028*s*(head_r/.2),"eye",sub=1)
    for _,k in SIDES: c.tube("head",[(k*.06*s,y-.07*s,-.45*s),(k*.07*s,y-.16*s,-.52*s),(k*.02*s,y-.24*s,-.5*s)],.035*s,"#1a1010","#d8ccb0")
    legs6(c,y,-.2*s,.11*s,.72*s,4,.038*s,"leg",.34*s,.13*s,.19*s)
    for i in range(4):
        for k in (1,-1):
            knee=(k*(.13+.36)*s,y+.34*s,(-.2+.11*i+(i-1.5)*.19*.6)*s); c.ball(f"leg_{i}_{'right' if k>0 else 'left'}",knee,.05*s,dot,mat="skin",sub=1)
    return c,y
@m("giant-spider",1.2,"spit",ranged=True)
def _(H):
    c,y=spider("giant-spider",dict(skin="#1c181e",leg="#2a2430",eye="#5aff3a"),1.3,"#c8c0b0")
    for i,(dx,z) in enumerate(((0,.3),(.07,.38),(-.04,.46),(.05,.54),(0,.62))): c.ball("seg_abdomen",(dx*1.3,y+.45-abs(z-.45)*.3,z*1.3),(.06,.035,.05),"#d81a1a",mat="skin",sub=2)
    return c
@m("spiderling",.3,"pounce")
def _(H):
    c,y=spider("spiderling",dict(skin="#e4e0d8",leg="#c8c2b8",eye="#ff2a2a"),.42,"#a89c90",2,.32); return c
@m("boar",1.3,"lunge")
def _(H):
    c,y,hy,hz=quad("boar",dict(skin="#5a4030",eye="#ff3a1a"),1.35,1.02,.36,head=.24,muzzle=.2,neck=.08,tail=.22,width=.24); ears(c,hy,hz,.24,tall=.5)
    c.ball("head",(0,hy-.03,hz-.55),(.1,.09,.035),"#d88a90",mat="skin")
    for _,k in SIDES: c.tube("jaw",[(k*.1,hy-.14,hz-.42),(k*.24,hy-.12,hz-.52),(k*.27,hy+.08,hz-.48)],.045,"#e8d8a0","#fff8e0")
    for i in range(9): z=-.45+i*.1; c.tube("body",[(0,y+.34,z),(0,y+.47,z+.1)],.035,"#1a120e")
    c.tube("body",[(.08,y+.28,.12),(.2,y+.75,.2)],.022,"#6a6e76",r1=.022); c.box("body",(.22,y+.82,.22),(.015,.13,.13),"#c8a02a",r=.005,e=(45,0,14)); c.box("body",(.24,y+.82,.22),(.006,.05,.05),"#8a4a22",k=.001,e=(45,0,14))
    return c
@m("bear",2.4,"slam")
def _(H):
    c,y,hy,hz=quad("bear",dict(skin="#4a2e1c",eye="#8aff3a"),2.1,1.75,.55,head=.34,muzzle=.26,neck=.22,tail=.14,width=.36,paw=.17); ears(c,hy,hz,.34,tall=.25)
    c.cap("body",(0,y+.3,-.6),(0,y+.2,-.2),.38,.3,"skin",.12,bump=1.4)
    c.ball("head",(-.2,hy+.04,hz-.38),(.16,.2,.14),"#d8ccb0",mat="skin",sub=2,rough=.15); c.ball("head",(-.16,hy+.12,hz-.5),.055,"#8aff3a")
    for x in (-.07,.05): c.tube("jaw",[(x,hy-.26,hz-.55),(x,hy-.55-abs(x),hz-.55)],.028,"#7aff2a",mat="glow")
    return c
@m("snake",.6,"spit",ranged=True)
def _(H):
    c=new("snake",dict(skin="#c8a858",eye="#ff2a1a",dia="#1c1408")); c.joint("body","root",(0,.1,-.2))
    body(c,(0,.11,-.35),(0,.1,-.2),.095,.095)
    prev="body"; pts=[(0,-.2),(.07,.05),(.02,.3),(-.11,.52),(-.07,.76),(.08,.96),(.1,1.18),(0,1.36)]
    for i in range(len(pts)-1):
        (x0,z0),(x1,z1)=pts[i],pts[i+1]; n=c.joint(f"seg_{i}",prev,(x0,.09,z0)); r=.095-.009*i
        c.cap(n,(x0,r,z0),(x1,r*.9,z1),r,r*.9,"skin",.02,bump=.3); c.box(n,((x0+x1)/2,r*1.95,(z0+z1)/2),(r*.55,r*.22,r*.55),"dia",e=(0,45,0),k=.001); prev=n
    c.joint("neck","body",(0,.12,-.35)); c.cap("neck",(0,.11,-.36),(0,.42,-.45),.085,.07,"skin",.02,bump=.3)
    for _,k in SIDES: c.cap("neck",(0,.3,-.41),(k*.17,.42,-.44),.075,.03,"skin",.02,bump=.3)
    c.joint("head","neck",(0,.48,-.47)); c.cap("head",(0,.51,-.47),(0,.49,-.62),.085,.055,"skin",.02,bump=.2); eyes(c,.56,-.6,.055,.022)
    c.joint("jaw","head",(0,.45,-.48)); c.cap("jaw",(0,.43,-.49),(0,.41,-.6),.05,.032,"#e8d8a0",.008,bump=.1); teeth(c,"head",.465,-.62,.035,2,.07)
    c.tube("jaw",[(0,.45,-.62),(0,.43,-.74),(.03,.45,-.78)],.012,"#d81a3a",r1=.008)
    return c
@m("scorpion",.9,"spit",ranged=True)
def _(H):
    c=new("scorpion",dict(skin="#8a4a12",shell="#6a3608",eye="#ff3a1a")); c.joint("body","root",(0,.28,0))
    body(c,(0,.28,-.2),(0,.27,.22),.17,.15); 
    for i in range(3): c.box("body",(0,.42,-.16+i*.16),(.15-.01*i,.02,.065),"shell",r=.015,k=.01)
    c.joint("head","body",(0,.28,-.3)); c.cap("head",(0,.28,-.3),(0,.27,-.38),.13,.1,"shell",.02); eyes(c,.36,-.45,.05,.022)
    legs6(c,.26,-.12,.11,.42,4,.033,"shell",.14,.13,.1)
    for sd,k in SIDES:
        n=c.joint(f"wing_claw_{sd}","body",(k*.13,.27,-.28)) and f"claw_{sd}"
        c.joints.pop(f"wing_claw_{sd}"); n=c.joint(f"bit_claw_{sd}","body",(k*.13,.27,-.28))
        c.cap(n,(k*.13,.27,-.28),(k*.38,.3,-.4),.05,.045,"skin",.012); c.cap(n,(k*.38,.3,-.4),(k*.34,.3,-.6),.055,.09,"shell",.015)
        for d in (-1,1): c.tube(n,[(k*(.34+d*.06),.3,-.64),(k*(.34+d*.1),.3,-.76),(k*(.34+d*.015),.3,-.86)],.042,"#4a2404","#1a0e04")
    prev="body"; pts=[(.28,.24),(.36,.46),(.62,.52),(.83,.36),(.9,.12),(.93,-.08)]
    for i in range(len(pts)-1):
        (y0,z0),(y1,z1)=pts[i],pts[i+1]; n=c.joint(f"seg_{i}",prev,(0,y0,z0)); c.cap(n,(0,y0,z0),(0,y1,z1),.085-.008*i,.078-.008*i,"shell",.008,bump=.3); prev=n
    c.ball(prev,(0,.93,-.14),.08,"#c03aff",rough=.15); c.tube(prev,[(0,.9,-.2),(0,.8,-.3),(0,.7,-.3)],.035,"#c03aff",mat="glow")
    return c
# ---- F. desert and coast
@m("sand-burrower",1.0,"burrow")
def _(H):
    c=new("sand-burrower",dict(skin="#c8a070",ring="#8a6238",eye="#ff5a1a")); c.joint("body","root",(0,.2,.1))
    body(c,(0,.2,0),(0,.2,.25),.2,.21)
    prev="body"
    for i in range(5):
        z=.25+i*.24; n=c.joint(f"seg_{i}",prev,(0,.18,z)); r=.2-.028*i; c.cap(n,(0,r,z),(0,r*.9,z+.24),r,r*.9,"skin",.02); c.cap(n,(0,r,z),(0,r,z+.05),r*1.12,r*1.12,"ring",.004); prev=n
    c.joint("neck","body",(0,.25,-.05)); c.cap("neck",(0,.25,0),(0,.5,-.3),.2,.22,"skin",.05); c.cap("neck",(0,.38,-.15),(0,.42,-.18),.235,.235,"ring",.004)
    c.joint("head","neck",(0,.55,-.38)); c.cap("head",(0,.54,-.33),(0,.64,-.55),.23,.27,"skin",.03); c.cap("head",(0,.64,-.55),(0,.72,-.75),.19,.2,"#2a0606",.008,sub=True)
    c.ball("head",(0,.645,-.57),(.17,.17,.07),"#4a0a0a",mat="skin")
    for rr,n,L in ((.21,14,.1),(.15,10,.08),(.09,7,.06)):
        for i in range(n):
            a=2*math.pi*i/n; p=A(rr*math.sin(a),.66+rr*math.cos(a),-.66+(.21-rr)*.6); c.tube("head",[p,p+A(-math.sin(a)*L*.5,-math.cos(a)*L*.5,-L*.7)],.028,"#e8d8b0","#fff8e4",n=2,seg=4)
    return c
@m("dune-crawler",.7,"burrow")
def _(H):
    c=new("dune-crawler",dict(skin="#c8a86a",shell="#b89050",eye="#ff5a1a")); c.joint("body","root",(0,.18,0))
    c.ball("body",(0,.2,.02),(.5,.16,.56),"shell",mat="skin",sub=4); body(c,(0,.17,-.2),(0,.17,.25),.14,.15,"skin")
    for i in range(4): c.tube("body",[(-.44,.24,-.25+i*.18),(-.2,.36,-.27+i*.18),(.2,.36,-.27+i*.18),(.44,.24,-.25+i*.18)],.022,"#8a6a34",r1=.022,n=4,seg=4)
    c.joint("head","body",(0,.18,-.45)); c.cap("head",(0,.18,-.45),(0,.17,-.62),.13,.09,"shell",.02); eyes(c,.26,-.67,.06,.028)
    for _,k in SIDES:
        c.tube("head",[(k*.05,.27,-.58),(k*.18,.55,-.66),(k*.3,.62,-.8)],.022,"#3a2a14",r1=.008)
        c.tube("head",[(k*.08,.13,-.68),(k*.16,.1,-.8),(k*.03,.1,-.88)],.04,"#5a3a18","#e8d8b0")
    legs6(c,.14,-.25,.22,.42,3,.04,"shell",.08,.32,.12)
    return c
@m("vulture",.9,"pounce",fly=True)
def _(H):
    c=new("vulture",dict(skin="#2a2226",head="#e89890",eye="#ffcc22")); c.joint("body","root",(0,.55,0))
    body(c,(0,.55,-.12),(0,.5,.22),.19,.13)
    c.joint("neck","body",(0,.66,-.18)); c.cap("neck",(0,.64,-.16),(0,.86,-.27),.06,.05,"head",.02)
    for i in range(12): a=2*math.pi*i/12; c.tube("neck",[(.09*math.sin(a),.66,-.17+.09*math.cos(a)),(.16*math.sin(a),.6+.03*(i%2),-.17+.16*math.cos(a))],.04,"#e8e0d0",n=2,seg=4)
    c.joint("head","neck",(0,.88,-.28)); c.cap("head",(0,.9,-.28),(0,.89,-.34),.085,.07,"head",.02); eyes(c,.94,-.4,.055,.022)
    c.tube("head",[(0,.89,-.4),(0,.86,-.52),(0,.78,-.54)],.05,"#c8b060","#2a2018")
    for sd,k in SIDES:
        w=c.joint(f"wing_{sd}","body",(k*.14,.66,-.02)); top=[(k*.14,.68,-.08),(k*.45,.86,-.08),(k*.82,.82,.0),(k*1.15,.7,.08)]
        c.tube(w,top,.05,"skin",r1=.015); c.strip(w,top,[(k*.14,.5,.18),(k*.45,.45,.26),(k*.82,.46,.3),(k*1.12,.52,.3)],"#17141a",n=6,ragged=.09,mat="skin")
        l=c.joint(f"leg_{sd}","body",(k*.09,.42,.08)); c.cap(l,(k*.09,.42,.08),(k*.11,.04,.06),.035,.025,"#c89a40",.01)
        for dx in (-.05,0,.05): c.tube(l,[(k*.11+dx,.04,.04),(k*.11+dx*1.6,.01,-.08)],.022,"#c89a40","#2a2018",n=2,seg=4)
    for x in (-.08,0,.08): c.strip("body",[(x-.04,.55,.22),(x+.04,.55,.22)],[(x*1.8-.05,.4,.55),(x*1.8+.05,.4,.55)],"#17141a",n=4,mat="skin")
    return c
@m("giant-crab",1.1,"slam")
def _(H):
    c=new("giant-crab",dict(skin="#c83c14",shell="#a82808",eye="#ffe23a")); c.joint("body","root",(0,.52,0))
    c.ball("body",(0,.6,.05),(.66,.26,.42),"shell",mat="skin",sub=4); body(c,(-.3,.5,0),(.3,.5,0),.17,.17)
    for i,(x,y,z) in enumerate(((-.3,.84,.05),(.28,.85,.12),(0,.88,-.04),(-.1,.85,.24),(.45,.76,-.05),(-.48,.74,.1))): c.rock("body",(x,y,z),.06,"#e86a2a",sub=1)
    c.joint("head","body",(0,.58,-.36)); c.box("head",(0,.5,-.38),(.2,.07,.05),"skin",r=.04)
    for _,k in SIDES: c.tube("head",[(k*.12,.66,-.36),(k*.15,.92,-.42)],.04,"skin",r1=.035); c.ball("head",(k*.15,.96,-.43),.065,"eye",sub=2)
    for sd,k,s in (("right",1,1.55),("left",-1,.8)):
        n=c.joint(f"bit_claw_{sd}","body",(k*.4,.52,-.25)); c.cap(n,(k*.4,.52,-.25),(k*.72,.6,-.34),.08,.07,"skin",.02); e=A(k*.74,.6,-.38)
        c.cap(n,e,e+A(-k*.04,0,-.18*s),.09*s,.13*s,"shell",.02)
        for d in (-1,1):
            b=e+A(-k*.04,d*.07*s,-.22*s); c.tube(n,[b,b+A(0,d*.07*s,-.18*s),b+A(0,-d*.04*s,-.32*s)],.065*s,"shell","#f0d8b0")
    legs6(c,.45,-.1,.17,.55,3,.05,"skin",.22,.42,.14)
    return c
@m("jellyfish-floater",1.2,"pulse",fly=True,ranged=True)
def _(H):
    c=new("jellyfish-floater",dict(skin="#e868b0",eye="#fff0ff")); c.joint("body","root",(0,1.25,0))
    c.ball("body",(0,1.4,0),(.46,.34,.46),"skin",mat="skin",sub=4); c.cap("body",(0,1.2,0),(0,1.22,0),.3,.3,"#7a2a6a",.01)
    c.ball("body",(0,1.34,-.4),(.13,.13,.09),"#8affff",rough=.2)
    for i in range(10):
        a=2*math.pi*i/10; x,z=.4*math.sin(a),.4*math.cos(a); c.ball("body",(x*1.02,1.2,z*1.02),.055,"#ffa8e0",mat="skin",sub=1)
    for i in range(8):
        a=2*math.pi*(i+.5)/8; x,z=.26*math.sin(a),.26*math.cos(a); n=c.joint(f"seg_{i}","body",(x,1.18,z))
        c.tube(n,[(x,1.18,z),(x*1.35,.85,z*1.35),(x*.9,.55,z*.9),(x*1.3,.25+(i%3)*.08,z*1.3)],.045,"#c84a98","#ffc0ea",r1=.015,n=5,seg=5)
        c.ball(n,(x*1.3,.25+(i%3)*.08,z*1.3),.035,"#8affff",sub=1)
    return c
# ---- H. machines
def machine(slug,pal): 
    p=dict(vein=pal.get("skin","#888888")); p.update(pal); c=new(slug,p); c.joint("body","root",(0,.0,0)); return c
def rotor(c,name,pos,r,col="#9aa0a8",parent="body"):
    x,y,z=pos; n=c.joint(name,parent,pos); c.tube(n,[(x,y-.05,z),(x,y+.02,z)],.025,"#22242a",r1=.025,mat="metal")
    for d in (A(1,0,0),A(-1,0,0),A(0,0,1),A(0,0,-1)): c.tube(n,[A(x,y+.02,z),A(x,y+.02,z)+d*r],.028,col,r1=.02,n=2,seg=4,mat="metal")
@m("drone",.9,"volley",fly=True,ranged=True)
def _(H):
    c=machine("drone",dict(skin="#22346a",eye="#3af0ff"))
    c.box("body",(0,1.0,0),(.2,.2,.2),"skin",r=.05,e=(45,0,45)); c.ball("body",(0,.76,-.04),(.11,.07,.11),"eye"); c.ball("body",(0,1.02,-.3),.075,"#ff3a3a")
    pts=[(.56*math.sin(a),1.0,.56*math.cos(a)) for a in np.linspace(0,2*math.pi,17)]; c.tube("body",pts,.035,"#3a4a8a",r1=.035,n=1,seg=6,mat="metal")
    for i,(x,z) in enumerate(((1,0),(-1,0),(0,1),(0,-1))):
        c.tube("body",[(x*.2,1.0,z*.2),(x*.56,1.0,z*.56)],.035,"#3a4a8a",r1=.03,mat="metal"); rotor(c,f"spin_{i}",(x*.56,1.1,z*.56),.2)
    return c
@m("scout-drone",.5,"scream",fly=True)
def _(H):
    c=machine("scout-drone",dict(skin="#e8ecf0",eye="#ff2a2a")); c.ball("body",(0,1.2,0),.22,"skin",mat="skin",sub=3)
    c.tube("body",[(0,1.2,-.17),(0,1.2,-.25)],.1,"#2a2c34",r1=.09,mat="metal"); c.ball("body",(0,1.2,-.27),(.065,.065,.03),"eye")
    c.tube("body",[(0,1.42,.02),(0,1.62,.05)],.012,"#2a2c34",r1=.012,mat="metal"); c.ball("body",(0,1.64,.05),.028,"eye")
    for i,(_,k) in enumerate(SIDES): c.tube("body",[(k*.2,1.2,0),(k*.34,1.22,0)],.03,"#8a9098",r1=.03,mat="metal"); rotor(c,f"spin_{i}",(k*.4,1.26,0),.14)
    return c
@m("bomber-drone",.9,"burst",fly=True,ranged=True)
def _(H):
    c=machine("bomber-drone",dict(skin="#1e2026",eye="#ff3a1a")); c.box("body",(0,1.3,0),(.22,.1,.22),"skin",r=.05)
    for i,(x,z) in enumerate(((1,1),(-1,1),(1,-1),(-1,-1))):
        c.tube("body",[(x*.15,1.3,z*.15),(x*.6,1.32,z*.6)],.06,"#2a2c34",r1=.045,mat="metal"); rotor(c,f"spin_{i}",(x*.62,1.42,z*.62),.26)
    eyes(c,1.33,-.23,.09,.035,bone="body")
    c.ball("body",(0,.98,0),(.17,.2,.24),"#4a5030",mat="metal",sub=3); 
    for z in (-.08,.08): c.tube("body",[(0,.98,z),(0,.98,z+.05)],.185,"#f0c81a",r1=.185,n=1,seg=12)
    c.tube("body",[(0,.98,.24),(0,.98,.34)],.03,"#2a2c34",r1=.09,mat="metal")
    return c
@m("sentry-turret",1.0,"volley",ranged=True)
def _(H):
    c=machine("sentry-turret",dict(skin="#4a5a34",eye="#ff2a1a")); c.tube("body",[(0,.0,0),(0,.01,0)],.001,"#000000")
    for x,z in ((0,-1),(.87,.5),(-.87,.5)): c.tube("body",[(0,.55,0),(x*.45,.02,z*.45)],.038,"#3a3c42",r1=.032,mat="metal"); c.box("body",(x*.45,.025,z*.45),(.07,.022,.07),"#22242a",k=.001)
    n=c.joint("head","body",(0,.66,0)); c.box(n,(0,.72,0),(.15,.12,.19),"skin",r=.03); c.box(n,(.23,.7,.03),(.08,.1,.12),"#5a6a2a",r=.015)
    c.tube(n,[(0,.75,-.18),(0,.75,-.62)],.045,"#2a2c34",r1=.045,mat="metal"); c.tube(n,[(0,.75,-.55),(0,.75,-.66)],.065,"#3a3c42",r1=.065,n=1,mat="metal")
    c.ball(n,(-.09,.88,-.04),.045,"eye"); c.ball(n,(.07,.78,-.2),(.04,.04,.02),"#5ae8ff")
    return c
@m("crawler-mine",.4,"burst")
def _(H):
    c=machine("crawler-mine",dict(skin="#22242a",eye="#ff2a1a")); c.ball("body",(0,.22,0),(.26,.1,.26),"skin",mat="metal",sub=3); c.ball("body",(0,.34,0),.065,"eye")
    for i in range(8): a=2*math.pi*i/8; c.box("body",(.19*math.sin(a),.28,.19*math.cos(a)),(.025,.02,.025),"#e8a81a",k=.001)
    for i in range(6):
        a=2*math.pi*(i+.5)/6; x,z=math.sin(a),math.cos(a); n=c.joint(f"leg_{i}","body",(x*.22,.2,z*.22))
        c.tube(n,[(x*.22,.2,z*.22),(x*.4,.32,z*.4)],.03,"#8a9098",r1=.024,mat="metal"); c.tube(n,[(x*.4,.32,z*.4),(x*.52,.0,z*.52)],.026,"#8a9098",r1=.008,mat="metal")
    return c
@m("gun-walker",1.6,"volley",ranged=True)
def _(H):
    c=machine("gun-walker",dict(skin="#5a6434",eye="#ffb01a")); c.box("body",(0,.95,.05),(.34,.2,.44),"skin",r=.08)
    n=c.joint("head","body",(0,1.25,-.1)); c.box(n,(0,1.28,-.1),(.2,.13,.22),"#4a5228",r=.05); c.ball(n,(.1,1.34,-.32),(.05,.04,.02),"eye")
    for i in range(6): a=2*math.pi*i/6; x,y=.085*math.sin(a),1.24+.085*math.cos(a); c.tube(n,[(x,y,-.3),(x,y,-.86)],.03,"#3a3c42",r1=.028,n=1,mat="metal")
    for z in (-.45,-.8): c.tube(n,[(0,1.24,z),(0,1.24,z-.04)],.12,"#6a6e76",r1=.12,n=1,seg=10,mat="metal")
    for i,(end,z) in enumerate((("f",-.28),("b",.38))):
        for sd,k in SIDES:
            l=c.joint(f"leg_{end}_{sd}","body",(k*.32,.9,z)); knee=(k*.62,1.05,z*1.4); foot=(k*.66,.04,z*1.7)
            c.tube(l,[(k*.32,.9,z),knee],.085,"#4a5228",r1=.07,mat="metal"); c.tube(l,[knee,foot],.065,"#6a6e76",r1=.045,mat="metal"); c.box(l,(foot[0],.04,foot[2]),(.09,.04,.11),"#2a2c30",k=.001); c.ball(l,knee,.085,"#3a3c42",mat="metal")
    return c
@m("repair-bot",.9,"heal")
def _(H):
    c=machine("repair-bot",dict(skin="#e8b818",eye="#5affd0")); c.box("body",(0,.45,0),(.24,.2,.22),"skin",r=.05)
    for _,k in SIDES:
        c.box("body",(k*.28,.14,0),(.075,.14,.34),"#2a2c30",r=.11)
        for z in (-.22,0,.22): c.ball("body",(k*.36,.14,z),(.02,.07,.07),"#8a9098",mat="metal")
    n=c.joint("head","body",(0,.66,0)); c.box(n,(0,.74,-.02),(.17,.11,.13),"#c89a10",r=.04); eyes(c,.75,-.16,.065,.045,bone="head")
    c.tube(n,[(0,.85,.05),(0,1.02,.08)],.012,"#2a2c30",r1=.012); c.ball(n,(0,1.04,.08),.03,"#ff3a1a")
    for sd,k in SIDES:
        a=c.joint(f"arm_upper_{sd}","body",(k*.27,.52,-.02)); c.tube(a,[(k*.27,.52,-.02),(k*.44,.46,-.16),(k*.3,.44,-.4)],.033,"#8a9098",r1=.028,mat="metal")
        if k>0: c.tube(a,[(k*.3,.44,-.4),(k*.3,.44,-.5)],.05,"#3a3c42",r1=.028,mat="metal"); c.ball(a,(k*.3,.44,-.56),.05,"#8ad8ff",rough=.5)
        else: 
            for d in (-.04,.04): c.tube(a,[(k*.3,.44,-.4),(k*.3+d,.44,-.49),(k*.3+d*.3,.44,-.56)],.022,"#5a5e66",r1=.014,mat="metal")
    return c
@m("saw-bot",.8,"spin")
def _(H):
    c=machine("saw-bot",dict(skin="#b81818",eye="#ffe21a")); c.ball("body",(0,.36,0),(.34,.19,.34),"skin",mat="skin",sub=3); eyes(c,.44,-.3,.09,.045,bone="body")
    c.tube("body",[(0,.5,0),(0,.66,0)],.06,"#2a2c30",r1=.05,mat="metal"); c.ball("body",(0,.7,0),.05,"eye")
    for x,z in ((1,1),(-1,1),(1,-1),(-1,-1)): c.ball("body",(x*.2,.08,z*.2),.085,"#22242a",mat="metal")
    n=c.joint("spin_saw","body",(0,.26,0))
    pts=[(.55*math.sin(a),.26,.55*math.cos(a)) for a in np.linspace(0,2*math.pi,25)]; c.tube(n,pts,.042,"#c8ccd4",r1=.042,n=1,seg=5,mat="metal")
    for i in range(4): a=math.pi/2*i; c.tube(n,[(0,.26,0),(.55*math.sin(a),.26,.55*math.cos(a))],.035,"#8a9098",r1=.035,n=1,mat="metal")
    for i in range(18): a=2*math.pi*i/18; c.tube(n,[(.56*math.sin(a),.26,.56*math.cos(a)),(.72*math.sin(a+.22),.26,.72*math.cos(a+.22))],.045,"#e8ecf0",n=1,seg=4,mat="metal")
    return c
@m("mortar-unit",1.4,"volley",ranged=True)
def _(H):
    c=machine("mortar-unit",dict(skin="#34462c",eye="#ff8a1a")); c.box("body",(0,.12,0),(.5,.1,.46),"skin",r=.04)
    for x,z in ((1,1),(-1,1),(1,-1),(-1,-1)): c.box("body",(x*.48,.07,z*.44),(.11,.07,.11),"#22241e",r=.03); c.ball("body",(x*.48,.16,z*.44),.035,"#c8ccd4",mat="metal")
    n=c.joint("head","body",(0,.3,.08)); c.tube(n,[(0,.25,.1),(0,1.15,-.22)],.2,"#46583a",r1=.18,n=2,seg=12,mat="metal")
    for y,z in ((.5,.01),(1.12,-.21)): c.tube(n,[(0,y,z),(0,y+.09,z-.032)],.23,"#2a3424",r1=.23,n=1,seg=12,mat="metal")
    c.ball(n,(0,1.2,-.24),(.11,.03,.11),"eye")
    for _,k in SIDES: c.tube("body",[(k*.4,.16,-.3),(k*.17,.72,-.1)],.035,"#5a5e66",r1=.035,mat="metal")
    c.box("body",(-.33,.34,.22),(.12,.13,.13),"#5a6a2a",r=.02); c.tube("body",[(-.4,.45,.3),(-.42,1.35,.32)],.013,"#2a2c30",r1=.01,mat="metal"); c.ball("body",(-.42,1.37,.32),.03,"#ff2a1a")
    return c
@m("war-mech",4.5,"volley",ranged=True)
def _(H):
    c=machine("war-mech",dict(skin="#6a7040",dark="#2c2e28",eye="#ffb01a"))
    c.box("body",(0,2.45,0),(.55,.25,.45),"dark",r=.1)
    n=c.joint("head","body",(0,2.9,0)); c.box(n,(0,3.25,0),(.85,.55,.75),"skin",r=.22); c.box(n,(0,3.35,-.72),(.5,.3,.12),"#1a4a5a",r=.1); c.box(n,(0,3.42,-.85),(.4,.09,.01),"#6ae8ff",k=.001)
    for y in (2.92,): c.box(n,(0,y,-.62),(.6,.07,.2),"#e8b81a",r=.04)
    for x in (-.4,.4): c.tube(n,[(x,3.75,.3),(x*1.1,4.25,.45)],.06,"#3a3c42",r1=.035,mat="metal"); c.ball(n,(x*1.1,4.3,.45),.09,"#ff2a1a")
    for sd,k in SIDES:
        c.box(n,(k*1.18,3.55,0),(.3,.36,.55),"#545a32",r=.08)
        for dx in (-.14,.14):
            for dy in (-.17,.17): c.ball(n,(k*1.18+dx,3.55+dy,-.56),(.1,.1,.05),"#c81a10",mat="skin")
        a=c.joint(f"arm_upper_{sd}","body",(k*.85,2.95,-.05)); c.tube(a,[(k*.85,2.95,-.05),(k*1.25,2.6,-.1)],.14,"#3a3c42",r1=.12,mat="metal"); c.box(a,(k*1.3,2.45,-.35),(.18,.18,.42),"dark",r=.06)
        for dx,dy in ((-.07,0),(.07,0),(0,.09)): c.tube(a,[(k*1.3+dx,2.45+dy,-.7),(k*1.3+dx,2.45+dy,-1.45)],.055,"#8a9098",r1=.055,n=1,mat="metal")
        l=c.joint(f"leg_{sd}","body",(k*.55,2.35,0)); knee=(k*.85,1.45,-.55); ankle=(k*.95,.45,.25)
        c.tube(l,[(k*.55,2.35,0),knee],.24,"skin",r1=.19,n=2,seg=10,mat="skin"); c.ball(l,knee,.26,"#3a3c42",mat="metal",sub=2); c.tube(l,[knee,ankle],.17,"#545a32",r1=.14,n=2,seg=10); c.tube(l,[ankle,(k*.95,.14,0)],.13,"#3a3c42",r1=.13,mat="metal")
        c.box(l,(k*.95,.13,-.1),(.34,.13,.52),"dark",r=.06)
        for dx in (-.2,.2): c.box(l,(k*.95+dx,.09,-.68),(.1,.09,.14),"#8a9098",r=.03,k=.001)
    return c
# ---- I. specials
@m("smoke-wraith",1.8,"spin",fly=True)
def _(H):
    c=new("smoke-wraith",dict(skin="#3a3a46",dk="#22222c",eye="#c05aff")); c.joint("body","root",(0,1.05,0))
    body(c,(0,1.05,0),(0,1.4,-.05),.18,.24,bump=1.6)
    prev="body"
    for i,(y0,y1,z0,z1,r) in enumerate(((1.05,.75,0,.08,.17),(.75,.45,.08,.2,.12),(.45,.15,.2,.14,.07))):
        n=c.joint(f"seg_{i}",prev,(0,y0,z0)); c.cap(n,(0,y0,z0),(0,y1,z1),r,r*.7,"skin" if i<1 else "dk",.06,bump=1.6); prev=n
    for i,(x,y,z,r) in enumerate(((-.2,1.15,.1,.11),(.22,1.02,.06,.09),(.05,.7,.22,.1),(-.14,.55,.1,.07),(.16,.35,.25,.06),(0,1.3,.22,.13))): c.ball(f"seg_{min(2,int((1.2-y)*3))}" if y<1 else "body",(x,y,z),r,"#4a4a58",mat="skin",rough=.45)
    c.joint("head","body",(0,1.55,-.08)); c.cap("head",(0,1.62,-.08),(0,1.66,-.1),.15,.13,"skin",.03,bump=1.2); eyes(c,1.64,-.24,.062,.035)
    for sd,k in SIDES:
        a=c.joint(f"arm_upper_{sd}","body",(k*.2,1.42,-.05)); c.cap(a,(k*.2,1.42,-.05),(k*.42,1.2,-.15),.075,.05,"dk",.02); c.cap(a,(k*.42,1.2,-.15),(k*.48,1.02,-.42),.048,.038,"dk",.015)
        for d in (-.06,0,.06): c.tube(a,[(k*.48,1.02,-.42),(k*.5+d,.96,-.55),(k*.5+d*1.5,.82,-.6)],.024,"#14141c","#a8a0c0")
    return c
@m("mimic",1.0,"lunge")
def _(H):
    c=new("mimic",dict(skin="#7a4a22",eye="#ffd21a",gold="#d8a82a")); c.joint("body","root",(0,.3,0))
    c.box("body",(0,.36,0),(.48,.2,.34),"skin",r=.04)
    for x in (-.32,0,.32): c.box("body",(x,.36,0),(.04,.215,.355),"gold",r=.01,k=.001)
    c.box("body",(0,.55,0),(.42,.03,.28),"#3a0a14",k=.001)
    j=c.joint("jaw","body",(0,.58,.32))  # the lid
    c.box(j,(0,.82,.06),(.48,.11,.34),"skin",r=.09,e=(22,0,0))
    for x in (-.32,0,.32): c.box(j,(x,.83,.06),(.04,.125,.355),"gold",r=.08,e=(22,0,0),k=.001)
    c.box(j,(0,.855,-.3),(.075,.075,.02),"gold",r=.01,e=(22,0,0),k=.001)
    for i in range(8):
        x=-.4+i*.115; c.tube("body",[(x,.56,-.31),(x,.68,-.34)],.04,"#e8e0c8","#fff8e8",n=2,seg=4); c.tube(j,[(x+.03,.72,-.3),(x+.03,.59,-.33)],.04,"#e8e0c8","#fff8e8",n=2,seg=4)
    c.tube("body",[(0,.56,-.1),(.05,.58,-.42),(-.02,.42,-.55),(.1,.2,-.62)],.1,"#a838c8",r1=.045,n=5)
    eyes(c,.9,-.29,.2,.065,bone="jaw")
    for i,(x,z) in enumerate(((.38,-.24),(-.38,-.24),(.38,.24),(-.38,.24))):
        n=c.joint(f"leg_{i}","body",(x,.2,z)); c.cap(n,(x,.2,z),(x*1.25,.05,z*1.2),.085,.075,"#5a3418",.02)
        for d in (-.05,.05): c.tube(n,[(x*1.25+d,.05,z*1.2-.05),(x*1.25+d,.01,z*1.2-.17)],.03,"#1c1612","#e8dcc0",n=2,seg=4)
    return c
# ---- J. newcomers
@m("bat-swarm",1.0,"spin",fly=True)
def _(H):
    c=new("bat-swarm",dict(skin="#3a1c30",eye="#ff3a5a")); c.joint("body","root",(0,1.5,0))
    for i,(x,y,z) in enumerate(((0,1.5,-.45),(-.55,1.8,-.1),(.56,1.75,-.05),(-.42,1.2,-.15),(.44,1.18,.1),(0,2.05,.1),(-.66,1.48,.3),(.68,1.45,.35),(.06,1.55,.45),(.2,1.9,.55))):
        b=c.joint(f"bit_{i}","body",(x,y,z)); c.cap(b,(x,y,z-.02),(x,y,z+.05),.065,.05,"skin",.01,bump=.4)
        for k in (1,-1): c.tube(b,[(x+k*.04,y+.05,z-.02),(x+k*.07,y+.14,z-.02)],.03,"skin",n=2,seg=4); c.ball(b,(x+k*.032,y+.015,z-.085),.018,"eye",sub=1)
        for sd,k in SIDES:
            w=c.joint(f"wing_{i}_{sd}",b,(x+k*.05,y,z)); c.strip(w,[(x+k*.05,y+.02,z-.05),(x+k*.17,y+.09,z-.04),(x+k*.3,y+.06,z+.02)],[(x+k*.05,y-.02,z+.06),(x+k*.17,y-.02,z+.1),(x+k*.29,y,z+.09)],"#6a2a52",n=4,ragged=.05,mat="skin")
    return c
@m("giant-toad",1.1,"pounce")
def _(H):
    c=new("giant-toad",dict(skin="#4e7a2c",belly="#cfc878",eye="#ffb01a")); c.joint("body","root",(0,.45,.1))
    body(c,(0,.5,-.1),(0,.45,.35),.4,.34,bump=1.2); body(c,(0,.3,-.2),(0,.28,.2),.3,.28,"belly",bump=.4)
    r=np.random.default_rng(8)
    for x,y,z in ((-.2,.88,.0),(.18,.86,.12),(0,.86,.28),(-.24,.74,.36),(.26,.76,.3),(-.05,.9,-.1),(.3,.78,-.02),(-.32,.72,.1)): c.rock("body",(x,y,z),.065,"#2f4a1c" if x>0 else "#8ad82a",sub=1)
    c.joint("head","body",(0,.65,-.35)); c.cap("head",(-.16,.66,-.45),(.16,.66,-.45),.2,.2,"skin",.08); c.cap("head",(0,.7,-.4),(0,.62,-.62),.22,.16,"skin",.06)
    for _,k in SIDES: c.cap("head",(k*.22,.86,-.46),(k*.23,.9,-.46),.115,.11,"skin",.02); c.ball("head",(k*.23,.92,-.565),(.075,.06,.03),"eye"); c.box("head",(k*.23,.92,-.6),(.012,.045,.008),"#141008",k=.001)
    c.joint("jaw","head",(0,.52,-.35)); c.cap("jaw",(-.13,.44,-.5),(.13,.44,-.5),.17,.17,"belly",.05); c.box("head",(0,.57,-.72),(.22,.015,.02),"#3a0a0a",k=.001)
    c.tube("jaw",[(0,.55,-.66),(.03,.5,-.82),(-.02,.36,-.86)],.055,"#e8506a",r1=.035)
    for sd,k in SIDES:
        f=c.joint(f"leg_f_{sd}","body",(k*.32,.42,-.3)); c.cap(f,(k*.32,.45,-.3),(k*.46,.05,-.42),.12,.075,"skin",.03)
        h=c.joint(f"leg_b_{sd}","body",(k*.3,.4,.3)); c.cap(h,(k*.3,.42,.28),(k*.62,.42,.14),.17,.1,"skin",.03); c.cap(h,(k*.62,.42,.14),(k*.56,.08,.42),.09,.065,"skin",.02); c.cap(h,(k*.56,.06,.4),(k*.66,.05,.08),.06,.05,"skin",.02)
        for n,x,z in ((f,k*.46,-.46),(h,k*.66,.04)):
            for dx in (-.09,0,.09): c.tube(n,[(x,.05,z),(x+dx,.02,z-.17)],.035,"#4e7a2c","#c8b85a",n=2,seg=4)
    return c
@m("giant-centipede",.7,"spit",ranged=True)
def _(H):
    c=new("giant-centipede",dict(skin="#8a2410",leg="#d8a020",eye="#c8ff3a")); c.joint("body","root",(0,.24,-.5))
    body(c,(0,.27,-.62),(0,.26,-.48),.16,.17,bump=.3)
    c.joint("head","body",(0,.3,-.72)); c.cap("head",(0,.33,-.76),(0,.32,-.9),.16,.12,"skin",.02,bump=.3); eyes(c,.42,-1.0,.08,.035)
    for _,k in SIDES:
        c.tube("head",[(k*.07,.42,-.95),(k*.2,.62,-1.08),(k*.34,.6,-1.25)],.022,"#c85a1a",r1=.006)
        c.tube("head",[(k*.12,.27,-.95),(k*.26,.24,-1.12),(k*.07,.23,-1.24)],.05,"#d8ccb0","#1a0e04")
    prev="body"
    for i in range(9):
        z=-.38+i*.19; n=c.joint(f"seg_{i}",prev,(0,.25,z-.09)); w=.17-.008*i; c.cap(n,(0,.25,z-.07),(0,.25,z+.07),w,w*.95,"skin",.02,bump=.3); prev=n
        for sd,k in SIDES:
            l=c.joint(f"leg_{i}_{sd}",n,(k*w*.8,.22,z)); c.tube(l,[(k*w*.8,.24,z),(k*(w+.17),.3,z)],.033,"leg",r1=.026); c.tube(l,[(k*(w+.17),.3,z),(k*(w+.25),.0,z)],.028,"leg",r1=.012)
    for _,k in SIDES: c.tube(prev,[(k*.06,.26,1.2),(k*.16,.32,1.48)],.04,"leg","#f8e0a0")
    return c
@m("plague-stag",2.2,"howl")
def _(H):
    c,y,hy,hz=quad("plague-stag",dict(skin="#6a5a48",eye="#6affb0",bone="#d8ccb0"),1.45,1.4,.29,head=.17,muzzle=.24,neck=.55,tail=.18,width=.2,paw=.075)
    c.prims=[p[:6]+("bone",)+p[7:] if p[0]=="cap" and p[1] in("head","jaw") else p for p in c.prims]
    ribs(c,y,.29,5,-.05,.085,(1,))
    for _,k in SIDES:
        base=A(k*.11,hy+.14,hz-.02)
        for pts,r in ((((0,0,0),(.2,.25,.05),(.28,.55,.0),(.22,.78,-.08)),.05),(((.2,.25,.05),(.45,.35,-.05),(.52,.5,-.12)),.035),(((.26,.48,.02),(.45,.68,.1),(.44,.82,.12)),.032),(((.1,.16,0),(.12,.3,-.22),(.1,.42,-.28)),.032)):
            c.tube("head",[base+A(k*p[0],p[1],p[2]) for p in pts],r,"#c8b890","#f4ead0")
        for p in ((.22,.82,-.08),(.52,.54,-.12),(.44,.86,.12)): c.ball("head",base+A(k*p[0],p[1],p[2]),(.045,.07,.045),"#6affb0",rough=.35)
        c.strip("head",[base+A(k*.22,.3,.04),base+A(k*.34,.32,0)],[base+A(k*.22,.06,.05),base+A(k*.34,.0,0)],"#4a7a2a",n=4,ragged=.06)
    return c
@m("giant-wasp",.8,"spit",fly=True,ranged=True)
def _(H):
    c=new("giant-wasp",dict(skin="#c8860e",dk="#1c1408",eye="#ff2a1a")); c.joint("body","root",(0,1.2,0))
    body(c,(0,1.22,-.1),(0,1.2,.08),.15,.15,bump=.4)
    c.joint("head","body",(0,1.24,-.24)); c.cap("head",(0,1.25,-.28),(0,1.24,-.33),.13,.11,"skin",.02,bump=.3)
    for _,k in SIDES:
        c.ball("head",(k*.1,1.29,-.4),(.065,.085,.045),"eye"); c.tube("head",[(k*.05,1.37,-.36),(k*.14,1.55,-.45),(k*.22,1.55,-.6)],.02,"#1c1408",r1=.012)
        c.tube("head",[(k*.06,1.16,-.38),(k*.1,1.11,-.48),(k*.01,1.09,-.52)],.035,"#3a2a0a","#d8ccb0")
    c.joint("seg_tail","body",(0,1.2,.14))
    for i,(y,z,r) in enumerate(((1.17,.26,.13),(1.11,.38,.18),(1.04,.5,.18),(.96,.61,.14),(.9,.69,.09))): c.cap("seg_tail",(0,y,z),(0,y-.04,z+.06),r,r,"dk" if i%2 else "skin",.008,bump=.2)
    c.tube("seg_tail",[(0,.86,.76),(0,.74,.86),(0,.6,.84)],.04,"#e8e0c8",r1=.008); c.ball("seg_tail",(0,.58,.83),.035,"#9dff3a")
    for sd,k in SIDES:
        for j,(z,L,w) in enumerate(((-.05,.72,.13),(.09,.55,.1))):
            n=c.joint(f"wing_{sd}_{j}","body",(k*.1,1.33,z)); c.strip(n,[(k*.1,1.34,z-.04),(k*(.1+L*.5),1.46,z-.02),(k*(.1+L),1.45,z+.1)],[(k*.1,1.33,z+.05),(k*(.1+L*.5),1.42,z+w+.08),(k*(.1+L),1.42,z+.2)],"#b8dce8",n=4,ragged=0,mat="skin")
        for i,z in enumerate((-.1,.0,.1)):
            l=c.joint(f"leg_{i}_{sd}","body",(k*.1,1.12,z)); c.tube(l,[(k*.1,1.12,z),(k*.28,1.04,z+(i-1)*.12),(k*.3,.78,z+(i-1)*.18)],.028,"dk",r1=.012)
    return c
