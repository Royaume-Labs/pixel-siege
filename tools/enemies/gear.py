"""Human-shaped monsters: a lean biped base plus clothes, headwear and hand-held gear."""
import math,numpy as np
from biped import biped,SIDES
from kit import A

def human(slug,H,skin="#8d9a82",shirt="#8a8478",pants="#3a4050",shoe="#2a201a",eye="#ffd23a",sleeves=True,dead=True,pal=None,**kw):
    """zombie (dead=True) or armed survivor"""
    p=dict(skin=skin,shirt=shirt,pants=pants,shoe=shoe,eye=eye,vein="#6a2420",blood="#5a0e0c")
    if not dead: p["vein"]=skin
    p.update(pal or {})
    o=dict(hunch=.075 if dead else .02,sx=.13,hx=.06,bulk=.7,arm=.9,hip=.48,chest=.67,neck=.80,legs="flat",reach=.17,spread=.06,
           head=.072,muzzle=.12,claws=False,feet_claws=False,jaw=dead,eyes=True,abs_=False,torso="shirt",upper="shirt" if sleeves else "skin",
           lower="skin",thigh="pants",shin="pants",boot="shoe")
    o.update(kw)
    c=biped(slug,H,p,**o)
    c.prims=[x[:6]+("skin",)+x[7:] if x[0]=="cap" and x[1] in("neck","head","jaw") and x[6]=="shirt" else x for x in c.prims]
    # at monster scale carved sockets read as a black band: paint two eyes on the face instead
    h=o["head"]; y,z=c.head[1],c.head[2]
    c.prims=[x for x in c.prims if not(x[0]=="cap" and x[1]=="head" and x[8] and x[4]<.4*h*H)]
    c.rigid=[r for r in c.rigid if not(r[0]=="head" and r[4]=="glow")]
    if o["eyes"]:
        for k in (1,-1): c.ball("head",(k*h*.5,y+h*.22,z-h*1.55),(h*.2,h*.17,h*.16),"eye",mat="glow" if dead else "skin",sub=1)
    if dead: c.zones=[((.05,.7,-.1),(.05,.05,.07),"blood"),((-.06,.56,-.08),(.04,.06,.07),"blood")]
    return c
def top(c): return c.head[1]+.072, c.head[2]
def cap_(c,col,peak=True,tall=.035):
    y,z=top(c); c.box("head",(0,y-.005,z),(.064,tall*.7,.068),col,r=.025)
    if peak: c.box("head",(0,y-.022,z-.085),(.05,.008,.035),col,r=.004,k=.002)
def hardhat(c,col,lamp=None):
    y,z=top(c); c.cap("head",(0,y-.012,z+.01),(0,y+.012,z+.01),.076,.05,col,.004,bump=.1); c.box("head",(0,y-.026,z),(.088,.008,.092),col,r=.004,k=.002)
    if lamp: c.ball("head",(0,y+.002,z-.082),(.022,.022,.012),lamp,sub=1)
def brim(c,col,w=.14,h=.04):
    y,z=top(c); c.box("head",(0,y-.012,z),(w,.008,w*.95),col,r=.006,k=.002); c.box("head",(0,y+h*.6,z+.008),(.058,h,.06),col,r=.02)
def hair(c,col,long=0,up=0):
    y,z=top(c); c.cap("head",(0,y-.02,z+.03),(0,y,z-.01),.072,.058,col,.006,bump=.3)
    if long: c.strip("head",[(-.07,y,z+.05),(0,y+.015,z+.075),(.07,y,z+.05)],[(-.1,y-long,z+.08),(0,y-long-.03,z+.12),(.1,y-long,z+.08)],col,mat="skin")
    for i in range(int(up>0)*9):
        x=-.05+.0125*i; c.tube("head",[(x,y,z+(i%3)*.02),(x*1.5,y+up*.6,z+(i%3)*.03),(x*1.8,y+up*(.8+.2*(i%2)),z+.04)],.012,col)
