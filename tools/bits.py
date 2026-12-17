from cut import *
import cut
from PIL import ImageFilter
def add(n,s):
    P[n]=dict(pts=[tuple(map(float,(q.rstrip('!')+(',1' if q[-1]=='!' else ',0')).split(','))) for q in s.split()])
K='img/shapes/klubnika-v-shokolade-'
def piece(src,s,out,up=2,R=6):
    add(src+'#',s);P[src+'#']['R']=R
    e=P.pop(src+'#');sv=P.get(src);P[src]=e;im,_=cut.cut(src,save=False)
    if sv: P[src]=sv
    else: del P[src]
    im=im.crop(im.getbbox());im=im.resize((im.width*up,im.height*up),Image.LANCZOS);im.save(f'{OUT}/_{out}.png');return im
piece(K+'square','459,465 468,458 480,456 492,463 499,466 504,468 503,455 500,445 504,445 508,458 511,470 518,467 523,458 525,445 530,444 533,458 529,470 540,478 549,490 551,505 545,520 536,540 527,556 517,574 507,586 494,590 482,584 474,568 465,547 458,523 453,500 457,480 463,474','strawberry',R=5)
t=np.linspace(0,2*np.pi,26,endpoint=False)
piece('img/shapes/blueberry-banana-heart',' '.join(f'{397.4+18.6*np.sin(a):.1f},{727-16.8*np.cos(a):.1f}!' for a in t),'blueberry',up=4,R=2)
piece(K+'heart','599.7,473! 675.3,529.4! 647.5,568! 571,513!','chocolate',R=3)
def candle(f,x,yt,ys,yb,hw,out,ww=2.2,dx=0):
    s=f'{x-ww},{yt} {x+ww},{yt} {x+ww},{(yt+ys)/2} {x+hw},{ys} {x+hw+dx/2},{(ys+yb)/2} {x+hw+dx},{yb}! {x-hw+dx},{yb}! {x-hw+dx/2},{(ys+yb)/2} {x-hw},{ys} {x-ww},{(yt+ys)/2}'
    return piece('img/decor/'+f,s,out,up=2,R=3)
candle('svechi-bordo',208,45,76,320,8,'c-bordo')
for i,(x,yb) in enumerate(((178.9,231),(217.8,232),(256.7,234),(296.7,236),(334.4,238))): candle('svechi-mix',x,55,84,yb,5.6,f'c-mix{i}')
candle('svechi-rozovye',253.7,83,98,280,5.8,'c-rozovye',ww=3)
candle('svechi-sinie',243,10,30,342,8.2,'c-sinie',ww=3.5)
# таңқурай: сайтта суреті жоқ, сондықтан сфералардан есептеп саламыз
n=300;yy,xx=np.mgrid[0:n,0:n].astype(float);Z=np.full((n,n),-1e9);N=np.zeros((n,n,3));ID=np.zeros((n,n))
rng=np.random.default_rng(4);k=0
for r,phi in enumerate(np.linspace(-.95,1.25,9)):
    ry=118*np.sin(phi)*1.0;rr=96*np.cos(phi)**.75*(1 if phi<0 else 1-.22*phi);m=max(3,int(2*np.pi*rr/33))
    for j in range(m):
        th=2*np.pi*(j+.5*(r%2))/m+rng.uniform(-.05,.05);cx=150+rr*np.sin(th);cz=rr*np.cos(th);cy=150+ry;R=20+rng.uniform(-1.5,1.5)
        if cz<-30: continue
        d=R*R-(xx-cx)**2-(yy-cy)**2;z=cz+np.sqrt(np.maximum(d,0));h=(d>0)&(z>Z);Z[h]=z[h];k+=1
        N[h]=np.stack([(xx-cx),(yy-cy),np.sqrt(np.maximum(d,0))],-1)[h]/R;ID[h]=rng.uniform(.9,1.1)
A=(Z>-1e8).astype(float);Lr=np.array([-.45,-.65,.62]);Lr/=np.linalg.norm(Lr);dif=np.clip((N*Lr).sum(-1),0,1)
occ=np.clip((Z+20)/110,0,1);H=np.clip((N*(Lr+[0,0,1])/np.linalg.norm(Lr+[0,0,1])).sum(-1),0,1)
rim=1-N[...,2]
col=np.array([.80,.07,.17])*(.34+.78*dif[...,None])*(.45+.6*occ[...,None])*ID[...,None]+np.array([.45,.02,.10])*(.25*rim)[...,None]+(.55*H**38)[...,None]+(.10*H**6)[...,None]
im=Image.fromarray((np.dstack([np.clip(col,0,1),A])*255).astype(np.uint8),'RGBA');im=im.crop(im.getbbox()).resize((150,160),Image.LANCZOS);im.save(OUT+'/_raspberry.png')
