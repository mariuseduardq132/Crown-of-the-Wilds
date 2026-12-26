"""Derive Guardian artwork from the game's own march-shores PNG.
Offline authoring helper (Pillow/numpy/scipy); no runtime dependency or RNG.
Atlas: full sprite, left/right legs, torso/head, left/right arms, 320px cells.
"""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import label,binary_dilation
ROOT=Path(__file__).resolve().parents[1]
CELL=320
source=Image.open(ROOT/'assets/models/units/march-shores.png').convert('RGBA').crop((1,833,208,1031))
a=np.array(source)
components,count=label(a[:,:,3]>22)
sizes=np.bincount(components.ravel());sizes[0]=0
main=components==sizes.argmax()
a[:,:,3]=np.where(binary_dilation(main,iterations=2),a[:,:,3],0)
source=Image.fromarray(a,'RGBA').resize((CELL,CELL),Image.Resampling.LANCZOS)
rgba=np.array(source);rgb=rgba[:,:,:3].astype(float)
lum=rgb@np.array([.2126,.7152,.0722])
# Restore warm fissures lost to the old neutral-grey filter while sharpening
# the painted basalt facets. Fine deterministic grain is limited to stone.
warm=(rgb[:,:,0]>rgb[:,:,1]*1.16)&(rgb[:,:,1]>rgb[:,:,2]*1.12)&(rgb[:,:,0]>90)
sat=np.where(warm,1.04,.94)[:,:,None]
rgb=(rgb-lum[:,:,None])*sat+lum[:,:,None]+((lum-100)*.10)[:,:,None]
stone=Image.fromarray(np.uint8(np.clip(rgb,0,255)),'RGB').filter(ImageFilter.UnsharpMask(radius=1.1,percent=78,threshold=3))
rgb=np.asarray(stone).astype(float)
rng=np.random.default_rng(63291)
grain=rng.normal(0,2.8,(CELL,CELL))*((~warm)&(rgba[:,:,3]>170))
rgb=np.clip(rgb+grain[:,:,None],0,255)
rgba[:,:,:3]=rgb.astype('uint8')
full=Image.fromarray(rgba,'RGBA')
# Overlap these internal seam masks around real shoulder/hip joints. Arms
# sit above the torso/legs; each part retains the hand-painted source.
left_leg=[(61,103),(87,105),(105,132),(105,198),(29,198),(35,174),(48,158),(55,146),(60,127)]
left_arm=[(0,0),(68,0),(70,30),(72,44),(71,61),(72,87),(64,102),(66,122),(65,142),(57,158),(42,170),(0,170)]
mirror=lambda points:[(207-x,y) for x,y in points]
torso=[(69,0),(139,0),(141,31),(143,47),(141,69),(144,96),(142,109),(125,132),(111,148),(95,148),(82,136),(65,111),(61,96),(63,69),(65,47),(68,31)]
polygons=[left_leg,mirror(left_leg),torso,left_arm,mirror(left_arm)]
masks=[]
for points in polygons:
 m=Image.new('L',(CELL*2,CELL*2))
 ImageDraw.Draw(m).polygon([(x*CELL*2/207,y*CELL*2/198) for x,y in points],fill=255)
 masks.append(np.array(m.resize((CELL,CELL),Image.Resampling.LANCZOS)))
# Every original opaque pixel belongs to a body part. Only tiny peripheral
# antialias pixels may fall outside an authored mask; assign to nearest
# appropriate limb conservatively, not a detached fragment.
union=np.maximum.reduce(masks)
yy,xx=np.indices((CELL,CELL));x=xx*207/CELL;y=yy*198/CELL
missing=(union<10)&(rgba[:,:,3]>0)
for i,condition in enumerate([(y>105)&(x<104),(y>105)&(x>=104),(x>=65)&(x<=142)&(y<=105),(x<65)&(y<=105),(x>142)&(y<=105)]):
 masks[i][missing&condition]=255
union=np.maximum.reduce(masks)
assert not np.any((rgba[:,:,3]>32)&(union<10)), 'missing opaque source pixels'
atlas=Image.new('RGBA',(CELL*6,CELL));atlas.alpha_composite(full,(0,0))
for i,m in enumerate(masks,1):
 part=full.copy();part.putalpha(Image.fromarray(np.uint8(rgba[:,:,3].astype(np.uint16)*m.astype(np.uint16)//255)))
 atlas.alpha_composite(part,(CELL*i,0))
atlas.save(ROOT/'assets/models/units/guardian-parts.webp',quality=93,method=6,lossless=False)
print('Guardian atlas',atlas.size)
