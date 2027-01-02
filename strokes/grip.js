'use strict'

// 柄の中心を原点、ヘッド方向を +Y、面の法線を +Z とする。利き手はモデル全体で反転する。
function createRacketGrip(T, skin, compact = false, preview = false) {
  const root = new T.Group()
  const V = (x,y,z) => new T.Vector3(x,y,z)
  const sphere = new T.SphereGeometry(1, compact ? 8 : 16, compact ? 6 : 12)
  const cylinder = new T.CylinderGeometry(1,1,1,compact ? 6 : 12)
  const octagon = new T.CylinderGeometry(1,1,1,8,1,false,Math.PI/8)
  const colors = new Map()
  const heel = V(2,-1,-2.9)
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
  const knuckles = []
  function digit(parent, points, radius) {
    const pivot = new T.Group()
    pivot.position.set(...points[0])
    parent.add(pivot)
    const segments = new T.Group()
    segments.position.copy(pivot.position).negate()
    pivot.add(segments)
    knuckles.push({ pivot, thumb: points.length === 4 })
    parent = segments
    let prev
    for (const xyz of points) {
      const point = V(...xyz)
      part(parent,sphere,skin,[radius,radius,radius],xyz)
      if (prev) {
        const middle = prev.clone().lerp(point,.5)
        const bone = part(parent,cylinder,skin,[radius,prev.distanceTo(point),radius],middle.toArray())
        bone.quaternion.setFromUnitVectors(up,point.clone().sub(prev).normalize())
      }
      prev = point
      radius *= .94
    }
  }
  function hand(left) {
    const palm = new T.Group()
    root.add(palm)
    if (left) {
      palm.position.y = 9
      palm.scale.z = -1
    }
    part(palm,sphere,skin,[2.2,4.25,2.7],[2.8,-.25,-1.65]).rotation.y = .65
    part(palm,sphere,skin,[2.6,3.1,2.1],[1.45,-.85,-3.1])
    if (compact) {
      for (let i=0; i<4; i++) {
        const pivot = part(palm,sphere,skin,[3,1,1.42],[.4,3-2*i,2.35])
        knuckles.push({pivot, thumb:false})
      }
      const thumb = part(palm,sphere,skin,[1.6,2.8,2.4],[-2.5,.25,-1])
      knuckles.push({pivot:thumb, thumb:true})
    } else {
      if (preview) {
        const start = heel, end = V(7,-4,-9)
        const wrist = part(palm,new T.CylinderGeometry(2.72,2.21,start.distanceTo(end),24),skin,[1,1,1],start.clone().lerp(end,.5).toArray())
        wrist.quaternion.setFromUnitVectors(up,end.clone().sub(start).normalize())
        const cuff = part(palm,cylinder,0x19c4cc,[2.86,1.7,2.86],end.toArray())
        cuff.quaternion.copy(wrist.quaternion)
      }
      for (let i=0; i<4; i++) {
        const y = 3.12 - 1.94*i
        const reach = [1.6,2.05,1.8,1.02][i]
        digit(palm,[[3.24,y,0],[2.04,y+.12,2.43],[-.6,y-.23,3.02],[-2.6,y-.68,reach],[-2.85,y-.88,reach-1.54]],i === 3 ? .88 : .99)
      }
      digit(palm,[[1.6,-1.8,-3.2],[-1.36,-.95,-3.18],[-3.32,.6,-1.72],[-3.72,1.7,.05]],1.23)
      if (preview) {
        part(palm,sphere,0xffc796,[.16,.67,.53],[-4.71,1.55,-.08]).rotation.x = .85
        if (!left) part(palm,sphere,0xdcff42,[.44,.44,.44],[3.43,4,0])
      }
    }
    return palm
  }
  const main = hand(false), support = hand(true)
  function setGrip(grip, two, squeeze = 1) {
    for (const {pivot, thumb} of knuckles)
      pivot.rotation.y = (thumb ? -.08 : .063) * (1 - squeeze)
    const angle = ({back:0,continental:1,eastern:2,semi:3})[grip] * Math.PI/4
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
  return { root, setGrip, wristPosition }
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
    root.add(base)
    base.position.set(thumb ? 3 : (1.5-i)*1.78,thumb ? -1.45 : 3.6,thumb ? .55 : 0)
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
  function pose(hand, elbow, curl, point = 0) {
    root.position.copy(hand)
    const axis = hand.clone().sub(elbow).normalize()
    root.quaternion.setFromUnitVectors(up, axis)
    root.rotateY(.72 - .9 * curl)
    fingers.forEach(({base,joints},i) => {
      const thumb = i === 4
      const bend = i === 0 ? curl * (1-point) : curl + point * .65
      base.rotation.z = thumb ? -.87 + .48*bend : (i-1.5)*(.16 - .12*bend)
      base.rotation.y = thumb ? -.45 : 0
      joints.forEach(({bone},j) => {
        bone.rotation.x = thumb ? .38 + bend*.65 : .08 + bend * (j === 1 ? 1.25 : j === 2 ? .64 : 1)
      })
    })
    return axis.multiplyScalar(-3.6*root.scale.y).add(hand)
  }
  return {root,pose}
}
