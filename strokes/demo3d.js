/* global createVolleySkeleton, volleyVideoFrames, oneHandedPose, twoHandedPose, backhandTurn, gripOffset, Core, THREE, turnWrist, guideFreeElbow, createRacketFrame, createRacketGrip, createFreeHand, createAthleteBody, createPlayerHead, createPlayerShoe */
'use strict'

function strokeFrames(settings, style, recovery = false) {
  const T = THREE
  const { stroke, backhand } = settings
  const { grip,two } = Core.gripFor(settings,style)
  const backVolley = stroke === 'volley' && Core.backSide(stroke,style)
  const vertical = ['serve', 'smash', 'lob'].includes(stroke)
  const overhead = stroke === 'serve' || stroke === 'smash'
  const V = (x, y, z) => new T.Vector3(x, y, z)
  const up = V(0, 1, 0)
  const rad = Math.PI / 180
  const clamp = v => Math.max(0, Math.min(1, v))
  function progress(u, start, end) {
    const t = clamp((u - start) / (end - start))
    return t*t*(3 - 2*t)
  }

  // 固定した正面を軸に投影すると、ラケットが正面を向いた瞬間に面が反転する。
  // 握りの座標系で長軸（Y）と面（Z）を一緒に動かす。
  const gripFrame = new T.Group()
  function gripRotation(yaw, pitch, roll) {
    gripFrame.rotation.set(pitch, yaw, 0, 'YXZ')
    gripFrame.rotateY(roll)
    return gripFrame.quaternion.clone()
  }

  function groundstroke(u, style) {
    const side = style === 'back' ? 'back' : 'fore'
    switch (stroke) {
      case 'backhand': return [Core.backhandPose(u, style, backhand), Core.backhandFeet(u, backhand, style)]
      case 'volley': return [Core.volleyDemoPose(u, style), Core.volleyDemoFeet(u, style)]
      case 'return': return [style === 'tense' ? Core.poseAt(u) : Core.returnPose(u, 'short', side, backhand), Core.returnFeet(u, side, backhand)]
      default: return [Core.poseAt(u, style), Core.forehandFeet(u, settings.stance)]
    }
  }

  const trunk = two || grip==='back' ? backhandTurn(t=>groundstroke(t,style)[0]) : null

  // 真上の図には高さがないため、足が着く位置を基準に体重移動と振り上げを補う。
  function fromAbove(u, style) {
    const [pose, feet] = groundstroke(u, style)
    const j = Core.joints(pose)
    const turn = trunk ? trunk(u) : -pose.trunk * rad
    const action = Core.bodyAction(u, stroke, style, turn, backhand)
    const load = action.loading
    const active = 1 - progress(u, 1, 2)
    const follow = progress(u, .56, 1) * active
    const step = pose.step || 0
    const advance = stroke === 'volley' ? 0 : (376 - feet.left[1] - feet.right[1]) * .22 * progress(u, .6, 1)
    const lean = (j.support || backVolley ? -1 : 1) * load
    const hip = V((feet.left[0] + feet.right[0] - 300) * .22 + 6 * lean, 85 - 11 * load, -step * .75 - advance)
    const chest = V(hip.x + 3 * lean, hip.y + 48, -8 - step - advance - 5 * load)
    const shoes = ['left','right'].map(key => {
      const [x, y, angle] = feet[key]
      const hop = feet.lift?.[key] || 0
      return { ankle: V((x - 150) * .72, 8 + hop, (y - 188) * .76), yaw: -angle * rad, pitch: -hop * .03 }
    })
    if (trunk) {
      const poseArms = two ? twoHandedPose : oneHandedPose
      const arms = poseArms(T,u,chest,turn,action.tilt,stroke==='return',style==='tense',gripRotation)
      return {action,hip,chest,turn,shoes,weight:feet.weight,...arms}
    }
    const local = ([x, y], h) => V((x - 150) * .81 + chest.x, h, (y - 185) * .81 + chest.z)
    const shoulder = local(j.shoulder, chest.y + 27 * Math.sin(action.tilt))
    const other = local(j.other, chest.y - 27 * Math.sin(action.tilt))
    const volley = stroke === 'volley'
    const rise = volley ? 0 : follow * (stroke === 'return' ? 12 : 38)
    const wrist = local(j.hand, chest.y - 19 + rise)
    const drive = volley ? Core.VOLLEY_DEMO[style].end === 'swingEnd' : stroke === 'return' ? style === 'tense' : style === 'loose'
    const release = drive ? progress(u, .6, 1) * active : 0
    const atRest = 1-progress(u,.02,.34)+progress(u,1.1,1.8)
    const heading = pose.racket + (stroke==='forehand' && style==='tense' ? -48 : 0)*atRest
    const lift = volley ? .48 : .35 - .52 * load + .36 * follow
    const neutral = 1-progress(u,.02,.32)+progress(u,1.15,1.8)
    // バックは同じ握りで反対の面を使うので、構えから開く方向を逆にする。
    const open = backVolley ? 16*neutral-8 : 8
    const roll = -90 + (grip==='semi' ? 0 : 35)*neutral - 28*release + (volley ? open : 0)
    const rotation = gripRotation(-heading * rad, Math.atan(lift) - Math.PI/2, roll * rad)
    wrist.add(turnWrist(T,rotation,grip,action.wrist))
    const axis = up.clone().applyQuaternion(rotation)
    const balance = other.clone().add(V(...action.arm))
    const hold = 21
    const ready = chest.clone().add(V(5,-17,-27))
    wrist.lerp(ready, 1 - action.reach)
    const reach = wrist.clone().addScaledVector(axis,hold).sub(other)
    const supported = other.clone().add(reach.clampLength(0,54))
    wrist.lerp(supported.clone().addScaledVector(axis,-hold), 1 - action.reach)
    const free = supported.lerp(balance, action.reach)
    const racket = wrist.clone().addScaledVector(axis, 48)
    return { action, hip, chest, turn, shoulder, other, wrist, racket, rotation, free, shoes, weight: feet.weight }
  }

  function fromLob(u, style) {
    const p = Core.lobBody(u,style)
    const {turn,weight,action} = p
    const ready = 1-progress(u,.16,.52)+progress(u,1.06,1.63)
    const pose = {turn,weight,action,rotation:gripRotation(p.yaw,p.pitch,p.roll+(grip==='continental' ? 65*rad*ready : 0))}
    for (const key of ['hip','chest','shoulder','other','wrist','free','racket']) pose[key] = V(...p[key])
    pose.wrist.add(turnWrist(T,pose.rotation,grip,action.wrist))
    pose.racket.copy(up).applyQuaternion(pose.rotation).multiplyScalar(48).add(pose.wrist)
    pose.shoes = p.feet.map(({x,y,z,yaw}) => ({ankle:V(x,y,z),yaw}))
    return pose
  }

  // 横図の右をネット方向（-Z）に置く。shift は上体と球の座標に含まれている。
  function fromSide(u, style) {
    const motion = stroke === 'smash' ? (style === 'loose' ? 'smash' : 'smash-late') : style
    const p = Core.servePose(u, motion)
    const throwing = overhead && style === 'loose'
    const reset = progress(u, 1, 2)
    const finish = throwing ? progress(u, .76, 1) * (1 - reset) : 0
    const turn = -(stroke === 'serve' ? 1.18 : 1.15 * progress(u, 0, .35)) * (1 - progress(u, .5, .83)) + .4 * finish - (stroke === 'serve' ? 1.18 * reset : 0)
    const action = Core.bodyAction(u, stroke, style, turn)
    const bend = action.loading * (overhead ? 13 : 17)
    const shift = -p.shift * .88
    const steps = Core.sideSteps(u, motion)
    const advance = steps.front + Math.max(0, steps.rear) * .22
    const hip = V(0, 86 - bend + steps.landing, (147 - p.hip[0]) * .88 - advance)
    const chest = V(0, hip.y + 49, (147 - p.shoulder[0]) * .88 - advance)
    const shoulder = V(23 * Math.cos(action.tilt), 23 * Math.sin(action.tilt), 0).applyAxisAngle(up, turn).add(chest)
    const other = chest.clone().multiplyScalar(2).sub(shoulder)
    const across = .95 * finish
    const offset = ([x, y], depth) => V(depth, (p.shoulder[1] - y) * .86, (p.shoulder[0] - x) * .86)
    // 横図の奥行きを固定すると、引いたラケットがすねを通り抜ける。
    const outward = stroke === 'serve' && throwing ? .3 * progress(u,.02,.15) * (1-progress(u,.23,.41)) : 0
    const lift = gripFrame.quaternion.clone().setFromAxisAngle(V(0,0,1),outward)
    const arm = point => offset(point, 8).applyQuaternion(lift).applyAxisAngle(up, across).add(shoulder)
    const elbow = arm(p.elbow)
    const wrist = arm(p.hand)
    const free = V(...action.arm).add(other)
    if (stroke === 'smash' && !throwing) {
      free.x -= 16 * progress(u,.18,.35) * (1-progress(u,.5,.66))
      free.sub(other).clampLength(0,56).add(other)
    }
    const racket = arm(p.head)
    const windup = progress(u,.12,.38) * (1-progress(u,.48,.75))
    const roll = throwing ? -65 * (1 - progress(u, .59, .76)) - 72 * windup + 38 * progress(u, .76, 1) - 103 * reset : 0
    const rotation = gripRotation(across, -p.racket * rad, roll * rad).premultiply(lift)
    const span = wrist.distanceTo(racket)
    wrist.add(turnWrist(T,rotation,grip,action.wrist))
    racket.copy(up).applyQuaternion(rotation).multiplyScalar(span).add(wrist)
    let ball = p.ball && offset(p.ball, 8).add(shoulder)
    if (ball) {
      ball.z += advance
      ball.y -= steps.landing
    }
    if (ball && stroke === 'serve' && u <= .5) {
      ball = free.clone().lerp(ball, progress(u, .36, .5))
    }
    const shoes = [
      { ankle: V(-16, 8 + steps.landing, shift - 29 - steps.front), yaw: -.42 + .3 * finish },
      { ankle: V(16, 8 + steps.lift + steps.landing, shift + 29 - steps.rear), yaw: -1.15 + .95 * finish, pitch: -steps.lift * .03 }
    ]
    const weight = steps.landing > .5 ? 'air' : steps.lift > 1 ? 'left' : { front: 'left', back: 'right', both: 'both' }[p.weight]
    return { action, hip, chest, turn, shoulder, other, wrist, elbow, racket, rotation, free, shoes, weight, ball }
  }

  function completePose(p, contact, u) {
    const { hit, heel, loading } = p.action
    p.point = stroke === 'smash' ? progress(u,.14,.37) * (1-progress(u,.56,.69)) : 0
    p.toss = stroke === 'serve' ? 1-progress(u,.36,.53) : 0
    const dt = u - hit
    if (stroke === 'lob') {
      const flight = Core.lobBall(u,style,contact.racket.toArray())
      p.ball = flight && V(...flight)
    }
    // 上からの図には球がない。実際に描く面の中心を通る軌道を視線の目標にする。
    if (!vertical && u <= hit + .38) {
      const center = contact.racket
      const incoming = dt < 0
      const flight = Math.abs(dt)
      const bounce = hit - (stroke === 'return' ? .18 : .28)
      const y = !incoming ? center.y + 85 * dt - 125 * dt * dt
        : stroke === 'volley' ? center.y + 25 * flight
        : u < bounce ? 4.6 + 108 * Math.sin(Math.min(Math.PI/2, (bounce-u)*3))
        : 4.6 + (center.y-4.6) * Math.sin((u-bounce) / (hit-bounce) * Math.PI/2)
      p.ball = V(center.x * (1 - .5 * flight), y, center.z - flight * 640)
    }
    const shoulder = p.other
    const axis = p.free.clone().sub(shoulder).normalize()
    const back = Core.backSide(stroke,style)
    const pole = backVolley ? V(-.35,-1,.55)
      : back ? (backhand==='one' ? V(-.6,-1,0).applyAxisAngle(up,p.turn) : V(.4,-1,.05))
      : V(-1.15, -.85, .28).applyAxisAngle(up, p.turn * .4)
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    p.freeElbow = shoulder.clone().lerp(p.free,.5).addScaledVector(pole,
      Math.sqrt(Math.max(0, 28**2 - shoulder.distanceToSquared(p.free)/4)))
    // 腕が伸び切ると肘の座標から曲げる向きを復元できない。
    if ((back && !backVolley) || stroke==='lob') p.supportPole = pole

    const eyes = p.chest.clone().add(V(0,21,-2))
    const focus = contact.racket.clone().sub(contact.chest).sub(V(0,21,-2)).normalize()
    const track = p.ball ? p.ball.clone().sub(eyes).normalize() : V(0,0,-1)
    const release = stroke === 'lob' ? progress(dt,.05,.24) : progress(dt,.07,.32)
    const lock = progress(u,hit-.17,hit-.025) * (1 - release)
    const gaze = track.lerp(focus,lock).normalize()
    const reset = stroke === 'lob' ? progress(dt,.32,.58) : progress(dt,.13,.37)
    const attend = progress(u,-.5,.08) * (1 - reset)
    const yaw = Math.atan2(-gaze.x, Math.max(overhead ? .28 : .08,-gaze.z)) * attend
    const pitch = Math.asin(Math.max(-1,Math.min(1,gaze.y))) * attend
    p.look = { yaw: yaw * .78, pitch: pitch * .72, eyesX: yaw * .22, eyesY: pitch * .28 }
    const landing = progress(u,-.49,-.36) * (1 - progress(u,-.3,-.23))
    p.shoes.forEach((shoe,i) => {
      const rear = i === (back ? 0 : 1)
      const drive = rear && !(stroke === 'lob' && style === 'back') ? heel : 0
      const lift = .16 * landing + .32 * drive
      shoe.pitch = (shoe.pitch || 0) - lift
      const roll = Math.sin(shoe.pitch)
      const flat = Math.cos(shoe.pitch)
      // 押し出すときは母指球を支点にし、靴底を床の下へ回さない。
      const clearance = 5 * (flat - roll) + Math.hypot(3*flat,15*roll)
      shoe.ankle.y = Math.max(clearance,shoe.ankle.y + lift*5)
      shoe.sole = shoe.ankle.y - clearance
      shoe.yaw += (i ? -1 : 1) * .12 * (loading + landing) + (back ? -1 : 1) * drive * .23
      const dz = 15 * (flat - 1) + 6 * roll
      shoe.ankle.add(V(0,0,dz).applyAxisAngle(up,shoe.yaw))
    })
  }

  // 2Dの手の経路は握りの中心。肘が体に引き込まれないよう、手根から肩までの距離を確保する。
  function extendSwing(p,u) {
    if (trunk) return
    const {chest,shoulder,rotation,wrist,action,turn} = p
    const socket = shoulder.clone().sub(chest).setLength(19).add(chest)
    const arm = gripOffset(T,grip,false).applyQuaternion(rotation).add(wrist).sub(socket)
    const hit = action.hit
    const through = progress(u,hit-.26,hit)*(1-progress(u,hit,hit+.25))
    const short = stroke==='volley' || stroke==='return'
    const folded = Math.max(0,1-arm.length()/40)
    const guide = overhead ? V(25,10,-15) : V(17,-12,-22)
    const direction = arm.clone().addScaledVector(guide.applyAxisAngle(up,turn),folded)
    const target = overhead ? 33 : 36+(short ? 13 : 17)*through
    const reach = arm.length()+.5*(target-arm.length()+Math.hypot(target-arm.length(),3))
    const delta = direction.setLength(Math.min(59,reach)).sub(arm)
    const weight = overhead ? (1-progress(u,.32,.5)) : Math.sqrt(action.reach)
    delta.multiplyScalar(weight)
    const center = wrist.clone().add(delta)
    if (stroke==='lob') center.sub(shoulder).clampLength(0,55.9).add(shoulder)
    p.racket.add(center.clone().sub(wrist))
    wrist.copy(center)
  }

  const sample = stroke === 'lob' ? fromLob : overhead ? fromSide : fromAbove
  const start = recovery ? -50 : 0
  const end = Core.approach(0, stroke, style).end
  const planted = sample(Math.max(0, end), style).shoes
  const frames = Array.from({length: recovery ? 251 : 101}, (_, i) => {
    const u = (i + start) / 100
    const p = sample(Math.max(0, u), style)
    extendSwing(p,Math.max(0,u))
    if (u >= end) return p
    const step = Core.approach(u, stroke, style)
    const retreat = stroke === 'smash' || (stroke === 'lob' && style === 'back')
    const shift = (planted[0].ankle.z + planted[1].ankle.z) / 2
    const depth = retreat ? shift * (1 - step.z / step.startZ) - (p.shoes[0].ankle.z + p.shoes[1].ankle.z) / 2 : 0
    const offset = V(step.x, step.y, step.z + depth)
    for (const key of ['hip','chest','shoulder','other','elbow','wrist','racket','free']) p[key]?.add(offset)
    if (stroke === 'serve') p.ball?.add(offset)
    p.shoes = planted.map(({ankle,yaw}, j) => {
      const t = j ? step.right : step.left
      const start = V(step.startX + (j ? 1 : -1) * step.width, 8, step.startZ)
      const foot = start.lerp(ankle, t)
      const lift = Math.sin(Math.PI * t)
      foot.y += step.hop + 11 * lift
      return { ankle: foot, yaw: yaw * t, pitch: -.24 * lift }
    })
    const down = p.shoes.reduce((sink, {ankle}, j) => {
      const hip = V(j ? 10 : -10,0,0).applyAxisAngle(up,p.action.hips).add(p.hip)
      const reach = (ankle.x - hip.x)**2 + (ankle.z - hip.z)**2
      return Math.max(sink, hip.y - ankle.y - Math.sqrt(Math.max(0, 89**2 - reach)))
    }, 0)
    if (down > 0) {
      for (const key of ['hip','chest','shoulder','other','elbow','wrist','racket','free'])
        if (p[key]) p[key].y -= down
      if (stroke === 'serve') p.ball.y -= down
    }
    p.weight = step.weight
    return p
  })
  // 体の移動をそのまま足に足すと接地中に滑るので、着地点から一歩ずつ構えに戻す。
  if (recovery && overhead && style==='loose') {
    const landing = 100-start
    const serve = stroke==='serve'
    const first = serve ? .34 : .5, second = serve ? .68 : 1
    const from = frames[landing].shoes, ready = frames.at(-1).shoes
    const reset = serve ? {...ready[1],ankle:V(16,8,0),yaw:-.6} : ready[1]
    function step(a,b,t) {
      const ankle = a.ankle.clone().lerp(b.ankle,t)
      ankle.y += 8*Math.sin(Math.PI*t)
      return {ankle,yaw:a.yaw+(b.yaw-a.yaw)*t,pitch:(a.pitch || 0)*(1-t)}
    }
    for (let i=landing+1;i<frames.length-1;i++) {
      const t = (i-landing)/100
      frames[i].shoes = [
        step(from[0],ready[0],progress(t,first,second)),
        t<=second ? step(from[1],reset,progress(t,0,first)) : step(reset,ready[1],progress(t,second,1))
      ]
      frames[i].weight = t<first || t>=second ? 'left' : 'right'
    }
  }
  // 荷重表示は一瞬で切り替わる。肩まで寄せると両手打ちが届かなくなるため、腰だけを徐々に支持足へ移す。
  const balance = frames.map(p => {
    const foot = p.weight === 'left' ? p.shoes[0] : p.weight === 'right' ? p.shoes[1] : null
    if (!foot) return V(0,0,0)
    const shift = foot.ankle.clone().sub(p.hip)
    shift.y = 0
    return shift.multiplyScalar(.16).clampLength(0,5)
  })
  const radius = 10
  frames.forEach((p,i) => {
    const shift = V(0,0,0)
    for (let j=-radius;j<=radius;j++) {
      const index = Math.max(0,Math.min(i+j,frames.length-1))
      shift.addScaledVector(balance[index],radius+1-Math.abs(j))
    }
    p.hip.addScaledVector(shift,1/(radius+1)**2)
  })
  const hit = frames[Math.round(frames[0].action.hit * 100) - start]
  for (const [i, p] of frames.entries()) {
    const u = (i + start) / 100
    completePose(p, hit, u)
  }
  const looks = frames.map(p => p.look)
  frames.forEach((p,i) => {
    const nearby = looks.slice(Math.max(0,i-2), i+3)
    p.look = Object.fromEntries(Object.keys(p.look).map(key => [key, nearby.reduce((sum,k) => sum + k[key],0) / nearby.length]))
  })
  return frames
}

