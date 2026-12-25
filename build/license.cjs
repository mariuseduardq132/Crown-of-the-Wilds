// Run on the seller's machine only. Keep the signing key outside the game.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path')
const [action,file,arg]=process.argv.slice(2)
const root=path.resolve(__dirname,'..')
if(!file||path.resolve(file).startsWith(root+path.sep))throw Error('Specify a private key path outside the project')
if(action==='init'){
 const {privateKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'})
 fs.writeFileSync(file,privateKey.export({type:'pkcs8',format:'pem'}),{mode:0o600,flag:'wx'})
}else if(action==='configure'){
 const checkout=new URL(arg)
 if(checkout.protocol!=='https:')throw Error('HTTPS required')
 const publicKey=crypto.createPublicKey(fs.readFileSync(file)).export({format:'jwk'})
 fs.writeFileSync(path.join(root,'js/expansion-config.js'),'const expansionConfig = '+JSON.stringify({publicKey,checkout:checkout.href})+'\n')
}else if(action==='issue'||action==='tester'){
 const body=(action==='tester'?'QA.':'C2.')+crypto.randomBytes(16).toString('hex')
 const signature=crypto.sign('sha256',Buffer.from(body),{key:fs.readFileSync(file),dsaEncoding:'ieee-p1363'})
 console.log(body+'.'+signature.toString('base64'))
}else throw Error('Expected init, configure or issue')
