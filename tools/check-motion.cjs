const { parseArgs } = require('node:util')
const { variants, demo, measure } = require('./motion.cjs')

function main() {
  const string = { type: 'string' }
  const { values } = parseArgs({ options: {
    stroke: string, style: string, backhand: string, stance: string, from: string, to: string,
    full: { type: 'boolean' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }
  } })
  if (values.help) {
    console.log(`node tools/check-motion.cjs [--stroke 種目] [--style loose|tense|back]
  [--backhand one|two] [--stance square|semi|open] [--from 0] [--to 100] [--full] [--json]
--full はスプリットステップから復帰まで（-50〜200）を含む。全区間では反対の腕の固定とひじ・頭の急変も検出する。
種目  ${[...new Set(variants.map(v => v.stroke))].join(' ')}
角度は度数。1コマの姿勢変化が20度以上なら終了コード1。`)
    return
  }
  const matches = variants.filter(({ stroke, style }) =>
    (values.stroke === undefined || values.stroke === stroke) &&
    (values.style === undefined || values.style === style))
  if (!matches.length) throw new Error('該当する種目と打ち方がありません。--help で指定方法を確認できます')
  const start = values.full ? -50 : 0
  const { backhand = 'two', stance = 'square', from = String(start), to = values.full ? '200' : '100' } = values
  if (!/^-?\d+$/.test(from) || !/^-?\d+$/.test(to)) throw new Error('コマは整数で指定してください')
  const results = matches.map(({ stroke, style }) => {
    const frames = demo(stroke, style, backhand, stance, values.full)
    if (+from < start || +from >= +to || +to >= start + frames.length)
      throw new Error(`コマは ${start} ≤ from < to ≤ ${start + frames.length - 1} で指定してください`)
    const report = measure(frames, Number(from) - start, Number(to) - start)
    report.from += start
    report.to += start
    for (const step of report.steps) step.frame += start
    return { stroke, style, backhand, stance, ...report }
  })
  if (values.json) console.log(JSON.stringify(results))
  else {
    console.log(`コマ ${from}〜${to}  バック ${backhand}  スタンス ${stance}`)
    for (const { stroke, style, peak, twist, totalTwist, body, ok } of results) {
      const arm = body ? `  反対手の伸縮 ${body.reach.toFixed(1)} 上下 ${body.height.toFixed(1)}  最大変化 ひじ ${body.elbowStep.toFixed(1)} 頭 ${body.headStep.toFixed(1)}°` : ''
      console.log(`${ok ? 'OK' : 'NG'} ${(stroke + '/' + style).padEnd(16)} 最大 ${peak.angle.toFixed(2)}° (${peak.frame - 1}→${peak.frame})  ねじれ ${twist.toFixed(2)}°  累計 ${totalTwist.toFixed(2)}°${arm}`)
    }
  }
  if (results.some(row => !row.ok)) process.exitCode = 1
}

try { main() } catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
