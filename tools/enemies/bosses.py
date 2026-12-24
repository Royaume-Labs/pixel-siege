"""Mega boss models (#207): python3 -I tools/enemies/bosses.py [slug...]"""
import sys,math,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from biped import *

def void_overlord():
    c=biped("void-overlord",4.8,dict(skin="#765446",eye="#ff5a0a",core="#ff6a10",vein="#8a1a14"),hunch=.09,sx=.18,head=.064,reach=.31)
    hy,z=c.head[1],c.head[2]
    for sd,k in SIDES:
        c.tube("head",[(k*.042,hy+.04,z),(k*.125,hy+.11,z+.02),(k*.19,hy+.20,z),(k*.175,hy+.29,z-.07),(k*.14,hy+.32,z-.13)],.035,"#37261f","#cdbea0",ridge=.12)
        c.tube("head",[(k*.052,hy,z),(k*.11,hy-.005,z+.04),(k*.14,hy-.04,z+.01),(k*.135,hy-.07,z-.05)],.019,"#37261f","#beaf91",ridge=.1)
        for x,y,zz,l in ((.23,.79,.02,.12),(.29,.75,.03,.09),(.18,.81,.07,.09)):
            c.tube("chest" if x<.2 else "arm_upper_"+sd,[(k*x,y-.03,zz),(k*(x+l*.45),y+l*.6,zz+l*.25),(k*(x+l*.5),y+l,zz+l*.7)],.023,"#2d1e1e","#aa967d")
    for i in range(6):
        y=.76-i*.05; zz=.13+.02*math.sin(i)
        c.tube("chest" if i<4 else "spine",[(0,y,zz),(0,y+.035,zz+.065),(0,y+.085,zz+.085)],.021-.0014*i,"#281a1c","#af9b82")
    c.cap("chest",(0,.70,-.19),(0,.645,-.185),.048,.032,"#3a0806",.01,sub=True)
    for i,y in enumerate((.715,.678,.64)):
        for sd,k in SIDES: c.tube("chest",[(k*.066,y+.014,-.128),(k*.035,y+.004,-.158),(k*.008,y-.006,-.155)],.009,"#c8b48c","#5a1a14")
    c.ball("chest",(0,.672,-.122),(.03,.043,.022),"core",rough=.18,sub=3)
    c.zones=[((0,.67,-.14),(.08,.1,.07),"#72100e"),((0,.16,0),(.4,.2,.4),"#2a1c1e"),((.34,.34,-.08),(.13,.17,.14),"#2a1c1e"),((-.34,.34,-.08),(.13,.17,.14),"#2a1c1e")]
    return c,False

def hat(c,brim,crown,col="#1e1a1c",band="#4a3222",tilt=-6):
    hy,z=c.head[1],c.head[2]; h=.064
    c.box("head",(0,hy+h*1.45,z),(brim,.007,brim*.95),col,r=.006,e=(tilt,0,-5),k=.004)
    c.box("head",(0,hy+h*1.45+crown*.6,z+.008),(.058,crown,.058),col,r=.02,e=(tilt,0,-5))
    c.box("head",(0,hy+h*1.45+.018,z+.006),(.061,.009,.061),band,r=.004,e=(tilt,0,-5),k=.002)
def robe(c,y0,y1,r0,r1,col,n=14,hem=None,seed=0):
    for i in range(n):
        a0=2*math.pi*(i-.56)/n; a1=2*math.pi*(i+.56)/n; am=2*math.pi*i/n
        x,z=math.sin(am),-math.cos(am)
        bone="hips" if (z>.3 or abs(x)<.25 or "leg_upper_right" not in c.joints) else ("leg_upper_right" if x>0 else "leg_upper_left")
        P=lambda a,r,y:(r*math.sin(a),y,-r*.82*math.cos(a)+.03)
        am2=(a0+a1)/2
        c.strip(bone,[P(a,r0,y0) for a in (a0,am2,a1)],[P(a,r1+(i%2)*.008,y1+(i%3)*.012) for a in (a0,am2,a1)],col,seed=seed)
        if hem and i%2==0: c.ball(bone,P(am,r1+.012,y1+.03),(.012,.008,.008),hem,sub=1)
def chain(c,bone,a,b,n,col="#6a6e76",r=.012):
    a,b=np.array(a,float),np.array(b,float)
    for i in range(n):
        p=a+(b-a)*(i+.5)/n; d=(b-a)/n*.75; side=np.array([r,0,0]) if i%2 else np.array([0,0,r])
        c.tube(bone,[p-d,p+side,p+d,p-side,p-d],r*.34,col,r1=r*.34,n=2,seg=5,mat="metal")
def H_(c,sd): return getattr(c,"hand_"+sd)

