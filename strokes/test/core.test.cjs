const test = require('node:test');
const assert = require('node:assert/strict');
const { returnPose, returnFeet, RETURN_WALL, PHASES, TESTS, monthsSince, phaseAt, targetOf, weakestStroke, menuFor, BACKHANDS, stageFor, backhandPose, backhandFeet, servePose, RETIRED_STAGES, STANCES, forehandFeet, volleyFeet, BASIS, SOURCES, STROKES, STAGES, stagesOf, volleyPose, volleyDemoPose, sideAt, advise, feedback, progress, duration, positionAt, poseAt, stageById } = require('../core.js');

const set = (stage, tension, success, day = 1, spot = 'none') => ({
  stage, tension, success, spot, at: new Date(2026, 0, day, 10).getTime(),
});

test('初めて使う人には最初の段階を勧める', () => {
  assert.deepEqual(advise([], 'forehand'), { move: 'stay', stage: 'notice' });
});

test('力を抜いてできたセットが2回続くと次の段階を勧める', () => {
  assert.equal(advise([set('turn', 3, 2)], 'forehand').move, 'stay');
  assert.deepEqual(advise([set('turn', 3, 2), set('turn', 4, 2)], 'forehand'), { move: 'next', stage: 'wall' });
});

test('できていても力みが目安を超えていれば同じ段階を続ける', () => {
  assert.equal(advise([set('turn', 3, 2), set('turn', 5, 2)], 'forehand').move, 'stay');
});

test('ラケットを落としそうなほど緩い握りでは次へ進まず、危険を知らせる', () => {
  assert.equal(advise([set('turn', 1, 2), set('turn', 1, 2)], 'forehand').move, 'stay');
  assert.match(feedback(set('turn', 1, 2)), /緩すぎ/);
});

test('難しいセットが2回続くと1つ前の段階を勧める', () => {
  assert.deepEqual(advise([set('wall', 8, 1), set('wall', 5, 0)], 'forehand'), { move: 'back', stage: 'turn' });
});

test('最初の段階で難しくても、同じ段階を続ける', () => {
  assert.deepEqual(advise([set('notice', 9, 0), set('notice', 9, 0)], 'forehand'), { move: 'stay', stage: 'notice' });
});

test('前の段階に戻った人は、昔の成績だけでは次へ進まない', () => {
  const sets = [set('turn', 3, 2), set('turn', 3, 2), set('wall', 8, 0), set('turn', 3, 2)];
  assert.equal(advise(sets, 'forehand').move, 'stay');
});

test('最後の段階を通ると、その種目の全段階の完了を知らせる', () => {
  assert.equal(advise([set('wall', 4, 2), set('wall', 5, 2)], 'forehand').move, 'finish');
});

test('別の日にもできて初めて定着と表示する', () => {
  const firstDay = [set('turn', 3, 2, 1), set('turn', 3, 2, 1)];
  assert.equal(progress([], 'turn'), 'new');
  assert.equal(progress([set('turn', 6, 1)], 'turn'), 'trying');
  assert.equal(progress(firstDay, 'turn'), 'passed');
  assert.equal(progress([...firstDay, set('turn', 3, 2, 2)], 'turn'), 'kept');
});

test('音の案内は決めた回数だけ動作を順に進めて終わる', () => {
  for (const stage of STAGES.filter((s) => s.phases)) {
    const seen = [];
    for (let t = 0; t < duration(stage); t += 0.05) {
      const now = positionAt(stage, t);
      const key = `${now.rep}-${now.index}`;
      if (seen.at(-1) !== key) seen.push(key);
    }
    assert.equal(seen.length, stage.reps * stage.phases.length, stage.title);
    assert.equal(positionAt(stage, duration(stage)).done, true);
  }
});

test('ゆっくりを選ぶと1セットの時間が延びる', () => {
  const stage = stageById('turn');
  assert.equal(duration(stage, 1.3), duration(stage) * 1.3);
  assert.equal(positionAt(stage, duration(stage), 1.3).done, false);
});

test('球を打つ段階は残り時間を示して終わる', () => {
  const stage = stageById('wall');
  assert.equal(positionAt(stage, 0).remaining, 90);
  assert.equal(positionAt(stage, 89.5).remaining, 1);
  assert.equal(positionAt(stage, 90).done, true);
});

const { variants, demo, measure, face, shaft } = require('../../tools/motion.cjs');

test('全7種目でスプリット着地後に左右交互の2歩で移動し、振り抜いてから構えに戻る', () => {
  for (const { stroke, style } of variants) {
    const frames = demo(stroke, style, 'two', 'square', true);
    const at = u => frames[Math.round(100 * u) + 50];
    const label = stroke + '/' + style;
    assert.equal(frames.length, 251);
    assert.ok(measure(frames).ok, label);
    assert.ok(at(-.4).shoes.every(s => s.ankle.y > 12), label);
    assert.ok(at(-.3).shoes.every(s => s.sole < .01 && s.pitch < -.1), label);
    assert.ok(at(-.3).hip.y < at(-.5).hip.y);
    const end = require('../core.js').approach(0, stroke, style).end;
    const first = stroke === 'backhand' || (stroke === 'return' && style === 'back')
      || (stroke === 'volley' && ['back','back-tense'].includes(style)) ? 0 : 1;
    for (const [t, foot] of [[.25, first], [.75, 1 - first]]) {
      const p = at(-.27 + (end + .27) * t);
      assert.ok(p.shoes[foot].ankle.y > 17, label);
      assert.ok(p.shoes[1 - foot].ankle.y < 8.01, label);
    }
    assert.ok(at(end).hip.distanceTo(at(-.5).hip) > 18, label);
    assert.ok(at(2).shoes.every(s => Math.abs(s.ankle.y - 8) < .001));
    assert.ok(at(2).rotation.angleTo(at(-.5).rotation) < .00001, label);
    if (stroke === 'serve') assert.ok(at(-.05).shoes.every((s,i) => s.ankle.distanceTo(at(0).shoes[i].ankle) < .001));
  }
});

