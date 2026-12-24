"""Humanoid monsters of #175."""
from gear import *
M={}
def m(slug,H,kind,ranged=False,float_=False):
    def reg(f): M[slug]=(f,H,kind,dict(ranged=ranged,float_=float_)); return f
    return reg
# ---- A. legacy
@m("grunt",1.9,"lunge")
def _(H):
    c=human("grunt",H,"#6f8a4e","#6f8a4e","#3a3428",eye="#ffd23a",sleeves=False,hunch=.11,arm=1.05,claws=True,bulk=.8,legs="flat"); c.cap("spine",(0,.55,.03),(0,.66,.01),.078,.09,"skin",.02); skirt(c,"#3a3428",.5,.3,.085,.11,10); return c
@m("runner",1.7,"lunge")
def _(H):
    c=human("runner",H,"#a4503a","#a4503a","#4a2c28",eye="#ff8a2a",sleeves=False,hunch=.17,bulk=.58,arm=1.0,legs="digi",claws=True); spikes(c,"#5a241c",7,.82,.55,.09,.07,r=.014); return c
@m("spitter",1.9,"spit",ranged=True)
def _(H):
    c=human("spitter",H,"#7a4a86","#7a4a86","#46284e",eye="#b8ff3a",sleeves=False,hunch=.1,hip=.36,chest=.6,neck=.79,bulk=.8,reach=.22)
    c.cap("neck",(0,.70,-.11),(0,.74,-.09),.12,.10,"#7ac83a",.015,bump=1); c.ball("neck",(0,.70,-.205),(.05,.06,.03),"#c8ff5a",rough=.3); return c
@m("brute",2.75,"slam")
def _(H):
    c=human("brute",H,"#7a5238","#7a5238","#3a2c24",eye="#ff3a2a",sleeves=False,hunch=.13,bulk=1.45,arm=1.0,sx=.21,hx=.09,head=.048,neck=.78,reach=.34,spread=.14,hip=.40,chest=.62)
    belt(c,"#241a12",.44); skirt(c,"#3a2c24",.45,.27,.12,.14,10); return c
@m("drone",.9,"volley",ranged=True,float_=True)
def _(H): return None
# ---- B. civilians
@m("shambler",1.8,"lunge")
def _(H):
    c=human("shambler",H,shirt="#b8a074",pants="#4a4a52",boot="skin"); hair(c,"#5a5450"); c.box("foot_right",(.14,.03,-.05),(.045,.028,.08),"#8a5a6a",r=.02)
    for i in range(4): c.box("chest",(0,.74-i*.055,-.125+i*.006),(.008,.008,.004),"#4a3a2a",k=.001)
    return c
@m("sprinter",1.75,"lunge")
def _(H):
    c=human("sprinter",H,shirt="#8ad83a",pants="#2a5ac0",shoe="#e8e8e0",sleeves=False,thigh="pants",shin="skin",hunch=.14,legs="digi"); hair(c,"#3a2a1a",up=.03)
    y,z=top(c); c.box("head",(0,y-.035,z),(.074,.012,.076),"#ff7a1a",r=.008,k=.001); c.ball("leg_lower_left",tuple(c.J("leg_lower_left")+A(0,0,-.035)),.03,"#e0d6b8",mat="skin"); return c
@m("crawler",.6,"lunge")
def _(H):
    c=human("crawler",1.0,shirt="#cfcabc",legs=None,arm=1.15,reach=.3,hunch=.2)
    c.H=1.0
    c.tube("hips",[(0,.46,.05),(0,.34,.1),(0,.24,.2),(0,.2,.34),(0,.19,.46)],.016,"#d8ccb0",r1=.006,ridge=.5); c.tube("hips",[(.03,.45,.04),(.05,.32,.1),(.02,.22,.2)],.03,"#8a1a14",r1=.008)
    c.crawl=True; hair(c,"#2a2420",long=.08); return c
@m("bloated-one",1.9,"burst")
def _(H):
    c=human("bloated-one",H,"#a8b04a","#6a5a4a","#4a4438",eye="#eaff6a",sleeves=False,bulk=.85,arm=.8,reach=.24,spread=.2,hip=.36,chest=.62,sx=.17,head=.06)
    c.cap("spine",(0,.48,-.02),(0,.55,-.03),.19,.20,"skin",.04); 
    for y,x in ((.62,.04),(.54,-.07),(.46,.08),(.42,-.02),(.58,.11)): c.ball("spine",(x,y,-.215 if abs(x)<.06 else -.19),.022,"#e8ff7a",mat="skin",sub=1,rough=.3)
    skirt(c,"#4a4438",.40,.3,.15,.17,10); return c
@m("screamer",1.75,"scream")
def _(H):
    c=human("screamer",H,"#b8bcb4","#5a5660","#3a3844",eye="#ff5a5a",sleeves=False,bulk=.52,neck=.86,head=.062,hunch=.05)
    y,z=top(c); c.cap("jaw",(0,y-.13,z-.06),(0,y-.24,z-.09),.028,.022,"skin",.01); c.ball("jaw",(0,y-.16,z-.095),(.03,.055,.012),"#1a0606",mat="skin")
    hair(c,"#e8e8e0",up=.11); return c
@m("office-worker",1.8,"lunge")
def _(H):
    c=human("office-worker",H,shirt="#dcdcd4",pants="#33353c"); tie(c,"#b81a1a"); hair(c,"#3a2a1a"); belt(c)
    y,z=top(c)
    for sd,k in SIDES: c.box("head",(k*.03,y-.052,z-.092),(.024,.018,.005),"#1a1a1e",k=.001)
    h=hand(c,"left"); c.box("hand_left",tuple(h+A(0,-.11,0)),(.022,.07,.1),"#5a3418",r=.01); c.tube("hand_left",[h,h+A(0,-.045,0)],.009,"#2a1a10",r1=.009); return c
@m("nurse",1.75,"heal")
def _(H):
    c=human("nurse",H,shirt="#9cc8d8",pants="#9cc8d8",shoe="#e0e0d8"); hair(c,"#4a2c1a",long=.16); y,z=top(c)
    c.box("head",(0,y+.01,z-.02),(.05,.022,.04),"#f0f0ea",r=.008); c.box("head",(0,y+.012,z-.064),(.006,.016,.004),"#c01818",k=.001); c.box("head",(0,y+.012,z-.064),(.017,.006,.004),"#c01818",k=.001)
    c.tube("chest",[(.07,.45,.13),(.07,1.06,.13),(.01,1.08,.13),(-.07,1.05,.13)],.009,"#a8aeb8",r1=.009); c.ball("chest",(-.07,.99,.13),(.035,.055,.028),"#7aff5a",rough=.15)
    skirt(c,"#9cc8d8",.53,.36,.085,.12,10); return c
@m("cook",1.9,"slam")
def _(H):
    c=human("cook",H,shirt="#d8d4c8",pants="#3a3a40",sleeves=False,bulk=1.05,sx=.17); apron(c,"#c8c0ac",.22,.1); y,z=top(c)
    c.cap("head",(0,y,z),(0,y+.09,z),.052,.075,"#f0eee6",.008,bump=.3); cleaver(c); return c
@m("farmer",1.85,"throw")
def _(H):
    c=human("farmer",H,shirt="#a83228",pants="#3c5a88",shoe="#4a3218"); brim(c,"#d8b45a",.155); apron(c,"#3c5a88",.5,.07,None)
    for sd,k in SIDES: strap(c,"#3c5a88",k)
    e=pole(c,"#6a4a2a",.3,.44,up=0)
    c.box("hand_right",tuple(e),(.065,.012,.012),"#5a5e66",k=.001)
    for dx in (-.06,0,.06): c.tube("hand_right",[e+A(dx,0,0),e+A(dx,0,-.14)],.01,"#8a9098",r1=.004,mat="skin")
    return c
