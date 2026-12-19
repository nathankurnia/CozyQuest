const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const root = path.resolve(__dirname, '..')
const stage = path.join(root, '.native-build')
// The build runs in the stage folder, so load the project's .env files for it here.
require('@next/env').loadEnvConfig(root)
fs.mkdirSync(stage, { recursive: true })
for (const dir of ['app', 'components', 'lib', 'public']) {
  const target = path.join(stage, dir)
  fs.rmSync(target, { recursive: true, force: true })
  fs.cpSync(path.join(root, dir), target, { recursive: true, filter: file =>
    !/^app\/\(planner\)\/(character|shop|room|quests)(\/|$)/.test(path.relative(root, file).split(path.sep).join('/')) })
}
for (const file of ['package.json','tsconfig.json','postcss.config.mjs','next-env.d.ts']) fs.copyFileSync(path.join(root,file), path.join(stage,file))
fs.writeFileSync(path.join(stage,'next.config.mjs'), "export default { output:'export', trailingSlash:true, images:{unoptimized:true} }")
execFileSync(process.execPath,[require.resolve('next/dist/bin/next'),'build','--webpack'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_NATIVE_BUILD:'1'}})


const { randomBytes, pbkdf2Sync } = require('node:crypto')
const password = process.env.SCHEDULING_ADMIN_PASSWORD
if (!password) throw Error('Configure SCHEDULING_ADMIN_PASSWORD before building the native apps.')
const salt = randomBytes(16)
const hash = pbkdf2Sync(password, salt, 600000, 32, 'sha256')
fs.writeFileSync(path.join(stage,'out','admin-verifier.json'), JSON.stringify({salt:salt.toString('base64'), hash:hash.toString('base64')}))
