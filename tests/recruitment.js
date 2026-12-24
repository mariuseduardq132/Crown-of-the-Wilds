()=>{
 session='Sandbox';faction=0;custom={rich:1,land:0,count:1,house:0};route=Array(15).fill(1);battle(0)
 for(const kind of ['Village','Mage Tower','Castle']){
  init();baseKind.value=kind;chooseBase()
  const a=nodes[sel],i=a.tower?5:1,n=i===5?5:9
  for(let j=0;j<2;j++)recruit(i)
  for(let j=0;j<80;j++)tick(.05)
  if(defenders(a).length!==2*n||selection().length!==n)throw Error(kind+' garrison')
  for(let k=0;k<2;k++)if(Math.abs((yieldAt(a,k)-(a.tower&&k===1?1:0))/baseYield(a,k)-.85)>1e-6)throw Error('income')
  restore(JSON.parse(JSON.stringify(capture())))
  draw()
  const icons=badges.filter(b=>b.site===sel)
  if(icons.length!==2)throw Error(kind+' badges '+icons.length)
  dispatchClick(icons[0])
  marchUnits(selection(),nodes.find(v=>v.o!==1))
  if(team.filter(sheltered).length!==n)throw Error(kind+' sortie')
 }
 return 'OK'
}