@m("child-clown",1.7,"spin")
def _(H):
    c=human("child-clown",H,"#e0d8d0","#f0c81a","#f0c81a",shoe="#c81a2a",head=.092,hip=.44,chest=.62,neck=.76,bulk=.7,arm=.85,hunch=.03)
    y,z=top(c); c.ball("head",(0,y-.092,z-.115),.028,"#e01a1a",mat="skin")
    for sd,k in SIDES: c.ball("head",(k*.085,y-.04,z+.01),.05,"#e8502a",mat="skin",rough=.35); c.box("foot_"+sd,(k*.145,.028,-.09),(.05,.028,.095),"#c81a2a",r=.025)
    for i,(x,yy,zz) in enumerate(((-.12,.6,-.08),(.13,.56,-.1),(.02,.45,-.12),(-.05,.68,-.13),(.08,.72,-.09))): c.ball("chest" if yy>.62 else "spine",(x*.6,yy,-.12),(.022,.022,.01),("#2a5ac0","#d81a2a","#2aa04a")[i%3],mat="skin")
    for i,col in enumerate(("#d81a2a","#2a7ae0","#2ac05a")): c.ball("chest",(-.13+.13*i,1.02+.06*(i==1),-.1),.033,col,mat="skin")
    return c
# ---- C. uniforms
@m("riot-officer",1.95,"lunge")
def _(H):
    c=human("riot-officer",H,shirt="#1e222a",pants="#1e222a",shoe="#101014",bulk=.95,sx=.16); helmet(c,"#22262e",0,"#8fc8e8"); chest_plate(c,"#2c323c",.115); belt(c,"#101014",.52,3)
    for sd in ("right","left"): pauldron(c,"#2c323c",sd,.055)
    shield(c,"#b8d0dc",.14,.3,y=.55,stripe="#f4f4f4",dz=-.12); pole(c,"#15151a",.06,.2,.017); return c
@m("firefighter",1.9,"slam")
def _(H):
    c=human("firefighter",H,shirt="#b88a4a",pants="#b88a4a",shoe="#1a1a1a",bulk=.95); hardhat(c,"#f0c01a"); coat(c,"#b88a4a",.3); stripes(c,"#d8dce0"); tanks(c,"#8a9098",1,h=.11,r=.05); axe(c); return c
@m("soldier-husk",1.85,"throw")
def _(H):
    c=human("soldier-husk",H,shirt="#5a6436",pants="#4a522e",shoe="#1e1a12",bulk=.8); helmet(c,"#68705a",.035); belt(c,"#2a2a18",.52,4); strap(c,"#8a7a3a"); strap(c,"#8a7a3a",-1); gun(c,L=.22); pack(c,"#3e4626"); return c
@m("hazmat-walker",1.9,"burst")
def _(H):
    c=human("hazmat-walker",H,"#e8701a","#e8701a","#e8701a",shoe="#22262a",bulk=.95,arm=.9,lower="shirt",eye="#8aff5a")
    y,z=top(c); c.cap("head",(0,y-.06,z),(0,y-.03,z+.01),.098,.09,"#e8701a",.006,bump=.3); c.ball("head",(0,y-.055,z-.09),(.062,.052,.02),"#6adf4a",rough=.2); tanks(c,"#8a8e94",2,h=.12,r=.038); belt(c,"#2a2a2a")
    return c
@m("construction-worker",1.9,"slam")
def _(H):
    c=human("construction-worker",H,shirt="#8a8a82",pants="#3a4a6a",shoe="#8a5a20",sleeves=False,bulk=.95); hardhat(c,"#f4c81a"); chest_plate(c,"#e8f01a",.108,.085); stripes(c,"#c8ccd0",(.66,),.114); belt(c,"#5a3a18",.52,4); hammer(c); return c
@m("prisoner",1.8,"throw")
def _(H):
    c=human("prisoner",H,shirt="#e8741a",pants="#e8741a"); stripes(c,"#2a2420",(.55,.63,.71),.104); c.cap("neck",(0,.79,-.02),(0,.81,-.02),.062,.06,"#55585e",.004,bump=.1)
    for sd,k in SIDES:
        h=hand(c,sd); chain(c,"hand_"+sd,h+A(0,.01,0),h+A(k*.05,-.24,.02),7,r=.016)
    for sd in ("leg_upper_right","leg_upper_left"): c.box(sd,tuple(c.J(sd)*.4+c.J(sd.replace("upper","lower"))*.6),(.047,.016,.047),"#2a2420",r=.02,k=.001)
    return c
@m("diver",1.8,"throw",ranged=True)
def _(H):
    c=human("diver",H,"#8aa0a0","#1c2026","#1c2026",shoe="#1c2026",lower="shirt",bulk=.8)
    y,z=top(c); c.cap("head",(0,y-.06,z),(0,y-.04,z),.1,.095,"#b8862a",.004,bump=.1); c.ball("head",(0,y-.06,z-.1),(.045,.045,.012),"#5ae8d8"); c.cap("chest",(-.07,.79,0),(.07,.79,0),.055,.055,"#b8862a",.006,bump=.1)
    for sd,k in SIDES: c.box("foot_"+sd,(k*.145,.015,-.13),(.055,.01,.1),"#2a6a5a",r=.006)
    gun(c,"#5a3a20","#7a8088",L=.3,thick=.013); e=hand(c)+A(0,.015,-.38); c.tube("hand_right",[e,e+A(0,0,-.09)],.018,"#c8ccd4",r1=.002); tanks(c,"#c8a02a",2,h=.1,r=.033); return c
@m("pilot",1.8,"pounce")
def _(H):
    c=human("pilot",H,shirt="#6a4424",pants="#4a3a22",shoe="#241a10"); helmet(c,"#5a3a20"); goggles(c); tanks(c,"#8a9098",2,.68,.16,.13,.042)
    flames(c,("#ff9a1a","#ffd83a"),[("chest",(-.05,.52,.17))],.018,-.09); c.box("chest",(.22,.74,.18),(.14,.012,.05),"#8a9098",e=(0,0,28),k=.001); c.strip("neck",[(-.05,.79,.05),(.05,.79,.05)],[(-.04,.6,.2),(.09,.62,.21)],"#d8d0c0"); return c
@m("guard-dog-handler",1.85,"scream")
def _(H):
    c=human("guard-dog-handler",H,shirt="#33404e",pants="#23282e",bulk=.85); cap_(c,"#23282e"); belt(c,"#101014",.52,3)
    c.cap("arm_upper_left",c.J("arm_upper_left"),c.J("arm_lower_left"),.066,.062,"#a89050",.008,bump=1); c.cap("arm_lower_left",c.J("arm_lower_left"),c.J("hand_left"),.066,.052,"#a89050",.008,bump=1)
    h=hand(c,"right")
    for dx in (-.03,.06): c.tube("hand_right",[h,h+A(dx,-.2,.05),h+A(dx*3,-.36,.2),h+A(dx*4,-.39,.34)],.008,"#7a2a1a",r1=.008)
    c.ball("chest",(.02,.66,-.125),.012,"#d8dce0",mat="metal",sub=1); return c
