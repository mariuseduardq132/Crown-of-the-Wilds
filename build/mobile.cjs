const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path')
const out='mobile-dist'
fs.mkdirSync(out,{recursive:true})
const buildVersion=JSON.parse(fs.readFileSync('package.json','utf8')).version
fs.writeFileSync('mobile/version.js','window.CROWN_BUILD_VERSION='+JSON.stringify(buildVersion)+';\n')
const files=['mobile/version.js','index.html','game.webmanifest','build/icon.png','mobile/install.js','mobile/crown192.png','mobile/apple-touch-icon.png']
for(const dir of ['js','css','assets']){
 for(const file of fs.readdirSync(dir,{recursive:true})){
  const rel=dir+'/'+file.replaceAll('\\','/')
  if(rel.endsWith('.png')&&fs.existsSync(rel.slice(0,-4)+'.webp'))continue
  if(fs.statSync(rel).isFile())files.push(rel)
 }
}
const hash=crypto.createHash('sha256'),hashes={}
for(const f of files.sort()){
 fs.mkdirSync(path.dirname(out+'/'+f),{recursive:true})
 fs.copyFileSync(f,out+'/'+f)
 const bytes=fs.readFileSync(f)
 hash.update(f).update(bytes)
 hashes[f]=crypto.createHash('sha256').update(bytes).digest('hex')
}
const worker=fs.readFileSync('mobile/sw.js','utf8')
hash.update(worker)
const manifest='const version="wilds-'+hash.digest('hex').slice(0,16)+'",files='+JSON.stringify(files)+',hashes='+JSON.stringify(hashes)+';\n'
for(const dest of ['sw.js',out+'/sw.js'])fs.writeFileSync(dest,manifest+worker)