def hood(c,col):
    y,z=top(c); c.cap("head",(0,y-.035,z+.045),(0,y-.085,z+.07),.092,.082,col,.004,bump=.3); c.cap("head",(0,y-.005,z-.005),(0,y-.01,z+.03),.082,.08,col,.004,bump=.3)
def helmet(c,col,low=0,visor=None):
    y,z=top(c); c.cap("head",(0,y-.02-low,z+.012),(0,y+.004-low,z),.086,.076,col,.004,bump=.1)
    if visor: c.box("head",(0,y-.062,z-.083),(.06,.03,.008),visor,r=.004,k=.001)
def goggles(c,col="#2a2a30",lens="#8fe8ff"):
    y,z=top(c)
    for sd,k in SIDES:
        c.box("head",(k*.033,y-.058,z-.09),(.027,.022,.012),col,r=.004,k=.001); c.ball("head",(k*.033,y-.058,z-.103),(.017,.014,.005),lens,mat="skin",sub=1)
def mask(c,col,filters=1):
    y,z=top(c); c.cap("head",(0,y-.095,z-.075),(0,y-.11,z-.095),.042,.03,col,.004,bump=.1)
    for i in range(filters): x=0 if filters==1 else (-.04 if i==0 else .04); c.tube("head",[(x,y-.11,z-.11),(x,y-.115,z-.155)],.028,"#55585e",r1=.028)
def bandana(c,col):
    y,z=top(c); c.box("head",(0,y-.105,z-.062),(.058,.032,.03),col,r=.012,k=.002)
    c.strip("head",[(-.04,y-.12,z-.092),(.04,y-.12,z-.092)],[(-.004,y-.18,z-.085),(.004,y-.18,z-.085)],col,n=3,mat="skin")
def skirt(c,col,y0=.52,y1=.24,r0=.085,r1=.14,n=12,hem=None):
    for i in range(n):
        am=2*math.pi*i/n; x,zz=math.sin(am),-math.cos(am)
        bone="hips" if (zz>.3 or abs(x)<.25 or "leg_upper_right" not in c.joints) else ("leg_upper_right" if x>0 else "leg_upper_left")
        P=lambda a,r,y:(r*math.sin(a),y,-r*.82*math.cos(a)+.03)
        a=[2*math.pi*(i+t)/n for t in (-.56,0,.56)]
        c.strip(bone,[P(v,r0,y0) for v in a],[P(v,r1,y1+(i%3)*.012) for v in a],col,ragged=.02)
        if hem and i%2==0: c.box(bone,(r1*x,y1+.03,-r1*.82*math.cos(am)+.03),(.012,.008,.008),hem,k=.001)
def coat(c,col,low=.24,collar=None):
    c.cap("chest",(0,.66,.025),(0,.755,.02),.088,.11,col,.01,bump=.3); c.cap("spine",(0,.52,.035),(0,.63,.03),.072,.08,col,.02,bump=.3)
    skirt(c,col,.52,low,.08,.13)
    if collar: c.cap("chest",(-.08,.80,.03),(.08,.80,.03),.035,.035,collar,.01,bump=.8)
def apron(c,col,y1=.26,w=.085,stain="#6a1210"):
    c.strip("chest",[(-.04,.74,-.11),(.04,.74,-.11)],[(-w,.56,-.125),(w,.56,-.125)],col,n=4,ragged=0)
    c.strip("hips",[(-w,.56,-.125),(w,.56,-.125)],[(-w*1.1,y1,-.12),(w*1.1,y1,-.12)],col,n=5,ragged=0)
    if stain:
        for x,y in ((.03,.5),(-.04,.37),(.01,.64)): c.box("chest" if y>.6 else "hips",(x,y,-.13),(.022,.03,.004),stain,k=.001)
def chest_plate(c,col,w=.11,h=.075):
    c.box("chest",(0,.705,-.015),(w,h,.095),col,r=.035)
