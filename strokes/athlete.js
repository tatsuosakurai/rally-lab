/* global playerSurface */
'use strict'

function createAthleteBody(T,parent,{skin,kit,navy,white,scale=1,compact=false}) {
  const n = compact ? 10 : 20
  const up = new T.Vector3(0,1,0)
  const axis = new T.Vector3()
  const materials = new Map()
  function part(geometry,color) {
    if (!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.84}))
    const obj = new T.Mesh(geometry,materials.get(color))
    obj.castShadow = compact
    obj.receiveShadow = true
    parent.add(obj)
    return obj
  }
  const sphere = new T.SphereGeometry(1,n,n/2)
  function joint(color,width,height,depth) {
    const obj = part(sphere,color)
    obj.scale.set(width*scale,height*scale,depth*scale)
    return obj
  }

  // 長さだけを関節間に合わせる。腕を曲げても袖口や手首の太さを変えない。
  function segment(color,rows) {
    const shape = playerSurface(T,rows.map(([u,w,d=w])=>[u,w,d,0]),n)
    const obj = part(shape,color)
    return (a,b) => {
      axis.subVectors(b,a)
      obj.position.copy(a)
      obj.scale.set(scale,Math.max(axis.length(),.001),scale)
      obj.quaternion.setFromUnitVectors(up,axis.normalize())
    }
  }

  // 各断面を骨盤と肩の間で回し、横を向いたときにもウエストと胸の向きを分ける。
  function shirt(color,rows) {
    const shape = playerSurface(T,rows.map(([u,w,d])=>[u,w,d,0]),n)
    const obj = part(shape,color)
    obj.frustumCulled = false
    const vertices = shape.attributes.position
    const base = vertices.clone()
    return ({hip,chest,turn,hips,tilt,limbs}) => {
      const span = limbs[0].shoulder.distanceTo(limbs[1].shoulder)/(46*scale)
      for(let j=0;j<rows.length;j++) {
        const [t,,,blend] = rows[j]
        const a = hips+(turn-hips)*blend
        const c = Math.cos(a), s = Math.sin(a)
        const lean = tilt*blend
        const midX = hip.x+(chest.x-hip.x)*t
        const midY = hip.y+(chest.y-hip.y)*t
        const midZ = hip.z+(chest.z-hip.z)*t
        for(let k=j*n;k<(j+1)*n;k++) {
          const x = base.getX(k)*scale*(1+(span-1)*blend*.48)
          const z = base.getZ(k)*scale
          vertices.setXYZ(k,midX+x*c+z*s,midY+x*lean,midZ+z*c-x*s)
        }
      }
      vertices.needsUpdate = true
      shape.computeVertexNormals()
    }
  }
  const torso = shirt(kit,[
    [.105,17.8,12.25,0],[.17,18,12,0],[.23,16.9,11.2,.08],
    [.36,15.9,10.6,.24],[.53,16.7,11.5,.5],[.72,19,12.4,.8],[.84,20.4,12.7,.94],
    [.97,22.8,10.8,1],[1.055,21,9.1,1],[1.108,14.8,8.4,1],[1.14,10.5,7.7,1]
  ])
  const collar = shirt(navy,[[1.14,10.5,7.7,1],[1.154,9,7.1,1],[1.175,7.1,6.25,1],[1.163,4.2,4.2,1]])
  const shorts = shirt(navy,[
    [-.205,8,6.5,0],[-.14,15.8,11.3,0],[-.02,18.4,12.7,0],
    [.075,17.8,12.4,0],[.105,17.8,12.25,0]
  ])
  const neckLine = segment(skin,[[.09,6.6,6],[.4,5.7,5.4],[.7,5.1,5],[1.13,5.4,5.4]])
  function limb() {
    const socket = new T.Vector3()
    const sleeve = segment(kit,[[-.2,0],[-.17,3.65],[-.09,6.2],[.045,7.05],[.18,7.15],[.37,6.68],[.44,6.22]])
    const cuff = segment(white,[[.44,6.22],[.477,6.2],[.48,5.2]])
    const arm = segment(skin,[[.34,5.45],[.54,5.65],[.66,5.6],[.79,4.6],[.94,3.9],[1.02,3.7]])
    const elbowCap = joint(skin,3.82,3.84,3.82)
    const forearm = segment(skin,[[-.02,3.75],[.09,4.35],[.23,4.6],[.39,4.2],[.67,3.2],[.92,2.65],[1.07,2.7]])
    const wristband = segment(white,[[.72,3.36],[.75,3.45],[.89,3.19],[.91,2.85]])
    const trouser = segment(navy,[[-.135,6],[-.06,9.4],[.08,10.7],[.31,11.1],[.47,10.7],[.50,10.6]])
    const trim = segment(kit,[[.5,10.6],[.517,10.52],[.52,8.45]])
    const thigh = segment(skin,[[.34,9.5],[.49,9.15],[.59,8.5],[.74,7.3],[.88,5.8],[1.01,5.2]])
    const kneeCap = joint(skin,5.16,5.36,5.27)
    const calf = segment(skin,[[-.02,5.1],[.12,5.2],[.26,5.95],[.36,6.05],[.49,5.52],[.69,4.05],[.95,3.4],[1,3.5]])
    const sock = segment(white,[[.62,4.55],[.64,4.95],[.71,4.78],[.9,3.9],[1.025,4.18]])
    const stripe = segment(kit,[[.66,5],[.692,4.91]])
    return (l,chest) => {
      const {shoulder,elbow,wrist,thigh:hip,knee,ankle} = l
      // 肩関節の内側まで袖を延ばし、腕を上げても胸元に隙間を作らない。
      socket.copy(shoulder).lerp(chest,.19)
      sleeve(socket,elbow)
      cuff(socket,elbow)
      arm(socket,elbow)
      elbowCap.position.copy(elbow)
      forearm(elbow,wrist)
      wristband(elbow,wrist)
      trouser(hip,knee)
      trim(hip,knee)
      thigh(hip,knee)
      kneeCap.position.copy(knee)
      calf(knee,ankle)
      sock(knee,ankle)
      stripe(knee,ankle)
    }
  }
  const sides = [limb(),limb()]
  return pose => {
    torso(pose)
    collar(pose)
    shorts(pose)
    neckLine(pose.chest,pose.neck)
    sides.forEach((draw,i)=>draw(pose.limbs[i],pose.chest))
  }
}
