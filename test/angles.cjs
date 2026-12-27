let seed=42; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const fs=require('fs'),els={},document={getElementById:id=>!ids.has(id)?null:els[id]??={children:[{},{},{}],style:{},selectedIndex:1,checked:true}},q=[],requestAnimationFrame=f=>q.push(f)
const ids=new Set([...fs.readFileSync('index.html','utf8').matchAll(/\bid="?([\w-]+)/g)].map(x=>x[1]))
const DOMPoint=class{constructor(x,y){this.x=x;this.y=y}matrixTransform(){return this}}
// 単一HTMLのまま配布するため、同じリポジトリのゲーム本体のスクリプトを取り出して評価する（外部入力は読まない）
eval(fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]+`
const check=(ok,name)=>{if(!ok)throw Error(name)}
court.getScreenCTM=()=>({inverse(){}});setView(0)
// 利用者の操作：真上の画面で、相手コートの一点を押す
const press=(x,y)=>place({clientX:x,clientY:y})
const finish=()=>{play();while(q.length)q.shift()(performance.now()+9000)}
const open=scene=>{sample=scene;score=[0,0];drill()}
const lands=(x,y)=>D(rally().land,[x,y])<1

open('short')
press(600,120);check(lands(600,120),'相手コートの浅い所を押すと、そこに落ちる')
press(640,300);check(lands(640,300),'続けてドラッグすると、落ちる所も付いてくる')
check(court.innerHTML.includes('fill="none" stroke="#ffffffcc"'),'打てる範囲が相手コートに枠で表示される')
press(830,250);check(!drop&&rally().land[0]>655,'奥を押せば、これまでどおり深い球になる')
$('angle').onclick();check(rally().land[0]<655&&Math.abs(rally().land[1]-250)>132&&$('angle').className==='on','アングルのボタンは、サービスラインより手前の外側に落とす')
$('lob').onclick();check(lob&&!drop&&rally().land[0]>655,'アングルの後にロブを選ぶと、深いロブに切り替わる')
$('angle').onclick();check(!lob&&rally().land[0]<655,'ロブの後にアングルを選ぶと、アングルに切り替わる')
$('shots').children[1].onclick();check(!drop&&$('angle').className==='','アングルの後にセンターを選ぶと、深いセンターに戻る')
press(451,250);check(rally().land[0]>=510,'ネットのすぐ向こうには落とせない')
const wideTime=(x)=>{press(x,120);let f=rally();return f.sec*f.bounce/D(f.a,f.land)}
check(wideTime(560)>wideTime(690),'浅く落とすほど、球は遅くなる')

// 案内どおり、ネットより高い打点のボレーは角度をつければ決まる
open('net');$('angle').onclick();check(!first(rally(),p,2),'攻撃ボレーの場面でアングルを打つと、相手の二人は届かない')
finish();check(phase==='point'&&score+''==='1,0'&&$('reason').textContent.includes('アングル'),'アングルが決まると、結果にもアングルと表示される')

// 足元：相手前衛に低い打点で打たせる
open('net');press(p[3][0]-10,p[3][1]);const feet=first(rally(),p,2)
check(feet?.i===3&&feet.height<16,'ネット際から相手前衛の足元を押すと、相手前衛は膝より低い打点で打つ')

// 苦しい打点では浅く落とせない
for(const scene of ['wide','deep']){
 open(scene);check($('angle').disabled&&$('help').textContent.includes('浅い球は打てません'),scene+'の場面では、アングルを選べず、その理由が表示される')
 press(560,120);check(!drop&&rally().land[0]>655,scene+'の場面で浅い所を押しても、深い球になる')
}

// 後ろからのアングルは、ネット際のように簡単には決まらない
let tries=0,wins=0
for(const m of ['雁行陣','並行陣','二人後ろ'])for(let g=0;g<14;g++){
 sample='receive';mode=m;role=0;score=[0,0];drill()
 for(let n=0;n<30&&phase==='ready';n++){
  if(h<2&&!serving()){
   check(rally().land[0]>655,'次の球では、前の球の浅い狙いは残らない')
   if(!$('angle').disabled&&fwd(h,ball[0])<245){$('angle').onclick();tries++;if(!first(rally(),p,2))wins++;$('shots').children[0].onclick()}
  }
  finish()
 }
}
check(tries>30&&wins<tries*.15,'後ろから打つアングルは、そのまま決まることが少ない（'+tries+'本中'+wins+'本）')

// サーブと相手の打つ番には、アングルは出ない
sample='match';mode='雁行陣';role=0;score=[0,0];reset();check($('angle').hidden,'サーブの前に、アングルのボタンは出ない')
open('formation');check($('angle').hidden,'相手が打つ番に、アングルのボタンは出ない')
console.log('angles passed: 後ろからのアングル '+tries+'本中'+wins+'本が決まる')`)
