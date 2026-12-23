// Run after TypeScript is installed: node tests/mailbox.cjs
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')

const store = {}
let saved = ''
function load(file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const mod = { exports: {} }
  new Function('module', 'exports', 'require', outputText)(mod, mod.exports, (name) => ({
    '@capacitor/core': { Capacitor: { getPlatform: () => 'web' } },
    '@/lib/device-storage': { readState: async (key) => key === 'cozyquest-gmail-v1' ? saved : store[key] ?? null, writeState: async (key, value) => { if (key === 'cozyquest-gmail-v1') saved = value; else store[key] = value } },
  })[name] ?? load(name.replace('@/', '') + '.ts'))
  return mod.exports
}

const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'
const hour = 3600_000
const account = (name, expiresAt = Date.now() + hour) => ({ accessToken: name, refreshToken: 'r-' + name, expiresAt, email: name + '@example.com' })
const emails = () => JSON.parse(saved || '[]').map((a) => a.email)
let signIn, down = '', revoked = []
const dates = { a: 100, b: 200 }
global.window = { cozyGmail: {
  available: async () => true,
  authorize: async () => ({ accessToken: signIn, refreshToken: 'r-' + signIn, expiresIn: 3600, scope: SCOPE }),
  refresh: async (token) => token === 'r-gone' ? { expired: true } : { accessToken: token.slice(2), expiresIn: 3600 },
} }
window.cozyOutlook = {
  available: async () => true,
  authorize: async () => ({ accessToken: 'ms', refreshToken: 'r-ms', expiresIn: 3600, scope: 'https://graph.microsoft.com/Mail.Read https://graph.microsoft.com/User.Read' }),
  refresh: async () => ({ accessToken: 'ms', refreshToken: 'rotated', expiresIn: 3600 }),
}
const outlook = (id, more) => ({ id, subject: 'Hi ' + id, receivedDateTime: '2026-01-02T00:00:00Z', isRead: false, importance: 'high', from: { emailAddress: { name: 'Eva', address: 'eva@example.com' } }, webLink: 'https://outlook.live.com/x', ...more })
const graph = []
const answer = (body, status = 200) => ({ ok: status < 400, status, json: async () => body })
global.fetch = async (url, options) => {
  if (url.startsWith('https://graph.microsoft.com')) {
    graph.push([decodeURIComponent(url), options.headers])
    if (url.includes('/me?')) return answer({ mail: null, userPrincipalName: 'b@example.com' })
    if (url.includes('/mailFolders/')) return answer({ value: decodeURIComponent(url).includes("flagStatus eq 'flagged'") ? [outlook('flagged', { flag: { flagStatus: 'flagged' } })] : [outlook('new')] })
    if (url.includes('/messages/deleted')) return answer({}, 404)
    return answer(outlook('new', { body: { contentType: 'html', content: '<p>Hi</p>' }, toRecipients: [{ emailAddress: { address: 'b@example.com' } }] }))
  }
  if (url.includes('/revoke')) { revoked.push(options.body.get('token')); return { ok: true } }
  const user = options.headers.Authorization.slice(7)
  if (user === down) return { ok: false, status: 500 }
  const body = url.endsWith('/profile') ? { emailAddress: user + '@example.com' }
    : url.includes('/messages?') ? { messages: [{ id: 'same' }] }
      : { id: 'same', threadId: 't', internalDate: String(dates[user]) }
  return { ok: true, status: 200, json: async () => body }
}

;(async () => {
  const gmail = load('lib/mailbox.ts')
  assert.deepEqual(await gmail.getAccounts(), [])

  saved = JSON.stringify(account('a', 0))
  assert.deepEqual(await gmail.getAccounts(), [{ id: 'a@example.com', email: 'a@example.com', provider: 'gmail', expired: false }], 'the single account of 1.0.3 is kept')

  signIn = 'b'
  assert(await gmail.connectMail('gmail'))
  assert.deepEqual(emails(), ['a@example.com', 'b@example.com'], 'a second account is added')
  await gmail.connectMail('gmail', 'b@example.com')
  assert.equal(emails().length, 2, 'signing in again does not add a copy')

  const both = await gmail.listMail(emails(), 'inbox', 30)
  assert.deepEqual(both.mail.map((m) => m.account), ['b@example.com', 'a@example.com'], 'newest first, across accounts')
  assert.equal((await gmail.listMail(emails(), 'inbox', 1)).mail.length, 1)
  down = 'a'
  const partial = await gmail.listMail(emails(), 'inbox', 30)
  assert.deepEqual([partial.mail.length, partial.failed[0].account], [1, 'a@example.com'], 'one failing account does not hide the other')
  await assert.rejects(gmail.listMail(['a@example.com'], 'inbox', 30))
  down = ''

  saved = JSON.stringify([account('gone', 0), account('a', 0), account('b', 0)])
  assert.deepEqual((await gmail.getAccounts()).map((a) => a.expired), [true, false, false], 'each account renews on its own')
  assert.deepEqual(JSON.parse(saved).map((a) => a.accessToken), ['gone', 'a', 'b'])

  await gmail.disconnectMail('a@example.com')
  assert.deepEqual([emails(), revoked], [['gone@example.com', 'b@example.com'], ['r-a']], 'only that account is disconnected')

  // Outlook, with the same address as a Gmail account.
  saved = JSON.stringify([account('b')])
  const id = 'outlook:b@example.com'
  assert(await gmail.connectMail('outlook'))
  assert.deepEqual((await gmail.getAccounts()).map((a) => [a.id, a.provider]), [['b@example.com', 'gmail'], [id, 'outlook']], 'one address can be in both services')
  const [mail] = (await gmail.listMail([id], 'unread', 30)).mail
  assert.deepEqual([mail.from.name, mail.unread, mail.important, mail.starred, gmail.mailLink(mail).name], ['Eva', true, true, false, 'Outlook'])
  assert(graph.at(-1)[0].includes('isRead eq false') && graph.at(-1)[1].Prefer === 'IdType="ImmutableId"')
  const opened = await gmail.readMail(id, 'new')
  assert.deepEqual([opened.html, opened.to], ['<p>Hi</p>', 'b@example.com'])

  // Stars: those of the service, plus and minus the user's own.
  const starred = async () => (await gmail.listMail([id], 'starred', 30)).mail.map((m) => m.id)
  assert.deepEqual(await starred(), ['flagged'])
  await gmail.starMail(mail, true)
  await gmail.starMail({ ...mail, id: 'deleted' }, true)
  assert.deepEqual((await starred()).sort(), ['flagged', 'new'], 'a deleted message is left out')
  assert.equal((await gmail.listMail([id], 'inbox', 30)).mail[0].starred, true, 'the star shows in the other views')
  const flagged = (await gmail.listMail([id], 'starred', 30)).mail.find((m) => m.id === 'flagged')
  await gmail.starMail(flagged, false)
  await gmail.starMail(mail, false)
  assert.deepEqual(await starred(), [], 'a flag from Outlook can be hidden here')
  assert.deepEqual(JSON.parse(store['cozyquest-mail-stars-v1'])[id], { deleted: true, flagged: false })

  revoked = []
  saved = JSON.stringify(JSON.parse(saved).map((a) => ({ ...a, expiresAt: 0 })))
  await gmail.getAccounts()
  assert.equal(JSON.parse(saved)[1].refreshToken, 'rotated', "Microsoft's new refresh token is kept")
  await gmail.disconnectMail(id)
  assert.deepEqual([emails(), revoked], [['b@example.com'], []], 'the Gmail account with that address stays')
  console.log('Mailbox checks passed')
})().catch((error) => { console.error(error); process.exit(1) })