def gravedigger():
    c=biped("gravedigger",3.4,dict(skin="#8b9078",eye="#ffb52e",vein="#4a5a48",coat="#2a2832",leather="#4a3222",lamp="#ffc84a"),hunch=.15,sx=.15,bulk=.82,arm=1.08,hip=.47,chest=.67,neck=.79,reach=.27,claws=True,thigh="#25222a",shin="#25222a",boot="#33241a",feet_claws=False,head=.066,muzzle=.45)
    hat(c,.15,.052)
    c.cap("chest",(0,.66,.03),(0,.75,.02),.12,.15,"coat",.01,bump=.3); c.cap("spine",(0,.52,.035),(0,.63,.03),.09,.105,"coat",.02,bump=.3)
    c.cap("chest",(0,.62,-.13),(0,.74,-.115),.038,.052,"skin",.008,sub=True)
    for i in range(3): 
        for sd,k in SIDES: c.tube("chest",[(k*.075,.71-i*.033,-.085),(k*.04,.702-i*.033,-.118),(0,.698-i*.033,-.112)],.008,"#c8b48c",r1=.006)
    for sd,k in SIDES: c.cap("chest",(k*.05,.80,0),(k*.1,.86,.04),.022,.008,"coat",.008,bump=.2)
    robe(c,.50,.17,.10,.19,"coat")
    hr,hl=H_(c,"right"),H_(c,"left")
    c.tube("hand_right",[hr+A(0,.02,.16),hr,hr+A(0,-.02,-.30)],.013,"#5a3d26",r1=.013,mat="skin")
    c.blade("hand_right",hr+A(0,-.02,-.30),[(.025,0),(.075,-.04),(.07,-.17),(-.01,-.23),(-.09,-.17),(-.095,-.04),(-.045,0)],.016,"#8a5a3a")
    top=hl+A(0,-.07,-.01); chain(c,"hand_left",hl,top,3)
    for y in (0,-.085): c.tube("hand_left",[top+A(0,y,0),top+A(0,y-.014,0)],.045,"#3a3c42",r1=.045,n=1,seg=8,mat="metal")
    for dx,dz in ((1,1),(1,-1),(-1,1),(-1,-1)): c.tube("hand_left",[top+A(dx*.028,0,dz*.028),top+A(dx*.028,-.09,dz*.028)],.005,"#3a3c42",r1=.005,n=1,seg=4,mat="metal")
    c.ball("hand_left",top+A(0,-.048,0),(.024,.034,.024),"lamp")
    chain(c,"chest",(-.12,.78,-.11),(.09,.57,-.13),9)
    c.tube("chest",[(.02,.50,.17),(.13,.98,.15)],.016,"#4a3222",r1=.016); c.tube("chest",[(0,.86,.162),(.2,.83,.162)],.016,"#4a3222",r1=.016)
    return c,False

