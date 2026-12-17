# «Поштучно» карточкасына жидектер тобы
from PIL import Image
from cut import OUT
import numpy as np
from cut import blur
def clean(n,dark):     # ұшындағы ұсақ дақтар
    A=np.asarray(Image.open(f'{OUT}/{n}.png'),float)/255;h=A.shape[0];y=np.arange(h)[:,None]/h;lu=A[...,:3].mean(-1)
    if dark: bad=(y>.86)&(A[...,1]>A[...,0]*.98)&(lu>.17)&(np.arange(A.shape[1])[None]<A.shape[1]*.62)
    else: bad=(y>.8)&(lu<.62)
    bad=np.clip(blur(bad.astype(float),1.2)*2.5,0,1);k=(1-bad)*A[...,3]
    f=(blur(A[...,:3]*k[...,None],5)+1e-6)/(blur(k,5)+1e-5)[...,None]
    if dark: f=np.broadcast_to(np.array([.12,.095,.095]),f.shape)
    A=A.copy();A[...,:3]=A[...,:3]*(1-bad[...,None])+f*bad[...,None]
    im=Image.fromarray((np.clip(A,0,1)*255).astype(np.uint8),'RGBA');im.save(f'{OUT}/{n}.png');return im
d=clean('_dark',True);w=clean('_white',False)
def q(im,h,r,m=False):
    im=im.resize((round(im.width*h/im.height),h),Image.LANCZOS)
    if m: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    return im.rotate(r,Image.BICUBIC,expand=True)
S=Image.new('RGBA',(1000,820),(0,0,0,0))
for im,x,y in ((q(w,330,-10),70,60),(q(d,340,-6,True),330,20),(q(w,330,16,True),600,70),(q(d,370,4),150,300),(q(w,350,-14),470,330)):
    S.alpha_composite(im,(x,y))
S.crop(S.getbbox()).save(OUT+'/pieces.png')
