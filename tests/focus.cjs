// Run after TypeScript is installed: node tests/focus.cjs
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')

function load(file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const mod = { exports: {} }
  new Function('module', 'exports', 'require', outputText)(mod, mod.exports, require)
  return mod.exports
}
const { startFocus, pauseFocus, resumeFocus, nextPhase, timeLeft } = load('lib/planner/focus.ts')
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
