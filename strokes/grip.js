/* global upperGripAngle, wristGuide, gripAngle, turnWrist, createGripHand */
'use strict'

// 柄の中心を原点、ヘッド方向を +Y、面の法線を +Z とする。利き手はモデル全体で反転する。
function createRacketGrip(T, skin, compact = false, preview = false) {
  const root = new T.Group()
  const V = (x,y,z) => new T.Vector3(x,y,z)
  const cylinder = new T.CylinderGeometry(1,1,1,compact ? 6 : 12)
  const octagon = new T.CylinderGeometry(1,1,1,8,1,false,Math.PI/8)
  const colors = new Map()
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
  const lower = createGripHand(T,skin,compact,preview,part,false)
  const upper = createGripHand(T,skin,compact,preview,part,true)
  const {palm:main} = lower
  const support = upper.palm
  const fingers = [...lower.fingers,...upper.fingers]
  root.add(main,support)
  function setGrip(grip, two, squeeze = 1) {
    for (const bend of fingers) bend(squeeze)
    const angle = gripAngle(grip)
    main.rotation.y = mark.rotation.y = angle
    support.rotation.y = upperGripAngle
    support.visible = two
  }
  // 柄の軸を手首とみなすと、握りを変えても前腕が同じ場所に刺さってしまう。
  function wristPosition(left) {
    const palm = left ? support : main
    return (left ? upper : lower).heel.clone().multiply(palm.scale).applyQuaternion(palm.quaternion).add(palm.position)
      .multiply(root.scale).applyQuaternion(root.quaternion).add(root.position)
  }
  function handFrame(left) {
    const {heel,palm} = left ? upper : lower
    const axis = heel.clone().sub(V(3.55,.06,0)).multiply(palm.scale)
      .applyQuaternion(palm.quaternion).applyQuaternion(root.quaternion).normalize()
    const normal = V(1,0,0).applyQuaternion(palm.quaternion).applyQuaternion(root.quaternion)
    normal.addScaledVector(axis,-normal.dot(axis)).normalize()
    return {axis,normal,across:axis.clone().cross(normal)}
  }
  function elbowBias(grip,stroke,turn) {
    return wristGuide(handFrame(false).axis,grip,stroke,turn)
  }
  function showWrist(grip,two,action,forearms) {
    setGrip(grip,two,action.squeeze)
    root.quaternion.identity()
    root.position.copy(turnWrist(T,root.quaternion,grip,action.wrist))
    // 拡大時も全身の逆運動学で決まった前腕を柄の座標系に戻して使う。
    function align({forearm,palm,heel},direction) {
      const axis = direction
        ? direction.clone().applyQuaternion(palm.quaternion.clone().invert()).multiply(palm.scale)
        : heel.clone().sub(V(3.55,.06,0))
      forearm.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize())
    }
    align(lower,forearms?.[1])
    if (two) align(upper,forearms?.[0])
  }
  return { root, setGrip, wristPosition, handFrame, elbowBias, showWrist }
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
  function tube(path, rx, rz, material, closed = false, name = '') {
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
    const tubeMesh = new T.Mesh(shape,material)
    tubeMesh.name = name
    root.add(tubeMesh)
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
  }),width,depth,lime,false,'throat')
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