test('全身の見本で反対腕を曲げ伸ばしし、打点に目線を残してから構えに戻る', () => {
  for (const { stroke, style, hand } of [...variants,
    { stroke:'backhand', style:'loose', hand:'one' }, { stroke:'return', style:'back', hand:'one' }]) {
    const frames = demo(stroke, style, hand, 'square', true);
    const label = stroke + '/' + style + '/' + (hand || 'two');
    const hit = Math.round(frames[0].action.hit * 100) + 50;
    const p = frames[hit];
    assert.ok(measure(frames).ok, label);
    assert.ok(p.ball.distanceTo(p.racket) < 1e-6, label);
    assert.equal(p.action.squeeze, 1);
    assert.equal(frames.at(-1).action.squeeze, 0);
    assert.ok(Math.hypot(p.look.eyesX,p.look.eyesY) > .01, label);
    assert.deepEqual(p.look, frames[hit + 3].look, label);
    assert.equal(frames.at(-1).look.yaw, 0);
    for (const frame of frames) {
      assert.ok(Math.abs(frame.freeElbow.distanceTo(frame.other) - 28) < 1e-5, label);
      assert.ok(Math.abs(frame.freeElbow.distanceTo(frame.free) - 28) < 1e-5, label);
      assert.ok(frame.shoes.every(s => s.sole >= 0 && Number.isFinite(s.yaw)), label);
    }
  }
});

test('フォアは支えた手を開き、腰が胸に先行し、打点では後ろ足のかかとを上げる', () => {
  const frames = demo('forehand','loose','two','square',true);
  const [ready, set, hit] = [50,90,110].map(i => frames[i]);
  assert.ok(Math.abs(ready.wrist.distanceTo(ready.free) - 21) < 1e-6);
  assert.ok(set.action.curl < ready.action.curl && frames[150].action.curl > set.action.curl);
  assert.ok(set.free.x - set.other.x > 45 && hit.free.x - hit.other.x < 10);
  assert.ok(hit.shoes[1].pitch < -.25 && hit.shoes[1].yaw !== set.shoes[1].yaw);
  const peak = read => frames.map(read).indexOf(Math.max(...frames.map(read)));
  assert.ok(peak(p => p.action.hips) < peak(p => p.turn));
  const frozen = frames.map(p => ({...p, free:p.other.clone().addScalar(5)}));
  assert.equal(measure(frozen).ok, false);
});

test('フォアは打点の後に面が逆戻りせず、スタンスに応じて右足が前へ出る', () => {
  for (const stance of Object.keys(STANCES)) {
    const frames = demo('forehand', 'loose', 'two', stance);
    const angle = p => Math.atan2(shaft(p).x, -shaft(p).z);
    for (let i = 61; i <= 100; i++) assert.ok(angle(frames[i]) < angle(frames[i-1]));
    const advance = frames[60].shoes[1].ankle.z - frames[100].shoes[1].ankle.z;
    if (stance === 'square') assert.ok(advance > 50);
    if (stance === 'semi') assert.ok(advance > 20 && advance < 50);
    if (stance === 'open') assert.ok(advance < 8);
  }
  const finish = demo('serve')[100];
  assert.ok(finish.shoes[0].ankle.y < 8.01 && finish.shoes[1].ankle.y > 25);
});

test('3D見本の全種目で柄と面が一緒に動き、途中で反転しない', () => {
  for (const { stroke, style } of variants) {
    const frames = demo(stroke, style);
    assert.equal(frames.length, 101);
    const { peak, ok } = measure(frames);
    assert.ok(ok, `${stroke} ${style} ${peak.frame}`);
  }
});

test('ボレーは握りを替えず両側で受け、振り回す例では踏み込まずに大きく面を動かす', () => {
  const {gripFor, joints} = require('../core.js');
  for (const [model, swing, sign, foot] of [['loose','tense',1,'left'], ['back','back-tense',-1,'right']]) {
    for (const style of [model, swing]) {
      const label = 'volley/' + style;
      const grip = gripFor({stroke:'volley',backhand:'two'},style);
      assert.equal(grip.grip,'continental');
      assert.equal(grip.two,false);
      const frames = demo('volley',style);
      const time = style === model ? .9 : .6;
      const hit = frames[time*100];
      assert.equal(hit.action.hit,time);
      assert.ok((hit.racket.x-hit.chest.x)*sign > 40 && hit.racket.z < hit.chest.z,label);
      assert.ok(face(hit).z*sign < -.95 && face(hit).y*sign > 0,label);
      assert.ok((joints(volleyDemoPose(time,style)).head[0]-150)*sign > 40,label);
      const angle = frames[50].rotation.angleTo(frames[90].rotation);
      if (style === model) {
        assert.ok(angle < .4,label);
        assert.equal(hit.weight,foot);
        assert.ok(frames[70].shoes[sign > 0 ? 0 : 1].sole > 5,label);
      } else {
        assert.ok(angle > 1.5,label);
        assert.notEqual(hit.weight,foot);
      }
    }
  }
});

test('フォアの打点で面がネットを向き、打点の後も柄の周りに急にねじれない', () => {
  const frames = demo('forehand');
  assert.ok(face(frames[60]).z < -0.98);
  assert.ok(measure(frames, 63, 73).totalTwist < 30);
});

test('区間計測は向きの戻るねじれも累計に含め、範囲外の指定を拒む', () => {
  const [a] = demo('forehand');
  const b = { ...a, rotation: a.rotation.clone().setFromAxisAngle(shaft(a), Math.PI / 4).multiply(a.rotation) };
  const result = measure([a, b, a]);
  assert.equal(result.ok, false);
  assert.ok(Math.abs(result.peak.angle - 45) < 1e-6);
  assert.ok(Math.abs(result.twist) < 1e-6);
  assert.ok(Math.abs(result.totalTwist - 90) < 1e-6);
  assert.throws(() => measure([a, b], 0, 2), /コマ/);
  assert.throws(() => demo('serve', 'back'), /組み合わせ/);
});

