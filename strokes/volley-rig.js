/* global THREE, volleyDirections, gripOffset, gripHeel, gripAngle */
'use strict'

// 正面の固定カメラで撮影した映像を、右利き基準のモデルへ写す。
// 左利きの表示反転は見本と同じくモデルの親が一度だけ行う。
function volleyCapture(samples, hand) {
  const T = THREE
  const left = hand === 'left'
  const ids = [11,12,13,14,15,16,23,24,25,26,27,28]
  const frames = samples.map(points => ids.map(id => {
    const p = points?.[left ? (id%2 ? id+1 : id-1) : id]
    if (!p || !(p.visibility>=.35) || ![p.x,p.y,p.z].every(Number.isFinite)) return null
    return new T.Vector3(left ? p.x : -p.x,-p.y,p.z)
  }))
  const missed = frames.filter(frame=>frame.includes(null)).length
  const fail = () => { throw new Error('全身を追えませんでした。頭から足先まで映る、明るい動画で試してください。') }
  if (!frames.length || missed > frames.length*.4) fail()
  // 肘が胴に隠れた時にも、見えている手首や足の動きは残す。
  for (let j=0;j<ids.length;j++) {
    for (let i=0;i<frames.length;i++) {
      if (frames[i][j]) continue
      let next = i+1
      while (next<frames.length && !frames[next][j]) next++
      if (next-i>4 || (next-i>1 && (!i || next===frames.length))) fail()
      const a = frames[i-1]?.[j] || frames[next][j], b = frames[next]?.[j] || a
      for (let k=i;k<next;k++) frames[k][j] = a.clone().lerp(b,(k-i+1)/(next-i+1))
    }
  }
  const smooth = frames.map((frame,i) => frame.map((p,j) =>
    p.clone().multiplyScalar(.5).addScaledVector((frames[i-1] || frame)[j],.25)
      .addScaledVector((frames[i+1] || frame)[j],.25)))
  const axis = (a,b) => b.clone().sub(a).normalize()
  const directions = smooth.map(points => {
    const [ls,rs,,,,,lh,rh] = points
    if (ls.distanceTo(rs)<.1 || lh.distanceTo(rh)<.07) fail()
    return [[6,7],[0,1],[6,0],[7,1],[0,2],[1,3],[2,4],[3,5],[6,8],[7,9],[8,10],[9,11]]
      .map(([a,b])=>axis(points[a],points[b]))
  })
  return {poses:volleyRigPoses(directions),missed}
}

function volleySample(side) {
  const directions = volleyDirections[side].map(row => Array.from({length:12},(_,i) =>
    new THREE.Vector3().fromArray(row,3*i).normalize()))
  return {poses:volleyRigPoses(directions,side),contact:14,sample:true,side}
}

function volleyAnkleHeight(pitch) {
  const c = Math.cos(pitch), s = Math.sin(pitch)
  return 5*(c-s)+Math.hypot(3*c,15*s)
}

