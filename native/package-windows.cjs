const fs=require('node:fs'),path=require('node:path')
require('@next/env').loadEnvConfig(path.resolve(__dirname,'..'))
if(process.platform!=='win32')throw Error('Build the Windows package on Windows')
const target=path.resolve('release/CozyQuest-Windows')
fs.mkdirSync(target,{recursive:true})
fs.cpSync(path.dirname(require('electron')),target,{recursive:true})
fs.copyFileSync(path.join(target,'electron.exe'),path.join(target,'CozyQuest.exe'))
fs.unlinkSync(path.join(target,'electron.exe'))
const app=path.join(target,'resources/app')
fs.cpSync('native/windows',app,{recursive:true})
fs.rmSync(path.join(app,'ui'),{recursive:true,force:true})
fs.cpSync('.native-build/out',path.join(app,'ui'),{recursive:true})
// Gmail needs a Google desktop client. Its secret stays in the main process.
const {GOOGLE_DESKTOP_CLIENT_ID:clientId,GOOGLE_DESKTOP_CLIENT_SECRET:clientSecret}=process.env
if(clientId&&clientSecret)fs.writeFileSync(path.join(app,'google.json'),JSON.stringify({clientId,clientSecret}))
else console.warn('No Google desktop client: the Windows app will not connect Gmail.')
// Microsoft's desktop client has no secret.
const microsoftId=process.env.MICROSOFT_DESKTOP_CLIENT_ID
if(microsoftId)fs.writeFileSync(path.join(app,'microsoft.json'),JSON.stringify({clientId:microsoftId}))
else console.warn('No Microsoft desktop client: the Windows app will not connect Outlook.')
