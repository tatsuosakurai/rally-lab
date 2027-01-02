'use strict'

const gripAngle = grip => ({back:0,continental:1,eastern:2,semi:3})[grip]*Math.PI/4
const gripHeel = T => new T.Vector3(2.25,-1,3.15)

// 柄を原点に回すと手の付け根まで円を描いてしまう。回転前後の差で支点を保つ。
function turnWrist(T, rotation, grip, motion, scale = 1) {
  const pivot = gripHeel(T).applyAxisAngle(new T.Vector3(0,1,0),gripAngle(grip)).multiplyScalar(scale)
  const offset = pivot.clone().applyQuaternion(rotation)
  const {extension, deviation, twist, high, back} = motion
  const x = high ? deviation : back ? extension : -extension
  const z = high ? -extension : deviation
  rotation.multiply(rotation.clone().setFromAxisAngle(new T.Vector3(1,0,0),x))
  rotation.multiply(rotation.clone().setFromAxisAngle(new T.Vector3(0,0,1),z))
  rotation.multiply(rotation.clone().setFromAxisAngle(new T.Vector3(0,1,0),twist))
  return offset.sub(pivot.applyQuaternion(rotation))
}

// 柄の中心を原点、ヘッド方向を +Y、面の法線を +Z とする。利き手はモデル全体で反転する。
function createRacketGrip(T, skin, compact = false, preview = false) {
  const root = new T.Group()
  const V = (x,y,z) => new T.Vector3(x,y,z)
  const sphere = new T.SphereGeometry(1, compact ? 8 : 16, compact ? 6 : 12)
  const cylinder = new T.CylinderGeometry(1,1,1,compact ? 6 : 12)
  const octagon = new T.CylinderGeometry(1,1,1,8,1,false,Math.PI/8)
  const colors = new Map()
  const heel = gripHeel(T)
  function part(parent, shape, color, size, pos) {
    if (!colors.has(color)) colors.set(color, new T.MeshStandardMaterial({color,roughness:.78}))
    const piece = new T.Mesh(shape, colors.get(color))
    piece.scale.set(...size)
    piece.position.set(...pos)
    parent.add(piece)
    return piece
  }
  const handle = (color, r, y, h) => part(root,octagon,color,[r,h,r],[0,y,0])
  handle(0x152746, 2.05, 5.5, 23)
  handle(0x071b37, 2.4, -6, 1.2)
  handle(0xdcff42, 2.42, -6.52, .24)
  handle(0x17c5cc, 2.16, 16.35, 1.15)
  if (preview) {
    for (const side of [-1,1]) {
      const neck = part(root,cylinder,0xdcff42,[.65,6,.65],[side*1.45,19.2,0])
      neck.rotation.z = -side * .43
    }
    part(root,new T.BoxGeometry(),0xf4fcff,[.48,.18,3.4],[0,-6.66,0]).rotation.y = Math.PI/2
  }
  const mark = new T.Group()
  root.add(mark)
  part(mark,new T.BoxGeometry(),0xdcff42,[.14,22,1.35],[1.91,5,0])
  const up = V(0,1,0)
  // +Y は小指から人差し指へ。右手の四指は +X の面から -Z へ巻き、親指は反対側から添える。
  const fingers = []
  const forearm = preview ? new T.Group() : null
  function digit(palm,name,y,endY,start,end,radius) {
    const thumb = name==='thumb'
    const sides = compact ? 6 : 12, steps = compact ? 9 : 20
    const vertices = [], indices = []
    const flat = 2.05*Math.cos(Math.PI/8)
    for (let i=0;i<=steps;i++) {
      const t = (1-Math.cos(Math.PI*i/steps))/2
      const angle = (start+(end-start)*t)*Math.PI/180
      const x = Math.cos(angle), z = Math.sin(angle)
      // 柄の角で指が食い込まないよう、八角形の面までの距離から指腹の位置を決める。
      const surface = flat/Math.max(Math.abs(x),Math.abs(z),(Math.abs(x)+Math.abs(z))/Math.SQRT2)
      const knuckle = thumb ? 0 : .05*Math.cos(6*Math.PI*(t-.3))
      const thickness = radius*(1-.15*t+knuckle)
      const center = surface+thickness+(compact ? .09 : .025)
      const height = y+(endY-y)*t + (thumb ? -.24 : .18)*Math.sin(t*Math.PI)
      const cap = Math.max(0,1-Math.min(t,1-t)*(thumb ? 5 : 9))
      const r = thickness*Math.sqrt(1-cap*cap)
      for (let j=0;j<sides;j++) {
        const a = j*2*Math.PI/sides
        const d = center+r*Math.cos(a)
        vertices.push(V(x*d,height+r*Math.sin(a),z*d))
        if (!i) continue
        const k = i*sides+j, next = i*sides+(j+1)%sides
        if (thumb) indices.push(k-sides,next,k, k-sides,next-sides,next)
        else indices.push(k-sides,k,next, k-sides,next,next-sides)
      }
    }
    const shape = new T.BufferGeometry().setFromPoints(vertices)
    shape.setIndex(indices)
    shape.computeVertexNormals()
    const finger = part(palm,shape,skin,[1,1,1],[0,0,0])
    finger.name = name
    fingers.push(finger)
    if (preview && thumb) {
      const nail = part(finger,sphere,0xffc796,[.14,.64,.79],[-3.38,1.06,2.06])
      nail.rotation.y = .53
    }
  }
  function hand(left) {
    const palm = new T.Group()
    palm.name = left ? 'support' : 'main'
    root.add(palm)
    if (left) {
      palm.position.y = 9
      palm.scale.z = -1
    }
    for (const [angle,y,w,h,d] of [[.36,-.05,1.62,4.24,2.55],[1.13,-.86,1.68,3.21,2.65]]) {
      const pad = part(palm,sphere,skin,[w,h,d],[(2.03+w)*Math.cos(angle),y,(2.03+w)*Math.sin(angle)])
      pad.name = 'palm'
      pad.rotation.y = -angle
    }
    digit(palm,'index',3.13,2.55,13,-170,.98)
    digit(palm,'middle',1.14,.46,13,-174,.99)
    digit(palm,'ring',-.77,-1.4,13,-162,.94)
    digit(palm,'little',-2.58,-3.38,13,-145,.85)
    digit(palm,'thumb',-1.62,1.55,60,170,1.17)
    if (preview) {
      const arm = left ? new T.Group() : forearm
      palm.add(arm)
      arm.position.copy(heel)
      const end = V(7,-4,9).sub(heel)
      const wrist = part(arm,new T.CylinderGeometry(2.72,2.21,end.length(),24),skin,[1,1,1],end.clone().multiplyScalar(.5).toArray())
      wrist.quaternion.setFromUnitVectors(up,end.clone().normalize())
      const cuff = part(arm,cylinder,0x19c4cc,[2.86,1.7,2.86],end.toArray())
      cuff.quaternion.copy(wrist.quaternion)
      if (!left) part(palm,sphere,0xdcff42,[.48,.48,.48],[3.64,3.77,0])
    }
    return palm
  }
  const main = hand(false), support = hand(true)
  function setGrip(grip, two, squeeze = 1) {
    const open = 1+.055*(1-squeeze)
    for (const finger of fingers) finger.scale.set(open,1,open)
    const angle = gripAngle(grip)
    main.rotation.y = mark.rotation.y = angle
    support.rotation.y = -Math.PI/2
    support.visible = two
  }
  // 柄の軸を手首とみなすと、握りを変えても前腕が同じ場所に刺さってしまう。
  function wristPosition(left) {
    const palm = left ? support : main
    return heel.clone().multiply(palm.scale).applyQuaternion(palm.quaternion).add(palm.position)
      .multiply(root.scale).applyQuaternion(root.quaternion).add(root.position)
  }
  function showWrist(grip,two,action) {
    setGrip(grip,two,action.squeeze)
    root.quaternion.identity()
    root.position.copy(turnWrist(T,root.quaternion,grip,action.wrist))
    // 拡大図では前腕を固定し、握りを変えても同じ支点で手の動きを見せる。
    forearm.quaternion.copy(root.quaternion).multiply(main.quaternion).invert().multiply(main.quaternion)
  }
  return { root, setGrip, wristPosition, showWrist }
}