test('バックは両肩から届く位置で支え、片手打ちだけ途中で手を離す', () => {
  for (const [stroke, style] of [['backhand', 'loose'], ['backhand', 'tense'], ['return', 'back']]) {
    for (const hands of ['one', 'two']) {
      demo(stroke, style, hands).forEach((p, i) => {
        assert.ok(p.free.distanceTo(p.other) <= 56.001 && p.wrist.distanceTo(p.shoulder) <= 56.001);
        const grip = p.wrist.clone().addScaledVector(shaft(p), hands === 'two' ? 9 : 23);
        if (hands === 'two' || i <= 40) assert.ok(p.free.distanceTo(grip) < 1e-6);
        else if (i === 60) assert.ok(p.free.distanceTo(grip) > 10);
      });
    }
  }
});

test('頭上の打球ではひじが先に上がり、打点を過ぎたら体の反対側へ振り抜く', () => {
  for (const stroke of ['serve', 'smash']) {
    const frames = demo(stroke);
    const drop = frames[64], hit = frames[76], end = frames[100];
    assert.ok(drop.elbow.y > drop.wrist.y && drop.wrist.y > drop.racket.y);
    assert.ok(hit.ball.distanceTo(hit.racket) < 1e-6);
    assert.ok(end.racket.x < end.chest.x && end.racket.z < end.wrist.z);
    const style = stroke === 'serve' ? 'loose' : 'smash';
    assert.ok(servePose(1, style).racket - servePose(0.64, style).racket < 320);
  }
  for (const p of demo('serve').slice(0, 37)) assert.ok(p.ball.distanceTo(p.free) < 1e-6);
  const lob = demo('lob')[60];
  assert.ok(lob.ball.distanceTo(lob.racket) < 1e-6 && face(lob).y > 0);
});

test('脱力した振りの見本では、体、腕、ラケットの順に前へ出る', () => {
  const start = poseAt(0.4);
  const early = poseAt(0.5);
  const moved = (joint, end) => (start[joint] - early[joint]) / (start[joint] - end[joint]);
  const end = poseAt(0.9);
  assert.ok(moved('trunk', end) > moved('arm', end));
  assert.ok(moved('arm', end) > moved('racket', end));
});

test('打点でラケットは真横を向き、面がネットを向く', () => {
  assert.ok(Math.abs(poseAt(0.6).racket - 90) < 10, String(poseAt(0.6).racket));
});

test('見本は振り終わりから構えまで飛ばずにつながる', () => {
  for (const style of ['loose', 'tense']) {
    for (const joint of ['trunk', 'arm', 'racket']) {
      assert.ok(Math.abs(poseAt(1, style)[joint] - poseAt(1.0001, style)[joint]) < 0.1);
      assert.ok(Math.abs(poseAt(2, style)[joint] - poseAt(0, style)[joint]) < 0.1);
    }
  }
});

test('種目ごとに最初の段階から始められる', () => {
  assert.deepEqual(STROKES.map(({ id }) => advise([], id).stage), ['notice', 'back-ready', 'volley-set', 'serve-toss', 'return-short', 'lob-lift', 'smash-point']);
});

test('フォアハンドの合間にボレーを練習しても、それぞれの続きから進める', () => {
  const sets = [set('turn', 3, 2), set('volley-set', 3, 2), set('turn', 3, 2), set('volley-set', 9, 0)];
  assert.deepEqual(advise(sets, 'forehand'), { move: 'next', stage: 'wall' });
  assert.deepEqual(advise(sets, 'volley'), { move: 'stay', stage: 'volley-set' });
  assert.equal(progress(sets, 'turn'), 'passed');
  assert.equal(progress(sets, 'volley-set'), 'trying');
});

test('ボレーの最初と最後の段階から、ほかの種目へ移ることはない', () => {
  assert.equal(advise([set('volley-set', 9, 0), set('volley-set', 9, 0)], 'volley').move, 'stay');
  assert.equal(advise([set('volley-wall', 4, 2), set('volley-wall', 4, 2)], 'volley').move, 'finish');
});

test('ボレーの素振りは、前半がフォア側、後半がバック側になる', () => {
  const stage = stageById('volley-set');
  assert.deepEqual([1, 5, 6, 10].map((rep) => sideAt(stage, rep)), ['fore', 'fore', 'back', 'back']);
});

test('ボレーの見本では、どの動作も前の動作の終わりから始まる', () => {
  for (const stage of stagesOf('volley').filter((s) => s.phases)) {
    stage.phases.forEach((phase, i) => {
      assert.equal(phase.from, stage.phases.at(i - 1).to, `${stage.title} ${phase.label}`);
    });
  }
});

test('ボレーの当たる瞬間、フォア側もバック側も面がネットを向く', () => {
  for (const side of ['fore', 'back']) {
    assert.ok(Math.abs(Math.abs(volleyPose('set', 'hit', 1, side).racket) - 90) <= 10);
  }
});

test('前で受けるボレーの見本は、振り回すボレーよりラケットの動きが小さい', () => {
  const travel = (style) => Math.abs(volleyDemoPose(1, style).racket - volleyDemoPose(0.5, style).racket);
  assert.ok(travel('loose') < travel('tense') / 5);
});

test('どの練習でも根拠の強さが分かり、資料があると言うなら出典をたどれる', () => {
  for (const stage of STAGES.flatMap((s) => Object.keys(BACKHANDS).map((hands) => stageFor(s, hands)))) {
    assert.ok(BASIS[stage.basis.level], stage.title);
    if (stage.basis.level !== 'trial') assert.ok(stage.basis.sources.length > 0, stage.title);
    for (const id of stage.basis.sources) assert.match(SOURCES[id].url, /^https:/, `${stage.title} ${id}`);
  }
});

const forward = ([, y]) => -y;

test('スクエアでは引いて後ろの足に乗り、打つ前に反対の足を前へ踏み出す', () => {
  const back = forehandFeet(0.4, 'square');
  const hit = forehandFeet(0.6, 'square');
  assert.equal(back.weight, 'right');
  assert.equal(hit.weight, 'left');
  assert.ok(forward(hit.left) > forward(back.left) + 30);
  assert.deepEqual(forehandFeet(0.53, 'square').left, hit.left);
});

test('セミオープンとオープンでは、打つまで足を踏み出さない', () => {
  for (const stance of ['semi', 'open']) {
    assert.deepEqual(forehandFeet(0.4, stance).left, forehandFeet(0.6, stance).left);
  }
});

