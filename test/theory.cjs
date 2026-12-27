let seed=42; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const fs=require('fs'),els={},document={getElementById:id=>!ids.has(id)?null:els[id]??={children:[{},{},{}],style:{},selectedIndex:1,checked:true}},q=[],requestAnimationFrame=f=>q.push(f)
const ids=new Set([...fs.readFileSync('index.html','utf8').matchAll(/\bid="?([\w-]+)/g)].map(x=>x[1]))
const page=fs.readFileSync('index.html','utf8'),panel=page.split('<aside>')[1].split('</aside>')[0]
// 単一HTMLのまま配布するため、同じリポジトリのゲーム本体のスクリプトを取り出して評価する（外部入力は読まない）
eval(fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]+`
let retried=0
const FRONT=1,BACK=0,check=(ok,name)=>{if(!ok)throw Error(name+' ／ '+$('tip').textContent)}
// 利用者の操作：役割・陣形・配球を選び、自陣をタップして立つ
const setup=(r,m,k=0)=>{role=r;mode=m;$('feed').selectedIndex=k;score=[0,0];drill()}
const stand=(x,y)=>{p[role]=zone(role,[x,y]);auto=true;refresh()}
const receive=()=>{play();while(q.length)q.shift()(performance.now()+9000)}
const inspection=()=>$('tip').textContent.split('点検：')[1]

for(const m of ['雁行陣','並行陣','二人後ろ'])for(const r of [BACK,FRONT]){
 setup(r,m)
 check(!/空き|苦しい/.test(inspection()),m+'の基準の位置では、4配球すべてに無理なく触れる')
}

setup(FRONT,'並行陣');stand(420,170)
check(inspection().includes('ロブは空き'),'並行陣で前衛がネットに詰めすぎると、ロブが空く')

setup(FRONT,'雁行陣')
check(inspection().includes('ロブは味方（サイドチェンジ）'),'雁行陣の基準の位置では、前衛の頭上を越すロブは後衛が追ってサイドチェンジになる')
setup(BACK,'雁行陣')
check(inspection().includes('ロブは自分（サイドチェンジ）'),'後衛を担当しても、ロブを追ってサイドチェンジする流れを練習できる')
setup(BACK,'雁行陣',3);receive()
check(p[FRONT][1]>250&&p[FRONT][0]<290&&$('tip').textContent.includes('ロブで交代'),'後衛がロブを追うと、前衛は反対側のサービスライン付近へ下がり、その理由が表示される')

setup(BACK,'雁行陣');receive()
check(phase==='ready'&&$('tip').textContent.includes('〔'),'ラリー中も、次の動きとその根拠が下に表示される')

setup(FRONT,'雁行陣');stand(345,340)
check(inspection().includes('ストレートは空き'),'雁行陣で前衛が後衛と同じ側に寄ると、ストレートが空く')

setup(BACK,'雁行陣');stand(90,160)
check(inspection().includes('クロスは空き'),'雁行陣で後衛が前衛と同じ側に立つと、クロスが空く')

// 最初の球に触れず失点したら、立っていた位置と次に立つ位置が出て、同じ配球でやり直せる
for(const r of [BACK,FRONT])for(const m of ['雁行陣','並行陣','二人後ろ'])for(let k=0;k<4;k++){
 setup(r,m,k)
 const base=p[r].slice(),sameBall=JSON.stringify([ball,aim,speed,lob])
 stand(base[0],500-base[1]) // 基準と左右反対の側に立つ
 if(inspect()[k][1])continue
 receive()
 check(phase==='point'&&score+''==='0,1','空いたコースに打たれると失点する')
 check(mark&&D(mark.to,base)<1&&$('tip').textContent.includes('基準の位置'),'失点すると、立っていた位置と基準の位置が示される')
 check(court.innerHTML.includes('立っていた位置')&&court.innerHTML.includes('次はここ'),'二つの位置がコートに描かれる')
 $('retry').onclick()
 check(score+''==='0,1'&&phase==='ready'&&!mark,'同じ配球で再開しても、失点は二重に数えない')
 check(JSON.stringify([ball,aim,speed,lob])===sameBall&&D(p[r],base)<1,'再開すると、同じ球を基準の位置から受け直せる')
 receive()
 check(!(phase==='point'&&count===3),'基準の位置からなら、同じ球に触れる')
 retried++
}

const order=['id=scenario','id=back','id=mode','id=feed','id=help','id=go'].map(x=>panel.indexOf(x))
const act=panel.split('<div id=act>')[1]
check(panel.indexOf('id=stay')<panel.indexOf('<div id=act>')&&act.startsWith('<button id=go>'),'決定ボタンは、増減する操作をまとめた枠のすぐ下の決まった位置に置く')
check(order.every((at,k)=>at>=0&&(!k||at>order[k-1])),'操作は右の欄に、場面・役割・陣形・配球・立ち位置の案内・打つボタンの順で上から並ぶ')

setup(BACK,'雁行陣',3);setView(0);play();q.shift()(performance.now()+700)
check(/ロブ 高さ[\\d.]+m/.test(court.innerHTML),'真上の画面でロブが飛ぶあいだ、球のそばに高さが表示される')
while(q.length)q.shift()(performance.now()+9000)
setup(BACK,'雁行陣',0);play();q.shift()(performance.now()+300)
check(!court.innerHTML.includes('ロブ 高さ'),'ロブでない球には、高さの表示を付けない')
while(q.length)q.shift()(performance.now()+9000)
setView(1)

// 得点したら、なぜ取れたかが計算の裏付けつきで表示される
const reasons={}
for(const m of ['雁行陣','並行陣','二人後ろ'])for(const r of [BACK,FRONT]){
 setup(r,m)
 for(let n=0;n<200&&phase!=='end';n++){
  const won=score[0];receive()
  if(score[0]===won)continue
  const tip=$('tip').textContent,kind=/約\\d+%がミスになります/.test(tip)?'相手のミス':/届いた球です|届かない球でした/.test(tip)?'ノータッチ':''
  check(tip.startsWith('取れた理由　')&&kind,'得点すると、取れた理由が表示される')
  check(!tip.includes('相手のミスによる得点')||tip.includes('余裕のある打点'),'余裕のある打点での相手のミスは、配球の成果と書かない')
  check(!tip.includes('計算した位置'),'取れた理由は、計算の言葉ではなくコート上の出来事として書かれる')
  reasons[kind]=(reasons[kind]||0)+1
 }
}
check(reasons['相手のミス']&&reasons['ノータッチ'],'相手のミスによる得点と、触らせなかった得点の両方で理由を確かめた')

// ネットでのボレーは、打点の高さで狙いどころが変わる
sample='low';drill()
check($('tip').textContent.includes('相手後衛へ深く返す'),'ネットより低い打点のボレーでは、深く返す定石が表示される')
const lowFlight=rally().sec;contact=49
check(lowFlight>rally().sec*1.2,'ネットより低い打点のボレーは、高い打点のボレーより遅く届く')
sample='net';drill()
check($('tip').textContent.includes('相手前衛の足元'),'ネットより高い打点のボレーでは、打ち込む定石が表示される')
sample='deep';drill()
check($('tip').textContent.includes('守備のロブ'),'深い球に押された場面では、ロブで立て直す定石が表示される')
sample='wide';drill()
check($('tip').textContent.includes('高く深いクロスかロブ'),'ワイドに走らされた場面では、時間を作る定石が表示される')
$('shots').children[2].onclick()
check(first(rally(),p,2)?.i===3,'ワイドに走らされた場面でストレートを打つと、ラインを守る相手前衛に捕まる')
$('shots').children[0].onclick()
check(first(rally(),p,2)?.i===2,'同じ場面でクロスを打つと、相手前衛を避けて相手後衛まで届く')
$('shots').children[2].onclick()
check(rally().land[1]>=74&&rally().land[1]<=426,'サイドラインの外から打つ場面でストレートを選んでも、球はコートの内側に落ちる')
sample='short';drill()
check($('shots').children[0].className==='on','場面を開いた直後は、クロスのボタンが選ばれている')
sample='wide';role=BACK;drill();pressure=.2;refresh()
check($('tip').textContent.includes('流れてから減速')&&!$('tip').textContent.includes('走らされた打点'),'余裕のある打点で横に動いて打つだけなら、走らされたときの定石は表示されない')
// 相手のロブは、苦しい打点からのほうが多い
sample='formation';setup(FRONT,'雁行陣')
const lobs=load=>{let k=0;for(let n=0;n<600;n++){lob=false;pressure=load;aiAim();if(lob)k++}lob=false;pressure=0;return k}
const calm=lobs(.3),pushed=lobs(.9)
check(pushed>calm*2&&calm>0,'相手は、余裕のある打点より苦しい打点からのほうが、前衛の頭上を越すロブを多く選ぶ（'+calm+'本と'+pushed+'本）')
// サーブとリターン
const serveTo=i=>{sample='match';role=BACK;score=[0,0];reset();$('shots').children[i].onclick()}
for(const i of [0,1,2]){serveTo(i);check(intercept(2,p[2],service(),lag(2)),'ワイド・ボディ・センターのどのサーブにも、相手のレシーバーは触れる')}
serveTo(0);landing=[640,flip(122)]
check(!service().fault&&!intercept(2,p[2],service(),lag(2)),'サービスボックスの隅を狙ったサーブは、エースになる')
for(let n=0;n<20&&!(phase==='ready'&&count===1);n++){serveTo(1);receive()}
check($('tip').textContent.includes('相手のリターンはクロスが基本'),'サーブの後は、相手のリターンへの備えが表示される')
const before=(r,plan,course)=>{sample='match';role=r;score=[0,0];reset();tactic=plan;$('shots').children[course].onclick();const t=$('tip').textContent;tactic='基本';return t}
check(before(BACK,'基本',0).includes('自分は角度のついたクロスのリターンに備える'),'ワイドのサーブ前、後衛には自分の備えが先に表示される')
check(before(FRONT,'基本',0).includes('自分はアレー側へ寄り'),'ワイドのサーブ前、前衛には自分の寄る先が先に表示される')
check(before(BACK,'ポーチ',1).includes('自分は打った後に前衛と入れ替わり')&&before(FRONT,'ポーチ',1).includes('自分は合図してから中央を横切る'),'予定ポーチでは、後衛と前衛それぞれに自分の動きが表示される')
check(before(BACK,'フェイント',1).includes('自分はサイドを替えない')&&before(FRONT,'フェイント',1).includes('自分は中央へ出るそぶり'),'フェイントでは、後衛と前衛それぞれに自分の動きが表示される')
for(let n=0;n<20&&!(phase==='ready'&&count===1);n++){sample='match';role=FRONT;score=[0,0];reset();receive()}
check($('tip').textContent.includes('自分は中央に来た球を狙う'),'味方のサーブの後、前衛には中央の球を狙う備えが表示される')
role=BACK;reset()
for(let n=0;n<20&&!(phase==='ready'&&count===1);n++){sample='match';role=BACK;score=[0,0];reset();tactic='ポーチ';refresh();receive()}
check($('tip').textContent.includes('自分は入れ替わった側で、空いたストレート'),'予定ポーチのサーブの後、後衛には入れ替わった側でストレートに備える案内が表示される')
tactic='基本'
role=BACK
for(let n=0;n<20&&!(phase==='ready'&&count===1&&h===BACK);n++){sample='receive';score=[0,0];drill();receive()}
check($('tip').textContent.includes('リターンはクロスが第一候補'),'レシーブの場面では、リターンの第一候補が表示される')
$('shots').children[0].onclick();const crossReturn=first(rally(),p,2);$('shots').children[2].onclick()
check(first(rally(),p,2)?.i===3,'リターンをストレートに打つと、相手前衛に捕まる')
// 相手のセカンドサーブ
const kinds={}
for(let n=0;n<60;n++){role=BACK;sample='receive';score=[0,0];drill();const k=$('title').textContent;kinds[k]=1
 check(k==='相手のファーストサーブ'||k==='相手のセカンドサーブ','レシーブの場面では、相手のサーブがファーストかセカンドかが題名で分かる')
 check(second===serveV<115,'セカンドサーブはファーストサーブより遅い');drill(true);check($('title').textContent===k,'同じ場面をやり直すと、同じ種類のサーブが来る')}
check(kinds['相手のファーストサーブ']&&kinds['相手のセカンドサーブ'],'レシーブの場面では、ファーストサーブとセカンドサーブの両方が来る')
const strainAt=v=>{serveV=v;landing=[280,flip(267)];return intercept(0,p[0],service(),lag(0)).stress}
role=BACK;sample='receive';drill()
check(strainAt(105)<strainAt(135)-.15,'遅いサーブほど、受け手は余裕のある打点で打てる')
// レシーブ側の前衛
role=FRONT;sample='receive';score=[0,0];drill()
check(sample==='receive'&&role===FRONT&&$('front').className==='on','レシーブの場面で前衛を選んでも、場面はレシーブのまま前衛を担当する')
check($('tip').textContent.includes('相手前衛のラケットを見る'),'レシーブ側の前衛には、立ち位置と見る相手が表示される')
check(Math.abs(p[FRONT][0]-245)<2&&Math.abs(flip(p[FRONT][1])-184)<4,'レシーブ側の前衛は、サービスライン上でサービスボックスの中央に立つ')
const returns={}
for(let n=0;n<400&&Object.keys(returns).length<4;n++){role=FRONT;sample='receive';score=[0,0];drill();receive();if(!(phase==='ready'&&count===1))continue
 const tip=$('tip').textContent,kind=tip.includes('ロブでリターン')?'ロブ':tip.includes('ロブは相手前衛を越える')?'ロブが越える':tip.includes('捕まる見込み')?'捕まる':tip.includes('苦しい打点からのリターン')?'苦しい':tip.includes('中間まで前へ出る')?'抜ける':''
 check($('title').textContent==='味方のリターン'&&kind,'味方のリターンの前に、前衛の動きが表示される')
 if(kind==='抜ける')check(fwd(FRONT,goal[0])>330,'リターンが相手前衛を抜ける見込みなら、前衛の移動先はサービスラインより前になる')
 if(kind==='ロブが越える')check(fwd(FRONT,goal[0])>330,'味方のロブが相手前衛を越える見込みなら、前衛の移動先はサービスラインより前になる')
 if(kind==='捕まる'||kind==='苦しい'||kind==='ロブ')check(fwd(FRONT,goal[0])<290,'リターンが捕まる見込みか苦しい打点なら、前衛の移動先はサービスライン付近になる')
 returns[kind]=(returns[kind]||0)+1}
check(returns['抜ける']&&returns['捕まる'],'リターンが抜ける場合と捕まる場合の両方で、前衛の案内を確かめた')
mode='二人後ろ';for(let n=0;n<40;n++){role=FRONT;sample='receive';score=[0,0];drill();receive();if(phase==='ready'&&count===1)break}
check($('tip').textContent.includes('自分もベースライン付近まで下がり')&&fwd(FRONT,goal[0])<120,'二人後ろでレシーブする前衛には、下がる案内が表示され、移動先もベースライン付近になる')
mode='雁行陣'
role=BACK
// ノート
const notes=page.split('戦術ノート')[1].split('</details>')[0]
for(const title of ['このノートの読み方。','このツールの仮定（出典の無い数字）。','出典で確かめられなかった決めごと。','扱っていないもの。','勝ち負けの数の読み方。'])check(notes.includes('<b>'+title+'</b>'),'戦術ノートに「'+title+'」の見出しがある')
check(notes.indexOf('〔14〕')<notes.indexOf('このツールの仮定（出典の無い数字）'),'出典の一覧の後に、このツールの仮定がまとめて載っている')
sample='formation'
check(retried>=6,'失点からの再挑戦を、前衛・後衛の両方で確かめた（'+retried+'件）')
console.log('theory passed: 再挑戦 '+retried+'件 ／ 得点の理由 '+JSON.stringify(reasons))`)
