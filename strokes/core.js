(function (root) {
  const SWING = {
    ready: { label: '構える', say: '構えて', level: 2, u: [0, 0] },
    back: { label: '引く', say: '引いて', level: 2, u: [0, 0.4] },
    turn: { label: '体から回る', say: '回って', level: 3, u: [0.4, 0.6] },
    hit: { label: '前で鳴らす', say: null, level: 5, u: [0.4, 0.6], swish: true },
    through: { label: '振り抜く', say: null, level: 3, u: [0.6, 1] },
    release: { label: '抜く', say: '抜いて', level: 2, u: [1, 2] },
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

  const STROKES = [
    { id: 'forehand', name: 'フォアハンド' },
    { id: 'volley', name: 'ボレー' },
  ];

  const STAGES = [
    {
      id: 'notice',
      stroke: 'forehand',
      title: '握って、抜く',
      place: '家でもできる',
      needs: 'ラケット',
      goal: '力が入った手と、抜けた手の違いに気づく',
      steps: [
        'ラケットを体の前に立てて持つ。振らない。',
        '「握って」の声で、全力の7割くらいまで握る。',
        '「抜いて」の声で、落とさずに支えられるところまで戻す。',
      ],
      cue: '抜いたあと、ラケットの重みが手に乗るのを待つ',
      question: '抜いたあとに、ラケットの重みを感じられましたか',
      when: '抜いたあと',
      basis: { level: 'trial', text: '構えの力を減らす考え方は、総説とコーチの解説にあります。わざと握ってから抜く練習の効果は、確かめた資料を見つけられませんでした。', sources: ['reid', 'feel'] },
      limit: 3,
      view: 'grip',
      reps: 6,
      phases: [
        { label: '握る', say: '握って', level: 7, seconds: 3 },
        { label: '抜く', say: '抜いて', level: 2, seconds: 5 },
      ],
    },
    {
      id: 'pendulum',
      stroke: 'forehand',
      title: '重みで揺らす',
      place: '周りに2メートルの空き',
      needs: 'ラケット',
      goal: 'ラケットの重みに、腕がついていく感じをつかむ',
      steps: [
        '腕を下げ、ラケットの先を地面に向けてぶら下げる。',
        '体を小さく左右に回し、その勢いで前後に揺らす。',
        '腕で振り上げず、揺れが止まりかけたら体で足す。',
      ],
      cue: 'ラケットの先が、振り子のように行って戻る',
      question: '体の回転だけで、ラケットが揺れましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'trial', text: 'ラケットの重みに腕を任せる感覚をつかむために、このアプリで考えた練習です。効果を確かめた資料はありません。', sources: [] },
      limit: 4,
      view: 'pendulum',
      reps: 10,
      phases: [
        { label: '後ろへ', say: null, level: 2, seconds: 1.2, tick: true },
        { label: '前へ', say: null, level: 2, seconds: 1.2, tick: true },
      ],
    },
    {
      id: 'turn',
      stroke: 'forehand',
      title: '体から回る',
      place: '周りに3メートルの空き',
      needs: 'ラケット',
      goal: '体が先、ラケットが後という順番を覚える',
      steps: [
        '反対の手でラケットを支え、先を手より高くしたまま、体ごと横を向く。',
        '「回って」の声で、へそを正面に向ける。ラケットは後からついてくる。',
        '振り終えたら「抜いて」の声で構えに戻る。',
      ],
      cue: 'へそが先に正面を向き、ラケットが後から来る',
      question: '体が先に回り、ラケットが後から来ましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'research', text: 'プロと上級ジュニアの比較で、腰と胴の回転のタイミングに差がありました。論文は、この回転の指導を勧めています。対象は13人で、初心者での効果を調べたものではありません。', sources: ['landlinger', 'ttt-loose'] },
      limit: 4,
      view: 'swing',
      reps: 10,
      phases: [swing('ready', 1.2), swing('back', 1.5), swing('turn', 0.9), swing('through', 1), swing('release', 2)],
    },
    {
      id: 'swish',
      stroke: 'forehand',
      title: '音を前で鳴らす',
      place: '周りに3メートルの空き',
      needs: 'ラケット',
      goal: '力を入れる場所を、打点のあたりだけに絞る',
      steps: [
        '「引いて」までは、ゆっくり静かに動き、後ろの足に乗る。',
        '体の回転から振り、風を切る音を打点の前で鳴らす。',
        '音が後ろで鳴ったら早く力んだ合図。次は静かに始める。',
      ],
      cue: '「ビュッ」という音を、体の前で鳴らす',
      question: '風を切る音が、体の前で鳴りましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'trial', text: '風を切る音を振りの速さの目安にするコーチはいます。音を体の前で鳴らす練習の効果は、確かめた資料を見つけられませんでした。', sources: ['aylex'] },
      limit: 4,
      view: 'swing',
      reps: 10,
      phases: [swing('ready', 1.2), swing('back', 1.3), swing('hit', 0.45), swing('through', 0.7), swing('release', 2.2)],
    },
    {
      id: 'drop',
      stroke: 'forehand',
      title: '落とした球を打つ',
      place: 'コート',
      needs: 'ラケットと球を10球',
      goal: '球があっても、素振りと同じ順番で振る',
      steps: [
        'サービスラインから、球を1つ落として弾ませる。',
        '全力の半分の速さで、ネットの高い所を通す。',
        '1球ごとに構えへ戻り、息を吐いてから次を落とす。',
      ],
      cue: 'ネットの1メートル上に、山なりの線を描く',
      question: '素振りと同じ感じで、狙った高さを通せましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'coach', text: '自分で落とした球で、手首を緩めたまま打つ練習をコーチが紹介しています。初心者は同じ練習を続けるほうが伸びやすいという報告もあります。', sources: ['ttt-loose', 'reid'] },
      limit: 5,
      view: 'timer',
      seconds: 90,
    },
    {
      id: 'mini',
      stroke: 'forehand',
      title: 'ゆっくり続ける',
      place: 'コートか壁',
      needs: '相手、球出し、壁のどれか',
      goal: '来る球に合わせても、早く握り込まない',
      steps: [
        'サービスラインどうしで、ゆっくりつなぐ。',
        '打ち終えたら、反対の手でラケットの首を持って構える。',
        '相手が打つのに合わせて、小さく跳んで体を回し始める。',
      ],
      cue: '球が弾む音を聞いてから、ラケットを前に出す',
      question: '打つたびに、構えで力を抜けましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'coach', text: '構えで反対の手にラケットを支えさせる方法は、協会の指針とコーチの解説で一致しています。', sources: ['ta', 'ttt-wrist'] },
      limit: 5,
      view: 'timer',
      seconds: 90,
    },
    {
      id: 'rally',
      stroke: 'forehand',
      title: 'ラリーで抜く',
      place: 'コート',
      needs: '相手と球',
      goal: '速さを上げても、打つ合間に力が抜ける',
      steps: [
        'ベースラインから、7割の速さで深く返す。',
        '打つ合間に反対の手へラケットを預ける。',
        '力んだと感じたら、次の1球は高くゆっくり返す。',
      ],
      cue: '相手のコートの深い所へ、高い弧で届ける',
      question: 'ラリーの間も、打つ合間に力を抜けましたか',
      when: '構えてから振り始めるまで',
      basis: { level: 'coach', text: '構えで反対の手を使う点は、協会の指針とコーチの解説で一致しています。7割という速さは、このアプリの仮の目安です。', sources: ['ta', 'ttt-wrist'] },
      limit: 5,
      view: 'timer',
      seconds: 120,
    },
    {
      id: 'volley-set',
      stroke: 'volley',
      title: '面を見せて受ける',
      place: '周りに2メートルの空き',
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
      place: '周りに3メートルの空き',
      needs: 'ラケット',
      goal: '小さく跳んだ着地から、足で球へ近づく',
      steps: [
        '「跳んで」の声で、両足で小さく跳ぶ。高さは要らない。',
        '着地したら、球の来る側の足で向きを変えながら面を作る。',
        '反対側の足を踏み出して前で受け、すぐ構えへ戻る。',
      ],
      cue: '着地の音の次に、踏み出す足の音を鳴らす',
      question: '手より先に、足が動きましたか',
      when: '構えてから面を作るまで',
      basis: { level: 'coach', text: '小さく跳び、外側の足、反対の足の順に動く方法を、コーチが解説しています。', sources: ['ttt-split', 'ttt-volley'] },
      limit: 4,
      view: 'volley',
      reps: 10,
      phases: [volley('ready', 1.2), volley('split', 0.7), volley('set', 0.7), volley('hit', 0.6), volley('recover', 2)],
    },
    {
      id: 'volley-catch',
      stroke: 'volley',
      title: '近い球を受け止める',
      place: 'コート',
      needs: '相手と球',
      goal: '球の勢いを借りて、短い動きで返す',
      steps: [
        'ネットから2メートルほどに立ち、相手に下からゆっくり投げてもらう。',
        '面で球をつかまえるつもりで、相手の手元へふわりと返す。',
        '45秒でフォア側とバック側を入れ替える。',
      ],
      cue: '球が当たる音を、体の前で短く鳴らす',
      question: '振らずに、相手の近くへ返せましたか',
      when: '構えてから面を作るまで',
      basis: { level: 'coach', text: '下から投げた球を短い動きで返すところから始める方法を、コーチが紹介しています。球をつかまえるイメージも、別のコーチが勧めています。', sources: ['essential', 'ttt-volley'] },
      limit: 5,
      view: 'timer',
      seconds: 90,
    },
    {
      id: 'volley-deep',
      stroke: 'volley',
      title: '狙った所へ運ぶ',
      place: 'コート',
      needs: '相手と球',
      goal: '力ではなく、面の向きと足で深く返す',
      steps: [
        'サービスラインとネットの中間に立ち、相手にゆっくり打ってもらう。',
        '相手のサービスラインより奥を狙う。',
        '相手が打つ瞬間に小さく浮き、直後に着地して動き出す。',
      ],
      cue: '相手のサービスラインの奥へ、低い弧で運ぶ',
      question: '狙った深さへ運べましたか',
      when: '構えてから面を作るまで',
      basis: { level: 'coach', text: '相手との距離を少しずつ広げ、ラケットの動きは増やさない進め方を、コーチが紹介しています。', sources: ['essential'] },
      limit: 5,
      view: 'timer',
      seconds: 90,
    },
    {
      id: 'volley-net',
      stroke: 'volley',
      title: '前衛の位置で続ける',
      place: 'コート',
      needs: '相手と球',
      goal: '実戦の位置でも、1球ごとに構え直す',
      steps: [
        '陣形練習で覚えた前衛の位置に立つ。',
        '相手の後衛に、左右へ散らして打ってもらう。',
        '届かない球は追わず、構え直して次の球を待つ。',
      ],
      cue: '相手が打つ瞬間に浮き、直後に着地する',
      question: '1球ごとに、構えて力を抜けましたか',
      when: '構えてから面を作るまで',
      basis: { level: 'coach', text: '相手が打つ瞬間に浮き、直後に着地するタイミングを、コーチが解説しています。', sources: ['ttt-split', 'ttt-volley'] },
      limit: 5,
      view: 'timer',
      seconds: 120,
    },
  ];

  const BASIS = {
    research: '研究の結果に沿った練習',
    coach: '協会やコーチが勧める練習',
    trial: 'このアプリ独自の試み',
  };
  const SOURCES = {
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

  const stageById = (id) => STAGES.find((stage) => stage.id === id);
  const stagesOf = (stroke) => STAGES.filter((stage) => stage.stroke === stroke);
  const setsOf = (sets, stroke) => sets.filter((set) => stageById(set.stage).stroke === stroke);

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
  function forehandFeet(u, stance = 'square') {
    const { back, hit, end } = FEET[stance];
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

  const core = { STANCES, forehandFeet, volleyFeet, volleyDemoFeet, BASIS, SOURCES, STROKES, STAGES, SPOTS, SUCCESS, stageById, stagesOf, isGood, advise, feedback, progress, duration, positionAt, poseAt, volleyPose, volleyDemoPose, sideAt };
  if (typeof module !== 'undefined') module.exports = core;
  else root.Core = core;
})(globalThis);
