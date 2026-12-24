"""Shared humanoid anatomy and clips. Coordinates are fractions of the creature height."""
import numpy as np
from kit import *
SIDES=(("right",1),("left",-1))

def biped(slug,H,pal,*,hip=.45,chest=.66,neck=.80,sx=.17,hx=.075,hunch=.07,bulk=1.0,arm=1.0,leg=1.0,reach=.30,spread=.10,
          legs="digi",head=.062,muzzle=1.0,jaw=True,claws=True,eyes=True,abs_=True,upper="skin",lower="skin",thigh="skin",shin="skin",torso="skin",boot="skin",feet_claws=True):
    c=Creature(slug,H,pal); s=c
    hz=-hunch
    c.joint("hips","root",(0,hip,.03)); c.joint("spine","hips",(0,hip+.07,.035)); c.joint("chest","spine",(0,(hip+chest)/2+.05,.02))
    c.joint("neck","chest",(0,neck,hz*.4)); hy=neck+.055; hzz=hz-.05; c.joint("head","neck",(0,hy,hz*.8-.01)); c.joint("jaw","head",(0,hy-.02,hzz))
    c.head=A(0,hy,hzz)
    B=bulk
    c.cap("hips",(0,hip,.04),(0,hip-.03,.04),.075*B,.065*B,torso)
    c.cap("spine",(0,hip+.02,.035),(0,hip+.11,.02),.07*B,.085*B,torso,.035)
    c.cap("chest",(0,chest-.05,.015),(0,chest+.08,.01),.10*B,.135*B,torso,.045)
    c.cap("chest",(0,neck-.02,.075),(0,chest+.01,.095),.085*B,.055*B,torso,.035)
    for sd,k in SIDES:
        c.cap("chest",(k*.035,chest+.05,-.07*B),(k*.12*B,chest+.085,-.04*B),.062*B,.052*B,torso,.022)
        c.cap("chest",(k*.04,neck,.05),(k*sx*.95,neck-.04,.035),.075*B,.068*B,torso,.035)
        if abs_:
            for i in range(3): c.cap("spine",(k*.022,chest-.06-i*.04,-.07*B+i*.004),(k*.04,chest-.06-i*.04,-.07*B+i*.004),.023*B,.021*B,torso,.012)
    # neck and skull
    c.cap("neck",(0,neck-.02,0),(0,hy-.02,hz*.8),.065*B,.047*B,torso,.035)
    h=head; hy_,z0=hy,hzz
    c.cap("head",(0,hy_+h*.45,z0+h*.3),(0,hy_+h*.2,z0-h*.7),h,h*.8,"skin",.012,bump=.6)
    c.cap("head",(0,hy_,z0-h*.7),(0,hy_-h*.25,z0-h*(.7+1.2*muzzle)),h*.7,h*.45,"skin",.012,bump=.6)
    for sd,k in SIDES:
        c.cap("head",(k*h*.2,hy_+h*.62,z0-h*.9),(k*h*1.0,hy_+h*.62,z0-h*.25),h*.33,h*.25,"skin",.006,bump=.4)
        c.cap("head",(k*h*.52,hy_+h*.2,z0-h*1.07),(k*h*.62,hy_+h*.2,z0-h*1.07),h*.27,h*.27,"#140808",.004,sub=True)
        if eyes: c.ball("head",(k*h*.52,hy_+h*.2,z0-h*.84),(h*.17,h*.13,h*.14),"eye",sub=1)
    my=hy_-h*.62; mz=z0-h*(1.0+1.2*muzzle)
    c.cap("head",(0,my,mz+h*.1),(0,my+h*.1,z0-h*.6),h*.3,h*.4,"#2a0807",.006,sub=True)
    if jaw:
        jy=hy_-h*1.05
        c.cap("jaw",(0,jy,z0-h*.3),(0,jy-h*.1,mz+h*.35),h*.52,h*.3,"skin",.008,bump=.4)
        for i in range(-3,4):
            x=i*h*.15; z=mz+h*.2+abs(i)*h*.2; L=h*(.55 if i in(-2,2) else .32)
            c.tube("head",[(x,my+h*.08,z),(x,my-L,z-h*.05)],h*.085,"#c8b48c","#efe6cc",n=3,seg=5)
            c.tube("jaw",[(x*.9,jy+h*.15,z+h*.2),(x*.9,jy+h*.15+L*.8,z+h*.15)],h*.075,"#c8b48c","#efe6cc",n=3,seg=5)
    # arms
    for sd,k in SIDES:
        sh=A(k*(sx+.01),neck-.06,.02); wr=A(k*(sx+reach*.55+spread*.4),neck-.06-reach*arm*1.22,-.06); el=(sh+wr)/2+A(k*.02,.01,.09)
        c.joint(f"arm_upper_{sd}","chest",sh); c.joint(f"arm_lower_{sd}",f"arm_upper_{sd}",el); c.joint(f"hand_{sd}",f"arm_lower_{sd}",wr)
        c.cap(f"arm_upper_{sd}",sh+A(-k*.01,0,0),sh+A(k*.02,-.01,0),.088*B,.075*B,upper,.03)
        c.cap(f"arm_upper_{sd}",sh+A(k*.02,-.03,0),el,.062*B,.04*B,upper)
        c.cap(f"arm_upper_{sd}",sh*.6+el*.4+A(0,0,-.022),sh*.3+el*.7+A(0,0,-.015),.05*B,.032*B,upper,.018)
        c.cap(f"arm_lower_{sd}",el,wr,.046*B,.032*B,lower,.02)
        c.cap(f"arm_lower_{sd}",el*.8+wr*.2,el*.5+wr*.5,.064*B,.042*B,lower,.028)
        hand=wr+A(k*.01,-.055*B,-.022)
        c.cap(f"hand_{sd}",wr,hand,.038*B,.045*B,lower,.012)
        setattr(c,f"hand_{sd}",hand)
        for j,dx in enumerate((-.03,0,.028)):
            p0=hand+A(k*dx*B,-.01,-.015); p1=p0+A(k*dx*.5,-.055*B,-.025); p2=p1+A(k*dx*.1,-.038*B,.008)
            c.cap(f"hand_{sd}",p0,p1,.018*B,.014*B,lower,.008); c.cap(f"hand_{sd}",p1,p2,.014*B,.011*B,lower,.005)
            if claws: c.tube(f"hand_{sd}",[p2,p2+A(0,-.035,-.018),p2+A(-k*.004,-.058,-.058)],.013*B,"#1c1412","#b4a488")
        t=wr*.35+hand*.65+A(-k*.045*B,0,-.02); c.cap(f"hand_{sd}",wr,t,.022*B,.016*B,lower,.012)
    if legs:
        for sd,k in SIDES:
            top=A(k*hx,hip-.02,.04); foot=A(k*(hx+.085),.035,.0)
            if legs=="digi": knee=A(k*(hx+.07),hip*.62,-.07); ankle=A(k*(hx+.075),hip*.3,.085)
            else: knee=A(k*(hx+.045),hip*.53,-.025); ankle=A(k*(hx+.075),.075,.03)
            c.joint(f"leg_upper_{sd}","hips",top); c.joint(f"leg_lower_{sd}",f"leg_upper_{sd}",knee); c.joint(f"foot_{sd}",f"leg_lower_{sd}",ankle)
            c.cap(f"leg_upper_{sd}",top,knee,.072*B*leg,.04*B*leg,thigh,.03)
            c.cap(f"leg_lower_{sd}",knee,ankle,.042*B*leg,.026*B*leg,shin,.016)
            c.cap(f"leg_lower_{sd}",knee*.8+ankle*.2+A(0,0,.025),knee*.45+ankle*.55+A(0,0,.01),.042*B*leg,.026*B*leg,shin,.018)
            c.cap(f"foot_{sd}",ankle,foot,.028*B*leg,.03*B*leg,boot,.014)
            for dx in (-.042,0,.042):
                p=foot+A(dx*B,-.012,-.095); c.cap(f"foot_{sd}",foot,p,.028*B*leg,.017*B*leg,boot,.014)
                if feet_claws: c.tube(f"foot_{sd}",[p,p+A(0,.006,-.032),p+A(0,-.02,-.062)],.013*B,"#1c1412","#b4a488")
    return c