def voltaic_butcher():
    c=biped("voltaic-butcher",3.6,dict(skin="#a8746a",eye="#7ee8ff",zap="#8ff2ff",vein="#7a2436",apron="#b4a890",blood="#6a1010",leather="#3a261c",trousers="#2a2c34"),hunch=.02,sx=.22,hx=.095,bulk=1.45,arm=.92,hip=.41,chest=.62,neck=.80,legs="flat",claws=False,thigh="trousers",shin="trousers",boot="leather",feet_claws=False,head=.062,muzzle=.35,reach=.32,spread=.2,abs_=False)
    c.cap("spine",(0,.50,-.035),(0,.55,-.02),.165,.15,"skin",.05); c.cap("hips",(0,.43,0),(0,.45,.02),.13,.12,"trousers",.03,bump=.4)
    c.strip("chest",[(-.085,.72,-.165),(-.03,.73,-.185),(.03,.73,-.185),(.085,.72,-.165)],[(-.13,.55,-.205),(-.045,.55,-.235),(.045,.55,-.235),(.13,.55,-.205)],"apron",ragged=0)
    c.strip("spine",[(-.13,.55,-.205),(-.045,.55,-.235),(.045,.55,-.235),(.13,.55,-.205)],[(-.14,.45,-.19),(-.05,.45,-.22),(.05,.45,-.22),(.14,.45,-.19)],"apron",ragged=0)
    for i,(x,y,z,r) in enumerate(((0,.54,-.238,.028),(.06,.38,-.215,.02),(-.05,.66,-.2,.018))): c.ball("chest" if y>.6 else "spine" if y>.45 else "hips",(x,y,z),(r,r*1.3,.004),"#5a0c0c",mat="skin",sub=2,rough=.35)
    robe_top=[(-.14,.45,-.19),(-.05,.45,-.215),(.05,.45,-.215),(.14,.45,-.19)]
    c.strip("hips",robe_top,[(-.16,.17,-.19),(-.06,.16,-.215),(.06,.17,-.215),(.16,.18,-.19)],"apron")
    for sd,k in SIDES:
        c.tube("chest",[(k*.075,.66,-.215),(k*.13,.78,-.12),(k*.1,.82,0)],.014,"leather",r1=.012)
        c.tube("neck",[(k*.06,.81,-.02),(k*.13,.815,-.02)],.018,"#8a8e96",r1=.018,n=1,mat="metal")
        for i in range(5): c.tube("chest",[(k*.14,.82+i*.033,.13),(k*.14,.837+i*.033,.13)],.052-.005*i,"#8a5a3a",r1=.052-.005*i,n=1,seg=10,mat="metal")
        c.tube("chest",[(k*.14,.76,.12),(k*.14,1.03,.13)],.012,"#6a6e76",r1=.012,mat="metal")
        c.ball("chest",(k*.14,1.045,.13),.033,"zap",sub=2)
        c.tube("chest",[(k*.14,1.045,.13),(k*.09,1.09,.11),(k*.06,1.05,.12),(0,1.07,.13)],.004,"#d0fbff",r1=.004,n=1,seg=4)
    c.box("chest",(0,.66,.20),(.085,.085,.045),"#55595f"); c.ball("chest",(0,.66,.25),(.04,.04,.012),"zap")
    for i in range(3): c.tube("head",[(-.035+.035*i,c.head[1]-.005,c.head[2]-.15),(-.028+.035*i,c.head[1]-.055,c.head[2]-.152)],.005,"#2a1a14",r1=.005,n=1,seg=4)
    hr,hl=H_(c,"right"),H_(c,"left")
    c.tube("hand_right",[hr+A(0,0,.07),hr+A(0,0,-.09)],.018,"#4a3222",r1=.018)
    c.blade("hand_right",hr+A(0,0,-.09),[(-.035,0),(.11,0),(.125,-.2),(.07,-.23),(.115,-.27),(-.09,-.28),(-.1,-.07),(-.035,-.05)],.018,"#565a62",mat="skin")
    c.tube("hand_right",[hr+A(0,-.097,-.17),hr+A(0,-.09,-.37)],.006,"zap",r1=.006,n=1,mat="glow")
    chain(c,"hand_left",hl,hl+A(0,-.19,0),6)
    c.tube("hand_left",[hl+A(0,-.19,0),hl+A(0,-.27,.01),hl+A(0,-.29,-.05),hl+A(0,-.235,-.08)],.014,"#8a5a3a",mat="metal")
    return c,False

def spider_leg(c,name,k,z,spread):
    a=(k*.08,.42,.10+z*.3); b=(k*.33,.60,.10+z); d=(k*.46,.30,.08+z*1.5); e=(k*.50,.0,.04+z*1.8)
    c.joint(name,"hips",a)
    c.cap(name,a,b,.04,.026,"shell",.012,bump=.5); c.cap(name,b,d,.028,.02,"shell",.008,bump=.5); c.cap(name,d,e,.02,.006,"shell",.006,bump=.3)
    c.tube(name,[b,(b[0]*1.08,.70,b[2])],.018,"#2a1418","#b8a488")
def brood_mother():
    c=biped("brood-mother",3.2,dict(skin="#c9b4ac",eye="#e8ff4a",egg="#b8e05a",vein="#7a3048",shell="#4a2230",sac="#8e4a58",silk="#5b2338"),hunch=.06,sx=.12,bulk=.72,arm=1.05,hip=.45,chest=.66,neck=.80,legs=None,reach=.30,spread=.25,head=.062,muzzle=.3,abs_=False)
    c.joint("abdomen","hips",(0,.43,.12))
    c.cap("hips",(0,.42,.03),(0,.34,.05),.08,.07,"shell",.03)
    c.cap("abdomen",(0,.42,.16),(0,.40,.44),.17,.21,"sac",.05,bump=1.2); c.cap("abdomen",(0,.40,.44),(0,.34,.60),.19,.08,"sac",.06,bump=1.2)
    r=np.random.default_rng(3)
    for i in range(34):
        th=r.uniform(-2.3,2.3); zz=r.uniform(.2,.56); rr=.195 if zz<.5 else .15
        p=(rr*math.sin(th),.41+rr*math.cos(th),zz)
        if i%3==0: c.ball("abdomen",p,.04,"egg",sub=1)
        else: c.ball("abdomen",p,.042,"#d8c8b0",mat="skin",sub=1)
    for i,(z,n) in enumerate(((-.14,"a"),(.02,"b"),(.2,"c"))):
        for sd,k in SIDES: spider_leg(c,f"spider_{n}_{sd}",k,z,i)
    hy,z=c.head[1],c.head[2]
    for i,x in enumerate((-.055,-.028,0,.028,.055)):
        c.tube("head",[(x,hy+.055,z-.02),(x*1.5,hy+.11+(.04 if i==2 else 0),z),(x*1.9,hy+.15+(.07 if i==2 else .02*(i%2)),z+.03)],.012,"#3a1c24","#d8c8a8")
    for sd,k in SIDES:
        c.strip("head",[(k*.05,hy+.06,z),(k*.06,hy+.05,z+.07)],[(k*.12,hy-.19,z+.01),(k*.09,hy-.21,z+.12)],"#1c1216",ragged=.04)
        c.strip("chest",[(k*.03,.80,.09),(k*.14,.77,.04)],[(k*.05,.55,.16),(k*.19,.57,.09)],"silk",ragged=.05)
    for i in range(4):
        for sd,k in SIDES: c.tube("chest",[(k*.07,.70-i*.03,-.04),(k*.035,.695-i*.03,-.095),(k*.004,.69-i*.03,-.09)],.007,"#c8b48c",r1=.005)
    return c,False