def stripes(c,col,ys=(.6,.71),w=.105):
    for y in ys:
        b="chest" if y>.62 else "spine"; c.box(b,(0,y,.015),(w,.011,.1 if y>.62 else .082),col,r=.01,k=.002)
def belt(c,col="#2a2018",y=.52,pouches=0):
    c.box("hips",(0,y,.03),(.085,.018,.082),col,r=.012,k=.002)
    for i in range(pouches): x=-.07+.14*i/max(1,pouches-1); c.box("hips",(x,y-.035,-.062),(.022,.032,.018),col,r=.006,k=.001)
def tie(c,col): c.strip("chest",[(-.014,.775,-.118),(.014,.775,-.118)],[(-.028,.57,-.13),(.028,.57,-.13)],col,n=6,ragged=0)
def strap(c,col,dx=1): c.tube("chest",[(dx*.09,.80,-.03),(dx*.03,.73,-.118),(-dx*.06,.62,-.112),(-dx*.09,.55,-.06)],.014,col,r1=.014)
def pack(c,col,size=(.09,.12,.06),y=.69,z=.14):
    c.box("chest",(0,y,z),size,col,r=.025)
def tanks(c,col,n=2,y=.69,z=.15,h=.12,r=.04):
    for i in range(n):
        x=0 if n==1 else -.05+.1*i
        c.tube("chest",[(x,y-h,z),(x,y+h,z)],r,col,r1=r); c.tube("chest",[(x,y+h,z),(x,y+h+.03,z)],r*.4,"#22242a",r1=r*.4)
def patch(c,col,cross=False):
    c.box("arm_upper_left",tuple((c.J("arm_upper_left")*.6+c.J("arm_lower_left")*.4)+A(-.045,0,0)),(.012,.034,.04),col,k=.001)
    if cross:
        p=(c.J("arm_upper_left")*.6+c.J("arm_lower_left")*.4)+A(-.062,0,0)
        c.box("arm_upper_left",tuple(p),(.006,.026,.008),"#c01818",k=.001); c.box("arm_upper_left",tuple(p),(.006,.008,.026),"#c01818",k=.001)
def pauldron(c,col,side="right",r=.055):
    k=1 if side=="right" else -1; p=c.J("arm_upper_"+side); c.rock("arm_upper_"+side,p+A(k*.02,.02,0),(r,r*.7,r),col,rough=.1)
def chain(c,bone,a,b,n=6,col="#6a6e76",r=.012):
    a,b=np.array(a,float),np.array(b,float)
    for i in range(n):
        p=a+(b-a)*(i+.5)/n; d=(b-a)/n*.75; side=np.array([r,0,0]) if i%2 else np.array([0,0,r])
        c.tube(bone,[p-d,p+side,p+d,p-side,p-d],r*.4,col,r1=r*.4,n=2,seg=4)
def hand(c,sd="right"): return getattr(c,"hand_"+sd)
# ---- hand-held gear; the barrel or blade points forward (-Z)
def gun(c,wood="#5a3d26",metal="#44484f",L=.26,barrels=1,scope=False,sd="right",stock=True,thick=.016):
    h=hand(c,sd); b="hand_"+sd
    c.box(b,tuple(h+A(0,.005,-.03)),(thick,.028,.075),metal,r=.003,k=.001)
    for i in range(barrels): x=(i-(barrels-1)/2)*.02; c.tube(b,[h+A(x,.015,-.08),h+A(x,.015,-.08-L)],thick*.65,metal,r1=thick*.65)
    if stock: c.tube(b,[h+A(0,0,.03),h+A(0,-.02,.14)],thick*1.2,wood,r1=thick*1.6)
    c.box(b,tuple(h+A(0,-.035,.0)),(.01,.028,.016),wood,k=.001)
    if scope: c.tube(b,[h+A(0,.058,.02),h+A(0,.058,-.11)],.014,"#1c1e22",r1=.014)
