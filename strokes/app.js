(() => {
  const { joints, returnPose, returnFeet, RETURN_WALL, smashFeet, PHASES, TESTS, PLAN_MONTHS, monthsSince, phaseAt, targetOf, latestTest, weakestStroke, menuFor, BODY, BACKHANDS, stageFor, backhandPose, backhandFeet, polar, servePose, serveFeet, STANCES, forehandFeet, volleyFeet, volleyDemoFeet, BASIS, SOURCES, STROKES, STAGES, RETIRED_STAGES, setsOf, SPOTS, SUCCESS, stageById, stagesOf, isGood, advise, feedback, progress, duration, positionAt, poseAt, volleyPose, volleyDemoPose, sideAt } = Core;
  // 前身の「ゆるフォア」で付けた記録を引き継ぐため、保存名は変えない。
  const KEY = 'loose-forehand';
  const SLOW = 1.3;
  const PREPARE_SECONDS = 8;
  const SIDES = { fore: 'フォア側', back: 'バック側' };
  const PROGRESS = { new: '', trying: '練習中', passed: 'できた', kept: '定着' };

  const app = document.getElementById('app');
  const state = { movements: [], sets: [], results: [], start: null, spot: 'home', stroke: 'forehand', hand: 'right', stance: 'square', backhand: 'two', slow: false, voice: true, ...load() };
  let canSave = true;
  // 埋め込み表示や閲覧設定によっては保存が拒まれる。その場合も練習は続けられるようにする。
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { canSave = false; }
  }
  const $ = (selector) => app.querySelector(selector);
  const numberOf = (stage) => stagesOf(stage.stroke).indexOf(stage) + 1;
  const strokeName = (id) => STROKES.find((stroke) => stroke.id === id).name;
  const slowness = () => (state.slow ? SLOW : 1);

  let audio;
  let stopScreen = () => {};

  // ---- 音 ----
  function tone(frequency, seconds = 0.12, volume = 0.25) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + seconds);
  }
  function swish(seconds) {
    const buffer = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    const now = audio.currentTime;
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(500, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + seconds);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.7, now + seconds * 0.9);
    gain.gain.linearRampToValueAtTime(0, now + seconds);
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start();
  }
  function say(text) {
    if (!state.voice || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = 'ja-JP';
    speech.rate = 1.2;
    speechSynthesis.speak(speech);
  }
  function announce(phase) {
    if (phase.swish) swish(phase.seconds * slowness());
    else tone(phase.level >= 5 ? 660 : 440);
    if (phase.say) say(phase.say);
  }

  // ---- 図 ----
  const at = (point) => point.map((n) => n.toFixed(1)).join(' ');
  function racketFigure({hand, head, tip}) {
    const dx = head[0] - hand[0], dy = head[1] - hand[1];
    const angle = Math.atan2(dx, -dy) * 180 / Math.PI;
    const length = Math.hypot(dx, dy);
    const scale = Math.hypot(tip[0] - head[0], tip[1] - head[1]) / 19;
    return `<g transform="translate(${at(head)}) rotate(${angle})" stroke-linecap="round" fill="none">
      <g transform="scale(1 ${scale})" stroke="#dcff42" stroke-width="2.2">
        <path d="M-9 11Q-3 19 -1 29H1Q3 19 9 11"/>
        <path d="M0 -18C-9 -18 -13 -10 -13 -2C-13 7 -8 15 0 15S13 7 13 -2C13 -10 9 -18 0 -18Z" fill="#ffffff12"/>
        <path stroke="#fff" stroke-width=".6" opacity=".65" d="M-9 -14V10M-6 -16V13M-3 -17V14M0 -18V15M3 -17V14M6 -16V13M9 -14V10M-8 -14H8M-11 -10H11M-12 -6H12M-13 -2H13M-13 2H13M-11 6H11M-9 10H9"/>
      </g>
      <path d="M0 ${28 * scale}V${length + 3}" stroke="#102743" stroke-width="5"/>
      <path d="M-2 ${28 * scale}h4" stroke="#19c4cc" stroke-width="2"/>
    </g>`;
  }
  function trail(poseOf, from, u) {
    if (u > 1) return '';
    const points = [];
    for (let v = from; v < u; v += 0.01) points.push(at(joints(poseOf(v)).tip));
    if (u >= from) points.push(at(joints(poseOf(u)).tip));
    return `<polyline class="trail" points="${points.join(' ')}"/>`;
  }
  const swingFigure = (u, style = 'loose') => figure(poseAt(u, style), forehandFeet(u, state.stance), u > 1 ? '' : trail((v) => poseAt(v, style), 0.4, u), 'フォアハンド', u, style);
  const backhandFigure = (u, style = 'loose') => {
    const pose = (v) => backhandPose(v, style, state.backhand);
    return figure(pose(u), backhandFeet(u, state.backhand, style), u > 1 ? '' : trail(pose, 0.4, u), 'バックハンド', u, style);
  };
  const volleyFigure = (u, style) => figure(volleyDemoPose(u, style), volleyDemoFeet(u, style), trail((v) => volleyDemoPose(v, style), 0, u), SIDES[Core.VOLLEY_DEMO[style].side] + 'のボレー', u, style);
  function volleyPlayFigure(stage, { phase, ratio, rep }) {
    const hop = phase.hop ? Math.sin(Math.PI * ratio) : 0;
    const shadow = `<circle class="court-line" cx="${BODY[0]}" cy="${BODY[1]}" r="${(52 + hop * 22).toFixed(1)}" opacity="${phase.hop ? 1 : 0}"/>`;
    const side = sideAt(stage, rep);
    const time = {ready:0, set:.5, hit:.9};
    const u = time[phase.from] + (time[phase.to] - time[phase.from]) * ratio;
    return figure(volleyPose(phase.from, phase.to, ratio, side), volleyFeet(phase.from, phase.to, ratio, side), shadow, 'ボレー', u, side === 'back' ? 'back' : 'loose');
  }
  const backWall = `<path class="court-line" d="M-15 ${RETURN_WALL}H335"/><text x="160" y="${RETURN_WALL + 24}" text-anchor="middle" font-size="14" fill="#fff">背中側の壁</text>`;
  function returnFigure(u, style) {
    const side = style === 'back' ? 'back' : 'fore';
    const pose = (v) => (style === 'tense' ? poseAt(v) : returnPose(v, 'short', side, state.backhand));
    return figure(pose(u), returnFeet(u, side, state.backhand), trail(pose, 0, u), 'リターン', u, style, backWall);
  }
  function returnPlayFigure(stage, { phase, ratio, rep }) {
    const side = sideAt(stage, rep);
    const [from, to] = phase.u;
    const u = from + (to - from) * ratio;
    const hop = phase.hop ? `<circle class="court-line" cx="${BODY[0]}" cy="${BODY[1]}" r="${(52 + Math.sin(Math.PI * ratio) * 22).toFixed(1)}"/>` : '';
    return figure(returnPose(u, stage.motion, side, state.backhand), returnFeet(u, side, state.backhand), hop, 'リターン', u, side, stage.wall ? backWall : '');
  }
  const mirror = () => (state.hand === 'left' ? 'transform="translate(320 0) scale(-1 1)"' : '');
  // 横から見た図は、左利きなら反対側から見た姿になるので反転しない。
  function serveFigure(u, style = 'loose', entry) {
    const pose = servePose(u, style);
    const lob = style.startsWith('lob');
    const points = [];
    const start = lob ? .4 : .5;
    if (!['toss', 'point'].includes(style) && u >= start && u <= 1) {
      for (let v = start; v < u; v += 0.01) points.push(at(servePose(v, style).tip));
      points.push(at(pose.tip));
    }
    const steps = lob ? null : Core.sideSteps(u, style);
    const rear = pose.feet?.[1] || [112 + pose.shift + steps.rear, 306 - steps.lift - steps.landing];
    const front = pose.feet?.[0] || [180 + pose.shift + steps.front, 306 - steps.landing];
    if (entry) {
      const target = servePose(Math.max(0, entry.end), style).shift;
      const move = target * (1 - entry.z / entry.startZ) - pose.shift - entry.z;
      for (const key of ['hip','shoulder','tossHand','elbow','hand','head','tip']) {
        pose[key][0] += move;
        pose[key][1] -= entry.y;
      }
      for (const [foot, t, x] of [[front, entry.left, 180], [rear, entry.right, 112]]) {
        const planted = lob ? foot[0] - pose.shift : x;
        foot[0] = (x - entry.startZ) * (1 - t) + (planted + target) * t;
        foot[1] -= entry.hop + 12 * Math.sin(Math.PI * t);
      }
      pose.weight = {left:'front',right:'back'}[entry.weight] || entry.weight;
    }
    if (!lob && !['toss','point'].includes(style)) {
      const stroke = style.startsWith('smash') ? 'smash' : 'serve';
      const { arm } = Core.bodyAction(u, stroke, style === 'smash-late' ? 'tense' : style);
      const target = [pose.shoulder[0] - arm[2]/.86, pose.shoulder[1] - arm[1]/.86];
      if (stroke === 'serve' && u < .5 && pose.ball) {
        const release = Math.max(0,(u-.36)/.14);
        pose.ball = target.map((x,i) => x + (pose.ball[i]-x)*release);
      }
      pose.tossHand = target;
    }
    const armBend = Math.sqrt(Math.max(0, 34 ** 2 - Math.hypot(pose.tossHand[0]-pose.shoulder[0],pose.tossHand[1]-pose.shoulder[1]) ** 2/4));
    const otherElbow = [(pose.shoulder[0]+pose.tossHand[0])/2 - .5*armBend, (pose.shoulder[1]+pose.tossHand[1])/2 + .75*armBend];
    const foot = ([x,y], key, name) => {
      const loaded = pose.weight === key || pose.weight === 'both';
      return `<rect x="${x - 14}" y="${y + 2}" width="34" height="14" rx="7" fill="${loaded ? '#fff' : '#174a86'}" stroke="#fff" stroke-width="2"/><text x="${x + 3}" y="341" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${name}</text>`;
    };
    const limb = (from, to, color, width) => `<path d="M${at(from)}L${at(to)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
    return `<svg viewBox="-15 0 350 350" role="img" aria-label="横から見た${/lob/.test(style) ? 'ロブ' : /smash|point/.test(style) ? 'スマッシュ' : 'サーブ'}の動き。右がネット側">
      <path class="court-line" d="M-15 323H335"/>
      <polyline class="trail" points="${points.join(' ')}"/>
      ${limb(pose.hip, rear, '#6f9fd3', 15)}${limb(pose.hip, front, '#6f9fd3', 15)}
      ${foot(rear, 'back', '後ろ')}${foot(front, 'front', '前')}
      ${limb(pose.shoulder, otherElbow, '#6f9fd3', 11)}${limb(otherElbow, pose.tossHand, '#6f9fd3', 11)}
      ${limb(pose.hip, pose.shoulder, '#6f9fd3', 24)}
      <circle cx="${pose.shoulder[0].toFixed(1)}" cy="${pose.shoulder[1] - 34}" r="16" fill="#9fc4ec"/>
      ${racketFigure(pose)}
      ${limb(pose.shoulder, pose.elbow, '#9fc4ec', 13)}${limb(pose.elbow, pose.hand, '#9fc4ec', 13)}
      ${pose.ball ? `<circle cx="${pose.ball[0].toFixed(1)}" cy="${pose.ball[1].toFixed(1)}" r="7" fill="#fff" stroke="#11233a" stroke-width="2"/>` : ''}</svg>`;
  }
  function footprints(feet, scale = 1) {
    const lefty = state.hand === 'left';
    return ['left', 'right'].map((key) => {
      const [x, y, angle] = feet[key];
      const loaded = feet.weight === key || feet.weight === 'both';
      const name = (key === 'left') !== lefty ? '左' : '右';
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale})">
        <path d="M0 -21C9 -21 12 -13 11 -5C10 2 8 5 8 12C8 18 4 21 0 21S-8 18 -8 12C-8 5 -10 2 -11 -5C-12 -13 -9 -21 0 -21Z" transform="rotate(${angle.toFixed(1)})" fill="${loaded ? '#fff' : '#174a86'}" stroke="#fff" stroke-width="2"/>
        <text y="5" text-anchor="middle" font-size="14" font-weight="700" fill="${loaded ? '#11233a' : '#fff'}" ${lefty ? 'transform="scale(-1 1)"' : ''}>${name}</text></g>`;
    }).join('');
  }
  function footFigure(caption, feet, trunk, step = 0) {
    const [a, b] = [polar(BODY, 90 + trunk, 34), polar(BODY, 270 + trunk, 34)];
    return `<figure><svg viewBox="48 84 224 172" role="img" aria-label="${caption}ときの足の位置。上がネットや壁の側">
      <g ${mirror()}><path transform="translate(0 ${-step})" d="M${at(a)}L${at(b)}" stroke="#9fc4ec" stroke-opacity=".45" stroke-width="14" stroke-linecap="round"/>${footprints(feet, 1.6)}</g></svg>
      <figcaption>${caption}</figcaption></figure>`;
  }
  function feetGuide(stage) {
    if (stage.view === 'grip') return '<p>両足を肩幅くらいに開き、楽に立ちます。</p>';
    if (stage.stroke === 'volley') {
      const row = (side) => [['構える', 'ready', 'ready'], ['面を作る', 'ready', 'set'], ['前で受ける', 'set', 'hit']].map(([caption, from, to]) => {
        const pose = volleyPose(from, to, 1, side);
        return footFigure(caption, volleyFeet(from, to, 1, side), pose.trunk, pose.step);
      }).join('');
      return `<p>球の来る側の足で向きを変え、反対の足を踏み出します。</p><h3>フォア側</h3><div class="feet">${row('fore')}</div><h3>バック側</h3><div class="feet">${row('back')}</div>`;
    }
    if (stage.stroke === 'backhand') {
      const turn = state.backhand === 'two' ? '両手打ちは、打つときに腰と肩を正面へ回します。' : '片手打ちは、打つときも腰と肩を横に向けたままにします。';
      return `<p>横を向いて後ろの足に乗り、利き手側の足を前へ踏み出します。${turn}</p><div class="feet">${[['構える', 0], ['引く', 0.4], ['打つ', 0.6]].map(([caption, u]) => footFigure(caption, backhandFeet(u, state.backhand), backhandPose(u, 'loose', state.backhand).trunk)).join('')}</div>`;
    }
    if (stage.stroke === 'lob') {
      const back = stage.motion === 'lob-back';
      const row = (feetAt, trunkAt) => [['構える', 0], ['低く引く', 0.4], ['打つ', 0.6]].map(([caption, u]) => footFigure(caption, feetAt(u), trunkAt(u))).join('');
      return `<p>${back ? '下がった先で、後ろの足に乗ったまま打ちます。打ち終えたら、その足で床を押して戻ります。' : 'ふつうのストロークと同じように横を向き、反対の足を前へ踏み出します。'}</p>
        <h3>フォア側</h3><div class="feet">${row((u) => forehandFeet(u, back ? 'open' : 'square'), (u) => poseAt(u).trunk)}</div>
        ${back ? '<p>バック側は、左右を入れ替えます。</p>' : `<h3>バック側</h3><div class="feet">${row((u) => backhandFeet(u, state.backhand), (u) => backhandPose(u, 'loose', state.backhand).trunk)}</div>`}`;
    }
    if (stage.stroke === 'return') {
      const row = (side) => [['構える', 0], ['引く', 0.4], ['打つ', 0.6]].map(([caption, u]) => footFigure(caption, returnFeet(u, side, state.backhand), returnPose(u, 'short', side, state.backhand).trunk)).join('');
      return `<p>足を肩幅より広めに開いて構えます。球の側の足で横を向き、時間があれば反対の足を前へ踏み出します。</p><h3>フォア側</h3><div class="feet">${row('fore')}</div><h3>バック側</h3><div class="feet">${row('back')}</div>`;
    }
    if (stage.stroke === 'smash') {
      const row = [['構える', 'ready', 0], ['横を向く', 'lift', 95], ['打つ', 'hit', 10]];
      return `<p>利き手側の足を引いて横を向き、後ろの足に乗ります。打つときは前の足へ乗ります。</p><div class="feet">${(stage.motion === 'point' ? row.slice(0, 2) : row).map(([caption, key, trunk]) => footFigure(caption, smashFeet[key], trunk)).join('')}</div>`;
    }
    if (stage.stroke === 'serve') {
      const row = [['構える', 'ready', 80], ['上げる', 'lift', 95], ['打つ', 'hit', 10]];
      return `<p>横を向き、前の足のつま先を斜め前に、後ろの足を壁と平行に置きます。${stage.motion === 'toss' ? 'この練習では「構える」の形のまま、両足に均等に乗ります。' : '球を上げるときは後ろの足、打つときは前の足に乗ります。'}</p><div class="feet">${(stage.motion === 'toss' ? row.slice(0, 1) : row).map(([caption, key, trunk]) => footFigure(caption, serveFeet[key], trunk)).join('')}</div>`;
    }
    return `<p>${STANCES[state.stance].text}</p><div class="feet">${[['構える', 0], ['引く', 0.4], ['打つ', 0.6]].map(([caption, u]) => footFigure(caption, forehandFeet(u, state.stance), poseAt(u).trunk)).join('')}</div>`;
  }
  const handsPicker = () => `<form id="hands"><fieldset><legend>バックハンドの打ち方</legend>${radios('hands', Object.entries(BACKHANDS).map(([key, { name }]) => [key, name]), state.backhand)}</fieldset></form>
    <p class="small muted">${BACKHANDS[state.backhand].text}</p>`;
  function onHandsChange(redraw) {
    $('#hands')?.addEventListener('change', (event) => {
      state.backhand = event.target.value;
      save();
      stopScreen();
      redraw();
      $('#hands :checked').focus({ preventScroll: true });
    });
  }
  const stancePicker = () => `<fieldset><legend>足の置き方</legend>${radios('stance', Object.entries(STANCES).map(([key, { name }]) => [key, name]), state.stance)}</fieldset>`;

  function figure(pose, feet, extra, name, u, style, fixed = '') {
    const j = joints(pose);
    const action = Core.bodyAction(u, state.stroke, style);
    const held = j.support || polar(j.hand,pose.racket,24);
    const balance = [j.other[0] + action.arm[0]/.81, j.other[1] + action.arm[2]/.81];
    const release = j.support && state.backhand === 'two' ? 0 : action.reach;
    const support = held.map((v,i) => v + (balance[i]-v)*release);
    const elbow = [(j.other[0]+support[0])/2 - 8, (j.other[1]+support[1])/2 + 4];
    const flip = mirror();
    return `<svg viewBox="-15 0 350 350" role="img" aria-label="真上から見た${name}の動き。上がネット側">
      ${fixed}
      <g ${flip}>
        <path class="court-line" d="M-15 20H335M160 20V50"/>
        ${extra}
        ${footprints(feet)}
        <g transform="translate(${pose.enterX || 0} ${(pose.enterY || 0) - (pose.step || 0)})">
        <line x1="${j.other[0]}" y1="${j.other[1]}" x2="${j.shoulder[0]}" y2="${j.shoulder[1]}" stroke="#6f9fd3" stroke-width="22" stroke-linecap="round"/>
        <circle cx="${BODY[0]}" cy="${BODY[1]}" r="15" fill="#0f3566"/>
        <path d="M${at(j.other)}L${at(elbow)}L${at(support)}" stroke="#6f9fd3" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M${at(j.shoulder)}L${at(j.hand)}" stroke="#9fc4ec" stroke-width="13" stroke-linecap="round"/>
        ${racketFigure(j)}
      </g></g></svg>`;
  }
  function gripFigure(position) {
    const settle = Math.min(1, position.ratio * 3);
    const eased = 1 - (1 - settle) ** 3;
    const radius = position.index === 0 ? 120 - 65 * eased : 55 + 65 * eased;
    return `<svg viewBox="0 0 320 300" role="img" aria-label="${position.phase.label}">
      <circle class="court-line" cx="160" cy="150" r="120"/>
      <circle cx="160" cy="150" r="${radius.toFixed(1)}" fill="#d8f036"/></svg>`;
  }
  function playFigure(stage, position) {
    if (stage.view === 'grip') return gripFigure(position);
    if (stage.view === 'volley') return volleyPlayFigure(stage, position);
    if (stage.view === 'return') return returnPlayFigure(stage, position);
    const [from, to] = position.phase.u;
    const u = from + (to - from) * position.ratio;
    if (stage.view === 'serve') return serveFigure(u, stage.motion);
    return stage.stroke === 'backhand' ? backhandFigure(u, stage.motion) : swingFigure(u);
  }

  // ---- 画面 ----
  const PAPER_KEY = 'rally-research-v2';
  let library = { papers: [] };
  try {
    const cached = JSON.parse(localStorage.getItem(PAPER_KEY));
    if (Array.isArray(cached?.papers) && cached.papers.every(paper => paper && Coach.byId(paper.drill))) library = cached;
  } catch { /* 保存できなくても今回の検索結果は使える。 */ }
  let searching = false;
  let failed = false;
  const currentPaper = () => Research.pick(library.papers, today());

  function showResearch() {
    const section = $('#research');
    if (!section) return;
    section.innerHTML = `<h2>世界のテニス研究</h2>
      <p class="small">初期設定では、アプリを開いた日に1回、Europe PMCに共通の検索語を送ります。記録や自己評価は送りません。</p>
      <label class="toggle"><input id="search-on" type="checkbox" ${state.research === false ? '' : 'checked'}> 毎日、関連する論文を探す</label>
      <p class="small muted" id="status"></p>
      <p class="small">論文の題名にあるキーワードで練習に結びつけています。3日に一度、練習履歴があれば、前回と違う研究テーマを優先します。各論文がこの練習の効果を確かめたとは限りません。</p>
      <ul id="papers"></ul>`;
    $('#search-on').onchange = event => {
      state.research = event.target.checked;
      save();
      showResearch();
      refreshResearch();
    };
    const status = $('#status');
    status.textContent = (state.research === false ? '自動検索は停止中。' : searching ? '検索中… ' : failed ? '取得できませんでした。保存済みの内容で練習できます。' : '') +
      (library.checked ? ' 最終確認 ' + library.checked + ' · ' + library.papers.length + '件' : ' まだ取得していません。');
    if (failed && state.research !== false && !searching) {
      const retry = document.createElement('button');
      retry.className = 'plain';
      retry.textContent = '再検索';
      retry.onclick = refreshResearch;
      status.append(retry);
    }
    const selected = currentPaper();
    for (const paper of library.papers) {
      const drill = Coach.byId(paper.drill);
      if (!drill || !/^[1-9]\d{0,8}$/.test(paper.pmid)) continue;
      const item = document.createElement('li');
      const source = document.createElement('a');
      source.textContent = paper.title;
      source.href = `https://pubmed.ncbi.nlm.nih.gov/${paper.pmid}/`;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      const tryIt = document.createElement('a');
      tryIt.textContent = drill.title;
      tryIt.href = '#body-' + drill.id;
      item.append(source, document.createElement('br'), paper.date + (paper === selected ? ' · 注目の練習　' : ' · 関連　'), tryIt);
      $('#papers').append(item);
    }
  }

  async function refreshResearch() {
    const now = today();
    if (state.research === false || library.checked === now || searching || document.hidden) return;
    searching = true;
    showResearch();
    try {
      const papers = await Research.search(now);
      if (state.research === false) return;
      library = { checked: now, papers };
      failed = false;
      try { localStorage.setItem(PAPER_KEY, JSON.stringify(library)); } catch { /* メモリ内で継続 */ }
    } catch {
      failed = true;
    } finally {
      searching = false;
      showResearch();
      const card = $('.coach[data-daily]');
      if (card && !card.contains(document.activeElement)) card.outerHTML = coachCard();
    }
  }

  function coaching(drill) {
    const { cues, index, reason } = Coach.compareCues(state.movements, drill);
    return { cues, cue: cues[index].text, reason };
  }

  function coachCard() {
    const { drill, rest, done, reason } = Coach.recommend(state, Date.now(), currentPaper());
    if (rest) return '<aside class="coach"><strong>今日は休みましょう</strong><p>痛みがある間は練習を控えてください。</p><a href="#coach">身体操作の一覧と研究</a></aside>';
    return `<aside class="coach" data-daily>
      <div class="row"><strong>今日の身体操作</strong><span class="small">${done ? '✓ 記録済み' : '道具なし · 4回'}</span></div>
      <h2>${drill.title}</h2>
      ${done ? '' : `<p>${coaching(drill).cue}</p>`}<p class="small muted">${reason}</p>
      <div class="row">${done ? '<a href="#log">記録を見る</a>' : `<a class="primary" href="#body-${drill.id}">やり方を見る</a>`}
      <a href="#coach">身体操作の一覧と研究</a></div>
    </aside>`;
  }

  function coach() {
    app.innerHTML = `<div class="wrap stack">
      <h1>身体操作</h1>${coachCard()}
      <h2>試したい動きを選ぶ</h2>
      <p>一度に意識するのは一つ。手ぶらで試してから、ショットに移りましょう。</p>
      <ul class="menu">${Coach.drills.map(drill => {
        const last = state.movements.findLast(item => item.id === drill.id);
        return `<li><a href="#body-${drill.id}"><span><strong>${drill.title}</strong><br><span class="small muted">${coaching(drill).cue}</span></span><span class="small">${last ? SUCCESS[last.score] : '未評価'}</span></a></li>`;
      }).join('')}</ul>
      <section id="research" class="stack"></section>
      <a href="#home">ショットを選ぶ</a>
    </div>`;
    showResearch();
  }

  function bodyModel(drill, preview) {
    const panel = $('#body-model');
    const canvas = panel.querySelector('canvas');
    const lateral = drill.sides || drill.reaction;
    const views = { rear: 180, front: 0, angle: 48, side: 90 };
    let view = lateral ? 'rear' : ['carry', 'land', 'target', 'chain'].includes(drill.id) ? 'side' : 'angle';
    let model, observer, frame, previous, stopped = false;
    let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let comparing = false;
    let elapsed = 0;
    const sides = preview && Coach.directions(drill);
    let t = 0, direction = '右';

    function dispose() {
      stopped = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      canvas.removeEventListener('webglcontextlost', dispose);
      model?.dispose();
      model = null;
      panel.hidden = true;
    }
    function draw() {
      if (model) model.draw(t, direction, views[view], comparing, preview);
    }
    function pose(position, side) {
      t = position.index + position.ratio;
      direction = drill.id === 'target' ? (state.hand === 'left' ? '左' : '右') : side;
      draw();
    }
    function showPreview() {
      const position = positionAt(drill, elapsed);
      const phase = Coach.phaseAt(drill, position, sides);
      const label = `${position.index + 1} / 4　${phase.label}`;
      $('#body-phase').textContent = label;
      $('#body-scrub').value = position.index + position.ratio;
      $('#body-scrub').setAttribute('aria-valuetext', label);
      pose(position, sides[position.rep - 1]);
    }
    function seek(moment) {
      setPlaying(false);
      const cycle = duration(drill) / drill.reps;
      elapsed = (Math.floor(elapsed / cycle) + moment / drill.phases.length) * cycle;
      showPreview();
    }
    function compare(value) {
      comparing = value;
      panel.classList.toggle('comparing', value);
      $('#body-compare').setAttribute('aria-pressed', value);
      $('#body-single').setAttribute('aria-pressed', !value);
      canvas.setAttribute('aria-label', value
        ? `左は見本「${drill.compare.model}」、右は比較例「${drill.compare.other}」`
        : drill.title + 'の3D見本');
      draw();
    }
    function tick(now) {
      elapsed = (elapsed + Math.max(0, now - previous) / (1000 * slowness())) % duration(drill);
      previous = now;
      showPreview();
      frame = requestAnimationFrame(tick);
    }
    function setPlaying(value) {
      playing = value;
      $('#body-toggle').textContent = playing ? '一時停止' : '再生';
      cancelAnimationFrame(frame);
      if (playing) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    function selectView(name) {
      view = name;
      for (const button of panel.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed', button.dataset.view === view);
      draw();
    }
    loadThree().then(() => {
      if (stopped) return;
      model = createBodyDemo(canvas, drill.id);
      canvas.addEventListener('webglcontextlost', dispose);
      panel.hidden = false;
      observer = new ResizeObserver(draw);
      observer.observe(canvas);
      if (preview) {
        panel.querySelector('.body-views').onclick = event => {
          if (event.target.dataset.view) selectView(event.target.dataset.view);
        };
        $('#body-toggle').onclick = () => setPlaying(!playing);
        $('#body-scrub').oninput = event => seek(Number(event.target.value));
        $('#body-single').onclick = () => compare(false);
        $('#body-compare').onclick = () => compare(true);
        $('#body-moment').onclick = () => {
          compare(true);
          seek(drill.compare.at);
        };
        showPreview();
        selectView(view);
        setPlaying(playing);
      } else draw();
    }).catch(error => {
      if (stopped) return;
      console.warn('身体操作の3D見本を表示できません', error);
      dispose();
    });
    return { pose, dispose };
  }

  function bodyPage(drill) {
    const study = Coach.studies[drill.study];
    const focus = coaching(drill);
    const last = state.movements.findLast(item => item.id === drill.id);
    const { compare } = drill;
    const resting = state.restDay === today();
    app.innerHTML = `<section class="court"><div class="wrap stack body-guide">
        <div class="row body-links"><a href="#coach">身体操作一覧へ</a>
          ${resting ? '' : '<button id="practice-link">練習へ ↓</button>'}
        </div>
        <h1>${drill.title}</h1>
        <p>${resting ? '今日は休養日です。見本を見るだけにしましょう。' : drill.feel}</p>
        <div id="body-model" hidden>
          <div class="body-modes" role="group" aria-label="見本の表示">
            <button id="body-single" aria-pressed="true">見本</button>
            <button id="body-compare" aria-pressed="false">並べて比較</button>
            <button id="body-moment">差が出る瞬間</button>
          </div>
          <div class="body-labels small"><strong>見本 · ${compare.model}</strong><span>比較 · ${compare.other}</span></div>
          <div class="body-stage"><canvas role="img" aria-label="${drill.title}の3D見本"></canvas></div>
          <div class="body-playback">
            <button id="body-toggle"></button>
            <span id="body-phase"></span>
            <input type="range" id="body-scrub" aria-label="見本の再生位置" min="0" max="3.99" step=".01">
          </div>
          <div class="body-views" role="group" aria-label="見本の視点">
            <button data-view="front">正面</button><button data-view="angle">斜め</button>
            <button data-view="side">横</button><button data-view="rear">背面</button>
          </div>
          ${drill.id === 'shift' ? '<p class="body-key">白は頭、<b>オレンジは骨盤</b>の軌跡。黄緑の輪が大きい側に重みが移るイメージです。実測値ではありません。</p>' : ''}
        </div>
        <p class="body-watch"><strong>見どころ</strong> ${compare.watch}</p>
        <p class="body-fallback">見本は「${compare.model}」。比較例は「${compare.other}」。</p>
      </div></section>
      <div class="wrap stack body-lesson">
        <section class="coach">
          <h2>${resting ? '今日は休みましょう' : '小さく試す'}</h2>
          ${resting ? '<p>痛みがある間は練習を控えてください。</p>' : `<p>${drill.explore}</p>
          <p class="small muted">滑らない床で周りを空け、楽な範囲で。痛みがあれば中止してください。</p>`}
        </section>
        <h2 id="practice-heading" tabindex="-1">合図に合わせて動く</h2>
        <p class="cue">${focus.cue}</p>
        <ol class="steps">${drill.steps.map(text => `<li>${text}</li>`).join('')}</ol>
        <details><summary>もっと簡単に試すには</summary><p>${drill.easier}</p></details>
        <button class="primary wide" id="start">4回始める</button>
        <p class="small muted">歩く速さで。合図に間に合わなくても急がず、痛みがあれば中止してください。</p>
        <form class="settings">
          <fieldset><legend>速さ</legend>${radios('slow', [['yes', 'ゆっくり'], ['no', 'ふつう']], state.slow ? 'yes' : 'no')}</fieldset>
          <label class="toggle"><input type="checkbox" name="voice" ${state.voice ? 'checked' : ''}>声でも案内する</label>
        </form>
        <h2>ショットにつなげる</h2>
        ${Coach.transfers(drill).map(([stroke, cue]) => `<section class="coach">
          <h3>${strokeName(stroke)}</h3><p>${cue}</p>
          <a href="#learn-${stroke}">${strokeName(stroke)}の見本を見る</a>
        </section>`).join('')}
        ${courtIdea(drill)}
        ${last ? `<p class="notice">前回は「${SUCCESS[last.score]}」。${last.score < 2 ? drill.easier : '同じ感覚が戻るか確かめましょう。'}</p>` : ''}
        <details><summary>この合図を選んだ理由</summary>
          <p>${focus.reason}</p>
          <ul>${focus.cues.map(c => `<li>${c.text}<br>${c.total ? `直近${c.total}回のうち「ほとんどできた」が${c.hits}回` : '未評価'}</li>`).join('')}</ul>
          <p class="small muted">同じ動きで、合図ごとに最大4回分を比べます。自己評価なので日ごとの調子にも左右されます。</p>
        </details>
        <details><summary>この練習の考え方と参考資料</summary>
          <p>小さく動き、休んで違いに気づく手順は<a href="https://feldenkrais.com/pleasant-exploration-of-hands-and-feet/" target="_blank" rel="noopener noreferrer">フェルデンクライスの教材</a>を、脚・体幹・腕の連動は<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC2577481/" target="_blank" rel="noopener noreferrer">テニスの身体運動の総説</a>を参考にしました。</p>
          <p>見本と比較例は違いを見つけるための一例です。歩幅や角度に正解を設けていません。この練習自体の上達効果は未検証です。</p>
          ${study ? `<p>${study[2]}</p><a href="https://pubmed.ncbi.nlm.nih.gov/${study[0]}/" target="_blank" rel="noopener noreferrer">${study[1]}（PubMed）</a>` : ''}
        </details>
      </div>`;
    stopScreen = bodyModel(drill, true).dispose;
    $('#practice-link')?.addEventListener('click', () => {
      $('#practice-heading').focus();
      $('#practice-heading').scrollIntoView();
    });
    const update = () => {
      $('#start').textContent = resting ? '今日は休養日です' : `4回始める（約${Math.round(duration(drill, slowness()))}秒）`;
      $('#start').disabled = resting;
    };
    update();
    $('.settings').onchange = event => {
      if (event.target.name === 'voice') state.voice = event.target.checked;
      else state.slow = event.target.value === 'yes';
      save();
      update();
    };
    $('#start').onclick = () => startSet(drill);
  }

  function startSet(stage) {
    if (state.restDay === today()) return location.replace('#pain');
    audio ||= new AudioContext();
    audio.resume();
    say(stage.view === 'body' ? coaching(stage).cue : '準備してください');
    location.hash = `#play-${stage.id}`;
  }

  function bodyCheck(drill) {
    app.innerHTML = `<form class="wrap stack">
      <h1>${drill.title}</h1>
      <fieldset><legend>${drill.question}</legend>${radios('score', SUCCESS.map((label, i) => [String(i), label]))}</fieldset>
      <button class="primary wide">記録する</button><a href="#pain">痛みが出た</a>
    </form>`;
    $('form').onsubmit = event => {
      event.preventDefault();
      state.movements.push({ at: Date.now(), id: drill.id, cue: coaching(drill).cue, score: Number(new FormData(event.target).get('score')) });
      save();
      location.replace('#reflection');
    };
  }

  function courtIdea(drill) {
    const paper = library.papers.find(item => item.drill === drill.id);
    if (!paper || !/^[1-9]\d{0,8}$/.test(paper.pmid)) return '';
    const idea = {
      start: '相手が中央にいるときと外にいるときで、返球の方向を予想してみよう。実際の球を見てから動き、予想と比べます。',
      land: '相手のサーブの速さが変わっても、着地した後に待ち直さず一歩目が出るか確かめよう。',
      brake: 'フォア側とバック側で交互に、打った後に余分な一歩を踏まずに戻れたか比べよう。',
      shift: '近い球と少し遠い球で、打った後にバランスを保てたか比べよう。',
      chain: '同じ深さを狙ってフォアとバックを交互に打ち、どちらで腕が先に動きやすいか確かめよう。',
      target: '大きな的を二つ決め、狙いを交互に変えても球の通り道を思い描けるか試そう。',
    }[drill.id];
    if (!idea) return '';
    const source = drill.id === 'start' ? '24501141' : '16809063';
    return `<aside class="coach"><strong>次にコートで試すこと</strong>
      <p>${idea}</p><p class="small muted">研究テーマに沿ったアプリの練習案です。</p>
      <div class="row"><a href="https://pubmed.ncbi.nlm.nih.gov/${paper.pmid}/" target="_blank" rel="noopener noreferrer">自動検索した関連論文</a>
      <a href="https://pubmed.ncbi.nlm.nih.gov/${source}/" target="_blank" rel="noopener noreferrer">${drill.id === 'start' ? '相手の位置と予測' : '練習に変化をつける考え方'}</a></div></aside>`;
  }

  function reflection() {
    const last = state.movements.at(-1);
    const drill = Coach.byId(last?.id);
    if (!drill) return location.replace('#coach');
    const match = Coach.transfers(drill);
    const [stroke, cue] = match.find(([id]) => id === state.stroke) || match[0];
    const target = stagesOf(stroke)[1];
    app.innerHTML = `<div class="wrap stack">
      <h1>${drill.title}</h1><p>今回の自己評価　<strong>${SUCCESS[last.score]}</strong></p>
      <p class="cue">${last.score < 2 ? '次回は、' + drill.easier : '次はショットの中でも試してみましょう。'}</p>
      ${!canSave ? '<p>この画面では保存できません。閉じると記録は消えます。</p>' : ''}
      <p>${strokeName(stroke)}　${cue}</p>
      <a href="#learn-${stroke}">${strokeName(stroke)}の見本を見る</a>
      <a class="primary wide" href="#stage-${target.id}">「${target.title}」へ</a>
      ${courtIdea(drill)}
      <a href="#log">記録を見る</a><a href="#plan">計画を見る</a><a href="#home">今日はここまで</a>
    </div>`;
  }

  function movementLog() {
    if (!state.movements.length) return '';
    return `<section class="stack"><h2>身体操作の記録</h2>
      <div class="table movements"><table><thead><tr><th>日時</th><th>動き</th><th>自己評価</th></tr></thead>
        <tbody>${state.movements.toReversed().map(item => {
          const drill = Coach.byId(item.id);
          return `<tr><td>${dateText(item.at)}</td><td>${drill ? `<a href="#body-${drill.id}">${drill.title}</a><br><span class="small muted">${item.cue === Coach.alternatives[drill.id] ? Coach.alternatives[drill.id] : drill.cue}</span>` : '以前の練習'}</td><td>${SUCCESS[item.score]}</td></tr>`;
        }).join('')}</tbody></table></div><a href="#coach">身体操作を選ぶ</a></section>`;
  }

  function home() {
    const advice = advise(state.sets, state.stroke);
    const stage = stageById(advice.stage);
    const stages = stagesOf(state.stroke);
    const started = setsOf(state.sets, state.stroke).length > 0;
    app.innerHTML = `
      <section class="court"><div class="wrap stack">
        ${strokePicker()}
        <h1>${advice.move === 'finish' ? '全段階をやり切りました' : stage.title}</h1>
        <p>${stage.goal}</p>
        <a class="primary wide" href="#stage-${stage.id}">${started ? '今日の練習へ' : '最初の練習へ'}</a>
      </div></section>
      <div class="wrap stack">
        ${coachCard()}
        <h2>${strokeName(state.stroke)}の${stages.length}段階</h2>
        <ol class="stages">${stages.map((item) => {
          const status = progress(state.sets, item.id);
          return `<li data-progress="${status}"><a href="#stage-${item.id}">
            <span class="num">${numberOf(item)}</span>
            <span><strong>${item.title}</strong><br><span class="small muted">${item.place}</span></span>
            <span class="small">${PROGRESS[status]}</span></a></li>`;
        }).join('')}</ol>
        <p class="small muted">2セット続けてできたら「できた」、別の日にもできたら「定着」です。どの段階からでも始められます。</p>
        <p><a href="#plan">${state.start ? '計画の「今日のメニュー」を見る' : '2年で上級を目指す計画を見る'}</a></p>
      </div>`;
    onStrokeChange(home);
  }

  const strokePicker = () => `<form id="stroke"><fieldset><legend>種目</legend>${radios('stroke', STROKES.map(({ id, name }) => [id, name]), state.stroke)}</fieldset></form>`;
  function onStrokeChange(redraw) {
    $('#stroke').addEventListener('change', (event) => {
      state.stroke = event.target.value;
      save();
      stopScreen();
      redraw();
      $('#stroke :checked').focus();
    });
  }

  function radios(name, options, checked) {
    return `<div class="choices">${options.map(([value, label]) => `
      <label><input type="radio" name="${name}" value="${value}" ${value === checked ? 'checked' : ''} required>${label}</label>`).join('')}</div>`;
  }

  const sourceList = (ids) => (ids.length ? `<ul>${ids.map((id) => `<li><a href="${SOURCES[id].url}" target="_blank" rel="noopener">${SOURCES[id].title}</a></li>`).join('')}</ul>` : '');

  function stagePage(base) {
    const stage = stageFor(base, state.backhand);
    state.stroke = stage.stroke;
    save();
    const seconds = Math.round(duration(stage, slowness()));
    app.innerHTML = `
      <section class="court"><div class="wrap stack">
        <h1>${stage.title}</h1>
        <p>${stage.goal}</p>
        <button class="primary wide" id="start">1セット始める（約${seconds}秒）</button>
      </div></section>
      <div class="wrap">
        <div class="stack">
          ${['backhand', 'return'].includes(stage.stroke) ? handsPicker() : ''}
          <aside class="coach"><strong>身体操作 · ${strokeName(stage.stroke)}</strong>
            <p>${Coach.application[stage.stroke][1]}</p>
            <a href="#body-${Coach.application[stage.stroke][0]}">手ぶらで動きを試す</a>
          </aside>
          <h2>やり方</h2>
          <ol class="steps">${stage.steps.map((step) => `<li>${step}</li>`).join('')}</ol>
          <p class="cue">${stage.cue}</p>
          <p class="muted">場所：${stage.place}<br>用意する物：${stage.needs}</p>
          ${stage.small ? `<p>${stage.small}</p>` : ''}
          <h2>足の位置</h2>
          ${stage.view !== 'grip' && stage.stroke === 'forehand' ? `<form id="stance">${stancePicker()}</form>` : ''}
          <div class="stack" id="feet">${feetGuide(stage)}</div>
          ${stage.view === 'grip' ? '' : '<p class="small muted">上がネットや壁の側です。白い足に体重を乗せます。間隔と角度は、位置関係を伝えるためのおおよその図です。</p>'}
          <details><summary>${BASIS[stage.basis.level]}</summary><p>${stage.basis.text}</p>${sourceList(stage.basis.sources)}</details>
          <p class="notice">周りに人や物がないことを確かめてください。室内では、照明と天井にも当たらないか、先にゆっくり1回振って確かめます。壁打ちは、球を打ってよい場所で行ってください。手首、ひじ、肩に痛みがあるときは始めないでください。${['serve', 'smash'].includes(stage.stroke) ? `${strokeName(stage.stroke)}は肩を多く使うので、肩が重くなったらその日は終わりにします。` : ''}</p>
        </div>
        <form class="settings section">
          <h2>練習の設定</h2>
          <fieldset><legend>利き手</legend>${radios('hand', [['right', '右'], ['left', '左']], state.hand)}</fieldset>
          ${stage.phases ? `<fieldset><legend>速さ</legend>${radios('slow', [['yes', 'ゆっくり'], ['no', 'ふつう']], state.slow ? 'yes' : 'no')}</fieldset>` : ''}
          <label class="toggle"><input type="checkbox" name="voice" ${state.voice ? 'checked' : ''}>声でも案内する</label>
        </form>
      </div>`;
    onHandsChange(() => stagePage(base));
    $('#stance')?.addEventListener('change', (event) => {
      state.stance = event.target.value;
      save();
      $('#feet').innerHTML = feetGuide(stage);
    });
    $('.settings').addEventListener('change', (event) => {
      const { name, value, checked } = event.target;
      if (name === 'hand') {
        state.hand = value;
        $('#feet').innerHTML = feetGuide(stage);
      }
      if (name === 'slow') state.slow = value === 'yes';
      if (name === 'voice') state.voice = checked;
      save();
      $('#start').textContent = `1セット始める（約${Math.round(duration(stage, slowness()))}秒）`;
    });
    $('#start').onclick = () => startSet(stage);
  }

  function play(stage) {
    // 音はボタン操作の後にしか鳴らせないため、再読み込みで直接開いたときは開始前へ戻す。
    const body = stage.view === 'body';
    const back = `#${body ? 'body' : 'stage'}-${stage.id}`;
    if (!audio) return location.replace(back);
    if (state.restDay === today()) return location.replace('#pain');
    const sides = body && Coach.directions(stage);
    document.body.classList.add('playing');
    app.innerHTML = `
      <section class="court play${body ? ' body-play' : ''}">
        <p class="count" id="count"></p>
        <div class="center"><div class="word" id="word"></div><div id="figure" style="width:100%"></div><p id="cue"></p></div>
        <div class="row">
          <button class="plain" id="pause">一時停止</button>
          <button class="plain" id="quit">やめる</button>
          <button class="plain" id="pain">痛みが出た</button>
        </div>
      </section>`;
    $('#cue').textContent = body ? coaching(stage).cue : stage.cue;
    let demo;
    if (body) {
      $('#figure').innerHTML = '<div id="body-model" hidden><canvas aria-label="身体操作の3D見本"></canvas></div>';
      demo = bodyModel(stage, false);
    }
    let elapsed = -PREPARE_SECONDS;
    let previous = performance.now();
    let paused = false;
    let mark = '';
    let frame;
    let wakeLock;
    // 画面を消さない機能は https でしか使えない。使えなくても練習は進められる。
    navigator.wakeLock?.request('screen').then((lock) => { wakeLock = lock; }, () => {});

    const once = (key, action) => { if (mark !== key) { mark = key; action(); } };
    function setPaused(value) {
      paused = value;
      previous = performance.now();
      $('#pause').textContent = paused ? '続ける' : '一時停止';
      if (paused) window.speechSynthesis?.cancel();
    }
    function draw(now) {
      if (!paused) elapsed += Math.max(0, now - previous) / 1000;
      previous = now;
      if (elapsed < 0) {
        const left = Math.ceil(-elapsed);
        $('#count').textContent = 'スマホを置いて、構えましょう';
        $('#word').textContent = left;
        once(`ready-${left}`, () => { if (left <= 3) tone(520); });
      } else {
        const position = positionAt(stage, elapsed, slowness());
        if (position.done) {
          tone(880, 0.6);
          say('終わりです');
          location.replace(`#check-${stage.id}`);
          return;
        }
        if (stage.view === 'timer') {
          $('#count').textContent = '残り時間（秒）';
          $('#word').textContent = position.remaining;
          once('begin', () => { tone(880, 0.4); say('始めましょう'); });
        } else {
          const side = ['volley', 'return', 'lob'].includes(stage.stroke) ? sideAt(stage, position.rep) : null;
          $('#count').textContent = `${position.rep} / ${stage.reps} 回${side ? `　${SIDES[side]}` : ''}`;
          const phase = body ? Coach.phaseAt(stage, position, sides) : position.phase;
          $('#word').textContent = phase.label;
          if (!body) $('#figure').innerHTML = playFigure(stage, position);
          else if (!paused) demo.pose(position, sides[position.rep - 1]);
          once(`${position.rep}-${position.index}`, () => {
            announce(phase);
            const switched = side === 'back' && sideAt(stage, position.rep - 1) === 'fore';
            if (switched && position.index === 0) say('次は、バック側');
          });
        }
      }
      frame = requestAnimationFrame(draw);
    }
    const onHide = () => { if (document.hidden) setPaused(true); };
    document.addEventListener('visibilitychange', onHide);
    $('#pause').addEventListener('click', () => setPaused(!paused));
    $('#quit').addEventListener('click', () => location.replace(back));
    $('#pain').addEventListener('click', () => location.replace('#pain'));
    draw(previous);
    stopScreen = () => {
      cancelAnimationFrame(frame);
      demo?.dispose();
      if (location.hash !== '#check-' + stage.id) window.speechSynthesis?.cancel();
      document.removeEventListener('visibilitychange', onHide);
      document.body.classList.remove('playing');
      wakeLock?.release();
    };
  }

  function check(stage) {
    if (stage.view === 'body') return bodyCheck(stage);
    app.innerHTML = `
      <form class="wrap stack">
        <h1>今のセットを振り返る</h1>
        <fieldset><legend>${stage.when}の、握りの強さ</legend>
          ${radios('tension', Array.from({ length: 10 }, (_, i) => [String(i + 1), i + 1]))}
          <div class="scale small muted"><span>1 落としそう</span><span>2 支えられる</span><span>10 全力</span></div></fieldset>
        <fieldset><legend>いちばん力が残っていた所</legend>${radios('spot', Object.entries(SPOTS).map(([key, spot]) => [key, spot.label]))}</fieldset>
        <fieldset><legend>${stage.question}</legend>${radios('success', SUCCESS.map((label, i) => [String(i), label]))}</fieldset>
        <button class="primary wide">記録する</button>
        <a href="#pain">痛みが出た</a>
      </form>`;
    $('form').addEventListener('submit', (event) => {
      event.preventDefault();
      const form = new FormData(event.target);
      state.sets.push({ at: Date.now(), stage: stage.id, tension: Number(form.get('tension')), spot: form.get('spot'), success: Number(form.get('success')) });
      save();
      location.replace('#result');
    });
  }

  function result() {
    const last = state.sets.at(-1);
    if (!last) return location.replace('#home');
    const advice = advise(state.sets, stageById(last.stage).stroke);
    const target = stageById(advice.stage);
    const heading = {
      next: '次の段階へ進めます',
      back: '一つ前で感覚を取り戻しましょう',
      finish: '全段階をやり切りました',
      stay: isGood(last) ? '力を抜いて動けました' : 'もう1セット試しましょう',
    }[advice.move];
    const detail = advice.move === 'finish'
      ? 'ここからは、いくつかの段階を混ぜて練習しましょう。慣れた人には、同じ練習の繰り返しより混ぜた練習が役立つという報告があります。'
      : advice.move === 'stay' && isGood(last)
        ? 'もう1セット続けてできたら、次の段階へ進めます。'
        : feedback(last);
    app.innerHTML = `
      <section class="court"><div class="wrap stack">
        <h1>${heading}</h1>
        <p>${detail}</p>
        <a class="primary wide" href="#stage-${target.id}">「${target.title}」${advice.move === 'stay' || advice.move === 'finish' ? 'をもう1セット' : 'へ'}</a>
      </div></section>
      <div class="wrap stack">
        <p>今の握りの強さは <strong>${last.tension}</strong>、この段階の目安は <strong>2〜${stageById(last.stage).limit}</strong> です。目安はこのアプリの仮の値なので、自分の変化を見るために使ってください。</p>
        <p class="muted">疲れると力みやすくなります。続ける前に1分ほど休みましょう。</p>
        ${state.start ? '<p><a href="#plan">今日のメニューへ戻る</a></p>' : ''}
        <p><a href="#home">今日はここまでにする</a></p>
      </div>`;
  }

  function pain() {
    app.innerHTML = `
      <div class="wrap stack">
        <h1>今日の練習はここで止めましょう</h1>
        <p>このセットは記録していません。痛みがある間は、軽い素振りも控えてください。</p>
        <p>強い痛み、しびれ、腫れがあるとき、または休んでも痛みが続くときは、医療機関に相談してください。</p>
        <a class="primary wide" href="#home">練習一覧へ戻る</a>
      </div>`;
  }

  const LESSONS = {
    forehand: {
      title: '体が先、ラケットは後',
      figure: swingFigure,
      start: 0.55,
      styles: [['loose', '脱力した振り'], ['tense', '力んだ振り']],
      explain: {
        loose: '体が先に回り、腕とラケットが順に追いかけます。ラケットの先は大きな弧を描きます。',
        tense: '体があまり回らず、腕とラケットが一枚の板のように動きます。弧が小さくなり、腕の力に頼ります。',
      },
      points: [
        ['脱力は、ずっと緩めることではありません', 'ラケットを支える力はいつも必要です。握る力は、打つ直前のごく短い間に強まることが測定されています。減らしたいのは、構えや引くときの余分な力です。'],
        ['振っている間は、体の外に意識を向けます', '「腕の力を抜こう」と考えるより、ラケットの重み、音、球の軌道を思い浮かべます。力みを振り返るのは、セットが終わってからです。'],
        ['足は、横向きで踏み出す形から覚えます', 'テニスオーストラリアの指針は、横を向いて前へ踏み出すスクエアから始め、慣れたらセミオープンとオープンも使います。どれがいちばん良いかは、研究でも決まっていません。'],
        ['手首は、自分で作って遅らせません', '体から回り始めた結果として、ラケットが遅れて来ます。手首を無理に反らすと痛める原因になります。'],
        ['緩く握るほど球が速くなる、とは言えません', '握りの強さと球の速さの関係は、研究の結果が分かれています。トップ選手1人の実験では、強く握ったほうがラケットは速く動きました。ここでは速さのためではなく、余分な力に気づくために握りを見ます。'],
      ],
      sources: ['reid', 'landlinger', 'chua', 'christensen', 'feel', 'ttt-loose', 'ttt-wrist', 'aylex'],
    },
    backhand: {
      title: '横を向いて、前で打つ',
      figure: backhandFigure,
      start: 0.55,
      styles: [['loose', '脱力した振り'], ['tense', '腕で引っ張る振り']],
      explain: {
        loose: {
          two: '体ごと横を向き、反対の手で前へ押しながら、腰と肩を正面まで回します。最後は利き手側の肩の上まで振り抜きます。',
          one: '反対の手でラケットを引き、横を向いたまま前で打ちます。両腕が前と後ろへ離れていきます。',
        },
        tense: {
          two: '体があまり横を向かず、腕でラケットを引っ張ります。弧が小さく、打つ場所が体に近くなります。',
          one: '体を横に向けず、腕だけで振ります。打つ場所が体に近くなり、腕の力に頼ります。',
        },
      },
      points: [
        ['両手打ちは、反対の手が主役です', '右利きなら左手でフォアハンドを打つつもりで動かすと、米国の協会とテニスの専門サイトが説明しています。利き手で引っ張ると、面を前へ押し出しにくくなります。'],
        ['両手と片手では、体の使い方が違います', '総説では、両手打ちは体の回転を、片手打ちは肩やひじなど腕の動きを、より多く使うとまとめています。打つ瞬間、両手打ちは体が正面へ回り、片手打ちは横を向いたままです。'],
        ['どちらも、体の前で打ちます', '準備が遅れると、球が体に近づきすぎます。球が弾む前に横を向き終えます。片手打ちの打つ場所は、両手打ちよりさらに前です。'],
        ['ひじを守るためにも、握りしめません', '片手打ちの悪い動きは、テニス肘の大きな原因だと総説にあります。面の下側に外れて当たったときは、きつく握っているほど負担が増えます。ひじの外側が痛むときは練習を止めてください。'],
        ['迷ったら、両手打ちから始めます', '英国の協会は、始めたばかりの人には安定しやすい両手打ちを勧めています。速さや正確さでは、どちらが優れているとは決まっていません。'],
      ],
      sources: ['genevois', 'ta', 'lta-back', 'usta-back', 'tcom-back'],
    },
    volley: {
      title: '大きく振らずに、前で受ける',
      figure: volleyFigure,
      start: 0.9,
      styles: [['loose', '前で受ける'], ['tense', '振り回す例']],
      explain: {
        loose: 'フォア側は利き手と反対の足を踏み出します。面を保ったまま、体と一緒に短く前へ運びます。',
        tense: 'フォア側で足を止め、ラケットを後ろまで引いて振る例です。面が球を向いている時間を見比べましょう。',
        back: 'バック側は利き手の肩を前に向け、利き手と同じ側の足を踏み出します。握りはそのまま、反対の手を離して体の前で受けます。',
        'back-tense': 'バック側で足を止め、ラケットを大きく引いて腕で振る例です。打点の前後で面の向きがどう変わるか見比べましょう。',
      },
      points: [
        ['フォア側とバック側で、握りを替えません', '包丁を持つように上から握るコンチネンタルグリップなら、両側を同じ握りで打てます。ネットの近くでは、握り替える時間がほとんどありません。'],
        ['手を伸ばす前に、足で近づきます', '相手が打つ瞬間に小さく浮き、直後に着地します。球の来る側の足で向きを変え、反対の足を踏み出します。'],
        ['当たる瞬間は、面がぶれない程度に支えます', '構えでは軽く持ちます。球が速いほど前腕の筋肉は強く働くので、速い球ではしっかり支えます。やわらかく落とすボレーでも、力を完全に抜いているわけではありません。'],
        ['どれくらい強く握るかは、コーチでも意見が分かれます', '多くのボレーは緩い握りでよいとするコーチも、遅い球で3、とても速い球で7から8とするコーチもいます。ここでは、球を待つ間の力だけを採点します。'],
      ],
      sources: ['ta', 'furuya', 'feel', 'ttt-volley', 'ttt-split', 'essential', 'essential-grip'],
    },
    serve: {
      title: '投げるように振る',
      view: '横から見た動きです。右がネット側です。',
      figure: serveFigure,
      start: 0.64,
      styles: [['loose', '投げるように振る'], ['tense', '腕で押す']],
      explain: {
        loose: '後ろの足から前の足へ乗り、ひじが先に上がります。ラケットの先は一度背中側へ落ち、大きな弧を描いて高い所で球に届きます。',
        tense: 'ラケットを体の前に構えたまま、腕だけで押し出します。弧が小さく、ラケットの速さを腕の力で作ることになります。',
      },
      points: [
        ['サーブは、球を投げる動きと同じです', '英国の協会は、足の体重移動から腕の使い方まで投げる動きと似ていると説明し、上から投げる練習を最初に勧めています。'],
        ['球は、頭の真上ではなく少し前へ上げます', '打つ腕の側へ少しずらします。頭に近すぎると腕が上がりすぎて、肩の中で組織が挟まれやすくなると総説で説明されています。ずれた球は無理に打たず、捕ってやり直します。'],
        ['ひざを軽く曲げ、足からも力を伝えます', 'トップ選手では、前の足をうまく使う人ほど、肩とひじの負担が小さかったと報告されています。腕だけで速くしようとしないでください。'],
        ['握りは、包丁を持つコンチネンタルを目指します', '豪州の指針は、始めたばかりの子どもにはフォアハンドに近い握りも認め、次の段階でコンチネンタルにしています。打ちにくければ、慣れてから替えます。'],
        ['構えは緩く、当たる瞬間だけ自然に強まります', 'あるコーチは、速いサーブでも握りの強さ2で始め、当たる瞬間に4から6になると説明しています。ここでは、振り始めるまでの力だけを採点します。'],
      ],
      sources: ['kovacs', 'ta', 'lta-serve', 'tcom', 'pyc', 'feel'],
    },
    return: {
      title: '小さく引いて、前へ',
      figure: returnFigure,
      start: 0.4,
      styles: [['loose', 'フォア側'], ['back', 'バック側'], ['tense', '大きく引く']],
      explain: {
        loose: '体ごと横を向き、ラケットは体の横で止めます。前の足へ乗りながら、来た勢いを使って押し返します。',
        back: 'フォア側と同じように、体の向きで準備します。引く幅を小さくして、前へ踏み出します。',
        tense: 'ラケットが背中側の壁を越えるまで引いています。ゆっくりした球なら打てますが、速いサーブには間に合いません。',
      },
      points: [
        ['引きは普段の3分の2ほど', 'コーチの一人は、普段の3分の2ほどの引きを勧めています。豪州の指針も、ストロークより短くまとめるよう示しています。'],
        ['引きは小さくても、体重は前へ移します', '球が来るのを待たず、こちらから迎えに行きます。引きが小さい分は、相手の球の勢いと体重で補います。'],
        ['跳ぶ合図は、相手の上げた球です', 'あるコーチは、相手の頭の上に箱を思い浮かべ、上げた球がそこに入ったら小さく跳ぶよう教えています。家では声に、壁打ちでは球が壁に当たる瞬間に合わせます。'],
        ['速いサーブは止め、遅いサーブは振ります', '英国の協会は、速い1本目は面で押し返し、遅い2本目は振りを長くするよう勧めています。まず返して、点の取り合いに入ることが先です。'],
        ['最初の4球が、点の多くを決めます', '英国の協会は、点の約7割が最初の4球までに決まると説明しています。サーブとリターンを一緒に鍛える理由です。'],
      ],
      sources: ['lta-return', 'tcom-return', 'ta', 'sp-return', 'sp-short'],
    },
    lob: {
      title: '下から、高く上げる',
      view: '横から見た動きです。右がネット側です。',
      figure: (u, style) => serveFigure(u, { loose: 'lob', back: 'lob-back', tense: 'lob-flat' }[style]),
      start: 0.4,
      styles: [['loose', '持ち上げる'], ['back', '下がって打つ'], ['tense', '失敗例・低い球']],
      explain: {
        loose: '引きは小さく。ひざを曲げてラケットを球より低くし、体の横前で面を少し開いて、前上方へゆっくり振り抜きます。',
        back: '押し込まれたときの形です。下がった先で後ろの足に乗ったまま、同じように持ち上げます。球が空にある間に戻ります。',
        tense: '普段の強い球と同じように前へ振っています。球が低く飛び、前にいる相手に届いてしまいます。',
      },
      points: [
        ['守りのロブは、面を開きます', 'この見本はコンチネンタルで握ります。引きを小さくして、体の横前で球をとらえます。相手の頭上を越す高さと、奥に落ちる深さを狙います。'],
        ['普段よりゆっくり、高く終えます', '大学の教材は、下から上への動きはストロークと同じで、振りはゆっくり、終わりは高くと説明しています。'],
        ['迷ったら、もっと高く上げます', '高い球ほど戻る時間が増え、相手はスマッシュを打ちにくくなります。深く落ちやすくもなります。'],
        ['攻めのロブは、速く振って回転をかけます', '相手が前に詰めたときに使う、難しいほうのロブです。先に守りのロブを安定させ、2年目の「回転を使い分ける」時期に試します。'],
        ['切って打つかどうかは、教え方が分かれます', '大学の教材は、切らずに順回転をかけるよう勧めています。面を開いて持ち上げるコーチもいます。ここでは、速く振らずに済む後者から始めます。'],
      ],
      sources: ['sg-lob', 'tcom-lob', 'tcom-high', 'uga-lob'],
    },
    smash: {
      title: '横を向いて、下へ入る',
      view: '横から見た動きです。右がネット側です。',
      figure: (u, style) => serveFigure(u, style === 'loose' ? 'smash' : 'smash-late'),
      start: 0.5,
      styles: [['loose', '準備してから打つ'], ['tense', '準備が遅れて打つ']],
      explain: {
        loose: '高い球を見たらすぐ横を向き、反対の手で指さしながら下がります。足を止め、前の足へ乗りながら、投げる動きで打ちます。',
        tense: '正面を向いたまま待ち、球が来てから腕を上げます。体が後ろへ倒れ、腕だけで打つことになります。',
      },
      points: [
        ['最初の動きは、横を向くことです', '豪州の指針は、横を向き、反対の手で球を追い、投げる動きで打つ順番を示しています。サーブと同じ動きを、短い準備で行います。'],
        ['打つ前に、足で合わせます', '落ちる場所を早く読み、細かい足で下へ入ってから振ることを、コーチが勧めています。後ろ向きに走ると転びやすいので、横向きのまま下がります。'],
        ['強さより、同じ場所へ続けて打ちます', 'スクールの上級の目安には、スマッシュの安定感が入っています。速さは、続けて打てるようになってから上げます。'],
        ['待つ間は緩く、当たる瞬間だけ強まります', 'あるコーチは、握りの強さ2で準備し、当たる瞬間に5から6になると説明しています。ここでは、振り始めるまでの力だけを採点します。'],
      ],
      sources: ['ta', 'tcom-wall', 'snap', 'bear', 'feel'],
    },
  };

  let threeReady;
  function loadThree() {
    if (!threeReady) threeReady = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '../vendor/three/three.min.js';
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    return threeReady;
  }

  function approachFigure(u, style, step) {
    const { stroke, backhand, stance } = state;
    if (stroke === 'serve') return serveFigure(u, style, step);
    if (stroke === 'smash') return serveFigure(u, style === 'loose' ? 'smash' : 'smash-late', step);
    if (stroke === 'lob') return serveFigure(u, { loose:'lob', back:'lob-back', tense:'lob-flat' }[style], step);
    const side = style === 'back' ? 'back' : 'fore';
    const [pose, feet] = stroke === 'volley' ? [volleyDemoPose(u, style), volleyDemoFeet(step.end, style)]
      : stroke === 'backhand' ? [backhandPose(u, style, backhand), backhandFeet(step.end, backhand, style)]
      : stroke === 'return' ? [style === 'tense' ? poseAt(u) : returnPose(u, 'short', side, backhand), returnFeet(step.end, side, backhand)]
      : [poseAt(u, style), forehandFeet(step.end, stance)];
    for (const key of ['left', 'right']) {
      const t = step[key];
      const [x,y,yaw] = feet[key];
      const start = 150 + step.startX + (key === 'left' ? -step.width : step.width);
      feet[key] = [start * (1-t) + x*t, (188 + step.startZ) * (1-t) + y*t - step.hop - 10*Math.sin(Math.PI*t), yaw*t];
    }
    return figure({ ...pose, enterX:step.x, enterY:step.z }, { ...feet, weight:step.weight }, '',
      strokeName(stroke), u, style, stroke === 'return' ? backWall : '');
  }

  function learn() {
    const lesson = LESSONS[state.stroke];
    const volley = state.stroke === 'volley';
    app.innerHTML = `
      <div class="wrap">
        <div class="stack lesson">
          ${strokePicker()}
          <h1>${lesson.title}</h1>
          ${volley ? `<form id="volley-side" aria-label="ボレーの側">${radios('volleySide', Object.entries(SIDES), 'fore')}</form>` : ''}
          <form id="style">${radios('style', lesson.styles, 'loose')}</form>
          ${state.stroke === 'forehand' ? `<form id="stance">${stancePicker()}</form>` : ''}
          ${['backhand', 'return'].includes(state.stroke) ? handsPicker() : ''}
          <div class="viewer">
            <div id="views" role="group" aria-label="見本の視点" hidden>
              <button data-view="angle">斜め</button><button data-view="front">正面</button><button data-view="side">横</button>
              <button data-view="rear">後ろ</button><button data-view="grip">握り</button><button data-view="diagram">図解</button>
            </div>
            <div class="figure" id="demo">
              <canvas id="model" role="img" aria-describedby="view-hint" hidden></canvas>
              <span id="weight" hidden></span>
              <span id="motion-phase"></span>
              <div id="diagram"></div>
            </div>
            <div id="grip-info" hidden>
              <strong id="grip-name"></strong>
              <form id="fore-grip">${radios('foreGrip', [['eastern','イースタン'],['semi','セミウエスタン']], state.foreGrip || 'eastern')}</form>
            </div>
            <p id="view-hint" class="small muted"></p>
          </div>
          ${volley ? volleyVideoPanel(state.hand) : ''}
          <label for="scrub">指で動かして確かめる</label>
          <input id="scrub" type="range" min="-0.5" max="2" step="0.01" value="-0.5">
          <div id="moments">
            <button data-time="-0.5">開始</button>${volley ? '<button data-back-step data-time="0.2" hidden>支える</button><button data-back-step data-time="0.6" hidden>離す</button>' : ''}<button data-time="hit">打点</button><button data-time="1">振り終わり</button><button data-time="2">構え</button>
          </div>
          <button class="primary wide" id="replay">見本を再生</button>
          <p id="demo-instructions" class="small muted">${state.stroke === 'serve' ? '最初のジャンプと2歩は位置を整える練習です。両足を止めてからトスを上げます。' : 'スプリットステップで着地し、2歩で位置を合わせます。打ち終えたら次の球に備えます。'}</p>
          <p id="explain"></p>
          <p id="demo-note" class="small muted">動きの順番を示すための見本です。3Dでは図にない奥行きや関節の曲がりを補っています。実測した動きではありません。</p>
        </div>
        <div class="section stack">
          ${lesson.points.map(([heading, text]) => `<h2>${heading}</h2><p>${text}</p>`).join('')}
          <h2>参考にした資料</h2>
          <p>論文と指針は本文の該当箇所、動画は字幕で確かめました。下の参考動画からは動きを抽出していません。各練習の根拠の強さは、練習のページに書いています。</p>
          ${sourceList(lesson.sources)}
        </div>
      </div>`;
    const style = () => {
      const swing = capture?.sample ? 'loose' : $('#style :checked').value;
      if (volley && $('#volley-side :checked').value === 'back') return swing === 'tense' ? 'back-tense' : 'back';
      return swing;
    };
    const scrub = $('#scrub');
    const demo = $('#demo');
    const canvas = $('#model');
    const diagram = $('#diagram');
    const views = $('#views');
    const hint = $('#view-hint');
    const weight = $('#weight');
    let frame, model, stopped = false, flat = true, close = false, drag;
    let capture = null;
    const tools = $('#volley-tools');
    const bones = $('#bones');
    const hitTime = () => volley ? Core.VOLLEY_DEMO[style()].hit : ['serve','smash'].includes(state.stroke) ? .76 : .6;
    let lastHit = hitTime();
    if (volley) scrub.value = lastHit;
    const phaseAt = u => {
      if (capture?.side === 'back' && u < .84) return u <= .43 ? '二股を支える' : '手を離す';
      if (capture) return (capture.sample ? '実写平均' : '動画') + (Math.abs(u-hitTime())<=.005 ? '・打点' : u<hitTime() ? '・打点前' : '・打点後');
      const step = Core.approach(u, state.stroke, style());
      if (step.phase) return step.phase;
      if (u < hitTime() - .025) return '準備';
      if (u <= hitTime() + .025) return '打点';
      if (u <= 1) return '振り抜き';
      return u < 1.98 ? '戻り' : '構え';
    };
    const angle = state.stroke === 'lob' ? 32 : lesson.view ? 72 : 36;
    const isOblique = () => views.querySelector('[data-view="angle"]').getAttribute('aria-pressed') === 'true';
    const oblique = () => volley && Core.VOLLEY_DEMO[style()].side === 'back' ? -18 : angle;
    let yaw = angle, pitch = lesson.view ? 9 : 19;
    const draw = () => {
      const u = Number(scrub.value);
      $('#motion-phase').textContent = phaseAt(u);
      if (flat) {
        const step = Core.approach(u, state.stroke, style());
        diagram.innerHTML = u < step.end ? approachFigure(state.stroke === 'lob' ? u : Math.max(0,u), style(), step)
          : lesson.figure(Math.max(0,u), style());
      }
      else {
        try {
          const grip = Core.gripFor(state, style());
          $('#grip-name').textContent = grip.label;
          $('#fore-grip').hidden = !['eastern','semi'].includes(grip.grip);
          const foot = model.draw(u, style(), yaw, pitch, close, bones?.checked, capture);
          weight.textContent = capture ? '推定接地　' + foot : foot === '空中' ? '両足が浮く' : '体重　' + foot;
          const name = volley ? SIDES[Core.VOLLEY_DEMO[style()].side] + 'のボレー' : strokeName(state.stroke);
          canvas.setAttribute('aria-label', capture ? '動画の3D推定。接地は' + foot : close ? grip.label + 'の握り方' : name + 'の立体見本。体重は' + foot);
        } catch (error) {
          fallback(error);
          return;
        }
      }
      if (volley && !flat && !close) {
        const tracked = capture?.side === 'back';
        hint.textContent = (tracked ? '支えた手を離し、打つ腕と反対に開きます。黄緑は推定した接地位置です。' : capture ? '黄緑の輪は推定した接地位置です。ラケットは見本の握りから補っています。' : 'ドラッグで視点を変更。黄色い輪は体重が乗る足です。')
          + (bones.checked ? ' オレンジは腰の軌跡、水色は利き手首です。' : '');
      }
      const explain = lesson.explain[style()];
      $('#explain').textContent = explain[state.backhand] || explain;
    };
    function selectView(view) {
      flat = view === 'diagram';
      close = view === 'grip';
      if (close) cancelAnimationFrame(frame);
      $('#grip-info').hidden = !close;
      if (tools) tools.hidden = flat || close;
      $('#replay').textContent = capture ? '動きをスロー再生' : close ? '手首の動きを再生' : '見本を再生';
      const first = $('#moments button');
      first.dataset.time = close ? 'load' : '-0.5';
      first.textContent = close ? '打点前' : '開始';
      if (!flat) {
        const grip = Core.gripFor(state, style());
        const gripView = grip.two ? -58 : { eastern: -55, semi: -82, continental: -5, back: 38 }[grip.grip];
        yaw = { angle: oblique(), front: 0, side: 90, rear: 180, grip: gripView }[view] * (state.hand === 'left' ? -1 : 1);
        pitch = close ? -12 : view === 'angle' ? (lesson.view ? 9 : 19) : 8;
      }
      for (const button of views.querySelectorAll('button')) button.setAttribute('aria-pressed', button.dataset.view === view);
      canvas.hidden = flat;
      weight.hidden = flat || close;
      diagram.hidden = !flat;
      hint.textContent = close ? '利き手の前腕を固定して手首の動きを見せています。黄緑の点は人差し指の付け根、帯はその下の面です。ドラッグで裏側も見られます。' : flat ? (lesson.view || '真上から見た動きです。上がネット側です。') + '白い足に体重が乗っています。'
        : 'ドラッグで視点を変更。黄色い輪は体重が乗る足です。';
      draw();
    }
    function setMotionControls(selected) {
      capture = selected;
      for (const el of app.querySelectorAll('#style,#demo-instructions,#explain,#demo-note,[data-view="diagram"],[data-view="grip"],[data-time="1"]')) el.hidden = !!capture;
      $('#volley-side').hidden = !!capture && !capture.sample;
      $('#sample-credit').hidden = !capture?.sample;
      for (const button of app.querySelectorAll('[data-back-step]')) button.hidden = capture?.side !== 'back';
      $('#sample-motion').hidden = !!capture && !capture.sample;
      $('#sample-motion').textContent = capture?.sample ? '見本と比べる' : '実写からの動き';
      $('#sample-motion').setAttribute('aria-pressed',!!capture?.sample);
      $('[data-time="2"]').textContent = capture ? '終了' : '構え';
      lastHit = hitTime();
    }
    function showMotion(selected) {
      cancelAnimationFrame(frame);
      setMotionControls(selected);
      scrub.value = lastHit;
      $('#replay').textContent = capture ? '動きをスロー再生' : '見本を再生';
      if (flat || close || isOblique()) selectView('angle');
      else draw();
      demo.scrollIntoView({block:'nearest'});
    }
    const sample = () => volleySample($('#volley-side :checked').value);
    $('#sample-motion')?.addEventListener('click',() => showMotion(capture?.sample ? null : sample()));
    const disposeVideo = volley && setupVolleyVideo(tools,state.hand,showMotion);
    bones?.addEventListener('change',draw);
    function fallback(error) {
      if (volley) {
        disposeVideo();
        setMotionControls(null);
      }
      console.warn('見本を図解に切り替えます', error);
      views.hidden = true;
      selectView('diagram');
      model?.dispose();
      model = null;
    }
    function lost(event) { if (model && !stopped) fallback(event); }
    canvas.addEventListener('webglcontextlost', lost);
    views.addEventListener('click', event => {
      if (event.target.dataset.view) selectView(event.target.dataset.view);
    });
    canvas.addEventListener('pointerdown', event => {
      if (!event.isPrimary) return;
      canvas.setPointerCapture(event.pointerId);
      drag = { x: event.clientX, y: event.clientY, yaw, pitch };
    });
    canvas.addEventListener('pointermove', event => {
      if (!drag || !canvas.hasPointerCapture(event.pointerId)) return;
      yaw = drag.yaw - (event.clientX - drag.x) * .65;
      pitch = Math.max(close ? -89 : 2, Math.min(close ? 89 : 83, drag.pitch + (event.clientY - drag.y) * .42));
      if (!close) for (const button of views.querySelectorAll('button')) button.setAttribute('aria-pressed', 'false');
      draw();
    });
    canvas.addEventListener('lostpointercapture', () => { drag = null; });
    const observer = new ResizeObserver(() => { if (!stopped && !flat) draw(); });
    observer.observe(demo);
    selectView('diagram');
    loadThree().then(() => {
      if (stopped) return;
      model = createStrokeDemo(canvas, state);
      views.hidden = false;
      selectView('angle');
    }).catch(error => { if (!stopped) fallback(error); });
    function replay() {
      cancelAnimationFrame(frame);
      const start = performance.now();
      const wristStart = close ? hitTime() - .4 : null;
      const step = (now) => {
        const ms = Math.max(0, now - start);
        const hit = hitTime();
        const videoFrame = capture ? Math.min(ms/150,capture.poses.length-1) : 0;
        const u = capture ? (videoFrame<=capture.contact
          ? -.5+(hit+.5)*videoFrame/capture.contact
          : hit+(2-hit)*(videoFrame-capture.contact)/(capture.poses.length-1-capture.contact))
          : wristStart !== null ? Math.min(2,wristStart + ms/3200)
          : ms < 1100 ? ms / 2200 - .5 : ms < 3700 ? (ms - 1100) / 2600 : Math.min(2, 1 + (ms - 3700) / 1250);
        scrub.value = u;
        draw();
        if (u < 2) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }
    scrub.addEventListener('input', () => { cancelAnimationFrame(frame); draw(); });
    $('#volley-side')?.addEventListener('change', () => {
      if (capture?.sample) showMotion(sample());
      else if (isOblique()) selectView('angle');
      else draw();
    });
    $('#style').addEventListener('change', () => {
      const compareHit = volley && Math.abs(Number(scrub.value) - lastHit) <= .025;
      lastHit = hitTime();
      if (compareHit) {
        cancelAnimationFrame(frame);
        scrub.value = lastHit;
        draw();
      } else if (close) draw();
      else replay();
    });
    $('#replay').addEventListener('click', replay);
    $('#moments').addEventListener('click', event => {
      const time = event.target.dataset.time;
      if (!time) return;
      cancelAnimationFrame(frame);
      scrub.value = time === 'load' ? hitTime() - (['serve','smash'].includes(state.stroke) ? .15 : .1)
        : time === 'hit' ? hitTime() : Number(time);
      draw();
    });
    $('#fore-grip').addEventListener('change', event => {
      state.foreGrip = event.target.value;
      save();
      draw();
    });
    $('#stance')?.addEventListener('change', (event) => {
      state.stance = event.target.value;
      save();
      if (!close) replay();
    });
    stopScreen = () => {
      stopped = true;
      if (volley) disposeVideo();
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      model?.dispose();
    };
    onStrokeChange(learn);
    onHandsChange(learn);
  }

  // ---- 2年の計画 ----
  const today = () => new Date().toLocaleDateString('sv-SE');
  function monthLabel(offset) {
    const [year, month] = state.start.split('-').map(Number);
    return new Date(year, month - 1 + offset, 1).toLocaleDateString('ja-JP', { year: 'numeric', month: 'long' });
  }
  const PLACES = { home: '家', wall: '壁打ち', court: 'コート' };
  const LEVELS = `<h2>何ができれば上がれるか</h2>
    <p><strong>中上級</strong>：一通りのショットを打て、深さやコースも操れる。</p>
    <p><strong>上級</strong>：陣形を考えて動ける。サーブ、リターン、スマッシュが安定し、得意なショットがある。苦手な所を突かれても守れる。市民大会で1、2勝できる。</p>
    <p class="small muted">スクールの級に全国共通の基準はありません。これはテニスベアの一覧にあるスクールの級の目安です。通っているスクールの基準があれば、そちらを優先してください。</p>`;
  const WEEK = `<h2>1週間の目安</h2>
    <p>家は3日、1回5分ほど。壁打ちは1〜2日、1回30分ほど。コートは1〜2日で、毎回少しでも試合形式を入れます。</p>
    <p>家と壁だけでは、相手の球を読む力や陣形は身につきません。級を上げるには、コートでの練習と試合が必要です。</p>
    <p class="small muted">回数、時期の分け方、測定の目標は、級の説明をもとにこのアプリで決めた仮の値です。この計画で上がれると確かめた研究はありません。</p>`;

  function plan() {
    if (!state.start) {
      app.innerHTML = `
        <section class="court"><div class="wrap stack">
          <h1>1年で中上級、2年で上級へ</h1>
          <p>3か月ごとに重点を変え、毎月の測定で遅れている種目を今日のメニューに入れます。</p>
          <button class="primary wide" id="begin">今日から始める</button>
        </div></section>
        <div class="wrap stack">${MEALS_LINK}${LEVELS}${WEEK}<h2>参考にした資料</h2>${sourceList(['bear', 'ntrp', 'reid', 'tcom-wall'])}</div>`;
      $('#begin').addEventListener('click', () => { state.start = today(); save(); plan(); scrollTo(0, 0); });
      return;
    }
    const now = Date.now();
    const month = monthsSince(state.start, now);
    const index = phaseAt(state.start, now);
    const phase = PHASES[index];
    const weakest = weakestStroke(state.results, state.start, now);
    const measured = (test) => state.results.some((result) => result.id === test.id && new Date(result.at).toLocaleDateString('sv-SE').slice(0, 7) === today().slice(0, 7));
    const left = TESTS.filter((test) => !measured(test)).length;
    const menu = () => {
      if (state.spot === 'court') return `<p>${phase.court}</p><p><a href="../index.html">コートへ行く前に、陣形練習で立ち位置を確かめる</a></p>`;
      const items = menuFor(state.spot, state, now).map(({ stage, done }) => `<li><a href="#stage-${stage.id}"><span><strong>${stage.title}</strong><br><span class="small muted">${strokeName(stage.stroke)}</span></span><span class="small">${done ? '済み' : '1セット'}</span></a></li>`).join('');
      const extra = state.spot === 'wall' ? `<h3>この時期の課題（10分）</h3><p>${phase.wall}</p>${left ? `<p>今月まだ測っていない種目が${left}つあります。疲れる前に<a href="#measure" id="to-measure">測定</a>をします。</p>` : ''}` : '<p class="small muted">2つの種目を交互に行います。慣れた人には、混ぜた練習が役立つという報告があります。</p>';
      return `<ol class="menu">${items}</ol>${extra}`;
    };
    app.innerHTML = `
      <section class="court"><div class="wrap stack">
        <h1>${phase.title}</h1>
        <p>${phase.aim}</p>
        <p class="small">${month >= PLAN_MONTHS ? '2年の計画を終えました。遅れている種目を続けましょう。' : `${index < 4 ? '1年目：中上級へ' : '2年目：上級へ'}　${month + 1}か月目 / ${PLAN_MONTHS}か月`}</p>
      </div></section>
      <div class="wrap">
        <div class="stack">
          <h2>今日のメニュー</h2>
          ${coachCard()}
          <form id="place">${radios('place', Object.entries(PLACES), state.spot)}</form>
          <div class="stack" id="menu">${menu()}</div>
          ${MEALS_LINK}
        </div>
        <div class="section stack" id="measure">
          <h2>月に1回の測定</h2>
          <p>${weakest ? `いま目標からいちばん遠いのは「${strokeName(weakest)}」です。今日のメニューに入れています。` : state.results.length ? '測った種目は、今の目標に届いています。' : `最初に${TESTS.length}種目を測ると、遅れている種目が分かります。2日に分けてもかまいません。`}</p>
          ${TESTS.map((test) => {
            const last = latestTest(state.results, test.id);
            const history = state.results.filter((result) => result.id === test.id).slice(-6).map((result) => result.value).join('、');
            return `<form class="test" data-test="${test.id}">
              <h3>${test.title}</h3>
              <p class="small">${test.how}</p>
              <p>${last ? `前回 <strong>${last.value}</strong>` : '未測定'}　今の目標 <strong>${targetOf(test, state.start, now)}</strong>${test.unit}</p>
              ${history.includes('、') ? `<p class="small muted">これまで：${history}</p>` : ''}
              <div class="row"><label for="value-${test.id}">今回</label><input id="value-${test.id}" name="value" type="number" inputmode="numeric" min="0" max="${test.max}" step="1" required><button class="plain">記録する</button></div>
            </form>`;
          }).join('')}
          <p class="small muted">サーブとスマッシュの測定は、肩を休めるため別の日にします。目標は6か月ごとに上がります。</p>
        </div>
        <div class="section stack">
          <h2>2年の道のり</h2>
          <ol class="road">${PHASES.map((item, i) => `<li ${i === index ? 'aria-current="step"' : ''}><strong>${item.title}</strong><br><span class="small muted">${monthLabel(i * 3)}から3か月　${item.aim}</span></li>`).join('')}</ol>
          <label for="start">始めた日</label>
          <input id="start" type="date" value="${state.start}" max="${today()}" required>
          <p class="small muted">目標に届かず、同じ時期をもう一度続けたいときは、始めた日を3か月遅らせます。</p>
        </div>
        <div class="section stack">${LEVELS}${WEEK}<h2>参考にした資料</h2>${sourceList(['bear', 'ntrp', 'reid', 'tcom-wall'])}</div>
      </div>`;
    const toMeasure = () => $('#to-measure')?.addEventListener('click', (event) => { event.preventDefault(); $('#measure').scrollIntoView(); });
    toMeasure();
    $('#place').addEventListener('change', (event) => {
      state.spot = event.target.value;
      save();
      $('#menu').innerHTML = menu();
      toMeasure();
    });
    document.querySelectorAll('.test').forEach((form) => form.addEventListener('submit', (event) => {
      event.preventDefault();
      const id = form.dataset.test;
      state.results.push({ at: Date.now(), id, value: Number(form.elements.value.value) });
      save();
      plan();
      $(`[data-test="${id}"]`).scrollIntoView({ block: 'center' });
    }));
    $('#start').addEventListener('change', (event) => {
      if (!event.target.reportValidity()) return;
      state.start = event.target.value;
      save();
      plan();
    });
  }

  // ---- 食事 ----
  const MEALS_LINK = '<p><a href="#meals">食事メニューを見る</a></p>';
  function meals() {
    let day = (new Date().getDay() + 6) % 7;
    const grams = (value) => `${Math.round(value)}g`;
    const kcal = (value) => `約${Math.round(value / 10) * 10}kcal`;
    const choice = { style: state.mealStyle || 'store', rice: state.rice || 200, breakfast: state.breakfast || '1', tennis: 0, sasami: false, eggs: false, place: 'plan', drinks: 0 };
    app.innerHTML = `
      <section class="court"><div class="wrap stack">
        <h1>食事メニュー</h1>
        <p>朝はいつものおにぎりから始め、平日は昼を固定して夕の主菜だけを替えます。崩れたら、次の食事から戻します。</p>
      </div></section>
      <div class="wrap">
        <form class="stack" id="meal-settings">
          <div class="row"><label for="goal">目標体重（kg）</label><input id="goal" type="number" inputmode="decimal" min="30" max="200" step="0.1" value="${state.goal || ''}"></div>
          <p class="small" id="protein-range"></p>
          <fieldset><legend>昼・間食・夕の用意</legend>${radios('style', [['store', 'コンビニ'], ['home', '自炊']], choice.style)}</fieldset>
          <fieldset><legend>朝</legend>${radios('breakfast', Meals.BREAKFASTS, choice.breakfast)}</fieldset>
          <fieldset><legend>テニス前のおにぎり</legend>${radios('tennis', [['0', 'なし'], ['1', '1個'], ['2', '2個']], '0')}</fieldset>
          <fieldset class="settings"><legend>足すもの</legend>
            <label class="toggle"><input type="checkbox" name="eggs"> ゆで卵2個</label>
            <label class="toggle"><input type="checkbox" name="sasami"> ささみ揚げ1個</label>
          </fieldset>
          <fieldset><legend>夕の場所</legend>${radios('place', Meals.PLACES, 'plan')}</fieldset>
          <fieldset id="drinks" hidden><legend>お酒（ビール中ジョッキ）</legend>${radios('drinks', [['0', 'なし'], ['1', '1杯'], ['2', '2杯'], ['3', '3杯']], '0')}</fieldset>
          <fieldset><legend>ごはん（1食分）</legend>${radios('rice', Meals.RICE.map((value) => [String(value), `${value}g`]), String(choice.rice))}</fieldset>
          <fieldset><legend>曜日</legend>${radios('day', Meals.weekOf(choice.style).map((item, i) => [String(i), item.day]), String(day))}</fieldset>
        </form>
        <div class="section stack" id="day-menu" aria-live="polite"></div>
        <div class="section stack">
          <h2>1週間の献立</h2>
          <p id="week-note"></p>
          <div class="table meals"><table><thead><tr><th>曜日</th><th>昼</th><th>夕</th></tr></thead>
            <tbody id="week"></tbody></table></div>
        </div>
        <div class="section stack">
          <h2>おにぎりとささみ揚げ</h2>
          <p>テニス前のおにぎりは、動くための炭水化物になります。具は梅や鮭のような脂質の少ないものを選び、1〜2時間前に食べると動くときに楽です。ツナマヨネーズは1個258kcalで、梅より約90kcal多くなります。</p>
          <p>おにぎり1個のたんぱく質は約3gです。朝がおにぎりだけの日は、ゆで卵かヨーグルトを足します。</p>
          <p>ささみ揚げは1個130kcal、たんぱく質約11gです。揚げ物の中では軽いので、ときどき足すぶんには問題ありません。食べるのはテニスの直前より、終わった後が向いています。</p>
          <h2>夜に外で食べる日</h2>
          <p>居酒屋では、最初に刺身、焼き鳥（塩）、冷ややっこ、枝豆を頼みます。揚げ物は食べるなら1皿を分け、締めはラーメンでなくおにぎり1個にします。</p>
          <p>サイゼリヤでは、鶏の主菜に豆か野菜の小皿を付け、ごはんはスモールにします。ドリアやピザ、パスタを食べる日はライスとパンを付けません。</p>
          <p>すし銚子丸では、まぐろ、あじ、鯛、海老を中心に5皿ほどにします。しゃりで炭水化物がとれるので、テニスの後にも向きます。しょうゆは少しだけつけます。</p>
          <p>ビールは中ジョッキ1杯で約160kcalです。杯数は飲む前に決め、1杯ごとに水か炭酸水をはさみます。飲む分を空けるために、朝や昼を抜かないようにします。</p>
          <p>テニスの後に行くなら、先に水分と軽い食事をとります。翌日に試合や強い練習がある日は、お酒を控えます。食べ過ぎても翌日は減らさず、次の食事から戻します。</p>
          <h2>量の調整</h2>
          <p>体重を減らしたいときは、毎週日曜に1週間の推移を見ます。献立を守れているのに横ばいか増えていれば、ごはんを1段減らします。1段で、昼と夕がごはんの自炊なら1日約160kcal、夕だけのコンビニなら約80kcal変わります。</p>
          <p>コンビニの品は塩分が多くなりがちです。付属のたれやドレッシングは半分にし、カップ麺の汁は残します。</p>
          <p>急に減らすと、筋肉、睡眠、集中力に響きます。減らす量は、体重を保てる量から1日300〜500kcalまでにします。疲れが抜けない、練習で力が出ないときは、ごはんを戻します。</p>
        </div>
        <div class="section stack">
          <h2>忙しい日の食事</h2>
          <p>出張や会議が続く日は、コンビニと定食屋で済ませます。守るのは、毎食たんぱく質を先に選ぶことと、菓子と菓子パンを避けることです。</p>
          <dl class="meal-list">${Meals.BASELINE.map(([name, text]) => `<div><dt>${name}</dt><dd>${text}</dd></div>`).join('')}</dl>
          <p class="small muted">商品で量が違うので、1食でたんぱく質25〜35gを目安に、袋の表示を見て選びます。</p>
          <h2>外食で頼むもの</h2>
          <dl class="meal-list">${Meals.ORDERS.map(([name, text]) => `<div><dt>${name}</dt><dd>${text}</dd></div>`).join('')}</dl>
          <p>水分は1日2〜3リットル。お酒は飲む前に杯数を決め、炭酸水と交互に飲みます。</p>
        </div>
        <div class="section stack">
          <h2>お腹の張りが気になるとき</h2>
          <p>「朝7時におにぎりとヨーグルト、9時の練習中にお腹が張った」のように、食べたもの、飲み物、症状が出た時刻をメモしておくと、受診時に伝えやすくなります。</p>
          <p>張りを繰り返す、血便が出る、意図せず体重が減るときは、早めに受診してください。<strong>突然の激しい腹痛や、出血が止まらないときは、すぐに救急車を呼んでください。</strong></p>
          <details><summary>腸のセロトニンと炎症の研究で分かったこと</summary>
            <p>お腹の張りや便秘、疲れだけでは、腸のセロトニンが多いかどうかは分かりません。</p>
            <p><a href="https://pubmed.ncbi.nlm.nih.gov/32967429/" target="_blank" rel="noopener noreferrer">クローン病や潰瘍性大腸炎の研究</a>では、炎症のある腸でセロトニンを回収するたんぱく質（SERT）を作る遺伝子の働きが弱まっていました。回収と産生は別の仕組みです。<a href="https://pubmed.ncbi.nlm.nih.gov/15188158/" target="_blank" rel="noopener noreferrer">別の研究</a>では、潰瘍性大腸炎の人の直腸粘膜に含まれるセロトニンは健康な人より少ないという結果でした。</p>
            <p><a href="https://pubmed.ncbi.nlm.nih.gov/19706294/" target="_blank" rel="noopener noreferrer">腸で作るセロトニンが少ないマウス</a>では大腸炎が軽く済みました。人にも同じ効果があるかはこの実験では分かりません。自己判断で抗菌薬やサプリを使わず、医師に相談してください。</p>
          </details>
          <p class="small">参考（英語）　<a href="https://www.niddk.nih.gov/health-information/digestive-diseases/gas-digestive-tract/diagnosis" target="_blank" rel="noopener noreferrer">食事と症状の記録</a>・<a href="https://www.nhs.uk/symptoms/bloating/" target="_blank" rel="noopener noreferrer">お腹の張りと受診の目安</a>・<a href="https://www.nhs.uk/conditions/inflammatory-bowel-disease/" target="_blank" rel="noopener noreferrer">炎症性腸疾患と救急受診</a></p>
        </div>
        <div class="section stack">
          <p class="notice">腎臓病や糖尿病などの持病がある人、妊娠中の人、18歳未満の人は、この量を使わず医師か管理栄養士に相談してください。乳、卵、大豆、小麦、魚のアレルギーがある人は、食材を替えてください。</p>
          <details><summary>数字の根拠</summary>
            <p>たんぱく質の目安（目標体重1kgあたり1.5〜2.2g）、減らす量、ヨーグルトの朝食は、Karl Button 氏の14週間の食事法のまとめを参考にしました。1人の実践例で、同じ結果になるとは限りません。</p>
            <p>昼、夕、間食の献立はこのアプリで考えました。栄養の値は<a href="https://fooddb.mext.go.jp/" target="_blank" rel="noopener">文部科学省の食品成分データベース</a>から計算しています。自炊の肉と魚は生の重さ、ごはんは炊いた後の重さです。調味料は含みません。</p>
            <p>コンビニの献立のうち、<a href="https://www.sej.co.jp/products/a/item/041249/" target="_blank" rel="noopener">鮭おにぎり</a>、<a href="https://www.sej.co.jp/products/a/item/103901/" target="_blank" rel="noopener">鶏むね肉サラダ</a>、<a href="https://www.sej.co.jp/products/a/item/250044/" target="_blank" rel="noopener">大根サラダ</a>はセブン‐イレブンの商品ページの値です。サラダチキン、焼き魚、納豆などは、データベースにある同じ種類の食品で計算した目安です。居酒屋の量は、焼き鳥4本を120g、中ジョッキ1杯を400gとして計算しています。店の量や味付けで変わります。</p>
            <p>すし銚子丸のカロリーは<a href="https://www.choushimaru.co.jp/pdf/cho_calorie.pdf" target="_blank" rel="noopener">公式の一覧表</a>（2026年12月1日作成）の1皿分です。サイゼリヤは2026年10月のグランドメニューから品を選びましたが、栄養の値は確かめられなかったため載せていません。</p>
            <p>おにぎりは<a href="https://www.sej.co.jp/products/a/item/043836/" target="_blank" rel="noopener">セブン‐イレブンの梅</a>、ささみ揚げは<a href="https://www.sej.co.jp/products/a/item/150684/" target="_blank" rel="noopener">梅しそ味</a>の値です（2027年1月1日に確認）。具や店で変わるので、袋の表示を優先してください。食べる時間の目安は一般的なものです。</p>
          </details>
          <a href="#plan">計画に戻る</a>
        </div>
      </div>`;
    const draw = () => {
      const week = Meals.weekOf(choice.style);
      const item = week[day];
      $('#week-note').textContent = `朝は上で選んだもの、間食は${choice.style === 'store' ? 'バナナ' : '蒸したさつまいも'}です。`;
      $('#week').innerHTML = week.map((row) => `<tr><th scope="row">${row.day}</th><td>${row.lunch.title}</td><td>${row.dinner.title}</td></tr>`).join('');
      const total = Meals.dayTotal(item, choice);
      const range = state.goal && Meals.proteinRange(state.goal);
      const unknown = Meals.DINNERS_OUT[choice.place]?.unknown;
      const short = range && Math.round(range.min - total.protein);
      $('#protein-range').textContent = range ? `たんぱく質の目安は1日${range.min}〜${range.max}gです。` : '入れると、たんぱく質の1日の目安が出ます。';
      $('#day-menu').innerHTML = `<h2>${item.day}曜日の食事</h2>
        ${unknown ? '<p>店の料理を除いた合計です。</p>' : ''}
        <p class="cue">${kcal(total.kcal)}<br>たんぱく質 ${grams(total.protein)}</p>
        <p class="small">炭水化物 ${grams(total.carbs)}、脂質 ${grams(total.fat)}</p>
        ${range ? `<p>${!unknown ? Meals.proteinAdvice(total.protein, state.goal) : short > 0 ? `目安まであと約${short}gです。店で肉か魚を選び、朝にもゆで卵かサラダチキンを足します。` : '店の料理を除いても、目安に届いています。'}</p>` : ''}
        <dl class="meal-list">${Meals.mealsOf(item, choice).map(([name, meal]) => {
          const nutrition = !meal.unknown && Meals.nutritionOf(meal, choice.rice);
          return `<div><dt>${name}</dt><dd><strong>${meal.title}</strong><br>${Meals.partsOf(meal, choice.rice).join('、')}<br><span class="small muted">${meal.unknown || `${kcal(nutrition.kcal)}、たんぱく質 ${grams(nutrition.protein)}`}</span></dd></div>`;
        }).join('')}</dl>`;
    };
    $('#meal-settings').addEventListener('submit', (event) => event.preventDefault());
    $('#meal-settings').addEventListener('change', (event) => {
      const { name, id, value, checked } = event.target;
      if (name === 'day') day = Number(value);
      if (name === 'rice') choice.rice = state.rice = Number(value);
      if (name === 'style') choice.style = state.mealStyle = value;
      if (name === 'breakfast') choice.breakfast = state.breakfast = value;
      if (name === 'place') {
        choice.place = value;
        $('#drinks').hidden = value === 'plan';
      }
      if (name === 'drinks') choice.drinks = Number(value);
      if (name === 'tennis') choice.tennis = Number(value);
      if (name === 'eggs' || name === 'sasami') choice[name] = checked;
      if (id === 'goal') {
        if (!event.target.reportValidity()) return;
        state.goal = Number(value) || null;
      }
      save();
      draw();
    });
    draw();
  }

  const dateText = (time) => new Date(time).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  function chart(sets, stage) {
    const [left, right, top, bottom] = [30, 330, 14, 170];
    const x = (i) => (sets.length === 1 ? (left + right) / 2 : left + 10 + (i * (right - left - 20)) / (sets.length - 1));
    const y = (value) => bottom - ((value - 1) * (bottom - top)) / 9;
    const slot = (right - left) / sets.length;
    const last = sets.at(-1);
    return `<svg viewBox="0 0 360 196" role="img" aria-label="「${stage.title}」の握りの強さ。最新は${last.tension}">
      ${[1, 4, 7, 10].map((n) => `<line class="grid" x1="${left}" x2="${right}" y1="${y(n)}" y2="${y(n)}"/><text x="${left - 8}" y="${y(n) + 4}" text-anchor="end">${n}</text>`).join('')}
      <line class="limit" x1="${left}" x2="${right}" y1="${y(stage.limit)}" y2="${y(stage.limit)}"/>
      <polyline fill="none" stroke="var(--series)" stroke-width="2" stroke-linejoin="round" points="${sets.map((set, i) => `${x(i)},${y(set.tension)}`).join(' ')}"/>
      ${sets.map((set, i) => `<circle cx="${x(i)}" cy="${y(set.tension)}" r="4.5" fill="var(--series)" stroke="#fff" stroke-width="2"/>`).join('')}
      <text x="${x(sets.length - 1) + 10}" y="${y(last.tension) + 4}">${last.tension}</text>
      <text x="${left}" y="192">古い</text><text x="${right}" y="192" text-anchor="end">新しい</text>
      ${sets.map((set, i) => `<rect class="hit" data-index="${i}" x="${x(i) - slot / 2}" y="0" width="${slot}" height="${bottom}"/>`).join('')}
    </svg>`;
  }

  function log() {
    if (state.sets.length === 0 && state.movements.length) {
      app.innerHTML = `<div class="wrap stack">${movementLog()}
        <a href="#plan">計画と測定を見る</a>
        <button class="plain wide" id="open-erase">記録をすべて消す</button></div>`;
      $('#open-erase').onclick = () => document.getElementById('erase').showModal();
      return;
    }
    if (state.sets.length === 0 && !state.results.length) {
      app.innerHTML = `<div class="wrap stack"><h1>記録はまだありません</h1><p>1セット練習すると、握りの強さの変化をここで見られます。</p><a class="primary wide" href="#home">練習を選ぶ</a></div>`;
      return;
    }
    if (state.sets.length === 0) {
      app.innerHTML = '<div class="wrap stack"><h1>練習の記録はまだありません</h1><p>測定の結果は「計画」で見られます。</p><a class="primary wide" href="#plan">計画を開く</a></div>';
      return;
    }
    const used = [...STAGES, ...RETIRED_STAGES].filter((stage) => state.sets.some((set) => set.stage === stage.id));
    app.innerHTML = `
      <div class="wrap stack">
        ${movementLog()}
        <h1>握りの強さの変化</h1>
        <label for="pick">段階</label>
        <select id="pick">${used.map((stage) => `<option value="${stage.id}" ${stage.id === state.sets.at(-1).stage ? 'selected' : ''}>${strokeName(stage.stroke)} ${RETIRED_STAGES.includes(stage) ? '以前の練習：' : `${numberOf(stage)}. `}${stage.title}</option>`).join('')}</select>
        <div class="chart"><div id="plot"></div><output id="detail"></output></div>
        <h2>これまでのセット</h2>
        <div class="table"><table><thead><tr><th>日時</th><th>握り</th><th>力が残った所</th><th>できた割合</th></tr></thead><tbody id="rows"></tbody></table></div>
        <p class="small muted">${canSave ? '記録はこのブラウザの中だけに保存されます。閲覧データを消すと記録も消えます。' : 'この画面では記録を保存できません。閉じると消えます。'}</p>
        <button class="plain wide" id="open-erase">記録をすべて消す</button>
      </div>`;
    const draw = () => {
      const stage = used.find(({ id }) => id === $('#pick').value);
      const own = state.sets.filter((set) => set.stage === stage.id);
      const recent = own.slice(-20);
      const hint = `点線は目安の上限 ${stage.limit}。直近${recent.length}セットの自己採点です。`;
      $('#plot').innerHTML = chart(recent, stage);
      $('#detail').textContent = hint;
      $('#rows').innerHTML = own.toReversed().map((set) => `<tr><td>${dateText(set.at)}</td><td>${set.tension}</td><td>${SPOTS[set.spot].label}</td><td>${SUCCESS[set.success]}</td></tr>`).join('');
      const show = (event) => {
        const set = recent[event.target.dataset.index];
        if (set) $('#detail').textContent = `${dateText(set.at)}　握り ${set.tension}（目安の上限 ${stage.limit}）`;
      };
      $('#plot').onpointerover = show;
      $('#plot').onclick = show;
      $('#plot').onpointerleave = (event) => { if (event.pointerType === 'mouse') $('#detail').textContent = hint; };
    };
    $('#pick').addEventListener('change', draw);
    $('#open-erase').addEventListener('click', () => document.getElementById('erase').showModal());
    draw();
  }

  document.getElementById('erase').addEventListener('close', (event) => {
    if (event.target.returnValue !== 'erase') return;
    event.target.returnValue = '';
    state.sets = [];
    state.results = [];
    state.movements = [];
    delete state.restDay;
    delete state.goal;
    save();
    route();
  });

  function route() {
    stopScreen();
    stopScreen = () => {};
    const [, name, id] = location.hash.match(/^#([a-z]+)-?(.*)$/) || ['', ''];
    if (name === 'learn' && STROKES.some(stroke => stroke.id === id)) state.stroke = id;
    const found = stageById(id) || (['play', 'check'].includes(name) && Coach.byId(id));
    const stage = found && name !== 'stage' ? stageFor(found, state.backhand) : found;
    const screens = { plan, meals, learn, log, result, pain, coach, reflection, body: () => Coach.byId(id) ? bodyPage(Coach.byId(id)) : coach() };
    const stageScreens = { stage: stagePage, play, check };
    document.querySelectorAll('[data-nav]').forEach((link) => {
      const current = link.dataset.nav === (name === 'meals' ? 'plan' : ['plan', 'learn', 'log'].includes(name) ? name : 'home');
      if (current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    if (stageScreens[name] && stage) stageScreens[name](stage);
    else (screens[name] || home)();
    scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }
  app.addEventListener('click', event => {
    if (event.target.closest('#pain, a[href="#pain"]')) {
      state.restDay = today();
      save();
    }
  }, true);
  let displayedDay = today();
  function refreshDay() {
    if (document.hidden) return;
    if (displayedDay === today()) {
      if (!failed) refreshResearch();
      return;
    }
    displayedDay = today();
    refreshResearch();
    if (['', '#home', '#plan', '#coach', '#meals'].includes(location.hash) || location.hash.startsWith('#body-')) route();
  }
  document.addEventListener('visibilitychange', refreshDay);
  setInterval(refreshDay, 60000);
  addEventListener('hashchange', route);
  route();
  refreshResearch();
  addEventListener('online', refreshResearch);
})();
