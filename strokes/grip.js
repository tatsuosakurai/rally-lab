'use strict'

// 柄の中心を原点、ヘッド方向を +Y、面の法線を +Z とする。利き手はモデル全体で反転する。
function createRacketGrip(T, skin, compact = false, preview = false) {
  const root = new T.Group()
  const V = (x,y,z) => new T.Vector3(x,y,z)
  const sphere = new T.SphereGeometry(1, compact ? 8 : 16, compact ? 6 : 12)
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
  const up = V(0,1,0)
  function digit(parent, points, radius) {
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
      part(palm,sphere,skin,[2.85,3.7,1.65],[.4,0,2.35])
      part(palm,sphere,skin,[1.6,2.8,2.4],[-2.5,.25,-1])
    } else {
      if (preview) {
        const start = V(2,-1,-2.9), end = V(7,-4,-9)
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
  function setGrip(grip, two) {
    const angle = ({back:0,continental:1,eastern:2,semi:3})[grip] * Math.PI/4
    main.rotation.y = mark.rotation.y = angle
    support.rotation.y = -Math.PI/2
    support.visible = two
  }
  return { root, setGrip }
}
