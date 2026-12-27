const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const js=fs.readFileSync('js/dawn.js','utf8'),css=fs.readFileSync('css/dawn.css','utf8');
test('menu motion tier follows quality, system reduced motion and explicit off without scheduling frames',()=>{
 const classes=new Set(),root={classList:{toggle(k,v){v?classes.add(k):classes.delete(k)}}};
 const setting={value:'system'},motion={matches:false},quality={value:'High'};
 const ctx=vm.createContext({document:{documentElement:root},setting,motion,quality});
 const start=js.indexOf(' function syncMenuMotionTier()'),end=js.indexOf(' // Menu motion tier listeners',start);
 assert(start>=0&&end>start);
 vm.runInContext(js.slice(start,end),ctx);
 const sync=()=>vm.runInContext('syncMenuMotionTier()',ctx);
 sync();assert.deepEqual([...classes],['menuMotionHigh']);
 quality.value='Medium';sync();assert.deepEqual([...classes],['menuMotionMedium']);
 quality.value='Low';sync();assert.equal(classes.size,0);
 quality.value='High';motion.matches=true;sync();assert.equal(classes.size,0);
 setting.value='on';sync();assert.deepEqual([...classes],['menuMotionHigh']);
 motion.matches=false;setting.value='off';sync();assert.equal(classes.size,0);
});
test('cinematic overlays are finite, high-only, composited and cannot intercept controls',()=>{
 assert.match(css,/\.menuMotionHigh[^{}]*::after\s*\{[^{}]*pointer-events:none/);
 assert.match(css,/animation:menuRadiance [^;}]+/);
 assert.match(css,/@keyframes menuRadiance\{[^\n]*transform:[^\n]*opacity:/);
 const block=css.slice(css.indexOf('/* Menu motion pass'));
 assert.doesNotMatch(block,/animation:[^;}]*infinite|backdrop-filter:|filter:blur|transition:all/);
 assert.match(block,/\.stillMenus[\s\S]*animation:none!important/);
});