test('ボレーでは球の側の足に乗ってから、反対の足を踏み出す', () => {
  for (const [side, near, far] of [['fore', 'right', 'left'], ['back', 'left', 'right']]) {
    const set = volleyFeet('ready', 'set', 1, side);
    const hit = volleyFeet('set', 'hit', 1, side);
    assert.equal(set.weight, near);
    assert.equal(hit.weight, far);
    assert.ok(forward(hit[far]) > forward(set[far]) + 30);
    assert.deepEqual(hit[near], set[near]);
  }
});

test('どの足の置き方でも、足は飛ばずに動いて構えへ戻る', () => {
  for (const stance of Object.keys(STANCES)) {
    for (const key of ['left', 'right']) {
      for (let u = 0.01; u <= 2; u += 0.01) {
        const [a, b] = [forehandFeet(u - 0.01, stance)[key], forehandFeet(u, stance)[key]];
        assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 9, `${stance} ${u}`);
      }
      assert.deepEqual(forehandFeet(2, stance)[key], forehandFeet(0, stance)[key]);
    }
  }
});

test('やめた練習の記録が残っていても、今ある練習の続きから進める', () => {
  for (const { id, stroke } of RETIRED_STAGES) {
    const [first, second] = stagesOf(stroke);
    assert.deepEqual(advise([set(id, 3, 2)], stroke), { move: 'stay', stage: first.id });
    assert.deepEqual(advise([set(second.id, 3, 2), set(id, 9, 0)], stroke), { move: 'stay', stage: second.id });
    assert.equal(progress([set(id, 3, 2)], second.id), 'new');
  }
});

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('サーブの見本では、頭より前の高い所で球とラケットの面が出会う', () => {
  for (const style of ['loose', 'tense']) {
    const { ball, head, shoulder } = servePose(0.76, style);
    assert.ok(distance(ball, head) < 0.01, style);
    assert.ok(ball[0] > shoulder[0] + 10 && ball[1] < shoulder[1] - 80, style);
  }
});

test('投げるように振る見本だけ、打つ前にラケットの先が手より下へ落ちる', () => {
  const drops = (style) => { const { tip, hand } = servePose(0.64, style); return tip[1] > hand[1]; };
  assert.equal(drops('loose'), true);
  assert.equal(drops('tense'), false);
});

test('球を上げる練習では、球が手を離れて上がり、伸ばした手へ戻る', () => {
  const top = servePose(0.5, 'toss');
  assert.ok(top.ball[1] < top.tossHand[1] - 40);
  const caught = servePose(1, 'toss');
  assert.ok(distance(caught.ball, caught.tossHand) < 0.01);
  assert.ok(caught.tossHand[1] < caught.shoulder[1] - 50);
});

test('サーブの見本は、どの動きも飛ばずにつながって構えへ戻る', () => {
  for (const style of ['loose', 'tense', 'toss']) {
    for (let u = 0.005; u <= 2; u += 0.005) {
      const [a, b] = [servePose(u - 0.005, style), servePose(u, style)];
      for (const part of ['hand', 'tip', 'tossHand']) assert.ok(distance(a[part], b[part]) < 16, `${style} ${part} ${u}`);
    }
    for (const part of ['hand', 'tip', 'tossHand']) assert.ok(distance(servePose(2, style)[part], servePose(0, style)[part]) < 0.1, `${style} ${part}`);
  }
});

test('サーブでは球を上げるとき後ろの足に、打つとき前の足に乗る', () => {
  assert.equal(servePose(0.45).weight, 'back');
  assert.equal(servePose(0.76).weight, 'front');
});

test('両手打ちでも片手打ちでも、練習に必要な説明がそろう', () => {
  for (const stage of STAGES) {
    for (const hands of Object.keys(BACKHANDS)) {
      const shown = stageFor(stage, hands);
      for (const key of ['title', 'place', 'needs', 'goal', 'steps', 'cue', 'question', 'when', 'basis', 'limit']) assert.ok(shown[key], `${stage.title} ${hands} ${key}`);
    }
  }
  assert.notDeepEqual(stageFor(stageById('back-swing'), 'two').steps, stageFor(stageById('back-swing'), 'one').steps);
});

test('バックハンドの打点では、面がネットを向き、片手打ちのほうが前で当たる', () => {
  const [two, one] = ['two', 'one'].map((hands) => backhandPose(0.6, 'loose', hands));
  for (const pose of [two, one]) assert.equal(Math.abs(pose.racket), 90);
  assert.ok(forward(one.head) > forward(two.head) + 10);
});

test('打つ瞬間、両手打ちは体が正面へ回り、片手打ちは横を向いたまま', () => {
  assert.ok(Math.abs(backhandPose(0.6, 'loose', 'two').trunk) < 30);
  assert.ok(Math.abs(backhandPose(0.6, 'loose', 'one').trunk) > 60);
});

test('両手打ちでは手が最後まで離れず、片手打ちでは打つ前に離れる', () => {
  const gap = (hands, u) => { const { support, hand } = backhandPose(u, 'loose', hands); return distance(support, hand); };
  for (let u = 0; u <= 2; u += 0.05) assert.ok(gap('two', u) < 12, String(u));
  assert.ok(gap('one', 0.4) < 30);
  assert.ok(gap('one', 0.6) > 80);
});

test('バックハンドの見本は、腕が伸びすぎず、飛ばずに構えへ戻る', () => {
  for (const hands of Object.keys(BACKHANDS)) {
    for (const style of ['loose', 'tense', 'carry']) {
      for (let u = 0.005; u <= 2; u += 0.005) {
        const [a, b] = [backhandPose(u - 0.005, style, hands), backhandPose(u, style, hands)];
        for (const part of ['hand', 'tip', 'support']) assert.ok(distance(a[part], b[part]) < 9, `${hands} ${style} ${part} ${u}`);
        assert.ok(distance(b.other, b.support) < 80, `${hands} ${style} ${u} ${distance(b.other, b.support)}`);
      }
      assert.ok(distance(backhandPose(2, style, hands).tip, backhandPose(0, style, hands).tip) < 0.1);
    }
  }
});

test('運ぶ練習では、打点で止まる', () => {
  for (const hands of Object.keys(BACKHANDS)) assert.deepEqual(backhandPose(1, 'carry', hands).tip, backhandPose(0.6, 'carry', hands).tip);
});

