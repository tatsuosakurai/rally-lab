/* global THREE, frame, render, turnWrist, guideGripElbow, guideFreeElbow, createRacketFrame, createRacketGrip, createFreeHand, createAthleteBody, createPlayerHead, createPlayerShoe */
'use strict'

function tennisBallGeometry(T) {
  const geometry = new T.SphereGeometry(1, 96, 64)
  const vertices = geometry.attributes.position
  const colors = vertices.clone()
  // 極で模様が途切れないよう、球面上の一本の閉曲線から縫い目までの距離を求める。
  const seam = Array.from({ length: 160 }, (_, i) => {
    const t = i * Math.PI / 80
    return new T.Vector3(
      .75 * Math.cos(t) + .25 * Math.cos(3 * t),
      .75 * Math.sin(t) - .25 * Math.sin(3 * t),
      Math.sqrt(.75) * Math.sin(2 * t)
    )
  })
  const felt = new T.Color(0xe0ff14), groove = new T.Color(0x719500), thread = new T.Color(0xffffff)
  const v = new T.Vector3()
  for (let i = 0; i < vertices.count; i++) {
    v.fromBufferAttribute(vertices, i)
    let distance = Infinity
    for (const p of seam) distance = Math.min(distance, v.distanceToSquared(p))
    const color = distance < .085 ** 2 ? thread : distance < .135 ** 2 ? groove : felt
    colors.setXYZ(i, color.r, color.g, color.b)
  }
  geometry.setAttribute('color', colors)
  return geometry
}

