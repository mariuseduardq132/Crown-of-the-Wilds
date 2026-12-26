from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,base64
data=json.loads(Path('qa-surface-art/native-rgba.json').read_text())
imgs={k:Image.frombytes('RGBA',(v['w'],v['h']),base64.b64decode(v['rgba'])) for k,v in data.items()}
out=Image.new('RGB',(1136,1100),'#101a23');d=ImageDraw.Draw(out)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
title=ImageFont.truetype(bold,27);sub=ImageFont.truetype(bold,17);small=ImageFont.truetype(font,13)
d.text((24,22),'Crown of the Wilds | Procedural surface art',font=title,fill='#e9eaf1')
d.text((24,60),'Native generated RGBA • dependency-free shared engine • seed 13719 • static material preview',font=small,fill='#9daebb')
def put(img,x,y):out.paste(img,(x,y),img)
def tile(img):
 ret=Image.new('RGBA',(256,256));src=img.resize((128,128))
 for yy in range(2):
  for xx in range(2):ret.paste(src,(xx*128,yy*128))
 return ret
for idx,(kind,name) in enumerate([('water','WATER | opposing caustics'),('lava','LAVA | static crust + pulsing fissures')]):
 y=103+idx*320;d.text((24,y),name,font=sub,fill='#dfe8f0')
 put(tile(imgs[kind+'0']),24,y+30)
 d.text((24,y+290),'2×2 tiled phase 0',font=small,fill='#a2b1bb')
 for ii in range(4):
  x=306+ii*136;put(imgs[kind+str(ii)],x,y+30);d.text((x,y+164),f'Phase {ii/4:.2f}',font=small,fill='#a2b1bb')
 put(imgs[kind+'Normal'].resize((110,110)),857,y+30);d.text((857,y+148),'Normal',font=small,fill='#a2b1bb')
 if kind=='lava':
  put(imgs['lavaEmission'].resize((110,110)),991,y+30);d.text((991,y+148),'Emission',font=small,fill='#a2b1bb')
d.text((24,743),'DECALS | transparent terrain stamps',font=sub,fill='#dfe8f0')
for ii,(kind,ground) in enumerate([('cracks','dirt'),('moss_patch','grass'),('blood_or_slime','dirt')]):
 x=24+ii*184;bg=imgs[ground].resize((160,160)).copy();overlay=imgs[kind].resize((160,160));bg.alpha_composite(overlay);put(bg,x,770)
 d.text((x,937),['Cracks','Moss patch','Fantasy slime'][ii],font=small,fill='#a2b1bb')
d.text((587,743),'UI FRAMES | reusable 9-slice source',font=sub,fill='#dfe8f0')
for ii,kind in enumerate(['parchment','metal']):
 x=587+ii*260;y=770;block=Image.new('RGBA',(242,160),'#273544')
 src=imgs[kind];s=data[kind]['slice'];sx=[0,s['left'],src.width-s['right'],src.width];sy=[0,s['top'],src.height-s['bottom'],src.height]
 dx=[0,s['left'],242-s['right'],242];dy=[0,s['top'],160-s['bottom'],160]
 for r in range(3):
  for c in range(3):
   crop=src.crop((sx[c],sy[r],sx[c+1],sy[r+1])).resize((dx[c+1]-dx[c],dy[r+1]-dy[r]),Image.Resampling.LANCZOS)
   block.alpha_composite(crop,(dx[c],dy[r]))
 put(block,x,y);d.text((x,y+167),kind.title()+' • fixed corners',font=small,fill='#a2b1bb')
d.text((24,991),'Material maps are generated and cached once; prepared frame selection never resamples pixels.',font=small,fill='#9daebb')
d.text((24,1015),'Metal center transparent by default • parchment center filled • fantasy slime is non-graphic.',font=small,fill='#9daebb')
d.text((24,1039),'Native generated pixels, not an in-game screenshot or real iPhone FPS measurement.',font=small,fill='#9daebb')
out.crop((0,0,1136,1080)).save('qa-surface-art/contact.png')