test('バックハンドでは後ろの足に乗ってから、利き手側の足を踏み出す', () => {
  const [back, hit] = [backhandFeet(0.4), backhandFeet(0.6)];
  assert.equal(back.weight, 'left');
  assert.equal(hit.weight, 'right');
  assert.ok(forward(hit.right) > forward(back.right) + 30);
});

test('スマッシュの見本では、横を向いて下がってから、前の高い所で打つ', () => {
  const [ready, back, hit] = [0, 0.5, 0.76].map((u) => servePose(u, 'smash'));
  assert.ok(back.shift < ready.shift - 30);
  assert.ok(back.tossHand[1] < back.shoulder[1] - 50);
  assert.ok(distance(hit.ball, hit.head) < 0.01);
  assert.ok(hit.ball[0] > hit.shoulder[0] + 10 && hit.weight === 'front');
});

test('スマッシュとロブの見本は、どの動きも飛ばずにつながって構えへ戻る', () => {
  for (const style of ['smash', 'smash-late', 'point', 'lob', 'lob-back', 'lob-flat']) {
    for (let u = 0.005; u <= 2; u += 0.005) {
      const [a, b] = [servePose(u - 0.005, style), servePose(u, style)];
      for (const part of ['hand', 'tip', 'tossHand']) assert.ok(distance(a[part], b[part]) < 16, `${style} ${part} ${u}`);
    }
    for (const part of ['hand', 'tip', 'tossHand']) assert.ok(distance(servePose(2, style)[part], servePose(0, style)[part]) < 0.1, `${style} ${part}`);
  }
});

const at = (text) => new Date(`${text}T12:00:00`).getTime();
const start = '2026-12-31';

test('計画は3か月ごとに次の時期へ進み、2年を過ぎても最後の時期に留まる', () => {
  assert.deepEqual(['2026-12-31', '2027-03-30', '2027-03-31', '2027-12-31', '2028-12-31', '2030-01-01'].map((day) => phaseAt(start, at(day))), [0, 0, 1, 4, 7, 7]);
  assert.equal(monthsSince(start, at('2026-12-01')), 0);
});

test('測定の目標は6か月ごとに上がり、下がることはない', () => {
  for (const test of TESTS) {
    assert.deepEqual(['2027-01-01', '2027-07-01', '2028-01-01', '2028-07-01', '2030-01-01'].map((day) => targetOf(test, start, at(day))), [...test.targets, test.targets[3]]);
    assert.ok(test.targets.every((value, i) => i === 0 || value > test.targets[i - 1]) && test.targets[3] <= test.max);
  }
});

test('測った中で目標からいちばん遠い種目を選び、未測定や達成済みは選ばない', () => {
  const now = at('2027-01-05');
  assert.equal(weakestStroke([], start, now), undefined);
  const results = [{ id: 'overhead', value: 0 }, { id: 'overhead', value: 3 }, { id: 'net', value: 9 }, { id: 'second', value: 2 }];
  assert.equal(weakestStroke(results, start, now), 'serve');
  assert.equal(weakestStroke([{ id: 'net', value: 10 }], start, now), undefined);
});

test('家のメニューは2種目を交互に2回ずつ、壁では壁打ちの練習を出す', () => {
  const now = at('2027-01-05');
  const names = (place, results = []) => menuFor(place, { start, sets: [], results }, now).map(({ stage }) => stage.id);
  assert.deepEqual(names('home'), ['notice', 'back-ready', 'notice', 'back-ready']);
  assert.deepEqual(names('wall'), ['wall', 'back-wall']);
  assert.deepEqual(names('home', [{ id: 'overhead', value: 1 }]), ['notice', 'smash-point', 'notice', 'smash-point']);
  assert.deepEqual(names('home', [{ id: 'rally', value: 1 }]), ['notice', 'back-ready', 'notice', 'back-ready']);
});

test('家のメニューに、壁打ちの段階は出さない', () => {
  const now = at('2027-01-05');
  const sets = [set('turn', 3, 2), set('turn', 3, 2)];
  assert.equal(advise(sets, 'forehand').stage, 'wall');
  assert.equal(menuFor('home', { start, sets, results: [] }, now)[0].stage.id, 'turn');
});

test('今日練習した回数だけ、メニューが済みになる', () => {
  const now = at('2027-01-05');
  const done = (sets) => menuFor('home', { start, sets, results: [] }, now).map((item) => item.done);
  assert.deepEqual(done([{ ...set('notice', 5, 1), at: now }]), [true, false, false, false]);
  assert.deepEqual(done([{ ...set('notice', 5, 1), at: at('2027-01-04') }]), [false, false, false, false]);
});

test('どの時期も、違う2種目と、壁とコートの課題がある', () => {
  const ids = STROKES.map(({ id }) => id);
  for (const phase of PHASES) {
    assert.ok(phase.focus.length === 2 && phase.focus[0] !== phase.focus[1] && phase.focus.every((id) => ids.includes(id)), phase.title);
    assert.ok(phase.wall && phase.court);
  }
  assert.deepEqual([...new Set(PHASES.flatMap(({ focus }) => focus))].sort(), [...ids].sort());
});

test('壁打ちの日に、肩を多く使うサーブとスマッシュを並べない', () => {
  const low = TESTS.map(({ id }) => ({ id, value: 0 }));
  for (let month = 0; month < 24; month += 3) {
    const now = new Date(2027, month, 5).getTime();
    for (const results of [[], ...low.map((result) => [result])]) {
      const strokes = menuFor('wall', { start: '2027-01-01', sets: [], results }, now).map(({ stage }) => stage.stroke);
      assert.ok(!(strokes.includes('serve') && strokes.includes('smash')), `${month} ${strokes}`);
      assert.notEqual(strokes[0], strokes[1]);
    }
  }
});

const tipY = (pose) => {
  if (pose.tip) return pose.tip[1];
  const down = (angle, length) => -Math.cos((angle * Math.PI) / 180) * length;
  return 185 + down(90 + pose.trunk, 34) + down(pose.arm, 52) + down(pose.racket, 74);
};

