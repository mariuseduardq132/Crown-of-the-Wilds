function fixtureBase(kind){
 if(run||time||team.some(v=>v.o==1))return
 const a=nodes[state.origin]
 a.castle=kind==='Castle';a.tower=kind==='Mage Tower'
 a.cap=a.castle?48:a.tower?32:24;a.n=a.cap
 a.plots=Array(parcelCount(a)).fill(-1);layoutPlots()
 sel=state.origin;mode=a.tower?'Recruit':'Realm';dirty=true;ui()
}