function volleyRigPoses(directions,side) {
  const T = THREE
  const up = new T.Vector3(0,1,0)
  const fail = () => { throw new Error('全身を追えませんでした。正面から全身が映る動画を選んでください。') }
  const heading = v => Math.atan2(-v.z,v.x)
  let previous
  return directions.map((axes,frame) => {
    const [pelvis,shoulderLine,leftSide,rightSide] = axes
    const hips = heading(pelvis)
    const turn = heading(shoulderLine)
    const tilt = Math.asin(shoulderLine.y)
    const chest = leftSide.clone().add(rightSide).setLength(49)
    if (chest.y<15 || axes.some(axis=>axis.lengthSq()<.9)) fail()
    const legs = [0,1].map(i => {
      const hip = new T.Vector3(i ? 10 : -10,0,0).applyAxisAngle(up,hips)
      const knee = hip.addScaledVector(axes[8+i],45)
      const ankle = knee.clone().addScaledVector(axes[10+i],45)
      return {knee,ankle}
    })
    // 腰が原点の推定値から床上の移動を復元する。平均例では映像で見えた踏み込みを使う。
    const front = side==='fore' ? 0 : 1
    const lower = legs[0].ankle.y < legs[1].ankle.y ? 0 : 1
    const support = side ? (frame<14 ? 1-front : front) : lower
    const pivot = legs[support].ankle
    const hip = previous ? previous.shoes[support].ankle.clone().sub(pivot) : new T.Vector3()
    hip.y = 8-legs[lower].ankle.y
    if (hip.y<25 || hip.y>100) fail()
    const rearZ = previous ? previous.shoes[1-front].ankle.z : legs[1-front].ankle.z+hip.z
    const shoes = legs.map(({ankle,knee},i) => {
      ankle.add(hip)
      let sole = Math.max(0,ankle.y-10)
      let pitch = 0
      if (side) {
        const step = Math.min(1,frame/14)
        sole = i===front && step<1 ? 6*Math.sin(step*Math.PI)**2 : 0
        if (i!==front) pitch = -.52*Math.min(1,Math.max(0,(frame-8)/6))
        if (i===front) ankle.z = Math.max(rearZ-50,ankle.z)
      }
      const locked = side ? i!==front || frame>14 : !sole && previous?.shoes[i].sole===0
      if (previous && locked) ankle.copy(previous.shoes[i].ankle)
      ankle.y = sole+volleyAnkleHeight(pitch)
      return {ankle,sole,knee,pitch,yaw:hips*.5+(i ? -.2 : .2)}
    })
    // 足を固定した際に脚が伸びきる距離を超えたら、骨盤を下げて届かせる。
    for (const [i,{ankle}] of shoes.entries()) {
      const socket = new T.Vector3(i ? 10 : -10,0,0).applyAxisAngle(up,hips).add(hip)
      const horizontal = (socket.x-ankle.x)**2+(socket.z-ankle.z)**2
      hip.y = Math.min(hip.y,ankle.y+Math.sqrt(Math.max(0,89**2-horizontal)))
    }
    if (hip.y<25) fail()
    shoes.forEach(shoe=>shoe.knee.add(hip))
    chest.add(hip)
    const arms = [0,1].map(i => {
      const shoulder = chest.clone().addScaledVector(shoulderLine,i ? 19 : -19)
      const elbow = shoulder.clone().addScaledVector(axes[4+i],28)
      const wrist = elbow.clone().addScaledVector(axes[6+i],28)
      return {shoulder,elbow,wrist}
    })
    previous = {hip,chest,shoes,arms,turn,hips,tilt}
    return previous
  })
}

// THETIS p48_bvolley_s1。320×240で手元から面中心までを目視追跡。
// [映像コマ, 柄x, 柄y, 面x, 面y, 奥行きの補正]。ブレた区間は前後から補う。
// 1台のカメラでは奥行きと面のひねりは決まらない。3人の合成姿勢に収まるように調整する。
const backVolleyTrack = [
  [23,202,101,189,52,14],
  [25,209,83,181,45,32],
  [27,216,67,170,46,56],
  [30,218,66,170,46,58],
  [31,221,69,174,49,56],
  [32,226,84,203,54,48],
  [33,223,98,226,57,37],
  [34,211,119,246,72,24],
  [35,189,135,245,106,10],
  [36,163,145,219,125,0],
  [38,112,151,154,173,-22],
  [41,106,150,142,164,-31],
  [45,108,151,141,158,-34],
  [47,125,153,157,157,-34]
]

