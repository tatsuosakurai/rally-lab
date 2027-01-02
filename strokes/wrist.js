'use strict'

const gripAngle = grip => ({back:0,continental:1,eastern:2,semi:3})[grip]*Math.PI/4
// 上の手まで小指側へ倒すと、前腕が下の手の親指を横切る。
const gripHeel = (T, upper = false) => upper
  ? new T.Vector3(5.65,-.6,6.9)
  : new T.Vector3(4.8,-3,5.7)

function guideGripElbow(T,guide,rotation,upper) {
  const outward = upper ? new T.Vector3(.85,0,.1) : new T.Vector3(.8,-1,-.8)
  return guide.clone().normalize().add(outward.applyQuaternion(rotation)).normalize()
}

// 二股を支える間は、前腕もフレームの外側から近づける。
function guideFreeElbow(T,elbow,rotation,reach,scale=1) {
  const hold = Math.max(0,1-reach*2.1)
  return elbow.clone().addScaledVector(new T.Vector3(4,0,12).applyQuaternion(rotation),hold*scale)
}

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
