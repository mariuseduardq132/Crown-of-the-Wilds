const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path')
const out='mobile-dist'
fs.mkdirSync(out,{recursive:true})
for(const dir of ['js','css','assets'])fs.cpSync(dir,path.join(out,dir),{recursive:true})
for(const file of ['game.webmanifest','crown192.png','apple-touch-icon.png','install.js'])fs.copyFileSync('mobile/'+file,out+'/'+file)
fs.copyFileSync('build/icon.png',out+'/crown512.png')
const html=fs.readFileSync('index.html','utf8').replace('</head>',`<link rel="manifest" href="game.webmanifest">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#261c12">
<script defer src="install.js"></script></head>`)
fs.writeFileSync(out+'/index.html',html)
const files=fs.readdirSync(out,{recursive:true}).filter(f=>f!=='sw.js'&&fs.statSync(path.join(out,f)).isFile()).sort()
const hash=crypto.createHash('sha256')
for(const f of files)hash.update(f).update(fs.readFileSync(path.join(out,f)))
fs.writeFileSync(out+'/sw.js','const version="wilds-'+hash.digest('hex').slice(0,16)+'",files='+JSON.stringify(files)+';\n'+fs.readFileSync('mobile/sw.js','utf8'))
