const assert = require('node:assert/strict')
const vm = require('node:vm')
const {readFileSync} = require('node:fs')
const {demo,measure,variants} = require('../tools/motion.cjs')
const Core = require('../strokes/core.js')

const ctx = vm.createContext({AbortController})
for (const file of ['vendor/three/three.min.js','strokes/features.js','strokes/backhand.js','strokes/torso.js','strokes/athlete.js','strokes/wrist.js','strokes/hand.js','strokes/grip.js'])
  vm.runInContext(readFileSync(file,'utf8'),ctx,{filename:file})
const T = ctx.THREE
const frames = demo('serve','loose','two','square',true)

function vertices(part) {
  const points = []
  part.traverse(obj => {
    if (!obj.isMesh) return
    const attr = obj.geometry.attributes.position
    for (let i=0;i<attr.count;i++)
      points.push(new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(obj.matrixWorld))
  })
  return points
}

// 手首が柄の外にあっても、四指が逆向きに巻いたり掌だけが柄に埋まったりする。
function checkGrip(compact,preview) {
  const handle = ctx.createRacketGrip(T,0xe79c68,compact,preview)
  const up = new T.Vector3(0,1,0)
  const model = new T.Group()
  model.add(handle.root)
  for (const mirror of [1,-1]) {
    model.scale.x = mirror
    for (const [grip,bevel] of [['back',0],['continental',1],['eastern',2],['semi',3]]) {
      for (const squeeze of [0,.5,1]) {
        handle.setGrip(grip,grip==='continental',squeeze)
        model.updateMatrixWorld()
        for (const side of ['main','support']) {
          const palm = model.getObjectByName(side)
          const right = side==='main'
          if (!right && grip!=='continental') {
            assert.equal(palm.visible,false)
            continue
          }
          assert.ok(palm.visible)
          const label = [compact,preview,mirror,grip,squeeze,side].join('/')
          const angle = (right ? bevel : -2)*Math.PI/4
          const across = new T.Vector3(1,0,0).applyAxisAngle(up,angle)
          across.x *= mirror
          const curl = up.clone().cross(across).multiplyScalar(mirror*(right?1:-1))
          const points = name => vertices(palm.getObjectByName(name))
          const mean = list => list.reduce((sum,p)=>sum.add(p),new T.Vector3()).divideScalar(list.length)
          const index = mean(points('index'))
          assert.ok(index.y>mean(points('little')).y, '人差し指がヘッド側 '+label)
          assert.ok(index.dot(curl)>0 && mean(points('thumb')).dot(curl)<0, '親指と四指が正しい側から巻く '+label)
          const flat = 2.05*Math.cos(Math.PI/8)
          const distance = ({x,z}) => Math.max(Math.abs(x),Math.abs(z),(Math.abs(x)+Math.abs(z))/Math.SQRT2)-flat
          for (const part of palm.children.filter(child=>child.name && child.name!=='forearm')) {
            const surface = vertices(part)
            const gap = Math.min(...surface.map(distance))
            assert.ok(gap>-.02 && gap<.35, label+' '+part.name+' 柄との距離 '+gap)
            if (part.name==='palm') continue
            const tips = surface.filter(v=>v.dot(across)<-1)
            const sign = part.name==='thumb' ? -1 : 1
            assert.ok(tips.length && tips.every(v=>v.dot(curl)*sign>0), label+' '+part.name+' 指先が反対側と交差しない')
          }
        }
      }
    }
  }
}
checkGrip(false,false)
checkGrip(false,true)
checkGrip(true,false)