test('リターンの引きは背中側の壁に届かず、普段の大きな引きは届く', () => {
  for (let u = 0; u <= 2; u += 0.02) {
    assert.ok(tipY(returnPose(u, 'short', 'fore')) < RETURN_WALL - 10, `fore ${u}`);
    for (const hands of Object.keys(BACKHANDS)) {
      const pose = returnPose(u, 'short', 'back', hands);
      assert.ok(tipY(pose) < RETURN_WALL - 10, `${hands} ${u}`);
      if (pose.support) assert.ok(pose.support[1] < RETURN_WALL - 10, `反対の手 ${hands} ${u}`);
    }
  }
  assert.ok(tipY(poseAt(0.4)) > RETURN_WALL);
});

test('リターンの打点では、どちら側も面がネットを向き、前の足に乗る', () => {
  for (const side of ['fore', 'back']) {
    assert.equal(Math.abs(returnPose(0.6, 'short', side).racket), 90);
    assert.equal(returnFeet(0.6, side).weight, side === 'fore' ? 'left' : 'right');
  }
});

test('リターンの見本は、飛ばずに動いて構えへ戻り、運ぶ練習では打点で止まる', () => {
  for (const side of ['fore', 'back']) {
    for (const hands of Object.keys(BACKHANDS)) {
      for (const style of ['short', 'short-carry']) {
        for (let u = 0.005; u <= 2; u += 0.005) {
          const [a, b] = [returnPose(u - 0.005, style, side, hands), returnPose(u, style, side, hands)];
          for (const part of ['trunk', 'arm', 'racket']) assert.ok(Math.abs(a[part] - b[part]) < 4, `${side} ${hands} ${style} ${part} ${u}`);
          if (b.support) assert.ok(distance(b.other, b.support) < 82, `${hands} ${style} ${u}`);
        }
        assert.ok(Math.abs(returnPose(2, style, side, hands).racket - returnPose(0, style, side, hands).racket) < 0.1);
      }
      assert.equal(returnPose(1, 'short-carry', side, hands).arm, returnPose(0.6, 'short-carry', side, hands).arm);
    }
  }
});

test('ロブの入球は助走中も動き、床で一度だけ弾んで横前の打点まで進む', () => {
  for (const [style, motion] of [['loose','lob'], ['back','lob-back'], ['tense','lob-flat']]) {
    const frames = demo('lob', style, 'two', 'square', true);
    const hit = frames[110];
    assert.ok(hit.racket.x > hit.hip.x + 55 && hit.racket.z < hit.hip.z - 30);
    assert.ok(hit.racket.distanceTo(hit.ball) < 1e-6);
    assert.equal(frames[90].ball.y, 4.6);
    assert.ok(Math.abs(servePose(.4,motion).ball[1] + 7 - 323) < .1);
    assert.ok(servePose(-.5,motion).ball[0] > servePose(0,motion).ball[0]);
    for (const [i,p] of frames.entries()) {
      if (i <= 150) assert.ok(p.ball);
      if (!p.ball) continue;
      assert.ok(p.ball.y >= 4.6 && p.wrist.distanceTo(p.shoulder) <= 56, style);
      if (!i) continue;
      const prev = frames[i-1].ball;
      assert.ok(i <= 110 ? p.ball.z > prev.z : p.ball.z < prev.z, style);
      if (i <= 110) assert.equal(p.ball.x, hit.ball.x);
      if (i > 38 && i <= 110) assert.ok(i <= 90 ? p.ball.y < prev.y : p.ball.y > prev.y);
    }
  }
});

test('守りのロブはひざを伸ばし、開いた面を前上方に運び、後退時は踏み替えて戻る', () => {
  const flat = demo('lob','tense');
  for (const style of ['loose','back']) {
    const frames = demo('lob',style,'two','square',true);
    const [low, hit, end] = [90,110,150].map(i => frames[i]);
    assert.ok(low.wrist.y < low.hip.y && low.hip.y < hit.hip.y);
    assert.ok(low.racket.y < hit.racket.y - 20 && low.racket.z < low.hip.z + 10);
    for (let i = 105; i <= 115; i++) {
      const p = frames[i], prev = frames[i-1];
      assert.ok(p.racket.z < prev.racket.z && p.racket.y > prev.racket.y);
      assert.ok(face(p).y > .35 && face(p).z < -.75);
    }
    assert.ok(end.wrist.y > end.chest.y + 35 && end.ball.y > flat[100].ball.y + 150);
    assert.equal(hit.weight, style === 'back' ? 'right' : 'left');
    assert.equal(require('../core.js').gripFor({stroke:'lob'},style).grip,'continental');
    if (style === 'back') {
      for (const [i,foot] of [[175,0],[225,1]]) {
        assert.equal(frames[i].weight, foot ? 'left' : 'right');
        assert.ok(frames[i].shoes[foot].sole > 8);
        assert.ok(frames[i].shoes[1-foot].sole < .01);
      }
    }
    for (let i=151; i<frames.length; i++) {
      frames[i].shoes.forEach((s,j) => {
        if (s.sole < .01) assert.ok(Math.abs(s.ankle.z - frames[i-1].shoes[j].ankle.z) < .1);
      });
    }
  }
});

test('ロブの見本では、球より低い所から面を上に向けて当て、頭より高く終える', () => {
  for (const style of ['lob', 'lob-back']) {
    const [low, hit, end] = [0.5, 0.6, 1].map((u) => servePose(u, style));
    assert.ok(low.head[1] > hit.head[1] + 10, style);
    assert.ok(hit.racket > 90 && hit.racket < 160, style);
    assert.ok(distance(hit.ball, hit.head) < 0.01 && hit.head[0] > hit.shoulder[0] + 20, style);
    assert.ok(end.hand[1] < end.shoulder[1] - 50, style);
    assert.ok(end.ball[1] < hit.ball[1] - 200, style);
  }
  assert.ok(servePose(1, 'lob-flat').ball[1] > servePose(1, 'lob').ball[1] + 150);
});