def T(bone,keys,kind="rotation"): return {(bone,kind):keys}
def clips(c,ranged=False,float_=False,summon=True):
    Z=(0,0,0); out={}
    def both(f): 
        d={}
        for sd,k in SIDES: d.update(f(sd,k))
        return d
    def wave(L,a,b=Z): return [(0,b),(L*.5,a),(L,b)]
    # idle: breathing
    L=2.4; d={}
    d.update(T("chest",wave(L,(3,0,0)))); d.update(T("head",[(0,Z),(L*.3,(2,9,0)),(L*.7,(-3,-8,0)),(L,Z)])); d.update(T("jaw",wave(L,(-7,0,0))))
    d.update(both(lambda sd,k:{**T("arm_upper_"+sd,wave(L,(3,0,k*4))),**T("arm_lower_"+sd,wave(L,(6,0,0)))}))
    d.update(T("root",wave(L,(0,.02,0) if float_ else (0,-.008,0)) ,"position"))
    out["idle"]=(L,d)
    # move
    L=1.3; d={}
    for sd,k in SIDES:
        ph=lambda v:[(0,v[0]),(L*.25,v[1]),(L*.5,v[2]),(L*.75,v[3]),(L,v[0])]
        p=lambda a:a if k>0 else a[2:]+a[:2]
        if float_: d.update(T("arm_upper_"+sd,wave(L,(22,0,k*14),(10,0,k*6))))
        else:
            d.update(T("leg_upper_"+sd,ph(p([(30,0,0),(0,0,0),(-28,0,0),(6,0,0)]))))
            d.update(T("leg_lower_"+sd,ph(p([(-8,0,0),(-4,0,0),(-16,0,0),(-48,0,0)]))))
            d.update(T("foot_"+sd,ph(p([(-14,0,0),(2,0,0),(26,0,0),(18,0,0)]))))
            d.update(T("arm_upper_"+sd,ph(p([(-20,0,0),(0,0,0),(24,0,0),(0,0,0)]))))
            d.update(T("arm_lower_"+sd,ph(p([(6,0,0),(10,0,0),(24,0,0),(12,0,0)]))))
    d.update(T("chest",[(0,(-6,6,0)),(L*.5,(-6,-6,0)),(L,(-6,6,0))])); d.update(T("head",[(0,(5,-4,0)),(L*.5,(5,4,0)),(L,(5,-4,0))]))
    d.update(T("hips",[(0,(-5,-6,2)),(L*.5,(-5,6,-2)),(L,(-5,-6,2))]))
    d.update(T("root",[(0,(0,-.012,0)),(L*.25,(0,.012,0)),(L*.5,(0,-.012,0)),(L*.75,(0,.012,0)),(L,(0,-.012,0))],"position"))
    out["move"]=(L,d)
    # attack
    L=1.3; d={}
    if ranged:
        d.update(both(lambda sd,k:{**T("arm_upper_"+sd,[(0,Z),(.55,(55,0,k*55)),(.8,(95,-k*20,k*5)),(.95,(85,-k*20,0)),(L,Z)]),**T("arm_lower_"+sd,[(0,Z),(.55,(70,0,0)),(.8,(5,0,0)),(L,Z)])}))
        d.update(T("chest",[(0,Z),(.55,(14,0,0)),(.8,(-18,0,0)),(L,Z)])); d.update(T("jaw",[(0,Z),(.55,(-10,0,0)),(.8,(-35,0,0)),(L,Z)]))
    else:
        d.update(T("arm_upper_right",[(0,Z),(.5,(150,0,35)),(.62,(160,0,35)),(.8,(45,-20,-5)),(1.0,(35,-20,-5)),(L,Z)]))
        d.update(T("arm_lower_right",[(0,Z),(.5,(55,0,0)),(.8,(5,0,0)),(L,Z)]))
        d.update(T("arm_upper_left",[(0,Z),(.5,(-20,0,-25)),(.8,(30,0,-35)),(L,Z)]))
        d.update(T("chest",[(0,Z),(.55,(14,-28,0)),(.8,(-24,24,0)),(1.0,(-20,18,0)),(L,Z)])); d.update(T("jaw",[(0,Z),(.55,(-32,0,0)),(.9,(-8,0,0)),(L,Z)]))
        d.update(T("head",[(0,Z),(.55,(8,18,0)),(.8,(10,-14,0)),(L,Z)]))
        d.update(T("root",[(0,Z),(.55,(0,.015,.02)),(.8,(0,-.03,-.07)),(L,Z)],"position"))
    out["attack"]=(L,d)
    # hit
    L=.55; d={}
    d.update(T("chest",[(0,Z),(.12,(18,10,4)),(L,Z)])); d.update(T("head",[(0,Z),(.12,(22,-8,0)),(L,Z)])); d.update(T("jaw",[(0,Z),(.12,(-24,0,0)),(L,Z)]))
    d.update(both(lambda sd,k:T("arm_upper_"+sd,[(0,Z),(.14,(-18,0,k*18)),(L,Z)])))
    d.update(T("root",[(0,Z),(.14,(0,-.008,.035)),(L,Z)],"position")); out["hit"]=(L,d)
    # death: knees give way, then falls on its back
    L=2.2; d={}
    d.update(T("root",[(0,Z),(.45,(8,0,0)),(1.3,(78,0,0)),(1.5,(84,0,0)),(L,(84,0,0))]))
    d.update(T("root",[(0,Z),(.45,(0,-.03,.02)),(1.3,(0,.09,.05)),(1.5,(0,.075,.05)),(L,(0,.075,.05))],"position"))
    d.update(T("chest",[(0,Z),(.4,(20,12,0)),(1.3,(-4,0,0)),(L,Z)])); d.update(T("head",[(0,Z),(.4,(25,0,10)),(1.5,(-12,24,8)),(L,(-12,24,8))])); d.update(T("jaw",[(0,Z),(.4,(-35,0,0)),(L,(-25,0,0))]))
    d.update(both(lambda sd,k:{**T("arm_upper_"+sd,[(0,Z),(.45,(35,0,k*30)),(1.4,(-4,0,k*48)),(L,(-4,0,k*48))]),**T("leg_upper_"+sd,[(0,Z),(.45,(38,0,k*4)),(1.4,(6,0,k*10)),(L,(6,0,k*10))]),**T("leg_lower_"+sd,[(0,Z),(.45,(-72,0,0)),(1.4,(-12,0,0)),(L,(-12,0,0))])}))
    out["death"]=(L,d)
    if summon:
        L=2.4; d={}
        d.update(both(lambda sd,k:{**T("arm_upper_"+sd,[(0,Z),(.5,(40,0,k*45)),(1,(140,0,k*30)),(1.6,(146,0,k*38)),(1.95,(55,0,k*12)),(L,Z)]),**T("arm_lower_"+sd,[(0,Z),(1,(28,0,0)),(1.6,(16,0,0)),(L,Z)])}))
        d.update(T("chest",[(0,Z),(.5,(-12,0,0)),(1,(14,0,0)),(1.6,(17,0,0)),(1.95,(-16,0,0)),(L,Z)])); d.update(T("head",[(0,Z),(1,(24,0,0)),(1.6,(26,0,0)),(L,Z)])); d.update(T("jaw",[(0,Z),(1,(-38,0,0)),(1.6,(-42,0,0)),(L,Z)]))
        d.update(T("root",[(0,Z),(.5,(0,-.02,0)),(1,(0,.015,0)),(1.95,(0,-.025,0)),(L,Z)],"position"))
        out["summon"]=(L,d)
    return out
