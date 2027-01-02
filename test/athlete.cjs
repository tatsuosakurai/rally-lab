const assert = require('node:assert/strict')
const vm = require('node:vm')
const {readFileSync} = require('node:fs')
const {demo} = require('../tools/motion.cjs')

const ctx = vm.createContext({AbortController})
for (const file of ['vendor/three/three.min.js','strokes/features.js','strokes/athlete.js','strokes/grip.js'])
  vm.runInContext(readFileSync(file,'utf8'),ctx,{filename:file})
const T = ctx.THREE
const frames = demo('serve','loose','two','square',true)

function checkBody(scale,compact) {
  const parent = new T.Group()
  const kit = {scale,compact,kit:0x19c4cc,skin:0xe79c68,white:0xf4fcff,navy:0x112544}
  const update = ctx.createAthleteBody(T,parent,kit)
  const handle = ctx.createRacketGrip(T,kit.skin,compact)
  const free = ctx.createFreeHand(T,kit.skin,compact)
  for (const hand of [handle,free]) hand.root.scale.setScalar(scale)
  handle.root.rotation.set(.7,-.3,.4)
  handle.root.position.set(3,20,-9)
  let previous
  for (const grip of ['back','continental','eastern','semi']) {
    handle.setGrip(grip,true)
    const wrist = handle.wristPosition(false)
    if (previous) assert.ok(previous.distanceTo(wrist)>2*scale,'握り替えで手首が柄の周りを回る')
    previous = wrist
    for (const left of [false,true]) {
      const point = handle.root.worldToLocal(handle.wristPosition(left))
      assert.ok(Math.abs(point.y-(left?8:-1))<1e-6,'両手の付け根が各グリップの高さにある')
      assert.ok(Math.hypot(point.x,point.z)>2.05,'手首の付け根が柄に埋まらない')
    }
  }
  handle.setGrip('continental',false)
  const geometry = parent.children.map(obj=>obj.geometry)
  const initial = new T.Vector3()
  for (const [i,p] of frames.entries()) {
    const local = point => point.clone().multiplyScalar(scale)
    handle.root.position.copy(local(p.wrist))
    handle.root.quaternion.copy(p.rotation)
    const support = free.pose(local(p.free),local(p.freeElbow),p.action.curl,p.point)
    assert.ok(support.distanceTo(local(p.freeElbow))<scale*p.free.distanceTo(p.freeElbow),'手首は掌より肘に近い')
    const limbs = p.shoes.map((shoe,j)=>{
      const thigh = local(p.hip).add(new T.Vector3((j?10:-10)*scale,0,0))
      const ankle = local(shoe.ankle)
      const knee = thigh.clone().lerp(ankle,.5).add(new T.Vector3(0,0,-10*scale))
      return {thigh,knee,ankle,shoulder:local(j?p.shoulder:p.other),
        elbow:local(j?p.elbow:p.freeElbow),wrist:j?handle.wristPosition(false):support}
    })
    const pose = {hip:local(p.hip),chest:local(p.chest),neck:local(p.chest).add(new T.Vector3(0,17*scale,0)),
      hips:p.action.hips,turn:p.turn,tilt:p.action.tilt,limbs}
    const before = JSON.stringify(pose)
    update(pose)
    assert.equal(JSON.stringify(pose),before,'服の描画で関節位置を変えない')
    parent.updateMatrixWorld()
    assert.equal(parent.children.length,geometry.length)
    parent.children.forEach((obj,j)=>{
      assert.equal(obj.geometry,geometry[j],'姿勢が変わっても同じメッシュを使う')
      assert.ok(obj.matrixWorld.elements.every(Number.isFinite))
      for (const key of ['position','normal'])
        assert.ok(obj.geometry.attributes[key].array.every(Number.isFinite))
    })
    const vertex = new T.Vector3().fromBufferAttribute(geometry[0].attributes.position,0)
    if (!i) initial.copy(vertex)
    if (i===126) assert.ok(initial.distanceTo(vertex)>5*scale,'サービスの打点まで胴体が移動する')
  }
  return initial.divideScalar(scale)
}
assert.ok(checkBody(1,false).distanceTo(checkBody(.32,true))<.001,'縮尺を戻すと見本と陣形の胴体が重なる')
console.log('サーブ251コマ、見本と陣形の2縮尺で関節、頂点と法線、メッシュの再利用を確認')