test('ロブのラケットは地面に触れず、下がって打つ形では後ろの足に乗り続ける', () => {
  for (const style of ['lob', 'lob-back', 'lob-flat']) {
    for (let u = 0; u <= 2; u += 0.01) assert.ok(servePose(u, style).tip[1] < 318, `${style} ${u}`);
  }
  for (const u of [0.4, 0.5, 0.6, 0.9]) assert.equal(servePose(u, 'lob-back').weight, 'back');
});

const Coach = require('../coach.js');
const Research = require('../research.js');
const jan = day => new Date(2027, 0, day, 0, 1).getTime();
const movement = (id, day, score = 2) => ({ at: jan(day), id, score });

test('全ショットに手ぶらで試せる動きがあり、身体操作のIDは既存の練習と重ならない', () => {
  for (const { id } of STROKES) assert.ok(Coach.byId(Coach.application[id][0]));
  assert.equal(new Set(Coach.drills.map(d => d.id)).size, Coach.drills.length);
  for (const drill of Coach.drills) {
    assert.equal(stageById(drill.id), undefined);
    assert.ok(drill.image || Coach.studies[drill.study]);
    assert.equal(duration(drill), 40);
    assert.equal(positionAt(drill, 39.9).rep, 4);
    assert.equal(positionAt(drill, 40).done, true);
    assert.equal(duration(drill, 1.3), 52);
  }
});

test('左右の反応は合図まで伏せ、同じ回の音声と表示は一致する', () => {
  const drill = Coach.byId('start');
  const sides = Coach.directions(drill, () => 0.8);
  const at = time => Coach.phaseAt(drill, positionAt(drill, time), sides);
  assert.equal(at(4).label, '待って');
  assert.equal(at(5).label, '右へ');
  assert.equal(at(6).say, '右へ');
  assert.deepEqual(Coach.directions(Coach.byId('brake')), ['右', '左', '右', '左']);
});

test('旧データの握りの記録だけで身体操作は達成にならず、提案も履歴を書き換えない', () => {
  const old = { sets: [set('turn', 8, 1), set('turn', 7, 0)] };
  const copy = structuredClone(old);
  const advice = Coach.recommend(old, jan(1));
  assert.equal(advice.drill.id, 'loose');
  assert.ok(!advice.done);
  assert.deepEqual(old, copy);
});

test('記録済みと休みの判定は現地の深夜に切り替わり、痛みが提案に優先する', () => {
  const state = { movements: [{ ...movement('brake', 2), at: jan(3) - 120000 }] };
  assert.equal(Coach.recommend(state, jan(3) - 70000).done, true);
  assert.equal(Coach.recommend(state, jan(3)).drill.id, 'carry');
  state.restDay = '2027-01-03';
  assert.deepEqual(Coach.recommend(state, jan(3), { drill: 'chain' }), { rest: true });
  assert.ok(!Coach.recommend(state, jan(4)).rest);
});

test('別の日にも難しかった動きを復習し、同日だけの不調や解消済みの苦手は優先しない', () => {
  const choose = (day, score) => Coach.recommend({ movements: [
    movement('target', 1, 1), movement('target', day, score), movement('start', 3),
  ] }, jan(4)).drill.id;
  assert.equal(choose(2, 0), 'target');
  assert.equal(choose(1, 0), 'brake');
  assert.equal(choose(2, 2), 'brake');
});

test('月次のボレー測定が目標未満なら体で運ぶ練習を提案する', () => {
  const state = { start: '2027-01-01', results: [{ id: 'net', value: 1, at: jan(1) }] };
  assert.equal(Coach.recommend(state, jan(3)).drill.id, 'carry');
});

test('研究に関連する練習を定期的に入れても、既存の採点や練習の内容は変えない', () => {
  const paper = { drill: 'land', cue: '別の指示' };
  const state = { movements: [movement('brake', 1)] };
  assert.equal(Coach.recommend(state, jan(2), paper).drill, Coach.byId('land'));
  assert.equal(Coach.recommend(state, jan(3), paper).drill.id, 'carry');
  assert.equal(Coach.recommend(state, jan(2), { drill: 'unknown' }).drill.id, 'carry');
  assert.equal(Research.pick([], '2027-01-02'), null);
  const papers = [paper, { drill: 'shift' }];
  assert.notEqual(Research.pick(papers, '2027-01-02'), Research.pick(papers, '2027-01-05'));
});

test('論文の題名に対象動作があり、出典・要旨・日付の揃った雑誌記事だけを使う', () => {
  const valid = { source: 'MED', pmid: '19735035', title: 'Split-step timing for tennis players', firstPublicationDate: '2026-01-01',
    abstractText: 'Split-step timing', pubTypeList: { pubType: ['Journal Article'] } };
  const bad = [{ title: 'Table tennis split step' }, { title: 'Tennis load' }, { title: 'Split-step in U14 tennis' },
    { abstractText: '' }, { firstPublicationDate: '2027-12-31' }, { pmid: '1/../../' }, { title: 'Tennis split-step <script>' },
    { isRetracted: 'Y' }, { pubTypeList: { pubType: ['Journal Article', 'Retracted Publication'] } }, { pubTypeList: { pubType: ['Preprint'] } }];
  const result = [...bad.map(fields => ({ ...valid, ...fields })), valid, valid];
  const papers = Research.papersFrom({ resultList: { result } }, '2027-01-01');
  assert.deepEqual(papers, [{ pmid: valid.pmid, title: valid.title, date: valid.firstPublicationDate, drill: 'land' }]);
});

test('検索リクエストは固定で認証・参照元を送らず、通信エラーや形式不正を成功扱いしない', async () => {
  const today = '2027-01-01';
  const request = async (url, options) => {
    assert.equal(new URL(url).hostname, 'www.ebi.ac.uk');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'no-referrer');
    assert.equal(options.body, undefined);
    return { ok: true, json: async () => ({ resultList: { result: [] } }) };
  };
  assert.deepEqual(await Research.search(today, request), []);
  await assert.rejects(Research.search(today, async () => ({ ok: false })));
  await assert.rejects(Research.search(today, async () => ({ ok: true, json: async () => ({}) })));
});

