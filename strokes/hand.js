/* global gripHeel, upperGripHeight, playerSurface */
'use strict'

// 指節の長さと関節の位置は指ごとに異なる。付け根を固定し、遠い関節ほど大きく開く。
function createGripFinger(T,mesh,nail,name,base,tip,angles,radius,compact) {
  const thumb = name==='thumb'
  const sides = compact ? 6 : 12
  const steps = compact ? 4 : 9
  const count = steps*(angles.length-1)
  const indices = []
  function surface(open) {
    const points = []
    for (let i=0;i<=count;i++) {
      const joint = Math.min(Math.floor(i/steps),angles.length-2)
      const t = i/count, u = i/steps-joint
      const angle = (angles[joint]+(angles[joint+1]-angles[joint])*u + (thumb ? -8 : 11)*t*t*open)*Math.PI/180
      const x = Math.cos(angle), z = Math.sin(angle)
      const flat = 2.05*Math.cos(Math.PI/8)
      const grip = flat/Math.max(Math.abs(x),Math.abs(z),(Math.abs(x)+Math.abs(z))/Math.SQRT2)
      const fold = Math.cos(2*Math.PI*u)
      const thickness = radius*(1-.17*t+.045*fold)
      const cap = Math.max(0,1-Math.min(t,1-t)*(thumb ? 5 : 8))
      const r = thickness*Math.sqrt(1-cap*cap)
      const center = grip+thickness+(compact ? .09 : .025)+.3*t*t*open+.095*(1-fold)
      const y = base+(tip-base)*t+(thumb ? -.25 : .2)*Math.sin(t*Math.PI)
      for (let j=0;j<sides;j++) {
        const a = j*2*Math.PI/sides
        const d = center+r*Math.cos(a)
        points.push(new T.Vector3(x*d,y+r*Math.sin(a),z*d))
        if (!i || open) continue
        const k = i*sides+j, next = i*sides+(j+1)%sides
        if (thumb) indices.push(k-sides,next,k, k-sides,next-sides,next)
        else indices.push(k-sides,k,next, k-sides,next,next-sides)
      }
    }
    const geometry = new T.BufferGeometry().setFromPoints(points)
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    return geometry
  }
  const shape = surface(0), relaxed = surface(1)
  const finger = mesh(shape)
  finger.name = name
  if (nail) finger.add(nail)
  const buffers = ['position','normal'].map(key=>({
    target:shape.attributes[key], closed:shape.attributes[key].array.slice(), open:relaxed.attributes[key].array
  }))
  let previous
  return squeeze => {
    if (previous===squeeze) return
    previous=squeeze
    for (const {target,closed,open} of buffers) {
      for (let i=0;i<closed.length;i++) target.array[i]=open[i]+squeeze*(closed[i]-open[i])
      target.needsUpdate=true
    }
    if (nail) {
      const row = (count-4)*sides
      nail.position.fromBufferAttribute(shape.attributes.position,row)
      const yaw = Math.atan2(nail.position.x,nail.position.z)
      nail.rotation.set(0,yaw,thumb ? -.43 : .06,'YXZ')
      nail.translateZ(-.06)
    }
  }
}

function createGripPalm(T,compact,heel) {
  // 中手骨の付け根から手根へ断面を絞る。球を重ねると握った手の甲に段差が出る。
  const spread = heel.x-5.4
  const rows = [
    [-1.1,3.45,0,0,0],[-.68,3.45,0,1.04,3.35],[0,3.55,.06,1.58,4.03],
    [.8,3.63,.05,1.68,4.14],[1.8,3.75,0,1.85,4.16],
    [2.6,3.85,.18,2.04,4.04],[2.6+.35*(heel.z-2.6),4.18+spread*.3,.43,2.07,3.75],
    [2.6+.7*(heel.z-2.6),4.6+spread*.68,.74,2.14,3.22],[heel.z,heel.x,1,2.27,2.64],
    [heel.z+.9,heel.x,1,1.9,2.12],[heel.z+1.55,heel.x,1,0,0]
  ]
  const sides = compact ? 10 : 20
  const shape = playerSurface(T,rows.map(([z,,,w,h])=>[z,w,h,0]),sides)
  const points = shape.attributes.position
  for (let i=0;i<points.count;i++) {
    const [,x,shift] = rows[Math.floor(i/sides)]
    points.setXYZ(i,x+points.getX(i),shift*heel.y-points.getZ(i),points.getY(i))
  }
  shape.computeVertexNormals()
  return shape
}