function backVolleyAxis(time) {
  const frame = Math.min(47,Math.max(23,36+time*18))
  const axis = ([,gx,gy,hx,hy,z]) => new THREE.Vector3((gx-hx)*.68,gy-hy,z).normalize()
  const i = backVolleyTrack.findIndex(row=>row[0]>=frame)
  if (!i) return axis(backVolleyTrack[0])
  const a = backVolleyTrack[i-1], b = backVolleyTrack[i]
  const prev = backVolleyTrack[i-2] || a, next = backVolleyTrack[i+1] || b
  const duration = b[0]-a[0], t = (frame-a[0])/duration
  const start = axis(b).sub(axis(prev)).multiplyScalar(duration/(b[0]-prev[0]))
  const end = axis(next).sub(axis(a)).multiplyScalar(duration/(next[0]-a[0]))
  return axis(a).lerp(axis(b),t*t*(3-2*t))
    .addScaledVector(start,t*(1-t)**2).addScaledVector(end,-t*t*(1-t)).normalize()
}

function setVolleyArm(arm,target,bend) {
  const axis = target.clone().sub(arm.shoulder).clampLength(0,55.6)
  const depth = Math.sqrt(28**2-axis.lengthSq()/4)
  arm.wrist.copy(arm.shoulder).add(axis)
  axis.normalize()
  bend.addScaledVector(axis,-bend.dot(axis)).setLength(depth)
  arm.elbow.lerpVectors(arm.shoulder,arm.wrist,.5).add(bend)
}

function backVolleyHands(time,arms,rotation) {
  const V = (x,y,z)=>new THREE.Vector3(x,y,z)
  const smooth = (a,b) => {
    const t = Math.min(1,Math.max(0,(time-a)/(b-a)))
    return t*t*(3-2*t)
  }
  const [off,main] = arms
  const lift = smooth(-.72,-.36)
  const release = smooth(-.235,-.045)
  const strike = smooth(-.26,.025)
  const finish = smooth(.015,.23)
  const recover = smooth(.28,.65)
  const shaft = backVolleyAxis(time)
  const up = V(0,1,0)
  const normal = V(-.7*(1-strike)+1.2*(1-lift),0,1)
  normal.addScaledVector(shaft,-normal.dot(shaft)).normalize()
  rotation.setFromUnitVectors(up,shaft)
  const face = V(0,0,1).applyQuaternion(rotation)
  rotation.premultiply(rotation.clone().setFromUnitVectors(face,normal))

  const swing = V(-49,-7,-18).lerp(V(-41,10,-6),lift)
    .lerp(V(-34,-11,-47),strike).lerp(V(6,-20,-50),finish)
  const target = swing.add(main.shoulder).lerp(main.wrist,.22-.14*strike)
  setVolleyArm(main,target,V(-.5,-1,-.9).lerp(V(.8,-1,.25),strike))

  // 胴に隠れた手を腰まで落とすと、打つ腕と逆方向の開きが消える。
  const spread = V(-35,1,34).lerp(V(-22,5,48),finish).lerp(V(-27,-17,34),recover)
  const balance = spread.add(off.shoulder).lerp(off.wrist,.16)
  setVolleyArm(off,balance,V(-.25,-1,-.1))
  return release
}

