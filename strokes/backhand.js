/* global gripOffset, upperGripHeight */
'use strict'

// 胸から見た握りの位置（cm）、柄の水平角・仰角・面の回転、左右の肘を外に開く角度（度）。
// 腕を伸ばす打点にも前後の接線を持たせ、ラケットが一度止まるのを避ける。
const twoHandSwing = [
  [0,    2,-28,-38, -23, 30, -95, 25,43],
  [.30, -1,-26,-42, -78, 12,-104, 36,46],
  [.40,  0,-30,-44, -90,  2,-107, 35,43],
  [.50,  2,-34,-45, -96, -7,-105, 37,42],
  [.60,  4,-29,-50, -70,  7, -90, 49,41],
  [.70,  6,-18,-50, -40, 24, -90, 55,46],
  [.85, 14, -2,-46,  -6, 61, -79, 67,28],
  [1,   16,  8,-49,  15, 76, -70, 70, 4]
]

function sampleSwing(track,u) {
  if (u<=0 || u>=2) return track[0].slice(1)
  if (u>=1) {
    const v = u-1, t = v*v*(3-2*v)
    return track.at(-1).slice(1).map((n,i)=>n+(track[0][i+1]-n)*t)
  }
  const j = track.findIndex(row=>row[0]>u)
  const a = track[j-1], b = track[j], span = b[0]-a[0]
  const t = (u-a[0])/span, h = t*t*(3-2*t)
  function slope(row,k) {
    if (row===0 || row===track.length-1) return 0
    const prev = track[row-1], cur = track[row], next = track[row+1]
    const l = (cur[k]-prev[k])/(cur[0]-prev[0])
    const r = (next[k]-cur[k])/(next[0]-cur[0])
    return l*r>0 ? 2*l*r/(l+r) : 0
  }
  return a.slice(1).map((n,i)=>n+(b[i+1]-n)*h+
    span*t*(1-t)*((1-t)*slope(j-1,i+1)-t*slope(j,i+1)))
}

function twoHandTurn(sample) {
  const track = [0,.4,.5,.6,1].map(t=>[t,-sample(t).trunk*Math.PI/180])
  return u=>sampleSwing(track,u)[0]
}

function twoHandedPose(T,u,chest,turn,tilt,compact,tense,rotationFor) {
  const rad = Math.PI/180, up = new T.Vector3(0,1,0)
  const [x,y,z,heading,lift,roll,left,right] = sampleSwing(twoHandSwing,u)
  const short = compact ? .66 : tense ? .8 : 1
  const follow = Math.max(0,Math.min(1,(u-.6)/.4))
  const recovery = Math.max(0,u-1)
  const release = (1-short)*follow*follow*(3-2*follow)*(1-recovery*recovery*(3-2*recovery))
  const local = rotationFor(-(heading-50*release)*rad,(lift-90-22*release)*rad,roll*rad)
  const rotation = local.clone().premultiply(local.clone().setFromAxisAngle(up,turn))
  const axis = up.clone().applyQuaternion(local)
  const handle = new T.Vector3(x*short,y-24*release,z+(1-short)*3-15*release)
  const world = point=>point.applyAxisAngle(up,turn).add(chest)
  const reach = Math.max(0,Math.min(1,(-z-38)/12))
  const shoulders = [-1,1].map(side=>{
    const forward = 3.5+1.5*reach-side*x*.14
    return new T.Vector3(side*Math.sqrt(19**2-forward**2),side*19*Math.sin(tilt),-forward)
  })
  const offset = [axis.clone().multiplyScalar(upperGripHeight),new T.Vector3()]
  // 柄の中心と実際の手根の両方を各肩から届く範囲に収める。片方の手だけを戻すと握りが離れる。
  shoulders.forEach((socket,i)=>{
    const heel = gripOffset(T,'continental',!i).applyQuaternion(local)
    for (const point of [offset[i],heel]) {
      const dx = handle.x+point.x-socket.x, dy = handle.y+point.y-socket.y
      const depth = Math.sqrt(Math.max(0,55.8**2-dx*dx-dy*dy))
      handle.z = Math.max(handle.z,socket.z-point.z-depth)
    }
  })
  return {
    shoulder:world(shoulders[1]),other:world(shoulders[0]),rotation,
    wrist:world(handle.clone()),free:world(handle.clone().add(offset[0])),
    racket:world(handle.addScaledVector(axis,48)),swivel:[left,right]
  }
}

// 両手を柄に固定したまま動かせる肘の位置は、肩と手首を結ぶ軸の周りの円になる。
// 候補を一つに切り替えると境界で肘が跳ぶので、手の甲と小指側への折れに応じて重みを変える。
function guideTwoHandElbow(T,shoulder,wrist,palm,side,turn,swivel,scale=1) {
  const angle = swivel*Math.PI/180
  const axis = wrist.clone().sub(shoulder)
  const radius = Math.sqrt(Math.max(0,(28*scale)**2-axis.lengthSq()*.25))
  axis.normalize()
  const mid = shoulder.clone().lerp(wrist,.5)
  const pole = new T.Vector3(side*Math.sin(angle),-Math.cos(angle),0)
    .applyAxisAngle(new T.Vector3(0,1,0),turn)
  pole.addScaledVector(axis,-pole.dot(axis))
  if (pole.lengthSq()<1e-8) pole.crossVectors(axis,palm.normal)
  pole.normalize()
  const direction = new T.Vector3()
  let sum = 0, weight = 0
  for (let i=-4;i<=4;i++) {
    const arc = i*.15
    direction.copy(pole).applyAxisAngle(axis,arc).multiplyScalar(radius).add(mid).sub(wrist).normalize()
    const along = direction.dot(palm.axis)
    const bend = Math.atan2(direction.dot(palm.normal),along)
    const deviation = Math.asin(Math.min(1,Math.abs(direction.dot(palm.across))))
    const cost = 7*arc*arc+4*Math.max(0,Math.abs(bend)-.5)**2+15*Math.max(0,deviation-.25)**2
    const w = Math.exp(-cost)
    sum += arc*w
    weight += w
  }
  return mid.addScaledVector(pole.applyAxisAngle(axis,sum/weight),radius)
}
