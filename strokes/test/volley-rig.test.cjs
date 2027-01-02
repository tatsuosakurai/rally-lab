const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const {readFileSync} = require('node:fs')
const {demo} = require('../../tools/motion.cjs')
const ctx = vm.createContext({AbortController})
for (const file of ['../../vendor/three/three.min.js','../wrist.js','../mocap/volley.js','../volley-rig.js']) {
  const filename = require.resolve(file)
  vm.runInContext(readFileSync(filename,'utf8'),ctx,{filename})
}
const {THREE,gripOffset,volleyCapture,volleySample,volleyVideoFrames,volleyAnkleHeight} = ctx

for (const side of ['fore','back']) {
  const guide = demo('volley',side==='fore'?'loose':'back','two','square',true)
  const rear = side==='fore' ? 1 : 0
  test(side+'の見本では、助走の着地から踏み込みまで軸足が滑らない',()=>{
    for (const p of guide.slice(80,101)) {
      assert.ok(p.shoes[rear].ankle.distanceTo(guide[80].shoes[rear].ankle)<.001)
      assert.equal(p.shoes[rear].sole,0)
    }
  })
  test(side+'の平均動作は打点で手と柄が一致し、両足が床を突き抜けない',()=>{
    const capture = volleySample(side)
    assert.equal(capture.poses.length,27)
    const frames = volleyVideoFrames(guide,capture,.9)
    assert.equal(frames.length,251)
    assert.equal(frames[140].shoes[1-rear].sole,0)
    assert.ok(frames[140].racket.x*(rear ? 1 : -1)>50)
    assert.ok(Math.abs(frames[140].hip.z)<1e-6)
    const up = new THREE.Vector3(0,1,0)
    for (const [i,p] of frames.entries()) {
      for (const arm of p.arms) {
        assert.ok(Math.abs(arm.wrist.distanceTo(arm.elbow)-28)<.01)
        assert.ok(Math.abs(arm.elbow.distanceTo(arm.shoulder)-28)<.01)
      }
      const heel = gripOffset(THREE,'continental',false).applyQuaternion(p.rotation).add(p.wrist)
      assert.ok(heel.distanceTo(p.arms[1].wrist)<.001)
      if (i) assert.ok(p.rotation.angleTo(frames[i-1].rotation)<.15)
      for (const [j,shoe] of p.shoes.entries()) {
        const socket = new THREE.Vector3(j ? 10 : -10,0,0).applyAxisAngle(up,p.action.hips).add(p.hip)
        assert.ok(socket.distanceTo(shoe.ankle)<90)
        assert.ok(shoe.ankle.y>=volleyAnkleHeight(shoe.pitch)-.001)
        if (j===rear || i>=140) {
          const pivot = frames[140].shoes[j].ankle
          assert.ok(Math.hypot(shoe.ankle.x-pivot.x,shoe.ankle.z-pivot.z)<.01)
        }
      }
    }
  })
}

test('動画の奥行きと利き手が一致し、追跡不能な区間を実測扱いしない',()=>{
  const pose = []
  for (const i of [0,1]) {
    const x = i ? -.16 : .16
    for (const [id,y,z] of [[11,-.5,0],[13,-.32,-.16],[15,-.25,-.4],[23,0,0],[25,.4,-.08],[27,.83,0]]) {
      pose[id+i] = {x,y,z,visibility:1}
    }
  }
  const frames = Array(27).fill(pose)
  frames[4] = null
  for (const hand of ['left','right']) {
    const capture = volleyCapture(frames,hand)
    assert.equal(capture.missed,1)
    const {arms} = capture.poses[4]
    assert.ok(arms[1].wrist.z<arms[1].shoulder.z)
    assert.ok(arms[1].wrist.x>0)
  }
  assert.throws(()=>volleyCapture(frames.fill(null,5,17),'right'),/全身/)
})