function volleyVideoFrames(guide, capture, hit) {
  const T = THREE
  const up = new T.Vector3(0,1,0)
  const palm = gripHeel(T).sub(new T.Vector3(3.55,.06,0)).normalize()
    .applyAxisAngle(up,gripAngle('continental'))
  const identity = new T.Group().quaternion
  const hitIndex = 50+Math.round(hit*100)
  const {poses,contact} = capture
  const origin = poses[contact].hip.clone()
  origin.y = 0
  const frames = guide.map((p,index) => {
    const t = index <= hitIndex ? contact*index/hitIndex
      : contact+(poses.length-1-contact)*(index-hitIndex)/(guide.length-1-hitIndex)
    const k = Math.floor(t), a = poses[k], b = poses[k+1] || a
    const mix = (x,y) => x.clone().lerp(y,t-k).sub(origin)
    const angle = (x,y) => x+Math.atan2(Math.sin(y-x),Math.cos(y-x))*(t-k)
    const hip = mix(a.hip,b.hip)
    const chest = mix(a.chest,b.chest)
    const arms = a.arms.map((arm,i) => {
      const other = b.arms[i]
      const shoulder = mix(arm.shoulder,other.shoulder).sub(chest).setLength(19).add(chest)
      const elbow = mix(arm.elbow,other.elbow).sub(shoulder).setLength(28).add(shoulder)
      const wrist = mix(arm.wrist,other.wrist).sub(elbow).setLength(28).add(elbow)
      return {shoulder,elbow,wrist}
    })
    const [off,main] = arms
    const rotation = p.rotation.clone()
    let reach = 1
    if (capture.side==='back') {
      reach = backVolleyHands((t-contact)/20,arms,rotation)
    } else {
      // ラケットを追跡していない動画では見本の握りを前腕に合わせる。
      const towardElbow = main.elbow.clone().sub(main.wrist).normalize()
      const align = rotation.clone().setFromUnitVectors(palm.clone().applyQuaternion(rotation),towardElbow)
      const correction = align.angleTo(identity)
      const blend = Math.max(.28,1-1/Math.max(.01,correction))
      rotation.slerp(p.rotation.clone().premultiply(align),blend)
    }
    const wrist = main.wrist.clone().sub(gripOffset(T,'continental',false).applyQuaternion(rotation))
    const racket = up.clone().applyQuaternion(rotation).multiplyScalar(48).add(wrist)
    const free = off.wrist.clone().sub(off.elbow).setLength(3.6).add(off.wrist)
    if (reach<1) {
      const throat = up.clone().applyQuaternion(rotation).multiplyScalar(23).add(wrist)
      free.lerp(throat,1-reach)
    }
    const shoes = a.shoes.map((shoe,i) => {
      const next = b.shoes[i]
      const ankle = mix(shoe.ankle,next.ankle)
      const pitch = angle(shoe.pitch,next.pitch)
      const sole = shoe.sole+(next.sole-shoe.sole)*(t-k)
      ankle.y = sole+volleyAnkleHeight(pitch)
      return {ankle,knee:mix(shoe.knee,next.knee),pitch,yaw:angle(shoe.yaw,next.yaw),sole}
    })
    const weight = shoes[0].sole>.5 ? 'right' : shoes[1].sole>.5 ? 'left' : 'both'
    const action = {...p.action,hips:angle(a.hips,b.hips),tilt:angle(a.tilt,b.tilt),reach}
    if (capture.side==='back') action.curl = .16*(1-reach)
    return {hip,chest,turn:angle(a.turn,b.turn),action,arms,free,freeElbow:off.elbow,
      wrist,racket,rotation,look:p.look,shoes,weight}
  })
  if (capture.side==='back') {
    // 正面向きの図解に合わせた視線だと、横を向いた準備中に打点の反対を見てしまう。
    const contactPoint = frames[hitIndex].racket
    frames.forEach((frame,i)=>{
      const before = Math.max(0,1-i/hitIndex)
      const after = Math.max(0,(i-hitIndex)/(frames.length-1-hitIndex))
      const gaze = contactPoint.clone().sub(frame.chest)
      gaze.y -= 21
      gaze.z -= 135*before
      const hold = 1-after*after*(3-2*after)
      const yaw = Math.atan2(-gaze.x,-gaze.z)*hold
      const pitch = Math.asin(gaze.y/gaze.length())*hold
      frame.look = {yaw:yaw*.78,pitch:pitch*.72,eyesX:yaw*.22,eyesY:pitch*.28}
    })
  }
  return frames
}

