/* global Core, THREE, createRacketGrip, createFreeHand */
'use strict'

function strokeFrames(settings, style, recovery = false) {
  const T = THREE
  const { stroke, backhand } = settings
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

  // 真上の図には高さがないため、足が着く位置を基準に体重移動と振り上げを補う。
  function fromAbove(u, style) {
    const [pose, feet] = groundstroke(u, style)
    const j = Core.joints(pose)
    const turn = -pose.trunk * rad
    const action = Core.bodyAction(u, stroke, style, turn)
    const load = action.loading
    const active = 1 - progress(u, 1, 2)
    const follow = progress(u, .56, 1) * active
    const step = pose.step || 0
    const advance = stroke === 'volley' ? 0 : (376 - feet.left[1] - feet.right[1]) * .22 * progress(u, .6, 1)
    const lean = (j.support ? -1 : 1) * load
    const hip = V((feet.left[0] + feet.right[0] - 300) * .22 + 6 * lean, 85 - 11 * load, -step * .75 - advance)
    const chest = V(hip.x + 3 * lean, hip.y + 48, -8 - step - advance - 5 * load)
    const local = ([x, y], h) => V((x - 150) * .81 + chest.x, h, (y - 185) * .81 + chest.z)
    const shoulder = local(j.shoulder, chest.y + 27 * Math.sin(action.tilt))
    const other = local(j.other, chest.y - 27 * Math.sin(action.tilt))
    const volley = stroke === 'volley'
    const rise = volley ? 0 : follow * (stroke === 'return' ? 12 : 38)
    const wrist = local(j.hand, chest.y - 19 + rise)
    if (j.support) wrist.z = Math.min(wrist.z, chest.z - 25 * follow)
    const drive = stroke === 'return' || volley ? style === 'tense' : style === 'loose'
    const release = drive ? progress(u, .6, 1) * active : 0
    const heading = pose.racket
    const lift = volley ? .48 : .35 - .52 * load + .36 * follow
    const roll = (j.support ? 1 : -1) * (90 + 28 * release - (volley ? 8 : 0))
    const rotation = gripRotation(-heading * rad, Math.atan(lift) - Math.PI/2, roll * rad)
    const axis = up.clone().applyQuaternion(rotation)
    const balance = other.clone().add(V(...action.arm))
    let free
    if (j.support) {
      const two = backhand === 'two'
      const hold = two ? 9 : 23
      const letGo = two ? 0 : action.reach
      const reach = wrist.clone().addScaledVector(axis, hold).sub(other)
      free = other.clone().add(reach.clampLength(0, 56))
      wrist.lerp(free.clone().addScaledVector(axis, -hold), 1 - letGo)
      if (!two) {
        free.lerp(balance, letGo)
        free.x -= 74 * letGo * (1 - letGo)
        free.sub(other).clampLength(0,56).add(other)
      }
    } else {
      const hold = 21
      const ready = chest.clone().add(V(5,-17,-27))
      wrist.lerp(ready, 1 - action.reach)
      const reach = wrist.clone().addScaledVector(axis,hold).sub(other)
      const supported = other.clone().add(reach.clampLength(0,54))
      wrist.lerp(supported.clone().addScaledVector(axis,-hold), 1 - action.reach)
      free = supported.lerp(balance, action.reach)
    }
    const racket = wrist.clone().addScaledVector(axis, 48)
    const shoes = ['left','right'].map(key => {
      const [x, y, angle] = feet[key]
      const hop = feet.lift?.[key] || 0
      return { ankle: V((x - 150) * .72, 8 + hop, (y - 188) * .76), yaw: -angle * rad, pitch: -hop * .03 }
    })
    return { action, hip, chest, turn, shoulder, other, wrist, racket, rotation, free, shoes, weight: feet.weight }
  }

  function fromLob(u, style) {
    const p = Core.lobBody(u,style)
    const {turn,weight,action} = p
    const pose = {turn,weight,action,rotation:gripRotation(p.yaw,p.pitch,p.roll)}
    for (const key of ['hip','chest','shoulder','other','wrist','free','racket']) pose[key] = V(...p[key])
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
    const arm = point => offset(point, 8).applyAxisAngle(up, across).add(shoulder)
    const elbow = arm(p.elbow)
    const wrist = arm(p.hand)
    const free = V(...action.arm).add(other)
    const racket = arm(p.head)
    const roll = throwing ? -65 * (1 - progress(u, .65, .76)) + 38 * progress(u, .76, 1) - 103 * reset : 0
    const rotation = gripRotation(across, -p.racket * rad, roll * rad)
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
    const back = stroke === 'backhand' || (stroke === 'return' && style === 'back')
    const pole = back && backhand === 'one' ? V(-.2,-1,.05) : V(-1.15, -.85, .28).applyAxisAngle(up, p.turn * .4)
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    p.freeElbow = shoulder.clone().lerp(p.free,.5).addScaledVector(pole,
      Math.sqrt(Math.max(0, 28**2 - shoulder.distanceToSquared(p.free)/4)))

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

  const sample = stroke === 'lob' ? fromLob : overhead ? fromSide : fromAbove
  const start = recovery ? -50 : 0
  const end = Core.approach(0, stroke, style).end
  const planted = sample(Math.max(0, end), style).shoes
  const frames = Array.from({length: recovery ? 251 : 101}, (_, i) => {
    const u = (i + start) / 100
    const p = sample(Math.max(0, u), style)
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

function createStrokeDemo(canvas, settings) {
  const T = THREE
  const { stroke, hand } = settings
  const overhead = stroke === 'serve' || stroke === 'smash'
  const vertical = overhead || stroke === 'lob'
  const mirror = hand === 'left' ? -1 : 1
  const V = (x, y, z) => new T.Vector3(x, y, z)
  const up = V(0, 1, 0)
  const rad = Math.PI / 180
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
  const tube = new T.CylinderGeometry(1, 1, 1, 16)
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
  function group(parent) {
    const part = new T.Group()
    parent.add(part)
    return part
  }
  const navy = 0x112544, blue = 0x19c4cc, white = 0xf4fcff, skin = 0xe79c68
  const lime = new T.MeshBasicMaterial({color:0xdcff42})
  const shadow = new T.MeshBasicMaterial({color:0x021933, transparent:true, opacity:.34, depthWrite:false})
  mesh(scene, box, 0x205699, [2400, 1, 2400], [0,-.55,0])
  for (const z of [-165, 118]) mesh(scene, box, 0x79a8cf, [1050,.1,1.5], [0,0,z])
  for (const x of [-180, 180]) mesh(scene, box, 0x79a8cf, [1.5,.1,900], [x,0,0])
  if (stroke === 'return') {
    const wall = new T.MeshBasicMaterial({color:0x99d7ff,transparent:true,opacity:.16,depthWrite:false})
    const z = (Core.RETURN_WALL - 185) * .81 - 8
    mesh(model, box, wall, [320, 160, .3], [0,80,z])
    mesh(model, box, 0xbce2fc, [320, 1, 1], [0,160,z])
  }
  const shade = mesh(model, sphere, shadow, [48,.18,26])
  const pelvis = mesh(model, sphere, navy, [20,13,15])
  const torso = mesh(model, new T.CylinderGeometry(23,16,48,24), blue, [1,1,.68])
  const yoke = mesh(model, sphere, blue, [28,8,15])
  const neckline = mesh(model, sphere, navy, [11,3,10])
  const head = group(model)
  const neckMesh = mesh(model, tube, skin, [6,17,6])
  const eyes = []
  mesh(head, sphere, skin, [12,15,12], [0,21,-2])
  mesh(head, sphere, navy, [12.8,10,13], [0,28,0])
  mesh(head, tube, white, [13,4,13], [0,27,-1])
  mesh(head, sphere, skin, [2,2.3,2], [0,19,-13])
  for (const s of [-1,1]) {
    const eye = group(head)
    eye.position.set(s*4.75,22,-12.8)
    mesh(eye, sphere, white, [2.25,2.1,1.55])
    const pupil = group(eye)
    mesh(pupil, sphere, navy, [1.28,1.47,.62], [0,0,-1.31])
    mesh(pupil, sphere, white, [.32,.32,.2], [.34,.52,-1.87])
    eyes.push(pupil)
    mesh(head, sphere, skin, [2,3.6,2], [s*11.7,20,-1])
  }
  for (const part of head.children) part.position.y -= 17
  const freeHand = createFreeHand(T,skin)
  model.add(freeHand.root)
  function bone(color, r, end = r) {
    const part = mesh(model, end === r ? tube : new T.CylinderGeometry(end / r, 1, 1, 16), color)
    return (a,b) => {
      part.position.lerpVectors(a,b,.5)
      part.scale.set(r, a.distanceTo(b) + .5, r)
      part.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
    }
  }
  const limbs = [-1,1].map(s => {
    const shoe = group(model)
    const sole = mesh(shoe, sphere, white, [8,3,15], [0,-5,-5])
    const upper = mesh(shoe, sphere, white, [7.7,6,14], [0,-2,-5])
    mesh(shoe, box, blue, [15.5,2,5], [0,-1,-6])
    mesh(shoe, sphere, blue, [5.5,2,4.3], [0,-2.5,-15])
    for (let j=0; j<3; j++) mesh(shoe,box,navy,[7,.7,.7],[0,3.6-j*.35,-5-j*2.5])
    const ring = mesh(model, new T.TorusGeometry(19,1.1,8,44), lime)
    ring.rotation.x = Math.PI/2
    return {
      s, shoe, sole, upper, ring, shade:mesh(model,sphere,shadow,[12,.15,19]),
      thigh:bone(navy,11,9), leg:bone(skin,8.3,6), knee:mesh(model,sphere,skin,[6,6,6]),
      shin:bone(skin,6.1,4.2), sock:bone(white,5,6),
      shoulder:mesh(model,sphere,blue,[8,8,8]), sleeve:bone(blue,8.2,7),
      arm:bone(skin,6.3,4.7), elbow:mesh(model,sphere,skin,[4.8,4.8,4.8]),
      forearm:bone(skin,5,3.4)
    }
  })
  const racket = group(model)
  mesh(racket, new T.TorusGeometry(1, .082, 8, 48), lime, [13,19,13])
  const strings = []
  for (let n=-4; n<=4; n++) {
    const t = n / 5, l = Math.sqrt(1 - t*t)
    strings.push(V(13*t,-19*l,0),V(13*t,19*l,0),V(-13*l,19*t,0),V(13*l,19*t,0))
  }
  racket.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(strings),
    new T.LineBasicMaterial({color:white, transparent:true, opacity:.65})))
  const handle = createRacketGrip(T, skin)
  model.add(handle.root)
  const preview = createRacketGrip(T, skin, false, true)
  preview.root.position.y = 140
  preview.root.scale.x = mirror
  scene.add(preview.root)
  const throat = [bone(lime,1.3),bone(lime,1.3)]
  const ball = mesh(model, sphere, 0xeeff2d, [4.6,4.6,4.6])
  const trail = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({color:0xffff89}))
  model.add(trail)

  // 屈曲方向を両端の軸に直交させ、肘や膝の位置を決める。
  function joint(a,b,length,bend) {
    const axis = b.clone().sub(a).normalize()
    bend.addScaledVector(axis,-axis.dot(bend)).normalize()
    return a.clone().lerp(b,.5).addScaledVector(bend, Math.sqrt(Math.max(0,length**2-a.distanceToSquared(b)/4)))
  }
  function position(p, grip) {
    pelvis.position.copy(p.hip)
    pelvis.rotation.y = p.action.hips
    shade.position.set(p.hip.x,.2,p.hip.z)
    torso.position.lerpVectors(p.chest,p.hip,.5)
    torso.quaternion.setFromUnitVectors(up, p.chest.clone().sub(p.hip).normalize())
    torso.rotateY(p.turn)
    yoke.position.copy(p.chest)
    yoke.position.y -= 3
    yoke.rotation.set(0,p.turn,p.action.tilt,'YXZ')
    neckline.position.copy(p.chest)
    neckline.position.y += 3
    neckMesh.position.copy(p.chest)
    neckMesh.position.y += 8
    head.position.copy(p.chest)
    head.position.y += 17
    head.rotation.set(p.look.pitch,p.look.yaw,0,'YXZ')
    for (const pupil of eyes) pupil.rotation.set(p.look.eyesY,p.look.eyesX,0,'YXZ')
    freeHand.root.visible = !grip.two
    if (!grip.two) freeHand.pose(p.free, p.freeElbow, p.action.curl, p.point)
    limbs.forEach((parts,i) => {
      const {s,shoe,ring} = parts
      const {ankle,yaw} = p.shoes[i]
      const loaded = p.weight === 'both' || p.weight === (i ? 'right' : 'left')
      shoe.position.copy(ankle)
      shoe.rotation.set(p.shoes[i].pitch || 0, yaw, 0, 'YXZ')
      parts.upper.material = loaded ? parts.sole.material : colors.get(navy)
      parts.shade.position.set(ankle.x,.3,ankle.z)
      ring.position.set(ankle.x,1.2,ankle.z)
      ring.visible = loaded
      const hip = V(s*10,0,0).applyAxisAngle(up,p.action.hips).add(p.hip)
      const knee = joint(hip,ankle,45,V(s*.3,0,-1).applyAxisAngle(up,yaw*.55))
      parts.thigh(hip,hip.clone().lerp(knee,.58))
      parts.leg(hip.clone().lerp(knee,.54),knee)
      parts.knee.position.copy(knee)
      parts.shin(knee,ankle)
      parts.sock(ankle,ankle.clone().lerp(knee,.38))
      const shoulder = i ? p.shoulder : p.other, wrist = i ? p.wrist : p.free
      const elbow = i ? p.elbow || joint(shoulder,wrist,28,V(.75,-1,.5)) : p.freeElbow
      parts.shoulder.position.copy(shoulder)
      parts.sleeve(shoulder,shoulder.clone().lerp(elbow,.52))
      parts.arm(shoulder.clone().lerp(elbow,.48),elbow)
      parts.elbow.position.copy(elbow)
      parts.forearm(elbow,wrist)
    })
    const axis = p.racket.clone().sub(p.wrist).normalize()
    racket.position.copy(p.racket)
    racket.quaternion.copy(p.rotation)
    const neck = p.wrist.clone().addScaledVector(axis,17)
    handle.root.position.copy(p.wrist)
    handle.root.quaternion.copy(p.rotation)
    handle.setGrip(grip.grip, grip.two, p.action.squeeze)
    throat.forEach((draw,i) => draw(neck,V(i ? 7 : -7,-16,0).applyQuaternion(racket.quaternion).add(p.racket)))
    ball.visible = !!p.ball
    if (p.ball) ball.position.copy(p.ball)
  }

  let frames, lastStyle, lastStance, start, lastView
  function prepare(style) {
    lastView = null
    lastStyle = style
    lastStance = settings.stance
    frames = strokeFrames(settings, style, true)
    start = stroke === 'lob' ? 40 : vertical ? 50 : ['forehand','backhand'].includes(stroke) ? 40 : 0
    const tips = frames.slice(start + 50,151).map(p => p.racket.clone().lerp(p.wrist,-19/p.racket.distanceTo(p.wrist)))
    trail.geometry.dispose()
    trail.geometry = new T.BufferGeometry().setFromPoints(tips.slice(1).flatMap((point,i) => [tips[i],point]))
  }
  function draw(u, style, yaw, pitch, close = false) {
    if (style !== lastStyle || settings.stance !== lastStance) prepare(style)
    const index = Math.round(u*100), p = frames[index + 50]
    const grip = Core.gripFor(settings, style)
    model.visible = !close
    preview.root.visible = close
    if (close) preview.setGrip(grip.grip, grip.two)
    else position(p, grip)
    trail.geometry.setDrawRange(0,index > 100 ? 0 : Math.max(0,index-start)*2)
    const width = canvas.clientWidth, height = canvas.clientHeight
    const scale = Math.min(2,window.devicePixelRatio)
    if (canvas.width !== Math.floor(width*scale) || canvas.height !== Math.floor(height*scale))
      renderer.setSize(Math.floor(width*scale),Math.floor(height*scale),false)
    camera.aspect = width/height
    const target = close ? V(0,146,0) : V(0,overhead ? 130 : 85,stroke === 'smash' ? 26 : -5)
    const elevation = pitch*rad
    camera.position.set(Math.sin(yaw*rad)*Math.cos(elevation),Math.sin(elevation),-Math.cos(yaw*rad)*Math.cos(elevation))
      .multiplyScalar(close ? 82 : 700).add(target)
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
      camera.zoom = Math.min(overhead ? .98 : 1.25,.89/extent)
      camera.updateProjectionMatrix()
      lastView = view
    }
    renderer.render(scene,camera)
    const left = (p.weight === 'left') !== (mirror < 0)
    return p.weight === 'air' ? '空中' : p.weight === 'both' ? '両足' : left ? '左足' : '右足'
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
  return { draw, dispose }
}
