// Run after TypeScript is installed: node tests/repeat.cjs
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')

function load(file, modules = {}) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const mod = { exports: {} }
  new Function('module', 'exports', 'require', outputText)(mod, mod.exports, (name) => modules[name])
  return mod.exports
}
const date = load('lib/planner/date.ts')
const { repeatDates, firstRepeat, expandEvents, nextRepeatOnly, describeRepeat } = load('lib/planner/repeat.ts', { './date': date })

const monthly = (day, extra) => ({ every: 'month', day, month: 1, ...extra })
const yearly = (month, day, extra) => ({ every: 'year', day, month, ...extra })

// Short months use their last day without shifting the months after them.
assert.deepEqual(repeatDates(monthly(31), '2026-01-31', '2026-01-01', '2026-05-31'),
  ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31'])
assert.deepEqual(repeatDates(yearly(2, 29), '2024-02-29', '2025-01-01', '2028-12-31'),
  ['2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29'])
assert.deepEqual(repeatDates(monthly(5, { until: '2026-03-05', skip: ['2026-02-05'] }), '2026-01-05', '2025-01-01', '2028-12-31'),
  ['2026-01-05', '2026-03-05'])
// Never before the start, nor before the range.
assert.equal(repeatDates(yearly(3, 14), '1995-03-14', '2025-01-01', '2028-12-31').length, 4)
assert.equal(repeatDates(monthly(1), '2026-12-20', '2025-01-01', '2026-12-31').length, 0)

assert.equal(firstRepeat(yearly(3, 14), '2026-12-20'), '2027-03-14')
assert.equal(firstRepeat(monthly(20), '2026-12-20'), '2026-12-20')
assert.equal(firstRepeat(monthly(5), '2026-12-20'), '2027-01-05')

const once = { id: 'a', date: '2026-06-01' }
const rent = { id: 'b', date: '2026-05-10', repeat: monthly(10) }
const all = expandEvents([once, rent], '2025-01-01', '2026-08-31').sort((a, b) => a.date.localeCompare(b.date))
assert.deepEqual(all.map((e) => e.id), ['b@2026-05-10', 'a', 'b@2026-06-10', 'b@2026-07-10', 'b@2026-08-10'])
assert.deepEqual(nextRepeatOnly(all, '2026-06-01').map((e) => e.id), ['b@2026-05-10', 'a', 'b@2026-06-10'])
assert.equal(describeRepeat(yearly(2, 29)), 'Every year on February 29')
console.log('Repeat checks passed')
