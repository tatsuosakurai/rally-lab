/* global playerSurface */
'use strict'

function pelvisPose({hip,hips}) {
  return {center:hip,yaw:hips,roll:0,pitch:0}
}

function ribcagePose({chest,turn,tilt},pelvis) {
  const hip = pelvis.center
  const depth = (hip.x-chest.x)*Math.sin(turn)+(hip.z-chest.z)*Math.cos(turn)
  return {center:chest,yaw:turn,roll:tilt,pitch:Math.atan2(depth,chest.y-hip.y)*.65}
}

function createAthleteTorso(T,part,{n,scale,kit,navy}) {
  const axis = new T.Vector3()
  const shoulders = [new T.Vector3(),new T.Vector3()]
  const blades = [new T.Vector3(),new T.Vector3()]
  function shoulderLine({limbs,chest,turn,tilt}) {
    limbs.forEach(({shoulder,wrist,fixedShoulder},i) => {
      if (fixedShoulder) {
        shoulders[i].copy(shoulder)
        const half = (i ? 19 : -19)*scale
        const rest = axis.set(Math.cos(turn),Math.sin(tilt),-Math.sin(turn)).multiplyScalar(half)
        blades[i].subVectors(shoulder,chest).sub(rest)
        return
      }
      const socket = shoulders[i].subVectors(shoulder,chest).setLength(19*scale).add(chest)
      const shift = blades[i].subVectors(wrist,socket)
      shift.x *= .075
      shift.z *= .085
      shift.y = Math.max(-1.4*scale,shift.y*.11)
      socket.add(shift)
      // 高い打点で腕だけが伸びないよう、届かない分を肩甲骨の移動で補う。
      axis.subVectors(wrist,socket)
      const extra = Math.min(4*scale,axis.length()-55*scale)
      if (extra>0) {
        axis.setLength(extra)
        socket.add(axis)
        shift.add(axis)
      }
    })
  }

  const center = new T.Vector3(), lateral = new T.Vector3(), back = new T.Vector3()
  function section(pelvis,ribs,t) {
    const u = Math.min(1,Math.max(0,(t-.15)/.61))
    const blend = u*u*(3-2*u)
    const twist = ribs.yaw-pelvis.yaw
    const yaw = pelvis.yaw+Math.atan2(Math.sin(twist),Math.cos(twist))*blend
    const roll = ribs.roll*blend, pitch = ribs.pitch*blend
    const c = Math.cos(yaw), s = Math.sin(yaw)
    const cr = Math.cos(roll), sr = Math.sin(roll)
    const cp = Math.cos(pitch), sp = Math.sin(pitch)
    // 高さだけ傾けると肩幅が伸びる。胸の横軸と奥行きの軸を一緒に回す。
    lateral.set(c*cr,sr,-s*cr)
    back.set(s*cp-c*sr*sp,cr*sp,c*cp+s*sr*sp)
    center.lerpVectors(pelvis.center,ribs.center,t)
    if (t>0 && t<1) center.addScaledVector(back,-Math.sin(2*Math.PI*t)*1.35*scale)
  }

  function garment(name,color,rows) {
    const shape = playerSurface(T,rows.map(([u,w,d])=>[u,w,d,0]),n)
    const obj = part(shape,color)
    obj.name = name
    obj.frustumCulled = false
    const vertices = shape.attributes.position, base = vertices.clone()
    const point = new T.Vector3()
    return (pelvis,ribs) => {
      for(let j=0;j<rows.length;j++) {
        const [t] = rows[j]
        section(pelvis,ribs,t)
        const shoulderWeight = Math.max(0,1-Math.abs(t-1)/.23)
        for(let k=j*n;k<(j+1)*n;k++) {
          const x = base.getX(k)*scale, z = base.getZ(k)*scale
          point.copy(center).addScaledVector(lateral,x).addScaledVector(back,z)
          point.addScaledVector(blades[x<0?0:1],shoulderWeight*Math.abs(x)/(21*scale))
          point.y -= Math.max(0,t-1.04)*Math.max(0,-z)*1.65
          vertices.setXYZ(k,point.x,point.y,point.z)
        }
      }
      vertices.needsUpdate = true
      shape.computeVertexNormals()
    }
  }
  const waist = [.105,17.8,12.25], neck = [1.14,10.5,7.7]
  const jersey = garment('jersey',kit,[
    waist,[.15,18.1,12.5],[.19,17.6,12],[.32,15.9,10.8],[.46,15.8,11],[.6,17.3,12],
    [.76,19.2,12.6],[.87,20.7,12.65],[.98,21.2,11.5],[1.065,20.4,10],[1.115,17.8,8.9],neck
  ])
  const collar = garment('collar',navy,[neck,[1.154,9,7.1],[1.175,7.1,6.25],[1.163,4.2,4.2]])
  const shorts = garment('shorts',navy,[
    [-.205,6.5,6],[-.15,15,11.4],[-.04,18.6,13.2],[.075,17.8,12.4],waist
  ])
  return pose => {
    const pelvis = pelvisPose(pose)
    const ribs = ribcagePose(pose,pelvis)
    shoulderLine(pose)
    shorts(pelvis,ribs)
    jersey(pelvis,ribs)
    collar(pelvis,ribs)
    return shoulders
  }
}
