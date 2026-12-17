from cut import *
import cut
# 1) Марс: кадрға сыймай қалған сұр түбін жалғау
im=np.asarray(Image.open(ROOT+'/img/mars.jpg').convert('RGB'),float)/255
H,W=im.shape[:2];NH=870
a=np.pad(im,((0,NH-H),(0,0),(0,0)),'edge')
yy,xx=np.mgrid[0:NH,0:W]
grey=(np.abs(a[...,0]-a[...,2])<.085)&(a.mean(-1)>.22)&(a.mean(-1)<.62)&(yy<H-4)
th=Image.new('L',(W,NH),0);ImageDraw.Draw(th).polygon([(0,640),(22,648),(52,680),(64,722),(98,734),(140,754),(172,806),(172,NH),(0,NH)],fill=255);th=np.asarray(th)>0
ell=(yy>600+0*xx)&(yy<625+216*np.sqrt(np.clip(1-((xx-401)/384.)**2,0,1)));low=yy>560+150*np.sqrt(np.clip(1-((xx-401)/400.)**2,0,1))+25
known=(grey&ell&low&~th).astype(float);known[:,790:]=0
known=(blur(known,2)>.93).astype(float)
miss=th|(yy>=H-3)
num=np.zeros_like(a);den=np.zeros((NH,W))
for s,w in ((14,1),(40,.02),(90,.0005)): num+=w*blur(a*known[...,None],s);den+=w*blur(known,s)
base=num/np.maximum(den,1e-9)[...,None]
hp=a-blur(a,5);py,px,ph,pw=752,215,44,200;T=hp[py:py+ph,px:px+pw]
T=np.concatenate([T,T[::-1]],0);T=np.concatenate([T,T[:,::-1]],1);tex=np.tile(T,(NH//T.shape[0]+1,W//T.shape[1]+1,1))[:NH,:W]
shade=1-.16*np.clip((yy-770)/75,0,1)[...,None]
fill=(base+tex)*shade
m=np.clip(blur(miss.astype(float),3)*1.0,0,1)[...,None];m=np.maximum(m,miss[...,None])
out=a*(1-m)+fill*m
Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save(ROOT+'/img/mars-ext.jpg',quality=97)
cut.cut('img/mars-ext'); os.replace(OUT+'/mars-ext.png',OUT+'/mars-round.png')
def prem(n):
    im,_=cut.cut(n,save=False);A=np.asarray(im,float)/255;A=A.copy();A[...,:3]*=A[...,3:];return A
def store(A,n):
    al=A[...,3];B=np.dstack([A[...,:3]/np.maximum(al,1e-4)[...,None],al]);B[al<.004]=0
    ys,xs=np.where(al>.02);b=(max(xs.min()-2,0),max(ys.min()-2,0),xs.max()+3,ys.max()+3)
    Image.fromarray((np.clip(B,0,1)*255+.5).astype(np.uint8),'RGBA').crop(b).save(f'{OUT}/{n}.png')
def smp(A,x,y):
    h,w=A.shape[:2];ok=(x>=0)&(y>=0)&(x<=w-1)&(y<=h-1);return samp(A,x,y)*ok[...,None]
# 2) Құлпынай+шоколад: шаршыдан дөңгелек
A=prem('img/shapes/klubnika-v-shokolade-square');h,w=A.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(float)
cx,cy,ax,by=424.,452.,346.,276.
u=np.clip((xx-cx)/ax,-1.15,1.15);v=np.clip((yy-cy)/by,-1.15,0)
r2=2*np.sqrt(2);q=lambda t:np.sqrt(np.maximum(t,0))
X=.5*q(2+u*u-v*v+r2*u)-.5*q(2+u*u-v*v-r2*u);Y=.5*q(2-u*u+v*v+r2*v)-.5*q(2-u*u+v*v-r2*v)
k=.36;sx=xx+k*(X-u)*ax;sy=yy+k*(Y-v)*by
B=smp(A,sx,sy)
lim=690+156*np.sqrt(np.clip(1-np.abs((xx-424)/330.)**2.7,0,1));B*=np.clip(lim-yy+.5,0,1)[...,None]
store(B,'klubnika-v-shokolade-round')
# 3) шаршыдан тікбұрыш: үстіңгі бетті перспективамен (билинеар) қайта есептеп, бір қадамды қайталау
def inv_bil(x,y,A,B,C,D):
    # P(a,b)=A+a(B-A)+b(D-A)+ab(A-B+C-D); Ньютон
    A,B,C,D=[np.array(t,float) for t in (A,B,C,D)];e,f,g=B-A,D-A,A-B+C-D
    a=np.full_like(x,.5);b=np.full_like(x,.5)
    for _ in range(14):
        fx=A[0]+a*e[0]+b*f[0]+a*b*g[0]-x;fy=A[1]+a*e[1]+b*f[1]+a*b*g[1]-y
        j11=e[0]+b*g[0];j12=f[0]+a*g[0];j21=e[1]+b*g[1];j22=f[1]+a*g[1];dt=j11*j22-j12*j21;dt=np.where(np.abs(dt)<500,500*np.sign(dt+1e-9),dt)
        a=np.clip(a-(fx*j22-fy*j12)/dt,-3,4);b=np.clip(b-(fy*j11-fx*j21)/dt,-3,4)
    return a,b,lambda a,b:(A[0]+a*e[0]+b*f[0]+a*b*g[0],A[1]+a*e[1]+b*f[1]+a*b*g[1])
def slab(n,out,quad,wall,lo,hi,reps,flip,pad,clean=(),soft=.012):
    """quad: A,B,C,D; a осі A->B бойымен ұзарады. flip=True болса B жағы орнында, A жағы сыртқа."""
    A=prem(n);h,w=A.shape[:2];A2=A.copy()
    for (cx,cy,r,ox_,oy_) in clean:
        yy,xx=np.mgrid[cy-r-4:cy+r+5,cx-r-4:cx+r+5];m=np.clip((r+2-np.hypot(xx-cx,yy-cy))/4,0,1)[...,None]
        A2[yy,xx]=A[yy,xx]*(1-m)+A[yy+oy_,xx+ox_]*m
    NW=w+pad;NH=h+200;yy,xx=np.mgrid[0:NH,0:NW].astype(float)
    if flip: xx-=pad
    yy-=100
    Q=quad;a,b,f=inv_bil(xx,yy,*Q);U=np.array(Q[1],float)-np.array(Q[0],float)
    wl=(yy-Q[0][1])>(xx-Q[0][0])*U[1]/U[0]
    tw=(xx-Q[0][0])/U[0];t=np.where(wl,tw,a);L=hi-lo
    if flip: seg=np.clip(np.floor((hi-t)/L),0,reps);sg=1;edge=lambda s:hi-s*L;d=lambda s:edge(s)-t
    else: seg=np.clip(np.floor((t-lo)/L),0,reps);sg=-1;edge=lambda s:lo+s*L;d=lambda s:t-edge(s)
    def g_(s):
        ta=t+sg*s*L;px,py=f(ta,b);X=np.where(wl,xx+(ta-t)*U[0],px);Y=np.where(wl,yy+(ta-t)*U[1],py)
        # шеткі сегменттен тыс: тұрақты ығысу
        return np.where((s>0)[...,None],smp(A2 if len(clean) else A,X,Y),smp(A,X,Y)),X,Y
    R,_,_=g_(seg)
    last=seg==reps
    m1=np.where(seg>0,np.clip(.5-d(seg)/(2*soft),0,.5),0)[...,None];m2=np.where(seg<reps,np.clip(.5-(-d(seg+1))/(2*soft),0,.5),0)[...,None]
    R=R*(1-m1-m2)+g_(np.maximum(seg-1,0))[0]*m1+g_(np.minimum(seg+1,reps))[0]*m2
    if len(clean):   # соңғы сегменттің сырты — таза түпнұсқа
        pass
    store(R,out)
slab('img/shapes/sutti-kyz-square','sutti-kyz-rect',((95,510),(545,655),(705,380),(262,275)),None,.115,.232,3,True,200,clean=((342,298,13,-52,-12),(362,301,14,-52,-12)))
slab('img/shapes/nazik-khanshaiym-square','nazik-khanshaiym-rect',((390,750),(715,510),(440,325),(110,520)),None,.1,.212,3,False,170,clean=((210,516,17,34,22),(402,655,17,-38,-6),(322,562,17,-30,12)))