function checkWrist(stroke,style,backhand,foreGrip) {
  const swing = demo(stroke,style,backhand,'square',true)
  const {grip,two} = Core.gripFor({stroke,backhand,foreGrip},style)
  const hand = ctx.createRacketGrip(T,0xe79c68,false,true)
  const label = [stroke,style,backhand,foreGrip].join('/')
  const hit = 50+Math.round(swing[0].action.hit*100)
  const bend = swing.map(p=>p.action.wrist.extension)
  assert.ok(Math.max(...bend.slice(0,hit))>0 && Math.min(...bend.slice(hit))<0,label+' 打点の前後でしなりが戻る')
  const time = swing[0].action.hit
  function speedGap(h) {
    const speed = dt => {
      const motion = Core.bodyAction(time+dt,stroke,style).wrist
      const q = new T.Group().quaternion
      ctx.turnWrist(T,q,grip,motion)
      return new T.Vector3(q.x,q.y,q.z).multiplyScalar(2/dt)
    }
    assert.ok(speed(h).length()>.01,label+' 打点で手首だけが止まらない')
    return speed(-h).distanceTo(speed(h))
  }
  assert.ok(speedGap(.0005)<.6*speedGap(.001),label+' 打点の直前と直後の角速度が同じ値に近づく')
  let pivot, previous
  for (const [i,p] of swing.entries()) {
    hand.showWrist(grip,two,p.action)
    const rotation = hand.root.quaternion
    const heel = hand.wristPosition(false)
    pivot ??= heel
    assert.ok(heel.distanceTo(pivot)<1e-6,label+' 手首の支点がずれない')
    if (previous) assert.ok(previous.angleTo(rotation)<.08,label+' 手首の回転が連続する')
    previous = rotation.clone()
    if (i===hit || i===swing.length-1)
      assert.ok(Math.abs(rotation.w-1)<1e-6,label+' 打点と構えで基本軌道に一致する')
  }
  return Math.max(...bend)-Math.min(...bend)
}
for (const {stroke,style} of variants) checkWrist(stroke,style,'two','eastern')
const fore = checkWrist('forehand','loose','one','semi')
assert.ok(fore>.5 && checkWrist('volley','loose','one','eastern')<fore/3,'ボレーはフォアより手首の動きが小さい')
checkWrist('backhand','loose','one','eastern')

// 単位回転では局所軸と世界軸の掛け順を間違えても差が出ない。
for (const mirror of [1,-1]) {
  const model = new T.Group()
  model.scale.x = mirror
  model.rotation.y = .8
  const hand = ctx.createRacketGrip(T,0xe79c68)
  model.add(hand.root)
  hand.setGrip('semi',false)
  for (const scale of [1,.32]) {
    hand.root.scale.setScalar(scale)
    hand.root.position.set(3,4,5)
    hand.root.rotation.set(.7,-.3,.5)
    const pivot = model.localToWorld(hand.wristPosition(false))
    const motion = Core.bodyAction(.5,'forehand').wrist
    const start = hand.root.quaternion.clone()
    hand.root.position.add(ctx.turnWrist(T,hand.root.quaternion,'semi',motion,scale))
    assert.ok(model.localToWorld(hand.wristPosition(false)).distanceTo(pivot)<1e-6,'鏡映や縮尺にかかわらず手首が支点になる')
    const expected = new T.Group()
    expected.rotation.set(-motion.extension,motion.twist,motion.deviation,'XZY')
    assert.ok(start.multiply(expected.quaternion).angleTo(hand.root.quaternion)<1e-6,'基本姿勢から局所軸で回転する')
  }
}

for (const [stroke,style] of [['forehand','loose'],['backhand','loose'],['return','back']]) {
  for (const hands of ['one','two']) {
    const swing = demo(stroke,style,hands)
    const hit = swing[Math.round(swing[0].action.hit*100)]
    const top = new T.Vector3(1,0,0).applyQuaternion(hit.rotation)
    assert.ok(top.y>.9,stroke+' '+hands+' 打点で柄の上面が上を向く')
  }
}
for (const p of frames.slice(65,73)) {
  assert.ok(p.racket.x-p.shoes[1].ankle.x>20,'サーブの引きでラケットがすねの外を通る')
}