def storm_colossus():
    c=biped("storm-colossus",4.2,dict(skin="#66707e",eye="#aee8ff",zap="#6fd4ff",vein="#2c3440",dark="#3a404a"),hunch=.0,sx=.26,hx=.11,bulk=1.4,arm=1.0,leg=1.35,hip=.39,chest=.62,neck=.80,legs="flat",claws=False,feet_claws=False,head=.052,muzzle=.3,reach=.34,spread=.15,jaw=False,abs_=False)
    r=np.random.default_rng(5)
    for sd,k in SIDES:
        for i,(x,y,z,s) in enumerate(((.25,.82,.02,.12),(.32,.80,.05,.08),(.20,.87,.08,.08))): c.rock(f"arm_upper_{sd}",(k*x,y,z),s,"#59626f")
        for t in (.3,.65,.9):
            el=c.J("arm_lower_"+sd); wr=c.J("hand_"+sd); c.rock("arm_lower_"+sd,el*(1-t)+wr*t+A(k*.02,0,0),.06+.04*t,"#626c7a")
        c.rock("hand_"+sd,H_(c,sd),.095,"#4e5662")
        c.rock("leg_upper_"+sd,c.J("leg_upper_"+sd)*.4+c.J("leg_lower_"+sd)*.6+A(k*.02,0,-.04),.075,"#59626f")
        c.rock("foot_"+sd,c.J("foot_"+sd)+A(0,-.02,-.05),(.09,.055,.12),"#4e5662")
        for dx,dz,h in ((0,0,.22),(.07,.05,.14),(-.055,-.02,.11)):
            c.tube("arm_upper_"+sd,[(k*(.25+dx),.84,.04+dz),(k*(.27+dx*1.5),.89+h,.05+dz)],.026,"#7a8696","#d8f6ff",r1=.004,n=1,seg=5,mat="metal")
            c.ball("arm_upper_"+sd,(k*(.27+dx*1.5),.895+h,.05+dz),.018,"zap",sub=1)
    for i,(x,y,z,s) in enumerate(((0,.84,.12,.13),(-.13,.77,.14,.1),(.13,.77,.14,.1),(0,.62,.13,.1),(-.1,.72,-.12,.085),(.1,.72,-.12,.085),(0,.54,-.08,.07),(0,.45,.05,.1))):
        c.rock("chest" if y>.6 else "spine",(x,y,z),s,"#616b79")
    c.ball("chest",(0,.68,-.19),(.048,.06,.03),"zap",rough=.3,sub=2)
    for x0,y0,x1,y1 in ((0,.68,-.13,.78),(0,.68,.14,.76),(0,.68,-.11,.58),(0,.68,.09,.57),(0,.68,.01,.50)):
        pts=[(x0+(x1-x0)*t+r.uniform(-.015,.015),y0+(y1-y0)*t,-.2+.03*t) for t in (0,.33,.66,1)]
        c.tube("chest",pts,.009,"zap",r1=.003,n=1,seg=4,mat="glow")
    c.rock("head",c.head+A(0,.075,.02),(.075,.045,.075),"#545d6a")
    return c,False

