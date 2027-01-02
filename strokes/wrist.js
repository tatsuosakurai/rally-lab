'use strict'

const gripAngle = grip => ({back:0,continental:1,eastern:2,semi:3})[grip]*Math.PI/4
// 上の手まで小指側へ倒すと、前腕が下の手の親指を横切る。
const gripHeel = (T, upper = false) => upper
  ? new T.Vector3(7.35,1.5,4.5)
  : new T.Vector3(5.4,-5,4.6)

const upperGripHeight = 9
const upperGripAngle = -Math.PI/2

function gripOffset(T,grip,upper) {
  const heel = gripHeel(T,upper)
  if (upper) {
    heel.z *= -1
    heel.y += upperGripHeight
  }
  return heel.applyAxisAngle(new T.Vector3(0,1,0),upper ? upperGripAngle : gripAngle(grip))
}

// 肘を向けたい方向（モデルの右・上・後ろ）と手の甲を延長する方向の重み。
// 柄だけを基準にすると、柄と上腕が平行になる付近で肘が反対側へ跳ぶ。
const elbowGuides = {
  eastern: [.5,-.5,-.5,1.5],
  semi: [.5,0,-.5,2],
  continental: [0,-.5,-.5,1.5],
  back: [0,-.5,-1.5,1],
  overhead: [0,1.5,-.5,1.5],
  lob: [.5,.5,0,1.5]
}

function wristGuide(axis, grip, stroke, turn) {
  const overhead = stroke==='serve' || stroke==='smash'
  const key = overhead ? 'overhead'
    : stroke==='lob' && grip==='continental' ? 'lob' : grip
  const [x,y,z,weight] = elbowGuides[key]
  const c = Math.cos(turn), s = Math.sin(turn)
  return axis.set(axis.x*weight+x*c+z*s,axis.y*weight+y,axis.z*weight+z*c-x*s)
}

// 二股を支える間は、前腕もフレームの外側から近づける。
function guideFreeElbow(T,elbow,rotation,reach,scale=1) {
  const hold = Math.max(0,1-reach*2.1)
  return elbow.clone().addScaledVector(new T.Vector3(4,0,12).applyQuaternion(rotation),hold*scale)
}

// 柄を原点に回すと手の付け根まで円を描いてしまう。回転前後の差で支点を保つ。
function turnWrist(T, rotation, grip, motion, scale = 1) {
  const pivot = gripOffset(T,grip,false).multiplyScalar(scale)
  const offset = pivot.clone().applyQuaternion(rotation)
  const {extension, deviation, twist, high, back} = motion
  const x = high ? deviation : back ? extension : -extension
  const z = high ? -extension : deviation
  rotation.multiply(rotation.clone().setFromAxisAngle(new T.Vector3(1,0,0),x))
  rotation.multiply(rotation.clone().setFromAxisAngle(new T.Vector3(0,0,1),z))
  rotation.multiply(rotation.clone().setFromAxisAngle(new T.Vector3(0,1,0),twist))
  return offset.sub(pivot.applyQuaternion(rotation))
}
