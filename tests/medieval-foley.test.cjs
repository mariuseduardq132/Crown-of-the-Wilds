const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=n=>fs.readFileSync(__dirname+'/../js/'+n+'.js','utf8');
test('all gameplay families use actual bounded sampled Foley banks, unique variants and short natural envelopes',()=>{
 const ctx=vm.createContext({atob});vm.runInContext(read('foley-bank'),ctx);const sound=read('sound');vm.runInContext(sound.slice(0,sound.indexOf('function mediaFor')),ctx);
 const run=s=>vm.runInContext(s,ctx);const keys=run('Object.keys(effectSpecs)');assert(keys.length>=16);
 for(const k of keys){ctx.k=k;const actual=run('synthesizeEffect(k,0,48000)'),sample=run('renderMedievalFoley(k,0,48000,effectSpecs[k][0])'),alternate=run('synthesizeEffect(k,1,48000)');assert.deepEqual(actual,sample,k);assert.notDeepEqual(actual,alternate,k);assert(actual.length<=48000);let peak=0,rms=0;for(const x of actual){assert(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));rms+=x*x}assert(peak>.08&&peak<=.8&&Math.sqrt(rms/actual.length)>.005,k);assert(Math.abs(actual[0])<.001&&Math.abs(actual.at(-1))<.001,k)}
 for(const event of ['spawn','death'])for(let m=0;m<7;m++){ctx.k='troop-'+event+'-'+([1,7,3,5,6,0,2][m])+'-'+m;assert(run('renderMedievalFoley(k,1,22050,.4)').length===8820)}
 assert(run("renderMedievalFoley('not-a-cue',0,48000,.4)===null"));
})
test('arrow contact transient is in the first 35 ms for all sampled variants',()=>{
 const ctx=vm.createContext({atob});vm.runInContext(read('foley-bank'),ctx)
 for(const rate of [12000,48000])for(let i=0;i<4;i++){
  const a=ctx.renderMedievalFoley('arrow',i,rate,.31).map(Math.abs)
  const peak=a.indexOf(Math.max(...a))/rate
  assert.ok(peak<.035,'peak at '+peak)
 }
})
