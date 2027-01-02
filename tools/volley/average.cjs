// THETIS, VIDEO_RGB, s1。打点は素振りのため目視で合わせた目安。
// 脚が長く画面外に出る試技は使わず、映像上の利き手をそろえる。
const {chromium} = require('playwright-core')
const {pathToFileURL} = require('node:url')
const path = require('node:path')
const fs = require('node:fs')
const trials = [
  {id:34,flip:true,fore:1.24,back:2.19},
  {id:41,flip:true,fore:1.96,back:1.89},
  {id:48,flip:false,fore:2.08,back:1.99}
]
const links = [[23,24],[11,12],[23,11],[24,12],[11,13],[12,14],[13,15],[14,16],[23,25],[24,26],[25,27],[26,28]]
const unit = v => v.map(n=>n/Math.hypot(...v))
const mean = rows => unit(rows[0].map((_,i)=>rows.reduce((sum,r)=>sum+r[i],0)))

function average(clips) {
  const segments = links.map(([a,b])=>clips[0].map((_,i)=>{
    const vectors = clips.flatMap((clip,k)=>{
      const at = id=>clip[i]?.[trials[k].flip ? (id%2 ? id+1 : id-1) : id]
      const u = at(a), v = at(b)
      if (!u || !v || Math.min(u.visibility,v.visibility)<.35) return []
      return [unit([(v.x-u.x)*(trials[k].flip ? 1 : -1),u.y-v.y,v.z-u.z])]
    })
    return vectors.length>=2 ? mean(vectors) : null
  }))
  for (const [j,rows] of segments.entries()) {
    const valid = rows.map((row,i)=>row ? i : -1).filter(i=>i>=0)
    if (valid.length<rows.length/2) throw new Error('観測不足 '+links[j]+' '+valid.length)
    if (valid.length<rows.length) console.log('補間',links[j],rows.length-valid.length)
    rows.forEach((row,i)=>{
      if (row) return
      const a = valid.findLast(k=>k<i) ?? valid[0]
      const b = valid.find(k=>k>i) ?? valid.at(-1)
      rows[i] = a===b ? rows[a] : unit(rows[a].map((v,n)=>v*(b-i)+rows[b][n]*(i-a)))
    })
  }
  return clips[0].map((_,i)=>segments.flatMap(rows=>{
    const window = rows.slice(Math.max(0,i-1),i+2).filter(Boolean)
    return mean(window).map(x=>Math.round(100*x))
  }))
}

async function main() {
  const browser = await chromium.launch({channel:'chrome'})
  try {
    const page = await browser.newPage()
    await page.goto(pathToFileURL('strokes/index.html').href+'#learn-volley')
    await page.waitForSelector('#bones')
    await page.click('#video-panel summary')
    const result = {}
    for (const side of ['fore','back']) {
      const clips = []
      for (const trial of trials) {
        const file = path.join(process.argv[2], 'rig-'+trial.id+'-'+side+'hand.mp4')
        await page.setInputFiles('#volley-file',file)
        await page.waitForFunction(()=>!document.querySelector('#analyze-volley').disabled)
        const samples = await page.evaluate(async hit=>{
          const detector = await openVolleyDetector()
          const video = document.querySelector('#volley-video')
          const signal = new AbortController().signal
          const samples = []
          try {
            for (let i=0;i<27;i++) {
              await seekVolley(video,hit+(i-14)/20,signal)
              samples.push(detector.detectForVideo(video,i*50).worldLandmarks[0])
            }
          } finally { detector.close() }
          return samples
        },trial[side])
        clips.push(samples)
        console.log(side,trial.id,samples.filter(Boolean).length)
      }
      result[side] = average(clips)
    }
    const data = Object.entries(result).map(([key,rows])=>'  '+key+':[\n'+rows.map(r=>'    ['+r+']').join(',\n')+'\n  ]')
    fs.writeFileSync('strokes/mocap/volley.js','// THETIS (Gourgari et al., 2013) より算出した平均方向。生成方法は tools/volley/average.cjs を参照。\nconst volleyDirections = {\n'+data.join(',\n')+'\n}\n')
  } finally { await browser.close() }
}
main().catch(error=>{console.error(error); process.exitCode = 1})
