const fs=require('node:fs'),path=require('node:path')
module.exports=async ({appOutDir})=>{
 const R=await import('resedit')
 const file=path.join(appOutDir,'Crown of the Wilds.exe')
 const pe=R.NtExecutable.from(fs.readFileSync(file),{ignoreCert:true})
 const res=R.NtExecutableResource.from(pe)
 const icons=R.Data.IconFile.from(fs.readFileSync('build/icon.ico')).icons.map(i=>i.data)
 for(const group of R.Resource.IconGroupEntry.fromEntries(res.entries))
  R.Resource.IconGroupEntry.replaceIconsForResource(res.entries,group.id,group.lang,icons)
 for(const v of R.Resource.VersionInfo.fromEntries(res.entries)){
  for(const lang of v.getAllLanguagesForStringValues())v.setStringValues(lang,{ProductName:'Crown of the Wilds',FileDescription:'Crown of the Wilds',CompanyName:'Crown of the Wilds',OriginalFilename:path.basename(file)})
  v.setProductVersion(require('../package.json').version);v.setFileVersion(require('../package.json').version);v.outputToResourceEntries(res.entries)
 }
 res.outputResource(pe);fs.writeFileSync(file,Buffer.from(pe.generate()))
}
