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

test('バックの実写例は左右とも準備で二股に触れ、打点で反対の腕を後ろへ開く',()=>{
  let scene
  ctx.Core = require('../core.js')
  ctx.window = {devicePixelRatio:1}
  ctx.THREE = {...THREE,WebGLRenderer:class {
    render(s) { scene = s }
    dispose() {}
    forceContextLoss() {}
  }}
  for (const file of ['features','hand','grip','torso','athlete','demo3d']) {
    const filename = require.resolve('../'+file+'.js')
    vm.runInContext(readFileSync(filename,'utf8'),ctx,{filename})
  }
  for (const hand of ['left','right']) {
    const canvas = {clientWidth:350,width:350,clientHeight:370,height:370}
    const view = ctx.createStrokeDemo(canvas,{stroke:'volley',backhand:'two',hand})
    const motion = volleySample('back')
    const previous = []
    for (let i=0;i<=250;i++) {
      view.draw((i-50)/100,'back',-46,19,false,true,motion)
      scene.updateMatrixWorld()
      const palm = scene.getObjectByName('freeHand')
      const body = palm.parent
      const frame = body.getObjectByName('strings').parent
      const label = hand+' '+i
      const point = new THREE.Vector3()
      const local = palm.getObjectByName('palm').matrixWorld.clone().invert()
      let nearest = Infinity
      for (const rail of frame.children.filter(child=>child.name==='throat')) {
        const matrix = local.clone().multiply(rail.matrixWorld)
        const attr = rail.geometry.attributes.position
        for (let j=0;j<attr.count;j++) {
          point.fromBufferAttribute(attr,j).applyMatrix4(matrix)
          nearest = Math.min(nearest,point.length())
        }
      }
      assert.ok(nearest>.95,label+' 二股が掌の中に入らない '+nearest)
      if (i<=93) assert.ok(nearest<1.08,label+' 支えた手が二股から浮かない '+nearest)
      if (i>=140) assert.ok(nearest>5,label+' 振り終わりまで二股から手が離れる')
      const toFace = frame.matrixWorld.clone().invert()
      palm.traverse(mesh=>{
        if (!mesh.isMesh) return
        const matrix = toFace.clone().multiply(mesh.matrixWorld)
        const attr = mesh.geometry.attributes.position
        for (let j=0;j<attr.count;j++) {
          const {x,y,z} = point.fromBufferAttribute(attr,j).applyMatrix4(matrix)
          if (Math.abs(z)<1.1 && Math.hypot(x,.8*(y-1.4))<14.3)
            assert.fail(label+' 手がガットを横切る')
        }
      })
      const bands = body.children.filter(part=>part.name==='wristband')
      for (const [j,band] of bands.entries()) {
        const wrist = new THREE.Vector3(0,1,0).applyMatrix4(band.matrixWorld)
        const elbow = new THREE.Vector3().applyMatrix4(band.matrixWorld)
        assert.ok(Math.abs(elbow.distanceTo(wrist)-28)<.5,label+' 前腕の長さを保つ '+j)
        if (j===1) {
          const knuckle = new THREE.Vector3(3.55,.06,0).applyMatrix4(body.getObjectByName('main').matrixWorld)
          const angle = knuckle.sub(wrist).angleTo(wrist.clone().sub(elbow))*180/Math.PI
          assert.ok(angle<80,label+' 手首が折れすぎない '+angle)
        }
        if (previous[j]) assert.ok(previous[j].distanceTo(elbow)<7,label+' 肘が跳ねない '+j)
        previous[j] = elbow
      }
      if (i===140) {
        const hitting = new THREE.Vector3(0,1,0).applyMatrix4(bands[1].matrixWorld)
        const free = new THREE.Vector3(0,1,0).applyMatrix4(bands[0].matrixWorld)
        assert.ok(free.z-hitting.z>75 && free.y>hitting.y,label+' 打点で腕が前後に開く')
      }
    }
    view.dispose()
  }
})
