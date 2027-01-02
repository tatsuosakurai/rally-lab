const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const {readFileSync} = require('node:fs')
const {drills,transfers} = require('../coach.js')
const {stagesOf} = require('../core.js')

const context = vm.createContext({AbortController})
for (const file of ['../../vendor/three/three.min.js','../body3d.js']) {
  const filename = require.resolve(file)
  vm.runInContext(readFileSync(filename,'utf8'), context, {filename})
}
const {bodyPose, THREE} = context

test('全身見本は両方向とも手足の届く範囲で動き、次の回の構えにつながる', () => {
  const up = new THREE.Vector3(0,1,0)
  for (const {id} of drills) for (const side of ['左','右']) for (const contrast of [false,true]) {
    const ready = bodyPose(id,0,side)
    let moved = false
    for (let frame=0;frame<=400;frame++) {
      const p = bodyPose(id,frame/100,side,contrast)
      const label = [id,side,contrast,frame].join('/')
      if (!p.hip.equals(ready.hip) || !p.arms[1].wrist.equals(ready.arms[1].wrist)) moved = true
      for (const [i,{shoulder,wrist}] of p.arms.entries()) {
        const thigh = new THREE.Vector3(i ? 10 : -10,0,0).applyAxisAngle(up,p.hips).add(p.hip)
        assert.ok(shoulder.distanceTo(wrist) < 56,label+' 腕')
        const {ankle,pitch} = p.feet[i]
        assert.ok(thigh.distanceTo(ankle) < 90,label+' 脚')
        const c = Math.cos(pitch), s = Math.sin(pitch)
        assert.ok(ankle.y >= 5*(c-s)+Math.hypot(3*c,15*s)-1e-6,label+' 靴底')
        if (frame===400) {
          assert.ok(wrist.distanceTo(ready.arms[i].wrist)<1e-6,label)
          assert.ok(ankle.distanceTo(ready.feet[i].ankle)<1e-6,label)
        }
      }
    }
    assert.ok(moved,id)
  }
})

test('どの動きも感覚の問い、小さな試し方、ショットの練習先がある', () => {
  for (const drill of drills) {
    assert.ok(drill.feel && drill.explore && drill.compare.watch && drill.compare.other && drill.compare.model)
    const links = transfers(drill)
    assert.ok(links.length)
    for (const [stroke,cue] of links) assert.ok(stagesOf(stroke)[1] && cue)
  }
})

test('差が出る瞬間には、見るよう促した部位が左右どちら向きでも異なる', () => {
  for (const {id,compare} of drills) for (const [i,side] of ['左','右'].entries()) {
    const model = bodyPose(id,compare.at,side)
    const other = bodyPose(id,compare.at,side,true)
    const spread = p => p.feet[1].ankle.x-p.feet[0].ankle.x
    const reach = p => p.arms[i].wrist.distanceTo(p.chest)
    const differs = {
      shift: Math.abs(model.neck.x-other.neck.x)<.01 && Math.abs(model.hip.x-other.hip.x)>15,
      brake: spread(model)+10 < spread(other),
      start: spread(model)>spread(other)+20 && model.hip.y>other.hip.y,
      land: model.feet[i].ankle.z < other.feet[i].ankle.z-20,
      chain: reach(other)>reach(model)+10,
      carry: reach(other)>reach(model)+10 && model.hip.z<other.hip.z-10,
      loose: model.arms[i].shoulder.y < other.arms[i].shoulder.y && model.curl<other.curl,
      target: model.arms[i].wrist.y > other.arms[i].wrist.y+20,
    }
    assert.ok(differs[id],id+side)
  }
})

test('反応の合図前は左右同じ姿勢で待ち、合図の足だけ踏み出す', () => {
  for (const t of [0,1,1.5,1.99,2]) assert.deepEqual(bodyPose('start',t,'左'),bodyPose('start',t,'右'))
  for (const [i,side] of ['左','右'].entries()) {
    const {feet} = bodyPose('start',2.8,side)
    assert.ok(Math.abs(feet[i].ankle.x)>50)
    assert.equal(Math.abs(feet[1-i].ankle.x),23)
  }
})

test('重心移動は足を固定し、横移動は最後の歩幅を小さくして両脚で止まる', () => {
  const ready = bodyPose('shift',0,'右')
  const shift = bodyPose('shift',2,'右')
  assert.deepEqual(shift.feet,ready.feet)
  assert.ok(shift.hip.x>0)
  assert.equal(shift.neck.x,shift.hip.x)
  const first = bodyPose('brake',1.49,'右'), stop = bodyPose('brake',2,'右')
  assert.ok(first.hip.x < stop.hip.x && stop.hip.x-first.hip.x < first.hip.x)
  assert.deepEqual(stop.feet,bodyPose('brake',2.95,'右').feet)
})

test('ボレーでは手と腰が一緒に前へ進み、着地ではかかとを下ろしてから踏み出す', () => {
  const before = bodyPose('carry',2,'右'), after = bodyPose('carry',3,'右')
  assert.ok(after.hip.z<before.hip.z)
  assert.equal(before.hip.z-after.hip.z,before.arms[0].wrist.z-after.arms[0].wrist.z)
  assert.ok(bodyPose('land',1.8,'左').feet.every(f => f.pitch<0))
  assert.ok(bodyPose('land',2.27,'左').feet.every(f => f.ankle.y===8 && f.ankle.z===0))
  assert.ok(bodyPose('land',2.95,'左').feet[0].ankle.z<0)
})

test('肩と指が緩み、踏み替えの後に手が伸び、窓には片手を送る', () => {
  const tight = bodyPose('loose',1,'右'), loose = bodyPose('loose',2,'右')
  assert.ok(loose.curl<tight.curl && loose.arms[0].shoulder.y<tight.arms[0].shoulder.y)
  const plant = bodyPose('chain',1.7,'右')
  assert.ok(plant.feet[1].ankle.z===0 && plant.turn<0)
  assert.ok(bodyPose('chain',3,'右').arms[0].wrist.z<bodyPose('chain',2.08,'右').arms[0].wrist.z)
  const [left,right] = bodyPose('target',2.9,'左').arms
  assert.ok(left.wrist.z<right.wrist.z && left.wrist.y>right.wrist.y)
})
