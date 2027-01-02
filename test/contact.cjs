const assert = require('node:assert/strict')
const source = require('node:fs').readFileSync('index.html', 'utf8')
const ids = new Set([...source.matchAll(/\bid="?([\w-]+)/g)].map(m => m[1]))
const els = {}, queue = []
const document = { getElementById: id => !ids.has(id) ? null : els[id] ??= {
  children: [{},{},{}], style: {}, selectedIndex: 1, checked: true
} }
const requestAnimationFrame = fn => queue.push(fn)
const performance = { now: () => 0 }
// 自動ミスの抽選で受球確認より先にミス演出へ移るため、ミスは下で明示的に起こす。
const Math = Object.create(globalThis.Math)
Math.random = () => .999
globalThis.Core = require('../strokes/core.js')

eval(source.split('<script>')[1].split('</script>')[0] + `
setView(0)
const distance = (a,b) => Math.hypot(...a.map((v,i) => v-b[i]))
function checkHit(pose, origin, target, height) {
  const expected = [direction(h)*(target[1]-origin[1]),height,direction(h)*(origin[0]-target[0])]
  const arm = pose.limbs[1]
  const support = pose.limbs[0]
  assert.ok(distance(support.shoulder,support.wrist) <= 20.000001, '反対の腕も届く範囲に収まる')
  assert.ok(distance(pose.focus,expected) < 1e-6, '打点で視線の目標も球に合う')
  assert.equal(pose.action.squeeze,1)
  assert.ok(pose.limbs.some(l => l.pitch < -.2), '打点までにかかとを上げる')
  assert.ok(distance(pose.racket,expected) < 1e-6, '球とラケット面の中心が一致する')
  assert.ok(distance(arm.wrist,arm.shoulder) <= 21.000001, '届かせるために腕を伸ばしすぎない')
  assert.ok(Math.abs(distance(arm.wrist,pose.racket)-15) < 1e-6, 'ラケットの長さが一定')
}
sample = 'short'
drill()
windup = 1
phase = 'flight'
flight = 0
for (h of [0,2]) {
  for (const height of [5,12,25,36,50,60,67,76,86]) {
    for (let a=0; a<360; a+=15) {
      const r = height<16 ? 23 : height>67 ? 21 : 32
      heavy = height>60
      contact = height
      const target = [p[h][0]+r*Math.cos(a*Math.PI/180),p[h][1]+r*Math.sin(a*Math.PI/180)]
      travel = { a:target, sec:1, stop:1 }
      checkHit(playerPose(p[h],h),p[h],target,height)
    }
  }
}
h=0
heavy=false
contact=36
vel[h]=[0,0]
const poseAtGap = gap => {
  travel = { a:[p[h][0],p[h][1]+gap], sec:1, stop:1 }
  return playerPose(p[h],h)
}
const easy=poseAtGap(16),right=poseAtGap(32),left=poseAtGap(-32)
assert.ok(right.shoulders[0]-right.hip[0]>6 && left.shoulders[0]-left.hip[0]<-6,'左右の際どい打点へ肩を寄せる')
assert.ok(right.hip[1]<easy.hip[1],'際どい球には腰を落とす')
const stance = pose => distance(...pose.limbs.map(limb => limb.ankle))
assert.ok(stance(right)>stance(easy),'際どい球では足を広げる')
flight=1
assert.ok(Math.abs(playerPose(p[h],h).shoulders[0])<.001,'打球後に姿勢を戻す')

sample='formation'
role=0
drill()
play()
queue.shift()(183)
assert.equal(flight,0,'描画間隔が打点をまたいでも接触を描く')
checkHit(playerPose(frame[0][h],h),frame[0][h],frame[1],displayBall(frame[1]).height)
queue.shift()(4000)
assert.equal(phase,'ready')
checkHit(playerPose(p[h],h),p[h],ball,contact)
const z=prev.receiver
miss(z,['',''],version,1)
checkHit(playerPose(frame[0][h],h),frame[0][h],frame[1],displayBall(frame[1]).height)
console.log('打点432条件、左右の踏み込み、回復、フレーム遅延、受球とミスの接触を確認')
`)