function checkToss(style) {
  const hand = ctx.createFreeHand(T,0xe79c68)
  const x = name => hand.root.getObjectByName(name).position.x
  assert.ok(x('thumb')<x('index') && x('index')<x('little'),'左手は人差し指の外側に親指がある')
  for (const p of demo('serve',style,'two','square',true).slice(0,91)) {
    hand.pose(p.free,p.freeElbow,p.action.curl,p.point,p.toss)
    hand.root.updateMatrixWorld()
    const gap = Math.min(...vertices(hand.root).map(v=>v.distanceTo(p.ball)))-4.6
    assert.ok(gap>-.1,style+' トスで指が球に埋まらない '+gap)
    if (p.toss===1) assert.ok(gap<.15 && hand.root.position.y<p.ball.y,'球を下から支える')
  }
}
checkToss('loose')
checkToss('tense')

for (const stroke of ['serve','smash']) {
  const swing = demo(stroke,'loose','two','square',true)
  for (let j=96;j<=130;j++) {
    const change = swing[j-1].racket.clone().add(swing[j+1].racket).addScaledVector(swing[j].racket,-2)
    assert.ok(change.length()<8,stroke+' 頭上での切り返しでラケットが跳ねない')
  }
  const recovery = swing.slice(150)
  for (const [i,foot] of ['left','right'].entries()) {
    let planted = 0
    for (const [j,p] of recovery.entries()) {
      const shoe = p.shoes[i]
      if (p.weight===foot) assert.ok(shoe.sole<.01,stroke+' 支持足が浮かない')
      if (!j) continue
      const prev = recovery[j-1].shoes[i]
      if (shoe.sole<.05 && prev.sole<.05) planted += shoe.ankle.distanceTo(prev.ankle)
    }
    assert.ok(planted<.5,stroke+' 着地後に足が滑らない '+foot)
  }
}

for (const [stroke,style] of [['backhand','loose'],['backhand','tense'],['return','back'],['smash','tense']]) {
  const hand = ctx.createFreeHand(T,0xe79c68)
  const swing = demo(stroke,style,'one')
  const handle = new T.Group()
  assert.ok(measure(swing).ok,stroke+' '+style+' 支えた手を離すときも肘が跳ねない')
  for (const [i,p] of swing.entries()) {
    handle.position.copy(p.wrist)
    handle.quaternion.copy(p.rotation)
    hand.pose(p.free,p.freeElbow,p.action.curl,p.point,p.toss,stroke==='smash'?null:handle,p.action.reach)
    hand.root.updateMatrixWorld()
    const inverse = p.rotation.clone().invert()
    const crosses = vertices(hand.root).some(v=>{
      v.sub(p.racket).applyQuaternion(inverse)
      return Math.abs(v.z)<1.1 && Math.hypot(v.x,.8*(v.y-1.4))<14.3
    })
    assert.ok(!crosses,stroke+' '+style+' '+i+' 反対の手がラケット面を横切らない')
  }
}

function checkTorso(parent,n,scale) {
  const shape = name=>parent.getObjectByName(name).geometry.attributes
  const jersey = shape('jersey')
  for (const [lower,upper] of [[shape('shorts'),jersey],[jersey,shape('collar')]]) {
    const a = lower.position, b = upper.position
    for (let i=0;i<n;i++) {
      const seam = new T.Vector3().fromBufferAttribute(a,a.count-n+i)
      assert.ok(seam.distanceTo(new T.Vector3().fromBufferAttribute(b,i))<.0001,'腰と襟の境界が開かない')
    }
  }
  const at = (j,k)=>new T.Vector3().fromBufferAttribute(jersey.position,j*n+k)
  const diameter = k=>at(6,k).sub(at(6,k+n/2))
  const depth = diameter(0)
  const lateral = diameter(Math.floor(n/4))
  lateral.addScaledVector(depth,-lateral.dot(depth)/depth.lengthSq())
  assert.ok(Math.abs(depth.length()/scale-25.2)<.001,'前傾しても胸の厚みを保つ')
  assert.ok(Math.abs(lateral.length()/scale-38.4*Math.sin(Math.floor(n/4)*2*Math.PI/n))<.001,'横に傾けても胸幅を保つ')
  for (let j=1;j<=6;j++) {
    const center = at(j,0).lerp(at(j,n/2),.5)
    for(let k=0;k<n;k++) {
      const normal = new T.Vector3().fromBufferAttribute(jersey.normal,j*n+k)
      assert.ok(normal.dot(at(j,k).sub(center))>0,'胴をひねっても服が裏返らない')
    }
  }
}