def plague_doctor():
    c=biped("plague-doctor",3.6,dict(skin="#6f7260",eye="#9dff57",fume="#8dff3a",vein="#3a5a2a",robe="#26352c",leather="#3d2b1f",bone="#c9bd98"),hunch=.09,sx=.125,hx=.055,bulk=.68,arm=1.08,hip=.49,chest=.68,neck=.80,reach=.28,torso="robe",upper="robe",lower="leather",thigh="#201e20",shin="leather",boot="leather",feet_claws=False,head=.055,muzzle=.2,jaw=False,abs_=False,eyes=False)
    hy,z=c.head[1],c.head[2]
    c.cap("head",(0,hy+.02,z-.03),(0,hy-.035,z-.2),.048,.012,"bone",.008,bump=.3); c.cap("head",(0,hy+.04,z+.02),(0,hy,z+.06),.072,.06,"leather",.015,bump=.3)
    for sd,k in SIDES:
        c.tube("head",[(k*.03,hy+.022,z-.062),(k*.031,hy+.022,z-.076)],.022,"#6a6e76",r1=.022,n=1,seg=10,mat="metal"); c.ball("head",(k*.031,hy+.022,z-.08),(.014,.014,.006),"eye",sub=1)
    hat(c,.15,.06)
    c.cap("chest",(-.1,.775,.03),(.1,.775,.03),.055,.055,"leather",.02,bump=.3)
    robe(c,.54,.10,.085,.19,"robe")
    for i,x in enumerate((-.065,-.022,.022,.065)):
        c.ball("hips",(x,.49,-.105),(.016,.028,.016),"fume",sub=1); c.tube("hips",[(x,.517,-.105),(x,.535,-.105)],.01,"#8a8e96",r1=.01,n=1,mat="metal")
    c.tube("hips",[(-.1,.54,-.05),(-.05,.54,-.095),(.05,.54,-.095),(.1,.54,-.05)],.013,"leather",r1=.013)
    hr=H_(c,"right")
    c.tube("hand_right",[hr+A(.01,-.33,-.02),hr+A(.01,.02,-.02),hr+A(.015,.47,-.02)],.012,"#4a3222",r1=.012)
    for y,rr in ((.47,.055),(.57,.04)): c.tube("hand_right",[hr+A(.015,y,-.02),hr+A(.015,y+.015,-.02)],rr,"#7a6a3a",r1=rr,n=1,seg=8,mat="metal")
    for dx,dz in ((1,0),(-1,0),(0,1),(0,-1)): c.tube("hand_right",[hr+A(.015+dx*.04,.48,-.02+dz*.04),hr+A(.015+dx*.03,.57,-.02+dz*.03)],.005,"#7a6a3a",r1=.005,n=1,seg=4,mat="metal")
    c.ball("hand_right",hr+A(.015,.522,-.02),(.028,.035,.028),"fume",rough=.25)
    return c,True

def iron_warden():
    c=biped("iron-warden",3.8,dict(skin="#6f7d6a",eye="#ff5a2a",lock="#ff8a2a",vein="#4a3a30",iron="#585d66",rust="#7a4a2c",leather="#32241a"),hunch=.04,sx=.21,hx=.09,bulk=1.12,arm=.98,leg=1.15,hip=.43,chest=.63,neck=.79,legs="flat",claws=False,lower="iron",shin="iron",boot="iron",thigh="#2a2622",feet_claws=False,head=.058,muzzle=.4,reach=.33,spread=.15)
    hy,z=c.head[1],c.head[2]
    for y,rr in ((hy-.075,.105),(hy+.11,.1)):
        c.tube("head",[(rr*math.sin(a),y,z-.03+rr*math.cos(a)) for a in np.linspace(0,2*math.pi,13)],.011,"#4a4e56",r1=.011,n=1,seg=5,mat="metal")
    for i in range(10):
        a=2*math.pi*(i+.5)/10; c.tube("head",[(.105*math.sin(a),hy-.075,z-.03+.105*math.cos(a)),(.1*math.sin(a),hy+.11,z-.03+.1*math.cos(a)),(0,hy+.15,z-.03)],.0065,"#5a5e66",r1=.0065,n=2,seg=5,mat="metal")
    c.box("chest",(0,.70,-.09),(.135,.09,.06),"iron",r=.035,e=(8,0,0)); c.box("chest",(0,.70,.09),(.14,.11,.055),"iron",r=.035)
    c.box("spine",(0,.60,-.095),(.125,.016,.055),"rust",r=.008); c.box("hips",(0,.45,.01),(.13,.035,.095),"iron",r=.012)
    for x in (-.09,-.03,.03,.09): c.box("hips",(x,.375,-.085),(.026,.055,.009),"rust",r=.006,e=(-8,0,0),k=.002)
    for sd,k in SIDES:
        c.box("arm_upper_"+sd,(k*.235,.775,.02),(.085,.05,.095),"iron",r=.035,e=(0,0,-k*22))
        for dx,dz in ((0,0),(.05,.05),(.04,-.05)): c.tube("arm_upper_"+sd,[(k*(.24+dx),.81-dx*.4,.02+dz),(k*(.27+dx*1.6),.91-dx*.5,.02+dz*1.5)],.02,"rust","#c8c0b0",mat="metal")
        chain(c,"hand_"+sd,H_(c,sd)+A(k*.02,.02,.03),H_(c,sd)+A(k*.05,-.16,.03),5)
    for x0,x1 in ((-.13,.1),(.13,-.1)): chain(c,"chest",(x0,.77,-.155),(x1,.61,-.165),10)
    c.box("chest",(0,.665,-.18),(.033,.035,.014),"rust",r=.008); c.ball("chest",(0,.66,-.197),(.007,.014,.005),"lock")
    hr=H_(c,"right"); ball=hr+A(.05,-.21,-.09); chain(c,"hand_right",hr,ball+A(0,.06,0),5,r=.017)
    c.ball("hand_right",ball,.068,"#4a4e56",mat="metal",sub=2)
    for d in ((1,0,0),(-1,0,0),(0,-1,0),(0,0,1),(0,0,-1),(.7,.7,0),(-.7,-.7,0),(0,-.7,-.7)):
        d=np.array(d,float); c.tube("hand_right",[ball+d*.055,ball+d*.125],.019,"rust","#c8c0b0",n=1,seg=5,mat="metal")
    return c,False