// コートの縦横をそのまま使う。1m はシミュレーターの32単位。
function createCourt3D(canvas, svg) {
  const T = THREE
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  scene.background = new T.Color(0x102946)
  scene.fog = new T.Fog(0x112943, 940, 1930)
  const camera = new T.PerspectiveCamera(33, 900 / 500, 3, 3400)
  const wide = new T.PerspectiveCamera()
  const ray = new T.Raycaster()
  const ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const point = new T.Vector3()
  const world = ([x, y], z = 0) => point.set(y - 250, z, 450 - x)
  function project(q, height = 0) {
    const v = world(q, height).project(camera)
    return [450 * (1 + v.x), 250 * (1 - v.y)]
  }
  function unproject(x, y) {
    ray.setFromCamera({ x: x / 450 - 1, y: 1 - y / 250 }, camera)
    const v = ray.ray.intersectPlane(ground, point)
    return v ? [450 - v.z, v.x + 250] : null
  }

  scene.add(new T.HemisphereLight(0xffffff, 0xa0c3de, 1.85))
  const sun = new T.DirectionalLight(0xfff2d9, 2.15)
  sun.position.set(-310, 690, 275)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -560, right: 560, top: 560, bottom: -560, near: 1, far: 1650 })
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = .45
  sun.shadow.bias = -.00025
  scene.add(sun)

  const materials = new Map()
  function paint(color) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: .85 }))
    return materials.get(color)
  }
  const box = new T.BoxGeometry()
  const sphere = new T.SphereGeometry(1, 16, 12)
  function mesh(parent, shape, color, size, position) {
    const obj = new T.Mesh(shape, typeof color === 'number' ? paint(color) : color)
    obj.scale.set(...size)
    obj.position.set(...position)
    obj.castShadow = parent !== scene
    obj.receiveShadow = true
    parent.add(obj)
    return obj
  }
  const block = (size, position, color) => mesh(scene, box, color, size, position)
  const white = 0xf3fffc
  block([2500, 4, 2500], [0, -2.4, 0], 0x16534b)
  for (let i = 0; i < 10; i++) block([352, .4, 76], [0, -.2, -342 + i * 76], i % 2 ? 0x21865e : 0x248f64)
  for (const side of [-1, 1]) {
    for (const lateral of [132, 176]) block([2.2, .25, 760], [side * lateral, .1, 0], white)
    block([354, .25, 3], [0, .1, side * 380], white)
    block([264, .25, 2], [0, .1, side * 205], white)
    block([2, .25, 7], [0, .1, side * 376], white)
    block([1300, 110, 8], [0, 55, side * 625], 0x102944)
    block([8, 110, 1250], [side * 650, 55, 0], 0x102944)
    block([1300, 3, 9], [0, 90, side * 625], 0x259f98)
    block([9, 3, 1250], [side * 650, 90, 0], 0x259f98)
    block([5, 37, 5], [side * 204, 18, 0], 0x112438)
    const tape = block([204, 2.4, 2], [side * 102, 31.5, 0], white)
    tape.rotation.z = side * Math.atan(5 / 204)
  }
  block([2, .25, 410], [0, .1, 0], white)
  const net = []
  for (let x = -204; x <= 204; x += 5) net.push(new T.Vector3(x, 0, 0), new T.Vector3(x, 29 + Math.abs(x) / 41, 0))
  for (let y = 3; y <= 29; y += 4) net.push(new T.Vector3(-204, y, 0), new T.Vector3(204, y, 0))
  scene.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(net), new T.LineBasicMaterial({
    color: 0x081932, transparent: true, opacity: .62, depthWrite: false
  })))

  const playerScale = .32
  const racketFrame = createRacketFrame(T, 15 / playerScale, true)
  racketFrame.scale.setScalar(playerScale)
  function athlete(i) {
    const body = new T.Group()
    scene.add(body)
    const skin = [0xd18658, 0xffc38b, 0xb36a46, 0xf5ac74][i]
    const kit = i < 2 ? 0x1371ef : 0xff661f
    const navy = 0x11223d
    const appearance = {skin,kit,navy,white,compact:true,scale:playerScale}
    const updateBody = createAthleteBody(T,body,appearance)
    const {head,look} = createPlayerHead(T,body,mesh,appearance)
    head.scale.setScalar(appearance.scale)
    const frame = racketFrame.clone()
    body.add(frame)
    const handle = createRacketGrip(T, skin, true)
    handle.root.scale.setScalar(playerScale)
    body.add(handle.root)
    const free = createFreeHand(T,skin,true)
    free.root.scale.setScalar(playerScale)
    body.add(free.root)
    const shoes = [-1,1].map(() => createPlayerShoe(T,body,mesh,appearance).shoe)
    const V = point => new T.Vector3(...point)
    return ({players,poses,position,height}) => {
      const {hip:hips,shoulders,head:face,turn,limbs,racket,grip,two,high,action,focus,strike} = poses[i]
      body.position.copy(world(players[i]))
      body.rotation.y = i < 2 ? 0 : Math.PI
      head.position.fromArray(face)
      head.position.y = shoulders[1]+17*playerScale
      const dir = i < 2 ? 1 : -1
      const aim = V([dir*(position[1]-players[i][1]),height,dir*(players[i][0]-position[0])])
        .lerp(V(focus),strike).sub(head.position)
      const yaw = Math.atan2(-aim.x, Math.max(6,-aim.z))
      const pitch = Math.atan2(aim.y, Math.max(5,Math.hypot(aim.x,aim.z)))
      head.rotation.set(pitch*.76,yaw*.78,(action?.tilt || 0)*.22,'YXZ')
      look(yaw*.22,pitch*.24)
      const joints = limbs.map(({thigh,knee,ankle,toe,pitch,shoulder,elbow,wrist},j) => {
        shoes[j].position.fromArray(ankle)
        shoes[j].rotation.set(pitch,toe,0,'YXZ')
        return {thigh:V(thigh),knee:V(knee),ankle:V(ankle),shoulder:V(shoulder),elbow:V(elbow),wrist:V(wrist)}
      })
      const hand = V(limbs[1].wrist)
      frame.position.fromArray(racket)
      const shaft = V(racket).sub(hand).normalize()
      if (high) {
        frame.rotation.set(Math.atan2(shaft.z,shaft.y),0,-Math.asin(Math.max(-1,Math.min(1,shaft.x))),'XYZ')
      } else {
        frame.rotation.set(Math.atan2(-Math.hypot(shaft.x,shaft.z),shaft.y),-Math.atan2(shaft.x,-shaft.z),0,'YXZ')
        frame.rotateY(-Math.PI/2)
      }
      if (action?.wrist) {
        const span = hand.distanceTo(frame.position)
        hand.add(turnWrist(T,frame.quaternion,grip,action.wrist,playerScale))
        frame.position.set(0,span,0).applyQuaternion(frame.quaternion).add(hand)
      }
      handle.root.quaternion.copy(frame.quaternion)
      handle.root.position.copy(hand)
      handle.setGrip(grip,two,action?.squeeze)
      free.root.visible = !two
      joints[1].elbowBias = handle.elbowBias(false,grip,two,high ? 'serve' : null,turn)
      if (two) joints[0].elbowBias = handle.elbowBias(true,grip,two,high ? 'serve' : null,turn)
      joints[1].wrist = handle.wristPosition(false)
      joints[0].wrist = two ? handle.wristPosition(true)
        : free.pose(joints[0].wrist,joints[0].elbow,action?.curl ?? .5,0,0,high ? null : handle.root,action?.reach)
      if (two) joints.forEach(({shoulder,wrist,elbow},side)=>{
        const mid = shoulder.clone().lerp(wrist,.5)
        const guide = guideGripElbow(T,elbow.clone().sub(mid),frame.quaternion,side===0)
        elbow.copy(mid).addScaledVector(guide,18*playerScale)
      })
      if (!two && !high && action)
        joints[0].elbow = guideFreeElbow(T,joints[0].elbow,frame.quaternion,action.reach,playerScale)
      updateBody({hip:V(hips),chest:V(shoulders),neck:head.position,turn,hips:poses[i].hips,tilt:action?.tilt || 0,limbs:joints})
    }
  }
  const actors = [0, 1, 2, 3].map(athlete)
  const ball = mesh(scene, tennisBallGeometry(T), new T.MeshStandardMaterial({
    vertexColors: true, roughness: .66, fog: false
  }), [1, 1, 1], [0, 0, 0])
  ball.castShadow = true
  const shadow = mesh(scene, sphere, new T.MeshBasicMaterial({
    color: 0x041f21, transparent: true, depthWrite: false
  }), [1, .12, 1], [0, .6, 0])
  const axis = new T.Vector3()
  let pixelsPerUnit
  function updateBall({ position, height, moving, origin, elapsed, ready, atContact }) {
    const [x, y] = position
    ball.position.copy(world(position, height))
    const depth = Math.max(camera.near, -point.copy(ball.position).applyMatrix4(camera.matrixWorldInverse).z)
    const scale = 250 * camera.projectionMatrix.elements[5] / depth
    // 全体表示で奥・ネット・手前が約7・11・17pxになるよう、遠近による差を少し抑える。
    const diameterPx = Math.min(24, Math.max(6, 9.7 * scale ** .84))
    const radius = diameterPx / (2 * pixelsPerUnit * scale)
    ball.scale.setScalar(radius)
    ball.position.y = atContact ? height : Math.max(radius + .3, height)
    // 追尾視点で選手の頭に打点が隠れるため、打つ前だけ球を手前に描く。
    ball.renderOrder = ready ? 1 : 0
    ball.material.depthTest = !ready
    axis.set(origin[0] - x, 0, origin[1] - y)
    if (axis.lengthSq() < .001) axis.set(1, 0, 0)
    ball.quaternion.setFromAxisAngle(axis.normalize(), moving ? elapsed * 9 : 0)
    ball.rotateY(.7)
    ball.rotateZ(.45)
    shadow.position.set(ball.position.x, .6, ball.position.z)
    shadow.scale.set(radius, .12, radius)
    shadow.material.opacity = .5 / (1 + height / 65)
    return { center: project(position, ball.position.y), radius: radius * scale }
  }

  function draw(data, settings) {
    const { miss } = data
    const { angle, pitch, zoom, follow } = settings
    const yaw = angle * Math.PI / 180, elevation = pitch * Math.PI / 180
    const focus = data.focus
    const center = new T.Vector3(follow ? (focus[1] - 250) * .76 : 0, 16,
      follow ? 450 - focus[0] - 105 : 155 * Math.cos(yaw))
    const dist = (follow ? 375 : 635) + Math.abs(Math.sin(yaw)) * 215 + Math.max(0, pitch - 20) * 10
    camera.position.set(Math.sin(yaw) * Math.cos(elevation), Math.sin(elevation), Math.cos(yaw) * Math.cos(elevation))
      .multiplyScalar(dist).add(center)
    camera.lookAt(center)
    camera.zoom = zoom * (miss ? .87 : 1)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    actors.forEach(update => update(data))
    const projectedBall = updateBall(data)
    paintScene()
    return projectedBall
  }
  // SVGの基準枠を保ち、横長の画面では左右にコートの外側も描く。
  function paintScene() {
    wide.copy(camera)
    wide.aspect = canvas.width / canvas.height
    wide.updateProjectionMatrix()
    renderer.render(scene, wide)
  }
  function resize() {
    const width = svg.clientWidth, height = Math.min(width / 1.8, svg.clientHeight)
    if (!width || !height) return
    pixelsPerUnit = height / 500
    canvas.style.width = width + 'px'
    canvas.style.height = height + 'px'
    const pixels = Math.min(1800, Math.round(width * window.devicePixelRatio))
    renderer.setSize(pixels, Math.round(pixels * height / width), false)
    // 画面の回転時には球とSVGの弾道マスクを同じ倍率で描き直す。
    if (!canvas.hidden) render(...frame)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(svg)
  resize()
  return { draw, project, unproject }
}
