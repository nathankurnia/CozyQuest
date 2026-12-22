// Run after TypeScript is installed: node tests/mail.cjs
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')

const { outputText } = ts.transpileModule(fs.readFileSync('lib/mail.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
})
const mod = { exports: {} }
new Function('module', 'exports', 'require', outputText)(mod, mod.exports, require)
const { decodeEntities, parseAddress, toSummary, toMessage, decodeBody, mailDocument, hasRemoteImages } = mod.exports
const b64 = (text, encoding = 'utf8') => Buffer.from(text, encoding).toString('base64url')

assert.equal(decodeEntities('Tom &amp; Jerry&#39;s &quot;plan&quot; &#x1F600; &bogus;'), 'Tom & Jerry\'s "plan" 😀 &bogus;')
assert.deepEqual(parseAddress('"Lee, Ann" <ann@example.com>'), { name: 'Lee, Ann', email: 'ann@example.com' })
assert.deepEqual(parseAddress('bob@example.com'), { name: 'bob@example.com', email: 'bob@example.com' })
assert.deepEqual(parseAddress('<c@example.com>'), { name: 'c@example.com', email: 'c@example.com' })

const message = {
  id: 'm1', threadId: 't1', labelIds: ['INBOX', 'UNREAD', 'IMPORTANT'], snippet: 'See you &amp; bye', internalDate: '1766000000000',
  payload: {
    mimeType: 'multipart/mixed',
    headers: [{ name: 'From', value: 'Ann <ann@example.com>' }, { name: 'subject', value: '  ' }, { name: 'To', value: 'me@example.com' }],
    parts: [
      { mimeType: 'multipart/alternative', parts: [
        { mimeType: 'text/plain', headers: [{ name: 'Content-Type', value: 'text/plain; charset="ISO-8859-1"' }], body: { data: b64('Caf\u00e9', 'latin1') } },
        { mimeType: 'text/html', body: { data: b64('<p>Café ✓</p>') } },
      ] },
      { mimeType: 'text/plain', filename: 'notes.txt', body: { data: b64('attachment text') } },
    ],
  },
}
const summary = toSummary(message)
assert.deepEqual([summary.subject, summary.snippet, summary.unread, summary.important, summary.starred, summary.date], ['(no subject)', 'See you & bye', true, true, false, 1766000000000])
const full = toMessage(message)
assert.deepEqual([full.text, full.html, full.to], ['Café', '<p>Café ✓</p>', 'me@example.com'], 'charsets are read, attachments left out')
assert.equal(decodeBody(b64('ok'), 'no-such-charset'), 'ok')

const page = mailDocument('<meta http-equiv="refresh" content="0;url=https://x"><img src="https://track.example/p.gif"><script>alert(1)</script>', false)
assert(page.includes("default-src 'none'; img-src data: cid:;"), 'remote images are blocked')
assert(!page.includes('http-equiv="refresh"'))
assert(mailDocument('', true).includes('img-src data: cid: https:'))
assert(hasRemoteImages('<img alt="" src="https://a/b.png">') && hasRemoteImages('<td style="background:url(\'http://a/b\')">') && !hasRemoteImages('<img src="cid:logo">'))
console.log('Mail checks passed')
