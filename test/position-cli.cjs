const assert = require('node:assert/strict')
const {spawnSync} = require('node:child_process')
const {calculate} = require('../tools/position.cjs')

function run(input) {
  return spawnSync(process.execPath,[require.resolve('../tools/position.cjs')],{input,encoding:'utf8'})
}
const rally = {type:'rally',points:3,seed:42}
const result = calculate(rally)
assert.deepEqual(result,calculate(rally))
assert.equal(result.first.side,'fore')
assert.ok(result.first.forwardCm > 0 && result.first.rightCm > 0)
assert.equal(result.byPlayer.reduce((sum,p)=>sum+p.back+p.fore,0),result.returns)

const shot = {position:[90,335],ball:[110,376],height:38,seconds:1.26}
const batch = run(JSON.stringify([shot, {...shot,seconds:.1}, rally]))
assert.equal(batch.status,0,batch.stderr)
const [hit,miss,replay] = JSON.parse(batch.stdout)
assert.deepEqual(replay,result)
assert.equal(hit.side,'fore')
assert.ok(hit.rightCm > 0 && hit.forwardCm > 0)
assert.deepEqual(hit.route[0].at,shot.position)
assert.deepEqual(hit.route.at(-1).at,hit.at)
assert.deepEqual(miss,{reachable:false})
for (const invalid of ['{','null','{"type":"rally","points":-1}','{"position":[1],"seconds":1}']) {
  const out = run(invalid)
  assert.notEqual(out.status,0)
  assert.equal(out.stdout,'')
  assert.ok(JSON.parse(out.stderr).error)
}
console.log('打点CLIの一括計算、再現性、移動経路、入力エラーを確認')
