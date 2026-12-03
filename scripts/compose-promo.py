from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
from pathlib import Path
import json, math

root=Path(__file__).resolve().parents[1]
source=root/'test-output/promo'
dest=root/'docs/media'
dest.mkdir(parents=True,exist_ok=True)
data=json.loads((source/'frames.json').read_text())
fontdir=Path('C:/Windows/Fonts')
def font(size,bold=False):return ImageFont.truetype(str(fontdir/('segoeuib.ttf' if bold else 'segoeui.ttf')),size)
def backdrop(w,h):
    im=Image.new('RGB',(w,h));p=im.load()
    for y in range(h):
        for x in range(w):
            glow=max(0,1-math.hypot((x/w-.78)*1.0,(y/h-.56)*.75))**3
            p[x,y]=(int(10+24*glow),int(10+15*glow),int(17+43*glow))
    return im
def trim(im):
    im=im.convert('RGBA');box=im.getchannel('A').getbbox()
    return im.crop(box) if box else im
def paste_app(canvas,im,x,y,maxw,maxh):
    im=trim(im);im.thumbnail((int(maxw),int(maxh)),Image.Resampling.LANCZOS)
    layer=Image.new('RGBA',canvas.size);mask=im.getchannel('A');shadow=Image.new('RGBA',im.size,(0,0,0,180));shadow.putalpha(mask.point(lambda n:int(n*.65)))
    layer.alpha_composite(shadow,(int(x),int(y)+15));layer=layer.filter(ImageFilter.GaussianBlur(18));canvas.alpha_composite(layer);canvas.alpha_composite(im,(int(x),int(y)));return im.size
def frame(row):
    im=base.copy().convert('RGBA');d=ImageDraw.Draw(im)
    d.rounded_rectangle((38,28,65,55),radius=9,fill='#c8b2ff');d.ellipse((44,36,49,46),fill='#16131f');d.ellipse((54,36,59,46),fill='#16131f')
    d.text((78,27),'AURA ISLAND',font=font(19,True),fill='#f7f4ff')
    d.text((38,86),row['title'],font=font(27,True),fill='#faf8ff')
    d.text((38,127),row['sub'],font=font(15),fill='#a7a3b8')
    app=trim(Image.open(source/row['file']));maxh=322 if row['scene'] not in ['music','position'] else 330
    app.thumbnail((860,maxh),Image.Resampling.LANCZOS)
    x=(960-app.width)//2;y=193+(330-app.height)//2
    paste_app(im,app,x,y,860,maxh)
    d=ImageDraw.Draw(im);d.line((38,554,922,554),fill='#302b40',width=1)
    d.text((38,570),'github.com/garv2345/aura-island',font=font(14),fill='#b7a4e9')
    d.text((724,570),'App-only demo / dummy content',font=font(11),fill='#8c879c')
    return im.convert('RGB')

base=backdrop(960,608)
frames=[frame(row) for row in data['frames']]
# A shared palette avoids colour flicker between frames.
sample=Image.new('RGB',(480,304*6))
for i,idx in enumerate([0,len(frames)//6,len(frames)//3,len(frames)//2,2*len(frames)//3,5*len(frames)//6]):sample.paste(frames[idx].resize((480,304)),(0,304*i))
palette=sample.quantize(colors=160)
indexed=[im.quantize(palette=palette,dither=Image.Dither.NONE) for im in frames]
times=[row['at'] for row in data['frames']]
durations=[max(40,min(500,times[i+1]-times[i])) if i+1<len(times) else 400 for i in range(len(times))]
indexed[0].save(dest/'aura-demo.gif',save_all=True,append_images=indexed[1:],duration=durations,loop=0,optimize=True,disposal=2)
# A 1280x640 card for GitHub's social preview, built from genuine app renders.
card=backdrop(1280,640).convert('RGBA');d=ImageDraw.Draw(card)
d.text((54,43),'WINDOWS DESKTOP COMPANION',font=font(15,True),fill='#bba5ed')
d.text((50,101),'Aura',font=font(76,True),fill='#ffffff');d.text((50,182),'Island',font=font(76,True),fill='#ffffff')
d.text((54,296),'Music. Focus.',font=font(28,True),fill='#e9e3f4');d.text((54,339),'A little personality.',font=font(28,True),fill='#e9e3f4')
for x,label,width in [(54,'Music',77),(143,'AI activity',105),(260,'Focus',77)]:
    d.rounded_rectangle((x,412,x+width,446),radius=17,fill='#241e35',outline='#514168');d.text((x+15,419),label,font=font(13),fill='#d8c9f5')
d.text((54,493),'Explore Aura Island',font=font(20,True),fill='#ffffff');d.text((54,530),'Windows 10/11 x64',font=font(15),fill='#9c96ad')
def choose(scene):
    rows=[r for r in data['frames'] if r['scene']==scene]
    return Image.open(source/rows[int(len(rows)*.75)]['file'])
paste_app(card,choose('home'),510,104,710,230)
paste_app(card,choose('peek'),510,338,410,210)
paste_app(card,choose('focus'),935,368,290,190)
d=ImageDraw.Draw(card);d.line((54,585,1226,585),fill='#373044',width=1)
d.text((54,601),'github.com/garv2345/aura-island',font=font(14),fill='#baa9df');d.text((1031,602),'Illustrative demo content',font=font(11),fill='#8d879a')
card.convert('RGB').save(dest/'aura-preview.png',optimize=True)
frames[0].save(dest/'demo-poster.png',optimize=True)
# Contact sheet for visual review, including transitions and each scene.
contact=Image.new('RGB',(960,608*4))
for i,idx in enumerate([0,len(frames)//4,len(frames)//2,3*len(frames)//4]):contact.paste(frames[idx],(0,608*i))
contact.save(source/'review.png')
print(json.dumps({'frames':len(frames),'duration_s':round(sum(durations)/1000,2),'gif_bytes':(dest/'aura-demo.gif').stat().st_size,'preview_bytes':(dest/'aura-preview.png').stat().st_size}))
