"""Generate the coloured-pencil texture tiles and the web portrait.

Usage: python3 tools/gen_assets.py   (from the repo root)
Note: PIL effect_noise is unseeded, so tiles differ slightly run to run.
"""
import random, math, io
from PIL import Image, ImageDraw, ImageChops, ImageFilter
def tile(seed, base_deg, n, out):
    random.seed(seed); S=512
    img=Image.new('L',(S,S),0); d=ImageDraw.Draw(img)
    for _ in range(n):
        x,y=random.uniform(0,S),random.uniform(0,S)
        a=math.radians(base_deg+random.gauss(0,4)); L=random.uniform(18,80)
        w=random.choice([1,1,2,2,2,3]); v=random.randint(120,255)
        dx,dy=math.cos(a)*L,math.sin(a)*L
        for ox in (-S,0,S):
            for oy in (-S,0,S):
                d.line([(x+ox,y+oy),(x+dx+ox,y+dy+oy)],fill=v,width=w)
    noise=Image.effect_noise((S,S),80).filter(ImageFilter.GaussianBlur(.8)).point(lambda v: max(0,min(255,int((v-75)*2.6))))
    img=ImageChops.multiply(img,noise).filter(ImageFilter.GaussianBlur(.55)).point(lambda v: min(255,int(v*2.3)))
    img.save(out,'PNG',optimize=True)
    s=sum(img.getdata())/(S*S*255)
    print(out, 'coverage', round(s,3))
tile(3,-35,2300,'images/tex-a.png')
tile(9,52,1500,'images/tex-b.png')
# portrait: crop the source to the frame's 176:208 shape around face and hat
p=Image.open('images/portrait-src.webp').convert('RGB')
x0,y0,w=60,40,880; p=p.crop((x0,y0,x0+w,y0+round(w*208/176))).resize((420,496),Image.LANCZOS)
p.save('images/portrait.jpg','JPEG',quality=84)
print('photo',p.size)