function createPlayerScene(canvas, mirror = 1) {
  const T = THREE
  const V = (x, y, z) => new T.Vector3(x, y, z)
  const up = V(0, 1, 0)
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const scene = new T.Scene()
  scene.background = new T.Color(0x15365e)
  scene.fog = new T.Fog(0x15365e, 770, 1120)
  const model = new T.Group()
  model.scale.x = mirror
  scene.add(model)
  const camera = new T.PerspectiveCamera(25, 1, 1, 2000)
  const light = new T.DirectionalLight(0xfff7ea, 2.25)
  light.position.set(220, 420, -280)
  scene.add(light, new T.HemisphereLight(0xffffff, 0xa7c9eb, 1.92))
  const rim = new T.DirectionalLight(0xc3e4ff, 1.25)
  rim.position.set(-90, 100, 260)
  scene.add(rim)

  const sphere = new T.SphereGeometry(1, 24, 16)
  const box = new T.BoxGeometry()
  const colors = new Map()
  function mesh(parent, shape, color, size = [1,1,1], position = [0,0,0]) {
    if (typeof color === 'number') {
      if (!colors.has(color)) colors.set(color, new T.MeshStandardMaterial({color, roughness:.8}))
      color = colors.get(color)
    }
    const part = new T.Mesh(shape, color)
    part.scale.set(...size)
    part.position.set(...position)
    parent.add(part)
    return part
  }
  const navy = 0x112544, blue = 0x19c4cc, white = 0xf4fcff, skin = 0xe79c68
  const lime = new T.MeshBasicMaterial({color:0xdcff42})
  const shadow = new T.MeshBasicMaterial({color:0x021933, transparent:true, opacity:.34, depthWrite:false})
  mesh(scene, box, 0x205699, [2400, 1, 2400], [0,-.55,0])
  for (const z of [-165, 118]) mesh(scene, box, 0x79a8cf, [1050,.1,1.5], [0,0,z])
  for (const x of [-180, 180]) mesh(scene, box, 0x79a8cf, [1.5,.1,900], [x,0,0])
  const shade = mesh(model, sphere, shadow, [48,.18,26])
  const appearance = {skin,kit:blue,navy,white}
  const updateBody = createAthleteBody(T,model,appearance)
  const {head,look} = createPlayerHead(T,model,mesh,appearance)
  const limbs = [-1,1].map(s => {
    const {shoe,load} = createPlayerShoe(T,model,mesh,appearance)
    const ring = mesh(model, new T.TorusGeometry(19,1.1,8,44), lime)
    ring.rotation.x = Math.PI/2
    return {s,shoe,load,ring,shade:mesh(model,sphere,shadow,[11,.15,19])}
  })

  // 屈曲方向を両端の軸に直交させ、肘や膝の位置を決める。
  function joint(a,b,length,bend) {
    const axis = b.clone().sub(a).normalize()
    bend.addScaledVector(axis,-axis.dot(bend)).normalize()
    // 伸び切り付近で平方根の傾きが急になるため、わずかに曲げを残す。
    const slack = length**2-a.distanceToSquared(b)/4
    const depth = Math.sqrt((slack+Math.hypot(slack,length))*.5)
    return a.clone().lerp(b,.5).addScaledVector(bend,depth)
  }
  function placeLeg(parts,foot,center,hips,loaded) {
    const {s,shoe,ring} = parts
    const {ankle,yaw,pitch} = foot
    shoe.position.copy(ankle)
    shoe.rotation.set(pitch || 0, yaw, 0, 'YXZ')
    parts.load(loaded)
    parts.shade.position.set(ankle.x,.3,ankle.z)
    ring.position.set(ankle.x,1.2,ankle.z)
    ring.visible = loaded
    const hip = V(s*10,0,0).applyAxisAngle(up,hips).add(center)
    const knee = joint(hip,ankle,45,V(s*.16,0,-1).applyAxisAngle(up,yaw*.48+hips*.25))
    return {thigh:hip,knee,ankle}
  }
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight
    const scale = Math.min(2,window.devicePixelRatio)
    if (canvas.width !== Math.floor(width*scale) || canvas.height !== Math.floor(height*scale))
      renderer.setSize(Math.floor(width*scale),Math.floor(height*scale),false)
    camera.aspect = width/height
  }
  function dispose() {
    const resources = new Set()
    scene.traverse(obj => {
      if (obj.geometry) resources.add(obj.geometry)
      if (obj.material) resources.add(obj.material)
    })
    resources.forEach(resource => resource.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return {model,scene,camera,renderer,mesh,box,sphere,skin,shade,head,look,limbs,updateBody,joint,placeLeg,resize,dispose}
}

function createStrokeDemo(canvas, settings) {
  const T = THREE
  const { stroke, hand } = settings
  const overhead = stroke === 'serve' || stroke === 'smash'
  const vertical = overhead || stroke === 'lob'
  const mirror = hand === 'left' ? -1 : 1
  const V = (x, y, z) => new T.Vector3(x, y, z)
  const up = V(0, 1, 0)
  const rad = Math.PI / 180
  const {model,scene,camera,renderer,mesh,box,sphere,skin,shade,head,look,limbs,updateBody,joint,placeLeg,resize,dispose} = createPlayerScene(canvas,mirror)
  if (stroke === 'return') {
    const wall = new T.MeshBasicMaterial({color:0x99d7ff,transparent:true,opacity:.16,depthWrite:false})
    const z = (Core.RETURN_WALL - 185) * .81 - 8
    mesh(model, box, wall, [320, 160, .3], [0,80,z])
    mesh(model, box, 0xbce2fc, [320, 1, 1], [0,160,z])
  }
  const freeHand = createFreeHand(T,skin)
  model.add(freeHand.root)
  let racket
  const handle = createRacketGrip(T, skin)
  model.add(handle.root)
  const preview = createRacketGrip(T, skin, false, true)
  const closeUp = new T.Group()
  closeUp.position.y = 140
  closeUp.scale.x = mirror
  closeUp.add(preview.root)
  scene.add(closeUp)
  const ball = mesh(model, sphere, 0xeeff2d, [4.6,4.6,4.6])
  ball.name = 'ball'
  const trail = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({color:0xffff89}))
  model.add(trail)

  const skeleton = stroke==='volley' && typeof createVolleySkeleton==='function'
    ? createVolleySkeleton(T,model,mesh,sphere) : null

  function position(p, grip, bones, frameIndex) {
    shade.position.set(p.hip.x,.2,p.hip.z)
    head.position.copy(p.chest).lerp(p.hip,-.24)
    head.position.y = p.chest.y + 17
    head.rotation.set(p.look.pitch,p.look.yaw,p.action.tilt*.22,'YXZ')
    look(p.look.eyesX,p.look.eyesY)
    racket.position.copy(p.racket)
    racket.quaternion.copy(p.rotation)
    handle.root.position.copy(p.wrist)
    handle.root.quaternion.copy(p.rotation)
    handle.setGrip(grip.grip, grip.two, p.action.squeeze)
    freeHand.root.visible = !grip.two
    const support = grip.two ? handle.wristPosition(true)
      : freeHand.pose(p.free, p.freeElbow, p.action.curl, p.point, p.toss, overhead ? null : handle.root, p.action.reach)
    const joints = limbs.map((parts,i) => {
      const loaded = p.weight === 'both' || p.weight === (i ? 'right' : 'left')
      const leg = placeLeg(parts,p.shoes[i],p.hip,p.action.hips,loaded)
      const wrist = i ? handle.wristPosition(false) : support
      if (p.arms) {
        const {shoulder,elbow} = p.arms[i]
        const bend = p.shoes[i].knee.clone().sub(leg.thigh.clone().lerp(leg.ankle,.5))
        leg.knee = joint(leg.thigh,leg.ankle,45,bend)
        return {...leg,shoulder,elbow,wrist,fixedShoulder:true}
      }
      const shoulder = i ? p.shoulder : p.other
      if (p.swivel?.[i]!=null) {
        return {...leg,shoulder:p.socketOffset ? p.chest.clone().add(p.socketOffset) : shoulder,wrist,palm:handle.handFrame(!i),swivel:p.swivel[i],fixedShoulder:true}
      }
      let elbow = i ? p.elbow : p.freeElbow
      if (i && !elbow) {
        let guide = V(.75,-1,.5).applyAxisAngle(up,p.turn*.45)
        if (stroke==='lob' && grip.grip==='continental') guide.add(V(1,-1,.45).applyQuaternion(p.rotation))
        elbow = joint(shoulder,wrist,28,guide)
      } else if (!i && p.supportPole) {
        elbow = shoulder.clone().lerp(wrist,.5).addScaledVector(p.supportPole,18)
      }
      if (!i && !overhead) elbow = guideFreeElbow(T,elbow,p.rotation,p.action.reach)
      const elbowBias = i ? handle.elbowBias(grip.grip,stroke,p.turn) : null
      return {...leg,shoulder,elbow,wrist,elbowBias}
    })
    ball.visible = !!p.ball
    if (p.ball) ball.position.copy(p.ball)
    const elbows = updateBody({hip:p.hip,chest:p.chest,neck:head.position,turn:p.turn,hips:p.action.hips,tilt:p.action.tilt,limbs:joints})
    skeleton?.(bones,frames,frameIndex,head.position,joints,elbows)
    return elbows
  }

  let frames, lastStyle, lastStance, lastGrip, start, lastView
  let lastCapture
  function prepare(style,capture) {
    lastCapture = capture
    lastView = null
    lastStyle = style
    lastStance = settings.stance
    lastGrip = settings.foreGrip
    frames = strokeFrames(settings, style, true)
    if (capture) frames = volleyVideoFrames(frames,capture,Core.VOLLEY_DEMO[style].hit)
    trail.visible = !capture
    if (!racket) {
      racket = createRacketFrame(T, frames[0].wrist.distanceTo(frames[0].racket))
      model.add(racket)
    }
    start = stroke === 'lob' ? 40 : vertical ? 50 : ['forehand','backhand'].includes(stroke) ? 40 : 0
    const tips = frames.slice(start + 50,151).map(p => p.racket.clone().lerp(p.wrist,-19/p.racket.distanceTo(p.wrist)))
    trail.geometry.dispose()
    trail.geometry = new T.BufferGeometry().setFromPoints(tips.slice(1).flatMap((point,i) => [tips[i],point]))
  }
  function draw(u, style, yaw, pitch, close = false, bones = false, capture = null) {
    if (capture !== lastCapture || style !== lastStyle || settings.stance !== lastStance || settings.foreGrip !== lastGrip) prepare(style,capture)
    const index = Math.round(u*100), p = frames[index + 50]
    const grip = Core.gripFor(settings, style)
    model.visible = !close
    closeUp.visible = close
    const elbows = position(p, grip, bones && !close, index+50)
    if (close) {
      const inverse = p.rotation.clone().invert()
      const forearms = elbows.map((elbow,i)=>elbow.clone().sub(handle.wristPosition(!i)).applyQuaternion(inverse))
      preview.showWrist(grip.grip, grip.two, p.action, forearms)
    }
    trail.geometry.setDrawRange(0,index > 100 ? 0 : Math.max(0,index-start)*2)
    resize()
    const target = close ? V(0,145,0) : V(0,overhead ? 130 : capture?.side==='back' ? 93 : 85,stroke === 'smash' ? 26 : -5)
    const elevation = pitch*rad
    camera.position.set(Math.sin(yaw*rad)*Math.cos(elevation),Math.sin(elevation),-Math.cos(yaw*rad)*Math.cos(elevation))
      .multiplyScalar(close ? 91 : 700).add(target)
    camera.lookAt(target)
    const view = [yaw,pitch,camera.aspect].join()
    if (close) {
      lastView = null
      camera.zoom = Math.min(1, camera.aspect * 1.12)
      camera.updateProjectionMatrix()
    } else if (lastView !== view) {
      // スイングの途中で拡大率が変わらないよう、全行程が収まる倍率を先に求める。
      camera.zoom = 1
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      let extent = 0
      for (const frame of frames) {
        const tip = frame.racket.clone().lerp(frame.wrist,-19/frame.racket.distanceTo(frame.wrist))
        const points = [tip,frame.racket,frame.free,frame.chest.clone().add(V(0,38,0)),
          ...frame.shoes.map(shoe => shoe.ankle.clone().add(V(0,-8,0)))]
        for (const point of points) {
          const v = point.clone()
          v.x *= mirror
          v.project(camera)
          extent = Math.max(extent, Math.abs(v.x), Math.abs(v.y))
        }
      }
      const margin = capture?.side==='back' ? .78 : .89
      camera.zoom = Math.min(overhead ? .98 : 1.25,margin/extent)
      camera.updateProjectionMatrix()
      lastView = view
    }
    renderer.render(scene,camera)
    const left = (p.weight === 'left') !== (mirror < 0)
    return p.weight === 'air' ? '空中' : p.weight === 'both' ? '両足' : left ? '左足' : '右足'
  }
  return { draw, dispose }
}
