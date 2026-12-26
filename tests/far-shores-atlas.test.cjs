const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=f=>fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8')
const part=(f,a,b)=>{const s=read(f);return s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))}
const source=part('routes','const atlasRoads','function riverBed')
const map=new Function(source+';return {campaignPins,landmark,localRivals,campaignEnemy,regionAt,shoreRoutePaths:typeof shoreRoutePaths==="function"?shoreRoutePaths:null,shoreNodes:typeof shoreNodes!=="undefined"?shoreNodes:null}')()
const starts=[[368,213],[1086,158],[362,552],[957,522]]
const marked=[[569,210],[598,65],[681,42],[805,23],[824,207],[935,167],[1163,164],[1288,130],[1091,307],[1298,434],[1235,522],[1095,723],[928,672],[912,410],[576,404],[530,581],[475,735],[187,642],[274,363],...starts]
const pixels=([x,y])=>[Math.round(x*1352/100),Math.round(y*762/100)]
test('Far Shores starts and trail locations follow precisely the annotated points, not the old approximate circle',()=>{
 const all=new Set(marked.map(String)),used=new Set()
 for(let i=0;i<4;i++){
  const first=map.campaignPins(i+4,0),second=map.campaignPins(i+4,1)
  assert.equal(first.length,12);assert.deepEqual(second,first,'Chapter II reuses same locations and retains IDs 13–24')
  assert.deepEqual(pixels(first[0]),starts[i])
  assert.equal(new Set(first.map(p=>String(pixels(p)))).size,12)
  for(const p of first){const key=String(pixels(p));assert(all.has(key),'unmarked pin '+key);used.add(key)}
 }
 assert.deepEqual(used,all,'all 23 annotated points represented collectively; no central phantom mission')
})
test('every newly unlocked Far Shores location has exactly one traced parent already discovered',()=>{
 assert.equal(typeof map.shoreRoutePaths,'function')
 for(let f=4;f<8;f++){
  const paths=map.shoreRoutePaths(f),pins=map.campaignPins(f,0)
  assert.equal(paths.length,11)
  for(let unlock=1;unlock<12;unlock++){
   const matched=paths.filter(([a,b])=>Math.max(a,b)===unlock)
   assert.equal(matched.length,1,'one revealed branch at '+[f,unlock])
   const [a,b,d]=matched[0]
   assert(Math.min(a,b)<unlock)
   const start=d.match(/^M([\d.]+) ([\d.]+)/),end=d.match(/([\d.]+) ([\d.]+)$/)
   assert.deepEqual([+start[1],+start[2]],pixels(pins[a]))
   assert.deepEqual([+end[1],+end[2]],pixels(pins[b]))
  }
 }
})
test('conquest masks protect each marked mission from nearby castle precincts and retain its own home capital',()=>{
 const helper=new Function(part('routes','const atlasRoads','function localRivals')+part('campaign','function conquestPlan','async function paintConquests')+'return {campaignPins,conquestPlan,occupiedVillages,provinceMasks,atlasSettlements}')()
 const w=1672,h=941,cols=Math.ceil(w/2),rows=Math.ceil(h/2)
 for(let f=4;f<8;f++){
  const pins=helper.campaignPins(f,0),at=helper.conquestPlan(f,0)
  const capital=helper.atlasSettlements[1].filter(s=>s[3]==='castle')[f-4]
  assert.equal(at(capital[0]/7.2,capital[1]/4.05),1)
  const sites=helper.occupiedVillages(f,0,16,w,h,at)
  const owner=Uint8Array.from({length:cols*rows},(_,k)=>{const i=k%cols,j=Math.floor(k/cols),dx=3*Math.sin(j*.24)+2*Math.cos(i*.84+j*.26),dy=3*Math.cos(i*.17)+2*Math.sin(j*.81+i*.16);return at((200*i+100*dx)/w,(200*j+100*dy)/h)})
  const {masks}=helper.provinceMasks(owner,cols,rows,sites,w,h,pins)
  pins.forEach(([x,y],i)=>assert.equal(owner[(Math.floor(y*h/100)>>1)*cols+(Math.floor(x*w/100)>>1)],i+1,'masked pin '+[f,i]))
  assert(masks.every(m=>m.alpha.reduce((n,v)=>n+v,0)>1000),'every province has meaningful territory')
 }
})
test('real dottedRoads draws only discovered DLC branches and uses original discovery/reduced-motion path',()=>{
 const code=part('campaign','function dottedRoads','function optionalFlags')
 const run=new Function(part('routes','const atlasRoads','function localRivals')+part('campaign','const wildPaths','const sideNames')+`
 let arrival=null,mode='on',reduce=false,svg,discovered=null
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
 const atlas={replaceChildren(el){svg=el}}
 const document={getElementById:()=>({value:mode}),createElementNS:(ns,tag)=>{
  const el={namespaceURI:ns,tag,attributes:{},children:[],classList:{add(){}},setAttribute(k,v){this.attributes[k]=v},
   getTotalLength(){return 122},getPointAtLength(n){return {x:n,y:n}},
   insertAdjacentHTML(where,html){this.lastElementChild={children:Array.from({length:(html.match(/<circle/g)||[]).length},()=>({}))};this.children.push(this.lastElementChild)}}
  return el
 }}
 const matchMedia=()=>({matches:reduce})
 const followDiscovery=(svg,pins,edges,won)=>{discovered={pins,edges,won}}
 `+code+`
 return (f,done,m='on',r=false)=>{mode=m;reduce=r;arrival={f,ch:0,won:done};discovered=null;dottedRoads(f,0,done)();return {groups:svg.children.length,viewBox:svg.attributes.viewBox,discovered}}
 `)()
 for(let f=4;f<8;f++)for(let done=0;done<=12;done++){
  const result=run(f,done)
  assert.equal(result.groups,Math.min(done,11));assert.equal(result.viewBox,'0 0 1352 762')
  if(done>0&&done<12){
   const pending=result.discovered.edges.filter(e=>e.unlock===done)
   assert.equal(pending.length,1);assert.equal(pending[0].to,done)
  }
 }
 assert.equal(run(4,3,'off').discovered,null)
 assert.equal(run(4,3,'system',true).discovered,null)
 assert.equal(run(0,3).viewBox,'0 0 732 400')
})
test('actual showWorld keeps all 24 mission IDs, entitlement and chapter transitions',()=>{
 const run=new Function(part('routes','const atlasRoads','let legacyAtlas=')+part('campaign','function needsShores','function campaignPennant')+`
 let faction=4,chapter=0,route=[],owned=true,opened=0,selected=null,lastPaint=null
 const progress=Array(8).fill(0),factions=['Down','Frost','Sand','Murk','Ironpeak','Tideborn','Emberwing','Astral'],shades=Array(8).fill('#123456')
 const expansion={owned:()=>owned,testing:()=>false,open(){opened++}}
 const el=()=>({children:[],style:{},classList:{toggle(){}},setAttribute(){},append(b){this.children.push(b)},replaceChildren(){this.children=[]}})
 const atlas=el(),chapters=el(),realmTitle=el(),march=el(),world=el(),document={createElement:el},gameLocale={value:'en'},medals=factions.map(()=>({scores:Array(24).fill(0)}))
 const screenOf=()=>{},balance=()=>0,button=(parent,label,fn)=>{const b=el();b.textContent=label;b.onclick=fn;parent.append(b);return b},openGuild=()=>{},openCourt=()=>{},campaignJournal=()=>{},wildChronicle={replay(){}}
 const missionLabel=j=>'Mission '+j,campaignPennant=()=>'<svg></svg>'
 const dottedRoads=()=>{atlas.replaceChildren();return ()=>{}},paintConquests=(f,ch,done)=>{lastPaint=[f,ch,done];return Promise.resolve()}
 const optionalFlags=()=>{},battle=j=>{selected=j}
 `+part('campaign','function showWorld','function expedition')+`
 return (f,done,entitled=true)=>{faction=f;progress[f]=done;owned=entitled;opened=0;selected=null;atlas.replaceChildren();showWorld();return {opened,chapter,route:route.slice(),progress:progress[f],pins:atlas.children.map(b=>({hidden:b.hidden,style:b.style.cssText,title:b.title,click(){b.onclick();return selected}})),lastPaint}}
 `)()
 for(let f=4;f<8;f++){
  assert.equal(run(f,0,false).opened,1)
  for(const done of [0,1,11,12,13,23,24]){
   const v=run(f,done),pins=map.campaignPins(f,0)
   assert.equal(v.opened,0);assert.equal(v.progress,done);assert.equal(v.route.length,25);assert.equal(v.pins.length,12)
   assert.deepEqual(v.lastPaint,[f,done>12?1:0,done])
   for(let i=0;i<12;i++){
    const j=done>=12+i?13+i:1+i
    assert.equal(v.pins[i].hidden,j>done+1)
    assert.match(v.pins[i].style,new RegExp('left:'+String(pins[i][0]).replace('.','\\.')+'%'))
    assert.equal(v.pins[i].click(),j-1)
   }
  }
 }
})
test('edge pins keep exact anchors while their flags, scores and labels remain on-art',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../css/campaign.css'),'utf8')
 assert.match(css,/#atlas\.distant \.pin\.shoreNorth\{/)
 assert.match(css,/#atlas\.distant \.pin\.shoreEast svg\{/)
 assert.match(css,/#atlas\.distant \.pin\.shoreSouth span\{/)
 assert.match(read('campaign'),/if\(y<10\)b\.className\+=' shoreNorth'/)
 assert.match(read('campaign'),/if\(x>94\)b\.className\+=' shoreEast'/)
})
