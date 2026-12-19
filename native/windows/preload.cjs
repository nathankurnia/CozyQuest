const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('cozyStorage',{
  read:key=>ipcRenderer.invoke('state:read',key),
  write:(key,value)=>ipcRenderer.invoke('state:write',key,value)
})


contextBridge.exposeInMainWorld('cozySpotify',{ authorize:({query})=>ipcRenderer.invoke('spotify:authorize',query) })
contextBridge.exposeInMainWorld('cozyAdmin',{ verify:({password})=>ipcRenderer.invoke('admin:verify',password) })
