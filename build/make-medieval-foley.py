"""Build original non-musical Foley mixes from Kenney's two verified CC0 sound packs.
Usage: python build/make-medieval-foley.py /path/to/foley-source
Source contains impact/Audio and rpg/Audio from the official ZIP files.
No external recordings, AI calls, melodies, or synthesis are used besides filtering,
resampling, amplitude envelopes and short echoes of the source sound itself.
"""
from pathlib import Path
import sys, subprocess, base64, json
import numpy as np
from scipy.signal import butter,sosfilt
ROOT=Path(sys.argv[1]); RATE=24000
CACHE={}
SOURCES=set()
def src(pack,name):
 p=ROOT/pack/'Audio'/f'{name}.ogg'; SOURCES.add(f'{pack}/Audio/{name}.ogg')
 if p not in CACHE:
  x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-ac','1','-ar',str(RATE),'-']),np.float32).astype(np.float64)
  x=sosfilt(butter(2,32,fs=RATE,btype='highpass',output='sos'),x)
  peak=max(np.max(np.abs(x)),1e-8); idx=np.flatnonzero(np.abs(x)>peak*.014)
  x=x[max(0,idx[0]-int(.005*RATE)):min(len(x),idx[-1]+int(.025*RATE))] if len(idx) else x
  CACHE[p]=x/max(np.abs(x).max(),1e-8)
 return CACHE[p].copy()