function createGripHand(T,skin,compact,preview,part,left) {
  const V = (x,y,z) => new T.Vector3(x,y,z)
  const sphere = new T.SphereGeometry(1,compact ? 8 : 18,compact ? 6 : 14)
  const heel = gripHeel(T,left)
  // +Y は小指から人差し指へ。右手の四指は +X の面から -Z へ巻き、親指は反対側から添える。
  const forearm = preview ? new T.Group() : null
  const palm = new T.Group()
  palm.name = left ? 'support' : 'main'
  if (left) {
    palm.position.y = upperGripHeight
    palm.scale.z = -1
  }
  part(palm,createGripPalm(T,compact,heel),skin,[1,1,1],[0,0,0]).name = 'palm'
  const thenar = part(palm,sphere,skin,[1.52,2.66,2.33],[1.95,-1.04,3.08])
  thenar.rotation.y = -1
  thenar.name = 'palm'
  const mesh = shape=>part(palm,shape,skin,[1,1,1],[0,0,0])
  function finger(name,...args) {
    const size = name==='thumb' ? [.67,.57,.15] : [.63,.45,.13]
    const nail = preview ? part(palm,sphere,0xf6be92,size,[0,0,0]) : null
    return createGripFinger(T,mesh,nail,name,...args,compact)
  }
  const fingers = [
    finger('index',3.19,2.6,[16,-58,-123,-168],.96),
    finger('middle',1.15,.48,[17,-59,-127,-174],.98),
    finger('ring',-.78,-1.39,[16,-53,-116,-163],.93),
    finger('little',-2.58,-3.27,[17,-43,-101,-147],.84),
    finger('thumb',-1.54,1.48,[58,116,168],1.14)
  ]
  if (preview) {
    const arm = forearm
    palm.add(arm)
    arm.position.copy(heel)
    arm.name = 'forearm'
    const end = V(0,7,0)
    const wrist = playerSurface(T,[
      [-1.8,0,0,0],[-1.25,1.62,1.57,0],[-.5,2.14,2.05,0],[.8,2.32,2.16,0],
      [2.4,2.36,2.21,0],[5,2.57,2.4,0],[7,2.72,2.53,0]
    ],24)
    part(arm,wrist,skin,[1,1,1],[0,0,0])
    part(arm,new T.CylinderGeometry(1,1,1,20),0x19c4cc,[2.86,1.7,2.86],end.toArray())
    if (!left) part(palm,sphere,0xdcff42,[.51,.51,.51],[3.72,3.98,0])
  }
  return {palm,forearm,heel,fingers}
}

