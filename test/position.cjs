const assert = require('node:assert/strict')
const source = require('node:fs').readFileSync('index.html', 'utf8')
const ids = new Set([...source.matchAll(/\bid="?([\w-]+)/g)].map(m => m[1]))
const els = {}, queue = []
const document = { getElementById: id => !ids.has(id) ? null : els[id] ??= {
  children: [{}, {}, {}], style: {}, selectedIndex: 1, checked: true
} }
const requestAnimationFrame = fn => queue.push(fn)
const performance = { now: () => 0 }
// 自動ミスの抽選で受球確認より先にミス演出へ移るため、ミスを起こさない乱数に固定する。
const Math = Object.create(globalThis.Math)
Math.random = () => .999
globalThis.Core = require('../strokes/core.js')

eval(source.split('<script>')[1].split('</script>')[0] + `
setView(0)
assert.equal(typeof planContact, 'function', '共通契約: planContact を定義すること')
assert.equal(typeof contactAt, 'function', '共通契約: contactAt を定義すること')

const CAP = 157
const ACC = 190
const DELAY = .17

const mirrorPos = ([x, y]) => [900 - x, 500 - y]
const mirrorVel = ([vx, vy]) => [-vx, -vy]
const mirrorPlayer = i => (i + 2) % 4
const mirrorOptions = (options = {}) => ({
  ...options,
  ...(options.manual ? { manual: mirrorPos(options.manual) } : {})
})
const reachFor = height => height > 67 ? 21 : height < 16 ? 23 : 32
const localRight = (i, at, X) => direction(i) * (X[1] - at[1])
const localFront = (i, at, X) => direction(i) * (X[0] - at[0])

function kinematicMaxMove(v, seconds, delay, cap, acc) {
  const speed0 = mag(v)
  const coast = Math.min(seconds, delay)
  const t = Math.max(0, seconds - delay)
  if (speed0 < 1e-6) {
    const tAcc = cap / acc
    return t <= tAcc ? .5 * acc * t * t : .5 * cap * tAcc + cap * (t - tAcc)
  }
  return speed0 * coast + Math.max(cap, speed0) * t
}

function checkPlanContract(label, i, pos, v, X, height, seconds, delay, cap, acc, res, options = {}) {
  assert.ok(res && typeof res === 'object', label + ': 到達可能な球は計画オブジェクトを返す')
  assert.ok(res.side === 'fore' || res.side === 'back', label + ': side は fore か back')
  assert.ok(Array.isArray(res.at) && res.at.length === 2 && res.at.every(Number.isFinite), label + ': at は有限の2次元座標')
  assert.ok(Number.isFinite(res.stress) && res.stress >= 0 && res.stress <= 1, label + ': stress は 0〜1')

  const b = res.body
  assert.ok(b && typeof b === 'object', label + ': body を含む')
  for (const key of ['q', 'v', 'goal']) {
    assert.ok(Array.isArray(b[key]) && b[key].length === 2 && b[key].every(Number.isFinite), label + ': body.' + key + ' は2次元ベクトル')
  }
  for (const key of ['delay', 'cap', 'acc', 'sec']) {
    assert.ok(Number.isFinite(b[key]), label + ': body.' + key + ' は有限数値')
  }
  assert.ok(Math.abs(b.sec - seconds) < 1e-6, label + ': body.sec が seconds と一致する')

  const reach = reachFor(height)
  assert.ok(D(res.at, X) <= reach + 1e-3, label + ': 打点が届く範囲内に収まる')
  assert.ok(D(zone(i, res.at), res.at) < 1e-3, label + ': 到達位置が移動可能範囲内')
  assert.ok(mag(b.v) <= Math.max(cap, mag(v)) + .5, label + ': 打球時の速度が上限を超えない')
  assert.ok(
    D(pos, res.at) <= kinematicMaxMove(v, seconds, delay, cap, acc) + .5,
    label + ': 反応遅延・加速度・速度上限を超えた瞬間移動をしない'
  )

  const steps = 20
  let prevPt = null
  const speedCap = Math.max(cap, mag(v))
  for (let k = 0; k <= steps; k++) {
    const elapsed = seconds * k / steps
    const pt = contactAt(i, pos, v, b, elapsed)
    assert.ok(Array.isArray(pt) && pt.length === 2 && pt.every(Number.isFinite), label + ': contactAt が有限座標を返す')
    assert.ok(D(zone(i, pt), pt) < 1e-3, label + ': 途中経路が移動可能範囲内')
    if (k === 0) assert.ok(D(pt, zone(i, pos)) < 1e-2, label + ': elapsed=0 が開始位置と一致する')
    if (k === steps) assert.ok(D(pt, res.at) < 1e-2, label + ': elapsed=seconds が at と一致する')
    if (prevPt && seconds > 0) {
      const stepSpeed = D(pt, prevPt) / (seconds / steps)
      assert.ok(stepSpeed <= speedCap * 1.08 + 1e-2, label + ': 途中経路が速度上限を超えない')
    }
    prevPt = pt
  }

  if (mag(v) < 1e-6 && delay > 0 && seconds >= delay) {
    const afterDelay = contactAt(i, pos, v, b, delay)
    assert.ok(D(afterDelay, zone(i, pos)) < 1e-2, label + ': 静止時は反応遅延中に動かない')
  }
}

function checkMirrorPair(label, i, pos, v, X, height, seconds, delay, cap, acc, options) {
  const left = options === undefined
    ? planContact(i, pos, v, X, height, seconds, delay, cap, acc)
    : planContact(i, pos, v, X, height, seconds, delay, cap, acc, options)
  const mi = mirrorPlayer(i)
  const mPos = mirrorPos(pos)
  const mV = mirrorVel(v)
  const mX = mirrorPos(X)
  const mOpts = options === undefined ? undefined : mirrorOptions(options)
  const right = mOpts === undefined
    ? planContact(mi, mPos, mV, mX, height, seconds, delay, cap, acc)
    : planContact(mi, mPos, mV, mX, height, seconds, delay, cap, acc, mOpts)

  if (left === undefined) {
    assert.equal(right, undefined, label + ': 届かない判定も左右陣営で鏡対称')
    return { left, right }
  }

  checkPlanContract(label + '(左陣営)', i, pos, v, X, height, seconds, delay, cap, acc, left, options || {})
  checkPlanContract(label + '(右陣営)', mi, mPos, mV, mX, height, seconds, delay, cap, acc, right, mOpts || {})

  assert.equal(right.side, left.side, label + ': フォア/バック選択が左右陣営で鏡対称')
  assert.ok(D(right.at, mirrorPos(left.at)) < 1e-3, label + ': 到達位置が左右陣営で鏡対称')
  assert.ok(D(right.body.v, mirrorVel(left.body.v)) < 1e-3, label + ': 到達速度が左右陣営で鏡対称')
  assert.ok(Math.abs(right.stress - left.stress) < 1e-3, label + ': stress が左右陣営で鏡対称')
  for (const frac of [.25, .5, .75, 1]) {
    const t = seconds * frac
    const pL = contactAt(i, pos, v, left.body, t)
    const pR = contactAt(mi, mPos, mV, right.body, t)
    assert.ok(D(pR, mirrorPos(pL)) < 1e-3, label + ': 途中経路(t=' + frac + ')が左右陣営で鏡対称')
  }
  return { left, right }
}

// 1. 余裕のあるフォア: 球の座標を追い越さず、右前に余裕のある打点を作る
{
  const { left } = checkMirrorPair('余裕のあるフォア', 0, [150, 335], [0, 0], [160, 383], 36, 1.4, DELAY, CAP, ACC)
  assert.equal(left.side, 'fore', '余裕のあるフォア側の球はフォアを選ぶ')
  assert.ok(localRight(0, left.at, [160, 383]) > 4, '球の横座標を追い越さず右側に打点を作る')
  assert.ok(localFront(0, left.at, [160, 383]) > 0, '余裕があれば体の前に打点を作る')
  assert.ok(left.stress < .3, '余裕のあるフォアは低い stress になる')
}
{
  const { left } = checkMirrorPair('初期クロスと同幾何の単体計画', 0, [90, 335], [0, 0], [90, 383], 36, 1.3, DELAY, CAP, ACC)
  assert.equal(left.side, 'fore', '初期クロスと同幾何の球はフォアを選ぶ')
  assert.ok(localRight(0, left.at, [90, 383]) > 4, '初期クロスと同幾何で球を追い越さない')
}

// 2. ほぼ同等で時間があればフォア、体と球に必要な間隔を stress で一律に罰さない
{
  const { left } = checkMirrorPair('正面寄りで時間あり', 0, [150, 250], [0, 0], [160, 250], 36, 1.2, DELAY, CAP, ACC)
  assert.equal(left.side, 'fore', 'ほぼ同等で時間があればフォアを選ぶ')
  assert.ok(localRight(0, left.at, [160, 250]) > 0, '正面球でも右側に打点を作る')
  assert.ok(localFront(0, left.at, [160, 250]) > 0, '正面球でも体の前に打点を作る')
}
{
  const { left: comfortable } = checkMirrorPair('自然な間隔の打点', 0, [150, 250], [0, 0], [160, 270], 36, 1.4, DELAY, CAP, ACC)
  const { left: stretched } = checkMirrorPair('遠く苦しい打点', 0, [150, 250], [0, 0], [150, 320], 36, .9, DELAY, CAP, ACC)
  assert.equal(comfortable.side, 'fore')
  assert.ok(D(comfortable.at, [160, 270]) >= 6, '自然な間隔を保って打つ')
  assert.ok(comfortable.stress < .25, '自然な間隔と余裕のある打点を stress で一律に罰さない')
  assert.ok(comfortable.stress < stretched.stress, '自然な打点より苦しい打点の方が stress が高い')
}

// 3. 明確にバック側へ来る球はバックを選び、無理に回り込まない
{
  const { left } = checkMirrorPair('明確なバック(回り込み不可)', 0, [150, 260], [0, 0], [160, 195], 36, .9, DELAY, CAP, ACC)
  assert.equal(left.side, 'back', '明確にバック側で回り込めない球はバックを選ぶ')
  assert.ok(localRight(0, left.at, [160, 195]) < 0, 'バック時は球を左側に置く')
}
{
  const { left } = checkMirrorPair('明確なバック(バックが近い)', 0, [150, 260], [0, 0], [160, 200], 36, 1.05, DELAY, CAP, ACC)
  assert.equal(left.side, 'back', '明確にバック側で近い球は無理に回り込まずバックを選ぶ')
  assert.ok(localRight(0, left.at, [160, 200]) < 0, 'バック時は球を左側に置く')
}

// 4. 短時間・反応遅延境界・初速あり（不可能な回り込みと瞬間移動の禁止）
{
  const { left } = checkMirrorPair('短時間のバック', 0, [150, 250], [0, 0], [155, 224], 36, .5, DELAY, CAP, ACC)
  assert.equal(left.side, 'back', '時間がないバック側の球はバックで対応する')
  assert.ok(localRight(0, left.at, [155, 224]) < 0, '短時間バックでは球の左へ無理に回り込まない')
}
{
  const { left: fNow } = checkMirrorPair('遅延内のフォア', 0, [150, 250], [0, 0], [160, 270], 36, .12, DELAY, CAP, ACC)
  assert.equal(fNow.side, 'fore')
  assert.ok(D(fNow.at, [150, 250]) < 1e-2, '反応遅延内は静止位置から動かない')

  const { left: bNow } = checkMirrorPair('遅延内のバック', 0, [150, 250], [0, 0], [160, 230], 36, .12, DELAY, CAP, ACC)
  assert.equal(bNow.side, 'back')
  assert.ok(D(bNow.at, [150, 250]) < 1e-2, '反応遅延内はバック側へも移動しない')

  const { left: outNow } = checkMirrorPair('遅延内で届かない球', 0, [150, 250], [0, 0], [150, 295], 36, .12, DELAY, CAP, ACC)
  assert.equal(outNow, undefined, '反応遅延内で届かない球は undefined')
}
{
  const { left: withV } = checkMirrorPair('フォア方向へ初速あり', 0, [150, 250], [0, 120], [160, 320], 36, .9, DELAY, CAP, ACC)
  assert.equal(withV.side, 'fore', '初速があってもフォア側へ追い越しすぎない')
  assert.ok(localRight(0, withV.at, [160, 320]) > 0, '初速ありでも球の右側でフォアに合わせる')

  const { left: awayV } = checkMirrorPair('逆向き初速の短時間バック', 0, [150, 250], [0, 80], [155, 236], 36, .5, DELAY, CAP, ACC)
  assert.equal(awayV.side, 'back', '逆向き初速の短時間バックはバックで受ける')
  assert.ok(localRight(0, awayV.at, [155, 236]) < 0, '逆向き初速で無理に回り込まない')
  const coastPt = contactAt(0, [150, 250], [0, 80], awayV.body, DELAY)
  assert.ok(coastPt[1] > 250, '初速ありの遅延区間では慣性方向に流れる')
}

// 5. 届かない球（距離・短時間境界・高さ別リーチ・コート境界）
{
  const { left: far } = checkMirrorPair('遠すぎて届かない球', 0, [90, 335], [0, 0], [90, 120], 36, 1.0, DELAY, CAP, ACC)
  assert.equal(far, undefined)

  const { left: shortMiss } = checkMirrorPair('短時間で届かない球', 0, [150, 250], [0, 0], [150, 305], 36, .5, DELAY, CAP, ACC)
  assert.equal(shortMiss, undefined)

  const { left: midReach } = checkMirrorPair('通常高さのリーチ内', 0, [150, 250], [0, 0], [150, 278], 36, .15, DELAY, CAP, ACC)
  assert.ok(midReach, '通常高さ(reach=32)では距離28に届く')

  const { left: lowMiss } = checkMirrorPair('低い球のリーチ外', 0, [150, 250], [0, 0], [150, 278], 12, .15, DELAY, CAP, ACC)
  assert.equal(lowMiss, undefined, '低い球(reach=23)では距離28に届かない')

  const { left: highMiss } = checkMirrorPair('頭上球のリーチ外', 0, [150, 250], [0, 0], [150, 278], 72, .15, DELAY, CAP, ACC, { overhead: true })
  assert.equal(highMiss, undefined, '高い球(reach=21)では距離28に届かない')

  const { left: outZone } = checkMirrorPair('コート可動域外の球', 0, [150, 450], [0, 0], [150, 498], 36, 1.5, DELAY, CAP, ACC)
  assert.equal(outZone, undefined, 'zone の外へは移動できず届かない')
}

// 6. 手動移動 (options.manual)
{
  const { left: autoHit } = checkMirrorPair('手動比較用の自動フォア', 0, [150, 250], [0, 0], [150, 275], 36, 1.1, DELAY, CAP, ACC)
  assert.equal(autoHit.side, 'fore')
  assert.ok(localRight(0, autoHit.at, [150, 275]) > 0)

  const { left: manualHit } = checkMirrorPair('手動移動で球の逆側へ', 0, [150, 250], [0, 0], [150, 275], 36, 1.1, DELAY, CAP, ACC, { manual: [150, 295] })
  assert.ok(D(manualHit.at, [150, 295]) < 8, 'manual 指定時は指定先へ向かう')
  assert.equal(manualHit.side, 'back', 'manual 指定先から見て左側にある球はバックになる')

  const { left: manualMiss } = checkMirrorPair('手動移動で離れて届かない', 0, [150, 250], [0, 0], [150, 275], 36, 1.1, DELAY, CAP, ACC, { manual: [150, 180] })
  assert.equal(manualMiss, undefined, 'manual 指定先が球から遠ければ届かない')
}

// 7. 頭上球・ボレー (options.overhead, options.volley)
{
  const { left: oh } = checkMirrorPair('頭上球の打点計画', 0, [320, 200], [0, 0], [310, 215], 72, .8, DELAY, CAP, ACC, { overhead: true })
  assert.ok(D(oh.at, [310, 215]) <= 21 + 1e-3, '頭上球はリーチ21以内に収まる')
  assert.equal(oh.side, 'fore', '右側の頭上球はフォアになる')

  const { left: fVolley } = checkMirrorPair('フォアボレー', 1, [345, 170], [0, 0], [355, 200], 42, .7, DELAY, CAP, ACC, { volley: true })
  assert.equal(fVolley.side, 'fore', 'フォア側のボレーはフォアを選ぶ')
  assert.ok(localRight(1, fVolley.at, [355, 200]) > 0)

  const { left: bVolley } = checkMirrorPair('短時間バックボレー', 1, [345, 170], [0, 0], [355, 145], 42, .5, DELAY, CAP, ACC, { volley: true })
  assert.equal(bVolley.side, 'back', '短時間で左に来るボレーはバックを選ぶ')
  assert.ok(localRight(1, bVolley.at, [355, 145]) < 0)
}

// 8. intercept の side 格納・鏡対称・手動・届かない球
{
  $('level').selectedIndex = 1
  $('split').value = 'ok'
  vel = Array.from({ length: 4 }, zero)

  const fCrossL = trajectory([796, 144], [70, 390], 605, false, '通常', 36)
  const fCrossR = trajectory(mirrorPos([796, 144]), mirrorPos([70, 390]), 605, false, '通常', 36)
  const hitL = intercept(0, [90, 335], fCrossL, lag(0))
  const hitR = intercept(2, mirrorPos([90, 335]), fCrossR, lag(2))
  assert.ok(hitL && hitR, '両陣営のクロスに届く')
  assert.equal(hitL.side, 'fore', '左陣営クロスは intercept.side が fore')
  assert.equal(hitR.side, 'fore', '右陣営クロスも intercept.side が fore')
  assert.ok(localRight(0, hitL.at, hitL.X) > 0, '左陣営クロスで球を追い越さない')
  assert.ok(localRight(2, hitR.at, hitR.X) > 0, '右陣営クロスで球を追い越さない')
  assert.ok(Math.abs(hitL.t - hitR.t) < 1e-4, 'intercept の到達時刻が鏡対称')
  assert.ok(D(hitR.X, mirrorPos(hitL.X)) < 1e-3, 'intercept の打点座標が鏡対称')
  assert.ok(D(hitR.at, mirrorPos(hitL.at)) < 1e-3, 'intercept の選手座標が鏡対称')
  assert.ok(Math.abs(hitL.stress - hitR.stress) < 1e-3, 'intercept の stress が鏡対称')
  assert.ok(D(contactAt(0, [90, 335], [0, 0], hitL.body, 0), [90, 335]) < 1e-2)
  assert.ok(D(contactAt(0, [90, 335], [0, 0], hitL.body, hitL.t), hitL.at) < 1e-2)

  const fBackL = trajectory([796, 356], [70, 235], 605, false, '通常', 36)
  const fBackR = trajectory(mirrorPos([796, 356]), mirrorPos([70, 235]), 605, false, '通常', 36)
  const bHitL = intercept(0, [90, 335], fBackL, lag(0))
  const bHitR = intercept(2, mirrorPos([90, 335]), fBackR, lag(2))
  assert.ok(bHitL && bHitR, '両陣営のバック側配球に届く')
  assert.equal(bHitL.side, 'back', '左陣営バック側配球は back')
  assert.equal(bHitR.side, 'back', '右陣営バック側配球も back')
  assert.ok(localRight(0, bHitL.at, bHitL.X) < 0)
  assert.ok(localRight(2, bHitR.at, bHitR.X) < 0)
  assert.ok(D(bHitR.at, mirrorPos(bHitL.at)) < 1e-3, 'バック側 intercept も鏡対称')

  assert.equal(intercept(0, [90, 335], fCrossL, lag(0), [90, 120]), undefined, 'intercept の手動移動で球から離れると届かない')

  const fWide = trajectory([796, 144], [70, 80], 605, false, '通常', 36)
  assert.equal(intercept(0, [90, 410], fWide, lag(0)), undefined, 'intercept で届かない球は undefined')

  const fLob = trajectory([796, 144], [70, 156], 605, true, '通常', 36)
  assert.equal(intercept(1, [395, 170], fLob, lag(1)), undefined, '頭上を越える高いロブは前衛に届かない')
}

// 9. 初期雁行クロスの回帰検証（inspect・アニメ途中経路・受球・次打撃の strokeMotion 整合）
{
  sample = 'formation'
  mode = '雁行陣'
  role = 0
  $('feed').selectedIndex = 0
  $('level').selectedIndex = 1
  $('split').value = 'ok'
  score = [0, 0]
  drill()

  assert.equal(h, 2)
  assert.equal(count, 2)
  assert.equal(phase, 'ready')

  const checks = inspect()
  for (const [name, z] of checks) {
    if (!z) continue
    assert.ok(z.side === 'fore' || z.side === 'back', '初期点検(' + name + ')に side がある')
    assert.ok(z.stress >= 0 && z.stress <= 1, '初期点検(' + name + ')の stress が 0〜1')
    assert.ok(D(contactAt(z.i, p[z.i], [0, 0], z.body, z.t), z.at) < 1e-2, '初期点検(' + name + ')の経路終点が at と一致')
  }
  const [, crossCheck] = checks[0]
  assert.ok(crossCheck, '初期雁行クロスは受球できる')
  assert.equal(crossCheck.i, 0, '初期雁行クロスは最初の自後衛が受ける')
  assert.equal(crossCheck.side, 'fore', '初期雁行クロスの最初の自後衛はフォアになる')
  assert.ok(localRight(0, crossCheck.at, crossCheck.X) > 0, '初期雁行クロスで自後衛が球を追い越さない')

  const startPos = p[0].slice()
  play()
  assert.equal(phase, 'flight')
  const receiver = travel.receiver
  assert.ok(receiver, '初期雁行クロスに受球計画がある')
  assert.equal(receiver.i, 0)
  assert.equal(receiver.side, 'fore', '実アニメの受球計画もフォア')
  assert.ok(localRight(0, receiver.at, receiver.X) > 0, '実アニメの到達位置でも球が右側にある')

  const leadMs = travel.lead * 1000
  const flightSec = travel.sec * travel.stop
  // 踏み込み完了後の打点フレーム
  queue.shift()(leadMs + 10)
  assert.equal(flight, 0)

  for (const frac of [.25, .5, .75, .95]) {
    queue.shift()(leadMs + flightSec * 1000 * frac)
    assert.equal(phase, 'flight')
    const expected = contactAt(0, startPos, [0, 0], receiver.body, flightSec * frac)
    assert.ok(D(frame[0][0], expected) < 1e-2, 'アニメ途中経路(' + frac + ')が contactAt と一致する')
    assert.ok(frame[0][0][1] < receiver.X[1], 'アニメ途中経路(' + frac + ')でも球の横座標を追い越さない')
    assert.equal(strokeMotion(0).side, 'fore', '受球へ向かう途中の strokeMotion もフォア')
  }

  // 受球完了 -> 自後衛の次の打撃準備
  queue.shift()(leadMs + flightSec * 1000 + 500)
  assert.equal(phase, 'ready', '受球完了後は次の打球準備へ移る')
  assert.equal(h, 0, '次は自後衛の打番になる')
  assert.ok(D(p[0], receiver.at) < 1e-2, '受球完了時の座標が計画の at と一致する')
  assert.ok(localRight(0, p[0], ball) > 0, '受球後の位置でも球が右側にある')
  assert.equal(strokeMotion(0).side, 'fore', '受球直後の打撃準備 strokeMotion もフォアで整合する')

  const expectedBall = [direction(0) * (ball[1] - p[0][1]), contact, direction(0) * (p[0][0] - ball[0])]
  const pose = playerPose(p[0], 0)
  assert.ok(Math.hypot(...pose.racket.map((v, k) => v - expectedBall[k])) < 1e-6, '受球後の打点でラケット面が球と一致する')

  // 次の打撃の実行時にもフォアで整合する
  play()
  queue.shift()(0)
  assert.equal(phase, 'flight')
  assert.equal(flight, 0)
  assert.equal(strokeMotion(0).side, 'fore', '次の打撃の打点フレームも strokeMotion はフォア')
  queue.shift()(Math.min(50, travel.sec * travel.stop * 500))
  assert.equal(phase, 'flight')
  assert.equal(strokeMotion(0).side, 'fore', '次の打撃のフォロースルー中も strokeMotion はフォア')
}

// 前衛視点でも初期雁行クロスの味方後衛はフォアで受ける
{
  sample = 'formation'
  mode = '雁行陣'
  role = 1
  $('feed').selectedIndex = 0
  score = [0, 0]
  drill()
  const [, crossCheck] = inspect()[0]
  assert.ok(crossCheck && crossCheck.i === 0 && crossCheck.side === 'fore', '前衛視点でも初期雁行クロスの後衛はフォア')
}

console.log('position tests passed')
`)