def pole(c,col,back=.14,fwd=.34,r=.012,sd="right",up=0):
    h=hand(c,sd); a=h+A(0,-up*back,back); b=h+A(0,up*fwd,-fwd); c.tube("hand_"+sd,[a,b],r,col,r1=r); return b
def axe(c,head_col="#a82018",wood="#6a4a2a"):
    e=pole(c,wood,.1,.3); c.blade("hand_right",e,[(.03,.03),(.035,-.04),(-.1,-.07),(-.12,.02),(-.02,.04)],.026,head_col,mat="skin")
def hammer(c,metal="#585c64",wood="#6a4a2a",L=.34):
    e=pole(c,wood,.1,L); c.box("hand_right",tuple(e),(.085,.05,.05),metal,r=.008,k=.001)
def cleaver(c,col="#8a9098"):
    h=hand(c); c.tube("hand_right",[h+A(0,0,.04),h+A(0,0,-.07)],.015,"#4a3222",r1=.015)
    c.blade("hand_right",h+A(0,0,-.07),[(-.02,0),(.09,0),(.095,-.17),(-.045,-.175),(-.05,-.03)],.018,col,mat="skin")
def blade_(c,L=.36,col="#9aa0a8",w=.028,sd="right",guard=True):
    h=hand(c,sd); c.tube("hand_"+sd,[h+A(0,0,.05),h+A(0,0,-.05)],.014,"#3a2416",r1=.014)
    if guard: c.box("hand_"+sd,tuple(h+A(0,0,-.06)),(.05,.012,.01),"#b08a30",k=.001)
    c.blade("hand_"+sd,h+A(0,0,-.06),[(w,0),(w*.8,-L*.8),(0,-L),(-w,-L*.8),(-w,0)],.014,col,mat="skin")
def shield(c,col,w=.14,h=.24,sd="left",y=None,stripe=None,dz=-.09):
    p=hand(c,sd); b="hand_"+sd; y=p[1]+.12 if y is None else y
    c.box(b,(p[0],y,p[2]+dz),(w,h,.016),col,r=.02,k=.001)
    if stripe: c.box(b,(p[0],y+h*.35,p[2]+dz-.02),(w*.9,h*.1,.006),stripe,k=.001)
def orb(c,col,sd="right",r=.04,dy=-.03,rough=.3): c.ball("hand_"+sd,hand(c,sd)+A(0,dy,-.04),r,col,rough=rough)
def spikes(c,col,n=6,y0=.8,y1=.56,z=.12,L=.1,tip="#d8ccb0",r=.024,fan=.0):
    for i in range(n):
        u=i/max(1,n-1); y=y0+(y1-y0)*u; x=fan*math.sin(i*2.4)
        c.tube("chest" if y>.62 else "spine",[(x,y,z),(x*1.6,y+L*.45,z+L*.8),(x*2,y+L,z+L)],r,col,tip)
def crystals(c,col,spots,r=.035,mat="metal"):
    for bone,a,b in spots: c.tube(bone,[a,b],r,col,"#ffffff",n=1,seg=5,mat=mat)
def flames(c,cols,spots,r=.03,h=.11):
    for i,(bone,p) in enumerate(spots):
        for k in range(3):
            q=A(*p)+A((k-1)*r*.9,0,(k%2)*r*.7); c.tube(bone,[q,q+A((k-1)*.012,h*(1-.2*k%2),.01),q+A(0,h*(1.5 if k==1 else 1),.02)],r,cols[k%len(cols)],mat="glow",n=2,seg=5)
def cracks(c,col,n=16,seed=1):
    r=np.random.default_rng(seed)
    for i in range(n):
        x=r.uniform(-.09,.09); y=r.uniform(.5,.76)
        c.box("chest" if y>.62 else "spine",(x,y,-.092-.02*(y>.62)),(r.uniform(.006,.03),.007,.012) if i%2 else (.007,r.uniform(.01,.035),.012),col,k=.001)
