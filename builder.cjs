const slug=process.env.GITHUB_REPOSITORY||''
if(slug&&!/^[\w.-]+\/[\w.-]+$/.test(slug))throw Error('Invalid repository')
const [owner,repo]=slug.split('/')
const cross=process.platform!=='win32'
module.exports={
 appId:'games.crownofthewilds.desktop',productName:'Crown of the Wilds',
 files:['desktop/**','index.html','assets/**','!assets/models/**/*.png','!assets/textures/ui/*.png','js/**','css/**','build/icon.png','mobile/**','game.webmanifest'],
 extraMetadata:{releaseRepo:slug},asar:true,npmRebuild:false,
 ...(process.env.LOCAL_ELECTRON?{electronDist:process.env.LOCAL_ELECTRON}:{}),
 ...(cross?{afterPack:'./build/icon.cjs'}:{}),
 win:{target:['nsis'],icon:'build/icon.ico',...(cross?{signAndEditExecutable:false}:{})},
 nsis:{oneClick:false,perMachine:false,allowToChangeInstallationDirectory:true,createDesktopShortcut:'always',createStartMenuShortcut:true,deleteAppDataOnUninstall:false,differentialPackage:true,artifactName:'Crown-Setup-${version}-x64.exe'},
 publish:slug?[{provider:'github',owner,repo}]:[{provider:'generic',url:'https://updates.invalid/'}]
}
