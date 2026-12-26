const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const src=fs.readFileSync(path.join(__dirname,'../js/awakening.js'),'utf8')
function harness(motion='on',decodeMode='ready'){
 let raf=0,clock=0,now=0,after=0,animations=[],frames=new Map(),timers=new Map(),listeners={},records=new Map(),images=[]
 class Element{
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.parent=null;this.className='';this.style={};this.attrs={};this.hidden=false;this._text='';this.classList={add:k=>this.className=[...new Set([...this.className.split(' ').filter(Boolean),k])].join(' '),toggle:(k,v)=>{const a=new Set(this.className.split(' ').filter(Boolean));v?a.add(k):a.delete(k);this.className=[...a].join(' ')}}}
  set textContent(v){this._text=String(v);this.children=[]}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join('')}
  append(...nodes){for(const n of nodes){n.remove?.();n.parent=this;this.children.push(n)}}
  replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this._text='';this.append(...nodes)}
  replaceWith(n){const p=this.parent,i=p.children.indexOf(this);n.remove?.();p.children[i]=n;n.parent=p;this.parent=null}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null}}
  setAttribute(k,v){this.attrs[k]=String(v)}
  removeAttribute(k){delete this.attrs[k]}
  getAttribute(k){return this.attrs[k]??null}
  addEventListener(){}
  focus(){}
  querySelector(selector){const matches=n=>selector.startsWith('.')?n.className.split(' ').includes(selector.slice(1)):n.tagName===selector.toUpperCase();for(const n of this.children){if(matches(n))return n;const found=n.querySelector?.(selector);if(found)return found}return null}
  cloneNode(deep){const n=new Element(this.tagName);n.className=this.className;n._text=this._text;n.attrs={...this.attrs};if(deep)for(const c of this.children)n.append(c.cloneNode(true));return n}
  animate(keyframes,options){const a={keyframes,options,node:this,paused:false,cancelled:false,onfinish:null,oncancel:null,pause(){this.paused=true},play(){this.paused=false},cancel(){this.cancelled=true;this.oncancel?.()},finish(){this.onfinish?.()}};animations.push(a);return a}
  set innerHTML(v){const folio=new Element();folio.className='folio';const scene=new Element();scene.className='scene';const img=new Element('img');img.src='';scene.append(img,new Element('aside'));const article=new Element('article'),next=new Element('button');next.className='advance';article.append(new Element('small'),new Element('h2'),new Element('p'),next);folio.append(scene,article);const skip=new Element('button');skip.className='omit';this.append(folio,skip)}
 }
 class Img extends Element{constructor(){super('img');this.complete=true;this.naturalWidth=1200;images.push(this)}decode(){if(decodeMode==='pending')return new Promise(resolve=>this.resolveDecode=resolve);if(decodeMode==='failed')return Promise.reject(Error('decode'));return Promise.resolve()}}
 class Text extends Element{constructor(text){super('#text');this._text=text}appendData(s){this._text+=s}cloneNode(){return new Text(this._text)}}
 const document={hidden:false,body:new Element('body'),activeElement:null,createElement:t=>new Element(t),createTextNode:s=>new Text(s),addEventListener:(n,fn)=>listeners[n]=fn}
 const ctx=vm.createContext({document,Image:Img,Audio:class{play(){return Promise.resolve()}pause(){}},performance:{now:()=>clock},
 requestAnimationFrame(fn){frames.set(++raf,fn);return raf},cancelAnimationFrame(id){frames.delete(id)},setTimeout(fn){timers.set(++now,fn);return now},clearTimeout(id){timers.delete(id)},
 gameLocale:{value:'en'},faction:0,session:'Story',progress:[0,0,0,0],menuMotion:{value:motion},matchMedia:()=>({matches:false}),effects:{value:100},volume:{value:100},player:{pause(){}},resumeMusic(){},world:new Element(),game:new Element(),campaigns:new Element(),home:new Element(),campaignStore:{getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)},after:()=>after++})
 vm.runInContext(src,ctx)
 const root=document.body.children[0],get=s=>root.querySelector(s),open=()=>vm.runInContext('wildChronicle.open(0,after,true)',ctx)
 const tap=(target=get('img'))=>root.onclick({target})
 const flush=async()=>{for(let i=0;i<6;i++)await Promise.resolve()}
 return {ctx,root,get,open,tap,flush,animations,frames,timers,images,listeners,records,after:()=>after,document,
  frame(ms){clock=ms;const pending=[...frames.values()];frames.clear();for(const fn of pending)fn(ms)}
 }
}
test('page turn holds the old illustration, exposes decoded next image on reverse and starts text only on landing',async()=>{
 const h=harness();h.open();await h.flush()
 h.tap();const old=h.get('img').src,oldTitle=h.get('h2').textContent
 assert.equal(old,'assets/awakening/0.webp')
 h.tap();await h.flush()
 assert.equal(h.get('img').src,old,'left illustration must not jump before the leaf lands')
 const leaf=h.get('.leaf'),front=leaf.querySelector('.leaf-front'),back=leaf.querySelector('.leaf-back')
 assert(front&&back);assert.equal(front.querySelector('h2').textContent,oldTitle)
 assert.equal(back.querySelector('img').src,'assets/awakening/1.webp')
 assert.equal(h.get('h2').textContent,'The Forgotten Evil')
 assert.equal(h.get('p').textContent,'');assert.equal(h.frames.size,0)
 assert.equal(h.animations.length,1)
 assert(h.animations[0].keyframes.every(k=>!k.filter),'filter flattens the two-sided 3D leaf')
 h.tap();h.tap();assert.equal(h.animations.length,1)
 h.animations[0].finish();assert.equal(h.get('.leaf'),null)
 assert.equal(h.get('img').src,'assets/awakening/1.webp')
 assert.equal(h.frames.size,1)
 h.frame(100);assert(h.get('p').textContent.length>0)
})
test('Skip during an active turn cancels it, saves once, and stale completion cannot touch reopened story',async()=>{
 const h=harness();h.open();await h.flush();h.tap();h.tap();await h.flush()
 const animation=h.animations[0],late=animation.onfinish
 h.tap(h.get('.omit'));assert(h.root.hidden);assert(animation.cancelled);assert.equal(h.get('.leaf'),null);assert.equal(h.after(),1)
 assert.equal(h.records.get('wilds.tale.0'),0)
 h.open();await h.flush();late?.()
 assert.equal(h.get('img').src,'assets/awakening/0.webp');assert.equal(h.get('h2').textContent,'A Land of Peace');assert.equal(h.after(),1)
})
test('reduced motion advances directly without a leaf or waiting for the next image',async()=>{
 const h=harness('off');h.open();assert(h.get('p').textContent.length>80)
 h.tap();assert.equal(h.get('img').src,'assets/awakening/1.webp');assert.equal(h.get('h2').textContent,'The Forgotten Evil')
 assert(h.get('p').textContent.length>80);assert.equal(h.animations.length,0);assert.equal(h.get('.leaf'),null)
})

