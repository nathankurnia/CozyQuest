// Run after TypeScript is installed: node tests/live-value.cjs
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const { outputText } = ts.transpileModule(fs.readFileSync('lib/live-value.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
})
const mod = { exports: {} }
new Function('module', 'exports', outputText)(mod, mod.exports)
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

;(async () => {
  let sent = [], open = 0, most = 0, fail = false
  const live = mod.exports.createLiveValue(async (value) => {
    sent.push(value); most = Math.max(most, ++open)
    await wait(30); open--
    if (fail) throw Error('no')
  }, 100)
  for (let i = 1; i <= 50; i++) { live.push(i); await wait(10) }
  assert(sent.length >= 3 && sent.length <= 8, `a drag sends some values, not all: ${sent}`)
  assert.deepEqual(sent, [...sent].sort((a, b) => a - b))
  assert.equal(most, 1, 'one request at a time')
  await wait(200)
  assert.equal(sent.at(-1), 50, 'the newest value is sent even when the pointer rests')

  sent = []
  live.push(7)
  await live.settle()
  await wait(150)
  assert.deepEqual(sent, [], 'settling drops an unsent value')

  live.push(8)
  while (!open) await wait(5)
  await live.settle()
  assert.equal(open, 0, 'settling waits for the request under way')

  fail = true; sent = []
  live.push(1); await wait(200); live.push(2); await wait(200)
  assert.deepEqual(sent, [1], 'no more requests after a failure')
  fail = false
  await live.settle(); live.push(3); await wait(200)
  assert.deepEqual(sent, [1, 3])
  console.log('Live value checks passed')
})().catch((error) => { console.error(error); process.exit(1) })