@m("miner",1.75,"burrow")
def _(H):
    c=human("miner",H,"#4a4640","#3a332c","#2c2a28",eye="#fff2a0",bulk=.95,sleeves=False); hardhat(c,"#c87a1a","#fff6c0"); belt(c,"#1a1410",.52,3); pack(c,"#4a3a24")
    for sd,k in SIDES:
        h=hand(c,sd); c.box("hand_"+sd,tuple(h+A(0,.005,0)),(.04,.045,.045),"#6a6e76",r=.015)
        for dx in (-.025,0,.025): c.tube("hand_"+sd,[h+A(dx,-.02,-.02),h+A(dx*1.3,-.09,-.06),h+A(dx*1.4,-.13,-.12)],.016,"#8a9098","#e0e4e8",mat="skin")
    return c
# ---- D. mutants
@m("stalker",1.8,"lunge")
def _(H):
    return human("stalker",H,"#8aa0b8","#8aa0b8","#60748c",eye="#ffffff",sleeves=False,jaw=False,bulk=.5,arm=1.25,reach=.26,legs="digi",hunch=.14,claws=True,neck=.84,head=.058,muzzle=0,lower="skin")
@m("leaper",1.6,"pounce")
def _(H):
    c=human("leaper",H,"#c8a02a","#c8a02a","#8a6a1a",eye="#ff4a1a",sleeves=False,legs="digi",leg=1.25,hip=.54,chest=.66,neck=.77,hx=.1,hunch=.2,bulk=.62,arm=.75,claws=True)
    for sd,k in SIDES: c.cap("leg_upper_"+sd,c.J("leg_upper_"+sd),c.J("leg_lower_"+sd),.085,.045,"skin",.03)
    return c
@m("charger",2.2,"lunge")
def _(H):
    c=human("charger",H,"#7a2a24","#7a2a24","#4a1a18",eye="#ffb01a",sleeves=False,bulk=1.3,sx=.22,hip=.37,leg=.85,hunch=.2,reach=.32,spread=.12,head=.06,jaw=False)
    y,z=top(c); c.box("head",(0,y-.04,z-.08),(.09,.055,.045),"#d0c0a0",r=.025)
    for sd,k in SIDES: c.tube("head",[(k*.075,y-.03,z-.08),(k*.17,y+.02,z-.1),(k*.19,y-.02,z-.21),(k*.13,y-.04,z-.26)],.035,"#b8a888","#f0e8d0",ridge=.2)
    return c
@m("spine-thrower",1.9,"volley",ranged=True)
def _(H):
    c=human("spine-thrower",H,"#2a8a80","#2a8a80","#1a5a54",eye="#ffe23a",sleeves=False,bulk=.72,hunch=.13,legs="digi",claws=True)
    c.cap("spine",(0,.53,.03),(0,.63,.03),.055,.06,"skin",.02)
    for ang in (-70,-45,-22,0,22,45,70):
        a=math.radians(ang); c.tube("chest",[(math.sin(a)*.06,.70,.1),(math.sin(a)*.2,.70+math.cos(a)*.17,.2),(math.sin(a)*.34,.70+math.cos(a)*.3,.22)],.022,"#c8b890","#fff6dc")
    return c
@m("blade-arm",1.9,"spin")
def _(H):
    c=human("blade-arm",H,"#e0a0a0","#e0a0a0","#8a5a60",eye="#ff2a4a",sleeves=False,hunch=.1,bulk=.68,arm=.95,legs="digi")
    h=hand(c); c.blade("hand_right",h+A(0,.1,0),[(.05,.03),(-.05,-.2),(-.34,-.34),(-.56,-.3),(-.36,-.22),(-.14,-.06),(-.03,.05)],.03,"#e8d8c8",mat="skin")
    c.cap("arm_lower_right",c.J("arm_lower_right"),c.J("hand_right"),.05,.05,"#c87880",.015); c.prims=[p[:4]+(p[4]*.55,p[5]*.55)+p[6:] if p[0]=="cap" and p[1] in("arm_upper_left","arm_lower_left","hand_left") else p for p in c.prims]; return c
@m("shell-back",1.6,"spin")
def _(H):
    c=human("shell-back",H,"#c8884a","#c8884a","#5a4a3a",eye="#ffd83a",sleeves=False,hunch=.22,bulk=.9,neck=.73,hip=.40,chest=.60,claws=True)
    c.ball("chest",(0,.66,.09),(.19,.19,.15),"#54606e",mat="skin",sub=3)
    for x,y,z in ((0,.84,.11),(-.11,.77,.17),(.11,.77,.17),(0,.72,.24),(-.15,.66,.16),(.15,.66,.16),(-.08,.6,.22),(.08,.6,.22),(0,.53,.18),(0,.64,.25)): c.rock("chest" if y>.6 else "spine",(x,y,z),(.07,.045,.05),"#6a7686",sub=1,rough=.12)
    return c
@m("splitter",2.0,"burst")
def _(H):
    c=human("splitter",H,"#8a9a80","#5a5060","#3a3440",eye="#e05aff",sleeves=False,bulk=1.0,hunch=.08,jaw=False,head=.078)
    y,z=top(c); c.cap("head",(0,y-.02,z-.01),(0,y-.14,z-.1),.014,.012,"#1a0620",.006,sub=True); c.tube("head",[(0,y+.02,z),(0,y-.04,z-.09),(0,y-.13,z-.1)],.012,"#b83ae8",r1=.012,mat="glow")
    c.tube("chest",[(.0,.80,-.1),(.01,.68,-.14),(-.01,.55,-.11)],.012,"#b83ae8",r1=.008,mat="glow"); c.rock("arm_upper_right",c.J("arm_upper_right")+A(.02,.03,0),.085,"#8a9a80"); c.rock("arm_upper_left",c.J("arm_upper_left"),.045,"#6a5a70"); return c
@m("splitling",1.0,"pounce")
def _(H):
    c=human("splitling",H,"#8a9a80","#8a9a80","#3a3440",eye="#e05aff",sleeves=False,head=.12,hip=.36,chest=.55,neck=.69,bulk=.9,arm=.9,legs="digi",jaw=True)
    c.prims=[p for p in c.prims if p[1] not in("arm_upper_left","arm_lower_left","hand_left")]; c.rigid=[r for r in c.rigid if r[0] not in("arm_lower_left","hand_left")]
    c.tube("head",[(-.02,.92,-.1),(-.02,.78,-.2),(-.03,.55,-.14),(-.05,.42,-.08)],.018,"#b83ae8",r1=.012,mat="glow"); return c
@m("tongue-lasher",1.9,"throw",ranged=True)
def _(H):
    c=human("tongue-lasher",H,"#8a8a3a","#8a8a3a","#4a4420",eye="#ffe23a",sleeves=False,head=.058,hunch=.14,claws=True)
    y,z=top(c); c.cap("jaw",(-.02,y-.14,z-.06),(.02,y-.14,z-.06),.065,.065,"skin",.02); c.tube("jaw",[(0,y-.12,z-.12),(.01,y-.2,z-.2),(-.02,y-.34,z-.18),(.03,y-.48,z-.2),(.01,y-.55,z-.24)],.028,"#d83a50",r1=.014); return c
