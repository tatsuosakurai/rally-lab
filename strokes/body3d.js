/* global THREE, createPlayerScene, createFreeHand */
'use strict'

// t は合図の番号（0〜3）と、その合図の進み具合。正面は -Z、選手の右は +X。
function bodyPose(id, t, direction) {
  const V = (x,y,z) => new THREE.Vector3(x,y,z)
  const up = V(0,1,0)
  function ease(a,b) {
    const u = Math.max(0,Math.min(1,(t-a)/(b-a)))
    return u*u*(3-2*u)
  }
  const back = ease(3,3.9)
  const d = direction === '右' ? 1 : -1
  const feet = [-1,1].map(s => ({ankle:V(s*23,8,0),yaw:-s*.12,pitch:0}))
  const lead = feet[d > 0 ? 1 : 0], trail = feet[d > 0 ? 0 : 1]
  const hip = V(0,87,4)
  let turn = 0, hips = 0, reach = 0, relax = 0, send = 0
  // 一歩ごとに接地させる。横移動の帰りは逆の足から出る。
  function step(foot,axis,length,a,b) {
    const u = ease(a,b)
    foot.ankle[axis] += length*u
    foot.ankle.y += 7*Math.sin(Math.PI*u)
  }
  if (id === 'brake') {
    for (const [i, distance] of [30,16].entries()) {
      const a = 1+i*.49, b = 3+i*.47
      step(lead,'x',d*distance,a,a+.24)
      step(trail,'x',d*distance,a+.24,a+.48)
      step(trail,'x',-d*23,b,b+.23)
      step(lead,'x',-d*23,b+.23,b+.46)
      hip.x += d*(distance*ease(a,a+.48)-23*ease(b,b+.46))
    }
    hip.y -= 6*(ease(1.6,2.2)-back)
  } else if (id === 'shift') {
    const sway = ease(1,1.94)-back
    hip.x += d*17*sway
    hip.y -= 4*sway
  } else if (id === 'start') {
    const go = ease(2.12,2.85)-ease(3,3.72)
    step(lead,'x',d*31,2,2.61)
    step(lead,'x',-d*31,3.23,3.9)
    hip.x += d*24*go
    hip.y -= 4*(ease(1,1.6)-back)+3*go
  } else if (id === 'carry' || id === 'land') {
    const landing = id === 'land'
    const heel = landing ? ease(1,1.65)-ease(2,2.26) : 0
    for (const foot of feet) {
      foot.pitch = -.32*heel
      const c = Math.cos(foot.pitch), s = Math.sin(foot.pitch)
      foot.ankle.y = 5*(c-s)+Math.hypot(3*c,15*s)
      foot.ankle.z += 15*(c-1)+6*s
    }
    hip.y += 4*heel
    const a = landing ? 2.28 : 1
    step(lead,'z',-34,a,a+.52)
    step(lead,'z',34,3.22,3.91)
    const advance = ease(a,a+.55)-ease(3,3.7)
    hip.x -= d*6*(ease(a,a+.2)-ease(a+.3,a+.62))
    hip.z -= 10*advance + 14*(ease(landing ? 2.47 : 2,2.93)-ease(3,3.58))
    hip.y -= 3*advance
  } else if (id === 'chain') {
    const wind = ease(0,.74)
    step(lead,'z',16,.05,.52)
    step(lead,'z',-16,1.05,1.56)
    hip.x += d*10*(wind-ease(1.18,1.8))
    hips = -d*.46*(wind-ease(1.15,1.72))
    turn = -d*.88*(wind-ease(1.39,2.08))
    reach = ease(2.08,2.89)-back
  } else if (id === 'loose') {
    relax = ease(1,1.86)-ease(3.65,4)
    reach = .64*(ease(2,2.87)-back)
  } else if (id === 'target') {
    send = ease(2,2.72)-back
    turn = -d*.38*(ease(1,1.77)-ease(2,2.65))
  }
  const chest = V(0,48,-9).applyAxisAngle(up,turn).add(hip)
  const neck = V(0,17,-3).applyAxisAngle(up,turn).add(chest)
  const arms = [-1,1].map(s => {
    const active = s === d ? send : 0
    const shrug = id === 'loose' ? 4*(ease(0,.72)-ease(1,1.86)) : 0
    const shoulder = V(s*19,shrug,0).applyAxisAngle(up,turn).add(chest)
    const wrist = V(s*(14+3*active),-8+shrug-7*relax+9*reach+20*active,-34-19*reach-18*active)
      .applyAxisAngle(up,turn).add(chest)
    return {shoulder,wrist,fixedShoulder:true}
  })
  return {hip,chest,neck,turn,hips,tilt:0,feet,arms,curl:id === 'loose' ? .7-.58*relax : .2}
}

function createBodyDemo(canvas,id) {
  const T = THREE
  const up = new T.Vector3(0,1,0)
  const {model,scene,camera,renderer,mesh,box,sphere,skin,shade,head,limbs,updateBody,joint,placeLeg,resize,dispose} = createPlayerScene(canvas)
  const hands = limbs.map(({s}) => {
    const hand = createFreeHand(T,skin)
    const side = new T.Group()
    side.scale.x = -s
    side.add(hand.root)
    model.add(side)
    return hand
  })
  const target = new T.Vector3(0,83,id === 'target' ? -60 : -12)
  let ball
  if (id === 'target') {
    const lime = new T.MeshBasicMaterial({color:0xdcff42})
    for (const s of [-1,1]) {
      mesh(model,box,lime,[46,2,2],[0,146+s*16,-147])
      mesh(model,box,lime,[2,34,2],[s*23,146,-147])
    }
    ball = mesh(model,sphere,lime,[4,4,4])
  }
  function draw(t,direction,yaw) {
    const p = bodyPose(id,t,direction)
    shade.position.set(p.hip.x,.2,p.hip.z)
    head.position.copy(p.neck)
    head.rotation.y = p.turn*.46
    const joints = limbs.map((parts,i) => {
      const arm = p.arms[i]
      const guide = new T.Vector3(parts.s*.55,-1,.3).applyAxisAngle(up,p.turn)
      const elbow = joint(arm.shoulder,arm.wrist,28,guide)
      const leg = placeLeg(parts,p.feet[i],p.hip,p.hips,true)
      parts.ring.visible = false
      return {...leg,...arm,elbow}
    })
    updateBody({...p,limbs:joints})
    hands.forEach((hand,i) => {
      const {wrist,elbow} = joints[i]
      const scale = hand.root.parent.scale
      const local = wrist.clone().multiply(scale)
      const base = hand.pose(local,elbow.clone().multiply(scale),p.curl)
      hand.root.position.add(local.sub(base))
    })
    if (ball) {
      const u = Math.min(1,Math.max(0,(t-2.62)/.38))
      ball.visible = t >= 2.62 && t < 3
      const hand = hands[direction === '右' ? 1 : 0].root
      ball.position.copy(hand.position).multiply(hand.parent.scale)
      ball.position.z -= 12
      ball.position.lerp(new T.Vector3(0,146,-147),u)
      ball.position.y += 8*Math.sin(Math.PI*u)
    }
    resize()
    const angle = yaw*Math.PI/180
    camera.position.set(520*Math.sin(angle),88,-520*Math.cos(angle)).add(target)
    camera.lookAt(target)
    camera.zoom = Math.min(1.08,camera.aspect*(ball ? .86 : 1.18))
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  return {draw,dispose}
}
