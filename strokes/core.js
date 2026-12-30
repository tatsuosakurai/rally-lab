(function (root) {
  const SWING = {
    ready: { label: '構える', say: '構えて', level: 2, u: [0, 0] },
    back: { label: '引く', say: '引いて', level: 2, u: [0, 0.4] },
    hit: { label: '前で鳴らす', say: null, level: 5, u: [0.4, 0.6], swish: true },
    through: { label: '振り抜く', say: null, level: 3, u: [0.6, 1] },
    release: { label: '抜く', say: '抜いて', level: 2, u: [1, 2] },
    carry: { label: '前へ運ぶ', say: '運んで', level: 3, u: [0.4, 0.6] },
    hold: { label: '止める', say: null, level: 2, u: [0.6, 1] },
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
  const serve = (key, seconds) => ({ ...SERVE[key], seconds });

  const STROKES = [
    { id: 'forehand', name: 'フォアハンド' },
    { id: 'backhand', name: 'バックハンド' },
    { id: 'volley', name: 'ボレー' },
    { id: 'serve', name: 'サーブ' },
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
  ];

  const BASIS = {
    research: '研究の結果に沿った練習',
    coach: '協会やコーチが勧める練習',
    trial: 'このアプリ独自の試み',
  };
  const SOURCES = {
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

  // 真上から見た角度。0度がネット方向、時計回りが正。u は 0=構え、0.4=引き終わり、0.6=打点、1=振り終わり、2=構えに戻る。
  const JOINTS = {
    loose: { trunk: [0, 70, -50, 0], arm: [20, 140, -70, 0.028], racket: [-20, 170, -130, 0.068] },
    tense: { trunk: [0, 25, -15, 0], arm: [20, 125, -20, 0], racket: [55, 160, 15, 0] },
  };
  function poseAt(u, style = 'loose') {
    const angle = ([ready, back, end, delay]) => {
      if (u > 1) return mix(end, ready, ease(u - 1));
      if (u <= 0.4) return mix(ready, back, ease(u / 0.4));
      return mix(back, end, ease((u - 0.4 - delay) / 0.4));
    };
    const joints = JOINTS[style];
    return { trunk: angle(joints.trunk), arm: angle(joints.arm), racket: angle(joints.racket) };
  }

  // バックハンドの見本。角度は poseAt と同じ。reach は肩から手までの見かけの長さ。
  // free は反対の腕の向きで、ラケットを支えている間は null にする。u はフォアハンドと同じ区切り。
  const BACK_READY = { trunk: 0, arm: -45, reach: 48, racket: -15, free: null };
  const BACK_KEYS = {
    two: {
      loose: [[0.4, { trunk: -80, arm: -100, reach: 52, racket: -170, free: null }], [0.5, { trunk: -45, arm: -82, reach: 52, racket: -150, free: null }], [0.6, { trunk: -20, arm: -50, reach: 52, racket: -90, free: null }], [1, { trunk: 25, arm: 10, reach: 35, racket: 120, free: null }]],
      tense: [[0.4, { trunk: -20, arm: -95, reach: 50, racket: -150, free: null }], [0.6, { trunk: -12, arm: -62, reach: 50, racket: -90, free: null }], [1, { trunk: 0, arm: -30, reach: 50, racket: -30, free: null }]],
    },
    one: {
      loose: [[0.4, { trunk: -95, arm: -115, reach: 52, racket: -170, free: null }], [0.5, { trunk: -84, arm: -88, reach: 52, racket: -150, free: 215 }], [0.6, { trunk: -70, arm: -45, reach: 52, racket: -90, free: 190 }], [1, { trunk: -45, arm: 50, reach: 52, racket: 40, free: 230 }]],
      tense: [[0.4, { trunk: -30, arm: -95, reach: 50, racket: -150, free: null }], [0.6, { trunk: -20, arm: -68, reach: 50, racket: -90, free: 190 }], [1, { trunk: 5, arm: -20, reach: 50, racket: -10, free: 200 }]],
    },
  };
  // 見本では打点を越えて振り抜き、運ぶ練習では打点で止める。
  function backhandPose(u, style = 'loose', hands = 'two') {
    const swingKeys = BACK_KEYS[hands][style === 'carry' ? 'loose' : style];
    const moves = style === 'carry' ? [...swingKeys.slice(0, -1), [1, swingKeys.at(-2)[1]]] : swingKeys;
    const keys = [[0, BACK_READY], ...moves, [2, BACK_READY]];
    const next = Math.max(1, keys.findIndex(([at]) => at >= u));
    const [[start, a], [end, b]] = [keys[next - 1], keys[next]];
    const t = (u - start) / (end - start);
    const pose = Object.fromEntries(['trunk', 'arm', 'reach', 'racket'].map((name) => [name, mix(a[name], b[name], t)]));
    const shoulder = polar(BODY, 90 + pose.trunk, 34);
    const other = polar(BODY, 270 + pose.trunk, 34);
    const hand = polar(shoulder, pose.arm, pose.reach);
    const held = polar(hand, pose.racket, hands === 'two' ? 10 : 28);
    const rest = (free) => (free === null ? held : polar(other, free, 52));
    const [from, to] = [rest(a.free), rest(b.free)];
    return { ...pose, shoulder, other, hand, support: from.map((value, i) => mix(value, to[i], t)), throat: polar(hand, pose.racket, 30), head: polar(hand, pose.racket, 52), tip: polar(hand, pose.racket, 74) };
  }

  // サーブは縦の動きが要点なので、横から見た図にする。右がネット側。角度は0度が真上、時計回りが正。
  // u は 0=構え、0.5=球を上げ終わり、0.76=打点、1=振り終わり、2=構えに戻る。ball は手の中、ラケットの面、または図の上の位置。
  const SERVE_KEYS = {
    loose: [
      { u: 0, lean: 0, toss: 130, upper: 140, fore: 110, racket: 80, ball: 'hand', weight: 'both' },
      { u: 0.2, lean: 0, toss: 160, upper: 185, fore: 185, racket: 185, ball: 'hand', weight: 'both' },
      { u: 0.36, lean: -8, toss: 65, upper: 230, fore: 250, racket: 270, ball: 'hand', weight: 'back' },
      { u: 0.5, lean: -8, toss: 10, upper: 270, fore: 350, racket: 375, ball: [190, 28], weight: 'back' },
      { u: 0.64, lean: 6, toss: 60, upper: 305, fore: 255, racket: 190, ball: [189, 36], weight: 'front' },
      { u: 0.76, lean: 16, toss: 125, upper: 372, fore: 372, racket: 374, ball: 'racket', weight: 'front' },
      { u: 1, lean: 22, toss: 160, upper: 490, fore: 530, racket: 560, ball: [370, 110], weight: 'front' },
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
    const hip = [147 + key.lean * 0.6, 238];
    const shoulder = [147 + key.lean, 165];
    const elbow = polar(shoulder, key.upper, 34);
    const hand = polar(elbow, key.fore, 34);
    return { hip, shoulder, elbow, hand, tossHand: polar(shoulder, key.toss, 68), throat: polar(hand, key.racket, 27), head: polar(hand, key.racket, 46), tip: polar(hand, key.racket, 66) };
  }
  function serveBall(key, joints = serveJoints(key)) {
    if (key.ball === 'hand') return joints.tossHand;
    return key.ball === 'racket' ? joints.head : key.ball;
  }
  function servePose(u, style = 'loose') {
    const keys = SERVE_KEYS[style];
    const next = Math.max(1, keys.findIndex((key) => key.u >= u));
    const [a, b] = [keys[next - 1], keys[next]];
    const t = (u - a.u) / (b.u - a.u);
    const joints = serveJoints(Object.fromEntries(['lean', 'toss', 'upper', 'fore', 'racket'].map((name) => [name, mix(a[name], b[name], t)])));
    const held = a.ball === 'hand' && b.ball === 'hand';
    const [from, to] = [serveBall(a), serveBall(b)];
    const ball = held ? joints.tossHand : to && from.map((value, i) => mix(value, to[i], t));
    return { ...joints, racket: mix(a.racket, b.racket, t), ball, weight: t < 0.5 ? a.weight : b.weight };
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
    },
  };
  function volleyPose(from, to, ratio, side = 'fore') {
    const [a, b] = [VOLLEY_POSES[side][from], VOLLEY_POSES[side][to]];
    return Object.fromEntries(Object.keys(a).map((key) => [key, mix(a[key], b[key], ease(ratio))]));
  }
  const VOLLEY_DEMO = { loose: ['ready', 'set', 'hit'], tense: ['ready', 'swingBack', 'swingEnd'] };
  function volleyDemoPose(u, style) {
    const [ready, middle, end] = VOLLEY_DEMO[style];
    return u <= 0.5 ? volleyPose(ready, middle, u / 0.5) : volleyPose(middle, end, (u - 0.5) / 0.4);
  }
  // 足の位置は [横, 縦, つま先の向き]。向きは0度がネット方向、時計回りが正。weight は体重の乗る足。右利きの場合の値。
  const FEET = {
    ready: { left: [92, 188, -8], right: [208, 188, 8], weight: 'both' },
    square: {
      back: { left: [108, 182, 40], right: [190, 216, 80], weight: 'right' },
      hit: { left: [136, 138, 40], right: [190, 216, 70], weight: 'left' },
      end: { left: [136, 138, 40], right: [186, 208, 30], weight: 'left' },
    },
    semi: {
      back: { left: [98, 176, 25], right: [212, 210, 55], weight: 'right' },
      hit: { left: [98, 176, 25], right: [212, 210, 40], weight: 'right' },
      end: { left: [98, 176, 10], right: [206, 202, 5], weight: 'left' },
    },
    open: {
      back: { left: [92, 188, 5], right: [214, 190, 40], weight: 'right' },
      hit: { left: [92, 188, 5], right: [214, 190, 25], weight: 'right' },
      end: { left: [92, 188, -5], right: [208, 186, -5], weight: 'left' },
    },
    backhand: {
      back: { left: [110, 216, -80], right: [192, 182, -40], weight: 'left' },
      hit: { left: [110, 216, -70], right: [164, 138, -40], weight: 'right' },
      two: { left: [114, 208, -30], right: [164, 138, -40], weight: 'right' },
      one: { left: [110, 216, -70], right: [164, 138, -40], weight: 'right' },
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
    if (u <= 0.6) return mixFeet(back, hit, (u - 0.4) / 0.12);
    if (u <= 1) return mixFeet(hit, end, (u - 0.6) / 0.4);
    return mixFeet(end, FEET.ready, u - 1);
  }
  const volleyFootKey = { ready: 'ready', set: 'set', hit: 'hit', swingBack: 'set', swingEnd: 'set' };
  function volleyFeet(from, to, ratio, side = 'fore') {
    const feet = (name) => (volleyFootKey[name] === 'ready' ? FEET.ready : FEET[side][volleyFootKey[name]]);
    return mixFeet(feet(from), feet(to), ratio);
  }
  function volleyDemoFeet(u, style) {
    const [ready, middle, end] = VOLLEY_DEMO[style];
    return u <= 0.5 ? volleyFeet(ready, middle, u / 0.5) : volleyFeet(middle, end, (u - 0.5) / 0.4);
  }
  const sideAt = (stage, rep) => (rep <= stage.reps / 2 ? 'fore' : 'back');

  const core = { BODY, BACKHANDS, stageFor, backhandPose, backhandFeet, polar, servePose, serveFeet: FEET.serve, STANCES, forehandFeet, volleyFeet, volleyDemoFeet, BASIS, SOURCES, STROKES, STAGES, RETIRED_STAGES, setsOf, SPOTS, SUCCESS, stageById, stagesOf, isGood, advise, feedback, progress, duration, positionAt, poseAt, volleyPose, volleyDemoPose, sideAt };
  if (typeof module !== 'undefined') module.exports = core;
  else root.Core = core;
})(globalThis);
