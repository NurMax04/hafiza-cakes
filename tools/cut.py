import sys,os,numpy as np
from PIL import Image,ImageDraw,ImageFilter
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from pts import P
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'hafiza')
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'cut'); os.makedirs(OUT,exist_ok=True)
def gauss1(a,s,wrap=True):
    r=int(3*s)+1;k=np.exp(-.5*(np.arange(-r,r+1)/s)**2);k/=k.sum()
    p=np.concatenate([a[-r:],a,a[:r]]) if wrap else np.pad(a,((r,r),)+((0,0),)*(a.ndim-1),'edge')
    return np.stack([np.convolve(p[:,i],k,'valid') for i in range(a.shape[1])],1)
def lab(rgb):
    c=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
    M=np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]])
    X=c@M.T/np.array([.9505,1,1.089]);f=np.where(X>.008856,np.cbrt(X),7.787*X+16/116)
    return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def samp(im,x,y):
    h,w=im.shape[:2];x=np.clip(x,0,w-1.001);y=np.clip(y,0,h-1.001);x0=x.astype(int);y0=y.astype(int);fx=(x-x0)[...,None];fy=(y-y0)[...,None]
    return (im[y0,x0]*(1-fx)+im[y0,x0+1]*fx)*(1-fy)+(im[y0+1,x0]*(1-fx)+im[y0+1,x0+1]*fx)*fy
def dense(p,step=1.):
    p=np.array(p+[p[0]]);L=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];n=int(L[-1]/step);t=np.linspace(0,L[-1],n,endpoint=False)
    return np.stack([np.interp(t,L,p[:,0]),np.interp(t,L,p[:,1])],1)
def weights(p,step=1.):
    q=np.array(p+[p[0]]);L=np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))];n=int(L[-1]/step);t=np.linspace(0,L[-1],n,endpoint=False)
    # екі дәл нүктенің арасы ғана бекітіледі
    w=np.interp(t,L,q[:,2]);return np.where(w>.97,1.,np.where(w>.5,w,0))
def snap(im,p,R=13,lam=.10,ctr=.35,sm=1.2):
    W=weights(p);c=dense([a[:2] for a in p]);area=np.sum(c[:,0]*np.roll(c[:,1],-1)-np.roll(c[:,0],-1)*c[:,1])
    s=gauss1(c,3);t=np.roll(s,-3,0)-np.roll(s,3,0);t/=np.hypot(*t.T)[:,None]+1e-6
    n=np.stack([t[:,1],-t[:,0]],1)*(1 if area>0 else -1)
    off=np.arange(-R-6,R+7);X=c[:,None,0]+n[:,None,0]*off;Y=c[:,None,1]+n[:,None,1]*off
    V=samp(im,X,Y);cs=np.cumsum(np.pad(V,((0,0),(1,0),(0,0))),1)
    i=np.arange(6,6+2*R+1)
    inn=(cs[:,i]-cs[:,i-4])/4;outr=(cs[:,i+5]-cs[:,i+1])/4
    E=np.linalg.norm(inn-outr,axis=2);E=E/(np.percentile(E,92)+1e-6);E=np.minimum(E,1.3)
    o=np.arange(-R,R+1);C=-E+(ctr+60*W[:,None])*(o/R)**2
    N=len(C);CC=np.concatenate([C,C,C]);K=2*R+1;D=np.zeros_like(CC);B=np.zeros(CC.shape,int);D[0]=CC[0]
    for k in range(1,len(CC)):
        best=D[k-1].copy();b=np.zeros(K,int)
        for d in (-2,-1,1,2):
            q=np.full(K,1e9)
            if d>0:q[d:]=D[k-1][:-d]
            else:q[:d]=D[k-1][-d:]
            q=q+lam*abs(d);m=q<best;best[m]=q[m];b[m]=-d
        D[k]=best+CC[k];B[k]=b
    j=int(np.argmin(D[-1]));path=np.zeros(len(CC),int)
    for k in range(len(CC)-1,-1,-1):
        path[k]=j;j=j+B[k][j]
    ofs=o[path[N:2*N]].astype(float)
    ofs=gauss1(ofs[:,None],sm)[:,0]
    return c+n*(ofs[:,None]-.9)
def raster(q,w,h,ss=4):
    m=Image.new('L',(w*ss,h*ss),0);ImageDraw.Draw(m).polygon([((x+.5)*ss,(y+.5)*ss) for x,y in q],fill=255)
    return np.asarray(m.resize((w,h),Image.BOX),float)/255
def blur(a,s):
    r=max(1,int(3*s+.5));k=np.exp(-.5*(np.arange(-r,r+1)/s)**2);k/=k.sum()
    for ax in (0,1):
        p=np.pad(a,[(r,r) if i==ax else (0,0) for i in range(a.ndim)],'edge');o=np.zeros_like(a,float);n=a.shape[ax]
        for i,c in enumerate(k): o+=c*(p[i:i+n] if ax==0 else p[:,i:i+n])
        a=o
    return a
def decon(rgb,al,k=2.2):
    """жиектегі фон түсін тортың өз түсімен ауыстыру"""
    er=np.clip((blur(al,k)-.80)/.15,0,1)
    num=np.zeros_like(rgb);den=np.zeros(al.shape);
    for s,w in ((2,1),(4,.05),(9,.002)):
        num+=w*blur(rgb*er[...,None],s);den+=w*blur(er,s)
    f=num/np.maximum(den,1e-6)[...,None]
    return rgb*er[...,None]+f*(1-er[...,None])
def cut(name,save=True,**ov):
    e=P[name];src=Image.open(f'{ROOT}/{name}.jpg').convert('RGB');rgb=np.asarray(src,float)/255;h,w=al=rgb.shape[:2]
    L=lab(blur(rgb,.8));kw=dict(R=e.get('R',13));kw.update(ov)
    q=snap(L,e['pts'],**kw);al=raster(q,w,h);al=np.clip(blur(al,.6),0,1)
    base=decon(rgb,al)
    for x0,y0,x1,y1 in e.get('gold',[]):
        # алтын жазу: жылы реңк бойынша кілт
        lb=L[y0:y1,x0:x1];warm=lb[...,2];bg=np.median(warm[:8]);g=np.clip((warm-bg-9)/11,0,1)
        dark=np.clip((62-lb[...,0])/20,0,1)*np.clip((warm-bg-6)/8,0,1);g=np.maximum(g,dark)
        for a0,b0,a1,b1 in e.get('no',[]): g[max(b0-y0,0):b1-y0,max(a0-x0,0):a1-x0]=0
        sub=al[y0:y1,x0:x1];z=base[y0:y1,x0:x1];orig=rgb[y0:y1,x0:x1]
        take=(sub<.6)[...,None];gc=decon(orig,g,.7) if g.max()>0 else orig
        base[y0:y1,x0:x1]=np.where(take,orig*.5+gc*.5,z);al[y0:y1,x0:x1]=np.maximum(sub,g)
    out=np.dstack([np.clip(base,0,1),al]);im=Image.fromarray((out*255+.5).astype(np.uint8),'RGBA')
    if save:
        ys,xs=np.where(al>.02);b=(max(xs.min()-2,0),max(ys.min()-2,0),min(xs.max()+3,w),min(ys.max()+3,h))
        im.crop(b).save(f"{OUT}/{name.split('/')[-1]}.png")
    return im,q
if __name__=='__main__':
    names=sys.argv[1:] or list(P)
    for n in P:
        if any(n.endswith(x) or x==n.split('/')[-1] for x in names) or not sys.argv[1:]: cut(n);print(n)
