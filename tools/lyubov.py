# «Любовь» сетінің нақты фотосы: қию және кадрға сыймаған екі бүйірін жалғау
from cut2 import *
E=70
src=np.asarray(Image.open(ROOT+'/img/strawberry/lyubov-real.jpg').convert('RGB'),float)/255
h,w=src.shape[:2];W=w+2*E
rgb=np.pad(src,((0,0),(E,E),(0,0)),'edge');yy,xx=np.mgrid[0:h,0:W].astype(float);xx-=E
def m(poly_): return raster(np.array([(x+E,y) for x,y in poly_]),W,h)
rng=np.random.default_rng(1)
def wall(col0,col1,y0,y1,xa,xb,c_out):
    t=np.clip((yy-y0)/(y1-y0),0,1)[...,None];u=np.clip((xx-xa)/(xb-xa),0,1)[...,None]      # u: фотодан сыртқа қарай
    c=np.array(col0)*(1-t)+np.array(col1)*t;c=c*(.90+.12*u)+rng.normal(0,.005,(h,W,1));return c
L1=src[495:540,4:34].reshape(-1,3).mean(0);R1=src[690:790,893:899].reshape(-1,3).mean(0);print('wall',L1,R1)
rim=np.array([.96,.87,.86])
# сол жақ: қабырға + ақшыл жиек
left=m([(3,470),(-36,484.5),(-36,797),(3,853)]);cL=wall([.89,.70,.69],[.80,.59,.58],480,850,3,-36,None)
edge=m([(3,468),(-38,482),(-38,798),(-31.5,806),(-31.5,486),(3,474)]);cL=cL*(1-edge[...,None])+rim*edge[...,None]
a=blur(left,.8)[...,None]*np.clip((4-xx)/5,0,1)[...,None];rgb=rgb*(1-a)+cL*a
# оң жақ: жапырақтардың ұшы дөңгелектеледі, әрі қарай қабырға
tip=np.maximum(m([(880,795),(893,801),(897.5,811),(892,824),(880,838)]),0)
right=m([(884,634),(942,679),(942,862),(890,912),(884,908)]);cR=wall([.80,.57,.55],[.73,.49,.47],640,895,897,942,None)
edge=m([(884,630),(944,677),(944,862),(936.5,868.5),(936.5,681),(884,639)]);cR=cR*(1-edge[...,None])+rim*edge[...,None]
sx=np.clip((xx-893)/6,0,1);a=(blur(right,.8)*sx*(1-tip))[...,None];a=np.maximum(a,(right*(xx>899))[...,None]);rgb=rgb*(1-a)+cR*a
# жарығын сәл көтеру
g=rgb**.90;g=np.clip((g-.5)*1.05+.515,0,1);lu=g.mean(-1,keepdims=True);rgb=np.clip(lu+(g-lu)*1.07,0,1)
Image.fromarray((rgb*255).astype(np.uint8)).save('v3.jpg')
L=lab(blur(rgb,.8))
P_=lambda s:[(x+E,y,f) for x,y,f in T(s,0,0,1)]
o=P_('-38,482! 0,470! 50,452.5 100,433.5 150,416 200,400 214,396 250,414 300,437 350,460 400,483.5 437,502 451,506 500,501 600,495 644,493 660,488 669,485 677,489 686,489 697,487 709,495 750,523 775,544 799,564 806,570! 807,562! 811,555! 816,570! 823,584! 829,581! 838,567! 847,554! 853,551! 863,562! 864,590! 865,612! 874,621! 883,614! 891,602! 897,598! 899,606! 894,620! 888,633! 944,676! 944,861! 900,900! 850,950! 800,998! 750,1044! 700,1097! 650,1148! 600,1193! 550,1240! 500,1280! 452,1318! 393,1355! 366,1393! 359,1388! 300,1302! 250,1229! 200,1154! 150,1076! 100,1002! 78,970! 50,928! 12,873! 0,853! -38,798!')
al=raster(snap(L,o,R=6),W,h)
out=finish(rgb,al,'set-lyubov');print(out)
im=Image.open(OUT+'/set-lyubov.png');s=820/im.width;im=im.resize((820,round(im.height*s)),Image.LANCZOS);im.save(OUT+'/set-lyubov.png');print(im.size)
S=Image.new('RGB',(1500,900),(201,194,226));a=im.copy();a.thumbnail((860,880));S.paste(a,(10,10),a);b=im.crop((0,60,230,470)).resize((345,615));S.paste(b,(800,10),b);b=im.crop((600,60,820,500)).resize((330,660));S.paste(b,(1160,10),b);S.save('v4.jpg',quality=92)
