// Run after TypeScript is installed: node tests/focus.cjs
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')

function load(file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const mod = { exports: {} }
  new Function('module', 'exports', 'require', outputText)(mod, mod.exports, (name) => name === './date' ? load('lib/planner/date.ts') : require(name))
  return mod.exports
}
const { startFocus, pauseFocus, resumeFocus, nextPhase, timeLeft, focusedTime, focusReward, focusStats } = load('lib/planner/focus.ts')
const { periodOf, focusPlaylist } = load('lib/planner/music.ts')
const MIN = 60_000

const started = startFocus({ label: 'Essay', workMinutes: 25, breakMinutes: 5 }, 0)
assert.equal(timeLeft(started, 10 * MIN), 15 * MIN)
const paused = pauseFocus(started, 10 * MIN)
assert.equal(timeLeft(paused, 99 * MIN), 15 * MIN)
assert.equal(resumeFocus(paused, 100 * MIN).endsAt, 115 * MIN)
const rest = nextPhase(started, 25 * MIN)
assert.deepEqual([rest.phase, rest.round, rest.endsAt], ['break', 1, 30 * MIN])
const second = nextPhase(rest, 30 * MIN)
assert.deepEqual([second.phase, second.round, second.endsAt], ['focus', 2, 55 * MIN])
// Waking up long after a break must not start the next round by itself.
const late = nextPhase(rest, 90 * MIN)
assert.deepEqual([late.phase, late.endsAt, late.left], ['focus', null, 25 * MIN])

// Long breaks and a number of rounds.
let session = startFocus({ label: 'Essay', workMinutes: 25, breakMinutes: 5, longBreakMinutes: 20, longEvery: 2, goal: 3, taskId: 't' }, 0, 's')
const seen = []
for (let now = 0; session; session = nextPhase(session, now)) { seen.push([session.phase, session.left / MIN]); now = session.endsAt }
assert.deepEqual(seen, [['focus', 25], ['break', 5], ['focus', 25], ['break', 20], ['focus', 25]])

// History: only time that was really focused.
const noon = new Date(2026, 0, 7, 12).getTime()
const round = startFocus({ label: 'Essay', workMinutes: 25, breakMinutes: 5, taskId: 't' }, noon, 's')
assert.deepEqual(focusedTime(round, noon + 25 * MIN), { id: 's-1', date: '2026-01-07', at: noon + 25 * MIN, minutes: 25, label: 'Essay', taskId: 't' })
assert.equal(focusedTime(round, noon + 90 * MIN).minutes, 25)
assert.equal(focusedTime(pauseFocus(round, noon + 10 * MIN), noon + 60 * MIN).minutes, 10, 'pauses do not count')
assert.equal(focusedTime(round, noon + MIN / 2), null)
assert.equal(focusedTime(nextPhase(round, noon + 25 * MIN), noon + 28 * MIN), null, 'breaks do not count')
assert.deepEqual([4, 5, 25].map(focusReward), [0, 3, 13])
const entry = (date, minutes) => ({ id: date + minutes, date, minutes, at: 0, label: '' })
const log = [entry('2026-01-03', 10), entry('2026-01-05', 20), entry('2026-01-06', 25), entry('2026-01-06', 5)]
const stats = focusStats(log, '2026-01-07')
assert.deepEqual([stats.today, stats.weekTotal, stats.streak, stats.week[1].minutes], [0, 50, 2, 30])
assert.equal(focusStats([...log, entry('2026-01-07', 1)], '2026-01-07').streak, 3)

const at = (hour) => new Date(2026, 0, 1, hour)
assert.deepEqual([3, 4, 9, 10, 17, 18].map((h) => periodOf('auto', at(h))), ['night', 'morning', 'morning', 'day', 'day', 'night'])
assert.equal(periodOf('light', at(20)), 'day')
assert.equal(periodOf('dark', at(12)), 'night')

const pick = (name) => ({ uri: name, name })
const music = { categories: { exam: pick('exam') }, focus: pick('focus'), scenes: { 'forest-day': pick('scene') } }
assert.equal(focusPlaylist({ name: '', music }, 'exam', at(12)).name, 'exam')
assert.equal(focusPlaylist({ name: '', music }, 'work', at(12)).name, 'focus')
assert.equal(focusPlaylist({ name: '', music: { ...music, focus: undefined } }, 'work', at(12)).name, 'scene')
assert.equal(focusPlaylist({ name: '' }, 'work', at(12)), undefined)
console.log('Focus checks passed')
