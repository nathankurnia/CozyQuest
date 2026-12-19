// Run after TypeScript is installed: node tests/game-rules.cjs
const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
const source=fs.readFileSync('lib/game/types.ts','utf8')
const output=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const moduleObj={exports:{}}
new Function('module','exports','require',output)(moduleObj,moduleObj.exports,require)
const {FURNITURE,TIERS,canPlace,levelFromXp}=moduleObj.exports
assert.equal(TIERS.length,5)
assert.equal(levelFromXp(0),1)
assert.ok(levelFromXp(400)>1)
assert.ok(FURNITURE.length>=10)
const bed={instanceId:'b1',furnitureId:'basic-bed',x:0,y:0,rotation:0}
assert.ok(canPlace([],bed,1))
assert.equal(canPlace([bed],{...bed,instanceId:'b2',x:1,y:1},1),false)
assert.ok(canPlace([bed],{...bed,instanceId:'b2',x:3,y:3},1))
assert.equal(canPlace([],{...bed,x:5,y:5},1),false)
console.log('Game rules checks passed')