def ash_queen():
    c=biped("ash-queen",3.7,dict(skin="#b5aba8",eye="#ff7a1e",ember="#ffa02e",vein="#e8601a",dress="#2b2126",red="#6b2216",gold="#8a6a34",leg="#1a1416"),hunch=.02,sx=.11,hx=.045,bulk=.66,arm=1.02,hip=.49,chest=.68,neck=.81,reach=.27,spread=.4,thigh="leg",shin="leg",boot="leg",feet_claws=False,head=.058,muzzle=.2,abs_=False)
    hy,z=c.head[1],c.head[2]
    c.cap("chest",(0,.68,.0),(0,.73,-.01),.07,.095,"dress",.012,bump=.3); c.cap("spine",(0,.54,.03),(0,.64,.02),.06,.058,"dress",.02,bump=.3)
    c.ball("chest",(0,.71,-.098),(.018,.028,.01),"ember")
    for i in range(9):
        a=2*math.pi*i/9; x,zz=.062*math.sin(a),z-.005+.062*math.cos(a); h=.16 if i in(4,5) else .09+.03*(i%2)
        c.tube("head",[(x,hy+.055,zz),(x*1.25,hy+.055+h*.6,zz+.01),(x*1.35,hy+.055+h,zz+.02)],.012,"#241618","gold",mat="metal")
        c.ball("head",(x*1.36,hy+.07+h,zz+.02),(.008,.016,.008),"ember",sub=1)
    for i in range(7):
        x=-.06+i*.02
        c.tube("head",[(x,hy+.04,z+.055),(x*2,hy-.08,z+.13),(x*2.6,hy-.2,z+.12+abs(x)*.3),(x*2.2,hy-.3,z+.2)],.018,"#140c0e","#7a2a14")
    for sd,k in SIDES:
        c.strip("chest",[(k*.02,.82,.06),(k*.09,.80,.04),(k*.13,.77,.01)],[(k*.03,.94,.1),(k*.14,.92,.06),(k*.21,.85,.0)],"red",ragged=.02)
        c.strip("chest",[(k*.04,.77,.09),(k*.13,.75,.07)],[(k*.09,.12,.33),(k*.27,.14,.22)],"red",n=9,ragged=.05)
        hd=H_(c,sd); c.ball("hand_"+sd,hd+A(0,-.11,-.04),.035,"ember",rough=.35,sub=2)
    robe(c,.54,.05,.07,.27,"dress",n=16,hem="ember"); robe(c,.53,.30,.085,.175,"red",n=12,seed=4)
    for x,y,zz in ((-.3,.8,.03),(.32,.72,.05),(-.27,.55,-.06),(.25,.9,-.02),(.03,1.08,.14),(-.16,1.02,.1)): c.rock("chest",(x,y,zz),.022,"#ff8a2a",sub=1,mat="glow")
    return c,True

