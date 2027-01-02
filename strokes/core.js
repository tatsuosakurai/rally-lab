(function (root) {
  const SWING = {
    ready: { label: '構える', say: '構えて', level: 2, u: [0, 0] },
    back: { label: '引く', say: '引いて', level: 2, u: [0, 0.4] },
    hit: { label: '前で鳴らす', say: null, level: 5, u: [0.4, 0.6], swish: true },
    through: { label: '振り抜く', say: null, level: 3, u: [0.6, 1] },
    release: { label: '抜く', say: '抜いて', level: 2, u: [1, 2] },
    carry: { label: '前へ運ぶ', say: '運んで', level: 3, u: [0.4, 0.6] },
    hold: { label: '止める', say: null, level: 2, u: [0.6, 1] },
    hop: { label: '跳ぶ', say: '跳んで', level: 2, u: [0, 0], hop: true },
    step: { label: '前へ入る', say: null, level: 5, u: [0.4, 0.6], swish: true },
    short: { label: '小さく引く', say: null, level: 2, u: [0, 0.4] },
  };
  const swing = (key, seconds) => ({ ...SWING[key], seconds });

  const VOLLEY = {
    ready: { label: '構える', say: '構えて', level: 2, from: 'ready', to: 'ready' },
    split: { label: '跳ぶ', say: '跳んで', level: 2, from: 'ready', to: 'ready', hop: true },
    set: { label: '面を作る', say: null, level: 3, from: 'ready', to: 'set' },
    hit: { label: '前で受ける', say: null, level: 5, from: 'set', to: 'hit' },
    recover: { label: '構えに戻る', say: '戻って', level: 2, from: 'hit', to: 'ready' },
  };
  const volley = (key, seconds) => ({ ...VOLLEY[key], seconds });

  const SERVE = {
    ready: { label: '構える', say: '構えて', level: 2, u: [0, 0] },
    lift: { label: '上げる', say: '上げて', level: 2, u: [0, 0.5] },
    catch: { label: '捕る', say: null, level: 2, u: [0.5, 1] },
    lower: { label: '下ろす', say: '下ろして', level: 2, u: [1, 2] },
    hit: { label: '上で鳴らす', say: null, level: 5, u: [0.5, 0.76], swish: true },
    through: { label: '振り切る', say: null, level: 3, u: [0.76, 1] },
    release: { label: '抜く', say: '抜いて', level: 2, u: [1, 2] },
  };
  const SMASH = {
    ready: { label: '構える', say: '構えて', level: 2, u: [0, 0] },
    point: { label: '横を向く', say: '向いて', level: 2, u: [0, 0.5] },
    hold: { label: '指さす', say: null, level: 2, u: [0.5, 1] },
    lower: { label: '下ろす', say: '下ろして', level: 2, u: [1, 2] },
    turn: { label: '横を向く', say: '向いて', level: 2, u: [0, 0.3] },
    back: { label: '下がる', say: '下がって', level: 2, u: [0.3, 0.5] },
    hit: { label: '上で鳴らす', say: null, level: 5, u: [0.5, 0.76], swish: true },
    through: { label: '振り切る', say: null, level: 3, u: [0.76, 1] },
    release: { label: '抜く', say: '抜いて', level: 2, u: [1, 2] },
  };
  const LOB = {
    ready: { label: '構える', say: '構えて', level: 2, u: [0, 0] },
    low: { label: '低く引く', say: '下げて', level: 2, u: [0, 0.4] },
    back: { label: '下がる', say: '下がって', level: 2, u: [0, 0.4] },
    lift: { label: '持ち上げる', say: '上げて', level: 3, u: [0.4, 1] },
    release: { label: '抜く', say: '抜いて', level: 2, u: [1, 2] },
    recover: { label: '前へ戻る', say: '戻って', level: 2, u: [1, 2] },
  };
  const lob = (key, seconds) => ({ ...LOB[key], seconds });
  const smash = (key, seconds) => ({ ...SMASH[key], seconds });
  const serve = (key, seconds) => ({ ...SERVE[key], seconds });

  const STROKES = [
    { id: 'forehand', name: 'フォアハンド' },
    { id: 'backhand', name: 'バックハンド' },
    { id: 'volley', name: 'ボレー' },
    { id: 'serve', name: 'サーブ' },
    { id: 'return', name: 'リターン' },
    { id: 'lob', name: 'ロブ' },
    { id: 'smash', name: 'スマッシュ' },
  ];

  const STAGES = [
    {
      id: 'notice',
      stroke: 'forehand',
      title: '構えで抜く',
      place: '家',
      needs: 'ラケット',
      goal: '構えで力んでいることに気づき、抜けるようになる',
      steps: [
        '反対の手をラケットの首に添え、先を手より高くして構える。',
        '「握って」の声で、全力の7割くらいまで握る。',
        '「抜いて」の声で、ラケットの重さを反対の手に預ける。',
      ],
      cue: 'ラケットの重みを、反対の手に渡す',
      question: '抜いたとき、重みが反対の手に移りましたか',
      when: '抜いたあと',
      basis: { level: 'trial', text: '構えで反対の手にラケットを支えさせる方法は、協会の指針とコーチの解説で一致しています。わざと握ってから抜く部分は、このアプリで加えたもので、効果を確かめた資料は見つけられませんでした。', sources: ['ta', 'ttt-wrist', 'reid'] },
      limit: 3,
      view: 'grip',
      reps: 6,
      phases: [
        { label: '握る', say: '握って', level: 7, seconds: 3 },
        { label: '抜く', say: '抜いて', level: 2, seconds: 5 },
      ],
    },
    {
      id: 'turn',
      stroke: 'forehand',
      title: '体から回って振る',
      place: '家（ラケットを振れる広さ）',
      small: '部屋が狭いときは、ラケットの代わりに、半分に折ったタオルの端を持って振ります。',
      needs: 'ラケット',
      goal: '腕の力ではなく、体の回転でラケットを走らせる',
      steps: [
        '「引いて」の声で、反対の手を添えたまま体ごと横を向き、後ろの足に乗る。',
        'へそを正面に向ける勢いで振る。ラケットは後からついてくる。',
        '風を切る音が体の後ろで鳴ったら、早く力んだ合図。次は静かに始める。',
      ],
      cue: '「ビュッ」という音を、体の前で鳴らす',
      question: '風を切る音が、体の前で鳴りましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'research', text: 'プロと上級ジュニアの比較で、腰と胴の回転のタイミングに差がありました。論文は、この回転の指導を勧めています。対象は13人で、初心者での効果を調べたものではありません。音を体の前で鳴らす合図は、このアプリで加えたものです。', sources: ['landlinger', 'ttt-loose', 'aylex'] },
      limit: 4,
      view: 'swing',
      reps: 10,
      phases: [swing('ready', 1.2), swing('back', 1.4), swing('hit', 0.6), swing('through', 0.8), swing('release', 2)],
    },
    {
      id: 'wall',
      stroke: 'forehand',
      title: '壁に打って、抜く',
      place: '壁打ちができる場所',
      needs: 'ラケットと球',
      goal: '球が返ってくる間に、構えで力を抜く',
      steps: [
        '壁から5〜6メートル離れ、ネットの高さ（約1メートル）より上に的を決める。',
        '球を落として弾ませ、半分の速さで的へ打つ。返ってきた球は打たずに止める。',
        '反対の手をラケットに添えて重みを預け、息を吐いてから次を打つ。',
        '3球続けて力まず打てたら、止めずに続ける。間に合わないときは2回弾ませる。',
      ],
      cue: '打ったら、ラケットの重みを反対の手に渡す',
      question: '次の球を打つ前に、構えで力を抜けましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'coach', text: '壁にネットと的の印を付けて狙う練習を英国の協会が、5〜6メートルほど離れてゆっくり打つ方法を初心者向けの記事が紹介しています。1球ごとに止めて力を抜く部分は、早い返球で焦らないように、このアプリで加えたものです。', sources: ['lta', 'teachme', 'ttt-loose'] },
      limit: 5,
      view: 'timer',
      seconds: 90,
    },
    {
      id: 'back-ready',
      stroke: 'backhand',
      title: '反対の手で準備する',
      place: '家（ラケットを前に出せる広さ）',
      needs: 'ラケット',
      goal: '反対の手を使い、利き手で引っ張らない',
      when: '構えてから止めるまで',
      limit: 3,
      view: 'swing',
      motion: 'carry',
      reps: 8,
      phases: [swing('ready', 1.4), swing('back', 1.6), swing('carry', 1.4), swing('hold', 1), swing('release', 2)],
      variants: {
        two: {
          steps: [
            '利き手を下、反対の手を上にして、すき間なく握る。利き手は、親指と人差し指を輪にして添えるだけにする。',
            '「引いて」の声で、体ごと反対の手の側へ横を向く。',
            '「運んで」の声で、反対の手でゆっくり押し、体の前で止める。',
          ],
          cue: 'ラケットの面を、反対の手のひらで前へ押す',
          question: '反対の手で、ラケットを前へ運べましたか',
          basis: { level: 'coach', text: '両手打ちは反対の手が主に動かすと、米国の協会とテニスの専門サイトが説明しています。利き手を指2本にする方法も、専門サイトが紹介しています。ゆっくり運んで止める部分は、このアプリで加えたものです。', sources: ['usta-back', 'tcom-back', 'ta'] },
        },
        one: {
          steps: [
            '反対の手でラケットの首を持ち、重みを預ける。利き手は軽く添える。',
            '「引いて」の声で、反対の手でラケットを引きながら、体ごと横を向く。',
            '「運んで」の声で反対の手を離し、横を向いたままゆっくり前へ運んで止める。',
          ],
          cue: 'ラケットの重みを、反対の手で後ろへ運ぶ',
          question: '反対の手で、ラケットを引けましたか',
          basis: { level: 'coach', text: '片手打ちでは、反対の手でラケットの首を支えて準備することを、豪州の指針が示しています。ゆっくり運んで止める部分は、このアプリで加えたものです。', sources: ['ta'] },
        },
      },
    },
    {
      id: 'back-swing',
      stroke: 'backhand',
      title: '横から振り抜く',
      place: '家（ラケットを振れる広さ）',
      small: '部屋が狭いときは、ラケットの代わりに、半分に折ったタオルの端を持って振ります。',
      needs: 'ラケット',
      goal: '横を向いた体から、腕で引っ張らずに振る',
      question: '風を切る音が、体の前で鳴りましたか',
      when: '構えてから振り始めるまで',
      limit: 4,
      view: 'swing',
      motion: 'loose',
      reps: 10,
      phases: [swing('ready', 1.2), swing('back', 1.4), swing('hit', 0.6), swing('through', 0.8), swing('release', 2)],
      variants: {
        two: {
          steps: [
            '「引いて」の声で、両手のまま体ごと横を向き、後ろの足に乗る。',
            '前の足を踏み出し、へそを正面に向ける勢いで振る。',
            '利き手側の肩の上まで振り抜き、「抜いて」の声で構えに戻る。',
          ],
          cue: '「ビュッ」という音を、踏み出した足の前で鳴らす',
          basis: { level: 'research', text: '総説では、両手打ちは片手打ちより体の回転を多く使うとまとめています。この練習の効果を調べたものではありません。音の合図は、このアプリで加えたものです。', sources: ['genevois', 'ta', 'lta-back'] },
        },
        one: {
          steps: [
            '「引いて」の声で、反対の手でラケットの首を持ったまま横を向き、後ろの足に乗る。',
            '前の足を踏み出し、反対の手を離して振る。手首は手のひら側へ折らない。',
            '体は横向きのまま、両腕を前と後ろへ開く。「抜いて」の声で構えに戻る。',
          ],
          cue: '「ビュッ」という音を、踏み出した足より前で鳴らす',
          basis: { level: 'research', text: '総説では、片手打ちは肩やひじなど腕の動きを多く使うとまとめています。手首が手のひら側へ折れる打ち方では、テニス肘が多いという報告もあります。横向きのまま腕を開く形は、豪州の指針によります。音の合図は、このアプリで加えたものです。', sources: ['genevois', 'ta'] },
        },
      },
    },
    {
      id: 'back-wall',
      stroke: 'backhand',
      title: '壁に返して、抜く',
      place: '壁打ちができる場所',
      needs: 'ラケットと球',
      goal: '球が返ってくる間に、構えで力を抜く',
      question: '次の球を打つ前に、構えで力を抜けましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'coach', text: '壁にネットと的の印を付けて狙う練習を英国の協会が、5〜6メートルほど離れてゆっくり打つ方法を初心者向けの記事が紹介しています。1球ごとに止めて力を抜く部分は、このアプリで加えたものです。', sources: ['lta', 'teachme', 'lta-back'] },
      limit: 5,
      view: 'timer',
      seconds: 90,
      variants: {
        two: {
          steps: [
            '壁から5〜6メートル離れて横を向き、ネットの高さ（約1メートル）より上に的を決める。',
            '利き手で球を落とし、弾む間に両手で握る。半分の速さで的へ打ち、返ってきた球は打たずに止める。',
            '反対の手にラケットの重みを預け、息を吐いてから次を打つ。',
            '3球続けて力まず打てたら、止めずに続ける。間に合わないときは2回弾ませる。',
          ],
          cue: '打ったら、ラケットの重みを反対の手に渡す',
        },
        one: {
          steps: [
            '壁から5〜6メートル離れて横を向き、ネットの高さ（約1メートル）より上に的を決める。',
            '反対の手で、踏み出す足より前に球を落とす。半分の速さで的へ打ち、返ってきた球は打たずに止める。',
            '反対の手でラケットの首を持って重みを預け、息を吐いてから次を打つ。',
            '3球続けて力まず打てたら、止めずに続ける。間に合わないときは2回弾ませる。',
          ],
          cue: '打ったら、ラケットの首を反対の手に渡す',
        },
      },
    },
    {
      id: 'volley-set',
      stroke: 'volley',
      title: '面を見せて受ける',
      place: '家（ラケットを前に出せる広さ）',
      needs: 'ラケット',
      goal: '大きく振らずに、体の前で受ける形を覚える',
      steps: [
        'ラケットの先を手首より高くして、体の前で構える。',
        '体を少し横に向け、来る球に面を見せる。後ろへは引かない。',
        '反対側の足を踏み出し、面を見せたまま体ごと短く前へ運ぶ。',
      ],
      cue: '来る球を、ラケットの面でつかまえる',
      question: '大きく振らずに、体の前で受けられましたか',
      when: '構えてから面を作るまで',
      basis: { level: 'coach', text: '同じ握り、手首より高いラケットの先、反対の足の踏み出し、体の前での打点は、協会の指針とコーチの解説で一致しています。', sources: ['ta', 'ttt-volley'] },
      limit: 4,
      view: 'volley',
      reps: 10,
      phases: [volley('ready', 1.4), volley('set', 1), volley('hit', 0.6), volley('recover', 2)],
    },
    {
      id: 'volley-step',
      stroke: 'volley',
      title: '足から動く',
      place: '家（左右に1歩ずつ動ける広さ）',
      small: '下の階に響くときは、跳ばずに、かかとを軽く浮かせてから沈みます。',
      needs: 'ラケット',
      goal: '小さく跳んだ着地から、足で球へ近づく',
      steps: [
        '相手が打つ瞬間を思い浮かべ、「跳んで」の声で両足で小さく跳ぶ。高さは要らない。',
        '着地したら、球の来る側の足で向きを変えながら面を作る。',
        '反対側の足を踏み出して前で受け、すぐ構えへ戻る。',
      ],
      cue: '着いた足で、すぐ床を押して動き出す',
      question: '手より先に、足が動きましたか',
      when: '構えてから面を作るまで',
      basis: { level: 'coach', text: '小さく跳び、外側の足、反対の足の順に動く方法を、コーチが解説しています。', sources: ['ttt-split', 'ttt-volley'] },
      limit: 4,
      view: 'volley',
      reps: 10,
      phases: [volley('ready', 1.2), volley('split', 0.7), volley('set', 0.7), volley('hit', 0.6), volley('recover', 2)],
    },
    {
      id: 'volley-wall',
      stroke: 'volley',
      title: '壁の球を受け止める',
      place: '壁打ちができる場所',
      needs: 'ラケットと球',
      goal: '球の勢いを借りて、短い動きで返す',
      steps: [
        '壁から2メートルほど離れ、ラケットを体の前で構える。',
        '反対の手で、胸の高さの壁へ球を軽く投げる。',
        '弾む前に面でつかまえるつもりで受け、壁へふわりと返す。返ってきた球は手で捕る。',
        '3回続けてできたら、捕らずに2回、3回と続ける。45秒でフォア側とバック側を入れ替える。',
      ],
      cue: '球が当たる音を、体の前で短く鳴らす',
      question: '振らずに、壁の同じあたりへ返せましたか',
      when: '構えてから面を作るまで',
      basis: { level: 'coach', text: '壁の近くで、弾ませずに短い動きで返す練習を、英国の協会と初心者向けの記事が紹介しています。軽く投げた球から始めて手で捕る部分は、このアプリで加えたものです。', sources: ['lta-solo', 'teachme', 'ttt-volley'] },
      limit: 5,
      view: 'timer',
      seconds: 90,
    },
    {
      id: 'serve-toss',
      stroke: 'serve',
      title: '球をそろえて上げる',
      place: '家（球が天井に当たらない所）',
      small: '天井が低いときは、球を放さず、腕をまっすぐ上げて止めるところまでにします。',
      needs: 'ラケットと球1つ',
      goal: '利き手の力を抜いたまま、同じ所へ球を上げる',
      steps: [
        '横を向いて立ち、利き手のラケットはだらりと下げる。反対の手に球を持つ。',
        '「上げて」の声で、ひじを曲げずに腕を上げ、目の高さで球を放す。',
        '頭の真上ではなく、少し前の利き手寄りへ上げる。腕は上げたまま、同じ手で捕る。',
      ],
      cue: '高い棚の上に、球をそっと置く',
      question: '腕を伸ばした所へ、球が戻ってきましたか',
      when: '球を上げている間',
      basis: { level: 'coach', text: '目の高さで放すことは豪州の指針、腕を曲げずに肩から上げることはコーチの解説にあります。総説では、球が頭に近すぎると腕が上がりすぎ、肩を痛めやすくなると説明しています。同じ手で捕る部分は、このアプリで加えたものです。', sources: ['ta', 'pyc', 'kovacs'] },
      limit: 3,
      view: 'serve',
      motion: 'toss',
      reps: 10,
      phases: [serve('ready', 1.6), serve('lift', 1), serve('catch', 1), serve('lower', 2.4)],
    },
    {
      id: 'serve-throw',
      stroke: 'serve',
      title: '投げるように振る',
      place: '家（腕を上げて振れる広さ）',
      small: 'タオルが天井や照明に当たるときは、クッションにひざをついて振ります。ラケットは室内では使いません。',
      needs: 'タオル',
      goal: '腕で押さずに、球を投げる動きで上へ振る',
      steps: [
        '半分に折ったタオルの端を利き手で持ち、横を向く。',
        '「上げて」の声で両腕を上げ、後ろの足に乗る。ひじを曲げ、タオルを背中側へ垂らす。',
        '前の足へ乗りながら、頭より少し前の高い所へ投げるように振る。',
        '腕を途中で止めず、反対側の腰まで振り切る。',
      ],
      cue: '「ビュッ」という音を、頭の少し前の高い所で鳴らす',
      question: '風を切る音が、高い所で鳴りましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'coach', text: '英国の協会は、サーブは球を投げる動きと同じだと説明し、上から投げる練習から始めるよう勧めています。豪州の指針も、投げる動きを基本にしています。タオルと音を使う部分は、このアプリで加えたものです。', sources: ['lta-serve', 'ta'] },
      limit: 4,
      view: 'serve',
      motion: 'loose',
      reps: 10,
      phases: [serve('ready', 1.2), serve('lift', 1.6), serve('hit', 0.5), serve('through', 0.7), serve('release', 2.2)],
    },
    {
      id: 'serve-wall',
      stroke: 'serve',
      title: '壁に投げるように打つ',
      place: '壁打ちができる場所',
      needs: 'ラケットと球',
      goal: '球があっても、投げる動きのまま打つ',
      steps: [
        '壁から6メートルほど離れて横を向き、目の高さあたりに的を決める。',
        '半分の速さで打ち、返ってきた球は打たずに止める。上げた球がずれたら、打たずに捕る。',
        '1球ごとにラケットをだらりと下げ、息を吐く。1セットは10球までにする。',
        '続けて的に届いたら、12メートルまで少しずつ下がり、的をネットの高さ（約1メートル）のすぐ上へ下げる。',
      ],
      cue: '的の向こうへ、ラケットの先を投げるように振る',
      question: '投げる動きのまま、的の近くへ打てましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'coach', text: '壁にネットの線と的を描き、約12メートル離れて打つ方法を、テニスの専門サイトが紹介しています。6メートルから始めることと10球までという区切りは、このアプリの仮の目安です。', sources: ['tcom', 'lta-serve', 'kovacs'] },
      limit: 5,
      view: 'timer',
      seconds: 90,
    },
    {
      id: 'return-short',
      stroke: 'return',
      title: '壁の前で、小さく引く',
      place: '家（背中側に壁がある所）',
      small: '壁を傷つけそうなときは、カーテンの前に立つか、ラケットの代わりに半分に折ったタオルを使います。',
      needs: 'ラケット',
      goal: '引きを小さくして、速い球に遅れない',
      steps: [
        '壁に背を向け、かかとから壁までラケット1本分（約70センチ）空けて構える。',
        '「引いて」の声で体ごと横を向く。ラケットは壁に触れさせず、体の横で止める。',
        '「運んで」の声で、体の前までゆっくり押し、止める。',
        '前半はフォア側、後半はバック側で行う。',
      ],
      cue: 'ラケットを視界に入れておく',
      question: '壁に触れず、体の向きだけで準備できましたか',
      when: '構えてから止めるまで',
      basis: { level: 'coach', text: '引きを普段より小さくすることは、豪州の指針とコーチの解説で一致しています。ネットを背にして、触れないように引く練習もあります。家の壁で代用する部分は、このアプリで加えたものです。', sources: ['ta', 'tcom-return', 'sp-short'] },
      limit: 3,
      view: 'return',
      motion: 'short-carry',
      wall: true,
      reps: 10,
      phases: [swing('ready', 1.4), swing('back', 1), swing('carry', 1), swing('hold', 0.8), swing('release', 1.8)],
    },
    {
      id: 'return-step',
      stroke: 'return',
      title: '跳んで、前へ入る',
      place: '家（前へ1歩踏み出せる広さ）',
      small: '下の階に響くときは、跳ばずに、かかとを軽く浮かせてから沈みます。部屋が狭いときは、ラケットの代わりに半分に折ったタオルを使います。',
      needs: 'ラケット',
      goal: '着地からすぐ横を向き、前へ体重を乗せる',
      steps: [
        '相手が球を上げる姿を思い浮かべ、「跳んで」の声で両足で小さく跳ぶ。',
        '着地したら、ラケットではなく体で横を向く。引きは小さくする。',
        '反対の足を前へ踏み出し、体の前で小さく振る。',
        '前半はフォア側、後半はバック側で行う。',
      ],
      cue: '来る球を、迎えに行く',
      question: '着地から止まらずに、前へ入れましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'coach', text: '相手のサーブに合わせて小さく跳び、引きを小さくしても体重は前へ移すよう、コーチが教えています。声に合わせて1人で行う部分は、このアプリで加えたものです。', sources: ['tcom-return', 'lta-return', 'ta'] },
      limit: 4,
      view: 'return',
      motion: 'short',
      reps: 10,
      phases: [swing('ready', 1.2), swing('hop', 0.7), swing('short', 0.6), swing('step', 0.4), swing('through', 0.6), swing('release', 2)],
    },
    {
      id: 'return-wall',
      stroke: 'return',
      title: '出して、小さく返す',
      place: '壁打ちができる場所',
      needs: 'ラケットと球',
      goal: '早い返球にも、小さい引きで間に合わせる',
      steps: [
        '壁から8メートルほど離れ、球を落として7割の速さで壁へ打つ。',
        '打ったらすぐ構え、球が壁に当たる瞬間に小さく跳ぶ。',
        '1回弾んだ球を、小さく引いて前で返す。次の球は打たずに止める。',
        '3回続けて前で打てたら、1メートルずつ近づく。4メートルまでを目標にする。',
      ],
      cue: '来た勢いのまま、壁へ押し返す',
      question: '体の前で打てましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'coach', text: '壁へサーブを打ち、返った球をすぐ打ち返す練習があります。壁に近いほど、反応の時間は短くなります。肩を休めるために落とした球で始めることと、距離は、このアプリで決めたものです。', sources: ['sp-return', 'lta', 'lta-return'] },
      limit: 5,
      view: 'timer',
      seconds: 90,
    },
    {
      id: 'lob-lift',
      stroke: 'lob',
      title: '下から、高く上げる',
      place: '家（腕を上げられる広さ）',
      small: '腕が天井や照明に当たるときは、クッションにひざをついて行います。',
      needs: 'タオル',
      goal: '低い所から頭の上まで、ゆっくり振る',
      steps: [
        '半分に折ったタオルの端を利き手で持ち、体の前で構える。',
        '「下げて」の声で横を向き、ひざを曲げて、手を腰より低く下ろす。',
        '「上げて」の声で、ひざを伸ばしながら、手を頭より高い所まで持ち上げる。',
        '前半はフォア側、後半はバック側で行う。',
      ],
      cue: '球を、屋根の上へ乗せる',
      question: '急がずに、頭の上まで持ち上げられましたか',
      when: '構えてから持ち上げ終わるまで',
      basis: { level: 'coach', text: '下から上へ、普段のストロークよりゆっくり振り、高い所で終えると、大学の教材が説明しています。ひざを曲げて球の下へ入ることは、コーチが勧めています。タオルで行う部分は、このアプリで加えたものです。', sources: ['uga-lob', 'tcom-lob'] },
      limit: 3,
      view: 'serve',
      motion: 'lob',
      reps: 10,
      phases: [lob('ready', 1.4), lob('low', 1), lob('lift', 1.4), lob('release', 2)],
    },
    {
      id: 'lob-back',
      stroke: 'lob',
      title: '下がって、時間を作る',
      place: '家（横向きに2歩下がれる広さ）',
      small: '下がれないときは、その場で足踏みします。腕が天井や照明に当たるときは、手を肩の高さで止めます。',
      needs: 'タオル',
      goal: '押し込まれても、慌てずに高く返して戻る',
      steps: [
        '「下がって」の声で横を向き、小さく2歩下がりながら、手を低く下ろす。後ろ向きには走らない。',
        '後ろの足で止まり、「上げて」の声で、手を頭の上までゆっくり持ち上げる。',
        '「戻って」の声で、すぐ元の位置へ戻って構える。',
        '前半はフォア側、後半はバック側で行う。',
      ],
      cue: '球が空にある間に、元の場所へ戻る',
      question: '下がっても、ゆっくり持ち上げられましたか',
      when: '構えてから持ち上げ終わるまで',
      basis: { level: 'coach', text: '守りのロブは動きながら練習し、後ろの足に乗って打つ形も使うよう、コーチが勧めています。高く上げるほど、戻る時間が増えます。後ろへ2歩という動きは、このアプリで決めたものです。', sources: ['tcom-lob', 'tcom-high'] },
      limit: 4,
      view: 'serve',
      motion: 'lob-back',
      reps: 8,
      phases: [lob('ready', 1.4), lob('back', 1.2), lob('lift', 1.2), lob('recover', 2.2)],
    },
    {
      id: 'lob-wall',
      stroke: 'lob',
      title: '壁の高い所へ当てる',
      place: '壁打ちができる場所（できれば高さ4メートル以上の壁）',
      small: '壁が4メートルより低いときは、上端から1メートル以上下に目印を決めます。',
      needs: 'ラケットと球',
      goal: '力まずに、同じ高さへ持ち上げる',
      steps: [
        '壁から5メートルほど離れ、高さ2〜3メートルの間に目印を決める。',
        '球を落とし、面を少し上に向けて、下からゆっくり持ち上げる。フォアとバックを交互に行う。',
        '最初は、返ってきた球を手で捕る。3回続けて目印に当たったら、1回弾ませて続ける。',
        '壁を越えそうなら、力ではなく面の向きで低くする。',
      ],
      cue: '壁の高い所へ、球をそっと置く',
      question: '決めた高さに当てられましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'coach', text: '守りのロブは面を開き、強さより高さと深さを狙うよう、コーチが勧めています。壁に当てる練習にした部分と、距離や高さは、このアプリで決めた仮の目安です。', sources: ['tcom-lob', 'tcom-high'] },
      limit: 4,
      view: 'timer',
      seconds: 90,
    },
    {
      id: 'smash-point',
      stroke: 'smash',
      title: '横を向いて、指さす',
      place: '家（腕を上げられる広さ）',
      small: '腕が天井や照明に当たるときは、クッションにひざをついて行います。',
      needs: 'タオル',
      goal: '高い球を見たら、すぐ体ごと横を向く',
      steps: [
        '半分に折ったタオルの端を利き手で持ち、胸の前で構える。',
        '「向いて」の声で利き手側の足を引き、体ごと横を向く。同時に両腕を上げる。',
        '反対の手で、落ちてくる球を思い浮かべて指さす。利き手のひじは肩の高さまで上げて待つ。',
      ],
      cue: '落ちてくる球を、指でさし続ける',
      question: '腕だけでなく、体ごと横を向けましたか',
      when: '横を向いて待っている間',
      basis: { level: 'coach', text: '横を向き、反対の手で球を追うことを、豪州の指針が示しています。タオルを使って形だけを練習する部分は、このアプリで加えたものです。', sources: ['ta'] },
      limit: 3,
      view: 'serve',
      motion: 'point',
      reps: 10,
      phases: [smash('ready', 1.6), smash('point', 0.8), smash('hold', 1.6), smash('lower', 2)],
    },
    {
      id: 'smash-step',
      stroke: 'smash',
      title: '下がって、上で振る',
      place: '家（横向きに2歩下がれる広さ）',
      small: '下がれないときは、その場で足踏みします。タオルが天井や照明に当たるときは、腕を振らず、下がるところまでにします。',
      needs: 'タオル',
      goal: '球の下へ先に入り、止まってから振る',
      steps: [
        '「向いて」の声で横を向き、反対の手で球を指さす。',
        '「下がって」の声で、横向きのまま小さく2歩下がる。後ろ向きには走らない。',
        '止まって前の足へ乗りながら、頭より少し前の高い所へタオルを振る。',
        '振り切ったら、「抜いて」の声で元の位置へ戻る。',
      ],
      cue: '「ビュッ」という音を、頭の少し前の高い所で鳴らす',
      question: '足を止めてから振れましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'coach', text: '球が落ちる所へ早く入り、細かく足を合わせてから振ることを、コーチが勧めています。投げる動きで前に打つ点は、豪州の指針によります。タオルと2歩という数は、このアプリで加えたものです。', sources: ['tcom-wall', 'ta'] },
      limit: 4,
      view: 'serve',
      motion: 'smash',
      reps: 8,
      phases: [smash('ready', 1.4), smash('turn', 0.8), smash('back', 1.2), smash('hit', 0.5), smash('through', 0.7), smash('release', 2.6)],
    },
    {
      id: 'smash-wall',
      stroke: 'smash',
      title: '弾ませて、続けて打つ',
      place: '壁打ちができる場所（地面が平らな所）',
      needs: 'ラケットと球',
      goal: '高く返った球の下へ入り、力まずに打つ',
      steps: [
        '壁から5メートルほど離れる。球を軽く上げ、壁の1メートルほど手前の地面へ、半分の速さで打つ。',
        '地面、壁の順に当たって高く返る。すぐ横を向いて指さし、小さな足で下へ入る。',
        '最初は、返ってきた球を手で捕る。3回続けてできたら、捕らずに同じ地面へ打つ。',
        '1セットは10球まで。頭より後ろへ飛んだ球は、追わずに見送る。',
      ],
      cue: '壁の手前の同じ地面へ、球を落とし続ける',
      question: '球の下へ入ってから打てましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'coach', text: '壁の手前の地面へ打ち、浮いた球をまた打つ練習を、コーチが紹介しています。ゆっくり始めて10回続けることが目標です。距離と、最初は捕ること、1セット10球までという区切りは、このアプリの仮の目安です。', sources: ['tcom-wall', 'snap'] },
      limit: 5,
      view: 'timer',
      seconds: 90,
    },
  ];

  const BASIS = {
    research: '研究の結果に沿った練習',
    coach: '協会やコーチが勧める練習',
    trial: 'このアプリ独自の試み',
  };
  const SOURCES = {
    'tcom-lob': { title: 'Tennis.com：コーチが教えるロブ', url: 'https://www.tennis.com/news/articles/master-every-stroke-lob' },
    'tcom-high': { title: 'Tennis.com：ロブは高く上げる', url: 'https://tennis.com/news/articles/tip-hit-your-lobs-higher' },
    'sg-lob': { title: 'ActiveSG：守りのロブの準備と振り抜き', url: 'https://www.activesgcircle.gov.sg/learn/tennis/how-to-execute-a-tennis-lob' },
    'uga-lob': { title: 'ジョージア大学の教材：スマッシュとロブ', url: 'https://open.online.uga.edu/tennis/chapter/smashandlob' },
    'lta-return': { title: '英国テニス協会：リターンの基本', url: 'https://www.lta.org.uk/play/tennis-tips-and-techniques/simple-steps-to-improve-your-return-of-serve/' },
    'tcom-return': { title: 'Tennis.com：コーチが教えるリターン', url: 'https://tennis.com/news/articles/master-every-stroke-return-of-serve' },
    'sp-return': { title: 'Sportplan：壁を使うサーブとリターン', url: 'https://www.sportplan.net/drills/Tennis/Serve-and-Return/React-After-The-Serve-TTH2705145.jsp' },
    'sp-short': { title: 'Sportplan：引きを小さくするリターン練習', url: 'https://www.sportplan.net/drills/Tennis/Serve-and-Return/Eliminate-unnecessary-backswing-TP0031.jsp' },
    'tcom-wall': { title: 'Tennis.com：コーチが勧める壁打ちの練習', url: 'https://www.tennis.com/news/articles/bouncing-off-the-walls-an-ode-to-the-backboard-and-5-practice-tips' },
    snap: { title: 'Sportplan：壁を使うスマッシュ練習', url: 'https://www.sportplan.net/drills/Tennis/Smash-Drills/Snap-It-Down-TTH2705144.jsp' },
    bear: { title: 'テニスベア：レベル一覧', url: 'https://www.tennisbear.net/level' },
    ntrp: { title: '米国テニス協会の級の説明（NTRP、Active.com 掲載）', url: 'https://www.active.com/tennis/articles/ntrp-guidelines-what-level-of-player-are-you?page=2' },
    genevois: { title: '両手打ちと片手打ちのバックハンドの総説（Genevois ほか 2015）', url: 'https://www.jssm.org/jssm-14-194.xml-Fulltext' },
    'lta-back': { title: '英国テニス協会：初心者のバックハンド', url: 'https://www.lta.org.uk/play/tennis-tips-and-techniques/how-to-hit-a-tennis-backhand' },
    'usta-back': { title: '米国テニス協会：両手打ちを動かす手', url: 'https://www.usta.com/en/home/improve/tips-and-instruction/national/improve-your-tennis-game--the-driving-force-in-your-two-handed-b.html' },
    'tcom-back': { title: 'Tennis.com：両手打ちの反対の手', url: 'https://tennis.com/news/articles/tip-remember-the-other-hand' },
    kovacs: { title: 'サーブの動きと肩の負担の総説（Kovacs・Ellenbecker 2011）', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3445225' },
    'lta-serve': { title: '英国テニス協会：1人でできるサーブ練習', url: 'https://www.lta.org.uk/advantage-home/content/how-to-practice-your-serve-without-a-partner/' },
    tcom: { title: 'Tennis.com：壁に向かって打つサーブ練習', url: 'https://tennis.com/news/articles/tip-quick-service' },
    pyc: { title: 'PlayYourCourt：初心者のサーブの手順', url: 'https://www.playyourcourt.com/news/how-to-hit-a-beginner-serve/' },
    chua: { title: '外へ意識を向ける効果のメタ分析（Chua ほか 2021）', url: 'https://digitalscholarship.unlv.edu/kns_fac_articles/428' },
    reid: { title: 'フォアハンドの動きと練習法の総説（Reid ほか 2013）', url: 'https://jssm.org/jssm-12-225.xml-Fulltext' },
    landlinger: { title: 'プロと上級ジュニアのフォアハンド比較（Landlinger ほか 2010）', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3761808' },
    christensen: { title: '握りの強さと振りの速さの実験（Christensen ほか 2016）', url: 'https://vbn.aau.dk/ws/files/241403393/ChristensenEtAl2016.pdf' },
    furuya: { title: 'ボレーの動きと筋肉の働き（Furuya ほか 2021）', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8439447/' },
    ta: { title: 'テニスオーストラリアの技術指針（5〜10歳向けの項目）', url: 'https://www.tennis.com.au/wp-content/uploads/2014/11/Technical-and-Tactical-fundamentals-guidelines_low-res.pdf' },
    feel: { title: 'Feel Tennis：打ち方ごとの握りの強さ', url: 'https://www.feeltennis.net/grip-pressure/' },
    'ttt-loose': { title: '動画 Top Tennis Training：力を抜いたフォアハンド', url: 'https://www.youtube.com/watch?v=896_TAzFGd4' },
    'ttt-wrist': { title: '動画 Top Tennis Training：手首は緩めるか固めるか', url: 'https://www.youtube.com/watch?v=lVSN-JEXPwM' },
    aylex: { title: '動画 Aylex Tennis Academy：力まないフォアハンド', url: 'https://www.youtube.com/watch?v=xZeKgj1w5rg' },
    'ttt-volley': { title: '動画 Top Tennis Training：ボレーの3つの手順', url: 'https://www.youtube.com/watch?v=xhSk2q2FR28' },
    'ttt-split': { title: '動画 Top Tennis Training：スプリットステップ', url: 'https://www.youtube.com/watch?v=J1UhPl1UrYs' },
    lta: { title: '英国テニス協会：家でできる練習', url: 'https://www.lta.org.uk/play/tennis-at-home/at-home-tennis-drills' },
    'lta-solo': { title: '英国テニス協会：1人でできる練習', url: 'https://www.lta.org.uk/advantage-home/content/how-to-train-and-practice-tennis-skills-by-yourself/' },
    teachme: { title: 'TeachMe.To：初心者が1人でできる7つの練習', url: 'https://teachme.to/blog/how-to-practice-tennis-at-home-7-solo-drills-for-beginners' },
    essential: { title: '動画 Essential Tennis：初心者のボレー練習', url: 'https://www.youtube.com/watch?v=xB6FWtFd1ys' },
    'essential-grip': { title: '動画 Essential Tennis：握りの強さ', url: 'https://www.youtube.com/watch?v=UpONDGUgIp4' },
  };

  const SPOTS = {
    none: { label: '特にない', tip: 'その調子です。次のセットも同じ速さで続けましょう。' },
    hand: { label: '手・前腕', tip: '構えで反対の手にラケットの重さを預けてから、次の動きに入りましょう。' },
    shoulder: { label: '肩・首', tip: '構える前に肩を一度すくめ、すとんと落としてから始めましょう。' },
    face: { label: 'あご・息', tip: '動き始めから動き終わりまで、細く長く息を吐きましょう。' },
  };
  const SUCCESS = ['ほとんどない', '半分くらい', 'ほとんどできた'];
  const LOOSEST_SAFE_GRIP = 2;

  // 練習をやめた段階。付けた記録を見られるように、名前と目安だけ残す。
  const RETIRED_STAGES = [
    { id: 'pendulum', stroke: 'forehand', title: '重みで揺らす', limit: 4 },
    { id: 'swish', stroke: 'forehand', title: '音を前で鳴らす', limit: 4 },
    { id: 'mini', stroke: 'forehand', title: 'ゆっくり続ける', limit: 5 },
    { id: 'rally', stroke: 'forehand', title: 'ラリーで抜く', limit: 5 },
    { id: 'drop', stroke: 'forehand', title: '落とした球を打つ', limit: 5 },
    { id: 'volley-catch', stroke: 'volley', title: '近い球を受け止める', limit: 5 },
    { id: 'volley-deep', stroke: 'volley', title: '狙った所へ運ぶ', limit: 5 },
    { id: 'volley-net', stroke: 'volley', title: '前衛の位置で続ける', limit: 5 },
  ];

  const stageById = (id) => STAGES.find((stage) => stage.id === id);
  const BACKHANDS = {
    two: { name: '両手打ち', text: '始めたばかりの人に、英国の協会が勧めている打ち方です。' },
    one: { name: '片手打ち', text: '身につくまでに時間がかかります。きつく握ったまま悪い形で打つと、テニス肘につながりやすくなります。' },
  };
  const stageFor = (stage, backhand) => (stage.variants ? { ...stage, ...stage.variants[backhand] } : stage);
  const stagesOf = (stroke) => STAGES.filter((stage) => stage.stroke === stroke);
  const setsOf = (sets, stroke) => sets.filter((set) => stageById(set.stage)?.stroke === stroke);

  function isGood(set) {
    return set.success === 2 && set.tension >= LOOSEST_SAFE_GRIP && set.tension <= stageById(set.stage).limit;
  }
  const isHard = (set) => set.success === 0 || set.tension >= 7;

  // 直近の2セットだけで決める。戻ってきた段階で昔の成績を数えると、練習せずに通過してしまう。
  function advise(allSets, stroke) {
    const stages = stagesOf(stroke);
    const sets = setsOf(allSets, stroke);
    const last = sets.at(-1);
    if (!last) return { move: 'stay', stage: stages[0].id };
    const index = stages.findIndex((stage) => stage.id === last.stage);
    const recent = sets.slice(-2);
    const pair = recent.length === 2 && recent.every((set) => set.stage === last.stage);
    if (pair && recent.every(isGood)) {
      return index === stages.length - 1
        ? { move: 'finish', stage: last.stage }
        : { move: 'next', stage: stages[index + 1].id };
    }
    if (pair && recent.every(isHard) && index > 0) return { move: 'back', stage: stages[index - 1].id };
    return { move: 'stay', stage: last.stage };
  }

  function feedback(set) {
    if (set.tension < LOOSEST_SAFE_GRIP) {
      return '握りが緩すぎます。ラケットが飛ぶと危ないので、落とさずに支えられる強さまで戻しましょう。';
    }
    if (set.spot === 'none' && !isGood(set)) return '速さを落として、合図を1つだけ思い浮かべながら続けましょう。';
    return SPOTS[set.spot].tip;
  }

  const localDay = (time) => new Date(time).toLocaleDateString('sv-SE');

  function progress(allSets, stageId) {
    const sets = setsOf(allSets, stageById(stageId).stroke);
    const own = sets.filter((set) => set.stage === stageId);
    if (own.length === 0) return 'new';
    const passed = sets.some((set, i) => i > 0 && set.stage === stageId && sets[i - 1].stage === stageId && isGood(set) && isGood(sets[i - 1]));
    if (!passed) return 'trying';
    return new Set(own.filter(isGood).map((set) => localDay(set.at))).size >= 2 ? 'kept' : 'passed';
  }

  // ---- 2年の計画 ----
  // 3か月ずつ8つの時期。focus は重点の種目で、2つ目は測定で遅れている種目があれば入れ替わる。
  const PHASES = [
    { title: '続ける', aim: 'ミスで終わらず、同じ調子で打ち続ける', focus: ['forehand', 'backhand'], wall: 'フォアとバックを交互に、1バウンドで続ける。2歩より多く動かされたら、止めて最初からやり直す。', court: 'ラリーは10往復を目標にして、先に決めにいかない。' },
    { title: '深く返す', aim: '相手を後ろに下げる長さで打つ', focus: ['backhand', 'forehand'], wall: '壁から8メートルに下がり、高さ2メートル前後に当てて、山なりの球で返す。', court: 'ラリーの球を、サービスラインより後ろへ落とす。' },
    { title: 'コースを打ち分ける', aim: '同じ構えから左右に打つ', focus: ['serve', 'forehand'], wall: '左右に3メートル離して的を2つ決め、同じ構えから交互に狙う。', court: '打つ前にコースを決める。セカンドサーブも、狙う側を決めてから打つ。' },
    { title: '苦手を減らす', aim: '一通りのショットを、試合で逃げずに使う', focus: ['volley', 'smash'], wall: '前半はフォアとバックのボレーを交互に、後半はスマッシュを続ける。', court: 'ゲームで苦手なショットを避けずに打つ。終わったら、失点の理由を1つ書き残す。' },
    { title: '回転を使い分ける', aim: '攻める球と、時間を作る球を持つ', focus: ['backhand', 'lob'], wall: '下から上へ振る山なりの球と、切るように打つ低い球を、交互に打つ。', court: '攻められたら、スライスかロブで時間を作って戻る。' },
    { title: 'サーブとリターンを固める', aim: '最初の2球で崩れない', focus: ['serve', 'return'], wall: '12メートルからセカンドサーブを10球打つ。そのあと壁から4メートルに立ち、小さく引いて早い返球を返す。', court: 'サーブやリターンの次の1球を、どこへ打つか決めてから始める。' },
    { title: '得意な形を作る', aim: '点を取れるショットを1つ持つ', focus: ['forehand', 'volley'], wall: '得意なショットを1つ決める。2球は7割で返し、3球目だけ強く狙う。', court: '得意な形に持ち込めた回数を数える。決まったかどうかより、形を作れたかを見る。' },
    { title: '試合で出す', aim: '陣形と守りも含めて、点の取り方を選ぶ', focus: ['smash', 'backhand'], wall: '試合前のつもりで、測定の全種目を1回ずつ行う。', court: '市民大会か草トーナメントに出る。苦手な所を突かれたら、まず深く返して守る。' },
  ];
  const PLAN_MONTHS = PHASES.length * 3;
  // targets は開始から6、12、18、24か月後の目標。級の公式な基準ではなく、このアプリの仮の値。
  const TESTS = [
    { id: 'rally', stroke: 'forehand', title: 'フォアとバックの交互打ち', how: '壁から6メートル、1バウンド。高さ1〜2メートルの間に当てて、続いた回数を数える。', unit: '回', max: 999, targets: [15, 30, 50, 80] },
    { id: 'aim', stroke: 'backhand', title: 'コースの打ち分け', how: '壁から6メートル。幅1メートルの的を3メートル離して2つ決め、球を落として打つ。左右の的へフォアで10球、バックで10球打ち、当たった数を数える。', unit: '/20球', max: 20, targets: [8, 11, 14, 16] },
    { id: 'second', stroke: 'serve', title: 'セカンドサーブ', how: '壁から12メートル。試合で入れにいく速さで10球打ち、高さ1〜2メートルの間に当たった数を数える。', unit: '/10球', max: 10, targets: [5, 7, 8, 9] },
    { id: 'net', stroke: 'volley', title: 'ボレーの交互打ち', how: '壁から2メートル、ノーバウンド。フォアとバックを交互に続けた回数を数える。', unit: '回', max: 999, targets: [10, 20, 35, 50] },
    { id: 'quick', stroke: 'return', title: '早い返球への対応', how: '壁から4メートル、1バウンド。小さく引いて返し、フォアとバックを合わせて続いた回数を数える。', unit: '回', max: 999, targets: [8, 15, 25, 40] },
    { id: 'height', stroke: 'lob', title: 'ロブの高さ', how: '壁から5メートル。球を落として下から持ち上げ、フォアで5球、バックで5球打つ。高さ2〜3メートルの間に当たった数を数える。壁が低いときは、上端の1メートル下から2メートル下までを、毎回狙う。', unit: '/10球', max: 10, targets: [5, 7, 8, 9] },
    { id: 'overhead', stroke: 'smash', title: 'スマッシュの連続', how: '壁の手前の地面へ打ち、高く返った球をまた打つ。続いた回数を数える。', unit: '回', max: 999, targets: [3, 6, 10, 15] },
  ];
  function monthsSince(start, now) {
    const [year, month, day] = start.split('-').map(Number);
    const date = new Date(now);
    const months = (date.getFullYear() - year) * 12 + date.getMonth() + 1 - month - (date.getDate() < day ? 1 : 0);
    return Math.max(0, months);
  }
  const phaseAt = (start, now) => Math.min(PHASES.length - 1, Math.floor(monthsSince(start, now) / 3));
  const targetOf = (test, start, now) => test.targets[Math.min(test.targets.length - 1, Math.floor(monthsSince(start, now) / 6))];
  const latestTest = (results, id) => results.filter((result) => result.id === id).at(-1);
  function weakestStroke(results, start, now) {
    const behind = TESTS.map((test) => ({ stroke: test.stroke, ratio: (latestTest(results, test.id)?.value ?? Infinity) / targetOf(test, start, now) }))
      .filter(({ ratio }) => ratio < 1)
      .sort((a, b) => a.ratio - b.ratio);
    return behind[0]?.stroke;
  }
  // 慣れた人には混ぜた練習が役立つという報告に沿い、2種目を交互に行う。
  function menuFor(place, { start, sets, results }, now) {
    const { focus } = PHASES[phaseAt(start, now)];
    const weakest = weakestStroke(results, start, now);
    // サーブとスマッシュはどちらも肩を多く使うため、同じ日の壁打ちに並べない。
    const heavy = place === 'wall' && ['serve', 'smash'].includes(focus[0]) && ['serve', 'smash'].includes(weakest);
    const strokes = [focus[0], weakest && weakest !== focus[0] && !heavy ? weakest : focus[1]];
    const pick = (stroke) => {
      const stages = stagesOf(stroke);
      if (place === 'wall') return stages.at(-1);
      return stages[Math.min(stages.length - 2, stages.findIndex(({ id }) => id === advise(sets, stroke).stage))];
    };
    const picked = strokes.map(pick);
    return (place === 'wall' ? picked : [...picked, ...picked]).map((stage, i, all) => {
      const turn = all.slice(0, i + 1).filter(({ id }) => id === stage.id).length;
      const done = sets.filter((set) => set.stage === stage.id && localDay(set.at) === localDay(now)).length;
      return { stage, done: done >= turn };
    });
  }

  function duration(stage, slowness = 1) {
    if (stage.view === 'timer') return stage.seconds;
    return stage.reps * stage.phases.reduce((sum, phase) => sum + phase.seconds, 0) * slowness;
  }

  function positionAt(stage, elapsed, slowness = 1) {
    if (elapsed >= duration(stage, slowness)) return { done: true };
    if (stage.view === 'timer') return { done: false, remaining: Math.ceil(stage.seconds - elapsed) };
    const cycle = duration(stage, slowness) / stage.reps;
    const rep = Math.floor(elapsed / cycle);
    let rest = elapsed - rep * cycle;
    let index = 0;
    while (index < stage.phases.length - 1 && rest >= stage.phases[index].seconds * slowness) {
      rest -= stage.phases[index].seconds * slowness;
      index += 1;
    }
    return { done: false, rep: rep + 1, index, phase: stage.phases[index], ratio: rest / (stage.phases[index].seconds * slowness) };
  }

  const clamp = (x) => Math.min(1, Math.max(0, x));
  const ease = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;

  const BODY = [150, 185];
  const polar = ([x, y], degrees, length) => {
    const radians = (degrees * Math.PI) / 180;
    return [x + Math.sin(radians) * length, y - Math.cos(radians) * length];
  };

  function joints(pose) {
    if (pose.shoulder) return pose;
    const shoulder = polar(BODY, 90 + pose.trunk, 34);
    const other = polar(BODY, 270 + pose.trunk, 34);
    const hand = polar(shoulder, pose.arm, 52);
    return { shoulder, other, hand, throat: polar(hand, pose.racket, 30), head: polar(hand, pose.racket, 52), tip: polar(hand, pose.racket, 74) };
  }

  // 真上から見た角度。0度がネット方向、時計回りが正。u は 0=構え、0.4=引き終わり、0.6=打点、1=振り終わり、2=構えに戻る。
  const JOINTS = {
    loose: { trunk: [0, 70, -50, 0], arm: [20, 140, -70, 0.028], racket: [-20, 170, -130, 0.068, -85] },
    tense: { trunk: [0, 25, -15, 0], arm: [20, 125, -20, 0], racket: [55, 160, 15, 0] },
  };
  function poseAt(u, style = 'loose') {
    const angle = ([ready, back, target, delay, finish = target]) => {
      if (u > 1) return mix(finish, ready, ease(u - 1));
      if (u <= 0.4) return mix(ready, back, ease(u / 0.4));
      const swing = (v) => mix(back, target, ease((v - 0.4 - delay) / 0.4));
      if (u <= 0.6) return swing(u);
      // 打点の速度を引き継ぎ、腕と面の別々の補正で最後に逆向きに戻るのを防ぐ。
      const hit = swing(0.6), t = (0.2 - delay) / 0.4;
      const power = 6 * t * (1 - t) * (target - back) / (finish - hit);
      return mix(hit, finish, 1 - ((1 - u) / 0.4) ** power);
    };
    const joints = JOINTS[style];
    return { trunk: angle(joints.trunk), arm: angle(joints.arm), racket: angle(joints.racket) };
  }

  // バックハンドの見本。角度は poseAt と同じ。reach は肩から手までの見かけの長さ。
  // free は反対の腕の向きで、ラケットを支えている間は null にする。u はフォアハンドと同じ区切り。
  const BACK_READY = { trunk: 0, arm: -45, reach: 48, racket: -15, free: null };
  const BACK_KEYS = {
    two: {
      loose: [[0.4, { trunk: -80, arm: -100, reach: 52, racket: -170, free: null }], [0.5, { trunk: -45, arm: -82, reach: 52, racket: -150, free: null }], [0.6, { trunk: -20, arm: -50, reach: 52, racket: -90, free: null }], [1, { trunk: 25, arm: 10, reach: 35, racket: 38, free: null }]],
      short: [[0.4, { trunk: -45, arm: -75, reach: 52, racket: -115, free: null }], [0.6, { trunk: -20, arm: -50, reach: 52, racket: -90, free: null }], [1, { trunk: 5, arm: -15, reach: 48, racket: -20, free: null }]],
      tense: [[0.4, { trunk: -20, arm: -95, reach: 50, racket: -150, free: null }], [0.6, { trunk: -12, arm: -62, reach: 50, racket: -90, free: null }], [1, { trunk: 0, arm: -30, reach: 50, racket: -30, free: null }]],
    },
    one: {
      loose: [[0.4, { trunk: -95, arm: -115, reach: 52, racket: -170, free: null }], [0.5, { trunk: -84, arm: -88, reach: 52, racket: -150, free: 215 }], [0.6, { trunk: -70, arm: -45, reach: 52, racket: -90, free: 190 }], [1, { trunk: -45, arm: 50, reach: 52, racket: 40, free: 230 }]],
      short: [[0.4, { trunk: -70, arm: -80, reach: 52, racket: -125, free: null }], [0.6, { trunk: -70, arm: -45, reach: 52, racket: -90, free: 240 }], [1, { trunk: -55, arm: 0, reach: 52, racket: -10, free: 245 }]],
      tense: [[0.4, { trunk: -30, arm: -95, reach: 50, racket: -150, free: null }], [0.6, { trunk: -20, arm: -68, reach: 50, racket: -90, free: 190 }], [1, { trunk: 5, arm: -20, reach: 50, racket: -10, free: 200 }]],
    },
  };
  // 見本では打点を越えて振り抜き、運ぶ練習では打点で止める。
  function swingPhase(start, end, u) {
    const t = (u - start) / (end - start);
    if (start === 1) return ease(t);
    return end === 1 ? t * (2 - t) : t;
  }
  function backhandPose(u, style = 'loose', hands = 'two') {
    const stops = style.endsWith('carry');
    const swingKeys = BACK_KEYS[hands][stops ? style.replace(/-?carry$/, '') || 'loose' : style];
    const moves = stops ? [...swingKeys.slice(0, -1), [1, swingKeys.at(-2)[1]]] : swingKeys;
    const keys = [[0, BACK_READY], ...moves, [2, BACK_READY]];
    const next = Math.max(1, keys.findIndex(([at]) => at >= u));
    const [[start, a], [end, b]] = [keys[next - 1], keys[next]];
    const t = swingPhase(start, end, u);
    const pose = Object.fromEntries(['trunk', 'arm', 'reach', 'racket'].map((name) => [name, mix(a[name], b[name], t)]));
    const shoulder = polar(BODY, 90 + pose.trunk, 34);
    const other = polar(BODY, 270 + pose.trunk, 34);
    const hand = polar(shoulder, pose.arm, pose.reach);
    const held = polar(hand, pose.racket, hands === 'two' ? 10 : 28);
    const rest = (free) => (free === null ? held : polar(other, free, 52));
    const [from, to] = [rest(a.free), rest(b.free)];
    return { ...pose, shoulder, other, hand, support: from.map((value, i) => mix(value, to[i], t)), throat: polar(hand, pose.racket, 30), head: polar(hand, pose.racket, 52), tip: polar(hand, pose.racket, 74) };
  }

  // リターンの見本。引きの大きさだけをフォアハンドやバックハンドと変える。
  const RETURN_KEYS = [[0, { trunk: 0, arm: 20, racket: -20 }], [0.4, { trunk: 45, arm: 85, racket: 110 }], [0.6, { trunk: 10, arm: 50, racket: 90 }], [1, { trunk: -15, arm: 10, racket: 20 }], [2, { trunk: 0, arm: 20, racket: -20 }]];
  // かかとの後ろ約70センチにある壁の、図の上の位置。
  const RETURN_WALL = 262;
  function returnPose(u, style = 'short', side = 'fore', hands = 'two') {
    if (side === 'back') return backhandPose(u, style, hands);
    const keys = style === 'short-carry' ? RETURN_KEYS.map(([at, key]) => [at, at === 1 ? RETURN_KEYS[2][1] : key]) : RETURN_KEYS;
    const next = Math.max(1, keys.findIndex(([at]) => at >= u));
    const [[start, a], [end, b]] = [keys[next - 1], keys[next]];
    return Object.fromEntries(Object.keys(a).map((name) => [name, mix(a[name], b[name], swingPhase(start, end, u))]));
  }
  const returnFeet = (u, side = 'fore', hands = 'two') => (side === 'back' ? backhandFeet(u, hands) : forehandFeet(u, 'square'));

  // サーブは縦の動きが要点なので、横から見た図にする。右がネット側。角度は0度が真上、時計回りが正。
  // u は 0=構え、0.5=球を上げ終わり、0.76=打点、1=振り終わり、2=構えに戻る。ball は手の中、ラケットの面、または図の上の位置。
  const SMASH_TOP = { lean: -4, toss: 22, upper: 270, fore: -10, racket: 15, weight: 'back' };
  const SMASH_READY = { lean: 0, toss: 110, upper: 140, fore: 60, racket: 40, weight: 'both' };
  const SMASH_BACK = { lean: 0, toss: 110, upper: 500, fore: 60, racket: 40, weight: 'both', ball: null };
  // ロブは右手側へ張り出す。横図から奥行きを復元すると打点が脚と重なるため、立体から横図を作る。
  function lobBody(u, style) {
    const retreat = style === 'back', flat = style === 'tense';
    const phase = (a,b) => ease((u-a)/(b-a));
    const set = phase(0,.4), recover = phase(1,2);
    const turn = (-.86 * set + (flat ? 1.3 : .99) * phase(.4,.83)) * (1-recover);
    const action = bodyAction(u, 'lob', style, turn);
    const load = phase(0,.43) * (1-phase(.43,.77));
    const shift = retreat ? 38 * (set-recover) : 0;
    const transfer = retreat ? 1.5 : .53;
    const weight = u < .18 || u >= 2 ? 'both' : u < transfer ? 'right' : 'left';
    const stride = retreat ? 5*Math.sin(Math.PI*recover) : 0;
    const hip = [(retreat ? 10 : 5)*load, 86-21*load-stride, shift + 5*load - 7*phase(.45,.84)*(1-recover)];
    const chest = [hip[0]+4*load, hip[1]+48, hip[2]-7-6*load];
    const add = (a,b) => a.map((v,i) => v+b[i]);
    const shoulder = add(chest,[23*Math.cos(turn),23*Math.sin(action.tilt),-23*Math.sin(turn)]);
    const other = chest.map((v,i) => 2*v-shoulder[i]);
    // 手首の肩からの位置と、柄の水平方向・傾き・面のひねり（度）。打点をまたいで一続きに運ぶ。
    const ready = [-17,-17,-24, -8,-65,-78];
    const low = [15,-51,-16, -100,-116,flat ? -83 : -60];
    const through = flat ? [9,-22,-48, -51,-97,-85] : [11,-8,-52, -58,-96,-59];
    const finish = flat ? [-22,6,-39, 12,-71,-93] : [-8,43,-30, -31,-52,-65];
    const sweep = phase(.44,.78);
    const follow = phase(.67,1);
    const [x,y,z,yaw,pitch,roll] = ready.map((v,i) =>
      mix(mix(mix(mix(v,low[i],set),through[i],sweep),finish[i],follow),v,recover));
    const rad = Math.PI/180;
    const axis = [Math.sin(yaw*rad)*Math.sin(pitch*rad), Math.cos(pitch*rad), Math.cos(yaw*rad)*Math.sin(pitch*rad)];
    const wrist = add(shoulder,[x,y,z]);
    const along = length => add(wrist,axis.map(v => v*length));
    const support = along(21);
    const free = add(other,action.arm).map((v,i) => mix(support[i],v,action.reach));
    const feet = [0,1].map(i => {
      const reset = i ? phase(1.5,2) : phase(1,1.5);
      const step = phase(.67,1);
      const travel = retreat ? 38*(set-reset) : i ? -23*(step-reset) : 0;
      const lift = retreat ? 10*Math.sin(Math.PI*reset) : i ? 8*Math.sin(Math.PI*(step-reset)) : 0;
      return { x:i ? 22 : -22, z:(i ? 23 : -23)+travel, y:8+lift, yaw:i ? -.95+.59*phase(.52,1)*(1-reset) : -.28 };
    });
    return {hip,chest,turn,action,shoulder,other,wrist,free,feet,weight,shift,
      yaw:yaw*rad,pitch:pitch*rad,roll:roll*rad,racket:along(48),tip:along(67),throat:along(27)};
  }

  function lobBall(u, style, [x,y,z]) {
    const dt = u-.6, bounce = u-.4;
    const flat = style === 'tense';
    if (dt > .65) return null;
    if (dt > 0) return [x, y+(flat ? 220 : 790)*dt-410*dt*dt, z-(flat ? 920 : 535)*dt];
    const t = bounce/.2;
    const height = bounce < 0 ? 4.6-620*bounce-600*bounce*bounce : 4.6+(y-4.6)*t*(1.6-.6*t);
    return [x,height,z+330*dt];
  }

  function lobDiagram(u, motion) {
    const style = motion === 'lob-back' ? 'back' : motion === 'lob-flat' ? 'tense' : 'loose';
    const p = lobBody(u,style);
    // 真横からだと手と打点が重なるので、左右の距離も少し残す。
    const project = ([x,y,z]) => [147-z*1.2+x*.23, 316-(y-4.6)*1.2];
    const shoulder = project(p.shoulder), hand = project(p.wrist);
    const elbow = shoulder.map((v,i) => (v+hand[i])/2 + (i ? 9 : -12));
    const head = project(p.racket);
    const flight = lobBall(u,style,lobBody(.6,style).racket);
    const ball = flight && project(flight);
    const normalY = -Math.sin(p.pitch)*Math.cos(p.roll);
    const normalZ = -Math.sin(p.yaw)*Math.sin(p.roll)+Math.cos(p.yaw)*Math.cos(p.pitch)*Math.cos(p.roll);
    return {hip:project(p.hip),shoulder,elbow,hand,head,ball,tip:project(p.tip),throat:project(p.throat),
      tossHand:project(p.free),shift:-p.shift*1.2,feet:p.feet.map(f=>[project([f.x,f.y,f.z])[0],306-(f.y-8)*1.2]),
      racket:180-Math.atan2(normalY,-normalZ)*180/Math.PI,
      weight:{left:'front', right:'back', both:'both'}[p.weight]};
  }
  const SERVE_KEYS = {
    smash: [
      { u: 0, ...SMASH_READY, ball: [322, 70] },
      { u: 0.3, ...SMASH_TOP, ball: [262, 22] },
      { u: 0.5, ...SMASH_TOP, shift: -42, ball: [205, 14] },
      { u: 0.64, lean: 6, toss: 60, upper: 326, fore: -100, racket: -145, shift: -38, ball: [172, 32], weight: 'front' },
      { u: 0.76, lean: 16, toss: 125, upper: 372, fore: 12, racket: 14, shift: -32, ball: 'racket', weight: 'front' },
      { u: 1, lean: 22, toss: 160, upper: 477, fore: 133, racket: 148, shift: -26, ball: [330, 300], weight: 'front' },
      { u: 2, ...SMASH_BACK },
    ],
    'smash-late': [
      { u: 0, ...SMASH_READY, ball: [322, 70] },
      { u: 0.5, ...SMASH_READY, ball: [205, 14] },
      { u: 0.64, lean: -8, toss: 120, upper: 60, fore: -20, racket: -30, ball: [160, 26], weight: 'back' },
      { u: 0.76, lean: -18, toss: 130, upper: 8, fore: 0, racket: 0, ball: 'racket', weight: 'back' },
      { u: 1, lean: -14, toss: 140, upper: 80, fore: 80, racket: 85, ball: [330, 120], weight: 'back' },
      { u: 2, ...SMASH_READY, ball: null },
    ],
    point: [
      { u: 0, ...SMASH_READY, ball: null },
      { u: 0.5, ...SMASH_TOP, ball: null },
      { u: 1, ...SMASH_TOP, ball: null },
      { u: 2, ...SMASH_READY, ball: null },
    ],
    loose: [
      { u: 0, lean: 0, toss: 130, upper: 140, fore: 110, racket: 80, ball: 'hand', weight: 'both' },
      { u: 0.2, lean: 0, toss: 160, upper: 185, fore: 185, racket: 185, ball: 'hand', weight: 'both' },
      { u: 0.36, lean: -8, toss: 65, upper: 230, fore: 250, racket: 270, ball: 'hand', weight: 'back' },
      { u: 0.5, lean: -8, toss: 10, upper: 270, fore: 350, racket: 375, ball: [190, 28], weight: 'back' },
      { u: 0.64, lean: 6, toss: 60, upper: 326, fore: 260, racket: 215, ball: [189, 36], weight: 'front' },
      { u: 0.76, lean: 16, toss: 125, upper: 372, fore: 372, racket: 374, ball: 'racket', weight: 'front' },
      { u: 1, lean: 22, toss: 160, upper: 477, fore: 493, racket: 508, ball: [370, 110], weight: 'front' },
      { u: 2, lean: 0, toss: 130, upper: 500, fore: 470, racket: 440, ball: null, weight: 'both' },
    ],
    tense: [
      { u: 0, lean: 0, toss: 130, upper: 140, fore: 110, racket: 80, ball: 'hand', weight: 'both' },
      { u: 0.2, lean: 0, toss: 110, upper: 140, fore: 60, racket: 40, ball: 'hand', weight: 'both' },
      { u: 0.36, lean: 0, toss: 65, upper: 120, fore: 0, racket: -10, ball: 'hand', weight: 'both' },
      { u: 0.5, lean: 0, toss: 20, upper: 60, fore: -30, racket: -40, ball: [172, 28], weight: 'both' },
      { u: 0.64, lean: 0, toss: 70, upper: 45, fore: -25, racket: -40, ball: [172, 38], weight: 'both' },
      { u: 0.76, lean: 0, toss: 120, upper: 25, fore: 8, racket: 10, ball: 'racket', weight: 'both' },
      { u: 1, lean: 0, toss: 140, upper: 70, fore: 75, racket: 80, ball: [370, 150], weight: 'both' },
      { u: 2, lean: 0, toss: 130, upper: 140, fore: 110, racket: 80, ball: null, weight: 'both' },
    ],
    toss: [
      { u: 0, lean: 0, toss: 160, upper: 185, fore: 182, racket: 185, ball: 'hand', weight: 'both' },
      { u: 0.3, lean: 0, toss: 65, upper: 185, fore: 182, racket: 185, ball: 'hand', weight: 'both' },
      { u: 0.5, lean: 0, toss: 18, upper: 185, fore: 182, racket: 185, ball: [176, 42], weight: 'both' },
      { u: 1, lean: 0, toss: 18, upper: 185, fore: 182, racket: 185, ball: 'hand', weight: 'both' },
      { u: 2, lean: 0, toss: 160, upper: 185, fore: 182, racket: 185, ball: 'hand', weight: 'both' },
    ],
  };
  function serveJoints(key) {
    const hip = [147 + key.shift + key.lean * 0.6, 238];
    const shoulder = [147 + key.shift + key.lean, 165];
    const elbow = polar(shoulder, key.upper, 34);
    const hand = polar(elbow, key.fore, 34);
    return { hip, shoulder, elbow, hand, tossHand: polar(shoulder, key.toss, 68), throat: polar(hand, key.racket, 27), head: polar(hand, key.racket, 46), tip: polar(hand, key.racket, 66) };
  }
  function serveBall(key, joints = serveJoints(key)) {
    if (key.ball === 'hand') return joints.tossHand;
    return key.ball === 'racket' ? joints.head : key.ball;
  }
  function servePose(u, style = 'loose') {
    if (style.startsWith('lob')) return lobDiagram(u,style);
    const keys = SERVE_KEYS[style].map((key) => ({ shift: 0, ...key }));
    const next = Math.max(1, keys.findIndex((key) => key.u >= u));
    const [a, b] = [keys[next - 1], keys[next]];
    const time = (u - a.u) / (b.u - a.u);
    const t = swingPhase(a.u, b.u, u);
    const throwing = style === 'loose' || style === 'smash';
    const angle = (name) => {
      if (!throwing || name === 'upper') return mix(a[name], b[name], t);
      // 頂点と背中側の最下点では速度をゼロにする。打点直前まで加速すると面が急に回るので、前腕から早めに振り出す。
      if (b.u === 0.5) return mix(a[name], b[name], t + t*t*(1-t));
      if (a.u === 0.5) return mix(a[name], b[name], ease(t));
      if (a.u === 0.64) {
        const ramp = name === 'fore' ? 6 : 4;
        return mix(a[name], b[name], t * (1 - (1-t)**ramp));
      }
      return mix(a[name], b[name], t);
    };
    const racket = angle('racket');
    const joints = serveJoints({
      shift: mix(a.shift, b.shift, t), lean: mix(a.lean, b.lean, t), toss: mix(a.toss, b.toss, t),
      upper: angle('upper'), fore: angle('fore'), racket,
    });
    const held = a.ball === 'hand' && b.ball === 'hand';
    const [from, to] = [serveBall(a), serveBall(b)];
    const ball = held ? joints.tossHand : from && to && from.map((value, i) => mix(value, to[i], time));
    return { ...joints, shift: mix(a.shift, b.shift, t), racket, ball, weight: t < 0.5 ? a.weight : b.weight };
  }

  // ボレーの見本。バック側は、同じ手のまま体の反対側に面を作る。
  const VOLLEY_POSES = {
    fore: {
      ready: { trunk: 0, arm: 5, racket: -20, step: 0 },
      set: { trunk: 35, arm: 60, racket: 65, step: 0 },
      hit: { trunk: 15, arm: 35, racket: 82, step: 24 },
      swingBack: { trunk: 60, arm: 135, racket: 165, step: 0 },
      swingEnd: { trunk: -35, arm: -55, racket: -110, step: 0 },
    },
    back: {
      ready: { trunk: 0, arm: 5, racket: -20, step: 0 },
      set: { trunk: -50, arm: -55, racket: -65, step: 0 },
      hit: { trunk: -35, arm: -35, racket: -82, step: 24 },
      swingBack: { trunk: -68, arm: -76, racket: -140, step: 0 },
      swingEnd: { trunk: 8, arm: 18, racket: 25, step: 0 },
    },
  };
  function volleyPose(from, to, ratio, side = 'fore') {
    const [a, b] = [VOLLEY_POSES[side][from], VOLLEY_POSES[side][to]];
    return Object.fromEntries(Object.keys(a).map((key) => [key, mix(a[key], b[key], ease(ratio))]));
  }
  const VOLLEY_DEMO = {
    loose: { side: 'fore', middle: 'set', end: 'hit', setAt: .5, hit: .9 },
    tense: { side: 'fore', middle: 'swingBack', end: 'swingEnd', setAt: .42, hit: .6 },
    back: { side: 'back', middle: 'set', end: 'hit', setAt: .5, hit: .9 },
    'back-tense': { side: 'back', middle: 'swingBack', end: 'swingEnd', setAt: .4, hit: .6 },
  };
  const backSide = (stroke, style) => stroke === 'backhand' || (stroke === 'return' && style === 'back')
    || (stroke === 'volley' && VOLLEY_DEMO[style]?.side === 'back');
  function volleyDemoPose(u, style) {
    const {side, middle, end, setAt} = VOLLEY_DEMO[style];
    if (u > 1) return volleyPose(end, 'ready', u - 1, side);
    return u <= setAt ? volleyPose('ready', middle, u / setAt, side)
      : volleyPose(middle, end, (u - setAt) / (.9 - setAt), side);
  }
  // 足の位置は [横, 縦, つま先の向き]。向きは0度がネット方向、時計回りが正。weight は体重の乗る足。右利きの場合の値。
  const FEET = {
    ready: { left: [92, 188, -8], right: [208, 188, 8], weight: 'both' },
    square: {
      back: { left: [108, 182, 40], right: [190, 216, 80], weight: 'right' },
      hit: { left: [136, 138, 40], right: [190, 216, 70], weight: 'left' },
      end: { left: [136, 138, 40], right: [204, 133, 8], weight: 'left' },
    },
    semi: {
      back: { left: [98, 176, 25], right: [212, 210, 55], weight: 'right' },
      hit: { left: [98, 176, 25], right: [212, 210, 40], weight: 'right' },
      end: { left: [98, 176, 10], right: [201, 165, 5], weight: 'left' },
    },
    open: {
      back: { left: [92, 188, 5], right: [214, 190, 40], weight: 'right' },
      hit: { left: [92, 188, 5], right: [214, 190, 25], weight: 'right' },
      end: { left: [92, 188, -5], right: [208, 186, -5], weight: 'left' },
    },
    backhand: {
      back: { left: [110, 216, -80], right: [192, 182, -40], weight: 'left' },
      hit: { left: [110, 216, -70], right: [164, 138, -40], weight: 'right' },
      two: { left: [96, 143, -8], right: [164, 138, -40], weight: 'right' },
      one: { left: [108, 199, -45], right: [164, 138, -40], weight: 'right' },
    },
    serve: {
      ready: { left: [150, 146, 45], right: [150, 216, 90], weight: 'both' },
      lift: { left: [150, 146, 45], right: [150, 216, 90], weight: 'right' },
      hit: { left: [150, 146, 45], right: [150, 216, 70], weight: 'left' },
    },
    fore: {
      set: { left: [92, 188, 15], right: [214, 216, 45], weight: 'right' },
      hit: { left: [158, 126, 20], right: [214, 216, 45], weight: 'left' },
    },
    back: {
      set: { left: [86, 212, -45], right: [208, 188, -15], weight: 'left' },
      hit: { left: [86, 212, -45], right: [112, 130, -25], weight: 'right' },
    },
  };
  const STANCES = {
    square: { name: 'スクエア', text: '横を向いて後ろの足に乗り、反対の足を前へ踏み出して打ちます。協会の指針で最初に教える形です。' },
    semi: { name: 'セミオープン', text: '足を斜めに開き、後ろの足に乗ってから体を回します。前へ踏み出しません。' },
    open: { name: 'オープン', text: '両足をネットとほぼ平行に開き、球の側の足に乗ってから体を回します。踏み出す時間がないときにも打てます。' },
  };
  function mixFeet(a, b, ratio) {
    const foot = (key) => a[key].map((value, i) => mix(value, b[key][i], ease(ratio)));
    return { left: foot('left'), right: foot('right'), weight: ratio < 0.5 ? a.weight : b.weight };
  }
  // 踏み出しは振り始めと同時に始め、打点より前に着地させる。
  const forehandFeet = (u, stance = 'square') => groundstrokeFeet(u, FEET[stance]);
  function backhandFeet(u, hands = 'two', style = 'loose') {
    const { back, hit } = FEET.backhand;
    return groundstrokeFeet(u, { back, hit, end: style === 'carry' ? hit : FEET.backhand[hands] });
  }
  function groundstrokeFeet(u, { back, hit, end }) {
    if (u <= 0.4) return mixFeet(FEET.ready, back, u / 0.3);
    if (u <= 0.6) {
      const t = (u - 0.4) / 0.12;
      const feet = mixFeet(back, hit, t);
      const moving = back.weight === 'right' ? 'left' : 'right';
      if (t < 1 && Math.abs(hit[moving][1] - back[moving][1]) > 10) {
        feet.lift = { [moving]: 7 * Math.sin(Math.PI * ease(t)) };
        feet.weight = back.weight;
      }
      return feet;
    }
    if (u <= 1) {
      const feet = mixFeet(hit, end, (u - 0.6) / 0.4);
      const moving = hit.weight === 'left' ? 'right' : 'left';
      const stride = Math.abs(end[moving][1] - hit[moving][1]);
      const phase = ease((u - (stride > 60 ? 0.62 : 0.74)) / (stride > 60 ? 0.38 : 0.26));
      if (stride > 10) {
        feet[moving] = hit[moving].map((x, i) => mix(x, end[moving][i], phase));
        feet.lift = { [moving]: Math.min(13, stride * 0.26) * Math.sin(Math.PI * phase) };
        feet.weight = moving === 'left' ? 'right' : 'left';
      }
      return feet;
    }
    return recoverFeet(end, u - 1);
  }

  function recoverFeet(end, t) {
    const feet = mixFeet(end, FEET.ready, t);
    const first = end.weight === 'right' ? 'right' : 'left';
    feet.lift = {};
    for (const key of ['left', 'right']) {
      const phase = ease((t - (key === first ? 0 : 0.5)) * 2);
      feet[key] = end[key].map((x, i) => mix(x, FEET.ready[key][i], phase));
      const distance = Math.hypot(...end[key].slice(0, 2).map((x, i) => x - FEET.ready[key][i]));
      feet.lift[key] = Math.min(9, distance * 0.24) * Math.sin(Math.PI * phase);
      if (feet.lift[key] > 0.2) feet.weight = key === 'left' ? 'right' : 'left';
    }
    return feet;
  }
  const volleyFootKey = { ready: 'ready', set: 'set', hit: 'hit', swingBack: 'set', swingEnd: 'set' };
  function volleyFeet(from, to, ratio, side = 'fore') {
    const feet = (name) => (volleyFootKey[name] === 'ready' ? FEET.ready : FEET[side][volleyFootKey[name]]);
    return mixFeet(feet(from), feet(to), ratio);
  }
  function volleyDemoFeet(u, style) {
    const {side, middle, end, setAt} = VOLLEY_DEMO[style];
    if (u > 1) return recoverFeet(volleyFeet(middle, end, 1, side), u - 1);
    // 助走で着いた足が、上体を準備する間に床を滑らないようにする。
    if (u <= setAt) return volleyFeet('ready', middle, u / approach(0, 'volley', style).end, side);
    const t = (u - setAt) / (.9 - setAt);
    const feet = volleyFeet(middle, end, t, side);
    if (end === 'hit' && t < 1) {
      const front = side === 'back' ? 'right' : 'left';
      feet.lift = { [front]: 9 * Math.sin(Math.PI * ease(t)) };
      feet.weight = side === 'back' ? 'left' : 'right';
    }
    return feet;
  }
  function sideSteps(u, motion) {
    const serve = motion === 'loose';
    const smash = motion === 'smash';
    const follow = ease((u - .76) / .24);
    const recover = ease(u - 1);
    const step = follow * (1 - recover);
    const front = (serve ? 19 : smash ? 12 : 0) * step;
    const rear = serve ? -12 * step + 34 * Math.sin(Math.PI * recover)
      : (smash ? 49 : 0) * step;
    const lift = serve ? 26 * step : (smash ? 14 : 0) * Math.sin(Math.PI * follow);
    return { front, rear, lift, landing: (serve || smash ? 7 : 0) * Math.sin(Math.PI * follow) };
  }
  const sideAt = (stage, rep) => (rep <= stage.reps / 2 ? 'fore' : 'back');

  // 負の区間を助走に使い、既存の練習の打点時刻は動かさない。
  function approach(u, stroke, style) {
    const back = backSide(stroke, style);
    const retreat = stroke === 'smash' || (stroke === 'lob' && style === 'back');
    const end = stroke === 'serve' ? -0.06 : retreat ? (stroke === 'smash' ? 0.5 : 0.4) : 0.3;
    const split = ease((u + 0.5) / 0.2);
    const travel = clamp((u + 0.27) / (end + 0.27));
    const first = ease(travel * 2), second = ease(travel * 2 - 1);
    const hop = Math.sin(Math.PI * split) * 7;
    const startX = (back ? 1 : -1) * (retreat ? 22 : stroke === 'serve' ? 16 : stroke === 'volley' ? 30 : 50);
    const startZ = retreat ? -12 : stroke === 'volley' ? 44 : stroke === 'return' ? 12 : stroke === 'serve' ? 18 : 32;
    const left = back ? first : second, right = back ? second : first;
    const remaining = 1 - ease(travel);
    const phase = u < -0.3 ? 'スプリットステップ' : u <= -0.27 ? '着地'
      : travel < 0.5 ? '1歩目' : travel < 1 ? '2歩目' : u < 0 ? '静止' : '';
    return { end, left, right, phase, hop, startX, startZ, width: 23 + 8 * split,
      x: startX * remaining, z: startZ * remaining,
      y: hop - 7 * split * remaining - 2 * Math.sin(2 * Math.PI * travel) ** 2,
      weight: hop > 0.2 ? 'air' : travel === 0 || travel === 1 ? 'both' : (travel < 0.5) === back ? 'right' : 'left' };
  }

  // 反対側の肩を原点にした手の位置。右利きの右・上・後ろが正。両手打ちは柄を優先する。
  const READY_HAND = [22, -14, -38];
  const ARM_PATHS = {
    forehand: [[0, READY_HAND], [.25, [36,-7,-34]], [.42, [50,3,-21]], [.59, [6,1,-43]], [.78, [-5,-12,-39]], [1, [5,-18,-36]]],
    return: [[0, READY_HAND], [.37, [39,-5,-32]], [.6, [6,-5,-40]], [.83, [1,-13,-32]], [1, [5,-13,-31]]],
    volley: [[0, READY_HAND], [.48, [31,-6,-33]], [.8, [9,-2,-40]], [1, [-6,-8,-33]]],
    volleyBack: [[0, READY_HAND], [.33, [-12,-8,-32]], [.62, [-32,-14,-8]], [.9, [-38,-7,15]], [1, [-38,-9,16]]],
    backhand: [[0, READY_HAND], [.4, [2,-14,27]], [.6, [-19,0,48]], [.92, [-37,7,40]], [1, [-36,4,40]]],
    lob: [[0, READY_HAND], [.38, [41,-7,-34]], [.6, [12,-4,-44]], [.82, [-15,4,-40]], [1, [-27,0,-28]]],
    serve: [[0, [4,-30,-32]], [.19, [0,-50,-14]], [.36, [1,22,-50]], [.53, [2,53,-13]], [.59, [3,52,-15]], [.7, [5,14,-42]], [.78, [12,-10,-28]], [1, [8,-20,-26]]],
    smash: [[0, READY_HAND], [.32, [4,44,-29]], [.52, [2,51,-20]], [.63, [-1,37,-34]], [.76, [12,-10,-29]], [1, [8,-20,-26]]],
  };
  // 見本の基本軌道に加える回転量。関節の絶対角や個人の可動域を示す値ではない。
  function wristAction(u, stroke, style, hit) {
    const high = stroke === 'serve' || stroke === 'smash';
    const back = backSide(stroke, style);
    const [layback, drop, follow, roll] = high ? [16, 9, 18, 13]
      : stroke === 'volley' ? [4, -3, 2, 2]
      : stroke === 'return' ? [9, 4, 5, 4]
      : back ? [12, 6, 8, 5]
      : stroke === 'lob' ? [13, 9, 8, 4] : [23, 12, 14, 5];
    const phase = (a,b) => ease((u-a)/(b-a));
    const peak = hit - (high ? .15 : .105);
    const duration = high ? .16 : .19;
    const load = phase(peak-.22,peak) * (1-phase(peak,hit));
    const release = phase(hit,hit+duration) * (1-phase(Math.max(1,hit+.21),1.65));
    // 打点で手首だけが静止しないよう、打点前後の角速度をつなぐ。
    const speed = Math.min(layback/(hit-peak),follow/duration);
    const t = clamp((u-peak)/(hit-peak)), v = clamp((u-hit)/duration);
    const through = speed*((hit-peak)*t*t*(1-t)-duration*v*(1-v)**2);
    const rad = Math.PI/180 * (style === 'tense' || style === 'back-tense' ? .35 : 1);
    const side = back ? -1 : 1;
    return {
      extension: (layback*load-follow*release+through)*rad,
      deviation: drop*(load-.55*release)*rad,
      twist: side*roll*(release-load*.45)*rad,
      high, back
    };
  }

  function pelvisTurn(u, stroke, style, hands, turn, phase) {
    // 打点を過ぎて胸が回り切る前に腰が逆戻りしないよう、準備と振り抜きの向きを別に持つ。
    function swing(set, finish, loaded, open) {
      const yaw = set * phase(0, loaded) + (finish - set) * phase(loaded, open);
      return yaw * Math.PI / 180 * (1 - phase(1, 2));
    }
    const tense = style === 'tense' || style === 'back-tense';
    if (stroke === 'forehand') return tense ? swing(-13, 11, .34, .81) : swing(-36, 33, .34, .74);
    if (stroke === 'backhand') {
      if (tense) return swing(11, -3, .35, .78);
      return hands === 'one' ? swing(48, 18, .36, .73) : swing(39, -17, .34, .72);
    }
    if (stroke === 'volley' && !tense) return swing(-19, -5, .46, .9) * (style === 'back' ? -1 : 1);
    const high = stroke === 'serve' || stroke === 'smash';
    const drive = high ? phase(.41,.76) : phase(.3,.6);
    const release = high ? phase(.76,1.22) : phase(.6,1.2);
    const side = backSide(stroke, style) ? -1 : 1;
    return .55 * turn + side * (tense || stroke === 'return' ? .17 : .34) * drive * (1 - release);
  }

  function bodyAction(u, stroke, style = 'loose', turn = 0, hands = 'two') {
    const back = backSide(stroke, style);
    const backVolley = stroke === 'volley' && back;
    const high = stroke === 'serve' || stroke === 'smash';
    const volley = stroke === 'volley' ? VOLLEY_DEMO[style] : null;
    const compact = stroke === 'return' && style !== 'tense';
    const path = ARM_PATHS[backVolley ? 'volleyBack' : back ? 'backhand'
      : high ? stroke : compact ? 'return' : volley?.end === 'hit' ? 'volley' : stroke === 'lob' ? 'lob' : 'forehand'];
    const phase = (a, b) => ease((u - a) / (b - a));
    const hit = high ? .76 : volley?.hit ?? .6;
    const recovery = phase(1, 2);
    const time = stroke === 'smash' && style === 'tense' && u < .63 ? .63 * phase(.34, .63) : u;
    const i = path.findIndex(([t]) => t >= time);
    const [a, start] = path[Math.max(0, i - 1)];
    const [b, end] = path[Math.max(0, i)];
    const arm = u > 1 ? path.at(-1)[1].map((v,j) => mix(v, path[0][1][j], recovery))
      : start.map((v,j) => mix(v, end[j], b === a ? 0 : ease((time - a)/(b - a))));
    if (backVolley) {
      arm[0] -= 19 * Math.sin(Math.PI * recovery);
      arm[2] -= 22 * Math.sin(Math.PI * recovery);
    } else if (back) {
      // 片手バックの戻りで手が肩を突き抜けないよう、体の外を通す。
      arm[0] -= 34 * Math.sin(Math.PI * recovery);
    }
    const reach = (backVolley ? phase(.08,.35) : phase(back ? .4 : .04, back ? (compact ? .6 : .55) : .29)) * (1 - phase(1.59, 1.97));
    const height = high ? .5 : volley?.end === 'hit' ? .55 : .39;
    const loading = phase(0, height) * (1 - phase(height, hit + .06));
    const side = back ? -1 : 1;
    const hips = pelvisTurn(u, stroke, style, hands, turn, phase);
    const tilt = high ? (-.34 * loading + .32 * phase(.56,.76) * (1 - phase(.76,1.12)))
      : side * (.09 * phase(0,.32) - .21 * phase(.33,.56) + .23 * phase(.57,.95)) * (1 - recovery);
    const heel = phase(hit - .13, hit + .02) * (1 - phase(hit + .02, hit + .25));
    const squeeze = phase(hit - .11, hit) * (1 - phase(hit, hit + .18));
    const curl = high ? (stroke === 'serve' ? .68 * (1 - phase(.28,.4)) : .5 * (1 - phase(.04,.28))) + .45 * phase(.64,.8)
      : .68 * (1 - reach) + .32 * phase(hit, .98);
    return { arm, reach, hit, hips, tilt, loading, heel, squeeze, wrist: wristAction(u,stroke,style,hit),
      curl: mix(curl, stroke === 'serve' ? .68 : .5, recovery) };
  }

  function gripFor({ stroke, backhand, foreGrip }, style) {
    if (stroke === 'backhand' || (stroke === 'return' && style === 'back')) {
      return backhand === 'one' ? { grip: 'back', two: false, label: '片手バックのイースタン' }
        : { grip: 'continental', two: true, label: '下の手はコンチネンタル、上の手はイースタン' };
    }
    if ((stroke === 'lob' && style !== 'tense') || ['serve', 'smash', 'volley'].includes(stroke))
      return { grip: 'continental', two: false, label: 'コンチネンタル' };
    return foreGrip === 'semi' ? { grip: 'semi', two: false, label: 'セミウエスタン' }
      : { grip: 'eastern', two: false, label: 'フォアのイースタン' };
  }
  const core = { VOLLEY_DEMO, backSide, lobBody, lobBall, bodyAction, approach, gripFor, sideSteps, joints, returnPose, returnFeet, RETURN_WALL, BODY, BACKHANDS, stageFor, backhandPose, backhandFeet, polar, servePose, serveFeet: FEET.serve, smashFeet: { ...FEET.serve, ready: FEET.ready }, PHASES, TESTS, PLAN_MONTHS, monthsSince, phaseAt, targetOf, latestTest, weakestStroke, menuFor, STANCES, forehandFeet, volleyFeet, volleyDemoFeet, BASIS, SOURCES, STROKES, STAGES, RETIRED_STAGES, setsOf, SPOTS, SUCCESS, stageById, stagesOf, isGood, advise, feedback, progress, duration, positionAt, poseAt, volleyPose, volleyDemoPose, sideAt };
  if (typeof module !== 'undefined') module.exports = core;
  else root.Core = core;
})(globalThis);
