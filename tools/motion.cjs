const { readFileSync } = require('node:fs')
const vm = require('node:vm')
const Core = require('../strokes/core.js')

// ブラウザと同じThree.jsのビルドを使い、WebGLを起動せずに姿勢を取り出す。
const context = vm.createContext({ Core, AbortController })
for (const file of ['../vendor/three/three.min.js', '../strokes/wrist.js', '../strokes/backhand.js', '../strokes/demo3d.js']) {
  const filename = require.resolve(file)
  vm.runInContext(readFileSync(filename, 'utf8'), context, { filename })
}
const { strokeFrames, THREE } = context
const variants = Core.STROKES.flatMap(({ id: stroke }) => {
  const styles = ['loose', 'tense']
  if (stroke === 'volley') styles.push('back','back-tense')
  if (stroke === 'lob' || stroke === 'return') styles.push('back')
  return styles.map(style => ({ stroke, style }))
})
const shaft = p => p.racket.clone().sub(p.wrist).normalize()
const face = p => new THREE.Vector3(0, 0, 1).applyQuaternion(p.rotation)
const degrees = radians => radians * 180 / Math.PI

function demo(stroke, style = 'loose', backhand = 'two', stance = 'square', full = false) {
  if (!variants.some(v => v.stroke === stroke && v.style === style))
    throw new Error(`種目と打ち方の組み合わせがありません (${stroke}/${style})`)
  if (!Object.hasOwn(Core.BACKHANDS, backhand) || !Object.hasOwn(Core.STANCES, stance))
    throw new Error('バックハンドかスタンスの指定が不正です')
  return strokeFrames({ stroke, stance, backhand }, style, full)
}

function measure(frames, from = 0, to = frames.length - 1) {
  if (![from, to].every(Number.isInteger) || from < 0 || from >= to || to >= frames.length)
    throw new Error(`コマは 0 ≤ from < to ≤ ${frames.length - 1} の整数で指定してください`)
  const steps = []
  for (let i = from; i <= to; i++) {
    const p = frames[i]
    const axis = shaft(p)
    const aligned = new THREE.Vector3(0, 1, 0).applyQuaternion(p.rotation)
    if (!(aligned.distanceTo(axis) < 1e-6)) throw new Error(`コマ${i}で柄の向きが一致しません`)
    if (i === from) continue
    const prev = frames[i - 1]
    // 柄の向きを先に揃え、スイングの弧を除いた面のねじれだけを測る。
    const swing = prev.rotation.clone().setFromUnitVectors(shaft(prev), axis)
    const a = face(prev).applyQuaternion(swing), b = face(p)
    const twist = degrees(Math.atan2(axis.dot(a.clone().cross(b)), a.dot(b)))
    const angle = degrees(prev.rotation.angleTo(p.rotation))
    if (!Number.isFinite(angle + twist)) throw new Error(`コマ${i}の角度が不正です`)
    steps.push({ frame: i, angle, twist })
  }
  const peak = steps.reduce((a, b) => a.angle >= b.angle ? a : b)
  const twist = steps.reduce((sum, step) => sum + step.twist, 0)
  const totalTwist = steps.reduce((sum, step) => sum + Math.abs(step.twist), 0)
  const report = { from, to, peak, twist, totalTwist, steps, ok: peak.angle < 20 }
  // 打点で目線を止める区間など、短い抜粋では静止していても異常とは限らない。
  if (frames.length === 251 && from === 0 && to === frames.length - 1) {
    const range = values => Math.max(...values) - Math.min(...values)
    const reach = range(frames.map(p => p.free.distanceTo(p.other)))
    const height = range(frames.map(p => p.free.y - p.other.y))
    const elbowStep = Math.max(...frames.slice(1).map((p,i) => p.freeElbow.distanceTo(frames[i].freeElbow)))
    const headStep = degrees(Math.max(...frames.slice(1).map(({look},i) =>
      Math.hypot(look.yaw - frames[i].look.yaw, look.pitch - frames[i].look.pitch))))
    report.body = { reach, height, elbowStep, headStep }
    report.ok &&= reach > 1 && height > 1 && elbowStep < 10 && headStep < 12
  }
  return report
}

module.exports = { variants, demo, measure, shaft, face }
