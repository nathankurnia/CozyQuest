const {app,BrowserWindow,protocol,ipcMain,net,shell} = require('electron')
const {DatabaseSync} = require('node:sqlite')
const path = require('node:path')
const fs = require('node:fs')
const {pathToFileURL} = require('node:url')
const {authorizeSpotify} = require('./spotify-auth.cjs')
const {loadGoogle,authorizeGoogle,refreshGoogle} = require('./google-auth.cjs')
const {loadMicrosoft,authorizeMicrosoft,refreshMicrosoft} = require('./microsoft-auth.cjs')
const {listApps,createBlocker} = require('./app-blocker.cjs')
protocol.registerSchemesAsPrivileged([{scheme:'cozy',privileges:{standard:true,secure:true,supportFetchAPI:true}}])
const origin='cozy://planner'
const root=path.join(__dirname,'ui')
const backupName=/^cozyquest-backup(-previous|-\d{4}-\d{2}-\d{2})?\.json$/
const keys=new Set(['cozyquest-planner-v1','cozyquest-game-v1','cozyquest-spotify-v1','cozyquest-gmail-v1','cozyquest-mail-stars-v1','cozyquest-focus-v1'])
if (!app.requestSingleInstanceLock()) app.quit()
else {
  let window,db
  // Windows shows the app's name on notifications through this id.
  app.setAppUserModelId('com.cozyquest.planner')
  const trusted=event=>event.senderFrame===window.webContents.mainFrame && event.senderFrame.url.startsWith(origin+'/')
  app.on('second-instance',()=>{if(window){window.restore();window.focus()}})
  app.whenReady().then(()=>{
    protocol.handle('cozy', async request=>{
      const url=new URL(request.url)
      if(url.hostname!=='planner') return new Response(null,{status:403})
      let pathname=decodeURIComponent(url.pathname)
      if(pathname.endsWith('/')) pathname+='index.html'
      const file=path.resolve(root,'.'+pathname)
      if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return new Response(null,{status:404})
      return net.fetch(pathToFileURL(file).href)
    })
    const { pbkdf2, timingSafeEqual } = require('node:crypto')
    const derive = require('node:util').promisify(pbkdf2)
    const verifier = JSON.parse(fs.readFileSync(path.join(root,'admin-verifier.json'),'utf8'))
    ipcMain.handle('admin:verify',async (event,password)=>{
      if(event.senderFrame!==window.webContents.mainFrame || !event.senderFrame.url.startsWith(origin+'/') ||
        typeof password!=='string' || password.length>1024) return {valid:false}
      const candidate=await derive(password,Buffer.from(verifier.salt,'base64'),600000,32,'sha256')
      return {valid:timingSafeEqual(candidate,Buffer.from(verifier.hash,'base64'))}
    })
    db=new DatabaseSync(path.join(app.getPath('userData'),'planner.sqlite'))
    db.exec('CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
    for(const op of ['read','write']) ipcMain.handle('state:'+op,(event,key,value)=>{
      if(event.senderFrame!==window.webContents.mainFrame || !event.senderFrame.url.startsWith(origin+'/') || !keys.has(key)) throw Error('Access denied')
      if(op==='read')return db.prepare('SELECT value FROM state WHERE key=?').get(key)?.value ?? null
      if(typeof value!=='string')throw Error('Invalid value')
      db.prepare('INSERT INTO state VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,value)
    })
    const backups=path.join(app.getPath('documents'),'CozyQuest')
    const backupActions={
      list:()=>fs.existsSync(backups)?fs.readdirSync(backups).filter(name=>backupName.test(name)):[],
      read:file=>fs.existsSync(file)?fs.readFileSync(file,'utf8'):null,
      // Written next to the old file first, so a crash never leaves half a backup.
      write:(file,text)=>{
        if(typeof text!=='string')throw Error('Invalid value')
        fs.mkdirSync(backups,{recursive:true})
        fs.writeFileSync(file+'.tmp',text)
        fs.renameSync(file+'.tmp',file)
      },
      remove:file=>fs.rmSync(file,{force:true}),
      open:async()=>{
        fs.mkdirSync(backups,{recursive:true})
        const error=await shell.openPath(backups)
        if(error)throw Error(error)
      }
    }
    for(const [action,run] of Object.entries(backupActions)) ipcMain.handle('backup:'+action,(event,name,text)=>{
      if(!trusted(event))throw Error('Access denied')
      if(action==='list'||action==='open')return run()
      if(typeof name!=='string'||!backupName.test(name))throw Error('Access denied')
      return run(path.join(backups,name),text)
    })
    const blocker=createBlocker(name=>{if(!window.isDestroyed())window.webContents.send('blocker:blocked',name)})
    app.on('will-quit',()=>blocker.stop())
    const blockerActions={apps:()=>listApps(),start:names=>blocker.start(names),stop:()=>blocker.stop()}
    for(const [action,run] of Object.entries(blockerActions)) ipcMain.handle('blocker:'+action,(event,names)=>{
      if(!trusted(event))throw Error('Access denied')
      return run(names)
    })
    const mail=[
      ['gmail',loadGoogle(__dirname),authorizeGoogle,refreshGoogle],
      ['outlook',loadMicrosoft(__dirname),authorizeMicrosoft,refreshMicrosoft]
    ]
    for(const [name,config,authorize,refresh] of mail){
      ipcMain.handle(name+':available',event=>{if(!trusted(event))throw Error('Access denied');return !!config})
      ipcMain.handle(name+':authorize',async (event,hint)=>{
        if(!trusted(event)||!config||typeof hint!=='string')throw Error('Access denied')
        const result=await authorize(config,hint,url=>shell.openExternal(url))
        if(!window.isDestroyed()){if(window.isMinimized())window.restore();window.focus()}
        return result
      })
      ipcMain.handle(name+':refresh',(event,token)=>{
        if(!trusted(event)||!config||typeof token!=='string')throw Error('Access denied')
        return refresh(config,token)
      })
    }
    ipcMain.handle('spotify:authorize',async (event,query)=>{
      if(event.senderFrame!==window.webContents.mainFrame || !event.senderFrame.url.startsWith(origin+'/') || typeof query!=='string') throw Error('Access denied')
      const result=await authorizeSpotify(query,url=>shell.openExternal(url))
      if(result.url&&!window.isDestroyed()){if(window.isMinimized())window.restore();window.focus()}
      return result
    })
    window=new BrowserWindow({width:1200,height:820,autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,backgroundThrottling:false,contextIsolation:true,nodeIntegration:false}})
    window.webContents.setWindowOpenHandler(({url})=>{
      // Spotify, Gmail and links inside messages open in the user's browser or mail app.
      if(/^(https:|mailto:)/i.test(url)) void shell.openExternal(url)
      return {action:'deny'}
    })
    window.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith(origin+'/'))event.preventDefault()})
    window.loadURL(origin+'/')
  })
  app.on('window-all-closed',()=>app.quit())
  app.on('will-quit',()=>db?.close())
}

