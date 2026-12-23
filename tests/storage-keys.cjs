// The Windows app only saves the keys on its list. A missing one fails silently: node tests/storage-keys.cjs
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? files(path.join(dir, entry.name)) : /\.tsx?$/.test(entry.name) ? [path.join(dir, entry.name)] : [])
const keysIn = (text) => text.match(/cozyquest-[a-z-]+-v\d+/g) ?? []
const allowed = new Set(keysIn(fs.readFileSync('native/windows/main.cjs', 'utf8')))
const used = new Set(['app', 'components', 'lib'].flatMap(files).flatMap((file) => keysIn(fs.readFileSync(file, 'utf8'))))
assert(used.size >= 5)
assert.deepEqual([...used].filter((key) => !allowed.has(key)), [], 'add these keys to native/windows/main.cjs')
console.log('Storage key checks passed')