@m("hulk",3.4,"slam")
def _(H):
    c=human("hulk",H,"#76866a","#76866a","#3a3a34",eye="#ffd23a",sleeves=False,bulk=1.55,sx=.22,hx=.095,head=.042,neck=.78,hip=.40,chest=.62,reach=.3,spread=.14,hunch=.1)
    for p0,p1,r in (("arm_upper_right","arm_lower_right",.14),("arm_lower_right","hand_right",.125)): c.cap(p0,c.J(p0),c.J(p1),r*.8,r,"skin",.03)
    c.rock("hand_right",hand(c)+A(0,-.01,0),.11,"#66755a",rough=.12)
    h=hand(c,"left"); c.box("hand_left",(h[0]-.02,h[1]+.12,h[2]-.1),(.14,.19,.018),"#a83228",r=.03); c.box("hand_left",(h[0]-.02,h[1]+.22,h[2]-.122),(.1,.06,.006),"#8ac8e0",r=.01,k=.001)
    skirt(c,"#3a3a34",.45,.27,.13,.16,10); return c
# ---- F. coast and desert humanoids
@m("mummified-one",1.9,"lunge")
def _(H):
    c=human("mummified-one",H,"#c8b88a","#c8b88a","#c8b88a",shoe="#a8966a",eye="#5affc8",jaw=True,lower="shirt",bulk=.65,hunch=.09)
    y,z=top(c)
    for i,yy in enumerate((.56,.62,.69,.74)): c.box("chest" if yy>.62 else "spine",(0,yy,.01),(.1,.006,.105),"#8a7a52",r=.02,k=.001,e=(0,0,(-1)**i*7))
    for yy in (y-.03,y-.11): c.box("head",(0,yy,z),(.079,.007,.082),"#8a7a52",r=.03,k=.001,e=(0,0,9))
    for b,dx in (("arm_lower_right",.03),("arm_lower_left",-.03),("hips",.07),("chest",-.1)):
        p=c.J(b) if b!="chest" else A(-.1,.7,.05); c.strip(b,[p+A(-.015,0,0),p+A(.015,0,0)],[p+A(dx-.015,-.22,.05),p+A(dx+.015,-.24,.05)],"#b8a878",n=6,mat="skin")
    c.box("arm_lower_right",tuple(c.J("arm_lower_right")*.2+c.J("hand_right")*.8),(.038,.016,.038),"#e8b82a",r=.02,k=.001); return c
@m("drowned-one",1.8,"lunge")
def _(H):
    c=human("drowned-one",H,"#8ab0c0","#3a5a6a","#2c3a40",eye="#d8ffff",bulk=.95,hunch=.11,sleeves=True)
    c.cap("spine",(0,.54,-.02),(0,.6,-.02),.105,.1,"shirt",.03); hair(c,"#1e3a2a",long=.17)
    for i,(x,y,z) in enumerate(((-.14,.8,.0),(.13,.8,.01),(-.05,.79,.09),(.06,.55,.1),(.15,.76,-.04))):
        c.strip("chest" if y>.6 else "hips",[(x-.025,y,z),(x+.025,y,z)],[(x-.02,y-.22,z-.02),(x+.03,y-.18,z+.02)],"#2a6a34",n=6,ragged=.04)
    return c
@m("shark-walker",2.1,"lunge")
def _(H):
    c=human("shark-walker",H,"#6a7a88","#6a7a88","#2c3440",eye="#101014",sleeves=False,bulk=1.05,head=.085,muzzle=.9,neck=.79,hunch=.14)
    y,z=top(c); c.cap("head",(0,y-.07,z-.05),(0,y-.1,z-.26),.07,.02,"skin",.015); c.cap("chest",(0,.7,-.1),(0,.56,-.1),.07,.05,"#c8d4d8",.02)
    for x in range(-3,4):
        for dy,d in ((-.125,-.04),(-.155,.03)): c.tube("head" if d<0 else "jaw",[(x*.017,y+dy,z-.2+abs(x)*.02),(x*.017,y+dy+d,z-.205+abs(x)*.02)],.012,"#f4f4ea",n=2,seg=4)
    c.tube("chest",[(0,.78,.12),(0,.95,.19),(0,1.0,.3)],.06,"#56666e","#56666e")
    return c
@m("reef-brute",2.8,"slam")
def _(H):
    c=human("reef-brute",H,"#8a7a6a","#8a7a6a","#4a5a50",eye="#5affe0",sleeves=False,bulk=1.4,sx=.22,hx=.09,head=.05,hip=.40,chest=.62,reach=.32,spread=.14)
    r=np.random.default_rng(2)
    for x,y,z,col in ((-.2,.86,.05,"#d8402a"),(.21,.87,.04,"#e8802a"),(-.06,.84,.13,"#e8802a"),(.09,.78,.16,"#d8402a"),(0,.66,.16,"#c8305a")):
        base=A(x,y,z)
        for i in range(4):
            tip=base+A(r.uniform(-.1,.1),r.uniform(.07,.19),r.uniform(-.03,.08)); c.tube("chest",[base,(base+tip)/2+A(r.uniform(-.03,.03),0,0),tip],.028,col,r1=.012)
    pauldron(c,"#c8b8a0","left",.11)
    for i in range(26): b=("chest","arm_upper_right","arm_lower_left","leg_upper_right","spine")[i%5]; p={"chest":A(r.uniform(-.14,.14),r.uniform(.66,.76),-.16),"spine":A(r.uniform(-.08,.08),.58,-.11)}.get(b,c.J(b)+A(r.uniform(-.04,.04),-.06,-.06)); c.ball(b,p,.018,"#e8e0d0",mat="skin",sub=1)
    return c
@m("tide-caller",2.0,"scream")
def _(H):
    c=human("tide-caller",H,"#7aa0a8","#1a4a78","#12304e",eye="#5affff",bulk=.55,neck=.84,hunch=.04,head=.06)
    skirt(c,"#1a4a78",.55,.04,.08,.18,14); y,z=top(c)
    for i,x in enumerate((-.06,-.035,0,.035,.06)): c.tube("head",[(x,y-.02,z),(x*1.6,y+.07+.04*(i==2),z),(x*2.1,y+.1+.07*(i==2),z+.02)],.012,"#e8e0c8")
    for sd,k in SIDES: c.strip("chest",[(k*.03,.80,.06),(k*.13,.78,.02)],[(k*.08,.25,.22),(k*.22,.3,.12)],"#245a90",n=9,ragged=.05)
    h=hand(c); c.tube("hand_right",[h+A(0,0,-.02),h+A(0,.04,-.08),h+A(.02,.1,-.13)],.014,"#e8d0b0",r1=.05,ridge=.35); return c
# ---- G. armed humans
def raider(slug,H,shirt,pants="#3a3628",**kw):
    o=dict(skin="#c08a64",eye="#1a1208",dead=False,shoe="#241a12",reach=.15); o.update(kw); skin=o.pop("skin")
    return human(slug,H,skin,shirt,pants,**o)
@m("scavenger",1.8,"slam")
def _(H):
    c=raider("scavenger",H,"#6a5a48"); hood(c,"#6a5a48"); goggles(c,lens="#ffb83a")
    for x,y,col in ((-.05,.68,"#8a3a2a"),(.05,.6,"#3a5a6a"),(.03,.72,"#6a6a2a")): c.box("chest" if y>.62 else "spine",(x,y,-.115),(.028,.028,.006),col,k=.001)
    pack(c,"#5a4a30",(.12,.17,.085),.70,.18); c.box("chest",(0,.91,.18),(.14,.038,.06),"#a89058",r=.035); c.ball("chest",(.11,.64,.27),.04,"#7a8088",mat="metal"); c.box("chest",(-.1,.72,.27),(.03,.06,.02),"#a83228",k=.001)
    e=pole(c,"#a82a1a",.06,.24,.018); c.box("hand_right",tuple(e+A(0,.02,0)),(.016,.05,.022),"#8a9098",k=.001); return c
