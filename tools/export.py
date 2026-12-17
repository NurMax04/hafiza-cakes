import json,sys
from cut import *
from PIL import ImageFilter
DST=sys.argv[1];os.makedirs(DST+'/cakes',exist_ok=True);os.makedirs(DST+'/thumbs',exist_ok=True);os.makedirs(DST+'/bits',exist_ok=True)
def bake(im,name):
    w,h=im.size;L,T,B=44,8,78;W,H=w+2*L,h+T+B
    al=np.zeros((H,W));al[T:T+h,L:L+w]=np.asarray(im.getchannel('A'),float)/255
    yy=np.arange(H)[:,None];ramp=np.clip((yy-T-h*.42)/(h*.3),0,1);g=al*ramp
    def sh(dy,s_,o):
        q=np.zeros_like(g);q[dy:]=g[:-dy];return blur(q,s_)*o
    S=1-(1-sh(9,7,.34))*(1-sh(24,17,.30));S*=np.clip((H-1-yy)/14,0,1)
    o=np.zeros((H,W,4));c=np.array([66,28,30])/255
    I=np.zeros((H,W,4));I[T:T+h,L:L+w]=np.asarray(im,float)/255
    a=I[...,3]+S*(1-I[...,3]);rgb=(I[...,:3]*I[...,3:]+c*(S*(1-I[...,3]))[...,None])/np.maximum(a,1e-5)[...,None]
    o=Image.fromarray((np.clip(np.dstack([rgb,a]),0,1)*255+.5).astype(np.uint8),'RGBA')
    o.save(f'{DST}/cakes/{name}.webp',quality=88,alpha_quality=92,method=6)
    t=im.copy();t.thumbnail((190,190),Image.LANCZOS);t.save(f'{DST}/thumbs/{name}.webp',quality=84,method=6)
    return [W,H,w,h]

native={'kulpynai-sebeti':'round','mars':'round','klubnika-v-shokolade':'round','gender-party':'round','blueberry-banana':'round','sutti-kyz':'rect','plombir-zhidekter':'round','zhidek-alemi':'rect','nazik-khanshaiym':'rect','kara-inzhu':'round'}
meta={}
for s,nat in native.items():
    meta[s]={}
    for k in ('round','square','rect','heart'):
        f=f'{OUT}/{s}-{k}.png'
        if not os.path.exists(f): f=f'{OUT}/{s}.png'
        im=Image.open(f).convert('RGBA');im=im.crop(im.getbbox())
        if (s,k)==('sutti-kyz','rect'):   # артқы жақтағы үш ұсақ саңылауды жабу
            a=im.getchannel('A');cl=a.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.MinFilter(17));A=np.asarray(im,float)/255;c=np.maximum(np.asarray(cl,float)/255,A[...,3]);top=np.zeros_like(c);top[:150]=1;c=np.where(top>0,c,A[...,3])
            rgb=decon(A[...,:3],A[...,3],1.2);A=np.dstack([np.where((A[...,3]<.9)[...,None],rgb,A[...,:3]),c]);im=Image.fromarray((np.clip(A,0,1)*255).astype(np.uint8),'RGBA')
        meta[s][k]=bake(im,f'{s}-{k}')
import glob
for f in sorted(glob.glob(OUT+'/set-*.png')+glob.glob(OUT+'/bento*-*.png')+[OUT+'/pieces.png']):
    n=os.path.basename(f)[:-4];im=Image.open(f).convert('RGBA');im=im.crop(im.getbbox());meta.setdefault('extra',{})[n]=bake(im,n)
json.dump(meta,open('meta.json','w'))
for f in os.listdir(OUT):
    if f[0]=='_': Image.open(f'{OUT}/{f}').save(f'{DST}/bits/{f[1:-4]}.webp',quality=88,method=6)
print(json.dumps(meta))
