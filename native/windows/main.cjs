const {app,BrowserWindow,protocol,ipcMain,net,shell} = require('electron')
const {DatabaseSync} = require('node:sqlite')
const path = require('node:path')
const fs = require('node:fs')
const {pathToFileURL} = require('node:url')
const {authorizeSpotify} = require('./spotify-auth.cjs')
protocol.registerSchemesAsPrivileged([{scheme:'cozy',privileges:{standard:true,secure:true,supportFetchAPI:true}}])
const origin='cozy://planner'
const root=path.join(__dirname,'ui')
const keys=new Set(['cozyquest-planner-v1','cozyquest-game-v1','cozyquest-spotify-v1'])
if (!app.requestSingleInstanceLock()) app.quit()
else {
  let window,db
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
    ipcMain.handle('spotify:authorize',async (event,query)=>{
      if(event.senderFrame!==window.webContents.mainFrame || !event.senderFrame.url.startsWith(origin+'/') || typeof query!=='string') throw Error('Access denied')
      const result=await authorizeSpotify(query,url=>shell.openExternal(url))
      if(result.url&&!window.isDestroyed()){if(window.isMinimized())window.restore();window.focus()}
      return result
    })
    window=new BrowserWindow({width:1200,height:820,autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
    window.webContents.setWindowOpenHandler(({url})=>{
      if(url.startsWith('https://open.spotify.com/')) void shell.openExternal(url)
      return {action:'deny'}
    })
    window.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith(origin+'/'))event.preventDefault()})
    window.loadURL(origin+'/')
  })
  app.on('window-all-closed',()=>app.quit())
  app.on('will-quit',()=>db?.close())
}