@m("raider-rifleman",1.8,"throw",ranged=True)
def _(H):
    c=raider("raider-rifleman",H,"#4a5236"); hair(c,"#2a1a10"); bandana(c,"#3a8a2a"); belt(c,pouches=3); strap(c,"#2a2018"); gun(c,L=.3,scope=True)
    c.tube("arm_upper_right",[tuple(c.J("arm_upper_right")+A(.03,.03+.045*math.sin(a),.045*math.cos(a))) for a in np.linspace(-1.8,1.8,7)],.02,"#17171a",r1=.02); return c
@m("raider-shotgunner",1.8,"throw",ranged=True)
def _(H):
    c=raider("raider-shotgunner",H,"#5a3418",sleeves=False,bulk=.95)
    y,z=top(c)
    for i in range(6): c.tube("head",[(0,y-.01,z-.05+i*.024),(0,y+.085,z-.045+i*.028)],.022,"#ff6a1a")
    belt(c,"#1a120c",.52,4); strap(c,"#c8a83a"); gun(c,L=.14,barrels=2,stock=False,thick=.022); return c
@m("sniper",1.8,"throw",ranged=True)
def _(H):
    c=raider("sniper",H,"#6a6a38","#4a4a28"); hood(c,"#8a8448"); r=np.random.default_rng(4)
    for i in range(46):
        a=r.uniform(0,6.28); y=r.uniform(.5,.84); p=A(.13*math.sin(a)*(1 if y>.6 else .7),y,.1*math.cos(a)+.02)
        if p[2]<-.05 and y<.74: continue
        c.tube("chest" if y>.62 else "spine",[p,p+A(r.uniform(-.04,.04),r.uniform(-.12,-.06),r.uniform(-.03,.03))],.012,("#b8a858","#8a8a40","#6a7030")[i%3])
    gun(c,"#3a3020","#2a2c30",L=.46,scope=True,thick=.012); c.ball("hand_right",hand(c)+A(0,.058,-.12),.012,"#ff1a1a"); return c
@m("grenadier",1.8,"throw",ranged=True)
def _(H):
    c=raider("grenadier",H,"#5a6030",bulk=1.15,sx=.17,hip=.43); helmet(c,"#3a4220"); goggles(c,lens="#c8e8ff"); mask(c,"#2a2c28"); belt(c,pouches=2)
    for i in range(6): u=i/5; c.ball("chest" if u<.6 else "spine",(-.09+.18*u,.77-.2*u,-.125-.005*(u<.6)),.027,"#4a5a2a",mat="metal",sub=1)
    orb(c,"#4a5a2a",r=.042,rough=.05); pack(c,"#3a3a22"); return c
@m("molotov-thrower",1.8,"throw",ranged=True)
def _(H):
    c=raider("molotov-thrower",H,"#3a3a40",skin="#b8705a"); hair(c,"#1a1210",up=.035); c.cap("neck",(0,.80,-.03),(0,.81,-.02),.068,.065,"#c81a1a",.008,bump=1)
    c.strip("chest",[(.01,.79,.06),(.06,.79,.06)],[(.05,.55,.17),(.13,.57,.18)],"#c81a1a")
    c.box("hips",(.15,.47,0),(.055,.045,.075),"#7a5a30",r=.008)
    for i,z in enumerate((-.045,0,.045)): c.tube("hips",[(.15,.5,z),(.15,.57,z)],.016,"#3a7a3a",r1=.012); flames(c,("#ff8a1a","#ffd83a"),[("hips",(.15,.585,z))],.01,.035)
    h=hand(c); c.tube("hand_right",[h+A(0,-.05,-.04),h+A(0,.04,-.04)],.026,"#3a7a3a",r1=.02); flames(c,("#ff8a1a","#ffd83a"),[("hand_right",tuple(h+A(0,.05,-.04)))],.016,.07); return c
@m("shield-raider",1.85,"lunge")
def _(H):
    c=raider("shield-raider",H,"#4a3a2a",bulk=1.05); y,z=top(c); helmet(c,"#2a2c30"); c.box("head",(0,y-.07,z-.092),(.068,.068,.012),"#54585e",r=.012); c.box("head",(0,y-.05,z-.108),(.038,.012,.004),"#ffb83a",k=.001); pauldron(c,"#6a3a20","right")
    shield(c,"#2a6a8a",.17,.22,y=.56,dz=-.13)
    h=hand(c,"left")
    for x,yy,w,hh in ((0,.07,.07,.012),(.05,.02,.014,.05),(.015,-.04,.014,.05),(-.012,-.09,.014,.045)): c.box("hand_left",(h[0]+x,.56+yy,h[2]-.152),(w,hh,.006),"#f0e8d0",k=.001)
    cleaver(c,"#7a6a5a"); return c
@m("medic-raider",1.8,"heal")
def _(H):
    c=raider("medic-raider",H,"#c8c4b8","#4a4a44"); hood(c,"#7a7a7a"); mask(c,"#d8d8d0",0); patch(c,"#f0f0ea",True); strap(c,"#5a2a1a")
    c.box("hips",(-.15,.47,0),(.045,.065,.085),"#8a5a2a",r=.015); c.box("hips",(-.2,.48,0),(.006,.03,.011),"#c01818",k=.001); c.box("hips",(-.2,.48,0),(.006,.011,.03),"#c01818",k=.001)
    h=hand(c); c.tube("hand_right",[h+A(0,0,0),h+A(0,0,-.13)],.022,"#c8f0f0",r1=.022); c.tube("hand_right",[h+A(0,0,-.13),h+A(0,0,-.21)],.006,"#c8ccd4",r1=.002); c.ball("hand_right",h+A(0,.015,-.07),.016,"#5aff8a"); return c
@m("flamethrower-raider",1.9,"throw",ranged=True)
def _(H):
    c=raider("flamethrower-raider",H,"#a8aeb8","#8a9098",bulk=1.1,lower="shirt",shoe="#3a3c42"); y,z=top(c); c.cap("head",(0,y-.06,z),(0,y-.03,z),.096,.088,"#b8bec8",.006,bump=.3); c.box("head",(0,y-.06,z-.093),(.055,.036,.008),"#ffb02a",r=.006,k=.001)
    tanks(c,"#c02a1a",2,.67,.17,.14,.05); gun(c,"#5a5e66","#3a3c42",L=.22,stock=False,thick=.028); c.tube("hand_right",[hand(c)+A(0,-.02,.03),(.2,.5,.2),(.05,.55,.2)],.014,"#1a1a1e",r1=.014)
    flames(c,("#4ab8ff","#ff9a1a"),[("hand_right",tuple(hand(c)+A(0,.0,-.32)))],.02,.05); return c
@m("raider-captain",1.9,"scream",ranged=True)
def _(H):
    c=raider("raider-captain",H,"#4a1e22","#22222a",bulk=.95); coat(c,"#4a1e22",.16); c.cap("chest",(-.1,.79,.03),(.1,.79,.03),.05,.05,"#c8b090",.012,bump=1.4)
    cap_(c,"#22222a",tall=.06); y,z=top(c); c.box("head",(0,y-.004,z-.072),(.014,.014,.004),"#e8b82a",k=.001); c.box("head",(0,y-.11,z-.085),(.048,.014,.012),"#4a3a30",r=.006,k=.001)
    belt(c,"#1a1208",.52,2); gun(c,"#5a3418","#e8b82a",L=.12,stock=False,thick=.022); return c