test('同じ動きで合図を変え、合図別の直近4回の自己評価を次の案内に使う', () => {
  for (const drill of Coach.drills) {
    const choice = rows => Coach.compareCues(rows, drill);
    const [a, b] = choice([]).cues;
    assert.ok(b.text && a.text !== b.text);
    const trial = (cue, score) => ({ ...movement(drill.id, 1, score), cue: cue.text });
    assert.equal(choice([]).index, 0);
    assert.equal(choice([trial(a, 1)]).index, 1);
    assert.equal(choice([trial(a, 2), trial(a, 2)]).index, 1);
    const recent = choice([trial(a, 2), trial(a, 1), trial(a, 0), trial(a, 0), trial(a, 1), trial(b, 2), trial(b, 2)]);
    assert.equal(recent.index, 1);
    assert.equal(recent.cues[0].total, 4);
    assert.equal(recent.cues[0].hits, 0);
  }
});

const Meals = require('../meals.js');

test('どの曜日の献立も、朝がヨーグルトでごはん200gなら約1900kcalで炭水化物250g以上を取れる', () => {
  assert.equal(Meals.weekOf('home').map(({ day }) => day).join(''), '月火水木金土日');
  for (const day of Meals.weekOf('home')) {
    const { kcal, protein, carbs } = Meals.dayTotal(day, { rice: 200, breakfast: 'yogurt' });
    assert.ok(kcal > 1850 && kcal < 1950, `${day.day} ${kcal}kcal`);
    assert.ok(protein > 140 && protein < 165, `${day.day} たんぱく質${protein}g`);
    assert.ok(carbs >= 250, `${day.day} 炭水化物${carbs}g`);
  }
});

test('ごはんを1段減らすと、1日で約160kcal減り、たんぱく質はほぼ変わらない', () => {
  const [less, usual] = [150, 200].map((rice) => Meals.dayTotal(Meals.weekOf('home')[0], { rice, breakfast: '1' }));
  assert.equal(Math.round(usual.kcal - less.kcal), 156);
  assert.ok(usual.protein - less.protein < 3);
});

test('食材の一覧に、選んだごはんの量が出る', () => {
  assert.ok(Meals.partsOf(Meals.weekOf('home')[0].lunch, 250).includes('ごはん 250g'));
});

test('朝とテニス前のおにぎり、ゆで卵、ささみ揚げが1日の合計に加わる', () => {
  const total = (choice) => Meals.dayTotal(Meals.weekOf('home')[0], { rice: 200, breakfast: '1', ...choice });
  const base = total({});
  assert.equal(Math.round(total({ breakfast: '2' }).kcal - base.kcal), 166);
  assert.equal(Math.round(total({ tennis: 2 }).kcal - base.kcal), 332);
  assert.equal(Math.round(total({ sasami: true }).kcal - base.kcal), 130);
  assert.ok(total({ eggs: true }).protein - base.protein > 12);
});

test('朝がおにぎりだけだと、体重70kgの目安にたんぱく質が届かず、足す物を知らせる', () => {
  for (const day of Meals.weekOf('home')) {
    const { protein } = Meals.dayTotal(day, { rice: 200, breakfast: '2' });
    assert.match(Meals.proteinAdvice(protein, 70), /少なめ.*ゆで卵/);
  }
});

test('目標体重からたんぱく質の目安を出し、献立との過不足を知らせる', () => {
  assert.deepEqual(Meals.proteinRange(70), { min: 105, max: 154 });
  assert.match(Meals.proteinAdvice(150, 70), /範囲/);
  assert.match(Meals.proteinAdvice(90, 70), /約15g少なめ/);
  assert.match(Meals.proteinAdvice(160, 70), /約6g多め/);
});

test('コンビニの献立は1週間分あり、ゆで卵とささみ揚げを足すと70kgの目安にたんぱく質が届く', () => {
  const week = Meals.weekOf('store');
  assert.equal(week.map(({ day }) => day).join(''), '月火水木金土日');
  for (const day of week) {
    const total = Meals.dayTotal(day, { style: 'store', rice: 200, breakfast: '2', eggs: true, sasami: true });
    assert.match(Meals.proteinAdvice(total.protein, 70), /範囲/, `${day.day} たんぱく質${total.protein}g`);
    assert.ok(Object.values(total).every(Number.isFinite));
  }
});

test('コンビニの献立では、昼のおにぎりと商品名が食材の一覧に出る', () => {
  const [monday] = Meals.weekOf('store');
  assert.deepEqual(Meals.partsOf(monday.lunch, 200), ['鮭のおにぎり 2個', '大根サラダ 1袋', 'サラダチキン 110g', 'ゆで卵 50g']);
});

test('夕を居酒屋にすると夕の献立と入れ替わり、お酒は杯数分だけカロリーが増える', () => {
  const [monday] = Meals.weekOf('store');
  const choice = { style: 'store', rice: 200, breakfast: '2', place: 'izakaya' };
  const dinners = Meals.mealsOf(monday, choice).filter(([name]) => name === '夕');
  assert.deepEqual(dinners.map(([, meal]) => meal.title), ['居酒屋']);
  assert.ok(Meals.nutritionOf(dinners[0][1], 200).protein > 50);
  const [none, two] = [0, 2].map((drinks) => Meals.dayTotal(monday, { ...choice, drinks }));
  assert.equal(Math.round(two.kcal - none.kcal), 312);
});

test('たんぱく質が公表されていない店の夕食は1日の合計に入れず、お酒の分は入れる', () => {
  const [monday] = Meals.weekOf('store');
  const choice = { style: 'store', rice: 200, breakfast: '2' };
  const usual = Meals.dayTotal(monday, choice).protein - Meals.nutritionOf(monday.dinner, 200).protein;
  for (const place of ['saizeriya', 'choushimaru']) {
    const without = Meals.dayTotal(monday, { ...choice, place });
    assert.ok(Math.abs(without.protein - usual) < 0.01);
    assert.equal(Math.round(Meals.dayTotal(monday, { ...choice, place, drinks: 1 }).kcal - without.kcal), 156);
  }
});

test('献立どおりに戻すと、選んだままのお酒は合計に入らない', () => {
  const [monday] = Meals.weekOf('store');
  const choice = { style: 'store', rice: 200, breakfast: '2', place: 'plan' };
  assert.deepEqual(Meals.dayTotal(monday, { ...choice, drinks: 2 }), Meals.dayTotal(monday, choice));
});