function createVolleySkeleton(T, model, mesh, sphere) {
  const root = new T.Group()
  model.add(root)
  const sleeves = model.children.filter(part=>part.name==='sleeve')
  const rod = new T.CylinderGeometry(1,1,1,8)
  const up = new T.Vector3(0,1,0)
  const paint = color => new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,transparent:true})
  const white = paint(0xf8ffff), amber = paint(0xffac42), mint = paint(0x53ffdd)
  const links = Array.from({length:14},() => {
    const bone = mesh(root,rod,white)
    bone.renderOrder = 3
    return bone
  })
  const dots = Array.from({length:15},(_,i) => {
    const dot = mesh(root,sphere,i===0 ? amber : i===14 ? mint : white,[2.35,2.35,2.35])
    dot.renderOrder = 4
    return dot
  })
  const path = new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffac42,depthTest:false,transparent:true}))
  path.renderOrder = 2
  root.add(path)
  let previous
  return (enabled,frames,index,head,joints,elbows) => {
    root.visible = enabled
    if (!enabled) return
    if (previous!==frames) {
      path.geometry.dispose()
      path.geometry = new T.BufferGeometry().setFromPoints(frames.slice(1).flatMap((p,i)=>[frames[i].hip,p.hip]))
      previous = frames
    }
    path.geometry.setDrawRange(0,index*2)
    const {hip,chest} = frames[index]
    const points = [hip,chest,head]
    const parents = [0,1]
    joints.forEach(({thigh,knee,ankle,wrist},i) => {
      const n = points.length
      points.push(thigh,knee,ankle,sleeves[i].position,elbows[i],wrist)
      parents.push(0,n,n+1,1,n+3,n+4)
    })
    points.forEach((v,i) => {
      dots[i].position.copy(v)
      if (!i) return
      const base = points[parents[i-1]], bone = links[i-1]
      bone.position.lerpVectors(base,v,.5)
      bone.scale.set(.85,base.distanceTo(v),.85)
      bone.quaternion.setFromUnitVectors(up,v.clone().sub(base).normalize())
      bone.material = dots[i].material
    })
  }
}

async function openVolleyDetector() {
  const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304'
  const {FilesetResolver,PoseLandmarker} = await import(base+'/vision_bundle.mjs')
  const files = await FilesetResolver.forVisionTasks(base+'/wasm')
  return PoseLandmarker.createFromOptions(files,{
    baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'},
    runningMode:'VIDEO',numPoses:1
  })
}

function volleyVideoPanel(hand) {
  return `
    <div id="volley-tools" hidden>
      <div class="row">
        <label><input type="checkbox" id="bones"> 骨格と腰の軌跡</label>
        <button type="button" class="plain" id="sample-motion" aria-pressed="false">実写からの動き</button>
        <button type="button" class="plain" id="compare-video" hidden>見本に戻す</button>
      </div>
      <p id="sample-credit" hidden><a href="https://github.com/THETIS-dataset/dataset" target="_blank" rel="noopener">THETIS</a> の素振り3人分から関節の向きを平均した試作です。打点は目安です。バックでは、映像で追ったラケットの向きに合わせ、両腕の動きを補正しています。</p>
      <details id="video-panel">
        <summary>自分の動画を3Dで見る（試作）</summary>
        <div class="stack">
          <p>正面から固定で撮った、${hand==='left'?'左':'右'}利きのボレーを選びます。左右反転のない、全身が一人だけ映る動画を使ってください。</p>
          <input id="volley-file" type="file" accept="video/*" aria-label="ボレーの動画">
          <video id="volley-video" controls playsinline muted hidden></video>
          <p>フォアかバックを見本で選び、打点で一時停止してから下のボタンを押すと、前後の約1.3秒を取り込みます。</p>
          <button type="button" class="primary" id="analyze-volley" disabled>この瞬間を打点にして解析</button>
          <p>解析時に jsDelivr と Google から姿勢推定ツールを読み込みます。動画や推定結果は送信・保存しません。ページを離れると消えます。</p>
          <button type="button" class="plain" id="clear-video" hidden>動画を外す</button>
        </div>
      </details>
      <p role="status" id="volley-status"></p>
    </div>`
}

