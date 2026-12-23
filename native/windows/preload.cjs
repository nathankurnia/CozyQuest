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
for(const [name,channel] of [['cozyGmail','gmail'],['cozyOutlook','outlook']]) contextBridge.exposeInMainWorld(name,{
  available:()=>ipcRenderer.invoke(channel+':available'),
  authorize:hint=>ipcRenderer.invoke(channel+':authorize',hint),
  refresh:token=>ipcRenderer.invoke(channel+':refresh',token)
})
contextBridge.exposeInMainWorld('cozyAdmin',{ verify:({password})=>ipcRenderer.invoke('admin:verify',password) })
contextBridge.exposeInMainWorld('cozyBlocker',{
  apps:()=>ipcRenderer.invoke('blocker:apps'),
  start:names=>ipcRenderer.invoke('blocker:start',names),
  stop:()=>ipcRenderer.invoke('blocker:stop'),
  onBlocked:listener=>{
    const forward=(_event,name)=>listener(name)
    ipcRenderer.on('blocker:blocked',forward)
    return ()=>{ipcRenderer.off('blocker:blocked',forward)}
  }
})
