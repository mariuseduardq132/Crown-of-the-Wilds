const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('crownDesktop',{
 call:(action,value)=>ipcRenderer.invoke('desktop',action,value),
 onUpdate:cb=>ipcRenderer.on('update',(_,data)=>cb(data))
})