def im(f,v,offset=0):return src('impact',f'{f}_{(v+offset)%5:03d}')
def rp(f,v,n,offset=0):return src('rpg',f'{f}{(v+offset)%n+1}')
def fixed(f):return src('rpg',f)
def layer(out,clip,at=0,gain=1,speed=1,low=9500,reverse=False):
 x=np.interp(np.arange(0,len(clip)-1,speed),np.arange(len(clip)),clip)
 if low<11000:x=sosfilt(butter(2,low,fs=RATE,output='sos'),x)
 if reverse:x=x[::-1]
 x=x/max(np.max(np.abs(x)),1e-8)*gain
 if reverse:x*=np.linspace(.08,1,len(x))**1.1
 start=max(0,round(RATE*at));n=min(len(x),len(out)-start)
 if n<=0:return
 x=x[:n].copy();m=min(n//3,round(RATE*(.018 if n<len(clip)/speed else .007)))
 if m>1:x[-m:]*=np.linspace(1,0,m)
 out[start:start+n]+=x

def mix(k,v,duration):
 n=round(RATE*duration); out=np.zeros(n); jitter=[.965,1.02,.985,1.045][v];
 metal=lambda off=0: im('impactMetal_medium',v,off)
 plate=lambda off=0: im('impactPlate_heavy',v,off)
 wood=lambda off=0: im('impactWood_heavy',v,off)
 soft=lambda off=0: im('impactSoft_heavy',v,off)
 mine=lambda off=0: im('impactMining',v,off)
 bell=lambda off=0: im('impactBell_heavy',v,off)
 cloth=lambda off=0: rp('cloth',v,4,off)
 pot=lambda off=0: rp('metalPot',v,3,off)
 draw=lambda off=0: rp('drawKnife',v,3,off)
 chop=lambda:fixed('chop')
 if k=='melee':
  layer(out,draw(),0,.22,jitter,7000);layer(out,metal(),.023,.94,jitter*.91,8700);layer(out,soft(1),.027,.25,.93,4500)
 elif k=='heavy-clash':
  layer(out,plate(),.008,.90,jitter*.78,7600);layer(out,im('impactMetal_heavy',v),.018,.50,jitter*.92,8300);layer(out,wood(1),.016,.53,.78,3900);layer(out,cloth(2),0,.19,jitter,5300)
 elif k=='shield-clash':
  layer(out,wood(),.004,.92,jitter*.9,5800);layer(out,metal(1),.014,.40,jitter*.82,6200);layer(out,im('impactPlank_medium',v),.025,.35,1.0,4300)
 elif k=='arrow':
  layer(out,cloth(),.0,.48,1.55*jitter,6500);layer(out,im('impactWood_light',v),.16,.84,jitter,6200);layer(out,draw(1),.005,.20,1.7,7900)
 elif k in ('siege','guardian','royal-impact'):
  layer(out,mine(),.006,.84,.83*jitter,5200);layer(out,wood(),.014,.56,.67*jitter,3500);layer(out,soft(1),.068,.43,.65,3000)
  if k=='royal-impact':layer(out,plate(1),.031,.36,.64,4600)
 elif k in ('spell','spell-hit','royal-charge','royal-phase'):
  # The magical color is still acoustic: slowed struck metal and glass,
  # fabric movement and the reversal of a natural decay. No pitches are sequenced.
  if k in ('royal-charge','royal-phase','spell'):
   layer(out,bell(),0,.65,.82*jitter,2300,True);layer(out,cloth(1),0,.40,.65,4800)
   layer(out,plate(2),duration*.62,.37,.67*jitter,4700)
  else:
   layer(out,cloth(),0,.31,1.15,5000);layer(out,im('impactGlass_medium',v),.025,.50,.70*jitter,4700);layer(out,mine(2),.068,.62,.86,5300)
 elif k=='recruit':
  layer(out,rp('beltHandle',v,2),0,.55,jitter,6200);layer(out,im('footstep_grass',v),.075,.65,.86,5000);layer(out,metal(1),.13,.37,1.05,5000)
 elif k=='order':layer(out,fixed('handleSmallLeather'+('2' if v%2 else '')),0,.78,1.25*jitter,7300);layer(out,fixed('metalLatch'),.035,.32,1.4,5700)
 elif k=='click':layer(out,rp('bookPlace',v,3),0,.80,1.36*jitter,6000)
 elif k=='build':
  layer(out,im('impactPlank_medium',v),0,.85,jitter,6500);layer(out,mine(1),.13,.54,1.10,5700);layer(out,wood(2),.32,.37,.9,5300)
 elif k=='upgrade':
  layer(out,im('impactMetal_heavy',v),0,.67,.91*jitter,7000);layer(out,wood(1),.12,.41,1.02,4800);layer(out,bell(2),.19,.28,.96,5000)
 else:
  event,m=k.split('-')[1:];m=int(m);birth=event=='spawn'
  materials=[(cloth(),im('footstep_grass',v)),(metal(),draw()),(plate(),soft()),(bell(),cloth()),(soft(),chop()),(cloth(1),im('impactSoft_medium',v)),(im('impactGlass_medium',v),plate(1))]
  base,second=materials[m];layer(out,base,0,.60 if birth else .72,jitter*(.96 if birth else .84),7000 if m!=3 else 4000);layer(out,second,.035 if birth else .06,.57,jitter,6200)
 # Quiet natural short reflections, not cavernous reverb or electronic bleeps.
 dry=out.copy()
 for dt,gain in ((.017,.11),(.039,.075),(.067,.038)):
  q=round(dt*RATE)
  if q<n:out[q:]+=dry[:n-q]*gain
 # Preserve acoustic attack dynamics; tame peaks without hard clipping and
 # retain a quiet but audible tail at the exact legacy event duration.
 out=sosfilt(butter(2,45 if k.startswith('royal') else 65,fs=RATE,btype='highpass',output='sos'),out)
 peak=max(np.max(np.abs(out)),1e-9);out=out*(.74/peak)
 fade=min(round(.010*RATE),n//3);on=min(round(.002*RATE),n//3)
 out[:on]*=np.linspace(0,1,on);out[-fade:]*=np.linspace(1,0,fade)
 return out
D={'melee':.27,'heavy-clash':.38,'shield-clash':.26,'royal-charge':.78,'royal-impact':.52,'royal-phase':.66,'arrow':.31,'siege':.48,'spell-hit':.33,'guardian':.52,'spell':.62,'build':.49,'upgrade':.52,'recruit':.33,'order':.16,'click':.085}
for event in ['spawn','death']:
 for m in range(7):D[f'troop-{event}-{m}']=.41
bank={}
for k,d in D.items():bank[k]=[base64.b64encode(np.round(mix(k,v,d)*32767).astype('<i2').tobytes()).decode() for v in range(4)]
p=Path('js/foley-bank.js'); lines=['// Sampled acoustic Foley, CC0 Kenney Impact Sounds and RPG Audio.','// Reproducible mixes: build/make-medieval-foley.py; credits: assets/audio/FOLEY-CREDITS.txt','const medievalFoleyBank={']
for k,vs in bank.items(): lines.append(' '+json.dumps(k)+':['+','.join(json.dumps(s) for s in vs)+'],')
lines+=['}', '''const medievalFoleyRate=24000
// Four material variants, decoded only on demand. The existing sound engine
// owns the bounded playback buffer cache; no fetches or new audio nodes.
function renderMedievalFoley(key,variant,rate,duration){
 let bankKey=key,pitch=1
 const troop=/^troop-(spawn|death)-(\\d{1,3})-([0-6])$/.exec(key)
 if(troop){bankKey='troop-'+troop[1]+'-'+troop[3];pitch=.94+(+troop[2]%17)*.006}
 const encoded=medievalFoleyBank[bankKey]?.[variant&3];if(!encoded)return null
 const bytes=atob(encoded), samples=bytes.length>>1,n=Math.ceil(duration*rate),out=new Float32Array(n)
 const read=i=>((bytes.charCodeAt(2*i)|bytes.charCodeAt(2*i+1)<<8)<<16>>16)/32768
 // The arrow mix places wood contact at 160 ms. Keep its original
 // transient and decay, with a short fade into the remaining cloth lead.
 const offset=key==='arrow'?.148*medievalFoleyRate:0
 const stride=medievalFoleyRate/rate*pitch
 for(let i=0;i<n;i++){const pos=offset+i*stride,j=Math.floor(pos);if(j>=samples-1)break;const f=pos-j;out[i]=(offset?Math.min(1,i/(rate*.004)):1)*(read(j)+(read(j+1)-read(j))*f)*Math.max(0,Math.min(1,(n-i-1)/(rate*.012)))}
 return out
}''']
p.write_text('\n'.join(lines)+'\n')
credits='Medieval Foley Sound Effects — Crown of the Wilds\n\nSource: Kenney, Impact Sounds https://kenney.nl/assets/impact-sounds\nSource: Kenney Vleugels, RPG Audio https://kenney.nl/assets/rpg-audio\nBoth downloaded from official free CC0 pages; license https://creativecommons.org/publicdomain/zero/1.0/\nThe original acoustic source sounds were trimmed, layered, filtered, resampled, given short reflections and rendered into mono PCM one-shots. No music is included.\n\nSource files used:\n'+'\n'.join(sorted(SOURCES))+'\n\nOriginal included license texts:\n'+(ROOT/'impact'/'License.txt').read_text()+'\n'+(ROOT/'rpg'/'License.txt').read_text()
Path('assets/audio/FOLEY-CREDITS.txt').write_text(credits)
# Actual game-bank cue demo, at matched peak, separated by a little silence.
import wave
sample_keys=['melee','shield-clash','heavy-clash','arrow','siege','royal-charge','royal-impact','royal-phase']
preview=np.concatenate([np.concatenate((mix(k,0,D[k]),np.zeros(int(.24*RATE)))) for k in sample_keys]);
with wave.open('../Crown-medieval-foley-preview.wav','wb') as w:w.setparams((1,2,RATE,len(preview),'NONE','not compressed'));w.writeframes(np.round(preview*32767).astype('<i2').tobytes())
print('families',len(bank),'variants',sum(map(len,bank.values())),'bank bytes',p.stat().st_size,'demo seconds',len(preview)/RATE)