# ---- I. elementals
@m("burning-one",1.85,"burst")
def _(H):
    c=human("burning-one",H,"#2a2220","#2a2220","#1c1816",shoe="#1c1816",eye="#ffd83a",sleeves=False,claws=True); cracks(c,"#ff7a14",22,7)
    y,z=top(c); flames(c,("#ff4a0a","#ff9a14","#ffd83a"),[("head",(-.035,y-.02,z)),("head",(.035,y-.02,z+.02)),("head",(0,y,z-.02))],.034,.13); flames(c,("#ff4a0a","#ff9a14"),[("chest",(-.14,.79,.02)),("chest",(.14,.79,.02))],.02,.08); return c
@m("frozen-one",1.85,"scream")
def _(H):
    c=human("frozen-one",H,"#a8d8e8","#4a7a98","#345a74",eye="#eaffff",sleeves=False); y,z=top(c)
    for i,x in enumerate((-.045,-.022,0,.022,.045)): c.tube("jaw",[(x,y-.13,z-.08),(x*1.1,y-.21-.04*(i==2),z-.09)],.012,"#d8f8ff")
    sh=[("chest",(k*x,.8,.03),(k*(x+.07),.8+h,.06)) for k in (1,-1) for x,h in ((.1,.15),(.15,.1),(.05,.08))]
    crystals(c,"#9ae0ff",sh,.028); crystals(c,"#9ae0ff",[("head",(x,y-.01,z),(x*2.2,y+.09,z+.04)) for x in (-.03,.03)],.018); return c
@m("electric-one",1.8,"pulse",ranged=True)
def _(H):
    c=human("electric-one",H,"#24386a","#1c2a50","#141e3a",eye="#c8f8ff",sleeves=False,claws=True); cracks(c,"#5ac8ff",9,3)
    for sd,k in SIDES:
        for i in range(4): c.tube("chest",[(k*.07,.68+i*.04,.14),(k*.07,.698+i*.04,.14)],.038-.004*i,"#b86a28",r1=.038-.004*i,n=1,mat="metal")
        c.ball("chest",(k*.07,.86,.14),.025,"#aef0ff")
        c.ball("hand_"+sd,hand(c,sd)+A(0,-.03,-.04),.03,"#aef0ff",rough=.5)
    a,b=hand(c,"left")+A(0,-.03,-.04),hand(c)+A(0,-.03,-.04); c.tube("chest",[a,a*.7+b*.3+A(0,.05,-.05),a*.35+b*.65+A(0,-.04,-.07),b],.007,"#d8fbff",r1=.007,n=1,mat="glow")
    return c
@m("acid-spewer",1.9,"spit",ranged=True)
def _(H):
    c=human("acid-spewer",H,"#6a7a4a","#4a4a38","#33332a",eye="#d8ff2a",sleeves=False,neck=.84,hunch=.12)
    for i in range(5): c.tube("neck",[(0,.76+i*.022,-.01-i*.012),(0,.772+i*.022,-.012-i*.012)],.064,"#8ad81a",r1=.064,n=1,seg=10)
    y,z=top(c)
    for x in (-.04,.01,.035): c.tube("jaw",[(x,y-.14,z-.09),(x,y-.23-abs(x),z-.1)],.012,"#a8ff1a",mat="glow")
    c.tube("chest",[(0,.58,.17),(0,.80,.17)],.085,"#7a5a3a",r1=.085); c.tube("chest",[(0,.78,.17),(0,.81,.17)],.07,"#a8ff1a",r1=.07,n=1,mat="glow")
    for yy in (.63,.73): c.tube("chest",[(0,yy,.17),(0,yy+.014,.17)],.092,"#55585e",r1=.092,n=1,mat="metal")
    return c
@m("crystal-husk",1.9,"volley",ranged=True)
def _(H):
    c=human("crystal-husk",H,"#8a7a92","#5a4a68","#3a3048",eye="#ffd8ff",sleeves=False,jaw=False); y,z=top(c)
    crystals(c,"#e86ac8",[("chest",(x,yy,zz),(x+dx,yy+dy,zz+dz)) for x,yy,zz,dx,dy,dz in ((-.12,.8,.04,-.08,.14,.05),(.12,.8,.05,.1,.11,.03),(0,.75,.11,0,.16,.13),(-.06,.65,.11,-.07,.06,.13),(.05,.7,-.1,.06,.06,-.07))],.038)
    crystals(c,"#e86ac8",[("head",(x,y-.03,z),(x*3,y+h,z+.02)) for x,h in ((-.03,.09),(0,.15),(.03,.07))],.03)
    crystals(c,"#e86ac8",[("arm_lower_"+sd,tuple(c.J("arm_lower_"+sd)),tuple(c.J("arm_lower_"+sd)+A(k*.11,.04,.05))) for sd,k in SIDES],.03); return c
@m("shadow",1.8,"lunge")
def _(H):
    c=human("shadow",H,"#08080c","#08080c","#08080c",shoe="#08080c",eye="#f4f4ff",sleeves=False,jaw=False,bulk=.62,arm=1.15,reach=.22,legs="digi",hunch=.1,claws=True,muzzle=0,dead=False,
              pal=dict(vein="#08080c")); c.rigid=[(b,v,f,(col*0+8 if mat=="skin" else col),mat) for b,v,f,col,mat in c.rigid]
    spikes(c,"#08080c",6,.84,.55,.08,.09,"#08080c",.02,.03); y,z=top(c)
    for x in (-.05,0,.05): c.tube("head",[(x,y-.03,z+.03),(x*1.7,y+.07,z+.09)],.02,"#08080c")
    return c
@m("radiant-one",1.9,"pulse")
def _(H):
    c=human("radiant-one",H,"#d8e85a","#8a8a3a","#5a5a2a",eye="#ffffd8",sleeves=False); 
    for i in range(4):
        for sd,k in SIDES: c.box("chest" if i<2 else "spine",(k*.042,.72-i*.04,-.112+.004*i),(.034,.008,.008),"#f4fff0",k=.001)
    c.box("spine",(0,.66,-.114),(.008,.08,.008),"#f4fff0",k=.001)
    c.box("chest",(0,.79,-.1),(.05,.04,.006),"#f0c81a",k=.001); c.box("chest",(0,.79,-.109),(.012,.012,.004),"#141008",k=.001)
    for dx,dy in ((0,.024),(-.026,-.016),(.026,-.016)): c.box("chest",(dx,.79+dy,-.109),(.009,.009,.004),"#141008",k=.001)
    for p in ((-.2,.66,-.05),(.22,.5,.02),(-.16,.9,.08),(.17,.86,-.08),(.02,1.05,.05)): c.ball("chest",p,.016,"#e8ff4a")
    return c
@m("necromancer",2.0,"howl",ranged=True)
def _(H):
    c=human("necromancer",H,"#a8a898","#3a1a5a","#241040",eye="#b05aff",bulk=.6,hunch=.08,lower="shirt")
    skirt(c,"#3a1a5a",.55,.02,.085,.19,14); hood(c,"#2a1048"); c.cap("chest",(-.1,.78,.03),(.1,.78,.03),.045,.045,"#241040",.012,bump=.5)
    e=hand(c)+A(.02,.45,-.02); c.tube("hand_right",[hand(c)+A(.02,-.45,-.02),e],.014,"#4a3428",r1=.014); c.ball("hand_right",e+A(0,.035,0),(.04,.042,.04),"#e0d8c0",mat="skin")
    for dx in (-.015,.015): c.ball("hand_right",e+A(dx,.038,-.038),.01,"#d05aff")
    c.box("chest",(-.24,.82,-.1),(.05,.008,.065),"#6a1a2a",e=(12,0,14),k=.001); c.box("chest",(-.24,.835,-.1),(.042,.005,.058),"#f0e8d0",e=(12,0,14),k=.001); orb(c,"#c05aff","left",.028); return c
