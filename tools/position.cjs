'use strict'

const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const html = readFileSync(join(__dirname,'../index.html'),'utf8')
const ids = new Set([...html.matchAll(/\bid="?([\w-]+)/g)].map(m => m[1]))
const source = html.split('<script>')[1].split('</script>')[0]

// 単一HTMLで動く陣形の計算をそのまま使う。評価するのは同梱のコードだけで、入力は引数として渡す。
const loadCourt = new Function('document','requestAnimationFrame','performance','Math', source + `
return {
  plan: typeof planContact === 'function' ? planContact : null,
  position: typeof contactAt === 'function' ? contactAt : null,
  setup(player,formation,feed,record) {
    role=player
    mode=formation
    $('feed').selectedIndex=feed
    $('split').value='ok'
    let last
    render=()=>{
      if(phase!=='flight'||flight!==0||last===travel)return
      last=travel
      if(count>2)record(h,strokeMotion(h),prev?.receiver)
    }
  },
  startPoint(){score=[0,0];drill()},
  ready(){return phase==='ready'},
  play
}
`)

function court(seed) {
  const elements = {}, queue = []
  const document = {getElementById: id => !ids.has(id) ? null : elements[id] ??= {
    children:[{},{},{}], style:{}, selectedIndex:1, checked:true
  }}
  const math = Object.create(Math)
  math.random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296
  const game = loadCourt(document, fn => queue.push(fn), {now:()=>0}, math)
  game.point = () => {
    game.startPoint()
    for (let n=0; game.ready(); n++) {
      if (n >= 500) throw Error('500打を超えて決着しません')
      game.play()
      while (queue.length) queue.shift()(30000)
    }
  }
  return game
}

const feeds = ['クロス','ストレート','センター','ロブ']
const formations = ['雁行陣','並行陣','二人後ろ']
const round = value => Math.round(value * 1000) / 1000
function offset(player,at,ball) {
  const cm = (player < 2 ? 1 : -1) * 100 / 32
  return { forwardCm:round((ball[0]-at[0])*cm), rightCm:round((ball[1]-at[1])*cm) }
}

function allowed(data,names) {
  for (const name of Object.keys(data))
    if (!names.includes(name)) throw Error('未知の入力項目 ' + name)
}
function integer(key,number,min,max) {
  if (!Number.isInteger(number) || number<min || number>max) throw Error(key+' は '+min+'〜'+max+' の整数です')
}
function rallies(data) {
  allowed(data,['type','points','seed','formation','feed','role'])
  const {points=1,seed=42,formation=formations[0],feed=feeds[0],role=0} = data
  integer('points',points,1,1000)
  integer('seed',seed,0,4294967295)
  integer('role',role,0,1)
  if (!formations.includes(formation) || !feeds.includes(feed)) throw Error('陣形か配球が不正です')
  const game = court(seed)
  const count = () => ({fore:0,back:0,overhead:0})
  const byPlayer = Array.from({length:4},count)
  const total = count()
  let first, nearCenter = 0
  game.setup(role,formation,feeds.indexOf(feed),(player,stroke,receiver)=>{
    const side = stroke.high ? 'overhead' : stroke.side
    byPlayer[player][side]++
    total[side]++
    const gap = offset(player,stroke.base,stroke.target)
    if (!stroke.high && Math.abs(stroke.target[1]-stroke.base[1]) < 4) nearCenter++
    first ??= {player,side,at:stroke.base.map(round),ball:stroke.target.map(round),...gap,
      seconds:round(receiver.t),height:round(stroke.height)}
  })
  for (let i=0; i<points; i++) game.point()
  const returns = total.fore+total.back
  return {points,seed,formation,feed,role,...total,returns,backPercent:returns ? round(100*total.back/returns) : null,
    nearCenter,byPlayer,first:first ?? null}
}

function contact(data) {
  allowed(data,['type','player','position','velocity','ball','height','seconds','delay','manual','overhead','volley'])
  const {player=0,position,velocity=[0,0],ball,height=36,seconds,
    manual=null,overhead=false,volley=false} = data
  integer('player',player,0,3)
  for (const [key,pair] of Object.entries({position,velocity,ball,...(manual===null ? {} : {manual})})) {
    if (!Array.isArray(pair) || pair.length!==2 || !pair.every(Number.isFinite))
      throw Error(key+' は数値の組 [x,y] で指定します')
  }
  const delay = data.delay===undefined ? .17+Math.min(.075,Math.hypot(...velocity)/2000) : data.delay
  if (![seconds,delay,height].every(Number.isFinite) || seconds<=0 || delay<=0)
    throw Error('seconds と delay は正の秒数、height は数値で指定します')
  if (typeof overhead!=='boolean' || typeof volley!=='boolean')
    throw Error('overhead と volley は真偽値です')
  const game = court(42)
  const hit = height<5 || height>86 ? null :
    game.plan(player,position,velocity,ball,height,seconds,delay,157,190,{manual,overhead,volley})
  if (!hit) return {reachable:false}
  const {at,body,side,stress} = hit
  const route = Array.from({length:11},(_,i)=>{
    const t = seconds*i/10
    return {seconds:round(t),at:game.position(player,position,velocity,body,t).map(round)}
  })
  return {reachable:true,side:overhead?'overhead':side,at:at.map(round),velocity:body.v.map(round),
    ...offset(player,at,ball),stress:round(stress),route}
}

function calculate(input) {
  if (Array.isArray(input)) return input.map(calculate)
  if (!input || typeof input!=='object') throw Error('JSONオブジェクトか配列を指定してください')
  if (input.type==='rally') return rallies(input)
  if (input.type===undefined || input.type==='contact') return contact(input)
  throw Error('type は contact または rally です')
}

module.exports = {calculate}
if (require.main===module) {
  try {
    if (process.argv[2]==='--help') console.log(`node tools/position.cjs [入力.json]  引数なしなら標準入力から読みます。配列も指定できます。
1球  {"position":[90,335],"ball":[110,376],"seconds":1.26}
集計 {"type":"rally","points":100,"seed":42,"formation":"雁行陣","feed":"クロス","role":0}
位置・高さは32単位で1m。forwardCm は体の前、rightCm は右を正とします。`)
    else {
      if (process.argv.length>3) throw Error('入力は1ファイルだけ指定できます')
      const json = readFileSync(process.argv[2] ?? 0,'utf8')
      console.log(JSON.stringify(calculate(JSON.parse(json))))
    }
  } catch (error) {
    console.error(JSON.stringify({error:error.message}))
    process.exitCode=1
  }
}
