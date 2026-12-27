let seed=42; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const fs=require('fs'),els={},document={getElementById:id=>!ids.has(id)?null:els[id]??={children:[{},{},{}],style:{},selectedIndex:1,checked:true}},q=[],requestAnimationFrame=f=>q.push(f)
const ids=new Set([...fs.readFileSync('index.html','utf8').matchAll(/\bid="?([\w-]+)/g)].map(x=>x[1]))
const DOMPoint=class{constructor(x,y){this.x=x;this.y=y}matrixTransform(){return this}}
// 単一HTMLのまま配布するため、同じリポジトリのゲーム本体のスクリプトを取り出して評価する（外部入力は読まない）
eval(fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]+`
const check=(ok,name)=>{if(!ok)throw Error(name)}
court.getScreenCTM=()=>({inverse(){}});setView(0)
// 利用者の操作：真上の画面で、自陣の一点へドラッグする
const drag=(x,y)=>place({clientX:x,clientY:y})
const finish=()=>{play();while(q.length)q.shift()(performance.now()+9000)}
// 走りながら打った直後は、勢いで行き過ぎるぶんだけ手前で止まれない
const arrives=()=>D(preview,goal)<(mag(vel[role])>30?16:3.2)
const corners=[[36,76],[36,424],[425,76],[425,424],[240,250]]
let drills=0,rallies=0,blocked=0,misses=0

for(const scene of ['formation','receive'])for(const m of ['雁行陣','並行陣','二人後ろ'])for(const r of [0,1]){
 sample=scene;mode=m;role=r;$('feed').selectedIndex=0;score=[0,0];drill()
 const start=p[r].slice()
 for(let n=0;n<3;n++)for(const [x,y] of corners){drag(x,y);check(D(p[r],start)<=64.01,'1球目の前は、何度ドラッグしても最初の立ち位置から2mより遠くへ行けない');drills++}
 drag(start[0]+(start[0]<100?20:-20),start[1]);check(Math.abs(D(p[r],start)-20)<.01,'範囲の中なら、指定したとおりの場所に立てる')
 check(court.innerHTML.includes('fill-opacity=".16"'),'動ける範囲がコートに表示される')
}

for(const m of ['雁行陣','並行陣','二人後ろ'])for(const r of [0,1])for(let g=0;g<6;g++){
 sample='match';mode=m;tactic='基本';role=r;score=[0,0];reset()
 for(let n=0;n<30&&phase!=='end';n++){
  if(phase==='ready'){
   const own=h<2,[x,y]=corners[n%5],from=p[r].slice()
   drag(x,y)
   check(!auto&&D(from,p[r])<.01,'ラリー中のドラッグは移動先の指定で、選手は瞬間移動しない')
   if(D(goal,[x,y])>1)blocked++
   if(own)check(arrives(),'味方が打つ番では、指定した移動先に相手の打球までにたどり着ける（残り'+(D(preview,goal)/32).toFixed(2)+'m）')
   rallies++
  }
  finish()
 }
}
check(blocked>rallies/3,'遠い場所を指定すると、届く範囲の端で止まる')

for(const scene of ['wide','deep','net','low','short']){
 sample=scene;score=[0,0]
 for(const [x,y] of corners){
  drill();drag(x,y)
  const w=[0,1].map(j=>Math.max(...area.map(a=>a[j]))-Math.min(...area.map(a=>a[j])))
  const told=$('help').textContent.includes('移動先はほとんど選べません')
  check(told===(scene==='net'),'相手がすぐ打ち返す場面だけ、移動先を選べないことが表示される')
  check(told||Math.min(...w)>1,scene+'の場面でも、動ける範囲が線につぶれずに表示される')
  check(arrives(),scene+'の場面でも、指定した移動先にたどり着ける（残り'+(D(preview,goal)/32).toFixed(2)+'m）')
 }
}

// 2mの制限があっても、立ち位置を間違えて失点する練習が成り立つ
for(const m of ['雁行陣','並行陣','二人後ろ'])for(const r of [0,1]){
 sample='formation';mode=m;role=r;drill();const start=p[r].slice();let open=new Set
 for(let a=0;a<16;a++){drag(start[0]+64*Math.cos(a*Math.PI/8),start[1]+64*Math.sin(a*Math.PI/8));inspect().forEach(([name,z])=>{if(!z)open.add(name)})}
 if(open.size)misses++;console.log(m,r?'前衛':'後衛','2m以内で空くコース:',[...open].join('・')||'なし')
}
console.log('limits passed: 1球目 '+drills+'件 ／ ラリー '+rallies+'件（範囲の端で停止 '+blocked+'件）')`)
