// Read only the build products of the current CI run.
const fs=require('node:fs'), crypto=require('node:crypto'), assert=require('node:assert/strict')
const {describe}=require('../desktop/updates.cjs')
const sha=(alg,b,format='hex')=>crypto.createHash(alg).update(b).digest(format)
const version=require('../package.json').version
assert.equal(require('../package-lock.json').version,version)
assert.equal(require('../package-lock.json').packages[''].version,version)
if(process.argv.includes('--installer')){
 const y=fs.readFileSync('dist/latest.yml','utf8')
 const field=name=>y.match(new RegExp(name+': +([^\\r\\n]+)'))[1].trim()
 const url='Crown-Setup-'+version+'-x64.exe'
 assert.equal(field('version'),version)
 assert.equal(field('url'),url)
 assert.equal(field('path'),url)
 const bytes=fs.readFileSync('dist/'+url)
 const file={url,size:Number(field('size')),sha512:field('sha512')}
 assert.equal(describe({version,files:[file]}).total,bytes.length)
 const digest=sha('sha512',bytes,'base64')
 assert.deepEqual([...y.matchAll(/sha512: (\S+)/g)].map(m=>m[1]),[digest,digest])
 assert(fs.statSync('dist/'+url+'.blockmap').size>0)
 console.log('PASS candidate installer metadata, SHA512 and blockmap presence',version,bytes.length)
}else{
 const sw=fs.readFileSync('sw.js','utf8'),line=sw.split('\n')[0]
 const files=JSON.parse(line.match(/,files=(\[.*?\]),hashes=/)[1]),hashes=JSON.parse(line.match(/,hashes=(.*);$/)[1])
 const actual=fs.readdirSync('mobile-dist',{recursive:true}).filter(f=>f!=='sw.js'&&fs.statSync('mobile-dist/'+f).isFile()).map(f=>f.replaceAll('\\','/')).sort()
 assert.deepEqual(actual,files)
 assert.deepEqual(Object.keys(hashes),files)
 assert.equal(fs.readFileSync('mobile-dist/sw.js','utf8'),sw)
 const cache=crypto.createHash('sha256')
 for(const f of files){
  const b=fs.readFileSync(f)
  assert.deepEqual(b,fs.readFileSync('mobile-dist/'+f))
  assert.equal(sha('sha256',b),hashes[f],f)
  cache.update(f).update(b)
 }
 const worker=fs.readFileSync('mobile/sw.js','utf8')
 assert.equal(sw.slice(line.length+1),worker)
 const key='wilds-'+cache.update(worker).digest('hex').slice(0,16)
 assert(line.startsWith('const version="'+key+'"'))
 console.log('PASS offline manifest',files.length,key)
}