// 面の中心を原点、先端を +Y、面の法線を +Z とするフレーム（cm）。柄は手首から17cmまで別部品。
function createRacketFrame(T, wristDistance, compact = false) {
  const root = new T.Group()
  const lime = new T.MeshStandardMaterial({color:0xdcff42,roughness:.4})
  const navy = new T.MeshStandardMaterial({color:0x152746,roughness:.6})
  const width = compact ? .9 : .65, depth = compact ? 1.5 : 1.15, guard = .12
  const sides = compact ? 8 : 14
  const top = 19 - width - guard, bottom = -16 + width
  const centerY = (top + bottom) / 2, halfY = (top - bottom) / 2, halfX = 14.2 - width
  const outline = t => {
    const c = Math.cos(t), s = Math.sin(t)
    return new T.Vector3(halfX * Math.sign(c) * Math.abs(c)**.92 * (1 + .06*s), centerY + halfY*s, 0)
  }
  // 中心線に沿って楕円断面をつなぐ。閉じない管は両端に蓋をする。
  function tube(path, rx, rz, material, closed = false) {
    const points = [], index = [], n = path.length
    path.forEach((p,i) => {
      const before = path[closed ? (i+n-1)%n : Math.max(0,i-1)]
      const after = path[closed ? (i+1)%n : Math.min(n-1,i+1)]
      const tangent = after.clone().sub(before).normalize()
      for (let j=0; j<sides; j++) {
        const a = j/sides * Math.PI*2, r = rx*Math.cos(a)
        points.push(new T.Vector3(p.x + tangent.y*r, p.y - tangent.x*r, rz*Math.sin(a)))
      }
    })
    for (let i=0; i<(closed ? n : n-1); i++) for (let j=0; j<sides; j++) {
      const k = (j+1)%sides, next = (i+1)%n*sides
      index.push(i*sides+j,next+j,i*sides+k, next+j,next+k,i*sides+k)
    }
    if (!closed) {
      const start = points.length, last = (n-1)*sides
      points.push(path[0].clone(),path[n-1].clone())
      for (let j=0; j<sides; j++) {
        const k = (j+1)%sides
        index.push(start,j,k, start+1,last+k,last+j)
      }
    }
    const shape = new T.BufferGeometry().setFromPoints(points)
    shape.setIndex(index)
    shape.computeVertexNormals()
    root.add(new T.Mesh(shape,material))
  }
  const sample = (count, at) => Array.from({length:count},(_,i) => at(i))
  const steps = compact ? 48 : 120
  const hoop = sample(steps,i => outline(i/steps*Math.PI*2))
  tube(hoop,width,depth,lime,true)
  const arc = steps/3
  tube(sample(arc+1,i => outline(Math.PI*(.2+.6*i/arc))),width+guard,depth+guard,navy)

  // 輪の肩から接線方向に出し、柄の中へ縦向きに差し込む。
  const handleTop = 17 - wristDistance
  const from = outline(-.66), end = new T.Vector3(.95,handleTop-1.2,0)
  const span = from.distanceTo(end)
  const leave = outline(-.67).sub(from).normalize().multiplyScalar(span*.35).add(from)
  const enter = new T.Vector3(end.x,end.y+span*.15,0)
  const armSteps = compact ? 12 : 28
  for (const side of [-1,1]) tube(sample(armSteps+1,i => {
    const t = i/armSteps, u = 1-t
    const mix = key => u*u*u*from[key] + 3*u*u*t*leave[key] + 3*u*t*t*enter[key] + t*t*t*end[key]
    return new T.Vector3(side*mix('x'),mix('y'),0)
  }),width,depth,lime)
  const collar = new T.Mesh(new T.CylinderGeometry(1.75,2.05,2.4,8,1,false,Math.PI/8),navy)
  collar.position.y = handleTop + .9
  root.add(collar)

  // 近似楕円では肩でガットが枠から外れるため、輪郭の各辺との交点まで張る。
  const ends = []
  function string(axis, value) {
    for (let i=0; i<steps; i++) {
      const a = hoop[i], b = hoop[(i+1)%steps]
      if ((a[axis] > value) === (b[axis] > value)) continue
      ends.push(a.clone().lerp(b,(value-a[axis])/(b[axis]-a[axis])))
    }
  }
  for (let i=0; i<16; i++) string('x',(i-7.5)*1.5)
  for (let i=0; i<19; i++) string('y',centerY+(i-9)*1.62)
  const strings = new T.LineSegments(new T.BufferGeometry().setFromPoints(ends),
    new T.LineBasicMaterial({color:0xf4fcff,transparent:true,opacity:compact ? .22 : .55,depthWrite:false}))
  strings.name = 'strings'
  root.add(strings)
  return root
}

// 反対の手は前腕に追従し、付け根から順に曲げる。親指だけ他の指と向かい合わせる。
function createFreeHand(T, skin, compact = false) {
  const root = new T.Group()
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
      const span = length * fraction, r = thumb ? 1.22 : .94 - .05 * joints.length
      pad(bone,0,span/2,0,r,span/2+.36,r)
      joints.push({bone, length:span})
      parent = bone
    }
    return {base,joints}
  })
  const cradle = new T.Group()
  function pose(hand, elbow, curl, point = 0, toss = 0) {
    root.position.copy(hand)
    const axis = hand.clone().sub(elbow).normalize()
    root.quaternion.setFromUnitVectors(up, axis)
    root.rotateY(.72 - .9 * curl)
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
      joints.forEach(({bone},j) => {
        bone.rotation.x = thumb ? .38 + bend*.65 : .08 + bend * (j === 1 ? 1.25 : j === 2 ? .64 : 1)
      })
    })
    return axis.multiplyScalar(-3.6*root.scale.y).add(root.position)
  }
  return {root,pose}
}
