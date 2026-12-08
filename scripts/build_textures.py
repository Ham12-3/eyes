"""Rebuild derived iris relief and seeded vascular maps. Requires Pillow, NumPy and SciPy."""
from pathlib import Path
import numpy as np, math, random
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image, ImageDraw, ImageFilter
from fundus import retinal_texture
root=Path(__file__).resolve().parents[1]
out=root/"assets"/"masters"
out.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(41)
random.seed(82)
n=1024
Y,X=np.mgrid[:n,:n]
x=(X-n/2)/(n/2);y=(Y-n/2)/(n/2)
r=np.sqrt(x*x+y*y);a=np.arctan2(y,x)
src=np.array(Image.open(root/"assets"/"source"/"makehuman-lightblue.png").convert("L"),float)
detail=map_coordinates(src,[717+np.sin(a)*np.minimum(r,1)*118,300+np.cos(a)*np.minimum(r,1)*117],order=3,mode="nearest")
def periodic(a,n):
    v=rng.normal(size=n)
    pos=(a/(2*math.pi)*n)%n
    return map_coordinates(v,[pos],order=3,mode='grid-wrap')
warp=a+.015*np.sin(r*20+periodic(a,25))+.018*periodic(a,19)*np.sin(r*8)
fil=periodic(warp,370)*13+periodic(warp+.008*np.sin(r*32),820)*8
grain=rng.normal(0,2,(n,n))
relief=np.clip((detail-90)*1.22+104+fil+grain,9,250)
Image.fromarray(relief.astype("uint8")).save(out/"iris-relief.png")

def vessels(name,base,ink,count):
    w,h=2048,1024
    tex=Image.new('RGB',(w,h),base)
    draw=ImageDraw.Draw(tex)
    def stroke(x,y,angle,length,width,depth):
        points=[(x,y)];step=2.5
        bend=0.
        for i in range(max(2,int(length/step))):
            bend=.84*bend+random.gauss(0,.023)
            angle+=bend
            x+=math.cos(angle)*step;y+=math.sin(angle)*step
            points.append((x,y))
            if depth and i in [int(length/step*.42),int(length/step*.71)]:
                stroke(x,y,angle+random.choice([-1,1])*random.uniform(.35,.85),length*random.uniform(.29,.57),width*.58,depth-1)
        for j,(a,b) in enumerate(zip(points,points[1:])):
            t=j/max(1,len(points)-2)
            strength=(1-.77*t)*min(1,width*.62)
            colour=tuple(round(c+(v-c)*strength) for c,v in zip(base,ink))
            for dx in [-w,0,w]:
                draw.line([(a[0]+dx,a[1]),(b[0]+dx,b[1])],fill=colour,width=max(1,round(width*(1-.75*t))))
    for i in range(count):
        stroke(random.random()*w,random.uniform(.10,.42)*h,random.uniform(-2.2,-.94),random.uniform(38,240),random.uniform(1,3.8),3)
    arr=np.array(tex).astype(float)
    noise=gaussian_filter(rng.normal(size=(h,w)),18)
    noise=noise/(noise.std()+1e-8)
    arr+=noise[:,:,None]*np.array([2.9,3.9,4.2])+rng.normal(0,1.6,(h,w,1))
    Image.fromarray(np.uint8(np.clip(arr,0,255))).save(out/(name+".png"))
vessels("sclera",(221,215,209),(201,174,174),88)
retinal_texture().save(out/"retina.png")
vessels("choroid",(117,57,48),(158,78,59),390)
