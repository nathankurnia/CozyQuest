// Run after TypeScript is installed: node tests/planner.cjs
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
const { repeatDates, describeRepeat, toggleTask } = load('lib/planner/repeat.ts', { './date': date })
const { alertTime, dueReminders, nextReminders, describeLead } = load('lib/planner/reminders.ts', { './date': date })
const { searchPlanner } = load('lib/planner/search.ts')
const { LATEST, makeBackup, parseBackup, saveBackup } = load('lib/backup.ts', { './planner/date': date })

// Weekly: 2026-12-21 is a Monday.
const weekly = { every: 'week', weekdays: [1, 3], day: 21, month: 12 }
assert.deepEqual(repeatDates(weekly, '2026-12-22', '2025-01-01', '2027-01-04'), ['2026-12-23', '2026-12-28', '2026-12-30', '2027-01-04'])
assert.deepEqual(repeatDates({ ...weekly, until: '2026-12-29', skip: ['2026-12-23'] }, '2026-12-21', '2025-01-01', '2027-12-31'), ['2026-12-21', '2026-12-28'])
assert.equal(describeRepeat(weekly), 'Every week on Mon, Wed')

// Repeating tasks: completing adds the next one, unchecking takes it back.
const bill = { id: 'a', title: 'Gas', dueDate: '2026-01-31', categoryId: 'personal', priority: 'low', completed: false, repeat: { every: 'month', day: 31, month: 1 } }
const done = toggleTask([bill], 'a', '2026-01-20', 'b')
assert.deepEqual(done.map((t) => [t.id, t.dueDate, t.completed]), [['a', '2026-01-31', true], ['b', '2026-02-28', false]])
assert.deepEqual(toggleTask(done, 'a', '2026-01-20', 'c').map((t) => [t.id, t.completed]), [['a', false]])
const both = toggleTask(done, 'b', '2026-02-28', 'c')
assert.deepEqual(toggleTask(both, 'a', '2026-02-28', 'd').map((t) => t.id), ['a', 'b', 'c'], 'a completed next task stays')
assert.equal(toggleTask([bill], 'a', '2026-05-10', 'b')[1].dueDate, '2026-05-31', 'missed dates are skipped')
assert.equal(toggleTask([{ ...bill, repeat: { ...bill.repeat, until: '2026-02-01' } }], 'a', '2026-01-20', 'b').length, 1)

// Reminders.
const at = (text) => new Date(text).getTime()
const exam = { id: 'e', title: 'Exam', date: '2026-12-21', start: '10:00', end: '11:00', categoryId: 'exam', reminderMinutes: 15 }
const birthday = { ...exam, id: 'f', start: '00:00', end: '23:59', allDay: true, reminderMinutes: 1440 }
assert.equal(alertTime(exam), at('2026-12-21T09:45'))
assert.equal(alertTime(birthday), at('2026-12-20T09:00'))
assert.equal(dueReminders([exam], at('2026-12-21T09:44'), at('2026-12-21T09:45')).length, 1)
assert.equal(dueReminders([exam], at('2026-12-21T09:45'), at('2026-12-21T09:46')).length, 0, 'never twice')
assert.equal(dueReminders([exam], at('2026-12-21T09:00'), at('2026-12-21T11:00')).length, 0, 'not once it is over')
assert.equal(dueReminders([{ ...exam, reminderMinutes: null }], 0, at('2026-12-21T10:30')).length, 0)
assert.deepEqual(nextReminders([exam, birthday], at('2026-12-01T00:00'), 5).map((r) => r.event.id), ['f', 'e'])
assert.equal(describeLead(birthday), '1 day before, 9 AM')
assert.equal(describeLead({ ...exam, reminderMinutes: 0 }), 'at start time')

// Search.
const series = ['2026-01-05', '2026-12-28', '2027-01-04'].map((day) => ({ ...exam, id: `s@${day}`, seriesId: 's', title: 'Café shift', location: 'Maple', date: day }))
const label = (id) => ({ exam: 'Exams', personal: 'Personal' })[id]
const find = (query) => searchPlanner(query, [exam, ...series], [bill], label, '2026-12-20').map((r) => r.item.id)
assert.deepEqual(find('cafe maple'), ['s@2026-12-28'])
assert.deepEqual(find('exams'), ['e', 's@2026-12-28'])
assert.deepEqual(find('GAS'), ['a'])
assert.deepEqual([find('  '), find('cafe gas')], [[], []])

// Backup.
const planner = (name, more) => JSON.stringify({ events: [exam], tasks: [bill], preferences: { name, profileComplete: true }, ...more })
assert.equal(makeBackup(JSON.stringify({ events: [], tasks: [], preferences: { name: 'Alex' } }), null, new Date()), null, 'a new, empty planner is not backed up')
const game = JSON.stringify({ version: 1, coins: 5 })
const made = makeBackup(planner('A'), game, new Date(2026, 0, 1, 12))
assert.deepEqual(parseBackup(JSON.stringify(made)), made)
for (const bad of ['no', '{}', JSON.stringify({ ...made, version: 2 }), JSON.stringify({ ...made, planner: { events: [{}], tasks: [], preferences: {} } })]) {
  assert.throws(() => parseBackup(bad), /backup/)
}
async function rotation() {
  const files = new Map(); let writes = 0
  const folder = {
    read: async (name) => files.get(name) ?? null,
    write: async (name, text) => { writes++; files.set(name, text) },
    list: async () => [...files.keys(), 'notes.txt'],
    remove: async (name) => { assert.notEqual(name, 'notes.txt'); files.delete(name) },
  }
  await saveBackup(folder, made)
  await saveBackup(folder, { ...made, savedAt: new Date(2026, 0, 5).toISOString() })
  assert.equal(writes, 1, 'an unchanged planner is not written again')
  for (let day = 1; day <= 20; day++) {
    for (const turn of ['am', 'pm']) await saveBackup(folder, makeBackup(planner(`${day}${turn}`), game, new Date(2026, 0, day, turn === 'am' ? 9 : 18)))
  }
  assert.equal(parseBackup(files.get(LATEST)).planner.preferences.name, '20pm')
  assert.equal(parseBackup(files.get('cozyquest-backup-2026-01-19.json')).planner.preferences.name, '19pm')
  assert.equal(files.size, 15, '14 dated copies and the latest')
  files.set(LATEST, 'broken')
  await saveBackup(folder, made)
  assert.equal(parseBackup(files.get(LATEST)).planner.preferences.name, 'A')
}
rotation().then(() => console.log('Planner checks passed'))
