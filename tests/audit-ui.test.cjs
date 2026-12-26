const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=n=>fs.readFileSync(path.join(__dirname,'../js',n+'.js'),'utf8')
function part(n,a,b){const s=read(n);return s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))}
test('battle Space leaves native focused controls alone, pauses background and preserves Escape',()=>{
 let listener,pauses=0,options=0
 const ctx=vm.createContext({window:{addEventListener(n,f){if(n==='keydown')listener=f}},game:{hidden:false,inert:false},options:{open:false,showModal(){options++}},book:{open:false},end:false,casting:true,transfer:true,pause:{click(){pauses++}}})
 vm.runInContext(part('terrain',"window.addEventListener('keydown'","const scenery="),ctx)
 function event(kind,code='Space',key=' '){
  let prevented=false
  const target={closest(selector){
   // Simulate the elements involved in actual battle controls.
   const selectors=selector.split(',').map(s=>s.trim())
   if(kind==='ability'&&selectors.some(s=>s==='button.ability-medallion'||s==='button'))return this
   if(kind==='button'&&selectors.includes('button'))return this
   if(kind==='select'&&selectors.includes('select'))return this
   if(kind==='input'&&selectors.includes('input'))return this
   if(kind==='role'&&selectors.includes('[role="button"]'))return this
   if(kind==='editable'&&selectors.some(s=>s.includes('contenteditable')))return this
   return null
  }}
  return {target,code,key,repeat:false,defaultPrevented:false,preventDefault(){prevented=true;this.defaultPrevented=true},prevented:()=>prevented}
 }
 for(const kind of ['button','select','input','ability','role','editable']){
  const e=event(kind);listener(e);assert.equal(e.prevented(),false,kind);assert.equal(pauses,0,kind)
 }
 const e=event('background');listener(e);assert(e.prevented());assert.equal(pauses,1)
 const already=event('background');already.defaultPrevented=true;listener(already);assert.equal(pauses,1)
 const repeat=event('background');repeat.repeat=true;listener(repeat);assert.equal(pauses,1)
 const escape=event('button','Escape','Escape');listener(escape);assert(escape.prevented());assert.equal(options,1);assert.equal(ctx.casting,false)
})
test('Romanian audit labels are complete, English stays canonical and save-slot identifiers remain text only',()=>{
 const prefix=part('language','const romanian=','function createUiLabelTranslator')
 const ctx=vm.createContext({document:{getElementById:()=>({value:'en'})},localStorage:{getItem:()=>null}})
 vm.runInContext(prefix,ctx)
 const t=s=>vm.runInContext('tr('+JSON.stringify(s)+')',ctx)
 const samples=['Normal','Expert','Saved.','Storage unavailable. Use Export.','Invalid or incompatible save.','Save I','Save II','Save III','Pause (Space)','Close recruitment','Collapse tutorial','Up to','Earned','Time limit','On track','Missed']
 for(const s of samples)assert.equal(t(s),s)
 vm.runInContext("gameLocale.value='ro'",ctx)
 for(const s of samples)assert.notEqual(t(s),s,s)
 assert.equal(t('Save III'),'Salvează III');assert.equal(t('Load I · Empty'),'Încarcă I · Gol')
 assert.equal(t('Pause (Space)'),'Pauză (Spațiu)')
})
test('dynamic text and title/ARIA translations track the original and reverse on language switch',()=>{
 const prefix=part('language','const romanian=','document.addEventListener(\'DOMContentLoaded\'')
 const ctx=vm.createContext({document:{getElementById:()=>({value:'en'})},localStorage:{getItem:()=>null}})
 vm.runInContext(prefix,ctx)
 const translator=vm.runInContext('createUiLabelTranslator(tr)',ctx)
 const attrs={title:'Pause (Space)','aria-label':'Close recruitment'},element={value:'Recruit',closest:()=>null,getAttribute:k=>attrs[k]??null,setAttribute:(k,v)=>{attrs[k]=v}}
 const node={parentElement:element,data:'Saved.'}
 vm.runInContext("gameLocale.value='ro'",ctx)
 translator.text(node);translator.attribute(element,'title');translator.attribute(element,'aria-label')
 assert.equal(node.data,'Salvat.');assert.equal(attrs.title,'Pauză (Spațiu)');assert.equal(attrs['aria-label'],'Închide recrutarea')
 // Repeat observer callbacks, then a new source from a real UI update.
 translator.attribute(element,'title');attrs.title='Battle speed';translator.attribute(element,'title')
 node.data='Storage unavailable. Use Export.';translator.text(node)
 assert.equal(attrs.title,'Viteza luptei');assert.match(node.data,/stocare/)
 vm.runInContext("gameLocale.value='en'",ctx)
 translator.text(node);translator.attribute(element,'title');translator.attribute(element,'aria-label')
 assert.equal(node.data,'Storage unavailable. Use Export.')
 assert.equal(attrs.title,'Battle speed');assert.equal(attrs['aria-label'],'Close recruitment')
 assert.equal(element.value,'Recruit')
})
test('in-battle stars are clearly potential, earned only on victory; exact criteria remain visible',()=>{
 const make=new Function(`
 let nodes=Array.from({length:10},()=>({castle:false,o:2})),state={deadline:300,villageAllowance:1,villageLosses:0},time=0,session='Story',faction=0,level=4,sideMission=-1
 const tr=s=>s
 `+part('systems','function clockText','function report')+`
 return {score:missionScore,label:battleStarLabel,guide:starGuide,details:battleStarDetails,
  advance(t,losses){time=t;state.villageLosses=losses}}
 `)()
 assert.equal(make.score(),3)
 assert.equal(make.label(false,false),'Up to 3★')
 assert.equal(make.label(true,true),'Earned 3★');assert.match(make.details(true,true),/Met/)
 assert.equal(make.label(true,false),'Earned 0★')
 assert.match(make.guide(),/Win for 1★/);assert.match(make.guide(),/Time limit 5:00/);assert.match(make.guide(),/Village losses 0\/1/);assert.match(make.guide(),/On track/)
 make.advance(300,1);assert.equal(make.score(),3)
 make.advance(300.001,2);assert.equal(make.score(),1);assert.equal(make.label(false,false),'Up to 1★')
 assert.match(make.details(false,false),/Missed/);assert.match(make.details(false,false),/Village losses 2\/1/)
})
test('production clock renderer exposes potential on active battle, earned after victory, zero on defeat, and native criteria role',()=>{
 const attrs={},clockBar={textContent:'',title:'',tabIndex:-1,getAttribute:k=>attrs[k]??null,setAttribute:(k,v)=>{attrs[k]=v}}
 const ctx=vm.createContext({clockBar,time:0,session:'Story',end:false,victory:false,state:{deadline:180,villageAllowance:1,villageLosses:0},tr:s=>s,seasons:['Spring'],seasonIndex:()=>0})
 vm.runInContext(part('systems','function clockText','function report')+part('commands','function updateBattleClock','function ui'),ctx)
 const render=()=>vm.runInContext('updateBattleClock()',ctx)
 render();assert.equal(clockBar.textContent,'0:00 · Up to 3★');assert.equal(clockBar.tabIndex,0);assert.equal(attrs.role,'button')
 assert.match(attrs['aria-label'],/Open star criteria/);assert.match(clockBar.title,/Time limit 3:00/);assert.match(clockBar.title,/Village losses 0\/1/)
 ctx.time=181;ctx.state.villageLosses=2;render();assert.equal(clockBar.textContent,'3:01 · Up to 1★')
 ctx.end=true;ctx.victory=true;render();assert.equal(clockBar.textContent,'3:01 · Earned 1★');assert.equal(clockBar.tabIndex,-1);assert.equal(attrs.role,'timer');assert.doesNotMatch(attrs['aria-label'],/Open star criteria/)
 ctx.victory=false;render();assert.equal(clockBar.textContent,'3:01 · Earned 0★')
 ctx.session='Custom Battle';ctx.end=false;render();assert.equal(clockBar.textContent,'3:01');assert.equal(attrs.role,'timer')
})
test('observer handles real dynamic attribute and character-data records and restores original labels on locale change',()=>{
 let onload,observe=[],callback
 const gameLocale={value:'en'},attrs={title:'Battle speed','aria-label':'Close recruitment'}
 const root={nodeType:1,tagName:'DIV',closest:()=>null,getAttribute:k=>attrs[k]??null,setAttribute:(k,v)=>{attrs[k]=v},querySelectorAll:()=>[]}
 const node={nodeType:3,parentElement:root,data:'Saved.'}
 const option={nodeType:1,tagName:'OPTION',textContent:'Normal',value:'',hasAttribute:()=>false,closest:()=>null,getAttribute:()=>null,setAttribute(){},querySelectorAll:()=>[]}
 const body={nodeType:1,tagName:'BODY',closest:()=>null,getAttribute:()=>null,setAttribute(){},querySelectorAll(sel){return sel==='[title],[aria-label]'?[root]:[]}}
 const document={body,documentElement:{lang:'en'},getElementById:()=>gameLocale,addEventListener:(n,fn)=>onload=fn,querySelectorAll:s=>s==='option:not([value])'?[]:[root],createTreeWalker(el){const nodes=el===body?[node]:[];return {nextNode(){this.currentNode=nodes.shift();return !!this.currentNode}}}}
 const ctx=vm.createContext({document,localStorage:{getItem:()=> 'ro',setItem(){}},game:{hidden:true},NodeFilter:{SHOW_TEXT:4},MutationObserver:class{constructor(fn){callback=fn}observe(el,options){observe.push(options)}disconnect(){}}})
 vm.runInContext(read('language'),ctx);onload()
 assert.equal(attrs.title,'Viteza luptei');assert.equal(node.data,'Salvat.')
 assert(observe.some(o=>o.attributes&&o.characterData&&o.attributeFilter.includes('aria-label')))
 attrs.title='Pause (Space)';node.data='Storage unavailable. Use Export.'
 callback([{type:'attributes',target:root,attributeName:'title'},{type:'characterData',target:node}])
 assert.equal(attrs.title,'Pauză (Spațiu)');assert.match(node.data,/stocare/)
 callback([{type:'childList',addedNodes:[option]}]);assert.equal(option.value,'Normal')
 gameLocale.value='en';gameLocale.onchange();assert.equal(attrs.title,'Pause (Space)');assert.equal(node.data,'Storage unavailable. Use Export.')
})