test('Skip while waiting for image decode ignores late readiness; timeout progresses without a blank leaf',async()=>{
 const h=harness('on','pending');h.open();h.tap();h.tap()
 assert.equal(h.animations.length,0);assert.equal(h.timers.size,1);assert.equal(h.get('img').src,'assets/awakening/0.webp')
 const stale=h.images[0];h.tap(h.get('.omit'));assert(h.root.hidden);assert.equal(h.timers.size,0)
 h.open();stale.resolveDecode();await h.flush();assert.equal(h.animations.length,0);assert.equal(h.get('img').src,'assets/awakening/0.webp')
 h.tap();h.tap()
 const timeout=[...h.timers.values()][0];timeout();await h.flush()
 assert.equal(h.get('img').src,'assets/awakening/1.webp');assert.equal(h.get('.leaf'),null);assert.equal(h.animations.length,0)
})
test('failed decoding uses a direct page rather than a blank moving leaf; hidden story pauses an active turn',async()=>{
 const failed=harness('on','failed');failed.open();await failed.flush();failed.tap();failed.tap();await failed.flush()
 assert.equal(failed.animations.length,0);assert.equal(failed.get('img').src,'assets/awakening/1.webp')
 const h=harness();h.open();await h.flush();h.tap();h.tap();await h.flush()
 h.document.hidden=true;h.listeners.visibilitychange();assert(h.animations[0].paused)
 h.document.hidden=false;h.listeners.visibilitychange();assert(!h.animations[0].paused)
 h.animations[0].finish();assert.equal(h.get('img').src,'assets/awakening/1.webp')
})
