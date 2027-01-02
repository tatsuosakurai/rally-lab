/* global guideTwoHandElbow, playerSurface, createAthleteTorso */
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
  // 長さだけを関節間に合わせる。腕を曲げても袖口や手首の太さを変えない。
  function segment(color,rows,name='') {
    const shape = playerSurface(T,rows.map(([u,w,d=w])=>[u,w,d,0]),n)
    const obj = part(shape,color)
    obj.name = name
    return (a,b) => {
      axis.subVectors(b,a)
      obj.position.copy(a)
      obj.scale.set(scale,Math.max(axis.length(),.001),scale)
      obj.quaternion.setFromUnitVectors(up,axis.normalize())
    }
  }

  // 肘と膝は別の球で覆うと屈曲時に継ぎ目が出る。前後の骨と、その二等分線に断面を通す。
  // t=0,1,2 が付け根、関節、末端。奥行きの偏りは関節が突き出す側を正とする。
  function flexion(rows) {
    const count = compact ? 8 : 14
    const shape = playerSurface(T,rows.map(([t,r,d])=>[t,r,d,0]),count)
    part(shape,skin).frustumCulled = false
    const vertices = shape.attributes.position, base = vertices.clone()
    const first = new T.Vector3(), last = new T.Vector3(), side = new T.Vector3()
    const along = new T.Vector3(), outward = new T.Vector3(), center = new T.Vector3()
    const across = new T.Vector3()
    return (a,b,c,palm) => {
      first.subVectors(b,a).normalize()
      last.subVectors(c,b).normalize()
      side.crossVectors(first,last)
      const bend = side.length()
      if (bend < .0001) {
        side.set(1,0,0)
        if (Math.abs(first.x) > .9) side.set(0,0,1)
        side.addScaledVector(first,-first.dot(side))
      }
      side.normalize()
      if (palm) across.copy(palm.across).addScaledVector(last,-last.dot(palm.across)).normalize()
      for (let j=0;j<rows.length;j++) {
        const [t,width,depth,offset] = rows[j]
        if (t < 1) center.lerpVectors(a,b,t)
        else center.lerpVectors(b,c,t-1)
        along.lerpVectors(first,last,Math.max(0,Math.min(1,.5+(t-1)*3.8))).normalize()
        outward.crossVectors(along,side)
        // 曲げた外側の角を丸め、内側は肘・膝の近くで厚みを逃がす。
        const fold = Math.max(0,1-Math.abs(t-1)*7)*(.5-.5*first.dot(last))
        center.addScaledVector(outward,-fold*scale)
        center.addScaledVector(outward,offset*bend*scale)
        // 肘の曲げ面に断面を固定すると、掌を返しても手首の幅が肘と同じ向きに残る。
        const twist = palm ? Math.min(1,Math.max(0,(t-1.3)/.7)) : 0
        const ux = across.dot(side), uz = across.dot(outward)
        for (let k=j*count;k<(j+1)*count;k++) {
          let x = base.getX(k)*scale
          let z = -base.getZ(k)*scale*(base.getZ(k)>0 ? 1-.65*fold : 1)
          if (twist) {
            const radial = ux*x/width+uz*z/depth
            x += twist*(width-depth)*(ux*radial-x/width)
            z += twist*(width-depth)*uz*radial
          }
          vertices.setXYZ(k,center.x+x*side.x+z*outward.x,
            center.y+x*side.y+z*outward.y,center.z+x*side.z+z*outward.z)
        }
      }
      vertices.needsUpdate = true
      shape.computeVertexNormals()
    }
  }

  const updateTorso = createAthleteTorso(T,part,{n,scale,kit,navy})
  const neckLine = segment(skin,[[.18,7.3,6.7],[.45,6.1,5.6],[.68,5.1,4.9],[1.17,5.35,5.4]])
  function limb(side) {
    const sleeve = segment(kit,[[-.22,0],[-.185,3.8],[-.115,6.15],[.02,7.15],[.14,7.2],[.29,6.7],[.4,6.15]],'sleeve')
    const cuff = segment(white,[[.4,6.15],[.437,6.15],[.44,5.2]])
    const arm = flexion([
      [.32,5.35,5.45,0],[.49,5.3,5.8,-.35],[.61,5,5.65,-.5],[.77,4.2,4.65,-.22],
      [.88,3.8,3.9,0],[.95,3.7,3.65,.1],[1,3.65,3.6,.15],[1.05,3.8,3.8,.05],
      [1.14,4.15,4.2,-.2],[1.27,4.4,4.45,-.4],
      [1.45,3.95,4,-.3],[1.66,3.28,3.2,-.1],[1.84,2.85,2.45,0],[2,2.85,2.35,0],[2.06,2.2,1.85,0]
    ])
    const wristband = segment(white,[[.72,3.2],[.74,3.48],[.89,3.18],[.91,2.73]],'wristband')
    const trouser = segment(navy,[[-.17,5],[-.08,9.4],[.06,10.8],[.21,10.7],[.37,10],[.46,10.45]])
    const trim = segment(kit,[[.46,10.45],[.48,10.45],[.483,8.3]])
    const leg = flexion([
      [.32,9.2,9.5,0],[.49,8.55,9.05,.45],[.6,8,8.55,.6],[.74,6.75,7,.4],
      [.87,5.35,5.55,.15],[.95,5.2,5.45,.25],[1,5.1,5.3,.35],[1.05,4.95,5.15,.18],[1.12,4.8,4.9,0],
      [1.21,5.3,5.45,-.58],[1.32,5.8,6.2,-1.05],[1.43,5.65,5.9,-1.05],
      [1.55,4.95,5.15,-.62],[1.68,3.9,4.05,-.3],[1.85,3.2,3.5,0]
    ])
    const sock = segment(white,[[.62,4.55],[.64,4.95],[.71,4.78],[.9,3.9],[1.025,4.18]])
    const stripe = segment(kit,[[.66,5],[.692,4.91]])
    const elbow = new T.Vector3(), pole = new T.Vector3()
    return ({elbow:guide,wrist,elbowBias,thigh:hip,knee,ankle,palm,swivel},socket,turn) => {
      if (palm) {
        elbow.copy(guideTwoHandElbow(T,socket,wrist,palm,side,turn,swivel,scale))
      } else {
        // 伸び切る付近で肘の向きが不安定になるので、元の曲げが浅いほど補正を弱める。
        const half = socket.distanceTo(wrist)/2
        elbow.lerpVectors(socket,wrist,.5)
        axis.subVectors(wrist,socket).normalize()
        pole.subVectors(guide,elbow)
        pole.addScaledVector(axis,-axis.dot(pole))
        if (elbowBias) {
          pole.normalize().add(elbowBias)
          pole.addScaledVector(axis,-axis.dot(pole)).multiplyScalar(18*scale)
        }
        const slack = (28*scale)**2-half**2
        const bend = Math.sqrt(.5*(slack+Math.hypot(slack,18*scale*scale)))
        elbow.addScaledVector(pole,bend/Math.max(4*scale,pole.length()))
      }
      sleeve(socket,elbow)
      cuff(socket,elbow)
      arm(socket,elbow,wrist,palm)
      wristband(elbow,wrist)
      trouser(hip,knee)
      trim(hip,knee)
      leg(hip,knee,ankle)
      sock(knee,ankle)
      stripe(knee,ankle)
      return elbow
    }
  }
  const sides = [limb(-1),limb(1)]
  return pose => {
    const shoulders = updateTorso(pose)
    neckLine(pose.chest,pose.neck)
    return sides.map((draw,i)=>draw(pose.limbs[i],shoulders[i],pose.turn))
  }
}