def frost_titan():
    c=biped("frost-titan",4.4,dict(skin="#7a9cbc",eye="#e6fbff",ice="#bfe9ff",vein="#2a5a8a",fur="#dbe4ea",hide="#4a3a30"),hunch=.11,sx=.23,hx=.095,bulk=1.32,arm=1.08,leg=1.15,hip=.43,chest=.63,neck=.79,reach=.31,spread=.15,head=.062,muzzle=.45,claws=False)
    hy,z=c.head[1],c.head[2]
    def crystal(b,a,d,r): c.tube(b,[a,d],r,"#7ab8e8","#f0fdff",n=1,seg=5,mat="metal")
    for sd,k in SIDES:
        c.tube("head",[(k*.05,hy+.04,z),(k*.12,hy+.09,z+.02),(k*.17,hy+.08,z-.08),(k*.16,hy+.14,z-.16)],.03,"#6a90b0","#f0fdff",ridge=.15)
        for dx,y,h,sp in ((.0,.82,.19,.03),(.07,.79,.14,.1),(-.05,.86,.11,-.02)): crystal("arm_upper_"+sd,(k*(.24+dx),y,.04),(k*(.24+dx+sp),y+h,.07),.04)
        el=c.J("arm_lower_"+sd); wr=c.J("hand_"+sd)
        for t,o in ((.35,A(k*.09,.03,.06)),(.6,A(k*.1,0,.02)),(.85,A(k*.08,-.02,-.05))):
            p=el*(1-t)+wr*t; crystal("arm_lower_"+sd,p,p+o,.033)
        c.rock("hand_"+sd,H_(c,sd)+A(0,.01,-.01),.082,"#a8d8f8",mat="metal")
        for dx in (-.05,0,.05): crystal("hand_"+sd,H_(c,sd)+A(dx,-.03,-.04),H_(c,sd)+A(dx*1.4,-.11,-.11),.022)
    for x,y,zz,dx,dy,dz,r in ((-.1,.85,.14,-.07,.17,.12,.055),(0,.83,.16,0,.22,.18,.066),(.1,.85,.14,.06,.14,.1,.048),(-.08,.73,.17,-.04,.07,.17,.048),(.08,.71,.17,.05,.09,.19,.05),(0,.61,.14,0,.02,.14,.034)):
        crystal("chest",(x,y,zz),(x+dx,y+dy,zz+dz),r)
    for i in range(7):
        x=-.045+i*.015; crystal("jaw",(x,hy-.08,z-.09),(x*1.3,hy-.17-(.05 if i==3 else .02*(i%2)),z-.1),.012)
    for i in range(30):
        a=-2.2+4.4*i/29; p=(.19*math.sin(a),.815-.03*abs(math.sin(a)),.04+.13*math.cos(a))
        c.tube("chest",[p,(p[0]*1.18,p[1]-.075,p[2]*1.2)],.026,"fur","#8a9aaa",n=1,seg=5)
    robe(c,.46,.25,.13,.17,"hide",n=12)
    c.ball("chest",(0,.66,-.175),(.035,.05,.02),"eye",rough=.2)
    return c,False

def sky_reaper():
    c=biped("sky-reaper",3.0,dict(skin="#cfc8b4",eye="#b98cff",soul="#c9a2ff",vein="#8a7a9a",robe="#1d1b26",wing="#2e2842"),hunch=.1,sx=.13,hx=.06,bulk=.55,arm=1.0,hip=.50,chest=.68,neck=.81,legs=None,reach=.33,spread=.45,head=.066,muzzle=.25,abs_=False,torso="#2a2630")
    hy,z=c.head[1],c.head[2]
    c.cap("head",(0,hy+.06,z+.03),(0,hy-.02,z+.07),.085,.075,"robe",.004,bump=.4); c.cap("head",(0,hy+.02,z-.07),(0,hy+.02,z-.02),.066,.06,"skin",.003,bump=.3)
    for sd,k in SIDES: c.ball("head",(k*.028,hy+.03,z-.128),(.014,.012,.008),"eye",sub=1)
    c.tube("head",[(0,hy+.13,z),(0,hy+.17,z+.07),(0,hy+.15,z+.16)],.05,"robe")
    for i in range(5):
        y=.73-i*.033
        for sd,k in SIDES: c.tube("chest",[(k*.012,y+.012,.07),(k*.098,y,-.01),(k*.055,y-.012,-.085),(k*.01,y-.016,-.09)],.009,"skin",r1=.006)
    c.ball("chest",(0,.67,-.02),(.038,.048,.035),"soul",rough=.3)
    for i in range(7): c.ball("spine" if i<3 else "hips",(0,.6-i*.036,.03+.008*i),.019,"skin",mat="skin",sub=1)
    robe(c,.52,.12,.07,.15,"robe",n=13)
    for sd,k in SIDES:
        c.joint("wing_"+sd,"chest",(k*.06,.74,.09))
        arm=[(k*.06,.74,.09),(k*.24,.93,.14),(k*.45,1.02,.16),(k*.70,.90,.17)]
        c.tube("wing_"+sd,arm,.026,"skin",r1=.008)
        for tip in ((.72,.66,.19),(.60,.47,.20),(.43,.40,.19),(.24,.43,.17)):
            c.tube("wing_"+sd,[(k*.45,1.02,.16),(k*(tip[0]+.03),(1.02+tip[1])/2+.05,.18),(k*tip[0],tip[1],tip[2])],.012,"skin",r1=.002)
        pts=[(k*.70,.90,.172),(k*.72,.66,.192),(k*.60,.47,.202),(k*.43,.40,.192),(k*.24,.43,.172),(k*.08,.60,.11)]
        top=[(k*.45,1.02,.165)]*len(pts)
        c.strip("wing_"+sd,top,pts,"wing",n=5,ragged=.025)
    hr=H_(c,"right")
    c.tube("hand_right",[hr+A(0,-.36,.06),hr,hr+A(0,.45,-.08)],.012,"#3a2a20",r1=.012)
    top=hr+A(0,.45,-.08)
    c.blade("hand_right",top,[(.035,.03),(.06,-.12),(.02,-.27),(-.09,-.36),(-.02,-.23),(0,-.11),(-.025,.02)],.012,"#8a90a0")
    c.tube("hand_right",[top+A(0,-.02,-.02),top+A(0,.0,-.12),top+A(0,-.025,-.24),top+A(0,-.09,-.36)],.005,"soul",r1=.002,n=3,seg=4,mat="glow")
    return c,dict(float_=True)

