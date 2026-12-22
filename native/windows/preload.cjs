const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('cozyStorage',{
  read:key=>ipcRenderer.invoke('state:read',key),
  write:(key,value)=>ipcRenderer.invoke('state:write',key,value)
})


contextBridge.exposeInMainWorld('cozySpotify',{ authorize:({query})=>ipcRenderer.invoke('spotify:authorize',query) })
contextBridge.exposeInMainWorld('cozyBackup',{
  list:()=>ipcRenderer.invoke('backup:list'),
  read:name=>ipcRenderer.invoke('backup:read',name),
  write:(name,text)=>ipcRenderer.invoke('backup:write',name,text),
  remove:name=>ipcRenderer.invoke('backup:remove',name),
  open:()=>ipcRenderer.invoke('backup:open')
})
contextBridge.exposeInMainWorld('cozyGmail',{
  available:()=>ipcRenderer.invoke('gmail:available'),
  authorize:hint=>ipcRenderer.invoke('gmail:authorize',hint),
  refresh:token=>ipcRenderer.invoke('gmail:refresh',token)
})
contextBridge.exposeInMainWorld('cozyAdmin',{ verify:({password})=>ipcRenderer.invoke('admin:verify',password) })