// 反対の手は前腕に追従し、付け根から順に曲げる。親指だけ他の指と向かい合わせる。
function createFreeHand(T, skin, compact = false) {
  const root = new T.Group()
  root.name = 'freeHand'
  const material = new T.MeshStandardMaterial({color: skin, roughness: .8})
  const shape = new T.SphereGeometry(1, compact ? 7 : 12, compact ? 5 : 8)
  const up = new T.Vector3(0,1,0)
  function pad(parent, x, y, z, w, h, d) {
    const part = new T.Mesh(shape, material)
    part.scale.set(w,h,d)
    part.position.set(x,y,z)
    parent.add(part)
  }
  pad(root,0,0,0,4.1,5.1,1.65)
  root.children[0].name = 'palm'
  const fingers = [6.6,7.2,6.7,5.4,5.2].map((length,i) => {
    const thumb = i === 4
    const base = new T.Group()
    base.name = ['index','middle','ring','little','thumb'][i]
    root.add(base)
    base.position.set(thumb ? -3 : (i-1.5)*1.78,thumb ? -1.45 : 3.6,thumb ? .55 : 0)
    const joints = []
    let parent = base
    for (const fraction of compact ? [1] : (thumb ? [.56,.44] : [.46,.31,.23])) {
      const bone = new T.Group()
      parent.add(bone)
      if (joints.length) bone.position.y = joints.at(-1).length
      const span = length * fraction, r = thumb ? 1.13 : .88 - .05 * joints.length
      const profile = [[-.48,0],[-.26,.72],[.15,.98],[span*.55,1],[span-.08,.89],[span+.33,.62],[span+.48,0]]
      bone.add(new T.Mesh(playerSurface(T,profile.map(([y,w])=>[y,r*w,r*w,0]),compact ? 6 : 10),material))
      joints.push({bone, length:span})
      parent = bone
    }
    return {base,joints}
  })
  const cradle = new T.Group()
  const side = new T.Group()
  side.rotation.set(0,Math.PI,-Math.PI/2,'YXZ')
  function pose(hand, elbow, curl, point = 0, toss = 0, handle = null, reach = 1) {
    root.position.copy(hand)
    const axis = hand.clone().sub(elbow).normalize()
    root.quaternion.setFromUnitVectors(up, axis)
    root.rotateY(.72 - .9 * curl)
    const support = handle ? 1-Math.min(1,reach/.75) : 0
    if (support>0) {
      // 二股の中心は空洞。手を離すときはいったん面の外に抜き、柄を横切らない。
      const blend = support*support*(3-2*support)
      const local = hand.clone().sub(handle.position).applyQuaternion(handle.quaternion.clone().invert())
      const scale = root.scale.y
      local.x += 1.2*blend*scale
      local.y += (23*scale-local.y)*blend
      local.z += (2.72*blend+12*Math.sin(Math.PI*support)**2)*scale
      root.position.copy(local.applyQuaternion(handle.quaternion)).add(handle.position)
      root.quaternion.slerp(handle.quaternion.clone().multiply(side.quaternion),blend)
      axis.copy(up).applyQuaternion(root.quaternion)
    }
    if (toss) {
      // トスの基準点は球の中心。手のひらを上に向け、球の半径と掌の厚みだけ下げる。
      cradle.rotation.set(-Math.PI/2,Math.atan2(-axis.x,-axis.z),0,'YXZ')
      root.quaternion.slerp(cradle.quaternion,toss)
      root.translateZ(-6.3*toss*root.scale.y)
      axis.copy(up).applyQuaternion(root.quaternion)
    }
    fingers.forEach(({base,joints},i) => {
      const thumb = i === 4
      const bend = (i === 0 ? curl * (1-point) : curl + point * .65) * (1-.06*toss)
      base.rotation.z = thumb ? .87 - .48*bend : (1.5-i)*(.16 - .12*bend)
      base.rotation.y = thumb ? .45 - .77*toss : 0
      if (thumb) {
        base.rotation.y -= .35*support
        base.position.y = -1.45-.5*support
      }
      joints.forEach(({bone},j) => {
        const loose = thumb ? .38 + bend*.65 : .08 + bend * (j === 1 ? 1.25 : j === 2 ? .64 : 1)
        // 二股はヘッドに近いほど広い。各指を同じ角度で曲げると人差し指が枠を横切る。
        const hold = thumb ? .75 : j===0 ? [.19,.55,.78,.67][i] : j===1 ? 1.12 : .82
        bone.rotation.x = loose+(hold-loose)*support
      })
    })
    return axis.multiplyScalar(-3.6*root.scale.y).add(root.position)
  }
  return {root,pose}
}