BOSSES={n.replace("_","-"):globals()[n] for n in ("gravedigger","voltaic_butcher","brood_mother","storm_colossus","plague_doctor","iron_warden","ash_queen","frost_titan","sky_reaper","void_overlord")}

OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","public","assets","models","enemies")
HEIGHT={"gravedigger":3.4,"voltaic-butcher":3.6,"brood-mother":3.2,"storm-colossus":4.2,"plague-doctor":3.6,"iron-warden":3.8,"ash-queen":3.7,"frost-titan":4.4,"sky-reaper":3.0,"void-overlord":4.8}
def extra(c,a):
    """wings, spider legs, abdomen"""
    Z=(0,0,0)
    for name,(L,d) in a.items():
        for j in c.joints:
            if j.startswith("wing_"):
                k=1 if j.endswith("right") else -1; amp=dict(idle=22,move=34,attack=40,summon=45,hit=12).get(name,0)
                if name=="death": d[(j,"rotation")]=[(0,Z),(1.3,(0,-k*50,-k*35)),(L,(0,-k*55,-k*40))]
                elif name=="move": d[(j,"rotation")]=[(0,Z),(L*.25,(0,k*12,k*amp)),(L*.5,Z),(L*.75,(0,-k*10,-k*amp)),(L,Z)]
                else: d[(j,"rotation")]=[(0,Z),(L*.35,(0,k*12,k*amp)),(L*.7,(0,-k*8,-k*amp*.4)),(L,Z)]
            if j.startswith("spider_"):
                k=1 if j.endswith("right") else -1; ph=(("abc".index(j.split("_")[1]))+(k>0))%2
                if name=="move":
                    q=[(0,k*18,0),(0,0,k*14),(0,-k*18,0),(0,0,0)]; q=q[2*ph:]+q[:2*ph]
                    d[(j,"rotation")]=[(L*i/4,q[i%4]) for i in range(5)]
                elif name=="death": d[(j,"rotation")]=[(0,Z),(1.4,(0,0,-k*45)),(L,(0,0,-k*55))]
                elif name in("attack","summon"): d[(j,"rotation")]=[(0,Z),(L*.45,(0,0,k*(16 if j.split("_")[1]=="a" else 4))),(L,Z)]
        if "abdomen" in c.joints: d[("abdomen","rotation")]=[(0,Z),(L*.5,(-14 if name in("attack","summon") else 4,0,0)),(L,Z)]

def build(slug,outdir=OUT,res=56):
    c,flags=BOSSES[slug](); flags=flags if isinstance(flags,dict) else dict(ranged=flags)
    os.makedirs(outdir,exist_ok=True)
    a=clips(c,**flags); extra(c,a)
    n,h=export(c,a,f"{outdir}/{slug}.glb",res,HEIGHT[slug])
    print(slug,n,"tris",h,"m",os.path.getsize(f"{outdir}/{slug}.glb")//1024,"KB",flush=True)

SPAWN_SCALE=.3  # the small copies a boss calls (#207)

def enlarge_head(c,k=1.4):
    """spawns read as small versions of their master: same design, bigger head"""
    pivot=c.joints["neck"][1]; grow=lambda p:pivot+(p-pivot)*k
    head=("head","jaw")
    c.prims=[(p[:2]+(grow(p[2]),grow(p[3]),p[4]*k,p[5]*k)+p[6:]) if p[0]=="cap" and p[1] in head else
             (p[:2]+(grow(p[2]),p[3]*k,p[4],p[5]*k)+p[6:]) if p[0]=="box" and p[1] in head else p for p in c.prims]
    c.rigid=[(b,grow(v),f,col,mat) if b in head else (b,v,f,col,mat) for b,v,f,col,mat in c.rigid]
    for j in head: c.joints[j]=(c.joints[j][0],grow(c.joints[j][1]))

def build_spawn(slug,outdir=OUT):
    """<slug>-spawn: what the boss calls during the fight"""
    c,flags=BOSSES[slug](); flags=flags if isinstance(flags,dict) else dict(ranged=flags)
    if slug=="sky-reaper": flags=dict(flags,ranged=True)
    enlarge_head(c,1.25); a=clips(c,summon=False,**flags); extra(c,a); c.slug=f"{slug}-spawn"
    n,h=export(c,a,f"{outdir}/{c.slug}.glb",26,round(HEIGHT[slug]*SPAWN_SCALE,2))
    print(c.slug,n,"tris",h,"m",os.path.getsize(f"{outdir}/{c.slug}.glb")//1024,"KB",flush=True)

if __name__=="__main__":
    for s in sys.argv[1:] or BOSSES: build(s); build_spawn(s)