function setupVolleyVideo(panel,hand,onChange) {
  const find = selector => panel.querySelector(selector)
  const input = find('#volley-file'), video = find('video'), analyze = find('#analyze-volley')
  const clear = find('#clear-video'), status = find('#volley-status')
  const compare = find('#compare-video')
  let url, capture, task, active = false
  function select(show) {
    active = show
    compare.hidden = !capture
    compare.textContent = show ? '見本と比べる' : '動画の動きに戻す'
    onChange(active ? capture : null)
  }
  function reset() {
    task?.abort()
    task = null
    video.pause()
    video.controls = true
    video.removeAttribute('src')
    video.load()
    if (url) URL.revokeObjectURL(url)
    url = capture = null
    status.textContent = ''
    clear.hidden = video.hidden = analyze.disabled = true
    if (active) select(false)
    compare.hidden = true
  }
  compare.onclick = () => select(!active)
  clear.onclick = () => {
    input.value = ''
    reset()
  }
  input.onchange = () => {
    const file = input.files[0]
    if (!file) return
    reset()
    url = URL.createObjectURL(file)
    video.src = url
    clear.hidden = video.hidden = false
  }
  video.onloadedmetadata = () => {
    analyze.disabled = !Number.isFinite(video.duration) || video.duration<.4
    status.textContent = analyze.disabled ? '0.4秒以上の動画を選んでください。' : ''
  }
  video.onerror = () => {
    if (!url) return
    analyze.disabled = true
    status.textContent = '動画を再生できません。別の形式で試してください。'
  }
  analyze.onclick = async () => {
    video.pause()
    const hit = video.currentTime
    const contact = Math.min(14,Math.floor(hit*20))
    const after = Math.min(12,Math.floor((video.duration-hit)*20))
    if (Math.min(contact,after)<3) {
      status.textContent = '打点の前後にそれぞれ0.15秒以上残してください。'
      return
    }
    const controller = task = new AbortController()
    const {signal} = controller
    analyze.disabled = true
    video.controls = false
    status.textContent = '姿勢推定ツールを読み込み中…'
    let detector
    try {
      detector = await openVolleyDetector()
      signal.throwIfAborted()
      const samples = []
      for (let i=-contact;i<=after;i++) {
        status.textContent = `全身の動きを解析中　${i+contact+1} / ${contact+after+1}`
        await seekVolley(video,Math.min(video.duration-.001,hit+i/20),signal)
        signal.throwIfAborted()
        samples.push(detector.detectForVideo(video,(i+contact)*50).worldLandmarks[0])
      }
      capture = {...volleyCapture(samples,hand),contact}
      status.textContent = `動画から${samples.length}コマを解析（補間 ${capture.missed}コマ）`
      find('details').open = false
      find('#bones').checked = true
      select(true)
    } catch (error) {
      if (!signal.aborted) {
        status.textContent = error.message?.startsWith('全身') ? error.message : '解析できませんでした。通信環境と動画の形式を確認してください。'
        console.warn('ボレーの姿勢推定に失敗しました',error)
      }
    } finally {
      detector?.close()
      if (!signal.aborted) {
        video.currentTime = hit
        analyze.disabled = false
        video.controls = true
        task = null
      }
    }
  }
  return () => {
    active = false
    reset()
  }
}

function seekVolley(video,time,signal) {
  return new Promise((resolve,reject) => {
    const finish = () => {
      clearTimeout(timer)
      video.removeEventListener('seeked',finish)
      signal.removeEventListener('abort',finish)
      if (signal.aborted || video.seeking || video.readyState<2) reject(new Error('動画を読み込めません'))
      else resolve()
    }
    const timer = setTimeout(finish,5000)
    signal.addEventListener('abort',finish)
    video.addEventListener('seeked',finish)
    video.currentTime = time
  })
}