for (const [stroke,hands,sign] of [['forehand','two',1],['backhand','two',-1],['backhand','one',-1]]) {
  const swing = demo(stroke,'loose',hands)
  for (let i=60;i<100;i++) {
    assert.ok((swing[i+1].action.hips-swing[i].action.hips)*sign>=-1e-6,'打点から振り抜きまで骨盤が逆戻りしない')
  }
  assert.ok(Math.abs(swing[60].turn-swing[60].action.hips)>.1,'打点で胸と腰の向きが異なる')
}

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
      assert.ok(Math.abs(point.y-(left?10.5:-5))<1e-6,'上の手の手首は下の親指にかぶらない位置にある')
      assert.ok(Math.hypot(point.x,point.z)>6.5,'手首の付け根と指の間に前腕の太さを確保する')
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
    checkTorso(parent,compact?10:20,scale)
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

// 関節の案内点と実際のリストバンドの位置は異なる。描画直前のモデルで検査する。
let scene
ctx.Core = Core
ctx.window = {devicePixelRatio:1}
ctx.THREE = {...T,WebGLRenderer:class {
  render(model) { scene = model }
  dispose() {}
  forceContextLoss() {}
}}
vm.runInContext(readFileSync('strokes/demo3d.js','utf8'),ctx)

function checkTwoHands(arms,frame,label) {
  const [upper,lower] = arms
  const a = new T.Vector3(), b = new T.Vector3()
  for (const arm of arms) {
    const {socket,elbow,wrist,gripping} = arm
    const length = v=>elbow.distanceTo(v)
    assert.ok(Math.abs(length(socket)-28)<.001 && Math.abs(length(wrist)-28)<.001,label+' 上腕と前腕が伸縮しない')
    const forearm = elbow.clone().sub(wrist).normalize()
    const angle = socket.clone().sub(elbow).angleTo(forearm.clone().negate())*180/Math.PI
    assert.ok(angle>65 && angle<150,label+' 肘の内角 '+angle)
    if (frame===60) assert.ok(angle>105,label+' 打点で肘を開く')
    const axis = wrist.clone().sub(a.set(3.55,.06,0).applyMatrix4(gripping.matrixWorld)).normalize()
    const normal = b.set(1,0,0).transformDirection(gripping.matrixWorld)
    normal.addScaledVector(axis,-axis.dot(normal)).normalize()
    const bend = Math.atan2(forearm.dot(normal),forearm.dot(axis))*180/Math.PI
    const deviation = Math.asin(forearm.dot(axis.cross(normal)))*180/Math.PI
    assert.ok(Math.abs(bend)<66 && Math.abs(deviation)<41,label+' 手首の曲げと横倒し '+[bend,deviation])
  }
  if (frame===0 || frame===200) {
    assert.ok(Math.abs(upper.elbow.y-lower.elbow.y)<7,label+' 構えで両肘がそろう')
    for (const arm of arms) assert.ok(arm.elbow.y<arm.socket.y-14,label+' 肘を下げて構える')
  }
  // 一方の腕の途中がもう一方の手首をかすめる場合は、肘同士の距離だけでは見逃す。
  const axis = lower.wrist.clone().sub(lower.elbow)
  for (let j=0;j<=12;j++) {
    a.lerpVectors(upper.elbow,upper.wrist,j/12).sub(lower.elbow)
    b.copy(axis).multiplyScalar(Math.min(1,Math.max(0,a.dot(axis)/axis.lengthSq())))
    assert.ok(a.distanceTo(b)>7,label+' 両前腕が交差しない')
  }
}