# ---- J. newcomers (humanoid)
@m("postman",1.8,"throw",ranged=True)
def _(H):
    c=human("postman",H,shirt="#1e5ab8",pants="#1a3468"); cap_(c,"#1e5ab8"); strap(c,"#6a3a18"); c.box("hips",(.15,.48,0),(.055,.085,.1),"#8a5a28",r=.02)
    for dz,a in ((-.05,14),(0,-9),(.05,22)): c.box("hips",(.16,.575,dz),(.006,.03,.04),"#f0e8d0",e=(0,0,a),k=.001)
    h=hand(c); c.box("hand_right",tuple(h+A(0,-.04,-.04)),(.05,.045,.045),"#b89058",r=.006); c.box("hand_right",tuple(h+A(0,-.04,-.04)),(.053,.008,.047),"#5a3a1a",k=.001); return c
@m("lumberjack",1.95,"slam")
def _(H):
    c=human("lumberjack",H,shirt="#a82a22",pants="#34405a",shoe="#5a3a1a",bulk=1.1,sx=.17)
    for y in (.57,.65,.73): stripes(c,"#2a1010",(y,),.108)
    hair(c,"#e8801a"); c.box("head",(0,top(c)[0]-.02,top(c)[1]),(.075,.014,.078),"#c86a14",r=.01,k=.001)
    y,z=top(c); c.cap("jaw",(0,y-.135,z-.07),(0,y-.2,z-.08),.05,.03,"#6a3a1a",.008,bump=1.2); belt(c,"#3a2410")
    h=hand(c); c.box("hand_right",tuple(h+A(0,0,-.03)),(.02,.038,.04),"#6a4a2a",r=.008); c.blade("hand_right",h+A(0,0,-.06),[(.025,0),(.035,-.42),(-.035,-.43),(-.085,0)],.012,"#a8aeb8",mat="skin")
    for i in range(9): c.tube("hand_right",[h+A(0,-.07+.004*i,-.1-i*.042),h+A(0,-.11+.004*i,-.115-i*.042)],.012,"#c87a3a",n=1,seg=4)
    return c
@m("beekeeper",1.8,"scream",ranged=True)
def _(H):
    c=human("beekeeper",H,shirt="#e8e4d4",pants="#e8e4d4",shoe="#4a3218",lower="shirt"); brim(c,"#d8b860",.15); y,z=top(c)
    for dx in (-.11,-.04,.04,.11): c.tube("head",[(dx,y-.02,z-.115),(dx,y-.17,z-.115)],.006,"#22241e",r1=.006,n=1,seg=4)
    for yy in (y-.06,y-.12,y-.17): c.tube("head",[(-.115,yy,z-.06),(-.11,yy,z-.115),(.11,yy,z-.115),(.115,yy,z-.06)],.005,"#22241e",r1=.005,n=1,seg=4)
    c.box("chest",(0,.66,.16),(.09,.1,.055),"#a8742a",r=.01)
    for yy in (.62,.69,.74): c.box("chest",(0,yy,.218),(.065,.006,.006),"#3a2410",k=.001)
    r=np.random.default_rng(11)
    for i in range(16):
        p=A(r.uniform(-.3,.3),r.uniform(.55,1.08),r.uniform(-.24,.12)); p[0]+=(.14 if p[0]>0 else -.14)*(abs(p[0])<.14); c.ball("chest",p,(.016,.014,.022),"#ffd01a")
    h=hand(c); c.tube("hand_right",[h+A(0,-.08,-.04),h+A(0,.02,-.04)],.035,"#8a9098",r1=.035); c.tube("hand_right",[h+A(0,.02,-.04),h+A(0,.06,-.12)],.018,"#8a9098",r1=.008); return c
@m("astronaut",1.95,"lunge")
def _(H):
    c=human("astronaut",H,shirt="#dfe2e6",pants="#dfe2e6",shoe="#8a9098",bulk=1.15,sx=.17,arm=.9,lower="shirt")
    y,z=top(c); c.cap("head",(0,y-.065,z+.005),(0,y-.04,z+.01),.112,.105,"#e8ecf0",.004,bump=.1); c.box("head",(0,y-.06,z-.105),(.072,.05,.012),"#e8b02a",r=.014); c.ball("head",(.022,y-.055,z-.121),(.013,.012,.005),"#9dff57")
    c.tube("head",[(.01,y-.025,z-.12),(.04,y-.06,z-.121),(.025,y-.095,z-.119)],.005,"#2a2a20",r1=.004,n=1,seg=4)
    pack(c,"#c8ccd4",(.11,.14,.065),.69,.16); c.box("chest",(0,.68,-.12),(.055,.038,.014),"#8a9098",r=.005)
    for x,col in ((-.025,"#ff3a2a"),(0,"#3aff5a"),(.025,"#3a9aff")): c.ball("chest",(x,.682,-.139),.009,col,sub=1)
    stripes(c,"#c4281c",(.55,),.1); return c
@m("scarecrow",1.9,"spin")
def _(H):
    c=human("scarecrow",H,"#c2a468","#5a4a8a","#b8622a",eye="#ff7a1a",jaw=False,muzzle=0,bulk=.5,head=.085,spread=.3,reach=.2); brim(c,"#4a3424",.165,.06); y,z=top(c)
    c.tube("head",[(0,y+.08,z+.01),(.04,y+.14,z+.02),(.09,y+.15,z+.04)],.045,"#4a3424")
    for i in range(5): c.box("head",(-.04+i*.02,y-.11+(i%2)*.012,z-.09),(.012,.005,.004),"#2a1a10",k=.001,e=(0,0,(-1)**i*35))
    c.tube("chest",[(0,.45,.12),(0,.93,.12)],.018,"#6a4a2a",r1=.018); c.tube("chest",[(-.3,.79,.11),(.3,.79,.11)],.016,"#6a4a2a",r1=.016)
    r=np.random.default_rng(9)
    for i in range(30):
        b,p=[("hand_right",hand(c)),("hand_left",hand(c,"left")),("foot_right",c.J("foot_right")),("foot_left",c.J("foot_left")),("neck",A(0,.80,-.03))][i%5]
        c.tube(b,[p,p+A(r.uniform(-.07,.07),r.uniform(-.09,.02),r.uniform(-.07,.07))],.007,"#e8c85a")
    h=hand(c); c.tube("hand_right",[h+A(0,0,.04),h+A(0,0,-.08)],.014,"#6a4a2a",r1=.014); c.tube("hand_right",[h+A(0,0,-.08),h+A(0,.04,-.2),h+A(0,.14,-.25),h+A(0,.22,-.19)],.022,"#9a7a5a","#d8d0c0",mat="skin"); return c
@m("knight-husk",2.0,"slam")
def _(H):
    c=human("knight-husk",H,"#7a8070","#8a9098","#6a7078",shoe="#555a62",eye="#4affd0",lower="shirt",bulk=.95,sx=.17,jaw=False); y,z=top(c)
    helmet(c,"#9aa0a8"); c.box("head",(0,y-.08,z-.045),(.072,.06,.05),"#9aa0a8",r=.025); c.box("head",(0,y-.058,z-.098),(.055,.011,.006),"#101418",k=.001); c.box("head",(0,y-.058,z-.105),(.036,.006,.004),"#4affd0",k=.001)
    for i in range(3): c.tube("head",[(0,y+.01,z-.02+i*.03),(0,y+.09-i*.012,z+.03+i*.05),(0,y+.05-i*.03,z+.1+i*.05)],.026,"#a81a22")
    chest_plate(c,"#a8aeb6",.112,.085); c.strip("hips",[(-.05,.55,-.12),(.05,.55,-.12)],[(-.06,.26,-.115),(.06,.26,-.115)],"#a81a22",ragged=0)
    pauldron(c,"#a8aeb6","right",.06); shield(c,"#8a4a22",.12,.17,y=.56,dz=-.12); h=hand(c,"left"); c.box("hand_left",(h[0],.57,h[2]-.142),(.015,.12,.006),"#e8b82a",k=.001); c.box("hand_left",(h[0],.62,h[2]-.142),(.085,.015,.006),"#e8b82a",k=.001); blade_(c,.42); return c
