(function (root) {
  const core = typeof module !== 'undefined' ? require('./core.js') : root.Core;
  const studies = {
    brake: ['42732750', '加速と減速の総説', '複数の競技で減速時の負荷を調べた報告です。横移動の歩数や足裏の正解は決められません。'],
    split: ['19735035', 'スプリットステップの実験', '男子大学テニス選手10人の模擬課題で、着地と方向の合図の間隔が成否に関わりました。音への反応と試合での予測は別の課題です。'],
    chain: ['16632567', 'テニスの動きと力の伝わり方', '全身の連動を扱う総説です。特定の骨を意識する効果や、この練習の回数を検証したものではありません。'],
    focus: ['38181000', 'ラケット競技での注意の向け方', '体の部位より動きの結果に注意を向ける利点が報告されています。競技や熟練度によっても変わります。'],
  };
  const drills = [
    {
      id: 'brake', title: '横移動から切り返す', study: 'brake',
      cue: '最後の一歩の前から、少しずつ減速。',
      steps: ['左右に一歩分の余裕を取り、構える。', '合図の側へ小刻みに歩く。止まる場所の手前で歩幅を小さくする。', '足裏の一点にこだわらず両脚で受け、歩いて中央へ戻る。'],
      words: ['構えて', '横へ', '止まる', '戻って'], sides: true,
      question: '止まった後、ふらつかずに戻れた？', easier: '横へ出る距離を半分にしてみましょう。',
    },
    {
      id: 'carry', title: 'ボレーを体ごと運ぶ', study: 'chain', image: true,
      cue: 'お尻の上の真ん中を、ほんの少し前へ。',
      steps: ['両手を胸の前に置き、手のひらをラケットの面に見立てる。', '小さく一歩。仙骨がおへそと一緒に前へ進むと想像する。', '手で弾かず、面を前に残して構えに戻る。腰は反らさない。'],
      words: ['構えて', '一歩', '運んで', '戻って'],
      question: '手だけを振らずに面を運べた？', easier: '踏み出さず、その場で重心を少し前へ移しましょう。',
    },
    {
      id: 'loose', title: '構えで力をほどく', image: true,
      cue: '息を吐いたら、肩を楽に。',
      steps: ['足を楽に開いて両手を前へ。', '息を自然に吐き、肩と指先の力みに気づく。', '手を少し前に出して戻し、肩の感覚を比べる。'],
      words: ['構えて', '吐いて', '前へ', '楽に'],
      question: '肩をすくめずに構え直せた？', easier: '腕を下ろしたところから試しましょう。',
    },
    {
      id: 'shift', title: '左右に重心を移す', study: 'chain', image: true,
      cue: '頭と腰を一緒に横へ。',
      steps: ['両足を床につけたまま構える。', '合図の側の脚にゆっくり重みを移す。', '上体だけを倒さずに中央に戻る。'],
      words: ['構えて', '横へ', '待って', '戻って'], sides: true,
      question: '両足を浮かせず、安定して戻れた？', easier: '移動幅を小さくしましょう。',
    },
    {
      id: 'start', title: '合図から最初の一歩', study: 'split', reaction: true,
      cue: '左右を決めずに待って、合図の方へ。',
      steps: ['左右に一歩分の場所を空ける。', '脚の踏ん張りを少し緩め、左右の合図を待つ。', '合図が出たらその側へ一歩。歩いて中央へ戻る。'],
      words: ['構えて', '待って', '一歩', '戻って'],
      question: '先に動かず、合図の側に一歩出られた？', easier: '体を移さず、合図の側の足を少し浮かせてみましょう。',
    },
    {
      id: 'land', title: '着地から一歩につなぐ', study: 'split',
      cue: '足音を小さく、次の一歩へ。',
      steps: ['両足で構えて、かかとを少しだけ浮かせる。跳ばなくてよい。', '静かに下ろし、足首を固め続けずに前へ小さく一歩。', '歩いて戻る。次は反対の足から出る。'],
      words: ['構えて', '浮かせて', '着いて一歩', '戻って'],
      question: '着地から一歩へ滑らかにつなげた？', easier: 'かかとを浮かせず、小さな足踏みにしましょう。',
    },
    {
      id: 'chain', title: '足から手までつなぐ', study: 'chain',
      cue: '足から始めて、手が後からついてくる。',
      steps: ['手を胸の前に構え、少し横を向く。', '足を踏み替えながら体の向きを戻す。', '胸の前から手をゆっくり運ぶ。次は反対向きで。'],
      words: ['横向き', '踏み替え', '運んで', '戻って'],
      question: '腕だけが先に出ず、動きがつながった？', easier: '向きを変える角度を小さくしましょう。',
    },
    {
      id: 'target', title: '球の通り道を描く', study: 'focus',
      cue: 'ボールが通る窓を一つ決めよう。',
      steps: ['正面にネットを想像し、その上に小さな窓を決める。', '手のひらで空想の球をその窓へ送る。', '構えに戻り、次も同じ窓を狙う。実際に打つときは球を見ながら試す。'],
      words: ['窓を決めて', '構えて', '窓へ', '戻って'],
      question: '球の通り道を思い描けた？', easier: '窓を大きく、近くに置きましょう。',
    },
  ].map(drill => ({
    ...drill, view: 'body', reps: 4,
    phases: drill.words.map(label => ({ label, say: label, seconds: 2.5 })),
  }));
  const byId = id => drills.find(drill => drill.id === id);
  const application = {
    forehand: ['chain', '軸足から体の向きを変え、手はその後から。'],
    backhand: ['shift', '外側の脚で受けてから、打つ方向へ重みを移す。'],
    volley: ['carry', '仙骨を少し前へ運ぶイメージで、面を静かに。'],
    serve: ['chain', '脚が伸びる流れで、手を上へ。'],
    return: ['start', '着地から、球の側へ小さく一歩。'],
    lob: ['target', 'ネットの高い所に通り道を思い描く。'],
    smash: ['brake', '球の下へ入る手前で減速し、安定してから振る。'],
  };
  const alternatives = {
    brake: '床の目印を越えずに、静かに止まろう。',
    carry: '手のひらで、前の空気をそっと押す。',
    loose: '両手の間に、潰したくない紙風船を想像。',
    shift: '左右の足元にある体重計の数字を、ゆっくり変える。',
    start: '合図の側の床に、小さな足跡を一つ。',
    land: '静かな着地の音を聞いて、一歩。',
    chain: '手のひらで、なめらかな弧を描こう。',
    target: '窓の先に、球が落ちる場所を描こう。',
  };
  function compareCues(history, drill) {
    const own = history.filter(item => item.id === drill.id);
    const cues = [drill.cue, alternatives[drill.id]].map(text => {
      const recent = own.filter(item => (item.cue || drill.cue) === text).slice(-4);
      return { text, total: recent.length, hits: recent.filter(item => item.score === 2).length };
    });
    const last = own.at(-1);
    const previous = last?.cue === cues[1].text ? 1 : 0;
    const [a, b] = cues;
    const advantage = a.hits * b.total - b.hits * a.total;
    if (a.total >= 2 && b.total >= 2 && advantage !== 0) {
      return { cues, index: advantage > 0 ? 0 : 1, reason: '直近の自己評価で「ほとんどできた」の割合が高い合図です。' };
    }
    if (last && last.score < 2) return { cues, index: 1 - previous, reason: '前回は難しかったので、別の言葉を試します。' };
    if (a.total >= 2 && b.total < 2) return { cues, index: 1, reason: '同じ動きで、別の言葉も比べてみましょう。' };
    return { cues, index: previous, reason: last ? '前回と同じ合図を使います。' : '最初はこの合図で試します。' };
  }

  const day = time => new Date(time).toLocaleDateString('sv-SE');
  function directions(drill, random = Math.random) {
    return Array.from({ length: drill.reps }, (_, i) => drill.reaction
      ? (random() < 0.5 ? '左' : '右') : (i % 2 ? '左' : '右'));
  }
  function phaseAt(drill, position, sides) {
    if ((drill.reaction && position.index === 2) || (drill.sides && position.index === 1)) {
      const label = sides[position.rep - 1] + 'へ';
      return { ...position.phase, label, say: label };
    }
    return position.phase;
  }

  function recommend({ movements = [], sets = [], results = [], start, restDay }, now, paper) {
    const today = day(now);
    if (restDay === today) return { rest: true };
    const history = movements.filter(item => byId(item.id) && day(item.at) <= today);
    const last = history.at(-1);
    if (last && day(last.at) === today) return { drill: byId(last.id), done: true, reason: '今日の身体操作は記録済みです。' };
    const serial = Date.parse(today) / 86400000;
    const pick = (id, reason) => ({ drill: byId(id), reason });
    const recent = history.slice(-6);
    const review = recent.toReversed().find(item => {
      const pair = recent.filter(other => other.id === item.id).slice(-2);
      return pair.length === 2 && pair.every(other => other.score < 2) && day(pair[0].at) !== day(pair[1].at);
    });
    const weak = start && core.weakestStroke(results, start, now);
    const tense = sets.slice(-2).filter(item => item.tension >= 7);
    const fresh = drills.filter(d => !history.some(item => item.id === d.id));
    const name = id => core.STROKES.find(s => s.id === id).name;
    const explore = serial % 3 === 0 && history.length && paper && byId(paper.drill) && paper.drill !== last.id;
    if (explore) return pick(paper.drill, '関連する研究が見つかったテーマを試す日です。');
    if (review && review.id !== last.id) return pick(review.id, '別の日に2回続けて難しかった動きを、小さく復習します。');
    if (tense.length === 2 && last?.id !== 'loose') return pick('loose', '直近2セットの握りがどちらも7以上でした。');
    if (weak && last?.id !== application[weak][0]) return pick(application[weak][0], '月の測定で目標との差が大きい' + name(weak) + 'につなげます。');
    if (fresh.length) return pick(fresh[0].id, 'まだ記録のない動きを一つ試しましょう。');
    const phase = start && core.PHASES[core.phaseAt(start, now)];
    if (phase && serial % 2 === 0) {
      const focus = phase.focus.find(id => application[id][0] !== last.id);
      if (focus) return pick(application[focus][0], '今期の重点、' + name(focus) + 'の準備です。');
    }
    const choices = drills.filter(d => d.id !== last.id);
    return pick(choices[serial % choices.length].id, '前回と違う動きで、感覚を確かめます。');
  }
  const coach = { alternatives, compareCues, drills, studies, byId, application, day, directions, phaseAt, recommend };
  if (typeof module !== 'undefined') module.exports = coach;
  else root.Coach = coach;
})(globalThis);
