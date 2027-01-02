'use strict'

// 水平断面の高さ、半幅、奥行きの半径、奥行きの中心。正面は -Z。
function playerSurface(T, profile, segments) {
  const vertices = [], indices = []
  for (const [y,width,depth,z] of profile) {
    const start = vertices.length
    for (let j=0; j<segments; j++) {
      const a = j*2*Math.PI/segments
      vertices.push(new T.Vector3(Math.sin(a)*width,y,z-Math.cos(a)*depth))
      if (start) {
        const i = start+j, k = start+(j+1)%segments
        indices.push(i-segments,i,k, i-segments,k,k-segments)
      }
    }
  }
  const shape = new T.BufferGeometry().setFromPoints(vertices)
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return shape
}

function createPlayerHead(T,parent,mesh,{skin,navy,white,kit,compact=false}) {
  const head = new T.Group()
  parent.add(head)
  const n = compact ? 12 : 24
  const sphere = new T.SphereGeometry(1,n,n/2)
  const oval = (color,size,pos) => mesh(head,sphere,color,size,pos)
  function profile(color,rows) {
    return mesh(head,playerSurface(T,rows,n),color,[1,1,1],[0,0,0])
  }
  // 顎から耳の下を経て後頭部へ。回転軸は首の上端に置く。
  profile(skin,[
    [-6,.1,.1,-5.2],[-5.5,3,3.5,-5],[-3.5,5.1,5,-3.8],[-1,6.6,7.2,-1.7],
    [2,7.5,8.6,-.6],[4.2,7.8,9.1,-.2],[6.1,7.65,9.15,0],[7.7,7.8,9.55,0],
    [11,7.9,9.3,.3],[14,7,8,.8],[16,4.8,6,.7],[17,0,0,0]
  ])
  const hair = 0x241c24
  oval(hair,[7.8,8.5,6.5],[0,6.4,3.65])
  profile(hair,[[9,8.2,9.9,0],[13,8.35,10.15,.3],[15.8,7.1,9,.6],[17.6,4.8,5.7,.8],[18.3,0,0,.8]])
  const band = profile(white,[[8.6,8.4,10.2,0],[9,8.6,10.5,0],[11,8.65,10.55,0],[11.4,8.45,10.25,0]])
  band.rotation.x = .06
  oval(kit,[1.5,.42,.2],[0,10.6,-9.95])
  const nose = oval(skin,[1.03,2.55,1.35],[0,3.7,-9.12])
  nose.rotation.x = .32
  oval(0x723c32,[2.05,.27,.34],[0,-1.33,-8.88])
  const pupils = []
  for (const s of [-1,1]) {
    oval(skin,[1.18,2.12,1.28],[7.65*s,3.4,.05])
    if (!compact) {
      oval(hair,[1.05,2.75,2],[s*7.1,7.2,-.8])
      oval(hair,[3.6,1.8,4.6],[s*3.4,15.2,-5]).rotation.z = -.22
    }
    const x = 3.38*s
    const brow = oval(hair,[1.94,.33,.45],[x,7.35,-8.68])
    brow.rotation.y = -.44*s
    brow.rotation.z = .12*s
    const eye = new T.Group()
    eye.position.set(x,5.35,-8.18)
    head.add(eye)
    mesh(eye,sphere,white,[1.54,.7,.82],[0,0,0]).rotation.y = -.41*s
    const pupil = new T.Group()
    eye.add(pupil)
    mesh(pupil,sphere,navy,[.72,.72,.45],[0,0,-.86])
    if (!compact) mesh(pupil,sphere,white,[.19,.19,.13],[.18,.24,-1.28])
    pupils.push(pupil)
  }
  return {head,look(x,y) {
    for (const pupil of pupils) pupil.rotation.set(y,x,0,'YXZ')
  }}
}

function createPlayerShoe(T,parent,mesh,{white,navy,kit,compact=false}) {
  const shoe = new T.Group()
  parent.add(shoe)
  const n = compact ? 10 : 20
  // 靴底は接地計算と同じ楕円体。甲と履き口はかかと側に寄せる。
  const sole = mesh(shoe,new T.SphereGeometry(1,n,n/2),white,
    compact ? [2.06,2,5.4] : [6.35,3,15], compact ? [0,0,-2] : [0,-5,-5])
  const upper = mesh(shoe,playerSurface(T,[
    [-5.3,5.9,14,-5.2],[-3.8,6.15,14.35,-5.3],[-2,6,13.6,-5],
    [-.8,5.7,12.65,-4.8],[1,5.4,10,-2.9],[3.5,4.95,7.3,-.7],[5.4,4.9,5.9,.4],[5.7,3,4,.5]
  ],n),white,[1,1,1],[0,0,0])
  if (compact) {
    upper.scale.set(.32,.28,.34)
    upper.position.y = 1.3
  } else {
    const box = new T.BoxGeometry()
    const dark = mesh(shoe,box,navy,[7.5,.8,1.4],[0,3.2,5.85])
    for (const s of [-1,1]) {
      const accent = mesh(shoe,box,kit,[.7,1.45,7.5],[s*5.84,-1.85,-5.2])
      accent.rotation.x = .28
    }
    for (let j=0;j<4;j++) {
      const lace = mesh(shoe,box,kit,[6.8,.54,.83],[0,3.85-.91*j,-6.9-1.93*j])
      lace.rotation.y = j%2 ? .13 : -.13
    }
    return {shoe,load(on) { upper.material = on ? sole.material : dark.material }}
  }
  return {shoe}
}