@m("wailing-bride",1.8,"scream")
def _(H):
    c=human("wailing-bride",H,"#c2c0d0","#e8e4ee","#c8c2d0",shoe="#c2c0d0",eye="#5ac8ff",bulk=.55,sleeves=False,sx=.11)
    skirt(c,"#e8e4ee",.53,.04,.075,.22,16); hair(c,"#16141a",long=.2); y,z=top(c)
    for x in (-.055,-.02,.02,.055): c.ball("head",(x,y+.008,z-.045),.018,"#ff6a8a",sub=1)
    c.strip("head",[(-.07,y,z+.04),(0,y+.012,z+.06),(.07,y,z+.04)],[(-.17,.45,.24),(0,.4,.3),(.17,.45,.24)],"#d8d6e8",n=10,ragged=.02,mat="skin")
    for x,yy in ((.05,.38),(-.08,.2),(.1,.13)): c.ball("hips",(x,yy,-.14-(.5-yy)*.12),(.022,.03,.008),"#8a1a2e",mat="skin",rough=.4)
    h=hand(c)
    for i in range(3): c.ball("hand_right",h+A((i-1)*.03,-.04+(i%2)*.02,-.06),.025,"#8a1a2e",mat="skin",rough=.3)
    c.tube("hand_right",[h+A(0,-.14,-.05),h+A(0,-.05,-.05)],.012,"#4a5a30",r1=.012); return c
@m("rogue-surgeon",1.85,"throw",ranged=True)
def _(H):
    c=human("rogue-surgeon",H,"#98a294","#2e8a80","#256a62",shoe="#2a2a2a",eye="#ff4a4a",sleeves=False); apron(c,"#cfe8e0",.3,.075); mask(c,"#cfe8e0",0); y,z=top(c)
    c.cap("head",(0,y-.01,z+.01),(0,y+.012,z+.01),.073,.055,"#cfe8e0",.004,bump=.3); c.box("head",(.03,y-.012,z-.078),(.026,.026,.006),"#d8dce4",r=.02,k=.001)
    h=hand(c); c.tube("hand_right",[h+A(0,0,.03),h+A(0,0,-.05)],.013,"#2a2a2a",r1=.013); c.tube("hand_right",[h+A(0,.015,-.05),h+A(0,.04,-.26),h+A(0,-.03,-.26)],.007,"#a8aeb8",r1=.007); c.blade("hand_right",h+A(0,-.01,-.05),[(.0,0),(.0,-.21),(-.035,-.21),(-.035,0)],.008,"#b8bec8")
    l=hand(c,"left"); c.tube("hand_left",[l+A(0,-.03,0),l+A(0,-.03,-.13)],.025,"#c8f0e8",r1=.025); c.ball("hand_left",l+A(0,-.005,-.07),.018,"#c8ff3a"); c.tube("hand_left",[l+A(0,-.03,-.13),l+A(0,-.03,-.22)],.006,"#c8ccd4",r1=.002); return c
@m("silverback",1.9,"slam")
def _(H):
    c=human("silverback",H,"#2e2a30","#2e2a30","#232026",shoe="#4a4248",eye="#ff4a1a",sleeves=False,bulk=1.5,sx=.21,hx=.1,hip=.34,leg=1.1,chest=.56,neck=.72,reach=.36,arm=.85,spread=.12,head=.085,hunch=.14,dead=False)
    y,z=top(c); c.box("head",(0,y-.08,z-.075),(.052,.04,.02),"#8a6a62",r=.015); c.cap("head",(0,y-.005,z),(0,y+.035,z+.03),.05,.03,"skin",.015)
    c.box("chest",(0,.66,-.125),(.085,.06,.012),"#5a484a",r=.025); c.cap("chest",(-.07,.72,.12),(.07,.72,.12),.085,.085,"#c0c4cc",.008,bump=1.2)
    p=c.J("arm_lower_right")*.25+c.J("hand_right")*.75; c.box("arm_lower_right",tuple(p),(.062,.022,.062),"#7a5a3a",r=.02,k=.001); chain(c,"arm_lower_right",p+A(.07,0,0),p+A(.11,-.16,.02),5,"#7a5a3a"); return c
@m("cactus-walker",2.1,"burst",ranged=True)
def _(H):
    c=human("cactus-walker",H,"#4a7a3a","#4a7a3a","#3a6a30",shoe="#7a5a34",eye="#ffe03a",sleeves=False,bulk=.95,arm=.85,reach=.28,spread=.3,head=.08,hunch=0,neck=.77,dead=False,pal=dict(vein="#2a4a22"))
    y,z=top(c); c.ball("head",(0,y+.015,z),(.042,.022,.042),"#ff6aa8"); 
    for x in (-.035,.035): c.ball("head",(x,y+.008,z),(.026,.012,.026),"#e8508a",mat="skin",sub=1)
    r=np.random.default_rng(12)
    for i in range(70):
        b=("chest","spine","head","arm_upper_right","arm_upper_left","leg_upper_right","leg_upper_left","arm_lower_right")[i%8]
        base={"chest":A(0,.70,0),"spine":A(0,.57,.03),"head":A(0,y-.06,z)}.get(b,c.J(b)+A(0,-.08,0)); th=r.uniform(0,6.28); rad={"chest":.12,"spine":.085,"head":.075}.get(b,.05)
        d=A(math.sin(th),r.uniform(-.2,.4),math.cos(th)); p=base+A(d[0]*rad,r.uniform(-.06,.06),d[2]*rad); c.tube(b,[p,p+d*.05],.008,"#f0e8c0")
    return c
# ---- H. security robot
@m("security-robot",2.0,"lunge")
def _(H):
    c=human("security-robot",H,"#e8ecf2","#e8ecf2","#2a4a8a",shoe="#2a4a8a",eye="#5ae8ff",lower="pants",bulk=.95,sx=.17,jaw=False,dead=False,muzzle=0,pal=dict(vein="#9aa4b4"))
    y,z=top(c); c.box("head",(0,y-.065,z-.01),(.085,.07,.075),"#e8ecf2",r=.02); c.box("head",(0,y-.06,z-.087),(.064,.043,.006),"#0a1420",k=.001); 
    for x in (-.026,.026): c.box("head",(x,y-.05,z-.095),(.014,.014,.004),"#5ae8ff",k=.001)
    c.box("head",(0,y-.085,z-.095),(.03,.005,.004),"#5ae8ff",k=.001); chest_plate(c,"#2a4a8a",.11,.072); c.ball("chest",(0,.71,-.115),.022,"#ffd02a")
    for sd in("right","left"): pauldron(c,"#2a4a8a",sd,.055)
    b=pole(c,"#2a2c30",.04,.2,.016); c.tube("hand_right",[b,b+A(0,0,-.12)],.022,"#ffe02a",r1=.022,mat="glow"); return c
del M["drone"]