// 肘と手首が外でも、その間の前腕がシャツを突き抜けることがある。
function checkForearm(torso,elbow,wrist,label) {
  for (const j of [0,2,4,6,8,9]) {
    const center = torso(j,0).lerp(torso(j,10),.5)
    const side = torso(j,5).sub(center), depth = torso(j,0).sub(center)
    const up = side.clone().cross(depth).normalize()
    const local = v=>new T.Vector3(v.dot(side)/side.lengthSq(),v.dot(up)/7,v.dot(depth)/depth.lengthSq())
    const start = local(elbow.clone().sub(center)), span = local(wrist.clone().sub(elbow))
    const t = Math.max(0,Math.min(1,-start.dot(span)/span.lengthSq()))
    assert.ok(start.addScaledVector(span,t).length()>1.1,label+' 前腕が胴体に入らない')
  }
}

function checkClearance(stroke,style,backhand,hand,foreGrip='eastern') {
  const size = {clientWidth:680,width:680,clientHeight:460,height:460}
  const demo3d = ctx.createStrokeDemo(size,{stroke,backhand,hand,foreGrip,stance:'square'})
  demo3d.draw(0,style,36,18)
  const main = scene.getObjectByName('main')
  const model = main.parent.parent
  const freeHand = model.getObjectByName('freeHand')
  const palm = freeHand.getObjectByName('palm')
  const rails = model.getObjectByName('strings').parent.children.filter(c=>c.name==='throat')
  const bands = model.children.filter(c=>c.name==='wristband')
  const sleeves = model.children.filter(c=>c.name==='sleeve')
  const ball = model.getObjectByName('ball')
  const swing = demo(stroke,style,backhand,'square',true)
  const jersey = model.getObjectByName('jersey').geometry.attributes.position
  const torso = (j,k)=>new T.Vector3().fromBufferAttribute(jersey,j*20+k).applyMatrix4(model.matrixWorld)
  const previous = []
  const fingers = [main,model.getObjectByName('support')].filter(h=>h.visible)
    .flatMap(h=>h.children.filter(c=>['thumb','index','middle','ring','little'].includes(c.name)))
  assert.equal(rails.length,2)
  assert.equal(bands.length,2)
  assert.equal(fingers.length,freeHand.visible?5:10)
  const point = new T.Vector3()
  const relative = model.matrixWorld.clone()
  for (let frame=-50;frame<=200;frame++) {
    demo3d.draw(frame/100,style,36,18)
    model.updateMatrixWorld()
    const label = [stroke,style,backhand,hand,foreGrip,frame].join('/')
    const pose = swing[frame+50]
    if (frame===Math.round(pose.action.hit*100)) {
      assert.ok(ball.visible && ball.position.distanceTo(rails[0].parent.position)<1e-5,label+' 表示した球が面の中央に当たる')
    }
    if ((backhand==='one' || !freeHand.visible) && frame>=1 && frame<100) {
      const acceleration = swing[frame+49].racket.clone().add(swing[frame+51].racket).addScaledVector(pose.racket,-2)
      assert.ok(acceleration.length()<2,label+' 切り返しでラケットの速度が急変しない')
    }
    const arms = []
    for (const [i,gripping] of [model.getObjectByName('support'),main].entries()) {
      const elbow = new T.Vector3().applyMatrix4(bands[i].matrixWorld)
      const wrist = new T.Vector3(0,1,0).applyMatrix4(bands[i].matrixWorld)
      const socket = new T.Vector3().applyMatrix4(sleeves[i].matrixWorld)
      checkForearm(torso,elbow,wrist,label)
      const flex = socket.clone().sub(elbow).angleTo(wrist.clone().sub(elbow))*180/Math.PI
      assert.ok(flex>44,label+' 肘を折り畳みすぎない '+flex)
      assert.ok(Math.abs(elbow.distanceTo(wrist)-28)<.5,label+' 前腕の長さを保つ')
      if (previous[i]) assert.ok(previous[i].distanceTo(elbow)<10,label+' 肘が跳ねない')
      previous[i] = elbow
      if (!gripping.visible) continue
      arms.push({socket,elbow,wrist,gripping})
      const knuckle = new T.Vector3(3.55,.06,0).applyMatrix4(gripping.matrixWorld)
      const angle = knuckle.sub(wrist).angleTo(wrist.clone().sub(elbow))*180/Math.PI
      assert.ok(angle<80,label+' 前腕から中指の付け根までの折れ角 '+angle)
      if (backhand==='one') {
        assert.ok(angle<62,label+' 片手で握る手首が折れすぎない')
        if (frame===60) assert.ok(flex>(style==='tense'?105:140),label+' 片手バックの打点までに肘を伸ばす')
      } else if (freeHand.visible && frame===Math.round(pose.action.hit*100)) {
        assert.ok(flex>100,label+' 打点で肘を引き込まない')
      }
      for (const j of [2,4,6,8]) {
        const center = torso(j,0).lerp(torso(j,10),.5)
        const side = torso(j,5).sub(center)
        const depth = torso(j,0).sub(center)
        const delta = elbow.clone().sub(center)
        const x = delta.dot(side)/side.lengthSq(), z = delta.dot(depth)/depth.lengthSq()
        const height = delta.dot(side.cross(depth).normalize())
        assert.ok(x*x+z*z+(height/10)**2>1,label+' 肘が胴体に入らない')
      }
      if (frame===60 || frame===40) {
        demo3d.draw(frame/100,style,36,18,true)
        scene.updateMatrixWorld()
        const close = scene.children.find(c=>c!==model && c.getObjectByName(gripping.name))
        const hand = close.getObjectByName(gripping.name)
        const arm = hand.getObjectByName('forearm')
        const local = new T.Vector3(0,1,0).applyQuaternion(arm.quaternion)
        const actual = elbow.clone().sub(wrist).transformDirection(gripping.matrixWorld.clone().invert())
        assert.ok(actual.distanceTo(local)<1e-5,label+' 拡大図の前腕の向きが全身と一致する')
      }
    }
    if (!freeHand.visible) checkTwoHands(arms,frame,label)
    for (const band of bands) {
      const inverse = band.matrixWorld.clone().invert()
      for (const finger of fingers) {
        const attr = finger.geometry.attributes.position
        relative.multiplyMatrices(inverse,finger.matrixWorld)
        for (let j=0;j<attr.count;j++) {
          const {x,y,z} = point.fromBufferAttribute(attr,j).applyMatrix4(relative)
          if (y<.08 || y>1) continue
          // バンド外でも前腕の中心近くまで指が入り込むケースがある。
          const radius = y>=.74 && y<=.89 ? 3.48-.3*(y-.74)/.15-.15
            : y>.89 ? 2.3 : y>.4 ? 3.3 : 3.6
          if (x*x+z*z < radius**2) assert.fail(label+' '+finger.name+' がバンドまたは前腕を貫通')
        }
      }
    }
    if (!freeHand.visible) continue
    const inverse = palm.matrixWorld.clone().invert()
    let nearest = Infinity
    for (const rail of rails) {
      relative.multiplyMatrices(inverse,rail.matrixWorld)
      const attr = rail.geometry.attributes.position
      for (let j=0;j<attr.count;j++) {
        point.fromBufferAttribute(attr,j).applyMatrix4(relative)
        nearest = Math.min(nearest,point.lengthSq())
      }
    }
    assert.ok(nearest>.95**2,label+' 二股が掌を貫通しない')
    if (stroke==='backhand' && frame>=0 && frame<=40)
      assert.ok(nearest<1.08**2,label+' 準備でフレームを支える')
  }
  demo3d.dispose()
}
for (const {stroke,style} of variants) {
  checkClearance(stroke,style,'two','right')
  if (stroke==='volley') checkClearance(stroke,style,'two','left')
  if (Core.gripFor({stroke,foreGrip:'semi'},style).grip==='semi')
    checkClearance(stroke,style,'two','left','semi')
  if (stroke==='backhand'||style==='back'&&stroke==='return') {
    checkClearance(stroke,style,'one','right')
    checkClearance(stroke,style,'one','left')
    checkClearance(stroke,style,'two','left')
  }
}
console.log('左右の握り、トス、関節とメッシュ、7種目の各251コマで指とリストバンド・掌とフレームの干渉を確認')
